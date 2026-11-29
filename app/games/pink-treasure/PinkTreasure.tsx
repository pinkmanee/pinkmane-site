"use client";

// PINK TREASURE on a web page: the game itself is game/treasure/treasure.js (the same one as the double-click file).
import Link from "next/link";
import { useEffect, useRef } from "react";

export default function PinkTreasure({ pixelFont }: { pixelFont: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let game: { destroy(): void } | null = null;
    let dead = false;
    import("../../../game/treasure/treasure.js").then((m) => {
      if (!dead && box.current) game = m.startTreasure(box.current, { font: `${pixelFont}, monospace`, music: "/music/ender-pearls.mp3" });
    });
    return () => {
      dead = true;
      game?.destroy();
    };
  }, [pixelFont]);
  return (
    <div style={{ position: "fixed", inset: 0, background: "#12041c", overflow: "hidden" }}>
      <div ref={box} style={{ position: "absolute", inset: 0 }} />
      <Link
        href="/"
        onClick={() => {
          try {
            sessionStorage.setItem("pinkmane-open-games", "1");
          } catch {}
        }}
        style={{ position: "absolute", right: 10, top: 52, zIndex: 4, padding: "6px 8px", fontFamily: `${pixelFont}, monospace`, fontSize: 9, color: "#ece6ff", background: "rgba(10,4,20,0.7)", border: "2px solid #ece6ff", textDecoration: "none" }}
      >
        ← GAMES
      </Link>
    </div>
  );
}
