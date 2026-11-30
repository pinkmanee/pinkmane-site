// PINKMANE'S RADIO: the song PINKMANE WORLD's background music is on right now, so the games play the SAME song
// (in step) for everybody who came from the world. PINKMANE's own world tab sets it; everyone else only reads it.
//
//   GET  /api/radio                                       -> { now, radio: { file, title, sc, t0, on } | null }
//   POST { file, title, sc, pos, on, owner }  (PINKMANE)  -> saved (t0 = when the song started, worked out from pos)

import { NextResponse } from "next/server";
import { getRedis, isOwner } from "../scores/shared";
import { isOwnerAccount } from "../auth/shared";

export const dynamic = "force-dynamic";
const KEY = "radio:now";
type Radio = { file: string; title: string; sc: string; t0: number; on: boolean };

export async function GET() {
  const redis = getRedis();
  if (!redis) return NextResponse.json({ now: Date.now(), radio: null });
  try {
    return NextResponse.json({ now: Date.now(), radio: (await redis.get<Radio>(KEY)) ?? null });
  } catch {
    return NextResponse.json({ now: Date.now(), radio: null });
  }
}

export async function POST(req: Request) {
  const redis = getRedis();
  if (!redis) return NextResponse.json({ error: "offline" }, { status: 503 });
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  if (!isOwner(typeof b.owner === "string" ? b.owner.trim() : "") && !isOwnerAccount(req)) return NextResponse.json({ error: "ONLY PINKMANE CAN DO THAT" }, { status: 403 });
  const file = typeof b.file === "string" ? b.file : "";
  // only songs from the site's own music folder
  if (!/^\/music\/[A-Za-z0-9 _.,()'&%+\-]{1,120}\.(mp3|ogg|wav|m4a)$/i.test(file)) return NextResponse.json({ error: "bad song" }, { status: 400 });
  const txt = (v: unknown, n: number) => String(v ?? "").replace(/[<>"]/g, "").slice(0, n);
  const pos = Math.max(0, Math.min(3600, Number(b.pos) || 0));
  const sc = typeof b.sc === "string" && /^https:\/\/soundcloud\.com\/[A-Za-z0-9_\-/]{1,120}$/.test(b.sc) ? b.sc : "";
  const radio: Radio = { file, title: txt(b.title, 80), sc, t0: Date.now() - Math.round(pos * 1000), on: b.on !== false };
  await redis.set(KEY, radio, { ex: 3 * 3600 });
  return NextResponse.json({ ok: true });
}
