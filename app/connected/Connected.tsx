"use client";

import { useEffect, useState } from "react";

const TEXT: Record<string, string> = {
  ok: "✔ LOGGED IN",
  "sc-connected": "🎧 SOUNDCLOUD CONNECTED · HEADPHONES UNLOCKED",
  cancelled: "LOGIN CANCELLED",
  failed: "THAT DIDN'T WORK · TRY AGAIN",
  off: "LOGIN ISN'T SWITCHED ON YET",
};

export default function Connected() {
  const [msg, setMsg] = useState("...");
  const [stayed, setStayed] = useState(false);
  useEffect(() => {
    const why = new URLSearchParams(location.search).get("login") || "ok";
    setMsg(TEXT[why] || TEXT.ok);
    try {
      const bc = new BroadcastChannel("pinkmane-account");
      bc.postMessage(why);
      bc.close();
    } catch {}
    // close this tab and go back to the world (browsers only allow it for tabs the site opened itself)
    const t = setTimeout(() => {
      window.close();
      setTimeout(() => setStayed(true), 300);
    }, why === "ok" || why === "sc-connected" ? 1200 : 2500);
    return () => clearTimeout(t);
  }, []);
  return (
    <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18, background: "#12041c", color: "#ffe6f7", fontFamily: "ui-monospace, monospace", textAlign: "center", padding: 20 }}>
      <div style={{ fontSize: 22, color: "#ff8ce0", letterSpacing: 2 }}>{msg}</div>
      <div style={{ fontSize: 13, opacity: 0.8 }}>{stayed ? "you can close this tab · PINKMANE WORLD is still open in your other tab" : "taking you back..."}</div>
      {stayed && (
        <a href="/games/pink-world" style={{ color: "#3ce8f0", fontSize: 13 }}>
          or open PINKMANE WORLD here
        </a>
      )}
    </main>
  );
}
