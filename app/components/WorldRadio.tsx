"use client";

// PINKMANE'S RADIO in the games: when you came from PINKMANE WORLD (a JOIN / PLAY NOW button or a portal), the game
// plays the SAME song the world is playing, in step with everybody else, instead of the iPod's own music.
// PINKMANE picks the songs: the ♪ MUSIC box in his world panel (play / stop / skip) is what everyone hears, everywhere.
//
// In PINKMANE's own game tab (opened from his host panel) it plays nothing (his world tab keeps playing, also in the
// background), but it shows two small buttons, ⏯ and ⏭, that work that world tab from here.
//
// The page that uses it (app/page.tsx) keeps its own music quiet while this is on (worldRadioOn() says when).

import { useEffect, useRef, useState } from "react";

type Radio = { file: string; title: string; sc: string; t0: number; on: boolean };

export function worldRadioOn() {
  try {
    return localStorage.getItem("pw-kart-from") === "1" || !!localStorage.getItem("pw-attack") || !!sessionStorage.getItem("pw-from-world") || new URLSearchParams(location.search).has("hosttab");
  } catch {
    return false;
  }
}

// onActive(true) = the radio is really playing something right now (the page keeps its own music quiet meanwhile);
// onActive(false) = PINKMANE isn't playing anything, so the page's own music is back.
export default function WorldRadio({ muted, fontFamily, onActive }: { muted: boolean; fontFamily?: string; onActive?: (on: boolean) => void }) {
  const [on, setOn] = useState(false);
  const [host, setHost] = useState(false);
  const [title, setTitle] = useState("");
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const el = useRef<HTMLAudioElement | null>(null);
  const activeCb = useRef(onActive);
  activeCb.current = onActive;

  useEffect(() => {
    if (!worldRadioOn()) return;
    setOn(true);
    const isHost = new URLSearchParams(location.search).has("hosttab");
    setHost(isHost);
    let stop = false;
    let radio: Radio | null = null;
    let offset = 0; // the site's clock minus this device's
    let lastJump = 0;
    const audio = isHost ? null : new Audio();
    if (audio) {
      // the same volume as the slider in PINKMANE WORLD (remembered on this device)
      let v = 0.8;
      try {
        const x = parseFloat(localStorage.getItem("pw-vol") || "");
        if (!isNaN(x)) v = Math.min(1, Math.max(0, x));
      } catch {}
      audio.volume = 0.55 * v;
      el.current = audio;
    }
    const sync = () => {
      if (!audio) return;
      if (!radio || !radio.on) {
        if (!audio.paused) audio.pause();
        return;
      }
      const want = (Date.now() + offset - radio.t0) / 1000;
      const url = new URL(radio.file, location.origin).href;
      if (audio.src !== url) {
        audio.src = url;
        audio.onloadedmetadata = () => {
          const w = (Date.now() + offset - (radio?.t0 ?? 0)) / 1000;
          if (w > 0 && w < audio.duration - 1) audio.currentTime = w;
        };
      } else if (audio.readyState >= 1 && Number.isFinite(audio.duration)) {
        if (want >= audio.duration - 0.5) {
          if (!audio.paused) audio.pause(); // the song is over: quiet until PINKMANE's next one
          return;
        }
        // out of step: jump to the right spot (at most once every 6 seconds, in case this browser can't jump in the song)
        if (Math.abs(audio.currentTime - want) > 2.5 && Date.now() - lastJump > 6000) {
          lastJump = Date.now();
          audio.currentTime = Math.max(0, want);
        }
      }
      audio.muted = mutedRef.current;
      if (audio.paused && !document.hidden) audio.play().catch(() => {}); // (browsers allow sound after your first key or tap)
    };
    const load = () =>
      fetch("/api/radio", { cache: "no-store" })
        .then((r) => r.json())
        .then((j) => {
          if (stop) return;
          if (typeof j.now === "number") offset = j.now - Date.now();
          radio = j.radio && typeof j.radio.file === "string" ? j.radio : null;
          // (a song that started more than 12 minutes ago is long over: PINKMANE isn't playing anything)
          const live = !!radio && radio.on && Date.now() + offset - radio.t0 < 12 * 60 * 1000;
          if (!live) radio = null;
          setTitle(live && radio ? radio.title : "");
          if (!isHost) activeCb.current?.(live);
          sync();
        })
        .catch(() => {});
    load();
    const a = window.setInterval(load, 8000);
    const b = window.setInterval(sync, 1000);
    const kick = () => sync();
    window.addEventListener("pointerdown", kick);
    window.addEventListener("keydown", kick);
    const hide = () => {
      if (document.hidden && audio && !audio.paused) audio.pause();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      stop = true;
      clearInterval(a);
      clearInterval(b);
      window.removeEventListener("pointerdown", kick);
      window.removeEventListener("keydown", kick);
      document.removeEventListener("visibilitychange", hide);
      if (audio) {
        audio.pause();
        audio.removeAttribute("src");
      }
    };
  }, []);

  useEffect(() => {
    if (el.current) el.current.muted = muted;
  }, [muted]);

  if (!on || (!host && !title)) return null;
  const cmd = (c: string) => {
    try {
      const bc = new BroadcastChannel("pinkmane-radio");
      bc.postMessage({ cmd: c });
      bc.close();
    } catch {}
  };
  const btn: React.CSSProperties = { fontFamily: fontFamily || "monospace", fontSize: 11, padding: "5px 8px", cursor: "pointer", color: "#fff", background: "#ff46c8", border: "2px solid #fff" };
  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      style={{ position: "fixed", left: 8, bottom: 8, zIndex: 9996, display: "flex", alignItems: "center", gap: 6, maxWidth: "70vw", padding: "5px 8px", background: "rgba(10, 4, 20, 0.85)", border: "2px solid #ff46c8", color: "#ffe6f7", fontFamily: fontFamily || "monospace", fontSize: "clamp(7px, 1.8vw, 10px)" }}
    >
      <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>♪ {title ? title : "PINKMANE RADIO"}</span>
      {host && (
        <>
          <button style={btn} onClick={() => cmd("toggle")} aria-label="Play or stop the music for everyone">
            ⏯
          </button>
          <button style={btn} onClick={() => cmd("skip")} aria-label="Next song for everyone">
            ⏭
          </button>
        </>
      )}
    </div>
  );
}
