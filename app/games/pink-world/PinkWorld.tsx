"use client";

// PINKMANE WORLD on a web page: the world itself is game/world/world.js (the same one as the standalone file),
// and online goes through game/world/online.ts. Add ?local to the address to test online between two tabs.
import { Pixelify_Sans } from "next/font/google";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { worldNet } from "../../../game/world/online";

// PINKMANE's own songs: the stage plays one when nobody finished the race
const SONGS = [
  { title: "ender pearls", file: "/music/ender-pearls.mp3" },
  { title: "wet socks (w/ o1m4de)", file: "/music/06.mp3" },
  { title: "cat piss kenny", file: "/music/10.mp3" },
  { title: "hurricane of blades", file: "/music/07.mp3" },
  { title: "gaf (ft. TOMBFELL)", file: "/music/05.mp3" },
  { title: "vomit trap", file: "/music/08.mp3" },
  { title: "gods psp (ft. TOMBFELL)", file: "/music/09.mp3" },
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
      if (!dead && box.current) world = m.startWorld(box.current, { net: worldNet(local), songs: SONGS });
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
