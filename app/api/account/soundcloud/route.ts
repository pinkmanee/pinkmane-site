// /api/account/soundcloud
//   POST { like: "<a soundcloud.com song link>" } -> { ok }   likes that song on the player's own SoundCloud (they pressed ♥)
//   DELETE -> { ok }                                         disconnects SoundCloud from the account (their pass is thrown away)
// Only PINKMANE's own songs can be liked from here (links on soundcloud.com/pinkmanee).

import { NextResponse } from "next/server";
import { getRedis } from "../../scores/shared";
import { whoIs } from "../../auth/shared";
import { SC_API, scAccess, scKey } from "../../auth/soundcloud/sc";

export const dynamic = "force-dynamic";
const ARTIST = "pinkmanee"; // soundcloud.com/pinkmanee
const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const me = whoIs(req);
  if (!me) return fail(401, "NOT LOGGED IN");
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail(400, "BAD REQUEST");
  }
  const link = typeof body.like === "string" ? body.like.trim() : "";
  let u: URL;
  try {
    u = new URL(link);
  } catch {
    return fail(400, "NOT A SONG LINK");
  }
  const parts = u.pathname.split("/").filter(Boolean);
  if (u.hostname.replace(/^(www|m)\./, "") !== "soundcloud.com" || parts[0]?.toLowerCase() !== ARTIST || parts.length < 2) return fail(400, "ONLY PINKMANE'S SONGS");
  const redis = getRedis();
  if (redis) {
    const n = await redis.incr(`acct:likelimit:${me.id}`);
    if (n === 1) await redis.expire(`acct:likelimit:${me.id}`, 60);
    if (n > 10) return fail(429, "SLOW DOWN");
  }
  const access = await scAccess(me.id);
  if (!access) return fail(403, "CONNECT SOUNDCLOUD FIRST");
  const h = { Authorization: `OAuth ${access}`, accept: "application/json; charset=utf-8" };
  const song = `https://soundcloud.com/${parts.slice(0, 2).join("/")}`;
  const r = await fetch(`${SC_API}/resolve?url=${encodeURIComponent(song)}`, { headers: h });
  if (!r.ok) return fail(404, "COULDN'T FIND THAT SONG");
  const t = (await r.json()) as { id?: number; kind?: string };
  if (!t.id || (t.kind && t.kind !== "track")) return fail(404, "COULDN'T FIND THAT SONG");
  const like = await fetch(`${SC_API}/likes/tracks/${t.id}`, { method: "POST", headers: h });
  if (!like.ok) return fail(502, "SOUNDCLOUD SAID NO");
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const me = whoIs(req);
  if (!me) return fail(401, "NOT LOGGED IN");
  const redis = getRedis();
  if (redis) await redis.del(scKey(me.id));
  return NextResponse.json({ ok: true });
}
