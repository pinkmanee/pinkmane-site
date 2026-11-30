// /api/auth/discord : the LOG IN WITH DISCORD button goes here, and this sends the player to Discord.

import { NextResponse } from "next/server";
import { STATE_COOKIE, authSettings, randomState, safeNext } from "../shared";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const s = authSettings();
  const url = new URL(req.url);
  const next = safeNext(url.searchParams.get("next"));
  if (!s) return NextResponse.redirect(new URL(next, url.origin));
  // a one-time word that has to come back from Discord unchanged (so nobody else can start a login for you)
  const state = randomState();
  const to = new URL("https://discord.com/oauth2/authorize");
  to.searchParams.set("client_id", s.clientId);
  to.searchParams.set("response_type", "code");
  to.searchParams.set("redirect_uri", `${url.origin}/api/auth/discord/callback`);
  to.searchParams.set("scope", "identify"); // only who they are: no email, nothing else
  to.searchParams.set("state", state);
  to.searchParams.set("prompt", "none"); // been here before? Discord skips its "allow?" screen and sends you straight back
  const res = NextResponse.redirect(to);
  res.cookies.set(STATE_COOKIE, `${state}|${next}`, { httpOnly: true, secure: url.protocol === "https:", sameSite: "lax", path: "/", maxAge: 600 });
  return res;
}
