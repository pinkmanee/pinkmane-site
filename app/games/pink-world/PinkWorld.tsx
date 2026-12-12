"use client";

// PINKMANE WORLD on a web page: the world itself is game/world/world.js (the same one as the standalone file),
// and online goes through game/world/online.ts. Add ?local to the address to test online between two tabs.
import { Pixelify_Sans } from "next/font/google";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { worldNet } from "../../../game/world/online";

// PINKMANE's own BEATS (only the beats, no songs): the world plays them in the background for everyone, in a mixed-up order.
// (beat: true = a beat. The stage only picks the songs when nobody finished the race.)
// To add one: put the mp3 in public/music/ and add a line here.
// sc: the song's SoundCloud page (players logged in with SoundCloud get a ♥ LIKE button while it plays).
const SONGS = [
  { title: "pinkmane random beat [cartman playing cart off a cart]", file: "/music/beat-6.mp3", beat: true },
  { title: "pinkmane random beat [jellycrystal]", file: "/music/beat-16.mp3", beat: true },
  { title: "pinkmane random beat [nightshade]", file: "/music/beat-12.mp3", beat: true },
  { title: "pinkmane random beat [skeleton trip]", file: "/music/beat-9.mp3", beat: true },
  { title: "pinkmane random beat [wicked kid]", file: "/music/beat-13.mp3", beat: true },
  { title: "pinkmane random beat [oggy spacesip]", file: "/music/beat-17.mp3", beat: true },
  { title: "pinkmane random beat [gotta dip]", file: "/music/beat-10.mp3", beat: true },
  { title: "pinkmane random beat [bumbu]", file: "/music/beat-11.mp3", beat: true },
  { title: "pinkmane random beat [bee attack]", file: "/music/beat-14.mp3", beat: true },
  { title: "pinkmane random beat [skate n create]", file: "/music/beat-15.mp3", beat: true },
  { title: "pinkmane random beat [ice cave]", file: "/sounds/song.mp3", beat: true },
  { title: "pinkmane random beat [bright colors]", file: "/music/beat-2.mp3", beat: true },
  { title: "pinkmane random beat [arcade decay]", file: "/music/beat-3.mp3", beat: true },
  { title: "pinkmane random beat [signature pickles]", file: "/music/beat-4.mp3", beat: true },
  { title: "pinkmane random beat [gabby chewing tobacco]", file: "/music/beat-5.mp3", beat: true },
  { title: "pinkmane random beat [lost keys]", file: "/music/beat-7.mp3", beat: true },
];

// YOUR VIDEOS AND VISUALS: no list to edit. Drop mp4s into public/videos (big screen, with sound) and public/visuals
// (top screen loops) and push: page.tsx finds them. You can also drag an mp4 straight onto the world (see the world's code).

// the world's blocky pixel font (everything in the world uses it, through the --pw-font setting)
const pixel = Pixelify_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--pw-font" });

type Clip = { title: string; file: string };
export default function PinkWorld({ videos = [], visuals = [] }: { videos?: Clip[]; visuals?: Clip[] }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let world: { destroy(): void } | null = null;
    let dead = false;
    const local = new URLSearchParams(window.location.search).has("local");
    import("../../../game/world/world.js").then((m) => {
      if (!dead && box.current) world = m.startWorld(box.current, { net: worldNet(local), songs: SONGS, videos, visuals });
    });
    return () => {
      dead = true;
      world?.destroy();
    };
  }, []);
  return (
    <div className={pixel.variable} style={{ position: "fixed", inset: 0, background: "#000", overflow: "hidden", fontFamily: "var(--pw-font), monospace" }}>
      <div ref={box} style={{ position: "absolute", inset: 0 }} />
      <Link
        href="/"
        onClick={() => {
          try {
            sessionStorage.setItem("pinkmane-open-games", "1");
          } catch {}
        }}
        style={{ position: "absolute", left: 12, bottom: 12, padding: "8px 10px", fontFamily: "var(--pw-font), monospace", fontSize: 13, color: "#ece6ff", background: "rgba(10,4,20,0.7)", border: "2px solid #ece6ff", textDecoration: "none" }}
      >
        ← GAMES
      </Link>
    </div>
  );
}
