// /api/auth/soundcloud/callback : SoundCloud sends the player back here after they allowed it.

import { NextResponse } from "next/server";
import { getRedis } from "../../../scores/shared";
import { SESSION_COOKIE, SESSION_DAYS, cookie, makePass, safeNext, scSettings, whoIs } from "../../shared";
import { SC_API, SC_AUTH, SC_STATE_COOKIE, scKey } from "../sc";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const s = scSettings();
  const [wantState, verifier, nextRaw] = (cookie(req, SC_STATE_COOKIE) || "||").split("|");
  const next = safeNext(nextRaw || null);
  const back = (why: string) => {
    const to = new URL(next, url.origin);
    to.searchParams.set("login", why);
    const res = NextResponse.redirect(to);
    res.cookies.set(SC_STATE_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  };
  if (!s) return back("off");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state || !wantState || !verifier || state !== wantState) return back("cancelled");

  try {
    const tok = await fetch(`${SC_AUTH}/oauth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", accept: "application/json; charset=utf-8" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: s.clientId,
        client_secret: s.clientSecret,
        redirect_uri: `${url.origin}/api/auth/soundcloud/callback`,
        code_verifier: verifier,
        code,
      }),
    });
    if (!tok.ok) return back("failed");
    const t = (await tok.json()) as { access_token?: string; refresh_token?: string; expires_in?: number };
    if (!t.access_token) return back("failed");
    const me = await fetch(`${SC_API}/me`, { headers: { Authorization: `OAuth ${t.access_token}`, accept: "application/json; charset=utf-8" } });
    if (!me.ok) return back("failed");
    const u = (await me.json()) as { id?: number | string; urn?: string; username?: string; avatar_url?: string };
    const scId = String(u.id ?? (u.urn || "").split(":").pop() ?? "");
    if (!/^\d{1,20}$/.test(scId)) return back("failed");
    const scName = String(u.username || "soundcloud").slice(0, 32);

    const redis = getRedis();
    const already = whoIs(req);
    // logged in already (Discord): connect SoundCloud to that account. Otherwise this SoundCloud account IS the account.
    const id = already ? already.id : `s:${scId}`;
    if (redis) {
      await redis.set(scKey(id), { id: scId, name: scName, access: t.access_token, refresh: t.refresh_token || "", exp: Date.now() + (t.expires_in ?? 3600) * 1000 });
      if (!already) {
        const old = await redis.get<{ made?: number }>(`acct:${id}`);
        await redis.set(`acct:${id}`, { name: scName, made: old?.made ?? Date.now(), seen: Date.now() });
      }
    }
    const res = back(already ? "sc-connected" : "ok");
    if (!already) {
      const avatar = typeof u.avatar_url === "string" && /^https:\/\/i\d?\.sndcdn\.com\//.test(u.avatar_url) ? u.avatar_url : undefined;
      res.cookies.set(SESSION_COOKIE, makePass({ id, name: scName, avatar }, s.secret), { httpOnly: true, secure: url.protocol === "https:", sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400 });
    }
    return res;
  } catch {
    return back("failed");
  }
}
