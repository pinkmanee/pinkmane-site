// PINKMANE WORLD online: the site's side.
//
// A player's browser calls this to go online. It answers with a short pass (an Ably token) that only works for one room
// (world:PUBLIC, or world:ABCD for a room code), so the real key in your Vercel settings (ABLY_API_KEY) never leaves the site.
// The player's name is checked (the scoreboard's word filter; PINKMANE needs your owner code) and written into the pass
// ("id~NAME"); Ably stamps every message with it, so nobody can send messages under someone else's name.

import { NextResponse } from "next/server";
import { BLOCKED, isOwner, isReserved, lettersOnly } from "../../scores/shared";
import { cleanCode, cleanRacerName, isCode } from "../../../../game/kart/links";

export const dynamic = "force-dynamic";

const ABLY = "https://main.realtime.ably.net";
const PASS_HOURS = 3; // a pass works this long (the world asks for a new one before it runs out)
const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail(400, "BAD REQUEST");
  }
  const id = typeof body.id === "string" ? body.id : "";
  if (!/^[a-z0-9]{8,24}$/.test(id)) return fail(400, "BAD PLAYER ID");
  const key = process.env.ABLY_API_KEY?.trim();
  if (!key) return fail(503, "ABLY KEY MISSING (THE SITE CAN'T SEE IT)");
  if (!key.includes(":")) return fail(503, "ABLY KEY LOOKS WRONG (COPY THE WHOLE KEY)");

  const name = cleanRacerName(body.name);
  if (!name) return fail(400, "TYPE A NAME");
  const letters = lettersOnly(name);
  if (BLOCKED.some((w) => letters.includes(w))) return fail(400, "PICK ANOTHER NAME");
  if (isReserved(name) && !isOwner(body.owner)) return fail(400, "THAT NAME IS PINKMANE'S");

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
