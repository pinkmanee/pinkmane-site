import { NextResponse } from "next/server";
import {
  BANNED_KEY,
  BLOCKED,
  LEVEL_TIME_BASE,
  MAX_ENTRIES,
  OWNER_PREFIX,
  cleanName,
  gameConfig,
  getRedis,
  hash,
  isOwner,
  isReserved,
  lettersOnly,
  topTen,
} from "./shared";

// Always run fresh (never cache the scoreboard)
export const dynamic = "force-dynamic";

// SOULS (Pink Jungle): the recording of a Top 10 run, saved next to its score, so others can race it.
// One per name, only for names in the Top 10. Kept in a hash: <the game's scores key>:souls
const SOUL_MAX = 200000; // the longest recording the server takes (letters). A 2 hour run is about 115,000.
type Soul = { v: number; pv: number; seed: number; step: number; d: number; data: string };
function readSoul(x: unknown): Soul | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const ok = (n: unknown) => typeof n === "number" && Number.isFinite(n);
  if (!ok(o.v) || !ok(o.pv) || !ok(o.seed) || !ok(o.step) || !ok(o.d)) return null;
  if (typeof o.data !== "string" || o.data.length < 8 || o.data.length > SOUL_MAX || !/^[0-9a-z]+$/.test(o.data)) return null;
  return { v: Number(o.v), pv: Number(o.pv), seed: Number(o.seed), step: Number(o.step), d: Number(o.d), data: o.data };
}
const soulsKey = (key: string) => `${key}:souls`;
async function soulNames(redis: NonNullable<ReturnType<typeof getRedis>>, key: string): Promise<string[]> {
  try {
    return ((await redis.hkeys(soulsKey(key))) as string[]) || [];
  } catch {
    return [];
  }
}

function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

// Read a Top 10:  /api/scores  (Pink Run)  or  /api/scores?game=vortex
export async function GET(req: Request) {
  const redis = getRedis();
  if (!redis) return fail("offline", 503);
  const q = new URL(req.url).searchParams;
  const game = gameConfig(q.get("game"));
  if (!game) return fail("unknown game");
  try {
    // one soul:  /api/scores?game=jungle&soul=NAME
    const who = q.get("soul");
    if (who) return NextResponse.json({ soul: (await redis.hget(soulsKey(game.key), cleanName(who))) ?? null });
    return NextResponse.json({ scores: await topTen(redis, game.key), souls: await soulNames(redis, game.key) });
  } catch {
    return fail("offline", 503);
  }
}

export async function POST(req: Request) {
  const redis = getRedis();
  if (!redis) return fail("offline", 503);

  let body: {
    name?: unknown;
    score?: unknown;
    runTime?: unknown;
    device?: unknown;
    ownerCode?: unknown;
    game?: unknown;
    soul?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return fail("bad request");
  }

  const { name, score, runTime, device, ownerCode } = body;
  const game = gameConfig(body.game);
  if (!game) return fail("unknown game");
  if (
    typeof name !== "string" ||
    typeof score !== "number" ||
    typeof runTime !== "number" ||
    typeof device !== "string" ||
    device.length < 8 ||
    device.length > 100
  ) {
    return fail("bad request");
  }

  const clean = cleanName(name);
  if (clean.length < 2) return fail("name too short");
  if (BLOCKED.some((w) => lettersOnly(clean).includes(w))) return fail("pick another name");

  // Simple cheat check: the score has to be possible for how long the run lasted
  const s = Math.floor(score);
  if (!Number.isFinite(s) || s < 1 || s > game.max) return fail("score not valid");
  if (game.timed) {
    // Level time: must be possible for this level, and can't be shorter than the run itself
    const ms = LEVEL_TIME_BASE - s;
    if (ms < game.timed.minMs || ms > 3600000 || !(runTime > 0) || ms > runTime * 1000 + 5000) return fail("score not valid");
  } else if (!(runTime > 0) || runTime > 7200 || s > runTime * game.rate + game.base) {
    return fail("score not valid");
  }

  try {
    // One save every 10 seconds per visitor (checked first, so nothing else happens for someone spamming)
    const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
    const allowed = await redis.set(`pinkrun:limit:${ip}`, 1, { nx: true, ex: 10 });
    if (!allowed) return fail("slow down", 429);

    if (await redis.sismember(BANNED_KEY, clean)) return fail("pick another name");

    const owner = isOwner(ownerCode);
    if (isReserved(clean)) {
      // Only you (with the owner code) can use PINKMANE
      if (!owner) return fail("name reserved");
    } else {
      // Every other name belongs to one device (the same across all games).
      // Someone else can take the name over, but only by beating its best score in this game.
      const lockKey = OWNER_PREFIX + clean;
      const deviceHash = hash(device);
      await redis.set(lockKey, deviceHash, { nx: true });
      const lockedTo = await redis.get<string>(lockKey);
      if (lockedTo !== deviceHash && !owner) {
        const theirs = await redis.zscore(game.key, clean);
        if (theirs !== null && s <= Number(theirs)) return fail("beat their score to take this name");
        await redis.set(lockKey, deviceHash); // the name is yours now
      }
    }

    // Each name keeps only its best score
    const current = await redis.zscore(game.key, clean);
    const better = current === null || s > Number(current);
    if (better) {
      await redis.zadd(game.key, { score: s, member: clean });
    }

    // Keep only the top 100 in the database
    await redis.zremrangebyrank(game.key, 0, -(MAX_ENTRIES + 1));

    const scores = await topTen(redis, game.key);
    // SOULS: a new best score brings its own recording (the old one belongs to the old score, so it goes either way).
    // Only the Top 10 keep a soul. A problem here never stops the score from being saved.
    let souls: string[] = [];
    try {
      const hk = soulsKey(game.key);
      if (better) {
        const soul = readSoul(body.soul);
        if (soul && scores.some((e) => e.name === clean)) await redis.hset(hk, { [clean]: JSON.stringify(soul) });
        else await redis.hdel(hk, clean);
      }
      souls = await soulNames(redis, game.key);
      const gone = souls.filter((n) => !scores.some((e) => e.name === n));
      if (gone.length) await redis.hdel(hk, ...gone);
      souls = souls.filter((n) => !gone.includes(n));
    } catch {}

    return NextResponse.json({ scores, name: clean, souls });
  } catch {
    return fail("could not save", 500);
  }
}
