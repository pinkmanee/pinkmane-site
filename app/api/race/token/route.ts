// GHOST RACES online (PINK JUNGLE, PINK JETPACK...): the site's side of a lobby.
//
// A player's browser calls this to CREATE a lobby or JOIN one. It answers with a short pass (an Ably token) that only works
// for that one lobby (channel race:CODE), so the real key in your Vercel settings (ABLY_API_KEY) never leaves the site.
// It remembers for 6 hours who created each lobby: the game only takes the board from that player (the host).
// Names are checked like everywhere else (the scoreboard's word filter; PINKMANE needs your owner code).

import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { BLOCKED, getRedis, isOwner, isReserved, lettersOnly } from "../../scores/shared";
import { isOwnerAccount } from "../../auth/shared";
import { CODE_LETTERS, cleanCode, cleanRacerName, isCode } from "../../../../game/kart/links";

export const dynamic = "force-dynamic";

const ABLY = "https://main.realtime.ably.net";
const LOBBY_HOURS = 6;
const PASS_HOURS = 3;
const PASSES_PER_10_MIN = 30; // one visitor (one internet address) can open this many lobbies / joins in 10 minutes

type Lobby = { host: string };
const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail(400, "BAD REQUEST");
  }
  if (typeof body.owner === "string") body.owner = body.owner.trim();
  const action = body.action;
  const ownerOk = isOwner(body.owner) || isOwnerAccount(req);
  const id = typeof body.id === "string" ? body.id : "";
  if (!/^[a-z0-9]{8,24}$/.test(id)) return fail(400, "BAD PLAYER ID");

  const key = process.env.ABLY_API_KEY?.trim();
  const redis = getRedis();
  if (!key) return fail(503, "ABLY KEY MISSING (THE SITE CAN'T SEE IT)");
  if (!key.includes(":")) return fail(503, "ABLY KEY LOOKS WRONG (COPY THE WHOLE KEY)");
  if (!redis) return fail(503, "ONLINE ISN'T SET UP YET (DATABASE)");

  if (action !== "renew" && !ownerOk) {
    try {
      const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
      const k = `pinkmane:race:pass:${createHash("sha256").update(ip).digest("hex").slice(0, 32)}`;
      const n = await redis.incr(k);
      if (n === 1) await redis.expire(k, 600);
      if (n > PASSES_PER_10_MIN) return fail(429, "TOO MANY TRIES · WAIT A FEW MINUTES");
    } catch {}
  }

  const name = cleanRacerName(body.name);
  if (action === "create" || action === "join") {
    if (!name) return fail(400, "TYPE A NAME");
    if (BLOCKED.some((w) => lettersOnly(name).includes(w))) return fail(400, "PICK ANOTHER NAME");
    if (isReserved(name) && !ownerOk) return fail(400, "THAT NAME IS PINKMANE'S");
  }

  let code = "";
  let lobby: Lobby | null = null;
  if (action === "create") {
    for (let tries = 0; tries < 12 && !lobby; tries++) {
      let c = "";
      for (let i = 0; i < 4; i++) c += CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)];
      const ok = await redis.set(`race:lobby:${c}`, JSON.stringify({ host: id }), { nx: true, ex: LOBBY_HOURS * 3600 });
      if (ok) {
        code = c;
        lobby = { host: id };
      }
    }
    if (!lobby) return fail(503, "TRY AGAIN");
  } else if (action === "join" || action === "renew") {
    code = cleanCode(body.code);
    if (!isCode(code)) return fail(400, "THE CODE IS 4 LETTERS");
    const raw = await redis.get(`race:lobby:${code}`);
    if (!raw) return fail(404, "NO LOBBY WITH THAT CODE");
    lobby = (typeof raw === "string" ? JSON.parse(raw) : raw) as Lobby;
  } else return fail(400, "BAD REQUEST");

  const [keyName] = key.split(":");
  const res = await fetch(`${ABLY}/keys/${encodeURIComponent(keyName)}/requestToken`, {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(key).toString("base64")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      keyName,
      ttl: PASS_HOURS * 3600 * 1000,
      capability: JSON.stringify({ [`race:${code}`]: ["publish", "subscribe"] }),
      clientId: id,
      timestamp: Date.now(),
    }),
  });
  if (!res.ok) {
    console.error("GHOST RACE: Ably refused the pass", res.status);
    return fail(502, `ABLY SAID NO (${res.status})`);
  }
  const pass = (await res.json()) as { token: string; expires: number };
  return NextResponse.json({ code, token: pass.token, expires: pass.expires, host: lobby.host, name });
}
