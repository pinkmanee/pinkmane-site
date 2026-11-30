"use client";

// GHOST RACE, the part a game uses. (The lobby, the ghosts and the results: game/race/session.ts.)
//
// A game opened with ...?play=jungle&race=new makes a lobby; ...&race=ABCD joins one. Then:
//   - a lobby panel with everyone's names, a CHAT and (for the host) START;
//   - 3 2 1, and everybody's run starts on the SAME track (the game builds its path from race.seed());
//   - while you run, the game calls race.report(...) and draws race.ghosts();
//   - when everybody is out: the results, PLAY AGAIN for the host, and the way back to PINKMANE WORLD.
//
// How a game uses it:
//   const race = useGhostRace("jungle", "PINK JUNGLE", fontFamily);
//   race.api.current   -> null (no race on this page) or { seed(), report(d, x, y, alive), ghosts(), start, blocked() }
//   {race.ui}          -> put it next to the game's canvas
//
// PINKMANE'S STAGE SHOW: a lobby you make as PINKMANE shows up on PINKMANE WORLD's banner (JOIN ▶), and the top 2 of
// every race go to your APPROVE card there.

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { COUNT_MS, RaceSession, type Ghost, type RaceView, type Row } from "../../game/race/session";
import { setWorldWire, toWorld } from "../../game/kart/toworld";
import { worldNet } from "../../game/world/online";
import { cameFromWorld, goBackToWorld } from "./ScoreAttack";

export type RaceApi = {
  seed: () => number; // the track everybody runs (build your path from this number)
  report: (d: number, x: number, y: number, alive: boolean) => void; // every frame of your run
  ghosts: () => Ghost[]; // the others, right now
  start: (() => void) | null; // the game sets this: "start a fresh run now"
  blocked: () => boolean; // true = don't let the player start a run by themselves (the lobby / the countdown does it)
};

const read = (k: string) => {
  try {
    return localStorage.getItem(k) || "";
  } catch {
    return "";
  }
};

export function useGhostRace(game: string, title: string, fontFamily: string) {
  const api = useRef<RaceApi | null>(null);
  const sess = useRef<RaceSession | null>(null);
  const [want, setWant] = useState<string | null>(null); // "new", a code, or null = no race on this page
  const [name, setName] = useState("");
  const [view, setView] = useState<RaceView | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [text, setText] = useState("");
  const [order, setOrder] = useState<(Row & { out?: boolean })[]>([]);
  const [now, setNow] = useState(0);
  const [backIn, setBackIn] = useState(-1);
  const [copied, setCopied] = useState(false);
  const local = useRef(false);
  const tried = useRef(false);
  const chatBox = useRef<HTMLDivElement>(null);

  const connect = async (n: string, w: string) => {
    if (busy || sess.current) return;
    const clean = n.trim().toUpperCase();
    if (!clean) return setErr("TYPE A NAME FIRST");
    setBusy(true);
    setErr("");
    try {
      try {
        localStorage.setItem("pinkkart-name", clean);
      } catch {}
      const s = await RaceSession.open({ mode: w === "new" ? "create" : "join", name: clean, code: w === "new" ? undefined : w, owner: read("pinkrun-owner") || undefined, local: local.current, link: read("pinkkart-link") });
      sess.current = s;
      s.onGo = () => api.current?.start?.();
      api.current = {
        seed: () => s.view.seed,
        report: (d, x, y, alive) => s.report(d, x, y, alive),
        ghosts: () => (s.view.phase === "race" ? s.ghosts() : []),
        start: api.current?.start ?? null,
        blocked: () => true,
      };
      s.subscribe(setView);
      const u = new URL(location.href);
      u.searchParams.set("race", s.view.code);
      history.replaceState(null, "", u.pathname + u.search);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "SOMETHING WENT WRONG");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const r = (q.get("race") || "").toUpperCase().replace(/[^A-Z]/g, "");
    if (!r) return;
    local.current = q.has("local");
    const w = r === "NEW" ? "new" : r.slice(0, 4);
    setWant(w);
    // the game must not start runs by itself from now on (even before the lobby is connected)
    api.current = { seed: () => 1, report: () => {}, ghosts: () => [], start: null, blocked: () => true };
    const n = read("pinkkart-name") || read("pinkrun-name");
    setName(n);
    // came from PINKMANE WORLD with a nickname: straight into the lobby
    if (n && !tried.current) {
      tried.current = true;
      connect(n, w);
    }
    const t = window.setInterval(() => {
      setNow(Date.now());
      const s = sess.current;
      if (s && s.view.phase === "race") setOrder(s.order().map((o) => ({ ...o, out: o.id === s.view.me ? s.view.out : s.isOut(o.id) })));
    }, 300);
    return () => {
      clearInterval(t);
      sess.current?.close();
      sess.current = null;
      setWorldWire(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // PINKMANE's lobby: tell PINKMANE WORLD (its show banner gets a JOIN button), like Pink Kart and Pink Ludo do
  const showCode = view && view.isHost && name.toUpperCase().replace(/[^A-Z]/g, "") === "PINKMANE" ? view.code : "";
  useEffect(() => {
    if (!showCode) return;
    let bc: BroadcastChannel | null = null;
    let stop = false;
    const tell = () => toWorld({ kind: "race-lobby", game, code: showCode });
    try {
      bc = new BroadcastChannel("pinkmane-show");
      bc.onmessage = (e) => e.data?.kind === "ask" && tell();
    } catch {}
    tell();
    worldNet(local.current)
      .connect({ name: "PINKMANE", room: read("pw-show-room") || "PUBLIC", owner: read("pinkrun-owner") || undefined, sendOnly: true })
      .then((l) => {
        if (stop) return l.wire.close();
        setWorldWire(l.wire);
        tell();
      })
      .catch(() => {});
    const again = window.setInterval(tell, 10000);
    // closing the tab closes the lobby: take the JOIN button off the world's banner
    const bye = () => toWorld({ kind: "race-lobby", game, code: "" });
    window.addEventListener("pagehide", bye);
    return () => {
      stop = true;
      clearInterval(again);
      window.removeEventListener("pagehide", bye);
      bc?.close();
      bye();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCode]);

  useEffect(() => {
    chatBox.current?.scrollTo({ top: 1e6 });
  }, [view?.chat.length, view?.phase]);

  // the results are up and you came from the world: back to the stage by yourself
  const resultsForGuest = !!view && view.phase === "results" && !view.isHost && cameFromWorld();
  useEffect(() => {
    if (!resultsForGuest) return setBackIn(-1);
    setBackIn(10);
    const t = window.setInterval(() => setBackIn((n) => (n > 0 ? n - 1 : n)), 1000);
    return () => clearInterval(t);
  }, [resultsForGuest]);
  useEffect(() => {
    if (backIn === 0) goBackToWorld();
  }, [backIn]);

  let ui: React.ReactNode = null;
  if (want && typeof document !== "undefined") {
    const s = sess.current;
    const btn: React.CSSProperties = { fontFamily, fontSize: 11, padding: "9px 12px", cursor: "pointer", color: "#fff", background: "#ff46c8", border: "3px solid #fff", boxShadow: "3px 3px 0 #000" };
    const dim: React.CSSProperties = { ...btn, background: "rgba(20,8,28,.9)" };
    const panel: React.CSSProperties = {
      position: "fixed",
      left: "50%",
      top: "50%",
      transform: "translate(-50%, -50%)",
      zIndex: 9997,
      width: "min(430px, 94vw)",
      maxHeight: "92vh",
      overflowY: "auto",
      display: "flex",
      flexDirection: "column",
      gap: 10,
      padding: 16,
      background: "rgba(12, 5, 18, 0.95)",
      border: "3px solid #3ce8f0",
      boxShadow: "0 0 30px rgba(60, 232, 240, 0.5), 6px 6px 0 #000",
      color: "#f6e6ff",
      fontFamily,
      fontSize: 10,
      lineHeight: 1.6,
    };
    const head = <div style={{ fontSize: 14, color: "#3ce8f0", textShadow: "2px 2px 0 #000" }}>👻 GHOST RACE · {title}</div>;
    const input: React.CSSProperties = { fontFamily, fontSize: 12, padding: 9, background: "#0a0410", color: "#fff", border: "2px solid #3ce8f0", width: "100%", boxSizing: "border-box", outline: "none" };
    const chat = view && (
      <>
        <div ref={chatBox} style={{ maxHeight: 110, minHeight: 44, overflowY: "auto", background: "rgba(0,0,0,.4)", padding: 6, fontSize: 9, wordBreak: "break-word" }}>
          {view.chat.length === 0 && <div style={{ opacity: 0.6 }}>say hi 👋</div>}
          {view.chat.map((l, i) => (
            <div key={i}>
              <b style={{ color: "#ff8ce0" }}>{l.name}:</b> {l.text}
            </div>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            s?.say(text);
            setText("");
          }}
        >
          <input style={input} value={text} maxLength={80} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.stopPropagation()} placeholder="CHAT · TYPE + ENTER" />
        </form>
      </>
    );
    const backBtn = cameFromWorld() && (
      <button style={{ ...btn, background: "#36c4ff", color: "#0a1a26" }} onClick={goBackToWorld}>
        {backIn > 0 ? `◀ BACK TO THE STAGE IN ${backIn}` : "◀ BACK TO PINKMANE WORLD"}
      </button>
    );
    const leave = () => {
      const u = new URL(location.href);
      u.searchParams.delete("race");
      location.href = u.pathname + u.search;
    };

    let body: React.ReactNode;
    if (!view) {
      // not in the lobby yet: your name
      body = (
        <div style={panel} onPointerDown={(e) => e.stopPropagation()}>
          {head}
          <div>{want === "new" ? "MAKE A LOBBY: you get a code for your friends." : `JOIN LOBBY ${want}`}</div>
          <input style={input} value={name} maxLength={12} onChange={(e) => setName(e.target.value.toUpperCase())} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") connect(name, want); }} placeholder="YOUR NAME" />
          <button style={btn} disabled={busy} onClick={() => connect(name, want)}>
            {busy ? "CONNECTING..." : want === "new" ? "▶ MAKE THE LOBBY" : "▶ JOIN"}
          </button>
          {err && <div style={{ color: "#ff6060" }}>{err}</div>}
          <button style={dim} onClick={leave}>
            PLAY ALONE INSTEAD
          </button>
        </div>
      );
    } else if (view.hostGone || view.error) {
      body = (
        <div style={panel} onPointerDown={(e) => e.stopPropagation()}>
          {head}
          <div style={{ color: "#ff6060" }}>{view.error || "THE HOST LEFT · THIS LOBBY IS CLOSED"}</div>
          {backBtn}
          <button style={dim} onClick={leave}>
            PLAY ALONE
          </button>
        </div>
      );
    } else if (view.phase === "lobby" || view.phase === "results") {
      const people = Object.entries(view.people);
      body = (
        <div style={panel} onPointerDown={(e) => e.stopPropagation()}>
          {head}
          {view.phase === "results" ? (
            <div>
              <div style={{ fontSize: 13, color: "#ffd84a", marginBottom: 4 }}>{view.rows[0] ? `🏆 ${view.rows[0].name} WINS` : "RACE OVER"}</div>
              {view.rows.slice(0, 8).map((r, i) => (
                <div key={r.id} style={{ color: r.id === view.me ? "#ff8ce0" : "#fff" }}>
                  {i + 1}. {r.name} · {Math.floor(r.d)} m
                </div>
              ))}
            </div>
          ) : (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span>LOBBY</span>
                <b style={{ fontSize: 22, letterSpacing: 5, color: "#fff" }}>{view.code}</b>
                <button
                  style={{ ...dim, fontSize: 8, padding: "6px 8px" }}
                  onClick={() => {
                    navigator.clipboard?.writeText(location.href).then(() => {
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    });
                  }}
                >
                  {copied ? "✔ COPIED" : "COPY INVITE LINK"}
                </button>
              </div>
              <div>
                {people.length} HERE: {people.map(([id, n]) => (id === view.me ? `${n} (YOU)` : n)).join(", ")}
              </div>
              <div style={{ opacity: 0.8 }}>everyone runs the same track and sees the others as ghosts · the one who gets the farthest wins</div>
            </>
          )}
          {chat}
          {view.isHost ? (
            <button style={btn} onClick={() => s?.start()}>
              {view.phase === "results" ? "↻ RACE AGAIN" : "▶ START THE RACE"}
            </button>
          ) : (
            <div style={{ textAlign: "center" }}>{view.phase === "results" ? "WAITING FOR THE HOST..." : "WAITING FOR THE HOST TO START..."}</div>
          )}
          {backBtn}
          {backIn > 0 && (
            <button style={dim} onClick={() => setBackIn(-2)}>
              STAY HERE
            </button>
          )}
          <button style={{ ...dim, fontSize: 8 }} onClick={leave}>
            LEAVE THE LOBBY
          </button>
        </div>
      );
    } else {
      // counting down or racing: only small things on screen
      const left = Math.ceil((view.goAt - now) / 1000);
      body = (
        <>
          {view.phase === "count" && (
            <div style={{ position: "fixed", left: "50%", top: "38%", transform: "translate(-50%, -50%)", zIndex: 9997, fontFamily, fontSize: "clamp(50px, 16vw, 120px)", color: "#fff", textShadow: "6px 6px 0 #ff46c8, 10px 10px 0 #000", pointerEvents: "none" }}>
              {left > 0 ? Math.min(3, left) : "GO"}
            </div>
          )}
          <div style={{ position: "fixed", right: 8, top: 8, zIndex: 9997, fontFamily, fontSize: "clamp(7px, 1.9vw, 10px)", lineHeight: 1.7, color: "#fff", background: "rgba(12, 5, 18, 0.85)", border: "2px solid #3ce8f0", padding: "6px 8px", pointerEvents: "none", minWidth: 120 }}>
            <div style={{ color: "#3ce8f0" }}>👻 {view.out ? "YOU'RE OUT · WATCH" : "GHOST RACE"}</div>
            {order.slice(0, 6).map((r, i) => (
              <div key={r.id} style={{ color: r.id === view.me ? "#ff8ce0" : "#fff", opacity: r.out ? 0.55 : 1 }}>
                {i + 1}. {r.name} {Math.floor(r.d)}m{r.out ? " ☠" : ""}
              </div>
            ))}
          </div>
        </>
      );
    }
    ui = createPortal(body, document.body);
  }
  void COUNT_MS;
  return { api, ui };
}
