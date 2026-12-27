// /api/world/open : is PINKMANE WORLD open right now? (the rules are in ../door.ts)
//   GET                                   -> { open, owner }          owner = you're logged in with PINKMANE's Discord
//   POST { owner }                        -> { ok, open, hand }       checks the owner code (the door screen)
//   POST { owner, set: "open" | "auto" }  -> { ok, open, hand }       open by hand for a few hours / back to "only while live"

import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { getRedis, isOwner } from "../../scores/shared";
import { isOwnerAccount } from "../../auth/shared";
import { HAND_HOURS, HAND_KEY, openedByHand, worldDoor } from "../door";

export const dynamic = "force-dynamic";

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function GET(req: Request) {
  const door = await worldDoor();
  return NextResponse.json({ open: door.open, owner: isOwnerAccount(req) }, { headers: { "Cache-Control": "no-store" } });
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
  if (redis && !isOwnerAccount(req)) {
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
  if (!isOwner(code) && !isOwnerAccount(req)) return fail(403, "WRONG OWNER CODE");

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
  return NextResponse.json({ ok: true, open: door.open, hand: await openedByHand() }, { headers: { "Cache-Control": "no-store" } });
}
