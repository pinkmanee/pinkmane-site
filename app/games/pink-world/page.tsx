// pinkmane.site/games/pink-world : PINKMANE WORLD (on the iPod: main menu > Pinkmane World, right under Music).

import type { Metadata } from "next";
import PinkWorld from "./PinkWorld";

export const metadata: Metadata = {
  title: "PINKMANE WORLD",
  description: "PINKMANE WORLD: make your character and chill on a psychedelic island, online.",
};

export default function PinkWorldPage() {
  return <PinkWorld />;
}
