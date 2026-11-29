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
const SONGS = [
  { title: "ender pearls", file: "/music/ender-pearls.mp3" },
  { title: "wet socks (w/ o1m4de)", file: "/music/06.mp3" },
  { title: "hurricane of blades", file: "/music/07.mp3" },
  { title: "cat piss kenny", file: "/music/10.mp3" },
  { title: "gaf (ft. TOMBFELL)", file: "/music/05.mp3" },
  { title: "small pretty titties", file: "/music/01.mp3" },
  { title: "vomit trap", file: "/music/08.mp3" },
  { title: "gods psp (ft. TOMBFELL)", file: "/music/09.mp3" },
  { title: "pinkmane's random ass beat 2", file: "/music/beat-2.mp3", beat: true },
  { title: "pinkmane's random ass beat 3", file: "/music/beat-3.mp3", beat: true },
  { title: "pinkmane's random ass beat 4", file: "/music/beat-4.mp3", beat: true },
  { title: "pinkmane's random ass beat 5", file: "/music/beat-5.mp3", beat: true },
];

// YOUR VIDEOS for the big stage screen (they play with sound, for everyone, like a song). Only you can start them
// (the BIG SCREEN picker in your host panel). To add one: put the mp4 in public/videos/ and add a line here.
// Keep each file small (under ~40 MB: GitHub refuses files over 100 MB, and every viewer downloads it).
const VIDEOS: { title: string; file: string }[] = [
  // { title: "ender pearls (video)", file: "/videos/ender-pearls.mp4" },
];

// VISUALS for the top screen above it: short mp4 loops with no sound. Pick one in your host panel (TOP SCREEN);
// with none picked it shows the live pink tunnel that moves with the music and your VJ sliders.
// To add one: put the mp4 in public/visuals/ and add a line here. (Short loops, under ~15 MB each.)
const VISUALS: { title: string; file: string }[] = [
  // { title: "pink smoke", file: "/visuals/pink-smoke.mp4" },
];

// the world's blocky pixel font (everything in the world uses it, through the --pw-font setting)
const pixel = Pixelify_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--pw-font" });

export default function PinkWorld() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let world: { destroy(): void } | null = null;
    let dead = false;
    const local = new URLSearchParams(window.location.search).has("local");
    import("../../../game/world/world.js").then((m) => {
      if (!dead && box.current) world = m.startWorld(box.current, { net: worldNet(local), songs: SONGS, videos: VIDEOS, visuals: VISUALS });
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
