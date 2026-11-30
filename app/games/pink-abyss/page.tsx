// pinkmane.site/games/pink-abyss : PINK ABYSS, the cozy 3D underwater world (you're a mermaid; find the creatures and the pearls).

import type { Metadata } from "next";
import { Press_Start_2P } from "next/font/google";
import PinkAbyss from "./PinkAbyss";

// the pixel font every PSP game uses
const pixel = Press_Start_2P({ weight: "400", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PINK ABYSS · PINKMANE",
  description: "PINK ABYSS by PINKMANE: a cozy 3D underwater world. Dress up your mermaid, dive through four glowing zones, find every sea creature and every pearl.",
};

export default function PinkAbyssPage() {
  return <PinkAbyss pixelFont={pixel.style.fontFamily} />;
}
