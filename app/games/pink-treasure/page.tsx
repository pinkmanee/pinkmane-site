// pinkmane.site/games/pink-treasure : PINK TREASURE, the submarine treasure hunt.

import type { Metadata } from "next";
import { Press_Start_2P } from "next/font/google";
import PinkTreasure from "./PinkTreasure";

// the pixel font every PSP game uses
const pixel = Press_Start_2P({ weight: "400", subsets: ["latin"] });

// NOT PUBLIC YET: it isn't in the games list and Google is asked not to list it (the page still opens by its address).
export const metadata: Metadata = {
  title: "PINK TREASURE · PINKMANE",
  robots: { index: false, follow: false },
  description: "PINK TREASURE: pilot PINKMANE's submarine, grab treasure off the sea floor with the claw, sell it at the boat, upgrade and dive deeper.",
};

export default function PinkTreasurePage() {
  return <PinkTreasure pixelFont={pixel.style.fontFamily} />;
}
