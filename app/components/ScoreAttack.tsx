"use client";

// SCORE ATTACK, the part inside the games. (The round itself is started in PINKMANE WORLD's show: app/api/attack/route.ts.)
//
// When you press PLAY NOW on the world's banner, the world leaves a note on this device ("pw-attack": which round, which
// game, your nickname and your song). While that round is on:
//   - every run you finish in that game is sent to the round (attackReport, called by the Top 10 box when a run ends);
//   - a small bar at the top of the screen shows the time left, your best and who's leading;
//   - when time is up it shows the winners and takes you back to the world's stage.
// It works in every game that has an online Top 10 (they all end a run through the same ScorePanel).

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const KEY = "pw-attack";
const DEVICE_KEY = "pinkrun-device";
type Note = { id: string; game: string; name: string; link?: string };
type Top = { name: string; score: number };
type State = { now: number; grace: number; round: { id: string; game: string; start: number; end: number } | null; top: Top[] };

function readNote(): Note | null {
  try {
    const n = JSON.parse(localStorage.getItem(KEY) || "null");
    return n && typeof n.id === "string" && typeof n.game === "string" && typeof n.name === "string" ? n : null;
  } catch {
    return null;
  }
}
const listeners = new Set<(best: number, top: Top[] | null, err: string) => void>();

// a run just ended in `game`: if it's the round's game, send it in
export function attackReport(game: string, score: number, runTime: number) {
  const note = readNote();
  if (!note || note.game !== game || !(score >= 1)) return;
  let device = "";
  try {
    device = localStorage.getItem(DEVICE_KEY) || "";
    if (!device) {
      device = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(DEVICE_KEY, device);
    }
  } catch {}
  fetch("/api/attack", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ act: "score", id: note.id, name: note.name, link: note.link, score: Math.floor(score), runTime, device }),
  })
    .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
    .then(({ ok, j }) => listeners.forEach((f) => (ok ? f(Number(j.best) || 0, Array.isArray(j.top) ? j.top : null, "") : f(0, null, String(j.error || "")))))
    .catch(() => {});
}

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function ScoreAttackHud({ game, fontFamily, format }: { game: string; fontFamily: string; format: (score: number) => string }) {
  const [note, setNote] = useState<Note | null>(null);
  const [st, setSt] = useState<State | null>(null);
  const [best, setBest] = useState(0);
  const [msg, setMsg] = useState("");
  const [tick, setTick] = useState(0);
  const [backIn, setBackIn] = useState(-1);
  const offset = useRef(0); // the server's clock minus this device's clock
  const sawRound = useRef(false);

  useEffect(() => {
    const n = readNote();
    if (n && n.game === game) setNote(n);
  }, [game]);

  useEffect(() => {
    if (!note) return;
    let stop = false;
    const load = () =>
      fetch("/api/attack", { cache: "no-store" })
        .then((r) => r.json())
        .then((j: State) => {
          if (stop || typeof j.now !== "number") return;
          offset.current = j.now - Date.now();
          const live = !!j.round && j.round.id === note.id;
          if (live) sawRound.current = true;
          else if (!sawRound.current) {
            // an old note from a round that's long over: forget it
            try {
              localStorage.removeItem(KEY);
            } catch {}
            setNote(null);
            return;
          }
          setSt(j);
          const mine = j.top?.find((t) => t.name === note.name);
          if (mine) setBest((b) => Math.max(b, mine.score));
        })
        .catch(() => {});
    load();
    const a = window.setInterval(load, 5000);
    const b = window.setInterval(() => setTick((t) => t + 1), 250);
    const onScore = (bst: number, top: Top[] | null, err: string) => {
      if (err) return setMsg(err.toUpperCase());
      setMsg("");
      setBest((x) => Math.max(x, bst));
      if (top) setSt((s) => (s ? { ...s, top } : s));
    };
    listeners.add(onScore);
    return () => {
      stop = true;
      clearInterval(a);
      clearInterval(b);
      listeners.delete(onScore);
    };
  }, [note]);

  const round = st?.round && note && st.round.id === note.id ? st.round : null;
  const now = Date.now() + offset.current;
  const over = !!st && (!round || now > round.end + (st.grace || 15000));
  const fromWorld = (() => {
    try {
      return localStorage.getItem("pw-kart-from") === "1";
    } catch {
      return false;
    }
  })();
  const back = () => {
    try {
      localStorage.removeItem(KEY);
      localStorage.setItem("pw-spawn", "stage");
      localStorage.removeItem("pw-kart-from");
    } catch {}
    window.location.href = "/games/pink-world";
  };
  // time's up: back to the stage by yourself after a few seconds
  useEffect(() => {
    if (!over || !note) return;
    if (!fromWorld) return;
    setBackIn(10);
    const t = window.setInterval(() => setBackIn((n) => (n > 0 ? n - 1 : n)), 1000);
    return () => clearInterval(t);
  }, [over, !!note]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (backIn === 0) back();
  }, [backIn]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!note || !st) return null;
  void tick;
  const top = st.top ?? [];
  const lead = top[0];
  const box: React.CSSProperties = {
    position: "fixed",
    left: "50%",
    top: 6,
    transform: "translateX(-50%)",
    zIndex: 9998,
    maxWidth: "96vw",
    padding: "6px 10px",
    background: "rgba(10, 4, 20, 0.9)",
    border: "2px solid #ffd84a",
    boxShadow: "0 0 14px rgba(255, 216, 74, 0.5)",
    color: "#fff",
    fontFamily,
    fontSize: "clamp(8px, 2.2vw, 11px)",
    lineHeight: 1.7,
    textAlign: "center",
    pointerEvents: over ? "auto" : "none",
  };
  const gold: React.CSSProperties = { color: "#ffd84a" };
  // (drawn straight onto the page, not inside the game's little screen, so it's the same size in every game)
  if (over) {
    return createPortal(
      <div style={box}>
        <div style={gold}>🎯 TIME! {top.length ? "FINAL:" : "NOBODY SCORED"}</div>
        {top.slice(0, 3).map((t, i) => (
          <div key={t.name} style={{ color: t.name === note.name ? "#ff8ce0" : "#fff" }}>
            {i + 1}. {t.name} · {format(t.score)}
          </div>
        ))}
        <button onClick={back} style={{ fontFamily, fontSize: "inherit", marginTop: 4, padding: "6px 10px", cursor: "pointer", background: "#ff46c8", color: "#fff", border: "2px solid #fff" }}>
          {backIn > 0 ? `◀ BACK TO THE STAGE IN ${backIn}` : "◀ BACK TO PINKMANE WORLD"}
        </button>
        {backIn > 0 && (
          <button onClick={() => setBackIn(-2)} style={{ fontFamily, fontSize: "inherit", marginLeft: 6, padding: "6px 10px", cursor: "pointer", background: "none", color: "#fff", border: "2px solid #fff" }}>
            STAY
          </button>
        )}
      </div>,
      document.body,
    );
  }
  const r = round!;
  const waiting = now < r.start;
  const last = now > r.end; // the clock is at 0: only the run you're in still counts
  return createPortal(
    <div style={box}>
      <span style={gold}>🎯 SCORE ATTACK </span>
      {waiting ? <b>GET READY · STARTS IN {mmss(r.start - now)}</b> : last ? <b style={{ color: "#ff6060" }}>TIME! FINISH THIS RUN NOW ({mmss(r.end + (st.grace || 15000) - now)})</b> : <b>{mmss(r.end - now)} LEFT</b>}
      <span>
        {" "}
        · YOUR BEST {best ? format(best) : "-"}
        {lead ? ` · #1 ${lead.name} ${format(lead.score)}` : ""}
      </span>
      {msg && <div style={{ color: "#ff6060" }}>{msg}</div>}
    </div>,
    document.body,
  );
}
