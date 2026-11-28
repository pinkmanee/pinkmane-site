// pinkmane.site/games/pink-world : PINKMANE WORLD (not in the games list yet: open it by its address).

import type { Metadata } from "next";
import PinkWorld from "./PinkWorld";

export const metadata: Metadata = {
  title: "PINKMANE WORLD",
  description: "PINKMANE WORLD: make your character and chill on a psychedelic island, online.",
  robots: { index: false },
};

export default function PinkWorldPage() {
  return <PinkWorld />;
}
