"use client";

// PINK LUDO: PINKMANE's take on the classic board game. 2-4 players: against the computer, friends on the same screen,
// or online with a 4-letter lobby code.
//
//   the rules + the board ............ game/ludo/rules.ts
//   lobbies, online, the computer .... game/ludo/online.ts
//   the lobby passes (site side) ..... app/api/ludo/token/route.ts
//
// The board is drawn on a canvas; everything you read and tap around it is normal page text.
//
// THE LOOK: the board sits in the middle, every player has a name plate with their own dice at their corner (yours is
// always bottom left: the board is turned so your colour is there), and behind it all is the site's own background with
// its 3 MODES (the same pictures and the same remembered choice as the home page). The bases are filled with moving
// pixel plasma in each player's colour.
//
// PINKMANE'S STAGE SHOW: when you make a lobby as PINKMANE, PINKMANE WORLD's show banner gets a JOIN PINK LUDO button,
// and the winner's song goes to your APPROVE card in the world (game/kart/toworld.ts carries it).

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { COLORS, HOME, SAFE, TRACK_CELLS, LANE_CELLS, BASE_CORNERS, STARTS, cellOf, movable, type Game } from "../../../game/ludo/rules";
import { EMOJIS, LudoSession, TURN_SECONDS, type View } from "../../../game/ludo/online";
import { setWorldWire, toWorld } from "../../../game/kart/toworld";
import { worldNet } from "../../../game/world/online";
import BackToWorld from "../../components/BackToWorld";
import ChiPlayground from "./ChiPlayground"; // the 💋 look's background: chihuahuas you can pet and throw treats to
import LiquidBackdrop, { BACKDROP_MODES, loadBackdropMode, saveBackdropMode } from "../../components/LiquidBackdrop";

const NAME_KEY = "pinkrun-name"; // the same name as on every other scoreboard
const SOUND_KEY = "pinkludo-sound";
const INK = "#120818";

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
  pop: () => beep(1200, 60, "triangle", 0.04, 500),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => setTimeout(() => beep(f, 160, "square", 0.045), i * 130)),
};

// ---------------------------------------------------------------- the moving pixel plasma in the bases
// One wavy pattern, worked out on a tiny 40 x 40 grid every frame and painted in each player's colour. Drawn big with
// hard pixels, so it looks like the rest of the site.
const PN = 40;
const hexRgb = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const PLASMA_COLS = COLORS.map((c) => [hexRgb(c.dark), hexRgb(c.main), hexRgb(c.light)]);
let plasma: { cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D; img: ImageData }[] | null = null;
function plasmaStep(t: number) {
  if (!plasma) {
    plasma = COLORS.map(() => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = PN;
      const ctx = cv.getContext("2d")!;
      return { cv, ctx, img: ctx.createImageData(PN, PN) };
    });
  }
  const s = t / 1000;
  for (let y = 0; y < PN; y++) {
    for (let x = 0; x < PN; x++) {
      const v = Math.sin(x * 0.23 + s * 1.1) + Math.sin(y * 0.19 - s * 1.4) + Math.sin((x + y) * 0.15 + s * 0.8) + Math.sin(Math.hypot(x - PN / 2, y - PN / 2) * 0.32 - s * 2.1);
      // bands: dark -> colour -> light -> colour -> dark ...
      const k = 0.5 + 0.5 * Math.sin(v * 1.7);
      const i = (y * PN + x) * 4;
      for (let c = 0; c < 4; c++) {
        const [d, m, l] = PLASMA_COLS[c];
        const a = k < 0.5 ? d : m;
        const b = k < 0.5 ? m : l;
        const f = k < 0.5 ? k * 2 : (k - 0.5) * 2;
        const px = plasma[c].img.data;
        px[i] = a[0] + (b[0] - a[0]) * f;
        px[i + 1] = a[1] + (b[1] - a[1]) * f;
        px[i + 2] = a[2] + (b[2] - a[2]) * f;
        px[i + 3] = 255;
      }
    }
  }
  for (const p of plasma) p.ctx.putImageData(p.img, 0, 0);
}

// ---------------------------------------------------------------- drawing the board
type Disp = { x: number; y: number; p: number }; // a token's shown position (grid units) and shown progress

// THE BOARD IS TURNED so your colour sits bottom left. q = how many quarter turns (clockwise).
// A point on the board (row y, column x, 0-15) -> where it is on the screen after q quarter turns.
function turned(y: number, x: number, q: number): [number, number] {
  for (let i = 0; i < q; i++) [y, x] = [x, 15 - y];
  return [y, x];
}

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, q: number) {
  // a 7-finger leaf, the safe square mark (it stays upright however the board is turned)
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((-q * Math.PI) / 2);
  ctx.translate(0, r * 0.15);
  ctx.fillStyle = color;
  const lens = [1, 0.8, 0.8, 0.5, 0.5, 0.25, 0.25];
  const angles = [0, -0.5, 0.5, -1.05, 1.05, -1.6, 1.6];
  angles.forEach((a, i) => {
    const len = r * lens[i];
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

function drawBoard(ctx: CanvasRenderingContext2D, S: number, t: number, empty: boolean[], q: number, turn: number) {
  const c = S / 15;
  plasmaStep(t);
  ctx.save();
  ctx.translate(S / 2, S / 2);
  ctx.rotate((q * Math.PI) / 2);
  ctx.translate(-S / 2, -S / 2);
  ctx.fillStyle = "#0c0512";
  ctx.fillRect(0, 0, S, S);
  ctx.imageSmoothingEnabled = false;
  // the four bases: plasma in the player's colour
  BASE_CORNERS.forEach(([r0, c0], s) => {
    const col = COLORS[s];
    ctx.drawImage(plasma![s].cv, c0 * c, r0 * c, 6 * c, 6 * c);
    if (empty[s]) {
      // nobody plays this colour
      ctx.fillStyle = "rgba(10, 4, 16, 0.72)";
      ctx.fillRect(c0 * c, r0 * c, 6 * c, 6 * c);
    }
    // the dark yard with 4 holes
    const m = c * 0.8;
    const on = s === turn && !empty[s];
    ctx.fillStyle = "rgba(20, 9, 28, 0.9)";
    ctx.beginPath();
    ctx.roundRect(c0 * c + m, r0 * c + m, 6 * c - 2 * m, 6 * c - 2 * m, c * 0.5);
    ctx.fill();
    ctx.strokeStyle = on ? "#fff" : col.light;
    ctx.lineWidth = Math.max(2, c * (on ? 0.14 + 0.05 * Math.sin(t / 160) : 0.08));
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
      ctx.lineWidth = Math.max(2, c * 0.08);
      ctx.strokeStyle = col.main;
      ctx.stroke();
    }
  });
  // the track: dark squares with a slow rainbow shimmer running round
  const cell = (r: number, cc: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(cc * c, r * c, c, c);
    ctx.strokeStyle = "#0a0410";
    ctx.lineWidth = Math.max(1, c * 0.06);
    ctx.strokeRect(cc * c + 0.5, r * c + 0.5, c - 1, c - 1);
  };
  TRACK_CELLS.forEach(([r, cc], i) => {
    const startOf = STARTS.indexOf(i);
    const wave = 0.5 + 0.5 * Math.sin(t / 500 - i * 0.48);
    cell(r, cc, startOf >= 0 ? COLORS[startOf].main : `hsl(${285 + 38 * Math.sin(i * 0.24 + t / 1700)}, ${42 + wave * 24}%, ${14 + wave * 10}%)`);
    if (SAFE.has(i)) leaf(ctx, (cc + 0.5) * c, (r + 0.5) * c, c * 0.36, startOf >= 0 ? "rgba(255,255,255,0.9)" : "#7be03c", q);
  });
  LANE_CELLS.forEach((lane, s) =>
    lane.forEach(([r, cc], i) => {
      cell(r, cc, COLORS[s].main);
      // a light running up the lane towards home
      const glow = Math.max(0, Math.sin(t / 260 - i * 0.9));
      ctx.fillStyle = `rgba(255,255,255,${glow * 0.28})`;
      ctx.fillRect(cc * c, r * c, c, c);
    }),
  );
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
    ctx.lineWidth = Math.max(1, c * 0.06);
    ctx.stroke();
  };
  tri(0, [[6 * c, 6 * c], [mid, mid], [6 * c, 9 * c]]);
  tri(1, [[6 * c, 6 * c], [9 * c, 6 * c], [mid, mid]]);
  tri(2, [[9 * c, 6 * c], [9 * c, 9 * c], [mid, mid]]);
  tri(3, [[6 * c, 9 * c], [mid, mid], [9 * c, 9 * c]]);
  // a spinning star and a pulsing core
  ctx.save();
  ctx.translate(mid, mid);
  ctx.rotate(t / 900);
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const rr = i % 2 ? c * 0.3 : c * (0.72 + 0.1 * Math.sin(t / 220));
    ctx.lineTo(Math.cos((i / 16) * Math.PI * 2) * rr, Math.sin((i / 16) * Math.PI * 2) * rr);
  }
  ctx.closePath();
  ctx.shadowColor = "#ff5fd2";
  ctx.shadowBlur = c * 0.7;
  ctx.fill();
  ctx.restore();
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
  ctx.restore();
}

// 💋 GLAM look (the 4th button): the pieces are cute little chihuahuas, with huge ears, big shiny eyes and a bow
let GLAM = false;
const GLAM_KEY = "pinkludo-glam";
function drawGlam(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, s: number, t: number) {
  const col = COLORS[s];
  const R = r * 1.15;
  const hy = y + R * 0.18; // the middle of the head
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const edge = Math.max(2.2, r * 0.26);
  // the huge ears (they wiggle a little)
  const wig = Math.sin(t / 300 + s) * 0.06;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(x + side * R * 0.66, hy - R * 0.18);
    ctx.rotate(side * (0.98 + wig));
    ctx.beginPath();
    ctx.moveTo(-R * 0.42, R * 0.1);
    ctx.quadraticCurveTo(-R * 0.62, -R * 0.7, 0, -R * 1.2);
    ctx.quadraticCurveTo(R * 0.62, -R * 0.7, R * 0.42, R * 0.1);
    ctx.closePath();
    ctx.lineWidth = edge;
    ctx.strokeStyle = col.dark;
    ctx.stroke();
    ctx.fillStyle = col.main;
    ctx.fill();
    ctx.beginPath(); // the pink inside
    ctx.moveTo(-R * 0.2, R * 0.02);
    ctx.quadraticCurveTo(-R * 0.34, -R * 0.52, 0, -R * 0.88);
    ctx.quadraticCurveTo(R * 0.34, -R * 0.52, R * 0.2, R * 0.02);
    ctx.closePath();
    ctx.fillStyle = "#ffc2dd";
    ctx.fill();
    ctx.restore();
  }
  // the round little head
  ctx.beginPath();
  ctx.ellipse(x, hy, R * 0.88, R * 0.78, 0, 0, Math.PI * 2);
  ctx.lineWidth = edge;
  ctx.strokeStyle = col.dark;
  ctx.stroke();
  ctx.fillStyle = col.main;
  ctx.fill();
  // the light muzzle and the stripe up the forehead
  ctx.fillStyle = col.light;
  ctx.beginPath();
  ctx.ellipse(x, hy + R * 0.38, R * 0.5, R * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, hy - R * 0.3, R * 0.12, R * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // big shiny eyes (they blink), with lashes
  const blink = (t + s * 700) % 3400 < 130;
  for (const side of [-1, 1]) {
    const ex = x + side * R * 0.42, ey = hy - R * 0.02, er = R * 0.25;
    ctx.strokeStyle = "#1a0a22";
    ctx.lineWidth = Math.max(1.2, r * 0.11);
    if (blink) {
      ctx.beginPath();
      ctx.moveTo(ex - er, ey);
      ctx.quadraticCurveTo(ex, ey + er * 0.6, ex + er, ey);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#1a0a22";
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(ex - er * 0.3, ey - er * 0.35, er * 0.38, 0, Math.PI * 2);
      ctx.arc(ex + er * 0.35, ey + er * 0.35, er * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath(); // lashes
      ctx.moveTo(ex + side * er * 0.75, ey - er * 0.7);
      ctx.lineTo(ex + side * er * 1.35, ey - er * 1.2);
      ctx.moveTo(ex + side * er * 1.0, ey - er * 0.25);
      ctx.lineTo(ex + side * er * 1.6, ey - er * 0.5);
      ctx.stroke();
    }
  }
  // the nose, the smile and a tiny tongue
  ctx.fillStyle = "#1a0a22";
  ctx.beginPath();
  ctx.ellipse(x, hy + R * 0.22, R * 0.17, R * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff5f9e";
  ctx.beginPath();
  ctx.ellipse(x, hy + R * 0.52, R * 0.09, R * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1a0a22";
  ctx.lineWidth = Math.max(1, r * 0.09);
  ctx.beginPath();
  ctx.moveTo(x - R * 0.2, hy + R * 0.4);
  ctx.quadraticCurveTo(x - R * 0.08, hy + R * 0.5, x, hy + R * 0.34);
  ctx.quadraticCurveTo(x + R * 0.08, hy + R * 0.5, x + R * 0.2, hy + R * 0.4);
  ctx.stroke();
  // rosy cheeks
  ctx.fillStyle = "rgba(255, 95, 158, 0.45)";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + side * R * 0.6, hy + R * 0.3, R * 0.14, R * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // a bow by one ear
  const bx = x, by = hy - R * 0.72, bw = R * 0.3;
  ctx.fillStyle = "#ff4fb8";
  ctx.strokeStyle = "#7a0f52";
  ctx.lineWidth = Math.max(1, r * 0.08);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + side * bw, by - bw * 0.6);
    ctx.lineTo(bx + side * bw, by + bw * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(bx, by, bw * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.stroke();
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
  if (GLAM) return drawGlam(ctx, x, y, r, s, t);
  // body: a little weed leaf with a face (7 pointed fingers fanning out of the bottom, the middle one the tallest)
  const bx = x, by = y + r * 0.62; // where the fingers meet
  const fingers: [number, number][] = [[-1.5, 0.78], [-0.98, 1.22], [-0.48, 1.55], [0, 1.82], [0.48, 1.55], [0.98, 1.22], [1.5, 0.78]];
  const leaf = () => {
    ctx.beginPath();
    for (const [ang, len] of fingers) {
      const L = len * r, w = L * 0.2, dx = Math.sin(ang), dy = -Math.cos(ang);
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + dx * L * 0.5 - dy * w, by + dy * L * 0.5 + dx * w, bx + dx * L, by + dy * L);
      ctx.quadraticCurveTo(bx + dx * L * 0.5 + dy * w, by + dy * L * 0.5 - dx * w, bx, by);
    }
  };
  // stem
  ctx.strokeStyle = col.dark;
  ctx.lineWidth = Math.max(2, r * 0.22);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx + r * 0.12, by + r * 0.42);
  ctx.stroke();
  leaf();
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(2.5, r * 0.3);
  ctx.strokeStyle = col.dark;
  ctx.stroke();
  ctx.fillStyle = col.main;
  ctx.fill();
  // the face sits on a round middle, with a little shine
  ctx.beginPath();
  ctx.arc(x, y + r * 0.05, r * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = col.main;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - r * 0.28, y - r * 0.3, r * 0.2, r * 0.12, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = col.light;
  ctx.fill();
  y += r * 0.1;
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
function Dice({ value, color, spinning, onClick, active, big }: { value: number; color: string; spinning: boolean; onClick: () => void; active: boolean; big: boolean }) {
  return (
    <button
      className={`pl-dice ${big ? "pl-dice-big" : ""} ${active ? "pl-dice-on" : ""} ${spinning ? "pl-dice-spin" : ""}`}
      style={{ borderColor: color, boxShadow: active ? `0 0 0 3px #fff, 0 0 22px ${color}, 4px 4px 0 #000` : undefined }}
      onClick={onClick}
      aria-label={value ? `Dice: ${value}` : "Roll the dice"}
    >
      <div className="pl-pips">{value ? PIPS[value].map(([r, c], i) => <span key={i} style={{ gridRow: r + 1, gridColumn: c + 1, background: color }} />) : <b className="pl-q">?</b>}</div>
    </button>
  );
}

// ================================================================ the page
export default function PinkLudo({ pixelFont, blockyFont }: { pixelFont: string; blockyFont?: string }) {
  const [screen, setScreen] = useState<"menu" | "room">("menu");
  const [name, setName] = useState("");
  const [owner, setOwner] = useState("");
  const [code, setCode] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [view, setView] = useState<View | null>(null);
  const [sound, setSound] = useState(true);
  const [chatText, setChatText] = useState("");
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(0);
  const [mode, setMode] = useState(0); // the background: MODE 1 / 2 / 3, the same as the home page
  const [fromWorld, setFromWorld] = useState(false); // came here from PINKMANE WORLD's JOIN button
  const sess = useRef<LudoSession | null>(null);
  const local = useRef(false);

  useEffect(() => {
    try {
      setName(localStorage.getItem(NAME_KEY) ?? "");
      setSound(localStorage.getItem(SOUND_KEY) !== "off");
      setMode(loadBackdropMode());
      const q = new URLSearchParams(location.search);
      local.current = q.has("local");
      const j = q.get("join");
      if (j) setCode(j.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4));
      if (localStorage.getItem("pw-kart-from") === "1") {
        setFromWorld(true);
        setLink(localStorage.getItem("pinkkart-link") ?? "");
        const n = localStorage.getItem("pinkkart-name");
        if (n) setName(n);
      }
    } catch {}
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => {
      clearInterval(t);
      sess.current?.close();
    };
  }, []);

  const isPinkmane = name.toUpperCase().replace(/[^A-Z]/g, "").includes("PINKMANE");

  const go = useCallback(
    async (m: "create" | "join" | "offline") => {
      setErr("");
      const n = name.trim();
      if (m !== "offline" && !n) return setErr("TYPE A NAME FIRST");
      if (m === "join" && code.length !== 4) return setErr("THE CODE IS 4 LETTERS");
      try {
        localStorage.setItem(NAME_KEY, n.toUpperCase());
      } catch {}
      setBusy(m);
      try {
        sess.current?.close();
        const s = await LudoSession.open({ mode: m, name: n || "YOU", code, owner: isPinkmane ? owner : undefined, local: local.current, link });
        sess.current = s;
        s.subscribe(setView);
        setScreen("room");
        if (m !== "offline") history.replaceState(null, "", `?join=${s.view.code}${local.current ? "&local" : ""}`);
      } catch (e) {
        setErr(e instanceof Error ? e.message : "SOMETHING WENT WRONG");
      } finally {
        setBusy("");
      }
    },
    [name, code, owner, isPinkmane, link],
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
  const pickMode = (i: number) => {
    setMode(i);
    saveBackdropMode(i);
    setGlam(false);
    try {
      localStorage.removeItem(GLAM_KEY);
    } catch {}
  };
  // 💋 GLAM: its own background AND its own pieces (only here in Pink Ludo; remembered on this device)
  const [glam, setGlamRaw] = useState(false);
  const setGlam = (on: boolean) => {
    GLAM = on;
    setGlamRaw(on);
  };
  useEffect(() => {
    try {
      if (localStorage.getItem(GLAM_KEY) === "1") setGlam(true);
    } catch {}
    return () => {
      GLAM = false;
    };
  }, []);
  const pickGlam = () => {
    setGlam(true);
    try {
      localStorage.setItem(GLAM_KEY, "1");
    } catch {}
  };

  // PINKMANE'S STAGE SHOW: a lobby you host as PINKMANE tells PINKMANE WORLD its code, so the show banner there gets a
  // JOIN PINK LUDO button (to a world tab in this browser, and over the internet as PINKMANE, like Pink Kart's stream lobby)
  const showCode = view && view.mode === "online" && view.isHost && isPinkmane ? view.code : "";
  useEffect(() => {
    if (!showCode) return;
    let bc: BroadcastChannel | null = null;
    let stop = false;
    const tell = () => toWorld({ kind: "ludo-lobby", code: showCode });
    try {
      bc = new BroadcastChannel("pinkmane-show");
      bc.onmessage = (e) => e.data?.kind === "ask" && tell();
    } catch {}
    tell();
    let room = "PUBLIC";
    try {
      room = localStorage.getItem("pw-show-room") || "PUBLIC";
    } catch {}
    worldNet(local.current)
      .connect({ name: "PINKMANE", room, owner: owner || undefined, sendOnly: true })
      .then((l) => {
        if (stop) return l.wire.close();
        setWorldWire(l.wire);
        tell();
      })
      .catch(() => {});
    const again = window.setInterval(tell, 10000);
    return () => {
      stop = true;
      clearInterval(again);
      bc?.close();
      toWorld({ kind: "ludo-lobby", code: "" });
      setWorldWire(null);
    };
  }, [showCode]); // eslint-disable-line react-hooks/exhaustive-deps

  const backToWorld = () => {
    try {
      localStorage.setItem("pw-spawn", "stage");
      localStorage.removeItem("pw-kart-from");
    } catch {}
    sess.current?.close();
    window.location.href = "/games/pink-world";
  };

  const M = glam ? { label: "GLAM", src: "", accent: "#ff4fb8", light: "#ffd6f1", rgb: "255, 79, 184" } : BACKDROP_MODES[mode];
  const inGame = screen === "room" && !!view?.game && view.phase === "game";
  return (
    <main className="pl" style={{ fontFamily: pixelFont, "--acc": M.accent, "--acc-rgb": M.rgb, "--acc-light": M.light } as React.CSSProperties}>
      <LiquidBackdrop mode={mode} />
      {glam && <div className="pl-glam" aria-hidden="true" />}
      {glam && <ChiPlayground font={blockyFont || pixelFont} />}
      <div className="pl-crt" aria-hidden="true" />
      <BackToWorld font={pixelFont} />
      <div className="pl-top">
        {screen === "room" ? (
          <button className="pl-btn pl-small" onClick={() => (!inGame || view?.game?.phase === "over" || confirm("Leave this game?")) && leave()}>
            ← LEAVE
          </button>
        ) : (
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
        )}
        <h1 className="pl-logo">
          PINK <span>LUDO</span>
        </h1>
        <div className="pl-topright">
          {BACKDROP_MODES.map((m, i) => (
            <button key={i} className={`pl-btn pl-mode ${mode === i && !glam ? "pl-mode-on" : ""}`} style={{ borderColor: m.accent }} onClick={() => pickMode(i)} aria-pressed={mode === i && !glam} aria-label={m.label} title={m.label}>
              {i + 1}
            </button>
          ))}
          <button className={`pl-btn pl-mode ${glam ? "pl-mode-on" : ""}`} style={{ borderColor: "#ff4fb8" }} onClick={pickGlam} aria-pressed={glam} aria-label="Glam look" title="GLAM">
            💋
          </button>
          <button className="pl-btn pl-mode" onClick={toggleSound} aria-label={sound ? "Sound on" : "Sound off"}>
            {sound ? "♪" : "×"}
          </button>
        </div>
      </div>

      {screen === "menu" && (
        <div className="pl-panel pl-menu">
          <p className="pl-sub">roll · race your 4 leaves home · knock the others back to base</p>
          <label className="pl-label">YOUR NAME</label>
          <input className="pl-input" value={name} maxLength={12} onChange={(e) => setName(e.target.value.toUpperCase())} placeholder="NAME" autoComplete="off" />
          {isPinkmane && <input className="pl-input" type="password" autoComplete="new-password" data-lpignore="true" data-1p-ignore="true" value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="OWNER CODE (NOT NEEDED IF YOU'RE LOGGED IN)" />}
          {fromWorld && (
            <>
              <label className="pl-label">YOUR SONG · THE WINNER GETS PLAYED ON STAGE</label>
              <input className="pl-input pl-link" value={link} maxLength={300} onChange={(e) => setLink(e.target.value)} placeholder="SOUNDCLOUD / YOUTUBE / SPOTIFY LINK" autoComplete="off" />
            </>
          )}
          {code.length === 4 && (
            <button className="pl-btn pl-big" onClick={() => go("join")} disabled={!!busy}>
              {busy === "join" ? "JOINING..." : `▶ JOIN LOBBY ${code}`}
              <small>you were invited to this game</small>
            </button>
          )}
          <button className={`pl-btn pl-big ${code.length === 4 ? "pl-dimbtn" : ""}`} onClick={() => go("offline")} disabled={!!busy}>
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
              <li>roll a 6 to bring a leaf out of your base</li>
              <li>a 6 = roll again (three 6s in a row and your turn is over)</li>
              <li>land on someone and they go back to their base, and you roll again</li>
              <li>leaf squares and start squares are safe: nobody can knock you out there</li>
              <li>you need the exact number to get home. first with every leaf home wins</li>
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
          fromWorld={fromWorld}
          backToWorld={backToWorld}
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
type RoomProps = { view: View; s: LudoSession; now: number; onLeave: () => void; chatText: string; setChatText: (t: string) => void; copied: boolean; onCopy: () => void; fromWorld: boolean; backToWorld: () => void };
function Room({ view, s, now, onLeave, chatText, setChatText, copied, onCopy, fromWorld, backToWorld }: RoomProps) {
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
  const playing = view.phase === "game" && !!view.game;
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
      {playing ? <Play view={view} s={s} now={now} onLeave={onLeave} fromWorld={fromWorld} backToWorld={backToWorld} /> : <Lobby view={view} s={s} onLeave={onLeave} copied={copied} onCopy={onCopy} />}
      {online && <Chat view={view} s={s} text={chatText} setText={setChatText} side={playing} />}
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
        <span className="pl-label">LEAVES EACH</span>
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

const CORNERS = ["tl", "tr", "br", "bl"]; // where each plate sits round the board, clockwise from the top left

function Play({ view, s, now, onLeave, fromWorld, backToWorld }: { view: View; s: LudoSession; now: number; onLeave: () => void; fromWorld: boolean; backToWorld: () => void }) {
  const g = view.game as Game;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gRef = useRef(g);
  gRef.current = g;
  const disp = useRef<Disp[][]>([]);
  const myTurn = s.myTurn();
  const opts = myTurn && g.phase === "move" ? movable(g, g.turn, g.dice) : [];
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const mine = s.mySeats();
  // the board is turned so YOUR colour is bottom left (watching, or nobody yours: pink is top left as usual)
  const q = mine.length ? (3 - mine[0] + 4) % 4 : 0;
  const qRef = useRef(q);
  qRef.current = q;
  const [faces, setFaces] = useState<number[]>([0, 0, 0, 0]); // the number showing on each player's dice
  const [spin, setSpin] = useState(-1); // whose dice is spinning
  const lastRolls = useRef(g.rolls);
  const lastMove = useRef(g.last?.n ?? 0);
  const lastTurn = useRef(g.turn);
  const wasOver = useRef(g.phase === "over");
  const seenReact = useRef(0);

  // dice animation + sounds when something new happens
  useEffect(() => {
    if (g.rolls === lastRolls.current) return;
    lastRolls.current = g.rolls;
    const who = g.roller;
    const final = g.dice;
    setSpin(who);
    sfx.roll();
    let k = 0;
    const t = setInterval(() => {
      const f = ++k > 6 ? final : 1 + Math.floor(Math.random() * 6);
      setFaces((a) => a.map((v, i) => (i === who ? f : v)));
      if (k > 6) {
        clearInterval(t);
        setSpin(-1);
      }
    }, 70);
    return () => {
      clearInterval(t);
      setFaces((a) => a.map((v, i) => (i === who ? final : v)));
      setSpin(-1);
    };
  }, [g.rolls]); // eslint-disable-line react-hooks/exhaustive-deps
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
  useEffect(() => {
    const last = view.reactions[view.reactions.length - 1];
    if (last && last.id !== seenReact.current) {
      seenReact.current = last.id;
      sfx.pop();
    }
  }, [view.reactions]);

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
      const css = cv.clientWidth || 300;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const px = Math.round(css * dpr);
      if (cv.width !== px) cv.width = cv.height = px;
      S = cv.width;
    };
    fit();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null;
    ro?.observe(cv);
    window.addEventListener("resize", fit);
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;
      const g = gRef.current;
      const q = qRef.current;
      // make sure every token has a shown position
      if (disp.current.length !== g.tokens.length || disp.current.some((a, s) => a.length !== g.tokens[s].length))
        disp.current = g.tokens.map((a, s) =>
          a.map((p, k) => {
            const [y, x] = cellOf(s, p, k);
            return { x, y, p };
          }),
        );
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
      drawBoard(ctx, S, t, g.seats.map((x) => x.kind === "off"), q, g.phase === "over" ? -1 : g.turn);
      // tokens sharing a square sit side by side
      const groups = new Map<string, [number, number][]>();
      g.tokens.forEach((a, s) =>
        a.forEach((_, k) => {
          if (g.seats[s].kind === "off") return;
          const d = disp.current[s][k];
          const [ty, tx] = cellOf(s, d.p, k);
          d.x += (tx - d.x) * 0.35;
          d.y += (ty - d.y) * 0.35;
          if (d.p >= 0) {
            const key = `${Math.round(tx * 2)},${Math.round(ty * 2)}`;
            groups.set(key, [...(groups.get(key) ?? []), [s, k]]);
          }
        }),
      );
      const offs = new Map<string, [number, number]>();
      const crowded = new Set<string>();
      groups.forEach((list) => {
        if (list.length < 2) return;
        list.forEach(([s, k], i) => {
          const a = (i / list.length) * Math.PI * 2;
          offs.set(`${s}-${k}`, [Math.cos(a) * 0.2, Math.sin(a) * 0.2]);
          crowded.add(`${s}-${k}`);
        });
      });
      const glowing = optsRef.current;
      const order: { s: number; k: number; x: number; y: number }[] = [];
      g.tokens.forEach((a, s) =>
        a.forEach((_, k) => {
          if (g.seats[s].kind === "off") return;
          const d = disp.current[s][k];
          const [y, x] = turned(d.y, d.x, q);
          order.push({ s, k, x, y });
        }),
      );
      order.sort((A, B) => A.y - B.y);
      for (const { s, k, x, y } of order) {
        const d = disp.current[s][k];
        const [ox, oy] = offs.get(`${s}-${k}`) ?? [0, 0];
        const [ty, tx] = cellOf(s, d.p, k);
        const moving = Math.abs(d.x - tx) + Math.abs(d.y - ty) > 0.05;
        const glow = s === g.turn && glowing.includes(k);
        const r = c * (d.p >= HOME ? 0.24 : crowded.has(`${s}-${k}`) ? 0.27 : 0.34);
        drawToken(ctx, (x + ox) * c, (y + oy) * c, r, s, t, glow, moving ? c * 0.18 : glow ? c * 0.06 * (1 + Math.sin(t / 150)) : 0);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  // tap a glowing token (or anywhere on the board to roll)
  const onTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const opts = optsRef.current;
    if (!opts.length) {
      if (myTurn && g.phase === "roll") s.roll();
      return;
    }
    const rect = canvasRef.current!.getBoundingClientRect();
    const gx = ((e.clientX - rect.left) / rect.width) * 15;
    const gy = ((e.clientY - rect.top) / rect.height) * 15;
    let best = -1;
    let bd = 1.1;
    for (const k of opts) {
      const d = disp.current[g.turn]?.[k];
      if (!d) continue;
      const [y, x] = turned(d.y, d.x, q);
      const dist = Math.hypot(x - gx, y - gy);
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
  const nameOf = (i: number) => (g.seats[i].kind === "cpu" ? (g.seats[i].left ? `${g.seats[i].name} (CPU)` : "CPU") : g.seats[i].name);
  const status =
    g.phase === "over"
      ? g.note || "GAME OVER"
      : myTurn
        ? g.phase === "roll"
          ? mine.length > 1
            ? `${turnSeat.name} · ROLL`
            : "YOUR TURN · ROLL"
          : opts.length > 1
            ? GLAM ? "TAP A GLOWING PUP" : "TAP A GLOWING LEAF"
            : "MOVING..."
        : `${nameOf(g.turn)}'S TURN`;

  // one player's plate: who they are, how many blobs are home, and THEIR dice (yours is the big one, bottom left)
  const plate = (corner: number) => {
    const i = (corner - q + 4) % 4;
    const seat = g.seats[i];
    const side = corner === 0 || corner === 3 ? "l" : "r";
    if (seat.kind === "off") return <div className={`pl-plate pl-plate-${side} pl-plate-off`} />;
    const c = COLORS[i];
    const on = i === g.turn && g.phase !== "over";
    const me = mine.includes(i);
    const canRoll = on && me && g.phase === "roll";
    return (
      <div className={`pl-plate pl-plate-${side} ${on ? "pl-plate-on" : ""}`} style={{ borderColor: c.main, "--pc": c.main } as React.CSSProperties}>
        <Dice value={faces[i]} color={c.main} spinning={spin === i} active={canRoll} big={me} onClick={() => me && s.roll()} />
        <div className="pl-plate-info">
          <div className="pl-plate-name">
            {nameOf(i)}
            {me && view.mode === "online" ? " (YOU)" : ""}
          </div>
          <div className="pl-plate-home">
            {g.tokens[i].map((p, k) => (
              <span key={k} className="pl-pip" style={{ background: p >= HOME ? c.main : "transparent", borderColor: c.main }} />
            ))}
          </div>
          {on && left > 0 && seat.kind === "human" && (
            <div className="pl-timer">
              <div style={{ width: `${(left / TURN_SECONDS) * 100}%`, background: left <= 8 ? "#ff4040" : c.main }} />
            </div>
          )}
        </div>
      </div>
    );
  };

  // came from PINKMANE WORLD's show: back to the stage by yourself a few seconds after the game ends
  const [backIn, setBackIn] = useState(-1); // seconds left (-1 = not counting, -2 = you chose to stay)
  const overForGuest = g.phase === "over" && !view.isHost && fromWorld;
  useEffect(() => {
    if (!overForGuest) return setBackIn(-1);
    setBackIn(9);
    const t = window.setInterval(() => setBackIn((n) => (n > 0 ? n - 1 : n)), 1000);
    return () => clearInterval(t);
  }, [overForGuest]);
  useEffect(() => {
    if (backIn === 0) backToWorld();
  }, [backIn]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="pl-stage">
      <div className="pl-rowp">
        {plate(0)}
        <div className="pl-status" style={{ color: g.phase === "over" ? "#fff" : col.light }}>
          {status}
        </div>
        {plate(1)}
      </div>
      <div className="pl-boardbox">
        <canvas ref={canvasRef} className="pl-board" onPointerDown={onTap} />
        {/* the emoji reactions: they float up from that player's corner */}
        {view.reactions.map((r) => {
          const corner = r.seat >= 0 ? CORNERS[(r.seat + q) % 4] : "mid";
          return (
            <span key={r.id} className={`pl-react pl-react-${corner}`}>
              {r.emoji}
            </span>
          );
        })}
        {g.phase === "over" && (
          <div className="pl-over">
            <div className="pl-over-title">{g.places.length ? `${nameOf(g.places[0])} WINS` : "GAME OVER"}</div>
            {g.places.map((p, i) => (
              <div key={p} style={{ color: COLORS[p].main }}>
                {i + 1}. {nameOf(p)}
              </div>
            ))}
            {view.isHost ? (
              <button className="pl-btn pl-big" onClick={() => s.backToLobby()}>
                ↻ PLAY AGAIN
              </button>
            ) : (
              <div className="pl-wait">WAITING FOR THE HOST...</div>
            )}
            {fromWorld && (
              <button className="pl-btn pl-big pl-alt" onClick={backToWorld}>
                {backIn > 0 ? `◀ BACK TO THE STAGE IN ${backIn}` : "◀ BACK TO PINKMANE WORLD"}
              </button>
            )}
            {backIn > 0 && (
              <button className="pl-btn pl-small" onClick={() => setBackIn(-2)}>
                STAY HERE
              </button>
            )}
            <button className="pl-btn pl-small" onClick={onLeave}>
              LEAVE
            </button>
          </div>
        )}
      </div>
      <div className="pl-rowp">
        {plate(3)}
        <div className="pl-note">{g.phase !== "over" ? g.note : ""}</div>
        {plate(2)}
      </div>
      <div className="pl-emojis" aria-label="React with an emoji">
        {EMOJIS.map((e, i) => (
          <button key={i} className="pl-emoji" onClick={() => s.react(i)} aria-label={`React ${e}`}>
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}

function Chat({ view, s, text, setText, side }: { view: View; s: LudoSession; text: string; setText: (t: string) => void; side: boolean }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(true);
  const [seen, setSeen] = useState(0);
  useEffect(() => {
    boxRef.current?.scrollTo({ top: 1e6 });
    if (open) setSeen(view.chat.length);
  }, [view.chat.length, open]);
  const lines = useMemo(() => view.chat.slice(-30), [view.chat]);
  const unread = view.chat.length - seen;
  return (
    <div className={`pl-panel pl-chat ${side ? "pl-chat-side" : ""} ${open ? "" : "pl-chat-shut"}`}>
      <button className="pl-chat-head" onClick={() => setOpen(!open)}>
        💬 CHAT {unread > 0 && !open ? <b>{unread} NEW</b> : null}
        <span>{open ? "–" : "+"}</span>
      </button>
      {open && (
        <>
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
              (document.activeElement as HTMLElement | null)?.blur(); // so SPACE rolls the dice again
            }}
          >
            <input className="pl-input" value={text} maxLength={80} onChange={(e) => setText(e.target.value)} placeholder="TYPE + ENTER" />
          </form>
        </>
      )}
    </div>
  );
}

const CSS = `
.pl { position: relative; min-height: 100vh; min-height: 100dvh; background: #0a0410; color: #f6e6ff; padding: 10px; padding: calc(10px + env(safe-area-inset-top)) calc(10px + env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left)); box-sizing: border-box; overflow-x: hidden; }
.pl * { box-sizing: border-box; }
.pl > *:not(style) { position: relative; z-index: 2; }
.pl-crt { position: fixed !important; inset: 0; z-index: 1 !important; pointer-events: none; background-image: repeating-linear-gradient(to bottom, rgba(0,0,0,0.12) 0px, rgba(0,0,0,0.12) 1px, transparent 1px, transparent 3px); box-shadow: inset 0 0 120px rgba(0,0,0,0.6); }
.pl-glam { position: fixed !important; inset: 0; z-index: 0 !important; pointer-events: none; background: radial-gradient(circle at 18% 22%, #ffb3ec 0, transparent 38%), radial-gradient(circle at 82% 30%, #c08bff 0, transparent 42%), radial-gradient(circle at 50% 88%, #ff7ad1 0, transparent 46%), linear-gradient(160deg, #ff5fc4, #a03be0 55%, #3a0f66); }
.pl-glam::before, .pl-glam::after { content: ""; position: absolute; inset: 0; background-image: radial-gradient(circle, #fff 0 1.6px, transparent 2.4px), radial-gradient(circle, #ffe9a8 0 1.2px, transparent 2px); background-size: 97px 113px, 61px 71px; background-position: 13px 29px, 40px 8px; animation: plTwinkle 2.6s ease-in-out infinite; }
.pl-glam::after { background-size: 131px 89px, 83px 127px; background-position: 60px 50px, 5px 70px; animation-delay: -1.3s; }
@keyframes plTwinkle { 0%, 100% { opacity: 0.15; } 50% { opacity: 0.9; } }
.pl-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; max-width: 760px; margin: 0 auto 10px; }
.pl-logo { margin: 0; font-size: clamp(15px, 4.2vw, 30px); color: #fff; text-shadow: 3px 3px 0 var(--acc), 5px 5px 0 #000; letter-spacing: 2px; white-space: nowrap; animation: plHue 9s linear infinite; }
.pl-logo span { color: var(--acc-light); }
@keyframes plHue { 50% { filter: hue-rotate(40deg) brightness(1.15); } }
.pl-topright { display: flex; gap: 5px; }
.pl-btn { font-family: inherit; background: rgba(20, 8, 28, 0.9); color: #fff; border: 3px solid #fff; padding: 10px 14px; font-size: 12px; cursor: pointer; box-shadow: 4px 4px 0 #000; text-decoration: none; display: inline-flex; flex-direction: column; align-items: center; gap: 6px; }
.pl-btn:hover:not(:disabled) { transform: translate(-1px, -1px); box-shadow: 5px 5px 0 #000; }
.pl-btn:disabled { opacity: 0.45; cursor: default; }
.pl-btn small { font-size: 8px; opacity: 0.8; text-transform: uppercase; }
.pl-big { width: 100%; font-size: 15px; padding: 14px; background: var(--acc); color: #fff; text-shadow: 2px 2px 0 #000; border-color: #fff; }
.pl-alt { background: #36c4ff; color: #0a1a26; text-shadow: none; }
.pl-dimbtn { background: rgba(20, 8, 28, 0.9); }
.pl-small { font-size: 10px; padding: 8px 10px; }
.pl-tiny { font-size: 8px; padding: 6px 8px; box-shadow: 2px 2px 0 #000; border-width: 2px; }
.pl-mode { width: 32px; height: 32px; padding: 0; font-size: 11px; justify-content: center; box-shadow: 3px 3px 0 #000; border-width: 2px; }
.pl-mode-on { background: var(--acc); }
.pl-picked { background: var(--acc); }
.pl-panel { background: rgba(14, 6, 20, 0.88); border: 3px solid var(--acc); box-shadow: 0 0 26px rgba(var(--acc-rgb), 0.45), 6px 6px 0 #000; padding: 16px; backdrop-filter: blur(3px); }
.pl-menu { max-width: 440px; margin: 16px auto; display: flex; flex-direction: column; gap: 12px; }
.pl-sub { margin: 0; font-size: 9px; line-height: 1.7; opacity: 0.85; text-align: center; text-transform: uppercase; }
.pl-label { font-size: 10px; color: var(--acc-light); }
.pl-input { font-family: inherit; font-size: 14px; padding: 10px; background: #0a0410; color: #fff; border: 3px solid rgba(var(--acc-rgb), 0.55); width: 100%; outline: none; }
.pl-input:focus { border-color: #fff; }
.pl-link { font-size: 9px; }
.pl-join { display: flex; gap: 8px; }
.pl-code { width: 110px; flex: 0 0 auto; text-align: center; letter-spacing: 4px; }
.pl-join .pl-btn { flex: 1; }
.pl-err { color: #ff6060; font-size: 11px; line-height: 1.5; text-align: center; }
.pl-dim { font-size: 9px; opacity: 0.6; }
.pl-rules { font-size: 9px; line-height: 1.8; }
.pl-rules summary { cursor: pointer; color: var(--acc-light); }
.pl-rules ul { padding-left: 16px; text-transform: uppercase; }
.pl-room { display: flex; flex-direction: column; align-items: center; gap: 12px; }
.pl-banner { background: #ff4040; color: #fff; padding: 10px; font-size: 11px; display: flex; justify-content: space-between; align-items: center; gap: 8px; border: 3px solid #fff; width: 100%; max-width: 680px; }
.pl-lobby { max-width: 560px; width: 100%; display: flex; flex-direction: column; gap: 14px; }
.pl-codebox { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.pl-bigcode { font-size: 46px; letter-spacing: 10px; color: #fff; text-shadow: 4px 4px 0 var(--acc); }
.pl-seats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.pl-seat { display: flex; align-items: center; gap: 8px; border: 3px solid; padding: 10px; font-size: 10px; flex-wrap: wrap; min-height: 54px; }
.pl-seat-off { border-style: dashed; opacity: 0.75; }
.pl-dot { width: 14px; height: 14px; border-radius: 50%; border: 2px solid #000; flex: 0 0 auto; }
.pl-seat-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pl-seat-col { font-size: 7px; opacity: 0.7; width: 100%; padding-left: 22px; margin-top: -4px; }
.pl-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.pl-wait { text-align: center; font-size: 11px; padding: 12px; animation: plBlink 1.2s steps(2) infinite; }
@keyframes plBlink { 50% { opacity: 0.4; } }

/* THE GAME: one column in the middle of the page, as wide as the board */
.pl-stage { width: min(calc(100vw - 20px), calc(100vh - 290px), 680px); width: min(calc(100vw - 20px), calc(100dvh - 290px), 680px); min-width: 260px; display: flex; flex-direction: column; gap: 8px; }
.pl-rowp { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-height: 62px; }
.pl-status, .pl-note { flex: 1; min-width: 0; text-align: center; font-size: clamp(8px, 2.2vw, 12px); line-height: 1.5; text-shadow: 2px 2px 0 #000, 0 0 10px #000; }
.pl-note { color: #fff; }
.pl-plate { display: flex; align-items: center; gap: 8px; flex: 0 1 auto; min-width: 0; max-width: 42%; background: rgba(14, 6, 20, 0.88); border: 3px solid; padding: 5px 8px; box-shadow: 4px 4px 0 #000; opacity: 0.78; transition: transform 0.15s, opacity 0.15s; }
.pl-plate-r { flex-direction: row-reverse; text-align: right; }
.pl-plate-off { visibility: hidden; width: 80px; }
.pl-plate-on { opacity: 1; transform: scale(1.05); box-shadow: 0 0 18px var(--pc), 4px 4px 0 #000; }
.pl-plate-info { min-width: 0; display: flex; flex-direction: column; gap: 5px; }
.pl-plate-name { font-size: clamp(7px, 1.9vw, 10px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 150px; }
.pl-plate-home { display: flex; gap: 4px; }
.pl-plate-r .pl-plate-home { justify-content: flex-end; }
.pl-pip { width: 9px; height: 9px; border-radius: 50%; border: 2px solid; }
.pl-timer { height: 6px; background: #2a1638; border: 1px solid #000; }
.pl-timer div { height: 100%; transition: width 0.25s linear; }
.pl-dice { flex: 0 0 auto; width: 44px; height: 44px; background: #fff; border: 4px solid; border-radius: 9px; padding: 5px; cursor: pointer; box-shadow: 3px 3px 0 #000; font-family: inherit; }
.pl-dice-big { width: 64px; height: 64px; border-width: 5px; border-radius: 12px; padding: 7px; }
.pl-dice-on { animation: plPulse 0.9s ease-in-out infinite; }
.pl-dice-spin { animation: plSpin 0.5s linear; }
@keyframes plPulse { 50% { transform: scale(1.1); } }
@keyframes plSpin { 0% { transform: rotate(0); } 100% { transform: rotate(360deg); } }
.pl-pips { width: 100%; height: 100%; display: grid; grid-template: repeat(3, 1fr) / repeat(3, 1fr); place-items: center; }
.pl-pips span { width: 70%; height: 70%; border-radius: 50%; }
.pl-q { grid-area: 2 / 2; color: #120818; font-size: 14px; }
.pl-boardbox { position: relative; width: 100%; aspect-ratio: 1; }
.pl-board { display: block; width: 100%; height: 100%; border: 4px solid #fff; box-shadow: 0 0 0 4px var(--acc), 0 0 46px rgba(var(--acc-rgb), 0.75), 10px 10px 0 #000; touch-action: manipulation; cursor: pointer; animation: plGlow 3s ease-in-out infinite; }
@keyframes plGlow { 50% { box-shadow: 0 0 0 4px var(--acc-light), 0 0 70px rgba(var(--acc-rgb), 0.95), 10px 10px 0 #000; } }
.pl-over { position: absolute; inset: 8%; z-index: 3; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 14px; font-size: 12px; text-shadow: 2px 2px 0 #000; background: rgba(12, 4, 18, 0.93); border: 4px solid #fff; box-shadow: 0 0 40px rgba(var(--acc-rgb), 0.9); overflow-y: auto; }
.pl-over-title { font-size: clamp(13px, 3.4vw, 20px); color: #fff; text-align: center; animation: plHue 2s linear infinite; }
.pl-over .pl-big { font-size: 12px; padding: 10px; max-width: 320px; }
.pl-react { position: absolute; z-index: 4; font-size: clamp(30px, 9vw, 54px); pointer-events: none; animation: plFloat 1.9s ease-out forwards; filter: drop-shadow(3px 3px 0 #000); }
.pl-react-tl { left: 6%; top: 4%; } .pl-react-tr { right: 6%; top: 4%; } .pl-react-br { right: 6%; bottom: 6%; } .pl-react-bl { left: 6%; bottom: 6%; } .pl-react-mid { left: 46%; bottom: 6%; }
@keyframes plFloat { 0% { transform: translateY(20px) scale(0.3); opacity: 0; } 15% { transform: translateY(0) scale(1.25); opacity: 1; } 30% { transform: translateY(-6px) scale(1) rotate(-8deg); } 60% { transform: translateY(-26px) rotate(8deg); opacity: 1; } 100% { transform: translateY(-70px) rotate(-6deg); opacity: 0; } }
.pl-emojis { display: flex; justify-content: center; gap: 6px; flex-wrap: wrap; }
.pl-emoji { width: 40px; height: 40px; font-size: 20px; line-height: 1; padding: 0; cursor: pointer; background: rgba(14, 6, 20, 0.88); border: 2px solid rgba(var(--acc-rgb), 0.8); box-shadow: 3px 3px 0 #000; }
.pl-emoji:hover { transform: translateY(-3px) scale(1.12); border-color: #fff; }
.pl-emoji:active { transform: scale(0.9); }
.pl-chat { width: 100%; max-width: 560px; display: flex; flex-direction: column; gap: 8px; padding: 10px; }
.pl-chat-head { font-family: inherit; font-size: 10px; color: var(--acc-light); background: none; border: 0; padding: 0; cursor: pointer; display: flex; gap: 8px; align-items: center; text-align: left; }
.pl-chat-head span { margin-left: auto; color: #fff; font-size: 14px; }
.pl-chat-head b { color: #120818; background: #ffd84a; padding: 2px 5px; font-size: 8px; }
.pl-chatlines { max-height: 120px; overflow-y: auto; font-size: 9px; line-height: 1.8; word-break: break-word; }
.pl-chat .pl-input { font-size: 11px; padding: 8px; }
/* on a wide screen the chat sits beside the board (bottom left), so the board stays in the middle */
@media (min-width: 1180px) {
  .pl-chat-side { position: fixed !important; left: 14px; bottom: 14px; width: 290px; z-index: 6 !important; }
  .pl-chat-side .pl-chatlines { max-height: 260px; }
}
@media (max-width: 520px) {
  .pl-dice { width: 38px; height: 38px; border-width: 3px; padding: 4px; }
  .pl-dice-big { width: 56px; height: 56px; padding: 6px; }
  .pl-plate { padding: 4px 5px; gap: 5px; border-width: 2px; }
  .pl-emoji { width: 36px; height: 36px; font-size: 18px; }
  .pl-seats { grid-template-columns: 1fr; }
  .pl-btn.pl-small { padding: 7px 7px; font-size: 9px; }
  .pl-mode { width: 28px; height: 28px; }
}
/* A PHONE HELD SIDEWAYS (a wide, low screen): everything is smaller so the menu fits without scrolling, and in the game
   the board sits in the middle as tall as the screen, with the players' plates, the dice and the emojis left and right of it. */
@media (orientation: landscape) and (max-height: 520px) {
  .pl { padding: calc(6px + env(safe-area-inset-top)) calc(8px + env(safe-area-inset-right)) calc(6px + env(safe-area-inset-bottom)) calc(8px + env(safe-area-inset-left)); }
  .pl-top { margin-bottom: 4px; max-width: 860px; }
  .pl-logo { font-size: 14px; letter-spacing: 1px; text-shadow: 2px 2px 0 var(--acc), 3px 3px 0 #000; }
  .pl-btn { padding: 6px 9px; font-size: 9px; border-width: 2px; box-shadow: 3px 3px 0 #000; gap: 3px; }
  .pl-btn small { font-size: 6px; }
  .pl-btn.pl-big { font-size: 11px; padding: 7px; }
  .pl-btn.pl-small { font-size: 8px; padding: 5px 7px; }
  .pl-btn.pl-mode { width: 26px; height: 26px; padding: 0; font-size: 9px; }
  .pl-panel { padding: 9px; border-width: 2px; box-shadow: 0 0 16px rgba(var(--acc-rgb), 0.45), 4px 4px 0 #000; }
  .pl-menu { max-width: 520px; margin: 2px auto; gap: 6px; }
  .pl-sub { font-size: 7px; line-height: 1.4; }
  .pl-label { font-size: 7px; }
  .pl-input { font-size: 11px; padding: 6px; border-width: 2px; }
  .pl-link { font-size: 8px; }
  .pl-code { width: 90px; }
  .pl-rules { font-size: 7px; line-height: 1.5; }
  .pl-room { gap: 6px; }
  .pl-lobby { gap: 7px; max-width: 660px; }
  .pl-codebox { flex-direction: row; justify-content: center; flex-wrap: wrap; gap: 4px 12px; }
  .pl-bigcode { font-size: 26px; letter-spacing: 6px; text-shadow: 3px 3px 0 var(--acc); }
  .pl-seats { gap: 6px; grid-template-columns: 1fr 1fr; }
  .pl-seat { padding: 5px 8px; min-height: 34px; font-size: 9px; border-width: 2px; }
  .pl-wait { padding: 4px; font-size: 9px; }
  .pl-stage { width: 100%; max-width: 860px; min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); grid-template-rows: auto 1fr auto auto; gap: 6px 12px; align-items: center; }
  .pl-rowp { display: contents; }
  .pl-boardbox { grid-column: 2; grid-row: 1 / 5; width: min(calc(100vh - 58px), calc(100vw - 340px)); width: min(calc(100dvh - 58px), calc(100vw - 340px)); }
  .pl-stage > .pl-rowp:first-child > :nth-child(1) { grid-column: 1; grid-row: 1; }
  .pl-stage > .pl-rowp:first-child > :nth-child(2) { grid-column: 1; grid-row: 2 / 4; }
  .pl-stage > .pl-rowp:first-child > :nth-child(3) { grid-column: 3; grid-row: 1; }
  .pl-stage > .pl-boardbox + .pl-rowp > :nth-child(1) { grid-column: 1; grid-row: 4; }
  .pl-stage > .pl-boardbox + .pl-rowp > :nth-child(2) { grid-column: 3; grid-row: 2; }
  .pl-stage > .pl-boardbox + .pl-rowp > :nth-child(3) { grid-column: 3; grid-row: 4; }
  .pl-emojis { grid-column: 3; grid-row: 3; gap: 4px; }
  .pl-plate { max-width: 100%; padding: 4px 6px; gap: 6px; border-width: 2px; box-shadow: 3px 3px 0 #000; }
  .pl-plate-off { width: auto; }
  .pl-status, .pl-note { font-size: 8px; }
  .pl-dice { width: 36px; height: 36px; border-width: 3px; padding: 4px; }
  .pl-dice-big { width: 50px; height: 50px; padding: 6px; }
  .pl-emoji { width: 30px; height: 30px; font-size: 15px; }
  .pl-board { border-width: 2px; box-shadow: 0 0 0 2px var(--acc), 0 0 22px rgba(var(--acc-rgb), 0.75), 4px 4px 0 #000; animation: none; }
  .pl-over { padding: 8px; gap: 5px; font-size: 9px; border-width: 2px; }
}
@media (prefers-reduced-motion: reduce) { .pl-logo, .pl-board, .pl-over-title { animation: none; } }
`;
