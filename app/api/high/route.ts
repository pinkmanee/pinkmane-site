import { NextResponse } from "next/server";
import { BANNED_KEY, BLOCKED, cleanName, getRedis, hash, isOwner, isReserved, lettersOnly } from "../scores/shared";

// PINK HIGH, HEAD TO HEAD: 2 to 8 players in a room with a code. Everybody starts at the same moment,
// and the one who SURVIVES THE LONGEST wins. (The Top 10 of the game itself is on /api/scores, board "high".)
//   POST /api/high { op, device, ... }
//     op "make"  { name }            -> a new room with a 4-letter code (you are the host)
//     op "join"  { code, name }      -> you're in the room (up to 8 players)
//     op "start" { code }            -> the host starts the first round (needs 2 players): a 5 second countdown
//     op "poll"  { code }            -> how the room stands right now
//     op "state" { code, t, dead }   -> how you're doing: tenths of a second survived so far, and if you're out
//     op "again" { code }            -> after the end: a rematch in the same room
//   The round is over when everybody is out, or when the last one alive has passed everybody else's time.
//   A room is forgotten an hour after it was last used.

export const dynamic = "force-dynamic";

function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}
type Redis = NonNullable<ReturnType<typeof getRedis>>;
type Player = { d: string; name: string; t: number; dead: boolean };
type Room = { code: string; round: number; start: number; win: number; p: Player[] };
const ROOM_KEEP = 3600;
const COUNTDOWN = 5000; // ms between "start" and "go"
const ROOM_MAX = 8; // players in one room
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // (no I and O: they look like 1 and 0)
const roomKey = (code: string) => `high:duel:${code}`;
const freshPlayer = (d: string, name: string): Player => ({ d, name, t: 0, dead: false });

// the room as one player may see it (never the other devices' ids)
function roomView(room: Room, me: string) {
  return {
    code: room.code,
    round: room.round,
    start: room.start,
    now: Date.now(),
    win: room.win,
    seat: room.p.findIndex((x) => x.d === me),
    players: room.p.map((x) => ({ name: x.name, t: x.t, dead: x.dead })),
  };
}
// who won, if it's decided: everybody out -> the longest time. One left alive who has passed all the others -> that one.
function settle(room: Room) {
  if (room.win >= 0 || room.start === 0) return;
  const alive = room.p.filter((x) => !x.dead);
  const best = (list: Player[]) => list.reduce((m, x) => Math.max(m, x.t), 0);
  if (alive.length === 0) room.win = room.p.findIndex((x) => x.t === best(room.p));
  else if (alive.length === 1 && room.p.length > 1 && alive[0].t > best(room.p.filter((x) => x.dead))) room.win = room.p.indexOf(alive[0]);
}

// somebody who closed the game counts as out after 20 seconds of silence past their last time
function sweep(room: Room) {
  if (room.start === 0 || room.win >= 0) return false;
  const since = (Date.now() - room.start) / 100;
  let changed = false;
  for (const x of room.p)
    if (!x.dead && since - x.t > 200) {
      x.dead = true;
      changed = true;
    }
  return changed;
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
      const room: Room = { code, round: 1, start: 0, win: -1, p: [freshPlayer(me, name)] };
      if (await redis.set(roomKey(code), room, { nx: true, ex: ROOM_KEEP })) return NextResponse.json(roomView(room, me));
    }
    return fail("try again");
  }
  const code = typeof body.code === "string" ? body.code.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4) : "";
  if (code.length !== 4) return fail("no such room");
  const room = await redis.get<Room>(roomKey(code));
  if (!room || !Array.isArray(room.p)) return fail("no such room");
  let seat = room.p.findIndex((x) => x.d === me);
  const save = () => redis.set(roomKey(code), room, { ex: ROOM_KEEP });
  if (op === "join") {
    if (seat < 0) {
      if (room.p.length >= ROOM_MAX) return fail("room is full");
      if (room.start > 0 && room.win < 0) return fail("a round is on, wait for it to end");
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
    const t = Number(body.t);
    const since = (Date.now() - room.start) / 100; // tenths of a second since GO
    // (only while a round is on, a time can't go backwards, and nobody can have survived longer than the round has lasted)
    if (room.start > 0 && since >= 0 && room.win < 0 && !P.dead) {
      if (Number.isInteger(t) && t >= P.t && t <= since + 30) P.t = t;
      if (body.dead === true) P.dead = true;
      sweep(room);
      settle(room);
      await save();
    }
    return NextResponse.json(roomView(room, me));
  }
  if (op === "again") {
    if (room.start > 0 && room.win >= 0) {
      room.round += 1;
      room.win = -1;
      room.start = Date.now() + COUNTDOWN;
      room.p = room.p.map((x) => freshPlayer(x.d, x.name));
      await save();
    }
    return NextResponse.json(roomView(room, me));
  }
  // "poll"
  if (sweep(room)) {
    settle(room);
    await save();
  }
  return NextResponse.json(roomView(room, me));
}

export async function POST(req: Request) {
  const redis = getRedis();
  if (!redis) return fail("head to head not set up", 503);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return fail("bad request");
  try {
    return await duel(redis, body);
  } catch {
    return fail("head to head error", 500);
  }
}
