"use client";

// PINK LUDO: PINKMANE's take on the classic board game. 2-4 players: against the computer, friends on the same screen,
// or online with a 4-letter lobby code.
//
//   the rules + the board ............ game/ludo/rules.ts
//   lobbies, online, the computer .... game/ludo/online.ts
//   the lobby passes (site side) ..... app/api/ludo/token/route.ts
//
// The board is drawn on a canvas; everything you read and tap around it is normal page text.

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { COLORS, HOME, SAFE, TRACK_CELLS, LANE_CELLS, BASE_CORNERS, STARTS, cellOf, movable, type Game } from "../../../game/ludo/rules";
import { LudoSession, TURN_SECONDS, type View } from "../../../game/ludo/online";
import BackToWorld from "../../components/BackToWorld";

const NAME_KEY = "pinkrun-name"; // the same name as on every other scoreboard
const SOUND_KEY = "pinkludo-sound";
const INK = "#120818";
const PINK = "#ff5fd2";

// ---------------------------------------------------------------- little sounds (made in the browser, no files)
let actx: AudioContext | null = null;
function beep(freq: number, ms: number, type: OscillatorType = "square", vol = 0.05, slide = 0) {
  try {
    if (localStorage.getItem(SOUND_KEY) === "off") return;
    actx = actx ?? new AudioContext();
    const t = actx.currentTime;
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + ms / 1000);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    o.connect(g).connect(actx.destination);
    o.start(t);
    o.stop(t + ms / 1000 + 0.02);
  } catch {}
}
const sfx = {
  roll: () => [0, 60, 120, 180, 240].forEach((d, i) => setTimeout(() => beep(300 + Math.random() * 400, 40, "square", 0.03), d + i)),
  step: () => beep(660, 45, "triangle", 0.05),
  out: () => beep(330, 160, "square", 0.05, 500),
  cap: () => beep(700, 380, "sawtooth", 0.05, -560),
  home: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 120, "square", 0.04), i * 90)),
  turn: () => beep(880, 90, "triangle", 0.05),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => setTimeout(() => beep(f, 160, "square", 0.045), i * 130)),
};

// ---------------------------------------------------------------- drawing the board
type Disp = { x: number; y: number; p: number }; // a token's shown position (grid units) and shown progress

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  // a 7-finger leaf, the safe square mark
  ctx.save();
  ctx.translate(x, y + r * 0.15);
  ctx.fillStyle = color;
  const fingers = [
    [0, 1],
    [-0.45, 0.8],
    [0.45, 0.8],
    [-0.85, 0.5],
    [0.85, 0.5],
    [-0.6, 0.25],
    [0.6, 0.25],
  ];
  const angles = [0, -0.5, 0.5, -1.05, 1.05, -1.6, 1.6];
  angles.forEach((a, i) => {
    const len = r * fingers[i][1];
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, -len / 2, len * 0.17, len / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  ctx.fillRect(-r * 0.05, 0, r * 0.1, r * 0.45);
  ctx.restore();
}

function drawBoard(ctx: CanvasRenderingContext2D, S: number, t: number, empty: boolean[] = []) {
  const c = S / 15;
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, S, S);
  // the four bases
  BASE_CORNERS.forEach(([r0, c0], s) => {
    const col = COLORS[s];
    ctx.fillStyle = col.main;
    ctx.fillRect(c0 * c, r0 * c, 6 * c, 6 * c);
    // stripes, slowly moving
    ctx.save();
    ctx.beginPath();
    ctx.rect(c0 * c, r0 * c, 6 * c, 6 * c);
    ctx.clip();
    ctx.fillStyle = col.dark;
    ctx.globalAlpha = 0.25;
    const off = ((t / 60) % (c * 1.2)) - c * 1.2;
    for (let k = -8; k < 14; k++) {
      ctx.beginPath();
      const x = c0 * c + k * c * 1.2 + off;
      ctx.moveTo(x, r0 * c);
      ctx.lineTo(x + c * 0.5, r0 * c);
      ctx.lineTo(x + c * 0.5 - 6 * c, r0 * c + 6 * c);
      ctx.lineTo(x - 6 * c, r0 * c + 6 * c);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    if (empty[s]) {   // nobody plays this colour
      ctx.fillStyle = "rgba(10, 4, 16, 0.62)";
      ctx.fillRect(c0 * c, r0 * c, 6 * c, 6 * c);
    }
    // the dark yard with 4 holes
    ctx.fillStyle = "#1c0f26";
    const m = c * 0.8;
    ctx.beginPath();
    ctx.roundRect(c0 * c + m, r0 * c + m, 6 * c - 2 * m, 6 * c - 2 * m, c * 0.5);
    ctx.fill();
    ctx.strokeStyle = col.light;
    ctx.lineWidth = Math.max(2, c * 0.08);
    ctx.stroke();
    for (const [dr, dc] of [
      [1.95, 1.95],
      [1.95, 4.05],
      [4.05, 1.95],
      [4.05, 4.05],
    ]) {
      ctx.beginPath();
      ctx.arc((c0 + dc) * c, (r0 + dr) * c, c * 0.62, 0, Math.PI * 2);
      ctx.fillStyle = "#2c1a3a";
      ctx.fill();
      ctx.strokeStyle = col.dark;
      ctx.stroke();
    }
  });
  // the track
  const cell = (r: number, cc: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(cc * c, r * c, c, c);
    ctx.strokeStyle = "#0a0410";
    ctx.lineWidth = Math.max(1, c * 0.06);
    ctx.strokeRect(cc * c + 0.5, r * c + 0.5, c - 1, c - 1);
  };
  TRACK_CELLS.forEach(([r, cc], i) => {
    const startOf = STARTS.indexOf(i);
    cell(r, cc, startOf >= 0 ? COLORS[startOf].main : (r + cc) % 2 ? "#3a2450" : "#332046");
    if (SAFE.has(i)) leaf(ctx, (cc + 0.5) * c, (r + 0.5) * c, c * 0.36, startOf >= 0 ? "rgba(255,255,255,0.85)" : "#7be03c");
  });
  LANE_CELLS.forEach((lane, s) => lane.forEach(([r, cc]) => cell(r, cc, COLORS[s].main)));
  // the middle: four triangles pointing in
  const mid = 7.5 * c;
  const tri = (s: number, pts: [number, number][]) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    pts.slice(1).forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
    ctx.fillStyle = COLORS[s].main;
    ctx.fill();
    ctx.strokeStyle = "#0a0410";
    ctx.stroke();
  };
  tri(0, [[6 * c, 6 * c], [mid, mid], [6 * c, 9 * c]]);
  tri(1, [[6 * c, 6 * c], [9 * c, 6 * c], [mid, mid]]);
  tri(2, [[9 * c, 6 * c], [9 * c, 9 * c], [mid, mid]]);
  tri(3, [[6 * c, 9 * c], [mid, mid], [9 * c, 9 * c]]);
  // a pulsing pink core
  const pulse = 0.5 + 0.5 * Math.sin(t / 300);
  ctx.beginPath();
  ctx.arc(mid, mid, c * (0.32 + pulse * 0.08), 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.shadowColor = PINK;
  ctx.shadowBlur = c * 0.6;
  ctx.fill();
  ctx.shadowBlur = 0;
  // little arrows into each home lane
  const arrow = (r: number, cc: number, dir: number) => {
    ctx.save();
    ctx.translate((cc + 0.5) * c, (r + 0.5) * c);
    ctx.rotate(dir);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath();
    ctx.moveTo(c * 0.28, 0);
    ctx.lineTo(-c * 0.16, -c * 0.24);
    ctx.lineTo(-c * 0.16, c * 0.24);
    ctx.fill();
    ctx.restore();
  };
  arrow(7, 0, 0);
  arrow(0, 7, Math.PI / 2);
  arrow(7, 14, Math.PI);
  arrow(14, 7, -Math.PI / 2);
}

function drawToken(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, s: number, t: number, glow: boolean, bob: number) {
  const col = COLORS[s];
  y -= bob;
  // shadow
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.85 + bob, r * 0.8, r * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  if (glow) {
    ctx.beginPath();
    ctx.arc(x, y, r * (1.35 + 0.12 * Math.sin(t / 120)), 0, Math.PI * 2);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = Math.max(2, r * 0.18);
    ctx.stroke();
  }
  // body: a round little blob with a tuft
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col.main;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.14);
  ctx.strokeStyle = col.dark;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x - r * 0.35, y - r * 0.45, r * 0.28, r * 0.18, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = col.light;
  ctx.fill();
  ctx.fillStyle = col.dark;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.2, y - r * 0.92);
  ctx.lineTo(x + r * 0.05, y - r * 1.45);
  ctx.lineTo(x + r * 0.25, y - r * 0.9);
  ctx.fill();
  // eyes
  const blink = (t + s * 700) % 3200 < 120;
  for (const ex of [-0.33, 0.33]) {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    if (blink) ctx.fillRect(x + ex * r - r * 0.2, y - r * 0.02, r * 0.4, r * 0.08);
    else {
      ctx.ellipse(x + ex * r, y, r * 0.22, r * 0.27, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#120818";
      ctx.beginPath();
      ctx.arc(x + ex * r + r * 0.05, y + r * 0.04, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ---------------------------------------------------------------- the dice
const PIPS: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [0, 2], [2, 0], [2, 2]],
  5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
  6: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]],
};
function Dice({ value, color, spinning, onClick, active }: { value: number; color: string; spinning: boolean; onClick: () => void; active: boolean }) {
  return (
    <button className={`pl-dice ${active ? "pl-dice-on" : ""} ${spinning ? "pl-dice-spin" : ""}`} style={{ borderColor: color, boxShadow: active ? `0 0 0 4px ${color}, 6px 6px 0 #000` : undefined }} onClick={onClick} aria-label={value ? `Dice: ${value}` : "Roll the dice"}>
      <div className="pl-pips">
        {value
          ? PIPS[value].map(([r, c], i) => <span key={i} style={{ gridRow: r + 1, gridColumn: c + 1, background: color }} />)
          : <b className="pl-q">?</b>}
      </div>
    </button>
  );
}

// ================================================================ the page
export default function PinkLudo({ pixelFont }: { pixelFont: string }) {
  const [screen, setScreen] = useState<"menu" | "room">("menu");
  const [name, setName] = useState("");
  const [owner, setOwner] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [view, setView] = useState<View | null>(null);
  const [sound, setSound] = useState(true);
  const [chatText, setChatText] = useState("");
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(0);
  const sess = useRef<LudoSession | null>(null);
  const local = useRef(false);

  useEffect(() => {
    try {
      setName(localStorage.getItem(NAME_KEY) ?? "");
      setSound(localStorage.getItem(SOUND_KEY) !== "off");
      const q = new URLSearchParams(location.search);
      local.current = q.has("local");
      const j = q.get("join");
      if (j) setCode(j.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4));
    } catch {}
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => {
      clearInterval(t);
      sess.current?.close();
    };
  }, []);

  const isPinkmane = name.toUpperCase().replace(/[^A-Z]/g, "").includes("PINKMANE");

  const go = useCallback(
    async (mode: "create" | "join" | "offline") => {
      setErr("");
      const n = name.trim();
      if (mode !== "offline" && !n) return setErr("TYPE A NAME FIRST");
      if (mode === "join" && code.length !== 4) return setErr("THE CODE IS 4 LETTERS");
      try {
        localStorage.setItem(NAME_KEY, n.toUpperCase());
      } catch {}
      setBusy(mode);
      try {
        sess.current?.close();
        const s = await LudoSession.open({ mode, name: n || "YOU", code, owner: isPinkmane ? owner : undefined, local: local.current });
        sess.current = s;
        s.subscribe(setView);
        setScreen("room");
        if (mode !== "offline") history.replaceState(null, "", `?join=${s.view.code}${local.current ? "&local" : ""}`);
      } catch (e) {
        setErr(e instanceof Error ? e.message : "SOMETHING WENT WRONG");
      } finally {
        setBusy("");
      }
    },
    [name, code, owner, isPinkmane],
  );

  const leave = () => {
    sess.current?.close();
    sess.current = null;
    setView(null);
    setScreen("menu");
    history.replaceState(null, "", location.pathname + (local.current ? "?local" : ""));
  };

  const toggleSound = () => {
    const on = !sound;
    setSound(on);
    try {
      localStorage.setItem(SOUND_KEY, on ? "on" : "off");
    } catch {}
  };

  return (
    <main className="pl" style={{ fontFamily: pixelFont }}>
      <BackToWorld font={pixelFont} />
      <div className="pl-top">
        <Link
          href="/"
          className="pl-btn pl-small"
          onClick={() => {
            try {
              sessionStorage.setItem("pinkmane-open-games", "1");
            } catch {}
          }}
        >
          ← GAMES
        </Link>
        <h1 className="pl-logo">
          PINK <span>LUDO</span>
        </h1>
        <button className="pl-btn pl-small" onClick={toggleSound}>
          {sound ? "♪ ON" : "♪ OFF"}
        </button>
      </div>

      {screen === "menu" && (
        <div className="pl-panel pl-menu">
          <p className="pl-sub">roll · race your 4 blobs home · knock the others back to base</p>
          <label className="pl-label">YOUR NAME</label>
          <input className="pl-input" value={name} maxLength={12} onChange={(e) => setName(e.target.value.toUpperCase())} placeholder="NAME" autoComplete="off" />
          {isPinkmane && (
            <input className="pl-input" type="password" autoComplete="new-password" data-lpignore="true" data-1p-ignore="true" value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="OWNER CODE" />
          )}
          <button className="pl-btn pl-big" onClick={() => go("offline")} disabled={!!busy}>
            ▶ PLAY OFFLINE
            <small>vs the computer or friends on this screen</small>
          </button>
          <button className="pl-btn pl-big pl-alt" onClick={() => go("create")} disabled={!!busy}>
            {busy === "create" ? "MAKING A LOBBY..." : "+ CREATE LOBBY"}
            <small>get a code, send it to your friends</small>
          </button>
          <div className="pl-join">
            <input className="pl-input pl-code" value={code} maxLength={4} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))} onKeyDown={(e) => e.key === "Enter" && go("join")} placeholder="CODE" autoComplete="off" />
            <button className="pl-btn pl-alt" onClick={() => go("join")} disabled={!!busy}>
              {busy === "join" ? "JOINING..." : "JOIN LOBBY"}
            </button>
          </div>
          {err && <div className="pl-err">{err}</div>}
          <details className="pl-rules">
            <summary>HOW TO PLAY</summary>
            <ul>
              <li>roll a 6 to bring a blob out of your base</li>
              <li>a 6 = roll again (three 6s in a row and your turn is over)</li>
              <li>land on someone and they go back to their base, and you roll again</li>
              <li>leaf squares and start squares are safe: nobody can knock you out there</li>
              <li>you need the exact number to get home. first with every blob home wins</li>
            </ul>
          </details>
        </div>
      )}

      {screen === "room" && view && sess.current && (
        <Room
          view={view}
          s={sess.current}
          now={now}
          onLeave={leave}
          chatText={chatText}
          setChatText={setChatText}
          copied={copied}
          onCopy={() => {
            const url = `${location.origin}${location.pathname}?join=${view.code}`;
            navigator.clipboard?.writeText(url).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            });
          }}
        />
      )}
      <style jsx global>{CSS}</style>
    </main>
  );
}

// ---------------------------------------------------------------- lobby + game
function Room({ view, s, now, onLeave, chatText, setChatText, copied, onCopy }: { view: View; s: LudoSession; now: number; onLeave: () => void; chatText: string; setChatText: (t: string) => void; copied: boolean; onCopy: () => void }) {
  const online = view.mode === "online";
  if (view.error && !view.game && view.seats.every((x) => x.id !== view.me))
    return (
      <div className="pl-panel pl-menu">
        <div className="pl-err">{view.error}</div>
        <button className="pl-btn pl-big" onClick={onLeave}>
          ← BACK
        </button>
      </div>
    );
  return (
    <div className="pl-room">
      {view.hostGone && (
        <div className="pl-banner">
          THE HOST LEFT · THIS GAME IS OVER
          <button className="pl-btn pl-small" onClick={onLeave}>
            MENU
          </button>
        </div>
      )}
      {view.phase === "lobby" || !view.game ? <Lobby view={view} s={s} onLeave={onLeave} copied={copied} onCopy={onCopy} /> : <Play view={view} s={s} now={now} onLeave={onLeave} />}
      {online && <Chat view={view} s={s} text={chatText} setText={setChatText} />}
    </div>
  );
}

function Lobby({ view, s, onLeave, copied, onCopy }: { view: View; s: LudoSession; onLeave: () => void; copied: boolean; onCopy: () => void }) {
  const online = view.mode === "online";
  const watchers = Object.entries(view.people).filter(([id]) => !view.seats.some((x) => x.kind === "human" && x.id === id));
  return (
    <div className="pl-panel pl-lobby">
      {online ? (
        <div className="pl-codebox">
          <div className="pl-label">LOBBY CODE</div>
          <div className="pl-bigcode">{view.code}</div>
          <button className="pl-btn pl-small" onClick={onCopy}>
            {copied ? "✔ COPIED" : "COPY INVITE LINK"}
          </button>
          {!view.live && <div className="pl-dim">connecting...</div>}
        </div>
      ) : (
        <div className="pl-label">PLAY OFFLINE · tap a seat to change it</div>
      )}
      <div className="pl-seats">
        {view.seats.map((seat, i) => {
          const col = COLORS[i];
          const mine = seat.kind === "human" && seat.id === view.me;
          const label = seat.kind === "off" ? (online ? "OPEN" : "OFF") : seat.kind === "cpu" ? "CPU" : seat.name;
          const can = view.isHost && i !== 0 && !(online && seat.kind === "human");
          return (
            <div key={i} className={`pl-seat ${seat.kind === "off" ? "pl-seat-off" : ""}`} style={{ borderColor: col.main, background: seat.kind === "off" ? undefined : `${col.main}33` }}>
              <span className="pl-dot" style={{ background: col.main }} />
              <span className="pl-seat-name">
                {label}
                {mine && online && " (YOU)"}
              </span>
              <span className="pl-seat-col">{col.name}</span>
              {can && (
                <button className="pl-btn pl-tiny" onClick={() => s.toggleSeat(i)}>
                  {online ? (seat.kind === "cpu" ? "OPEN" : "+ CPU") : seat.kind === "cpu" ? "→ FRIEND" : seat.kind === "human" ? "→ OFF" : "→ CPU"}
                </button>
              )}
              {view.isHost && online && seat.kind === "human" && !mine && (
                <button className="pl-btn pl-tiny" onClick={() => s.kick(i)}>
                  KICK
                </button>
              )}
            </div>
          );
        })}
      </div>
      {online && watchers.length > 0 && <div className="pl-dim">watching: {watchers.map(([, n]) => n).join(", ")}</div>}
      <div className="pl-row">
        <span className="pl-label">BLOBS EACH</span>
        {[4, 2].map((n) => (
          <button key={n} className={`pl-btn pl-tiny ${view.per === n ? "pl-picked" : ""}`} disabled={!view.isHost} onClick={() => s.setPer(n)}>
            {n === 4 ? "4 · CLASSIC" : "2 · QUICK"}
          </button>
        ))}
      </div>
      {view.isHost ? (
        <button className="pl-btn pl-big" disabled={!s.canStart()} onClick={() => s.start()}>
          ▶ START
          <small>{s.canStart() ? "everyone in? go" : "needs at least 2 players (add a CPU)"}</small>
        </button>
      ) : (
        <div className="pl-wait">WAITING FOR THE HOST TO START...</div>
      )}
      <button className="pl-btn pl-small" onClick={onLeave}>
        LEAVE
      </button>
    </div>
  );
}

function Play({ view, s, now, onLeave }: { view: View; s: LudoSession; now: number; onLeave: () => void }) {
  const g = view.game as Game;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const gRef = useRef(g);
  gRef.current = g;
  const disp = useRef<Disp[][]>([]);
  const myTurn = s.myTurn();
  const opts = myTurn && g.phase === "move" ? movable(g, g.turn, g.dice) : [];
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const [spin, setSpin] = useState(false);
  const [face, setFace] = useState(0);
  const lastRolls = useRef(g.rolls);
  const lastMove = useRef(g.last?.n ?? 0);
  const lastTurn = useRef(g.turn);
  const wasOver = useRef(g.phase === "over");

  // dice animation + sounds when something new happens
  useEffect(() => {
    if (g.rolls !== lastRolls.current) {
      lastRolls.current = g.rolls;
      setSpin(true);
      sfx.roll();
      let k = 0;
      const t = setInterval(() => {
        setFace(1 + Math.floor(Math.random() * 6));
        if (++k > 6) {
          clearInterval(t);
          setSpin(false);
          setFace(g.dice);
        }
      }, 70);
      return () => clearInterval(t);
    }
    setFace(g.dice);
  }, [g.rolls, g.dice]);
  useEffect(() => {
    const l = g.last;
    if (l && l.n !== lastMove.current) {
      lastMove.current = l.n;
      if (l.from < 0) sfx.out();
      if (l.cap.length) setTimeout(sfx.cap, Math.max(1, l.to - Math.max(0, l.from)) * 120);
      if (l.to === HOME) setTimeout(sfx.home, (l.to - l.from) * 120);
    }
    if (g.turn !== lastTurn.current) {
      lastTurn.current = g.turn;
      if (myTurn) sfx.turn();
    }
    if (g.phase === "over" && !wasOver.current) {
      wasOver.current = true;
      setTimeout(sfx.win, 600);
    }
  }, [g, myTurn]);

  // only one token can move: move it for you
  useEffect(() => {
    if (opts.length !== 1) return;
    const t = setTimeout(() => s.pick(opts[0]), 650);
    return () => clearTimeout(t);
  }, [opts.join(","), g.rolls]); // eslint-disable-line react-hooks/exhaustive-deps

  // keys: space / enter = roll, 1-4 = move that token
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        s.roll();
      }
      const n = Number(e.key) - 1;
      if (n >= 0 && n < 4 && optsRef.current.includes(n)) s.pick(n);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [s]);

  // the board: drawn every frame, tokens glide square by square
  useEffect(() => {
    const cv = canvasRef.current!;
    const ctx = cv.getContext("2d")!;
    let raf = 0;
    let lastStep = 0;
    let S = 0;
    const fit = () => {
      const w = wrapRef.current!.clientWidth;
      const h = window.innerHeight - 120;
      const css = Math.max(260, Math.min(w, h, 760));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.style.width = cv.style.height = `${css}px`;
      cv.width = cv.height = Math.round(css * dpr);
      S = cv.width;
    };
    fit();
    window.addEventListener("resize", fit);
    const frame = (t: number) => {
      const g = gRef.current;
      // make sure every token has a shown position
      if (disp.current.length !== g.tokens.length || disp.current.some((a, s) => a.length !== g.tokens[s].length))
        disp.current = g.tokens.map((a, s) => a.map((p, k) => {
          const [y, x] = cellOf(s, p, k);
          return { x, y, p };
        }));
      // one square every 120 ms for tokens walking forward; tokens knocked out wait for the walker, then fly home
      if (t - lastStep > 120) {
        lastStep = t;
        let walking = false;
        g.tokens.forEach((a, s) =>
          a.forEach((p, k) => {
            const d = disp.current[s][k];
            if (p > d.p && p - d.p <= 6) {
              d.p = d.p < 0 ? 0 : d.p + 1;
              walking = true;
              sfx.step();
            }
          }),
        );
        if (!walking)
          g.tokens.forEach((a, s) =>
            a.forEach((p, k) => {
              const d = disp.current[s][k];
              if (p !== d.p) d.p = p;
            }),
          );
      }
      const c = S / 15;
      drawBoard(ctx, S, t, g.seats.map((x) => x.kind === "off"));
      // tokens sharing a square sit side by side
      const groups = new Map<string, [number, number][]>();
      g.tokens.forEach((a, s) =>
        a.forEach((_, k) => {
          const d = disp.current[s][k];
          const [ty, tx] = cellOf(s, d.p, k);
          if (g.seats[s].kind === "off") return;
          d.x += (tx - d.x) * 0.35;
          d.y += (ty - d.y) * 0.35;
          if (d.p >= 0) {
            const key = `${Math.round(tx * 2)},${Math.round(ty * 2)}`;
            groups.set(key, [...(groups.get(key) ?? []), [s, k]]);
          }
        }),
      );
      const offs = new Map<string, [number, number]>();
      groups.forEach((list) => {
        if (list.length < 2) return;
        list.forEach(([s, k], i) => {
          const a = (i / list.length) * Math.PI * 2;
          offs.set(`${s}-${k}`, [Math.cos(a) * 0.2, Math.sin(a) * 0.2]);
        });
      });
      const glowing = optsRef.current;
      const order: [number, number][] = [];
      g.tokens.forEach((a, s) => a.forEach((_, k) => order.push([s, k])));
      order.sort((A, B) => disp.current[A[0]][A[1]].y - disp.current[B[0]][B[1]].y);
      for (const [s, k] of order) {
        if (g.seats[s].kind === "off") continue; // nobody plays this colour
        const d = disp.current[s][k];
        const [ox, oy] = offs.get(`${s}-${k}`) ?? [0, 0];
        const many = (groups.get(`${Math.round(cellOf(s, d.p, k)[1] * 2)},${Math.round(cellOf(s, d.p, k)[0] * 2)}`)?.length ?? 1) > 1;
        const moving = Math.abs(d.x - cellOf(s, d.p, k)[1]) + Math.abs(d.y - cellOf(s, d.p, k)[0]) > 0.05;
        const glow = s === g.turn && glowing.includes(k);
        const r = c * (d.p >= HOME ? 0.24 : many ? 0.27 : 0.34);
        drawToken(ctx, (d.x + ox) * c, (d.y + oy) * c, r, s, t, glow, moving ? c * 0.18 : glow ? c * 0.06 * (1 + Math.sin(t / 150)) : 0);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
    };
  }, []);

  // tap a glowing token
  const onTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const opts = optsRef.current;
    if (!opts.length) {
      if (myTurn && g.phase === "roll") s.roll();
      return;
    }
    const cv = canvasRef.current!;
    const rect = cv.getBoundingClientRect();
    const gx = ((e.clientX - rect.left) / rect.width) * 15;
    const gy = ((e.clientY - rect.top) / rect.height) * 15;
    let best = -1;
    let bd = 1.1;
    for (const k of opts) {
      const d = disp.current[g.turn]?.[k];
      if (!d) continue;
      const dist = Math.hypot(d.x - gx, d.y - gy);
      if (dist < bd) {
        bd = dist;
        best = k;
      }
    }
    if (best >= 0) s.pick(best);
  };

  const turnSeat = g.seats[g.turn];
  const col = COLORS[g.turn];
  const left = view.turnEnds ? Math.max(0, Math.ceil((view.turnEnds - now) / 1000)) : 0;
  const status =
    g.phase === "over"
      ? g.note || "GAME OVER"
      : myTurn
        ? g.phase === "roll"
          ? s.mySeats().length > 1
            ? `${turnSeat.name} · ROLL`
            : "YOUR TURN · ROLL"
          : opts.length > 1
            ? "TAP A GLOWING BLOB"
            : "MOVING..."
        : `${turnSeat.kind === "cpu" ? "CPU" : turnSeat.name}'S TURN`;
  const mine = s.mySeats();

  return (
    <div className="pl-play">
      <div className="pl-boardwrap" ref={wrapRef}>
        <canvas ref={canvasRef} className="pl-board" onPointerDown={onTap} />
      </div>
      <div className="pl-panel pl-side">
        <div className="pl-status" style={{ color: col.main }}>
          {status}
        </div>
        {g.note && g.phase !== "over" && <div className="pl-note">{g.note}</div>}
        {g.phase !== "over" && (
          <div className="pl-dicerow">
            <Dice value={face} color={col.main} spinning={spin} active={myTurn && g.phase === "roll"} onClick={() => s.roll()} />
            {myTurn && g.phase === "roll" && <div className="pl-hint">TAP THE DICE<br />or SPACE</div>}
          </div>
        )}
        {left > 0 && g.phase !== "over" && turnSeat.kind === "human" && (
          <div className="pl-timer">
            <div style={{ width: `${(left / TURN_SECONDS) * 100}%`, background: left <= 8 ? "#ff4040" : col.main }} />
          </div>
        )}
        <div className="pl-players">
          {g.seats.map((seat, i) =>
            seat.kind === "off" ? null : (
              <div key={i} className={`pl-player ${i === g.turn && g.phase !== "over" ? "pl-player-on" : ""}`} style={{ borderColor: COLORS[i].main }}>
                <span className="pl-dot" style={{ background: COLORS[i].main }} />
                <span className="pl-seat-name">
                  {seat.kind === "cpu" ? (seat.left ? `${seat.name} (CPU)` : "CPU") : seat.name}
                  {mine.includes(i) && view.mode === "online" ? " (YOU)" : ""}
                </span>
                <span className="pl-homecount">
                  {g.tokens[i].filter((p) => p >= HOME).length}/{g.per} HOME
                </span>
              </div>
            ),
          )}
        </div>
        {g.phase === "over" && (
          <div className="pl-over">
            {g.places.map((p, i) => (
              <div key={p} style={{ color: COLORS[p].main }}>
                {i + 1}. {g.seats[p].kind === "cpu" ? "CPU" : g.seats[p].name}
              </div>
            ))}
            {view.isHost ? (
              <button className="pl-btn pl-big" onClick={() => s.backToLobby()}>
                ↻ PLAY AGAIN
              </button>
            ) : (
              <div className="pl-wait">WAITING FOR THE HOST...</div>
            )}
          </div>
        )}
        <button className="pl-btn pl-small" onClick={() => (g.phase === "over" || confirm("Leave this game?")) && onLeave()}>
          LEAVE
        </button>
      </div>
    </div>
  );
}

function Chat({ view, s, text, setText }: { view: View; s: LudoSession; text: string; setText: (t: string) => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    boxRef.current?.scrollTo({ top: 1e6 });
  }, [view.chat.length]);
  const lines = useMemo(() => view.chat.slice(-30), [view.chat]);
  return (
    <div className="pl-panel pl-chat">
      <div className="pl-chatlines" ref={boxRef}>
        {lines.length === 0 && <div className="pl-dim">say hi 👋</div>}
        {lines.map((l, i) => (
          <div key={i}>
            <b style={{ color: l.seat >= 0 ? COLORS[l.seat].main : "#ccc" }}>{l.name}:</b> {l.text}
          </div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          s.say(text);
          setText("");
        }}
      >
        <input className="pl-input" value={text} maxLength={80} onChange={(e) => setText(e.target.value)} placeholder="CHAT..." />
      </form>
    </div>
  );
}

const CSS = `
.pl { min-height: 100vh; background: radial-gradient(circle at 50% 0%, #3a1450, #120818 70%); color: #f6e6ff; padding: 12px; box-sizing: border-box; }
.pl * { box-sizing: border-box; }
.pl-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; max-width: 1180px; margin: 0 auto 12px; }
.pl-logo { margin: 0; font-size: clamp(18px, 4vw, 34px); color: #fff; text-shadow: 3px 3px 0 #a8148a, 6px 6px 0 #000; letter-spacing: 2px; }
.pl-logo span { color: ${PINK}; }
.pl-btn { font-family: inherit; background: #2a1638; color: #fff; border: 3px solid #fff; padding: 10px 14px; font-size: 12px; cursor: pointer; box-shadow: 4px 4px 0 #000; text-decoration: none; display: inline-flex; flex-direction: column; align-items: center; gap: 6px; }
.pl-btn:hover:not(:disabled) { transform: translate(-1px, -1px); box-shadow: 5px 5px 0 #000; }
.pl-btn:disabled { opacity: 0.45; cursor: default; }
.pl-btn small { font-size: 8px; opacity: 0.8; text-transform: uppercase; }
.pl-big { width: 100%; font-size: 15px; padding: 14px; background: ${PINK}; color: #120818; border-color: #fff; }
.pl-alt { background: #36c4ff; color: #0a1a26; }
.pl-small { font-size: 10px; padding: 8px 10px; }
.pl-tiny { font-size: 8px; padding: 6px 8px; box-shadow: 2px 2px 0 #000; border-width: 2px; }
.pl-picked { background: ${PINK}; color: #120818; }
.pl-panel { background: rgba(18, 8, 24, 0.92); border: 3px solid ${PINK}; box-shadow: 6px 6px 0 #000; padding: 16px; }
.pl-menu { max-width: 440px; margin: 20px auto; display: flex; flex-direction: column; gap: 12px; }
.pl-sub { margin: 0; font-size: 9px; line-height: 1.7; opacity: 0.85; text-align: center; text-transform: uppercase; }
.pl-label { font-size: 10px; color: #ffa6e6; }
.pl-input { font-family: inherit; font-size: 14px; padding: 10px; background: #0a0410; color: #fff; border: 3px solid #6a3c80; width: 100%; outline: none; }
.pl-input:focus { border-color: #fff; }
.pl-join { display: flex; gap: 8px; }
.pl-code { width: 110px; flex: 0 0 auto; text-align: center; letter-spacing: 4px; }
.pl-join .pl-btn { flex: 1; }
.pl-err { color: #ff6060; font-size: 11px; line-height: 1.5; text-align: center; }
.pl-dim { font-size: 9px; opacity: 0.6; }
.pl-rules { font-size: 9px; line-height: 1.8; }
.pl-rules summary { cursor: pointer; color: #ffa6e6; }
.pl-rules ul { padding-left: 16px; text-transform: uppercase; }
.pl-room { max-width: 1180px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; }
.pl-banner { background: #ff4040; color: #fff; padding: 10px; font-size: 11px; display: flex; justify-content: space-between; align-items: center; gap: 8px; border: 3px solid #fff; }
.pl-lobby { max-width: 560px; width: 100%; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
.pl-codebox { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.pl-bigcode { font-size: 46px; letter-spacing: 10px; color: #fff; text-shadow: 4px 4px 0 #a8148a; }
.pl-seats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.pl-seat, .pl-player { display: flex; align-items: center; gap: 8px; border: 3px solid; padding: 10px; font-size: 10px; flex-wrap: wrap; min-height: 54px; }
.pl-seat-off { border-style: dashed; opacity: 0.75; }
.pl-dot { width: 14px; height: 14px; border-radius: 50%; border: 2px solid #000; flex: 0 0 auto; }
.pl-seat-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pl-seat-col { font-size: 7px; opacity: 0.7; width: 100%; padding-left: 22px; margin-top: -4px; }
.pl-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.pl-wait { text-align: center; font-size: 11px; padding: 12px; animation: plBlink 1.2s steps(2) infinite; }
@keyframes plBlink { 50% { opacity: 0.4; } }
.pl-play { display: flex; gap: 14px; align-items: flex-start; justify-content: center; }
.pl-boardwrap { flex: 1 1 auto; max-width: 760px; display: flex; justify-content: center; }
.pl-board { display: block; border: 4px solid #fff; box-shadow: 0 0 0 4px ${PINK}, 10px 10px 0 #000; touch-action: manipulation; cursor: pointer; }
.pl-side { width: 300px; flex: 0 0 auto; display: flex; flex-direction: column; gap: 12px; }
.pl-status { font-size: 13px; line-height: 1.5; text-shadow: 2px 2px 0 #000; min-height: 40px; }
.pl-note { font-size: 9px; color: #fff; background: #3a1c4c; padding: 6px 8px; align-self: flex-start; }
.pl-dicerow { display: flex; align-items: center; gap: 14px; }
.pl-dice { width: 88px; height: 88px; background: #fff; border: 5px solid; border-radius: 14px; padding: 10px; cursor: pointer; box-shadow: 6px 6px 0 #000; font-family: inherit; }
.pl-dice-on { animation: plPulse 0.9s ease-in-out infinite; }
.pl-dice-spin { animation: plSpin 0.5s linear; }
@keyframes plPulse { 50% { transform: scale(1.07); } }
@keyframes plSpin { 0% { transform: rotate(0); } 100% { transform: rotate(360deg); } }
.pl-pips { width: 100%; height: 100%; display: grid; grid-template: repeat(3, 1fr) / repeat(3, 1fr); place-items: center; }
.pl-pips span { width: 13px; height: 13px; border-radius: 50%; }
.pl-q { grid-area: 2 / 2; color: #120818; font-size: 22px; }
.pl-hint { font-size: 8px; line-height: 1.8; opacity: 0.8; }
.pl-timer { height: 8px; background: #2a1638; border: 2px solid #000; }
.pl-timer div { height: 100%; transition: width 0.25s linear; }
.pl-players { display: flex; flex-direction: column; gap: 6px; }
.pl-player { min-height: 0; padding: 8px; opacity: 0.7; }
.pl-player-on { opacity: 1; background: rgba(255, 255, 255, 0.08); transform: translateX(4px); }
.pl-homecount { font-size: 8px; opacity: 0.8; }
.pl-over { display: flex; flex-direction: column; gap: 8px; font-size: 12px; text-shadow: 2px 2px 0 #000; }
.pl-chat { max-width: 1180px; width: 100%; display: flex; flex-direction: column; gap: 8px; padding: 10px; }
.pl-chatlines { max-height: 110px; overflow-y: auto; font-size: 9px; line-height: 1.8; word-break: break-word; }
.pl-chat .pl-input { font-size: 11px; padding: 8px; }
@media (max-width: 860px) {
  .pl-play { flex-direction: column; align-items: center; }
  .pl-side { width: 100%; max-width: 560px; }
  .pl-dice { width: 72px; height: 72px; }
  .pl-seats { grid-template-columns: 1fr; }
}
`;
