// pinkmane.site/games/pink-world : PINKMANE WORLD (on the iPod: main menu > Pinkmane World, right under Music).
//
// YOUR VIDEOS AND VISUALS: just drop mp4 files into these two folders and push. Nothing else to edit:
//   public/videos/    clips for the big stage screen (with sound)
//   public/visuals/   loops for the top screen (no sound)
// This page looks in both folders when the site is built and hands the list to the world (your host panel pickers).
// Keep each file under ~90 MB (GitHub refuses files over 100 MB).

import type { Metadata } from "next";
import { readdirSync } from "fs";
import path from "path";
import PinkWorld from "./PinkWorld";
import { PhoneAutoFullscreen } from "../../components/Fullscreen"; // phones: full screen on the first tap

export const metadata: Metadata = {
  title: "PINKMANE WORLD",
  description: "PINKMANE WORLD: make your character and chill on a trippy island, online.",
  robots: { index: false, follow: false }, // (the world is only open while PINKMANE is live, so Google doesn't list it)
};

type Clip = { title: string; file: string };
function filesIn(folder: string): Clip[] {
  try {
    return readdirSync(path.join(process.cwd(), "public", folder))
      .filter((f) => /\.(mp4|webm|mov)$/i.test(f))
      .sort()
      .map((f) => ({ title: f.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").toUpperCase().slice(0, 40), file: `/${folder}/${encodeURIComponent(f)}` }));
  } catch {
    return []; // (no folder yet)
  }
}

export default function PinkWorldPage() {
  return (
    <>
      <PinkWorld videos={filesIn("videos")} visuals={filesIn("visuals")} />
      <PhoneAutoFullscreen />
    </>
  );
}
