// pinkmane.site/games/pink-radar : PINK RADAR, the daily secret word.

import type { Metadata } from "next";
import { Press_Start_2P } from "next/font/google";
import PinkRadar from "./PinkRadar";

// the pixel font every PSP game uses
const pixel = Press_Start_2P({ weight: "400", subsets: ["latin"] });

// PUBLIC: in the games list and findable on Google. (false = the page still works by link, but Google is asked not to list it)
const RADAR_PUBLIC = true;

export const metadata: Metadata = {
  title: "PINK RADAR · PINKMANE",
  robots: RADAR_PUBLIC ? undefined : { index: false, follow: false },
  description: "PINK RADAR: the daily secret word by PINKMANE. Ping any word and see how close it is in meaning. Find the word in as few guesses as you can.",
};

export default function PinkRadarPage() {
  return <PinkRadar pixelFont={pixel.style.fontFamily} />;
}
