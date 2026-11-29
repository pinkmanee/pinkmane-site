// /api/account : your account and what's saved on it.
//   GET    -> { enabled, discord, soundcloud, user: { name, avatar, owner, sc } | null, data }   (which logins are set up)
//   POST   { data: { look?, nick?, orb? } } -> { ok }                  saves your PINKMANE WORLD character, nickname and orb
//   POST   { act: "logout" } -> { ok }                                 logs this browser out
//   DELETE -> { ok }                                                   deletes the account and everything saved on it
// Only the logged-in player can read or change their own account (the signed pass in their browser says who they are).

import { NextResponse } from "next/server";
import { BLOCKED, getRedis, isReserved, lettersOnly } from "../scores/shared";
import { cleanRacerName } from "../../../game/kart/links";
import { SESSION_COOKIE, authSettings, isOwnerAccount, scSettings, whoIs } from "../auth/shared";
import { scKey, type ScLink } from "../auth/soundcloud/sc";

export const dynamic = "force-dynamic";

type Saved = { look?: string; nick?: string; orb?: number; at?: number };
const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function GET(req: Request) {
  const discord = !!authSettings(), soundcloud = !!scSettings();
  const enabled = discord || soundcloud;
  const me = whoIs(req);
  if (!me) return NextResponse.json({ enabled, discord, soundcloud, user: null, data: null });
  const redis = getRedis();
  const data = redis ? ((await redis.get<Saved>(`acct:${me.id}:data`)) ?? null) : null;
  const sc = redis ? await redis.get<ScLink>(scKey(me.id)) : null;
  return NextResponse.json({ enabled, discord, soundcloud, user: { name: me.name, avatar: me.avatar ?? null, owner: isOwnerAccount(req), sc: sc ? sc.name : null }, data });
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail(400, "BAD REQUEST");
  }
  if (body.act === "logout") {
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  }
  const me = whoIs(req);
  if (!me) return fail(401, "NOT LOGGED IN");
  const redis = getRedis();
  if (!redis) return fail(503, "SAVING IS OFFLINE");
  const d = (body.data ?? {}) as Record<string, unknown>;
  try {
    // a few saves a minute is plenty
    const n = await redis.incr(`acct:limit:${me.id}`);
    if (n === 1) await redis.expire(`acct:limit:${me.id}`, 60);
    if (n > 40) return fail(429, "SLOW DOWN");
    const key = `acct:${me.id}:data`;
    const old = (await redis.get<Saved>(key)) ?? {};
    const next: Saved = { ...old, at: Date.now() };
    // only these things are kept, each checked: nothing else a browser sends is stored
    if (typeof d.look === "string" && /^1(-[0-9a-f]{1,6}){13,20}$/.test(d.look) && d.look.length <= 120) next.look = d.look;
    if (typeof d.nick === "string") {
      const nick = cleanRacerName(d.nick);
      if (nick && (!isReserved(nick) || isOwnerAccount(req)) && !BLOCKED.some((w) => lettersOnly(nick).includes(w))) next.nick = nick;
    }
    if (d.orb === 1 || d.orb === 2) next.orb = Math.max(old.orb ?? 0, d.orb); // (an orb is never lost)
    await redis.set(key, next);
    return NextResponse.json({ ok: true });
  } catch {
    return fail(503, "SAVING IS OFFLINE");
  }
}

export async function DELETE(req: Request) {
  const me = whoIs(req);
  if (!me) return fail(401, "NOT LOGGED IN");
  const redis = getRedis();
  try {
    if (redis) await redis.del(`acct:${me.id}`, `acct:${me.id}:data`, `acct:limit:${me.id}`, scKey(me.id));
  } catch {
    return fail(503, "COULDN'T DELETE RIGHT NOW, TRY AGAIN");
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
