// pinkmane.site/games/pink-high : PINK HIGH, how long can you survive?

import type { Metadata } from "next";
import { Press_Start_2P } from "next/font/google";
import PinkHigh from "./PinkHigh";

// the pixel font every PSP game uses
const pixel = Press_Start_2P({ weight: "400", subsets: ["latin"] });

// PUBLIC: in the games list and findable on Google. (false = the page still works by link, but Google is asked not to list it)
const HIGH_PUBLIC = true;

export const metadata: Metadata = {
  title: "PINK HIGH · PINKMANE",
  robots: HIGH_PUBLIC ? undefined : { index: false, follow: false },
  description: "PINK HIGH by PINKMANE: a ring of spikes spins around you and kills the monsters, you just dodge. Smoke the joint to get higher, beat the boss of every stage and see how long you can survive.",
};

export default function PinkHighPage() {
  return <PinkHigh pixelFont={pixel.style.fontFamily} />;
}
