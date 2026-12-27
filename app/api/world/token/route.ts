// PINKMANE WORLD online: the site's side.
//
// A player's browser calls this to go online. It answers with a short pass (an Ably token) that only works for one room
// (world:PUBLIC, or world:ABCD for a room code), so the real key in your Vercel settings (ABLY_API_KEY) never leaves the site.
// The player's name is checked (the scoreboard's word filter; PINKMANE needs your owner code) and written into the pass
// ("id~NAME"); Ably stamps every message with it, so nobody can send messages under someone else's name.
// While the world is closed (PINKMANE isn't live) only PINKMANE gets a pass: see ../door.ts.

import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { BLOCKED, getRedis, isOwner, isReserved, lettersOnly } from "../../scores/shared";
import { isOwnerAccount } from "../../auth/shared";
import { cleanCode, cleanRacerName, isCode } from "../../../../game/kart/links";
import { hasOwnerPass, worldDoor } from "../door";

export const dynamic = "force-dynamic";

const ABLY = "https://main.realtime.ably.net";
const PASSES_PER_10_MIN = 20; // one visitor (one internet address) can ask for this many passes in 10 minutes
const PASS_HOURS = 3; // a pass works this long (the world asks for a new one before it runs out)
const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail(400, "BAD REQUEST");
  }
  if (typeof body.owner === "string") body.owner = body.owner.trim(); // (a stray space after the owner code doesn't count)
  const id = typeof body.id === "string" ? body.id : "";
  if (!/^[a-z0-9]{8,24}$/.test(id)) return fail(400, "BAD PLAYER ID");
  const key = process.env.ABLY_API_KEY?.trim();
  if (!key) return fail(503, "ABLY KEY MISSING (THE SITE CAN'T SEE IT)");
  if (!key.includes(":")) return fail(503, "ABLY KEY LOOKS WRONG (COPY THE WHOLE KEY)");

  // a limit per visitor, so nobody can fill the world with fake players from a script (PINKMANE's owner code skips it)
  const ownerOk = isOwner(body.owner) || isOwnerAccount(req); // the owner code, or logged in with PINKMANE's Discord
  if (!ownerOk) {
    try {
      const redis = getRedis();
      if (redis) {
        const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
        const k = `pinkmane:world:pass:${createHash("sha256").update(ip).digest("hex").slice(0, 32)}`;
        const n = await redis.incr(k);
        if (n === 1) await redis.expire(k, 600);
        if (n > PASSES_PER_10_MIN) return fail(429, "TOO MANY TRIES · WAIT A FEW MINUTES");
      }
    } catch {
      // the counter is down: let people in
    }
  }

  // THE DOOR: the world only lets visitors in while PINKMANE is live (app/api/world/door.ts). PINKMANE always gets in.
  if (!ownerOk && !hasOwnerPass(req) && !(await worldDoor()).open) return fail(403, "THE WORLD IS CLOSED · IT OPENS WHEN PINKMANE IS LIVE");

  const name = cleanRacerName(body.name);
  if (!name) return fail(400, "TYPE A NAME");
  const letters = lettersOnly(name);
  if (BLOCKED.some((w) => letters.includes(w))) return fail(400, "PICK ANOTHER NAME");
  if (isReserved(name) && !ownerOk) return fail(400, body.owner ? "WRONG OWNER CODE (IT'S THE ONE YOU USE IN PINK KART)" : "THAT NAME IS PINKMANE'S · TYPE YOUR OWNER CODE");

  let room = "PUBLIC";
  if (typeof body.room === "string" && body.room.trim()) {
    room = cleanCode(body.room);
    if (!isCode(room)) return fail(400, "A ROOM CODE IS 4 LETTERS (NO I OR O)");
  }

  const clientId = `${id}~${name}`;
  const [keyName] = key.split(":");
  const res = await fetch(`${ABLY}/keys/${encodeURIComponent(keyName)}/requestToken`, {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(key).toString("base64")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      keyName,
      ttl: PASS_HOURS * 3600 * 1000,
      capability: JSON.stringify({ [`world:${room}`]: ["publish", "subscribe"] }),
      clientId,
      timestamp: Date.now(),
    }),
  });
  if (!res.ok) {
    console.error("PINKMANE WORLD: Ably refused the pass", res.status);
    return fail(502, `ABLY SAID NO (${res.status})`);
  }
  const pass = (await res.json()) as { token: string; expires: number };
  return NextResponse.json({ token: pass.token, expires: pass.expires, clientId, name, room });
}
