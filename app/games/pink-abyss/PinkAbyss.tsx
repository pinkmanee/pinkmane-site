"use client";

// PINK ABYSS on a web page: the game itself is game/abyss/abyss.ts (it draws everything and makes its own buttons).

import { useEffect, useRef } from "react";
import { startAbyss } from "../../../game/abyss/abyss";

export default function PinkAbyss({ pixelFont }: { pixelFont: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const game = startAbyss(ref.current, { font: pixelFont });
    return () => game.stop();
  }, [pixelFont]);
  return <main ref={ref} style={{ position: "fixed", inset: 0, background: "#0a2a40" }} />;
}
