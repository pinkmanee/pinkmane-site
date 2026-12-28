import { NextResponse } from "next/server";
import { BANNED_KEY, BLOCKED, OWNER_PREFIX, cleanName, getRedis, hash, isOwner, isReserved, lettersOnly } from "../scores/shared";
import { DUEL, PER_DAY, WINS_FOR_CUSTOM, byName, daysLeftInWeek, diveNumber, duelPrompts, liveDepth, norm, promptsForDive, weekOf, type Hit } from "../../../game/dive/daily";
import { PROMPTS, TIERS } from "../../../game/dive/prompts";
import { RULES, wikidataLookup } from "../../../game/dive/lookup";

// PINK DIVE: today's answers from everyone (same database as the scoreboards).
//   POST /api/dive  { dive, device, answers: [7 answers or null] }
//        -> { depths: [7], total, players, hist, better }
//        Counts your answers, then works out your depth with LIVE RARITY: an answer few players gave today sinks deeper,
//        one everybody gave sinks less (game/dive/daily.ts, liveDepth). One dive per device per day; sending it again just
//        returns your result.
//   GET  /api/dive?dive=12  -> { players, hist }   (for the curve on the results screen)
//   GET  /api/dive?look=fish&q=bluefin+trevally -> { answer: "bluefin trevally" | null }
//        THE BIG LOOKUP: an answer that isn't on our lists gets checked on Wikidata (game/dive/lookup.ts). If it's real and
//        fits, it counts as a DEEP CUT. The result is remembered for 30 days, so the final count (POST) can trust it.
//   POST /api/dive  { act: "name", dive, device, name, owner? } -> { top, rank, name }
//        Puts your name on TODAY'S BOARD (the deepest divers of the day) with the depth you already dove. Only someone who
//        dove today can, one name per device per day (sending another name just renames you). The same name rules as
//        the scoreboards: no slurs, PINKMANE is yours only, and a name belongs to the device that used it first.
//   POST /api/dive  { act: "note", dive, device, text } -> { top }
//        Leaves a short note (40 letters, like "hahaha" or "too easy") next to your name on TODAY'S BOARD. You need a name
//        on the board first. Plain text only: links are taken out and the scoreboards' word filter applies. Sending an
//        empty note takes yours away.
//   GET  /api/dive?dive=12&board=1&me=<device> -> { players, hist, top, ghosts }
//        top = today's board (top 10 names), ghosts = up to 10 other divers' 7 depths (named ones show their name),
//        drawn as GHOST SUBS sinking next to yours.
//   GET  /api/dive?dive=12&said=<device> -> { players, said: [7 lists of { a, n }] }
//        WHAT EVERYBODY SAID: every answer given to each of the day's 7 prompts and by how many divers (the rarest first).
//        Only for someone who has already dived that day, so nobody can peek before playing.
//   POST /api/dive  { act: "week", dive, device, owner? } -> { week, top, daysLeft, last, wins, need }
//        THE WEEKLY BOARD: every day you put your name on today's board, that day's depth is added to your name's total
//        for the week (Monday to Sunday). top = the 10 deepest of this week, last = last week's winner, wins = how many
//        weeks this device has won. need (3) wins unlock the CUSTOM SUB. A week's winner is crowned the first time
//        anyone asks after the week is over.
//   POST /api/dive  { act: "duel", op, dive, device, ... }   HEAD TO HEAD: two divers, a room code, the same 5 prompts
//        op "make" { name }            -> a new room with a 4-letter code (you are diver 1)
//        op "join" { code, name }      -> you are diver 2, the countdown starts
//        op "poll" { code }            -> how the room stands right now (asked about once a second while you play)
//        op "answer" { code, i, answer } -> your answer to prompt i (checked here, like the daily dive's)
//        op "again" { code }           -> after the end: a rematch in the same room with 5 new prompts
//        Every reply is the room as you may see it: both names and depths (so the other sub sinks live), the prompts
//        so far, and the other diver's answer to a prompt only once you've answered it yourself or its time is up.
//        A room is forgotten an hour after it was last used.
// Everything about a dive is deleted after 4 days (the weekly boards are kept for 10 weeks, the wins for good).

export const dynamic = "force-dynamic";

// PINK DIVE is live, so the server is on (false = it answers "not found" on the live site).
const DIVE_PUBLIC = true;
const off = () => !DIVE_PUBLIC && process.env.NODE_ENV !== "development";

const KEEP = 4 * 86400;
const BUCKET = 20; // the curve counts scores in steps of 20

function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

type Stored = { answers: (string | null)[]; depths: number[]; total: number };
type Ghost = { k: string; d: number[]; t: number }; // k = the first 12 letters of the diver's device hash

const short = (device: string) => hash(device).slice(0, 12);

// a note next to a name on the board: plain text, no links, 40 letters
const NOTE_MAX = 40;
function cleanNote(raw: unknown): string {
  return String(raw ?? "")
    .replace(/[\u0000-\u001f<>]/g, " ")
    .replace(/(https?:\/\/|www\.)\S+|\S+\.(com|net|org|gg|io|ru|xyz|site|tv|me|co)\b\S*/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NOTE_MAX);
}

// today's board: the 10 deepest named divers
async function board(redis: NonNullable<ReturnType<typeof getRedis>>, dive: number) {
  const raw = (await redis.zrange(`dive:${dive}:top`, 0, 9, { rev: true, withScores: true })) as (string | number)[];
  const top: { name: string; score: number; note?: string }[] = [];
  for (let i = 0; i < raw.length; i += 2) top.push({ name: String(raw[i]), score: Number(raw[i + 1]) });
  if (top.length) {
    const notes = await redis.hgetall<Record<string, string>>(`dive:${dive}:note`);
    if (notes) for (const t of top) if (typeof notes[t.name] === "string" && notes[t.name]) t.note = String(notes[t.name]).slice(0, NOTE_MAX);
  }
  return top;
}

// up to 10 other divers for the ghost subs: the 5 deepest, and 5 picked at random from the rest
async function ghosts(redis: NonNullable<ReturnType<typeof getRedis>>, dive: number, me: string) {
  const [list, names] = await Promise.all([
    redis.lrange<Ghost>(`dive:${dive}:g`, 0, 299),
    redis.hgetall<Record<string, string>>(`dive:${dive}:nm`),
  ]);
  const others = (list ?? []).filter((g) => g && Array.isArray(g.d) && g.k !== me);
  others.sort((a, b) => b.t - a.t);
  const pick = others.slice(0, 5);
  const rest = others.slice(5);
  for (let i = 0; i < 5 && rest.length; i++) pick.push(rest.splice(Math.floor(Math.random() * rest.length), 1)[0]);
  return pick.map((g) => ({ name: names?.[g.k] ?? null, depths: g.d.slice(0, PER_DAY).map((n) => Number(n) || 0) }));
}

async function curve(redis: NonNullable<ReturnType<typeof getRedis>>, dive: number) {
  const [n, h] = await Promise.all([redis.get<number>(`dive:${dive}:n`), redis.hgetall<Record<string, number>>(`dive:${dive}:h`)]);
  const hist: Record<string, number> = {};
  for (const [k, v] of Object.entries(h ?? {})) hist[k] = Number(v) || 0;
  return { players: Number(n) || 0, hist };
}

// how many of today's players you beat, in percent (ties count half)
function better(total: number, hist: Record<string, number>, players: number) {
  if (players <= 1) return 100;
  const mine = Math.floor(total / BUCKET);
  let below = 0;
  let same = 0;
  for (const [k, v] of Object.entries(hist)) {
    if (Number(k) < mine) below += v;
    else if (Number(k) === mine) same += v;
  }
  return Math.max(0, Math.min(100, Math.round(((below + Math.max(0, same - 1) / 2) / (players - 1)) * 100)));
}

// ---- THE BIG LOOKUP (remembered in the database, so each word is only asked about once a month)
const LOOK_KEEP = 30 * 86400;
const DEEP = 3; // the tier an answer found this way gets: DEEP CUT
async function lookUp(promptId: string, typed: string): Promise<string | null> {
  if (!RULES[promptId] || !PROMPTS.some((p) => p.id === promptId)) return null;
  const k = norm(typed);
  if (k.length < 2 || k.length > 50) return null;
  const redis = getRedis();
  const key = `dive:look:${promptId}:${k}`;
  try {
    const saved = redis ? await redis.get<string>(key) : null;
    if (typeof saved === "string") return saved || null;
  } catch {}
  const found = await wikidataLookup(promptId, typed);
  try {
    if (redis) {
      await redis.set(key, found ?? "", { ex: LOOK_KEEP });
      if (found) await redis.set(`dive:look:${promptId}:${norm(found)}`, found, { ex: LOOK_KEEP });
    }
  } catch {}
  return found;
}
const deepHit = (answer: string): Hit => ({ answer: answer.toUpperCase(), tier: DEEP, depth: TIERS[DEEP].depth });

export async function GET(req: Request) {
  if (off()) return fail("not found", 404);
  const params = new URL(req.url).searchParams;
  const look = params.get("look");
  if (look) {
    const q = params.get("q") ?? "";
    const found = await lookUp(look, q);
    return NextResponse.json({ answer: found ? deepHit(found).answer : null });
  }
  const redis = getRedis();
  if (!redis) return fail("offline", 503);
  const dive = Number(params.get("dive")) || diveNumber();
  try {
    const said = params.get("said");
    if (said) {
      const mine = said.length >= 8 && said.length <= 100 ? await redis.get<Stored>(`dive:${dive}:dev:${hash(said).slice(0, 32)}`) : null;
      if (!mine) return fail("dive first", 403);
      const [n, ...lists] = await Promise.all([
        redis.get<number>(`dive:${dive}:n`),
        ...Array.from({ length: PER_DAY }, (_, i) => redis.hgetall<Record<string, number>>(`dive:${dive}:a:${i}`)),
      ]);
      const out = lists.map((l) =>
        Object.entries((l ?? {}) as Record<string, number>)
          .map(([a, c]) => ({ a, n: Number(c) || 0 }))
          .filter((x) => x.n > 0)
          .sort((x, y) => x.n - y.n)
          .slice(0, 60),
      );
      return NextResponse.json({ players: Number(n) || 0, said: out });
    }
    if (params.get("board")) {
      const me = params.get("me") ?? "";
      const [c, top, g] = await Promise.all([curve(redis, dive), board(redis, dive), ghosts(redis, dive, me.length >= 8 ? short(me) : "")]);
      return NextResponse.json({ ...c, top, ghosts: g });
    }
    return NextResponse.json(await curve(redis, dive));
  } catch {
    return fail("offline", 503);
  }
}

export async function POST(req: Request) {
  if (off()) return fail("not found", 404);
  const redis = getRedis();
  if (!redis) return fail("offline", 503);
  let body: { dive?: unknown; device?: unknown; answers?: unknown; act?: unknown; name?: unknown; owner?: unknown; text?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail("bad request");
  }
  const dive = Number(body.dive);
  const device = typeof body.device === "string" ? body.device : "";
  const today = diveNumber();
  // today's dive (or yesterday's, for someone who started just before midnight)
  if (!Number.isInteger(dive) || dive < today - 1 || dive > today) return fail("that dive is over");
  if (device.length < 8 || device.length > 100) return fail("bad request");
  if (body.act === "name") return putName(redis, dive, device, body.name, body.owner);
  if (body.act === "week") return weekBoard(redis, device, body.owner);
  if (body.act === "duel") return duel(redis, device, body as Record<string, unknown>);
  if (body.act === "note") return putNote(redis, dive, device, body.text);
  if (!Array.isArray(body.answers) || body.answers.length !== PER_DAY) return fail("bad request");

  // only answers that are really on the list count (the server checks them again)
  const prompts = promptsForDive(dive);
  const hits = await Promise.all(
    prompts.map(async (p, i) => {
      const a = (body.answers as unknown[])[i];
      if (typeof a !== "string" || a.length > 60) return null;
      const listed = byName(p, a);
      if (listed) return listed;
      // not on our lists: was it found by THE BIG LOOKUP? (remembered, or asked again)
      const found = await lookUp(p.id, a);
      return found ? deepHit(found) : null;
    }),
  );

  try {
    const devKey = `dive:${dive}:dev:${hash(device).slice(0, 32)}`;
    const before = await redis.get<Stored>(devKey);
    if (before && Array.isArray(before.depths)) {
      const c = await curve(redis, dive);
      return NextResponse.json({ ...before, ...c, better: better(before.total, c.hist, c.players), again: true });
    }
    // count this diver and their answers
    const players = await redis.incr(`dive:${dive}:n`);
    const counts = await Promise.all(hits.map((h, i) => (h ? redis.hincrby(`dive:${dive}:a:${i}`, h.answer, 1) : Promise.resolve(0))));
    const depths = hits.map((h, i) => (h ? liveDepth(h.depth, counts[i], players) : 0));
    const total = depths.reduce((a, b) => a + b, 0);
    const stored: Stored = { answers: hits.map((h) => (h ? h.answer : null)), depths, total };
    await Promise.all([
      redis.hincrby(`dive:${dive}:h`, String(Math.floor(total / BUCKET)), 1),
      redis.set(devKey, stored, { ex: KEEP }),
      redis.expire(`dive:${dive}:n`, KEEP),
      redis.expire(`dive:${dive}:h`, KEEP),
      ...hits.map((h, i) => (h ? redis.expire(`dive:${dive}:a:${i}`, KEEP) : Promise.resolve(0))),
      // for the ghost subs
      redis.lpush<Ghost>(`dive:${dive}:g`, { k: short(device), d: depths, t: total }),
    ]);
    await Promise.all([redis.ltrim(`dive:${dive}:g`, 0, 299), redis.expire(`dive:${dive}:g`, KEEP)]);
    const c = await curve(redis, dive);
    return NextResponse.json({ ...stored, ...c, better: better(total, c.hist, c.players) });
  } catch {
    return fail("offline", 503);
  }
}

// ---- TODAY'S BOARD: put your name next to the depth you already dove today
async function putName(redis: NonNullable<ReturnType<typeof getRedis>>, dive: number, device: string, name: unknown, ownerCode: unknown) {
  if (typeof name !== "string") return fail("bad request");
  const clean = cleanName(name);
  if (clean.length < 2) return fail("name too short");
  if (BLOCKED.some((w) => lettersOnly(clean).includes(w))) return fail("pick another name");
  try {
    // one name change every few seconds per device is plenty
    const allowed = await redis.set(`dive:limit:${short(device)}`, 1, { nx: true, ex: 4 });
    if (!allowed) return fail("slow down", 429);
    const mine = await redis.get<Stored>(`dive:${dive}:dev:${hash(device).slice(0, 32)}`);
    if (!mine || !Array.isArray(mine.depths)) return fail("dive first");
    if (await redis.sismember(BANNED_KEY, clean)) return fail("pick another name");
    const owner = isOwner(ownerCode);
    if (isReserved(clean)) {
      if (!owner) return fail("name reserved");
    } else {
      // the same name lock as the scoreboards: a name belongs to the device that used it first
      const lockKey = OWNER_PREFIX + clean;
      const deviceHash = hash(device);
      await redis.set(lockKey, deviceHash, { nx: true });
      const lockedTo = await redis.get<string>(lockKey);
      if (lockedTo !== deviceHash && !owner) return fail("name taken");
    }
    const k = short(device);
    const before = await redis.hget<string>(`dive:${dive}:nm`, k);
    if (before && before !== clean) {
      await redis.zrem(`dive:${dive}:top`, before);
      // your note follows you to the new name
      const note = await redis.hget<string>(`dive:${dive}:note`, before);
      if (note) await Promise.all([redis.hdel(`dive:${dive}:note`, before), redis.hset(`dive:${dive}:note`, { [clean]: note })]);
    }
    await Promise.all([
      redis.zadd(`dive:${dive}:top`, { score: mine.total, member: clean }),
      redis.hset(`dive:${dive}:nm`, { [k]: clean }),
    ]);
    await Promise.all([redis.expire(`dive:${dive}:top`, KEEP), redis.expire(`dive:${dive}:nm`, KEEP)]);
    await creditWeek(redis, dive, k, clean, mine.total);
    const deeper = await redis.zcount(`dive:${dive}:top`, `(${mine.total}`, "+inf"); // names deeper than you
    return NextResponse.json({ top: await board(redis, dive), rank: Number(deeper) + 1, name: clean });
  } catch {
    return fail("offline", 503);
  }
}

// ---- THE WEEKLY BOARD
const WEEK_KEEP = 70 * 86400;
type Redis = NonNullable<ReturnType<typeof getRedis>>;
// a day's depth goes onto the name's weekly total, once per device per dive (a rename moves it to the new name)
async function creditWeek(redis: Redis, dive: number, k: string, name: string, total: number) {
  const wk = weekOf(dive);
  const field = `${k}:${dive}`;
  const was = await redis.hget<string>(`dive:w:${wk}:cr`, field);
  if (was === name) return;
  if (was) {
    const left = await redis.zincrby(`dive:w:${wk}:top`, -total, was);
    if (Number(left) <= 0) await redis.zrem(`dive:w:${wk}:top`, was);
  }
  await Promise.all([
    redis.zincrby(`dive:w:${wk}:top`, total, name),
    redis.hset(`dive:w:${wk}:cr`, { [field]: name }),
    redis.hset(`dive:w:${wk}:who`, { [name]: k }),
  ]);
  await Promise.all([redis.expire(`dive:w:${wk}:top`, WEEK_KEEP), redis.expire(`dive:w:${wk}:cr`, WEEK_KEEP), redis.expire(`dive:w:${wk}:who`, WEEK_KEEP)]);
}
async function weekTop(redis: Redis, wk: number, n: number) {
  const raw = (await redis.zrange(`dive:w:${wk}:top`, 0, n - 1, { rev: true, withScores: true })) as (string | number)[];
  const top: { name: string; score: number }[] = [];
  for (let i = 0; i < raw.length; i += 2) top.push({ name: String(raw[i]), score: Number(raw[i + 1]) });
  return top;
}
// a finished week's winner: crowned once (the first time anyone asks), the win goes to the device behind the name
async function crown(redis: Redis, wk: number): Promise<{ name: string; score: number } | null> {
  const saved = await redis.get<{ name: string; score: number } | "">(`dive:w:${wk}:winner`);
  if (saved !== null && saved !== undefined) return saved || null;
  const first = await redis.set(`dive:w:${wk}:won`, 1, { nx: true, ex: WEEK_KEEP });
  if (!first) return null; // (someone else is crowning it right now)
  const [best] = await weekTop(redis, wk, 1);
  if (!best || best.score <= 0) {
    await redis.set(`dive:w:${wk}:winner`, "", { ex: WEEK_KEEP });
    return null;
  }
  const dev = await redis.hget<string>(`dive:w:${wk}:who`, best.name);
  await Promise.all([
    redis.set(`dive:w:${wk}:winner`, best, { ex: WEEK_KEEP }),
    dev ? redis.hincrby("dive:wins", dev, 1) : Promise.resolve(0),
  ]);
  return best;
}
// The first time a week's board is asked for: the names already on this week's daily boards (from before the weekly
// board existed, or from a day nobody opened it) are added up, so nobody's days go missing.
async function catchUp(redis: Redis, wk: number, today: number) {
  const first = await redis.set(`dive:w:${wk}:bf`, 1, { nx: true, ex: WEEK_KEEP });
  if (!first) return;
  for (let d = today; d >= Math.max(1, today - 6) && weekOf(d) === wk; d--) {
    const names = await redis.hgetall<Record<string, string>>(`dive:${d}:nm`);
    const raw = (await redis.zrange(`dive:${d}:top`, 0, -1, { withScores: true })) as (string | number)[];
    const score = new Map<string, number>();
    for (let i = 0; i < raw.length; i += 2) score.set(String(raw[i]), Number(raw[i + 1]));
    for (const [k, name] of Object.entries(names ?? {})) if (score.has(String(name))) await creditWeek(redis, d, k, String(name), score.get(String(name))!);
  }
}
async function weekBoard(redis: Redis, device: string, ownerCode: unknown) {
  try {
    const today = diveNumber();
    const wk = weekOf(today);
    await catchUp(redis, wk, today);
    const top = await weekTop(redis, wk, 10);
    const last = await crown(redis, wk - 1);
    const wins = await redis.hget<number>("dive:wins", short(device));
    // (PINKMANE's own device has the custom sub open, to show it off)
    const mine = isOwner(ownerCode) ? Math.max(WINS_FOR_CUSTOM, Number(wins) || 0) : Number(wins) || 0;
    return NextResponse.json({ week: wk, top, daysLeft: daysLeftInWeek(today), last, wins: mine, need: WINS_FOR_CUSTOM });
  } catch {
    return fail("offline", 503);
  }
}

// ---- HEAD TO HEAD
const DUEL_KEEP = 3600;
const DUEL_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
type DuelWho = { k: string; name: string };
type DuelMeta = { seed: number; host: DuelWho; had?: string[] };
// the prompts a diver has had lately (sent by their own browser), so a head to head doesn't ask the same ones again
const hadList = (raw: unknown): string[] => (Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string" && /^[a-z0-9-]{2,24}$/.test(x)).slice(-150) : []);
type DuelAnswer = { a: string; d: number; t: number };
const duelKey = (code: string) => `dive:duel:${code}`;
function duelName(raw: unknown, ownerCode: unknown): string | null {
  const clean = cleanName(typeof raw === "string" ? raw : "");
  if (clean.length < 2) return "DIVER";
  if (BLOCKED.some((w) => lettersOnly(clean).includes(w))) return null;
  if (isReserved(clean) && !isOwner(ownerCode)) return null;
  return clean;
}
// the room as this diver may see it
async function duelState(redis: Redis, code: string, k: string) {
  const base = duelKey(code);
  const meta = await redis.get<DuelMeta>(base);
  if (!meta || !meta.host) return null;
  const p2 = await redis.get<DuelWho>(`${base}:p2`);
  const round = Number(await redis.get<number>(`${base}:r`)) || 0;
  const start = Number(await redis.get<number>(`${base}:s:${round}`)) || 0;
  const seat = meta.host.k === k ? 0 : p2 && p2.k === k ? 1 : -1;
  // (what either diver had lately, and what this room already asked in the rounds before, comes last)
  const had = [...(meta.had ?? []), ...hadList(await redis.get<string[]>(`${base}:had2`))];
  const daily = promptsForDive(diveNumber()).map((p) => p.id);
  let prompts = duelPrompts(meta.seed, daily, had);
  for (let r = 1; r <= round; r++) {
    had.push(...prompts.map((p) => p.id));
    prompts = duelPrompts(meta.seed + r * 7919, daily, had);
  }
  const a0 = (await redis.hgetall<Record<string, DuelAnswer>>(`${base}:a:${round}:0`)) ?? {};
  const a1 = (await redis.hgetall<Record<string, DuelAnswer>>(`${base}:a:${round}:1`)) ?? {};
  const skips = (await redis.hgetall<Record<string, number>>(`${base}:sk:${round}`)) ?? {};
  const now = Date.now();
  // when each prompt starts and ends: 20 seconds each, cut short the moment both divers have answered
  const starts: number[] = [];
  const ends: number[] = [];
  let t = start;
  for (let i = 0; i < DUEL.rounds; i++) {
    starts.push(t);
    const cut = Number(skips[String(i)]) || 0;
    const end = cut ? Math.min(t + DUEL.seconds * 1000, cut) : t + DUEL.seconds * 1000;
    ends.push(end);
    t = end + DUEL.gap * 1000;
  }
  const phase = !p2 || !start ? "wait" : now < start ? "count" : now >= ends[DUEL.rounds - 1] ? "done" : "play";
  let idx = 0;
  for (let i = 0; i < DUEL.rounds; i++) if (now >= starts[i]) idx = i;
  const shown = phase === "done" ? DUEL.rounds : phase === "play" ? idx + 1 : 0;
  const answers = [a0, a1];
  const players = [meta.host, p2].map((who, sIdx) => {
    if (!who) return null;
    const mine = answers[sIdx];
    const rounds = Array.from({ length: DUEL.rounds }, (_, i) => {
      const e = mine[String(i)];
      if (!e || typeof e.a !== "string") return { done: false, d: 0, a: null as string | null, t: -1 };
      // the other diver's answer stays hidden until you've answered that prompt yourself (or its time is up)
      const open = sIdx === seat || !!answers[seat === 0 ? 0 : 1]?.[String(i)] || now >= ends[i];
      return { done: true, d: Number(e.d) || 0, a: open ? e.a : null, t: Number(e.t) || 0 };
    });
    return { name: who.name, total: rounds.reduce((sum, r) => sum + r.d, 0), rounds };
  });
  return { code, round, seat, now, phase, start, idx, starts, ends, seconds: DUEL.seconds, gap: DUEL.gap, prompts: prompts.slice(0, shown).map((p) => ({ id: p.id, q: p.q, cat: p.cat })), players, all: prompts };
}
async function duel(redis: Redis, device: string, body: Record<string, unknown>) {
  const k = short(device);
  const op = body.op;
  const send = async (code: string) => {
    const st = await duelState(redis, code, k);
    if (!st) return fail("no such room", 404);
    if (st.seat < 0) return fail("room is full");
    const pub: Record<string, unknown> = { ...st };
    delete pub.all; // (the prompts still to come stay on the server)
    return NextResponse.json(pub);
  };
  try {
    if (op === "make") {
      const name = duelName(body.name, body.owner);
      if (!name) return fail("pick another name");
      const allowed = await redis.set(`dive:duel:limit:${k}`, 1, { nx: true, ex: 3 });
      if (!allowed) return fail("slow down", 429);
      for (let tries = 0; tries < 6; tries++) {
        let code = "";
        for (let i = 0; i < 4; i++) code += DUEL_LETTERS[Math.floor(Math.random() * DUEL_LETTERS.length)];
        const meta: DuelMeta = { seed: Math.floor(Math.random() * 1e9), host: { k, name }, had: hadList(body.had) };
        const made = await redis.set(duelKey(code), meta, { nx: true, ex: DUEL_KEEP });
        if (made) return send(code);
      }
      return fail("offline", 503);
    }
    const code = typeof body.code === "string" ? body.code.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4) : "";
    if (code.length !== 4) return fail("no such room", 404);
    const base = duelKey(code);
    if (op === "join") {
      const meta = await redis.get<DuelMeta>(base);
      if (!meta || !meta.host) return fail("no such room", 404);
      if (meta.host.k !== k) {
        const name = duelName(body.name, body.owner);
        if (!name) return fail("pick another name");
        const me: DuelWho = { k, name };
        // (before the second diver is in, so the prompts never change once the round has started)
        await redis.set(`${base}:had2`, hadList(body.had), { nx: true, ex: DUEL_KEEP });
        await redis.set(`${base}:p2`, me, { nx: true, ex: DUEL_KEEP });
        const p2 = await redis.get<DuelWho>(`${base}:p2`);
        if (!p2 || p2.k !== k) return fail("room is full");
        await redis.set(`${base}:s:0`, Date.now() + DUEL.countdown * 1000, { nx: true, ex: DUEL_KEEP });
        await redis.expire(base, DUEL_KEEP);
      }
      return send(code);
    }
    if (op === "poll") return send(code);
    const st = await duelState(redis, code, k);
    if (!st) return fail("no such room", 404);
    if (st.seat < 0) return fail("room is full");
    if (op === "answer") {
      const i = Number(body.i);
      const typed = typeof body.answer === "string" ? body.answer.slice(0, 60) : "";
      // only the prompt that is on right now (with a second of grace for a slow connection)
      if (st.phase !== "play" || i !== st.idx || st.now > st.ends[i] + 1200 || !typed) return send(code);
      const p = st.all[i];
      let hit = byName(p, typed);
      if (!hit) {
        const found = await lookUp(p.id, typed);
        if (found) hit = deepHit(found);
      }
      if (!hit) return NextResponse.json({ miss: true });
      const mineKey = `${base}:a:${st.round}:${st.seat}`;
      const entry: DuelAnswer = { a: hit.answer, d: hit.depth, t: hit.tier };
      await redis.hsetnx(mineKey, String(i), entry);
      await redis.expire(mineKey, DUEL_KEEP);
      // both have answered: no need to wait out the clock
      if (st.players[st.seat === 0 ? 1 : 0]?.rounds[i].done) {
        await redis.hsetnx(`${base}:sk:${st.round}`, String(i), Date.now());
        await redis.expire(`${base}:sk:${st.round}`, DUEL_KEEP);
      }
      return send(code);
    }
    if (op === "again") {
      if (st.phase === "done") {
        const next = st.round + 1;
        const first = await redis.set(`${base}:s:${next}`, Date.now() + DUEL.countdown * 1000, { nx: true, ex: DUEL_KEEP });
        if (first) {
          await redis.set(`${base}:r`, next, { ex: DUEL_KEEP });
          await Promise.all([redis.expire(base, DUEL_KEEP), redis.expire(`${base}:p2`, DUEL_KEEP), redis.expire(`${base}:had2`, DUEL_KEEP)]);
        }
      }
      return send(code);
    }
    return fail("bad request");
  } catch {
    return fail("offline", 503);
  }
}

// ---- A NOTE NEXT TO YOUR NAME on today's board ("hahaha", "too easy"...)
async function putNote(redis: NonNullable<ReturnType<typeof getRedis>>, dive: number, device: string, text: unknown) {
  if (typeof text !== "string") return fail("bad request");
  const note = cleanNote(text);
  if (note && BLOCKED.some((w) => lettersOnly(note.toUpperCase()).includes(w))) return fail("pick other words");
  try {
    const allowed = await redis.set(`dive:limit:${short(device)}`, 1, { nx: true, ex: 4 });
    if (!allowed) return fail("slow down", 429);
    const name = await redis.hget<string>(`dive:${dive}:nm`, short(device));
    if (!name) return fail("name first");
    if (note) await Promise.all([redis.hset(`dive:${dive}:note`, { [name]: note }), redis.expire(`dive:${dive}:note`, KEEP)]);
    else await redis.hdel(`dive:${dive}:note`, name);
    return NextResponse.json({ top: await board(redis, dive), note });
  } catch {
    return fail("offline", 503);
  }
}
