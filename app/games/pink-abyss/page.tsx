// pinkmane.site/games/pink-abyss : PINK ABYSS, the cozy 3D underwater world (you're a mermaid; find the creatures and the pearls).

import type { Metadata } from "next";
import { Pixelify_Sans } from "next/font/google";
import PinkAbyss from "./PinkAbyss";

// the blocky "Minecraft" font PINKMANE WORLD uses
const pixel = Pixelify_Sans({ weight: ["400", "700"], subsets: ["latin"] });

// NOT PUBLIC YET: it isn't in the games list and search engines are told to stay away. Only someone who types the
// address (pinkmane.site/games/pink-abyss) gets here. To launch it: add it to PICKER_GAMES in app/page.tsx and delete "robots" below.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "PINK ABYSS · PINKMANE",
  description: "PINK ABYSS by PINKMANE: a cozy 3D underwater world. Dress up your mermaid, dive through four glowing zones, find every sea creature and every pearl.",
};

export default function PinkAbyssPage() {
  return <PinkAbyss pixelFont={pixel.style.fontFamily} />;
}
