// /api/auth/soundcloud : the LOG IN WITH SOUNDCLOUD button goes here, and this sends the player to SoundCloud.
// (Already logged in with Discord? Then it CONNECTS SoundCloud to that same account instead of making a new one.)

import { NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { randomState, safeNext, scSettings } from "../shared";
import { SC_AUTH, SC_STATE_COOKIE } from "./sc";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const s = scSettings();
  const url = new URL(req.url);
  const next = safeNext(url.searchParams.get("next"));
  if (!s) return NextResponse.redirect(new URL(next, url.origin));
  const state = randomState();
  // PKCE: a secret word we keep, and its fingerprint that goes to SoundCloud (they check the two match at the end)
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const to = new URL(`${SC_AUTH}/authorize`);
  to.searchParams.set("client_id", s.clientId);
  to.searchParams.set("redirect_uri", `${url.origin}/api/auth/soundcloud/callback`);
  to.searchParams.set("response_type", "code");
  to.searchParams.set("code_challenge", challenge);
  to.searchParams.set("code_challenge_method", "S256");
  to.searchParams.set("state", state);
  const res = NextResponse.redirect(to);
  res.cookies.set(SC_STATE_COOKIE, `${state}|${verifier}|${next}`, { httpOnly: true, secure: url.protocol === "https:", sameSite: "lax", path: "/", maxAge: 600 });
  return res;
}
