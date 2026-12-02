// SHORT SOUNDCLOUD LINKS -> the full link. The SoundCloud app's share button gives links like on.soundcloud.com/AbCd12
// (also for PRIVATE songs). Those can't be played in a player as they are, so this opens the short link and answers
// with the full soundcloud.com link it leads to (with a private song's secret code still in it, so it keeps playing).
//
//   POST { link: "https://on.soundcloud.com/..." }  ->  { link: "https://soundcloud.com/artist/song/s-xxxx" }
//   any other link comes back as it was.
// It only ever opens on.soundcloud.com links, and only accepts an answer on soundcloud.com.

import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const TRACKING = ["si", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ref", "p", "c"];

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
  if (u.hostname.toLowerCase() !== "on.soundcloud.com") return NextResponse.json({ link: raw });
  let cur = "https://on.soundcloud.com" + u.pathname;
  for (let hop = 0; hop < 4; hop++) {
    let r: Response;
    try {
      r = await fetch(cur, { redirect: "manual", headers: { "user-agent": "Mozilla/5.0 (pinkmane.site link check)" }, signal: AbortSignal.timeout(6000) });
    } catch {
      break;
    }
    const loc = r.headers.get("location");
    if (!loc) break;
    let next: URL;
    try {
      next = new URL(loc, cur);
    } catch {
      break;
    }
    const host = next.hostname.toLowerCase().replace(/^(www|m)\./, "");
    if (host === "soundcloud.com") {
      for (const k of TRACKING) next.searchParams.delete(k);
      next.hash = "";
      return NextResponse.json({ link: ("https://soundcloud.com" + next.pathname + next.search).slice(0, 300) });
    }
    if (host !== "on.soundcloud.com") break;   // (never follow it anywhere else)
    cur = next.toString();
  }
  return NextResponse.json({ error: "couldn't open that link" }, { status: 422 });
}
