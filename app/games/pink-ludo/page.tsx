// pinkmane.site/games/pink-ludo : PINK LUDO, the board game (offline, or online with a lobby code).

import type { Metadata } from "next";
import { Pixelify_Sans, Press_Start_2P } from "next/font/google";
import PinkLudo from "./PinkLudo";
import { PhoneAutoFullscreen } from "../../components/Fullscreen"; // phones: full screen on the first tap

// the pixel font every PSP game uses
const pixel = Press_Start_2P({ weight: "400", subsets: ["latin"] });
// the blocky "Minecraft" font PINKMANE WORLD uses: the puppy playground writes with it
const blocky = Pixelify_Sans({ weight: ["400", "700"], subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PINK LUDO · PINKMANE",
  description: "PINK LUDO by PINKMANE: the classic board game. Play the computer, friends on one screen, or make a lobby code and play online.",
};

export default function PinkLudoPage() {
  return (
    <>
      <PinkLudo pixelFont={pixel.style.fontFamily} blockyFont={blocky.style.fontFamily} />
      <PhoneAutoFullscreen />
    </>
  );
}
