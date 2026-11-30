// ACCOUNTS: logging in on pinkmane.site.
//
// Players can log in with DISCORD (or keep playing as a guest). Logging in gives them one account that works on every
// device: their PINKMANE WORLD character, nickname and reward orb are saved to it (app/api/account).
//
// How it works, in plain words:
//   1. /api/auth/discord sends the player to Discord's own "allow this?" page. We ask for the smallest thing Discord
//      offers ("identify": who they are). No email, no friends, no messages.
//   2. Discord sends them back to /api/auth/discord/callback with a one-time code. The site swaps that code for their
//      Discord id and name, and gives the browser a signed pass (a cookie) that says "this is account d:123...".
//   3. The pass is signed with AUTH_SECRET, so nobody can make their own or change it. It lasts 30 days.
//
// THREE SETTINGS in Vercel turn it on (Settings > Environment Variables). Without them the login button stays hidden:
//   DISCORD_CLIENT_ID      from your Discord app (discord.com/developers)
//   DISCORD_CLIENT_SECRET  from your Discord app. SECRET: never paste it in a chat or put it in a file.
//   AUTH_SECRET            any long random text you make up (40+ letters and numbers). SECRET too.

import { createHmac, randomBytes, timingSafeEqual } from "crypto";

export const SESSION_COOKIE = "pm_session";
export const STATE_COOKIE = "pm_login";
export const SESSION_DAYS = 90; // stay logged in for 3 months (logging out ends it sooner)

export type Account = { id: string; name: string; avatar?: string };

// the secret that signs everyone's login pass (Vercel: AUTH_SECRET, 16+ characters). Both logins use it.
export function sessionSecret(): string | null {
  const secret = process.env.AUTH_SECRET?.trim();
  return secret && secret.length >= 16 ? secret : null;
}

// SoundCloud login (Vercel: SOUNDCLOUD_CLIENT_ID + SOUNDCLOUD_CLIENT_SECRET, from your app on SoundCloud). null = switched off.
export function scSettings() {
  const clientId = process.env.SOUNDCLOUD_CLIENT_ID?.trim();
  const clientSecret = process.env.SOUNDCLOUD_CLIENT_SECRET?.trim();
  const secret = sessionSecret();
  if (!clientId || !clientSecret || !secret) return null;
  return { clientId, clientSecret, secret };
}

export function authSettings() {
  const clientId = process.env.DISCORD_CLIENT_ID?.trim();
  const clientSecret = process.env.DISCORD_CLIENT_SECRET?.trim();
  const secret = process.env.AUTH_SECRET?.trim();
  if (!clientId || !clientSecret || !secret || secret.length < 16) return null;
  return { clientId, clientSecret, secret };
}

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64url");
const sign = (body: string, secret: string) => createHmac("sha256", secret).update(body).digest("base64url");

// the signed pass: "<who you are>.<signature>"
export function makePass(a: Account, secret: string) {
  const body = b64(JSON.stringify({ ...a, exp: Date.now() + SESSION_DAYS * 86400000 }));
  return `${body}.${sign(body, secret)}`;
}

export function readPass(raw: string | undefined, secret: string): Account | null {
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  const good = sign(body, secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(good);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const o = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (typeof o.id !== "string" || typeof o.name !== "string" || typeof o.exp !== "number" || o.exp < Date.now()) return null;
    return { id: o.id, name: o.name, avatar: typeof o.avatar === "string" ? o.avatar : undefined };
  } catch {
    return null;
  }
}

// one cookie out of the request's Cookie header
export function cookie(req: Request, name: string): string | undefined {
  const all = req.headers.get("cookie") || "";
  for (const part of all.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return undefined;
}

// who is logged in on this request (null = a guest)
export function whoIs(req: Request): Account | null {
  const secret = sessionSecret();
  return secret ? readPass(cookie(req, SESSION_COOKIE), secret) : null;
}

// PINKMANE's own Discord account: logged in with it, you count as PINKMANE (the same as typing the owner code).
// Set in Vercel: PINKMANE_DISCORD_ID = your Discord user ID (a long number, not secret).
export function isOwnerAccount(req: Request): boolean {
  const owner = process.env.PINKMANE_DISCORD_ID?.trim();
  if (!owner) return false;
  const me = whoIs(req);
  return !!me && me.id === `d:${owner}`;
}

export const randomState = () => randomBytes(18).toString("base64url");

// only ever send people back to a page on this site
export function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return "/games/pink-world";
  return raw.slice(0, 200);
}
