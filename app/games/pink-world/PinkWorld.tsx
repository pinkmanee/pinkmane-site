"use client";

// PINKMANE WORLD on a web page: the world itself is game/world/world.js (the same one as the standalone file),
// and online goes through game/world/online.ts. Add ?local to the address to test online between two tabs.
import { Pixelify_Sans } from "next/font/google";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { worldNet } from "../../../game/world/online";

// PINKMANE's own songs and beats: the world plays them in the background for everyone, in a mixed-up order.
// (beat: true = a beat. The stage only picks the songs when nobody finished the race.)
// To add one: put the mp3 in public/music/ and add a line here.
// sc: the song's SoundCloud page (players logged in with SoundCloud get a ♥ LIKE button while it plays).
const SONGS = [
  { title: "ender pearls", file: "/music/ender-pearls.mp3" },
  { title: "wet socks (w/ o1m4de)", file: "/music/06.mp3", sc: "https://soundcloud.com/pinkmanee/wet-socks" },
  { title: "hurricane of blades", file: "/music/07.mp3", sc: "https://soundcloud.com/pinkmanee/hurricane-of-blades" },
  { title: "cat piss kenny", file: "/music/10.mp3", sc: "https://soundcloud.com/pinkmanee/cat-piss-kenny" },
  { title: "gaf (ft. TOMBFELL)", file: "/music/05.mp3", sc: "https://soundcloud.com/pinkmanee/gaf" },
  { title: "small pretty titties", file: "/music/01.mp3" },
  { title: "vomit trap", file: "/music/08.mp3", sc: "https://soundcloud.com/pinkmanee/vomit-trap" },
  { title: "gods psp (ft. TOMBFELL)", file: "/music/09.mp3", sc: "https://soundcloud.com/pinkmanee/gods-psp" },
  { title: "pinkmane's random ass beat 2", file: "/music/beat-2.mp3", beat: true },
  { title: "pinkmane's random ass beat 3", file: "/music/beat-3.mp3", beat: true },
  { title: "pinkmane's random ass beat 4", file: "/music/beat-4.mp3", beat: true },
  { title: "pinkmane's random ass beat 5", file: "/music/beat-5.mp3", beat: true },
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
