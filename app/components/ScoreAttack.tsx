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
type State = { now: number; grace: number; round: { id: string; game: string; start: number; end: number } | null; top: Top[]; playing?: number; done?: number };

function readNote(): Note | null {
  try {
    const n = JSON.parse(localStorage.getItem(KEY) || "null");
    return n && typeof n.id === "string" && typeof n.game === "string" && typeof n.name === "string" ? n : null;
  } catch {
    return null;
  }
}
const listeners = new Set<(best: number, top: Top[] | null, err: string) => void>();
// what the bar shows (kept here, outside the bar, so it survives the Top 10 box opening and closing)
const mem = { best: 0, msg: "", id: "", done: false }; // done = your one run of this round is over

// Is a round on for this game on this device? (Then the game shows the ROUND's board after a run, under your world nickname.)
export function attackOn(game: string): string | null {
  const note = readNote();
  return note && note.game === game ? note.name : null;
}

// A run just ended in `game`: if it's the round's game, send it in. Answers with the round's own board
// ({ top, error }), or null when no round is on for this game (then the game shows its normal Top 10).
export function attackReport(game: string, score: number, runTime: number): Promise<{ top: Top[]; error: string }> | null {
  const note = readNote();
  if (!note || note.game !== game) return null;
  let device = "";
  let owner = "";
  try {
    owner = localStorage.getItem("pinkrun-owner") || ""; // (PINKMANE's own code, when it was typed on this device)
    device = localStorage.getItem(DEVICE_KEY) || "";
    if (!device) {
      device = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(DEVICE_KEY, device);
    }
  } catch {}
  const board = () =>
    fetch("/api/attack", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => (j.round && j.round.id === note.id && Array.isArray(j.top) ? (j.top as Top[]) : []))
      .catch(() => [] as Top[]);
  if (mem.id === note.id) mem.done = true; // ONE LIFE: that was your run
  if (!(score >= 1)) return board().then((top) => ({ top, error: "" }));
  return fetch("/api/attack", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ act: "score", id: note.id, name: note.name, link: note.link, score: Math.floor(score), runTime, device, owner, final: true }),
  })
    .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
    .then(async ({ ok, j }) => {
      if (ok) {
        const top: Top[] = Array.isArray(j.top) ? j.top : [];
        listeners.forEach((f) => f(Number(j.best) || 0, top, ""));
        return { top, error: "" };
      }
      const error = String(j.error || "COULD NOT SAVE").toUpperCase();
      listeners.forEach((f) => f(0, null, error));
      return { top: await board(), error };
    })
    .catch(async () => ({ top: await board(), error: "COULD NOT REACH THE SCOREBOARD" }));
}

// THE SCORE SO FAR, while you're still playing: games call this every frame. During a round it's sent in about every
// 5 seconds (only when it went up), and once more the moment the clock hits 0, so a long run counts without dying.
const liveMem = { game: "", score: 0, runTime: 0, sentAt: 0, sentScore: 0, id: "" };
function liveSend() {
  const note = readNote();
  if (!note || note.game !== liveMem.game || liveMem.score <= liveMem.sentScore || liveMem.score < 1 || mem.done) return;
  liveMem.sentAt = Date.now();
  liveMem.sentScore = liveMem.score;
  let device = "";
  let owner = "";
  try {
    owner = localStorage.getItem("pinkrun-owner") || "";
    device = localStorage.getItem(DEVICE_KEY) || "";
  } catch {}
  if (!device) {
    device = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
    try {
      localStorage.setItem(DEVICE_KEY, device);
    } catch {}
  }
  fetch("/api/attack", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ act: "score", id: note.id, name: note.name, link: note.link, score: liveMem.score, runTime: liveMem.runTime, device, owner }) })
    .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
    .then(({ ok, j }) => listeners.forEach((f) => (ok ? f(Number(j.best) || 0, Array.isArray(j.top) ? j.top : null, "") : f(0, null, String(j.error || "").toUpperCase()))))
    .catch(() => {});
}
export function attackLive(game: string, score: number, runTime: number) {
  if (liveMem.game !== game || score < liveMem.score) {
    // a new run (or another game): start counting again
    liveMem.game = game;
    liveMem.sentScore = Math.min(liveMem.sentScore, score);
  }
  liveMem.score = Math.floor(score);
  liveMem.runTime = runTime;
  if (Date.now() - liveMem.sentAt > 5000 && liveMem.score > liveMem.sentScore) liveSend();
}

// PINKMANE's own game tab (opened from his host panel: the world keeps running in his other tab)
function isHostTab() {
  try {
    if (new URLSearchParams(location.search).has("hosttab")) sessionStorage.setItem("pw-hosttab", "1"); // (remembered: the address can change)
    return sessionStorage.getItem("pw-hosttab") === "1" || JSON.parse(localStorage.getItem(KEY) || "null")?.host === true;
  } catch {
    return false;
  }
}
// came here from PINKMANE WORLD (a portal, or a JOIN / PLAY NOW button on the show's banner)
export function cameFromWorld() {
  try {
    return localStorage.getItem("pw-kart-from") === "1" || !!sessionStorage.getItem("pw-from-world") || isHostTab();
  } catch {
    return false;
  }
}
export function goBackToWorld() {
  // PINKMANE's own game tab (opened from the host panel): the world is still running in the other tab, so this one just closes
  if (isHostTab()) {
    try {
      localStorage.removeItem(KEY);
      sessionStorage.removeItem("pw-hosttab");
    } catch {}
    window.close();
    window.setTimeout(() => {
      document.body.innerHTML = '<div style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#12041c;color:#ff8ce0;font:16px monospace;text-align:center;padding:20px">YOU CAN CLOSE THIS TAB · PINKMANE WORLD IS STILL OPEN IN YOUR OTHER TAB</div>';
    }, 400);
    return;
  }
  try {
    localStorage.removeItem(KEY);
    localStorage.setItem("pw-spawn", "stage"); // you land at the stage (the winner's song is about to play)
    localStorage.setItem("pw-return", "1"); // ...and walk straight back in under the same nickname
    localStorage.removeItem("pw-kart-from");
    sessionStorage.removeItem("pw-from-world");
  } catch {}
  window.location.href = "/games/pink-world";
}

// THE BIG "BACK TO PINKMANE WORLD" BUTTON: every game shows it when a run is over, if you came from the world.
export function BackToWorldBig({ fontFamily }: { fontFamily: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(cameFromWorld()), []);
  if (!show) return null;
  return createPortal(
    <button
      onClick={goBackToWorld}
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        left: "50%",
        bottom: "max(18px, 4vh)",
        transform: "translateX(-50%)",
        zIndex: 9999,
        fontFamily,
        fontSize: "clamp(12px, 3.4vw, 18px)",
        padding: "14px 22px",
        whiteSpace: "nowrap",
        cursor: "pointer",
        color: "#fff",
        background: "#ff46c8",
        border: "4px solid #fff",
        boxShadow: "0 0 26px rgba(255, 70, 200, 0.9), 6px 6px 0 #000",
        textShadow: "2px 2px 0 #000",
      }}
    >
      ◀ BACK TO PINKMANE WORLD
    </button>,
    document.body,
  );
}

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function ScoreAttackHud({ game, fontFamily, format }: { game: string; fontFamily: string; format: (score: number) => string }) {
  const [note, setNote] = useState<Note | null>(null);
  const [st, setSt] = useState<State | null>(null);
  const [best, setBestRaw] = useState(mem.best);
  const [msg, setMsgRaw] = useState(mem.msg);
  const setBest = (f: (b: number) => number) => setBestRaw((b) => (mem.best = f(b)));
  const setMsg = (m: string) => setMsgRaw((mem.msg = m));
  const [tick, setTick] = useState(0);
  const [backIn, setBackIn] = useState(-1);
  const offset = useRef(0); // the server's clock minus this device's clock
  const sawRound = useRef(false);
  const flushed = useRef("");

  useEffect(() => {
    const n = readNote();
    if (n && n.game === game) {
      if (mem.id !== n.id) {
        // a new round: start clean
        mem.id = n.id;
        mem.best = 0;
        mem.msg = "";
        mem.done = false;
        setBestRaw(0);
        setMsgRaw("");
      }
      setNote(n);
    }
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
      return localStorage.getItem("pw-kart-from") === "1" || isHostTab();
    } catch {
      return false;
    }
  })();
  const back = goBackToWorld;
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
    fontSize: over ? "clamp(11px, 3vw, 16px)" : "clamp(8px, 2.2vw, 11px)",
    lineHeight: 1.7,
    textAlign: "center",
    pointerEvents: over ? "auto" : "none",
  };
  const gold: React.CSSProperties = { color: "#ffd84a" };
  // (drawn straight onto the page, not inside the game's little screen, so it's the same size in every game)
  if (over) {
    return createPortal(
      <div style={box}>
        <div style={gold}>🎯 ROUND OVER! {top.length ? "FINAL:" : "NOBODY SCORED"}</div>
        {top.slice(0, 3).map((t, i) => (
          <div key={t.name} style={{ color: t.name === note.name ? "#ff8ce0" : "#fff" }}>
            {i + 1}. {t.name} · {format(t.score)}
          </div>
        ))}
        <button onClick={back} style={{ fontFamily, fontSize: "inherit", marginTop: 8, padding: "12px 16px", cursor: "pointer", background: "#ff46c8", color: "#fff", border: "3px solid #fff" }}>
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
  const last = now > r.end; // the clock is at 0: your score right now is what counts
  if (last && flushed.current !== r.id) {
    flushed.current = r.id;
    liveMem.sentAt = 0;
    liveSend();
  }
  return createPortal(
    <div style={box}>
      <span style={gold}>🎯 SCORE ATTACK </span>
      {waiting ? (
        <b>GET READY · {mmss(r.start - now)}</b>
      ) : last ? (
        <b style={{ color: "#ff6060" }}>ROUND OVER · COUNTING THE SCORES...</b>
      ) : mem.done ? (
        <b style={{ color: "#7dff6a" }}>YOUR RUN IS IN · {st.playing ? `${st.playing} STILL PLAYING` : "WAITING FOR THE OTHERS"}</b>
      ) : (
        <b>ONE LIFE · MAKE IT COUNT{r.end - now < 60000 ? ` · ${mmss(r.end - now)} LEFT` : ""}</b>
      )}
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
