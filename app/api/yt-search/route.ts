// YOUTUBE SEARCH for song requests in PINKMANE WORLD: "/r artist - song" (no link) -> the first YouTube video for it.
//
//   GET /api/yt-search?q=<artist and song>  ->  { id: "<11-letter video id>", title: "<video title>" }   (or { error })
//
// If the site has a YOUTUBE_API_KEY (Vercel -> Settings -> Environment Variables), YouTube's official search is used.
// Without one, it reads YouTube's normal search page and takes the first real video on it.
// Only ever opens youtube.com / googleapis.com. A few searches a minute per person, so it can't be abused.

import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const HITS = new Map<string, number[]>();   // who searched when (a rough limit per address)
const CACHE = new Map<string, { id: string; title: string; at: number }>();

function tooMany(ip: string): boolean {
  const now = Date.now();
  const list = (HITS.get(ip) || []).filter((t) => now - t < 60_000);
  list.push(now);
  HITS.set(ip, list);
  if (HITS.size > 5000) HITS.clear();
  return list.length > 8;
}

function decode(s: string): string {
  try {
    return JSON.parse('"' + s + '"');
  } catch {
    return s;
  }
}

async function official(q: string, key: string) {
  const u = "https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=1&q=" + encodeURIComponent(q) + "&key=" + encodeURIComponent(key);
  const r = await fetch(u, { signal: AbortSignal.timeout(7000) });
  if (!r.ok) return null;
  const j = await r.json();
  const it = j && j.items && j.items[0];
  if (!it || !it.id || !it.id.videoId) return null;
  return { id: String(it.id.videoId), title: String((it.snippet && it.snippet.title) || "") };
}

async function scrape(q: string) {
  const u = "https://www.youtube.com/results?hl=en&gl=US&search_query=" + encodeURIComponent(q);
  const r = await fetch(u, {
    headers: {
      "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      "accept-language": "en-US,en;q=0.9",
      cookie: "CONSENT=YES+1; SOCS=CAI",   // (skips the "before you continue" page in Europe)
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) return null;
  const html = await r.text();
  // the first normal video result (not an ad, not a short, not a playlist)
  const at = html.indexOf('"videoRenderer":{"videoId":"');
  if (at < 0) return null;
  const m = /"videoRenderer":\{"videoId":"([\w-]{11})"/.exec(html.slice(at, at + 200));
  if (!m) return null;
  const t = /"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/.exec(html.slice(at, at + 6000));
  return { id: m[1], title: t ? decode(t[1]) : "" };
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
  if (q.length < 2) return NextResponse.json({ error: "empty" }, { status: 400 });
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "?";
  if (tooMany(ip)) return NextResponse.json({ error: "slow down" }, { status: 429 });

  const k = q.toLowerCase();
  const c = CACHE.get(k);
  if (c && Date.now() - c.at < 6 * 3600_000) return NextResponse.json({ id: c.id, title: c.title });

  let found: { id: string; title: string } | null = null;
  try {
    const key = process.env.YOUTUBE_API_KEY;
    if (key) found = await official(q, key);
    if (!found) found = await scrape(q);
  } catch {
    found = null;
  }
  if (!found) return NextResponse.json({ error: "nothing found" }, { status: 404 });
  CACHE.set(k, { ...found, at: Date.now() });
  if (CACHE.size > 2000) CACHE.clear();
  return NextResponse.json(found);
}
