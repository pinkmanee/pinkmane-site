// SCORE ATTACK: the stage show's quick game. PINKMANE starts a round on one of the games (WEED NINJA, PINK HELL...),
// everybody plays that game at the same time for a minute or two, and the best scores win (their songs get played).
//
//   GET  /api/attack                          -> { now, round: { id, game, start, end } | null, top: [{ name, score, link? }] }
//   POST { act: "start", game, secs, owner }  -> starts a round (only PINKMANE: the owner code, or logged in with your Discord)
//   POST { act: "stop", owner }               -> throws the round away
//   POST { act: "end", owner }                -> the round is over NOW (the scores stay, for the results)
//   POST { act: "score", id, name, score, runTime, device, link } -> a player's finished run (their best one counts)
//
// ONE LIFE: everybody gets ONE run per round. Your score counts while you play (the game sends it every few seconds)
// and is final when you die. The round is over when nobody is playing any more (PINKMANE's world sees that and ends
// it), when PINKMANE presses END ROUND, or after 8 minutes at the latest.
// Scores are checked the same way as the Top 10s: possible for how long the run lasted, and the run has to fit in the round.

import { NextResponse } from "next/server";
import { BLOCKED, cleanName, gameConfig, getRedis, hash, isOwner, isReserved, lettersOnly } from "../scores/shared";
import { isOwnerAccount } from "../auth/shared";
import { cleanMusicLink } from "../../../game/kart/links";

export const dynamic = "force-dynamic";

// the games a round can be on (the same ids as the Top 10s). To add one: put its id here and in ATTACK_GAMES in the world.
const ALLOWED = ["ninja", "hell", "jungle", "kong", "hex", "jet", "snake", "bird", "bomber", "vortex", "maze"];
const LEAD_MS = 9000; // the wheel spins and "GET READY" before the clock starts
const GRACE_MS = 6000; // after the clock: a few seconds for the last scores to come in
const KEY = "attack:now";

type Round = { id: string; game: string; start: number; end: number };
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

async function top(redis: NonNullable<ReturnType<typeof getRedis>>, id: string, links: boolean) {
  const raw = (await redis.zrange(`attack:${id}:top`, 0, 9, { rev: true, withScores: true })) as (string | number)[];
  const out: { name: string; score: number; link?: string }[] = [];
  for (let i = 0; i + 1 < raw.length; i += 2) out.push({ name: String(raw[i]), score: Number(raw[i + 1]) });
  if (links && out.length) {
    const all = (await redis.hgetall<Record<string, string>>(`attack:${id}:links`)) ?? {};
    for (const o of out) if (all[o.name]) o.link = all[o.name];
  }
  return out;
}

export async function GET() {
  const redis = getRedis();
  if (!redis) return fail("offline", 503);
  try {
    const round = await redis.get<Round>(KEY);
    if (!round) return NextResponse.json({ now: Date.now(), grace: GRACE_MS, round: null, top: [], playing: 0, done: 0 });
    // who's still in their run (heard from in the last 15 seconds and not finished), and how many are finished
    const [seen, fin] = await Promise.all([redis.hgetall<Record<string, string>>(`attack:${round.id}:seen`), redis.hgetall<Record<string, string>>(`attack:${round.id}:done`)]);
    const now = Date.now();
    const done = Object.keys(fin ?? {}).length;
    const playing = Object.entries(seen ?? {}).filter(([n, v]) => !(fin ?? {})[n] && now - Number(String(v).split("|")[0]) < 15000).length;
    return NextResponse.json({ now, grace: GRACE_MS, round, top: await top(redis, round.id, true), playing, done });
  } catch {
    return fail("offline", 503);
  }
}

export async function POST(req: Request) {
  const redis = getRedis();
  if (!redis) return fail("offline", 503);
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail("bad request");
  }
  const now = Date.now();
  try {
    if (body.act === "start" || body.act === "stop" || body.act === "end") {
      if (!isOwner(typeof body.owner === "string" ? body.owner.trim() : "") && !isOwnerAccount(req)) return fail("ONLY PINKMANE CAN DO THAT", 403);
      if (body.act === "stop") {
        await redis.del(KEY);
        return NextResponse.json({ ok: true });
      }
      if (body.act === "end") {
        const r = await redis.get<Round>(KEY);
        if (r && r.end + GRACE_MS > now) await redis.set(KEY, { ...r, end: now - GRACE_MS - 1 }, { ex: 3600 });
        return NextResponse.json({ ok: true });
      }
      const game = typeof body.game === "string" ? body.game : "";
      if (!ALLOWED.includes(game) || !gameConfig(game)) return fail("unknown game");
      const secs = Math.min(900, Math.max(30, Math.floor(Number(body.secs) || 480))); // the longest a round can take
      const round: Round = { id: now.toString(36) + Math.random().toString(36).slice(2, 6), game, start: now + LEAD_MS, end: now + LEAD_MS + secs * 1000 };
      await redis.set(KEY, round, { ex: 3600 });
      return NextResponse.json({ now, grace: GRACE_MS, round });
    }

    if (body.act === "score") {
      const round = await redis.get<Round>(KEY);
      if (!round || body.id !== round.id) return fail("NO ROUND RIGHT NOW", 409);
      if (now > round.end + GRACE_MS) return fail("TIME IS UP", 409);
      const { score, runTime, device } = body;
      if (typeof score !== "number" || typeof runTime !== "number" || typeof device !== "string" || device.length < 8 || device.length > 100) return fail("bad request");
      const name = cleanName(typeof body.name === "string" ? body.name : "");
      if (name.length < 2) return fail("name too short");
      if (BLOCKED.some((w) => lettersOnly(name).includes(w))) return fail("pick another name");
      if (isReserved(name) && !isOwner(body.owner) && !isOwnerAccount(req)) return fail("name reserved");
      const game = gameConfig(round.game)!;
      const s = Math.floor(score);
      // possible for how long the run lasted, and the whole run happened inside this round
      if (!Number.isFinite(s) || s < 1 || s > game.max || !(runTime > 0) || s > runTime * game.rate + game.base) return fail("score not valid");
      if (runTime * 1000 > now - round.start + LEAD_MS + 4000) return fail("THAT RUN STARTED BEFORE THE ROUND"); // (runs started while the wheel was spinning are fine)
      // one save every 2 seconds per device, and a name belongs to the first device that used it in this round
      const dev = hash(device).slice(0, 24);
      if (!(await redis.set(`attack:limit:${dev}`, 1, { nx: true, ex: 2 }))) return fail("slow down", 429);
      await redis.hsetnx(`attack:${round.id}:who`, name, dev);
      if ((await redis.hget<string>(`attack:${round.id}:who`, name)) !== dev) return fail("SOMEONE ELSE HAS THAT NAME THIS ROUND");
      // ONE RUN EACH: once your run is over (or you started a second one), nothing more counts
      if (await redis.hget<string>(`attack:${round.id}:done`, name)) return fail("YOU ALREADY PLAYED THIS ROUND · ONE LIFE", 409);
      const last = await redis.hget<string>(`attack:${round.id}:seen`, name);
      if (last && runTime < Number(String(last).split("|")[1]) - 3) {
        await redis.hset(`attack:${round.id}:done`, { [name]: "1" });
        return fail("ONE LIFE PER ROUND · YOUR FIRST RUN COUNTS", 409);
      }
      const before = await redis.zscore(`attack:${round.id}:top`, name);
      const best = before === null ? s : Math.max(s, Number(before));
      const link = cleanMusicLink(body.link);
      await Promise.all([
        best !== Number(before) ? redis.zadd(`attack:${round.id}:top`, { score: best, member: name }) : null,
        link ? redis.hset(`attack:${round.id}:links`, { [name]: link }) : null,
        redis.expire(`attack:${round.id}:top`, 7200),
        redis.expire(`attack:${round.id}:links`, 7200),
        redis.expire(`attack:${round.id}:who`, 7200),
        redis.hset(`attack:${round.id}:seen`, { [name]: `${now}|${runTime}` }),
        redis.expire(`attack:${round.id}:seen`, 7200),
        body.final === true ? redis.hset(`attack:${round.id}:done`, { [name]: "1" }) : null,
        redis.expire(`attack:${round.id}:done`, 7200),
      ]);
      return NextResponse.json({ ok: true, best, now, top: await top(redis, round.id, false) });
    }
    return fail("bad request");
  } catch {
    return fail("offline", 503);
  }
}
