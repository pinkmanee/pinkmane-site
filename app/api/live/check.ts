// IS PINKMANE LIVE ON TWITCH RIGHT NOW? The one place that asks. Used by:
//   app/api/live        the red LIVE dot on the iPod
//   app/api/world       PINKMANE WORLD is only open while you're live (app/api/world/door.ts)
//
// How it knows, without any password or key: Twitch has a preview picture for every channel.
// While the channel is live that picture exists; while it's offline Twitch sends you on to its "404" picture instead.
// If Twitch can't be asked for some reason, a second public service (decapi.me) is asked the same question.
// The answer is kept for a minute, so Twitch is asked at most about once a minute.

// CHANGE THE CHANNEL HERE (the name at the end of twitch.tv/...)
export const CHANNEL = "pinkmanee";

async function ask(url: string, init: RequestInit) {
  const stop = new AbortController();
  const t = setTimeout(() => stop.abort(), 4000);
  try {
    return await fetch(url, { ...init, signal: stop.signal, cache: "no-store" });
  } finally {
    clearTimeout(t);
  }
}

async function fromTwitch(): Promise<boolean | null> {
  try {
    const res = await ask(`https://static-cdn.jtvnw.net/previews-ttv/live_user_${CHANNEL}-320x180.jpg`, { method: "HEAD", redirect: "manual" });
    if (res.status === 200) return true;
    if (res.status >= 300 && res.status < 400) return false; // sent on to the "404" picture = offline
    return null;
  } catch {
    return null;
  }
}

async function fromDecapi(): Promise<boolean | null> {
  try {
    const res = await ask(`https://decapi.me/twitch/uptime/${CHANNEL}`, {});
    if (!res.ok) return null;
    const text = (await res.text()).toLowerCase();
    if (text.includes("offline")) return false;
    if (/\d+\s*(second|minute|hour|day)/.test(text)) return true; // "2 hours, 4 minutes" = live for that long
    return null;
  } catch {
    return null;
  }
}

const KEEP_MS = 60000; // an answer is good for a minute
const HOLD_MS = 10 * 60000; // nobody could be asked: keep saying "live" this long after the last sure "live"
let last: { live: boolean; at: number } | null = null;
let lastSureLive = 0;

export async function isLive(): Promise<boolean> {
  const now = Date.now();
  if (last && now - last.at < KEEP_MS) return last.live;
  let live = await fromTwitch();
  if (live === null) live = await fromDecapi();
  if (live === true) lastSureLive = now;
  // (both services down in the middle of a stream: don't lock everyone out over a hiccup)
  const answer = live === null ? now - lastSureLive < HOLD_MS : live;
  last = { live: answer, at: now };
  return answer;
}
