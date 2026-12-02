// SOUNDCLOUD LINKS -> something the SoundCloud player can actually play.
//  1) SHORT links (on.soundcloud.com/AbCd12, from the app's share button): opened here, the full soundcloud.com link comes back.
//  2) PRIVATE songs (soundcloud.com/artist/song/s-XXXX): the embedded player doesn't take that link as it is. SoundCloud's
//     own embed lookup (oEmbed) gives the player address with the song's number and its secret code, and that one plays.
//
//   POST { link }  ->  { link: "<full soundcloud.com link>", player?: "<what to give the SoundCloud player, for private songs>" }
//   any other link comes back as it was.
// It only ever opens on.soundcloud.com and soundcloud.com addresses.

import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const TRACKING = ["si", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ref", "p", "c"];
const UA = { "user-agent": "Mozilla/5.0 (pinkmane.site link check)" };

async function expandShort(u: URL): Promise<string | null> {
  let cur = "https://on.soundcloud.com" + u.pathname;
  for (let hop = 0; hop < 4; hop++) {
    let r: Response;
    try {
      r = await fetch(cur, { redirect: "manual", headers: UA, signal: AbortSignal.timeout(6000) });
    } catch {
      return null;
    }
    const loc = r.headers.get("location");
    if (!loc) return null;
    let next: URL;
    try {
      next = new URL(loc, cur);
    } catch {
      return null;
    }
    const host = next.hostname.toLowerCase().replace(/^(www|m)\./, "");
    if (host === "soundcloud.com") return tidy(next);
    if (host !== "on.soundcloud.com") return null; // (never follow it anywhere else)
    cur = next.toString();
  }
  return null;
}

function tidy(u: URL): string {
  for (const k of TRACKING) u.searchParams.delete(k);
  return ("https://soundcloud.com" + u.pathname + (u.searchParams.toString() ? "?" + u.searchParams.toString() : "")).slice(0, 300);
}

// a private song: ask SoundCloud's embed lookup for the player address (it has the song's number + the secret code)
async function privatePlayer(full: string, secret: string): Promise<string | null> {
  try {
    const r = await fetch("https://soundcloud.com/oembed?format=json&url=" + encodeURIComponent(full), { headers: UA, signal: AbortSignal.timeout(6000) });
    if (!r.ok) return null;
    const j = (await r.json()) as { html?: string };
    const src = /src="([^"]+)"/.exec(j.html || "")?.[1]?.replace(/&amp;/g, "&");
    if (!src) return null;
    const inner = new URL(src).searchParams.get("url");
    if (!inner) return null;
    const iu = new URL(inner);
    if (iu.hostname !== "api.soundcloud.com" || !/^\/tracks\/[^/]+$/.test(iu.pathname)) return null;
    if (!iu.searchParams.get("secret_token")) iu.searchParams.set("secret_token", secret);   // (the lookup can leave the secret code out: without it the player can't find a private song)
    return iu.toString().slice(0, 300);
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const raw = typeof b.link === "string" ? b.link.trim().slice(0, 300) : "";
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw);
  } catch {
    return NextResponse.json({ error: "not a link" }, { status: 400 });
  }
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, "");
  let full: string | null = null;
  if (host === "on.soundcloud.com") full = await expandShort(u);
  else if (host === "soundcloud.com") full = tidy(u);
  else return NextResponse.json({ link: raw });
  if (!full) return NextResponse.json({ error: "couldn't open that link" }, { status: 422 });
  const secret = /\/(s-[A-Za-z0-9]+)\/?$/.exec(new URL(full).pathname)?.[1] || "";
  const player = secret ? await privatePlayer(full, secret) : null;
  return NextResponse.json(player ? { link: full, player, secret } : secret ? { link: full, secret } : { link: full });
}
