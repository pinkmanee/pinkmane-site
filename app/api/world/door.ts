import { getRedis } from "../scores/shared";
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
