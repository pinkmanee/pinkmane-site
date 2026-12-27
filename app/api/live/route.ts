import { NextResponse } from "next/server";
import { isLive } from "./check";

// IS PINKMANE LIVE ON TWITCH RIGHT NOW?
//   GET /api/live  ->  { live: true | false }
// The iPod shows a red LIVE dot when this says true (app/components/LiveDot.tsx).
// The asking itself (and the channel name) lives in ./check.ts.
// The answer is kept for a minute, so Twitch is asked at most once a minute no matter how many people are on the site.

export const dynamic = "force-dynamic";

export async function GET() {
  const live = await isLive();
  return NextResponse.json({ live }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=60" } });
}
