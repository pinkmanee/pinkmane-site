import { NextResponse } from "next/server";
import { BANNED_KEY, BLOCKED, cleanName, getRedis, hash, isOwner, isReserved, lettersOnly } from "../scores/shared";
import { radarDay, radarDaysLeft, radarPoints, radarWeek } from "../../../game/radar/words";

// PINK RADAR: today's board and the weekly board (same database as the scoreboards).
//   GET  /api/radar?day=12&me=<device> -> { top, week, players, daysLeft, mine }
//        top  = today's best 10 (most points; with the same points, fewer guesses is better)
//        week = this week's best 10 (every day's points added up, Monday to Sunday)
//        mine = what this device saved today (null = nothing yet)
//   POST /api/radar { day, device, name, guesses, hints, won, owner? } -> the same answer as GET
//        Saves your day. ONE result per device per day: sending again only changes your name, never your score.
//        The points are worked out here (game/radar/words.ts, radarPoints): 100 for finding the word, minus 2 per guess
//        after the first and 8 per hint, never under 10. Giving up = 0 points (you're counted, but not put on the boards).
//        The same name rules as the scoreboards: no slurs, PINKMANE is the owner's only, and a name on today's board
//        belongs to the device that took it first.
// A day's records are deleted after 4 days, a week's board after 10 weeks.

export const dynamic = "force-dynamic";

const KEEP_DAY = 4 * 86400;
const KEEP_WEEK = 70 * 86400;

function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}
type Mine = { name: string; guesses: number; hints: number; points: number };
type Redis = NonNullable<ReturnType<typeof getRedis>>;

// a board entry is kept as  points * 1000 + (999 - guesses), so more points wins and fewer guesses breaks a tie
const pack = (points: number, guesses: number) => points * 1000 + (999 - Math.min(999, guesses));

async function boards(redis: Redis, day: number, device: string | null) {
  const [topRaw, weekRaw, players, mine] = await Promise.all([
    redis.zrange<(string | number)[]>(`radar:${day}:top`, 0, 9, { rev: true, withScores: true }),
    redis.zrange<(string | number)[]>(`radar:week:${radarWeek(day)}`, 0, 9, { rev: true, withScores: true }),
    redis.get<number>(`radar:${day}:n`),
    device ? redis.get<Mine>(`radar:${day}:dev:${hash(device).slice(0, 32)}`) : Promise.resolve(null),
  ]);
  const top: { name: string; points: number; guesses: number }[] = [];
  for (let i = 0; i + 1 < topRaw.length; i += 2) {
    const v = Number(topRaw[i + 1]);
    top.push({ name: String(topRaw[i]), points: Math.floor(v / 1000), guesses: 999 - (v % 1000) });
  }
  const week: { name: string; points: number }[] = [];
  for (let i = 0; i + 1 < weekRaw.length; i += 2) week.push({ name: String(weekRaw[i]), points: Number(weekRaw[i + 1]) });
  return { top, week, players: Number(players) || 0, daysLeft: radarDaysLeft(day), mine: mine ?? null };
}

export async function GET(req: Request) {
  const redis = getRedis();
  if (!redis) return fail("leaderboard not set up", 503);
  const q = new URL(req.url).searchParams;
  const day = Number(q.get("day"));
  if (!Number.isInteger(day) || day < 1 || day > radarDay() + 1) return fail("bad request");
  const me = q.get("me");
  try {
    return NextResponse.json(await boards(redis, day, me && me.length >= 8 && me.length <= 100 ? me : null));
  } catch {
    return fail("leaderboard error", 500);
  }
}

export async function POST(req: Request) {
  const redis = getRedis();
  if (!redis) return fail("leaderboard not set up", 503);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return fail("bad request");
  const { day, device, name, guesses, hints, won, owner } = body;
  const today = radarDay();
  // (yesterday is still taken for a little while: someone can finish just after midnight)
  if (typeof day !== "number" || !Number.isInteger(day) || day > today || day < today - 1) return fail("that day is over");
  if (typeof device !== "string" || device.length < 8 || device.length > 100) return fail("bad request");
  if (typeof name !== "string" || typeof guesses !== "number" || typeof hints !== "number") return fail("bad request");
  if (!Number.isInteger(guesses) || guesses < 1 || guesses > 999 || !Number.isInteger(hints) || hints < 0 || hints > 200) return fail("bad request");
  const clean = cleanName(name);
  if (clean.length < 1) return fail("type a name");
  if (BLOCKED.some((w) => lettersOnly(clean).includes(w))) return fail("pick another name");

  try {
    if (await redis.sismember(BANNED_KEY, clean)) return fail("pick another name");
    if (isReserved(clean) && !isOwner(owner)) return fail("that name is taken");
    const me = hash(device).slice(0, 32);
    const devKey = `radar:${day}:dev:${me}`;
    const namesKey = `radar:${day}:names`;
    const topKey = `radar:${day}:top`;
    const weekKey = `radar:week:${radarWeek(day)}`;
    // today, a name belongs to the device that took it first
    const holder = await redis.hget<string>(namesKey, clean);
    if (holder && holder !== me) return fail("that name is taken today");

    const before = await redis.get<Mine>(devKey);
    if (before) {
      // already saved today: only the name can change (the score stays the first one)
      if (before.name !== clean) {
        const stored: Mine = { ...before, name: clean };
        await Promise.all([
          redis.set(devKey, stored, { ex: KEEP_DAY }),
          redis.hdel(namesKey, before.name),
          redis.hset(namesKey, { [clean]: me }),
          ...(before.points > 0
            ? [redis.zrem(topKey, before.name), redis.zadd(topKey, { score: pack(before.points, before.guesses), member: clean }), redis.zincrby(weekKey, -before.points, before.name), redis.zincrby(weekKey, before.points, clean)]
            : []),
        ]);
        // (a name left with 0 points on the weekly board is taken off it)
        if (before.points > 0) await redis.zremrangebyscore(weekKey, "-inf", 0);
      }
      return NextResponse.json(await boards(redis, day, device));
    }

    const points = radarPoints(won === true, guesses, hints);
    const stored: Mine = { name: clean, guesses, hints, points };
    await Promise.all([
      redis.set(devKey, stored, { ex: KEEP_DAY }),
      redis.hset(namesKey, { [clean]: me }),
      redis.incr(`radar:${day}:n`),
      ...(points > 0 ? [redis.zadd(topKey, { score: pack(points, guesses), member: clean }), redis.zincrby(weekKey, points, clean)] : []),
    ]);
    await Promise.all([redis.expire(namesKey, KEEP_DAY), redis.expire(`radar:${day}:n`, KEEP_DAY), redis.expire(topKey, KEEP_DAY), redis.expire(weekKey, KEEP_WEEK)]);
    return NextResponse.json(await boards(redis, day, device));
  } catch {
    return fail("leaderboard error", 500);
  }
}
