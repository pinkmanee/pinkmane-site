"use client";

// "◀ PINKMANE WORLD": shows on a game you walked into through one of PINKMANE WORLD's portals, so you can go back.
// (The world remembers which portal you came through and puts you back in front of it.)
// It shrinks to a small button after a few seconds so it stays out of the game's way.
import { useEffect, useState } from "react";

export default function BackToWorld({ font }: { font?: string }) {
  const [show, setShow] = useState(false);
  const [small, setSmall] = useState(false);
  useEffect(() => {
    try {
      if (sessionStorage.getItem("pw-from-world")) setShow(true);
    } catch {}
    const t = window.setTimeout(() => setSmall(true), 4500);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <a
      href="/games/pink-world"
      onClick={() => {
        try {
          sessionStorage.removeItem("pw-from-world");
        } catch {}
      }}
      onMouseEnter={() => setSmall(false)}
      aria-label="Back to PINKMANE WORLD"
      style={{
        position: "fixed",
        left: 10,
        top: 10,
        zIndex: 9999,
        padding: small ? "6px 9px" : "7px 12px",
        background: "rgba(10, 4, 20, 0.82)",
        border: "2px solid #ff46c8",
        boxShadow: "0 0 12px rgba(255, 70, 200, 0.55)",
        color: "#fff",
        fontFamily: font || "monospace",
        fontSize: 12,
        fontWeight: "bold",
        letterSpacing: 1,
        textDecoration: "none",
        whiteSpace: "nowrap",
        transition: "padding 0.3s",
      }}
    >
      {small ? "◀ 🌐" : "◀ PINKMANE WORLD"}
    </a>
  );
}
