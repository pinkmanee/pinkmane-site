// /api/world/open : is PINKMANE WORLD open right now? (the rules are in ../door.ts)
//   GET                                   -> { open, owner }          owner = PINKMANE's Discord, or this browser typed the owner code before
//   POST { owner }                        -> { ok, open, hand }       checks the owner code (the door screen)
//   POST { owner, set: "open" | "auto" }  -> { ok, open, hand }       open by hand for a few hours / back to "only while live"

import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { getRedis, isOwner } from "../../scores/shared";
import { isOwnerAccount } from "../../auth/shared";
import { HAND_HOURS, HAND_KEY, OWNER_COOKIE, OWNER_DAYS, hasOwnerPass, makeOwnerPass, openedByHand, worldDoor } from "../door";

export const dynamic = "force-dynamic";

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function GET(req: Request) {
  const door = await worldDoor();
  return NextResponse.json({ open: door.open, owner: isOwnerAccount(req) || hasOwnerPass(req) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail(400, "BAD REQUEST");
  }
  const code = typeof body.owner === "string" ? body.owner.trim() : "";
  const redis = getRedis();
  // a few guesses per visitor, so nobody can try owner codes all day
  const known = isOwnerAccount(req) || hasOwnerPass(req); // already known as PINKMANE: no code needed
  if (redis && !known) {
    try {
      const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
      const k = `pinkmane:world:doortry:${createHash("sha256").update(ip).digest("hex").slice(0, 32)}`;
      const n = await redis.incr(k);
      if (n === 1) await redis.expire(k, 600);
      if (n > 12) return fail(429, "TOO MANY TRIES · WAIT A FEW MINUTES");
    } catch {
      // the counter is down: carry on
    }
  }
  if (!isOwner(code) && !known) return fail(403, "WRONG OWNER CODE");

  if (body.set === "open" || body.set === "auto") {
    if (!redis) return fail(503, "THE DATABASE IS OFFLINE · THE SWITCH CAN'T BE SAVED");
    try {
      if (body.set === "open") await redis.set(HAND_KEY, 1, { ex: HAND_HOURS * 3600 });
      else await redis.del(HAND_KEY);
    } catch {
      return fail(503, "THE DATABASE IS OFFLINE · THE SWITCH CAN'T BE SAVED");
    }
  }
  const door = await worldDoor();
  const res = NextResponse.json({ ok: true, open: door.open, hand: await openedByHand() }, { headers: { "Cache-Control": "no-store" } });
  // remember this browser as PINKMANE's (see ../door.ts), so the code isn't asked every time
  const pass = makeOwnerPass();
  if (pass) res.cookies.set(OWNER_COOKIE, pass, { path: "/", httpOnly: true, secure: true, sameSite: "lax", maxAge: OWNER_DAYS * 86400 });
  return res;
}
