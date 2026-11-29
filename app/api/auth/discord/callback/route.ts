// /api/auth/discord/callback : Discord sends the player back here after they pressed "Authorize".

import { NextResponse } from "next/server";
import { getRedis } from "../../../scores/shared";
import { SESSION_COOKIE, SESSION_DAYS, STATE_COOKIE, authSettings, cookie, makePass, safeNext } from "../../shared";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const s = authSettings();
  const [wantState, nextRaw] = (cookie(req, STATE_COOKIE) || "|").split("|");
  const next = safeNext(nextRaw || null);
  const back = (why: string) => {
    const to = new URL(next, url.origin);
    to.searchParams.set("login", why);
    const res = NextResponse.redirect(to);
    res.cookies.set(STATE_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  };
  if (!s) return back("off");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state || !wantState || state !== wantState) return back("cancelled");

  try {
    // swap the one-time code for a short-lived Discord pass, then ask Discord who this is
    const tok = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: s.clientId, client_secret: s.clientSecret, grant_type: "authorization_code", code, redirect_uri: `${url.origin}/api/auth/discord/callback` }),
    });
    if (!tok.ok) return back("failed");
    const { access_token } = (await tok.json()) as { access_token?: string };
    if (!access_token) return back("failed");
    const me = await fetch("https://discord.com/api/users/@me", { headers: { Authorization: `Bearer ${access_token}` } });
    if (!me.ok) return back("failed");
    const u = (await me.json()) as { id?: string; username?: string; global_name?: string | null; avatar?: string | null };
    if (!u.id || !/^\d{5,25}$/.test(u.id)) return back("failed");

    const id = `d:${u.id}`;
    const name = String(u.global_name || u.username || "player").slice(0, 32);
    const avatar = u.avatar && /^[a-z0-9_]{8,40}$/i.test(u.avatar) ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=64` : undefined;
    // remember the account (first visit = when it was made). Discord's own pass is thrown away: we never keep it.
    const redis = getRedis();
    if (redis) {
      const key = `acct:${id}`;
      const old = await redis.get<{ made?: number }>(key);
      await redis.set(key, { name, made: old?.made ?? Date.now(), seen: Date.now() });
    }
    const res = back("ok");
    res.cookies.set(SESSION_COOKIE, makePass({ id, name, avatar }, s.secret), { httpOnly: true, secure: url.protocol === "https:", sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400 });
    return res;
  } catch {
    return back("failed");
  }
}
