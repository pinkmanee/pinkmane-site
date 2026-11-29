// SoundCloud: the bits both SoundCloud routes need.
//
// We keep a player's SoundCloud pass (in the same database as the scoreboards, key acct:<id>:sc) ONLY so the
// ♥ LIKE button can like a song for them when they press it. Nothing else is ever done with it. Disconnecting or
// deleting the account throws it away. SoundCloud passes last ~1 hour and are renewed with a one-use refresh pass.

import { getRedis } from "../../scores/shared";
import { scSettings } from "../shared";

export const SC_STATE_COOKIE = "pm_sclogin";
export const SC_AUTH = "https://secure.soundcloud.com";
export const SC_API = "https://api.soundcloud.com";

export type ScLink = { id: string; name: string; access: string; refresh: string; exp: number };
export const scKey = (accountId: string) => `acct:${accountId}:sc`;

// a valid SoundCloud pass for this account (renewed if it ran out), or null
export async function scAccess(accountId: string): Promise<string | null> {
  const s = scSettings();
  const redis = getRedis();
  if (!s || !redis) return null;
  const link = await redis.get<ScLink>(scKey(accountId));
  if (!link) return null;
  if (link.exp > Date.now() + 60000) return link.access;
  const r = await fetch(`${SC_AUTH}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", accept: "application/json; charset=utf-8" },
    body: new URLSearchParams({ grant_type: "refresh_token", client_id: s.clientId, client_secret: s.clientSecret, refresh_token: link.refresh }),
  });
  if (!r.ok) return null;
  const t = (await r.json()) as { access_token?: string; refresh_token?: string; expires_in?: number };
  if (!t.access_token) return null;
  await redis.set(scKey(accountId), { ...link, access: t.access_token, refresh: t.refresh_token || link.refresh, exp: Date.now() + (t.expires_in ?? 3600) * 1000 });
  return t.access_token;
}
