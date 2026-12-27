import { createHmac, timingSafeEqual } from "crypto";
import { getRedis } from "../scores/shared";
import { cookie, sessionSecret } from "../auth/shared";
import { isLive } from "../live/check";

// THE DOOR OF PINKMANE WORLD.
//
// The world is CLOSED for visitors and opens by itself while PINKMANE is live on Twitch.
// PINKMANE always gets in (the owner code, or logged in with PINKMANE's Discord).
// A spare key for when Twitch can't be read or you want people in without a stream: on the door screen
// (pinkmane.site/games/pink-world?door) you can open it by hand for a few hours, and close it again.
//
// TO MAKE THE WORLD PUBLIC ALL THE TIME AGAIN: change false to true on the next line.
export const WORLD_ALWAYS_OPEN = false;

export const HAND_KEY = "pinkmane:world:door"; // set = opened by hand (it runs out by itself)
export const HAND_HOURS = 6;

export type Door = { open: boolean; why: "always" | "live" | "hand" | "closed" };

export async function openedByHand(): Promise<boolean> {
  try {
    const redis = getRedis();
    return redis ? !!(await redis.get(HAND_KEY)) : false;
  } catch {
    return false;
  }
}

export async function worldDoor(): Promise<Door> {
  if (WORLD_ALWAYS_OPEN) return { open: true, why: "always" };
  if (await isLive()) return { open: true, why: "live" };
  if (await openedByHand()) return { open: true, why: "hand" };
  return { open: false, why: "closed" };
}

// THIS BROWSER IS PINKMANE'S: after the owner code was typed right once on the door screen, the browser keeps a signed
// pass for 90 days (a cookie, signed with AUTH_SECRET so nobody can make their own). With it the world row shows on the
// iPod and the door lets you straight in, without typing the code every time. No AUTH_SECRET in Vercel = no pass, the
// code is simply asked every time.
export const OWNER_COOKIE = "pm_owner";
export const OWNER_DAYS = 90;
const signOwner = (exp: string, secret: string) => createHmac("sha256", secret).update(`world-owner:${exp}`).digest("base64url");

export function makeOwnerPass(): string | null {
  const secret = sessionSecret();
  if (!secret) return null;
  const exp = String(Date.now() + OWNER_DAYS * 86400000);
  return `${exp}.${signOwner(exp, secret)}`;
}

export function hasOwnerPass(req: Request): boolean {
  const secret = sessionSecret();
  const raw = cookie(req, OWNER_COOKIE);
  if (!secret || !raw) return false;
  const [exp, sig] = raw.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const a = Buffer.from(sig);
  const b = Buffer.from(signOwner(exp, secret));
  return a.length === b.length && timingSafeEqual(a, b);
}
