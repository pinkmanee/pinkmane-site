import { NextResponse } from "next/server";
import { BANNED_KEY, BLOCKED, cleanName, getRedis, hash, isOwner, isReserved, lettersOnly } from "../scores/shared";
import { PRACTICE, radarDay, radarDaysLeft, radarPoints, radarWeek } from "../../../game/radar/words";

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
//   POST /api/radar { act: "duel", op, device, ... }   HEAD TO HEAD: 2 to 8 players, a room code, the same secret word.
//        op "make"  { name }                 -> a new room with a 4-letter code (you are the host)
//        op "join"  { code, name }           -> you're in the room (up to 8 players; joining a round that's on is fine)
//        op "start" { code }                 -> the host starts the first round (needs 2 players): a 5 second countdown
//        op "poll"  { code }                 -> how the room stands right now (asked every second or two while you play)
//        op "state" { code, n, best, done, won } -> how you're doing: guesses so far, your closest number, finished?
//        op "again" { code }                 -> after the end: a rematch in the same room with a new word
//        The word is one of the PRACTICE words (game/radar/words.ts), never a daily word. The FIRST to find it wins.
//        If everybody gives up, nobody wins. A room is forgotten an hour after it was last used.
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

// ---------- HEAD TO HEAD ----------
type DuelPlayer = { d: string; name: string; n: number; best: number; done: boolean; won: boolean };
type DuelRoom = { code: string; round: number; word: number; start: number; win: number; p: DuelPlayer[] };
const ROOM_KEEP = 3600;
const COUNTDOWN = 5000; // ms between "start" and "go"
const ROOM_MAX = 8; // players in one room
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // (no I and O: they look like 1 and 0)
const roomKey = (code: string) => `radar:duel:${code}`;
const freshPlayer = (d: string, name: string): DuelPlayer => ({ d, name, n: 0, best: 0, done: false, won: false });
const otherWord = (not: number) => {
  let w = Math.floor(Math.random() * PRACTICE.length);
  if (w === not) w = (w + 1) % PRACTICE.length;
  return w;
};
// the room as one player may see it (never the other device's id)
function roomView(room: DuelRoom, me: string) {
  return {
    code: room.code,
    round: room.round,
    word: room.word,
    start: room.start,
    now: Date.now(),
    win: room.win,
    seat: room.p.findIndex((x) => x.d === me),
    players: room.p.map((x) => ({ name: x.name, n: x.n, best: x.best, done: x.done, won: x.won })),
  };
}
async function duel(redis: Redis, body: Record<string, unknown>) {
  const { op, device, owner } = body;
  if (typeof device !== "string" || device.length < 8 || device.length > 100) return fail("bad request");
  const me = hash(device).slice(0, 32);
  const nameOf = async () => {
    const clean = cleanName(typeof body.name === "string" ? body.name : "");
    if (clean.length < 1) return null;
    if (BLOCKED.some((w) => lettersOnly(clean).includes(w))) return null;
    if (await redis.sismember(BANNED_KEY, clean)) return null;
    if (isReserved(clean) && !isOwner(owner)) return null;
    return clean;
  };
  if (op === "make") {
    const name = await nameOf();
    if (!name) return fail("pick another name");
    for (let i = 0; i < 6; i++) {
      const code = Array.from({ length: 4 }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join("");
      const room: DuelRoom = { code, round: 1, word: otherWord(-1), start: 0, win: -1, p: [freshPlayer(me, name)] };
      if (await redis.set(roomKey(code), room, { nx: true, ex: ROOM_KEEP })) return NextResponse.json(roomView(room, me));
    }
    return fail("try again");
  }
  const code = typeof body.code === "string" ? body.code.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4) : "";
  if (code.length !== 4) return fail("no such room");
  const room = await redis.get<DuelRoom>(roomKey(code));
  if (!room || !Array.isArray(room.p)) return fail("no such room");
  let seat = room.p.findIndex((x) => x.d === me);
  const save = () => redis.set(roomKey(code), room, { ex: ROOM_KEEP });
  if (op === "join") {
    if (seat < 0) {
      if (room.p.length >= ROOM_MAX) return fail("room is full");
      const name = await nameOf();
      if (!name) return fail("pick another name");
      // (two players with the same name: the later one gets a number)
      const taken = room.p.some((x) => x.name === name);
      room.p.push(freshPlayer(me, taken ? `${name.slice(0, 10)} ${room.p.length + 1}` : name));
      seat = room.p.length - 1;
      await save();
    }
    return NextResponse.json(roomView(room, me));
  }
  if (seat < 0) return fail("no such room");
  if (op === "start") {
    // the host starts the first round, once at least two are in
    if (seat === 0 && room.start === 0 && room.p.length >= 2) {
      room.start = Date.now() + COUNTDOWN;
      await save();
    }
    return NextResponse.json(roomView(room, me));
  }
  if (op === "state") {
    const P = room.p[seat];
    const n = Number(body.n), best = Number(body.best);
    // (only while a round is on, and it can't go backwards)
    if (room.start > 0 && Date.now() >= room.start && room.win < 0 && !P.done) {
      if (Number.isInteger(n) && n >= P.n && n <= 999) P.n = n;
      if (Number.isInteger(best) && best >= 1 && (P.best === 0 || best < P.best)) P.best = best;
      if (body.done === true) {
        P.done = true;
        P.won = body.won === true && P.best === 1;
        if (P.won) room.win = seat;
      }
      await save();
    }
    return NextResponse.json(roomView(room, me));
  }
  if (op === "again") {
    const finished = room.start > 0 && (room.win >= 0 || room.p.every((x) => x.done));
    if (finished) {
      room.round += 1;
      room.word = otherWord(room.word);
      room.win = -1;
      room.start = Date.now() + COUNTDOWN;
      room.p = room.p.map((x) => freshPlayer(x.d, x.name));
      await save();
    }
    return NextResponse.json(roomView(room, me));
  }
  // "poll"
  return NextResponse.json(roomView(room, me));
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
  if (body.act === "duel") {
    try {
      return await duel(redis, body);
    } catch {
      return fail("leaderboard error", 500);
    }
  }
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
