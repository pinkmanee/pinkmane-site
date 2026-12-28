"use client";

// PINK MINE: the other look of the daily dive. Same game (answer the prompt, the rarer the answer the deeper you go),
// but instead of a sub sinking into the sea, a little miner digs a shaft into the earth: a PICKAXE at first, a DRILL
// in his hands once he's deep enough, the big DRILL RIG he sits in for the last two layers, through layers like in a block game (soil, clay, stone, coal, iron, crystals, fossils, gold,
// deepslate, obsidian, magma) all the way down to the LAVA at the core.
//
// It is drawn the same way as the sea (PinkDive.tsx, "Sea"): laid out on 480 x 270 (how fine: game/dive/look.ts), 1 point of depth = 3 pixels = 10 m,
// and it takes the same things (how deep you are, the other players of today, your skin's colours).

import { useEffect, useRef } from "react";
import { buzz } from "../../../game/buzz";
import { Finish, Glide, Watch, detailFor, light } from "../../../game/dive/look"; // the graphics toolkit (shared with the sea)

// ---------- THE LAYERS (from = where it starts, in points: 1 point = 10 m) ----------
// base / dark / light = the rock's three colours. bits = what's stuck in it.
type Bits = "roots" | "pebbles" | "none" | "coal" | "iron" | "crystal" | "bones" | "gold" | "slate" | "glass" | "magma";
type Layer = { from: number; name: string; base: string; dark: string; light: string; bits: Bits };
export const MINE_LAYERS: Layer[] = [
  { from: 0, name: "TOPSOIL", base: "#6b4326", dark: "#4f3019", light: "#8a5a34", bits: "roots" },
  { from: 40, name: "CLAY", base: "#a05a3c", dark: "#7c4029", light: "#c47a54", bits: "pebbles" },
  { from: 90, name: "STONE", base: "#6c6c78", dark: "#50505c", light: "#8a8a98", bits: "none" },
  { from: 150, name: "COAL SEAM", base: "#55555f", dark: "#3c3c46", light: "#707080", bits: "coal" },
  { from: 215, name: "IRON VEINS", base: "#5e5a62", dark: "#444048", light: "#7c7680", bits: "iron" },
  { from: 290, name: "CRYSTAL CAVES", base: "#3c3258", dark: "#281f40", light: "#56487a", bits: "crystal" },
  { from: 370, name: "FOSSIL BED", base: "#6a5c48", dark: "#4c4132", light: "#8a7a60", bits: "bones" },
  { from: 450, name: "GOLD VEINS", base: "#4a4450", dark: "#322e38", light: "#625a6a", bits: "gold" },
  { from: 530, name: "DEEPSLATE", base: "#2c2c36", dark: "#1c1c24", light: "#3e3e4a", bits: "slate" },
  { from: 600, name: "OBSIDIAN", base: "#1a1226", dark: "#0e0816", light: "#34224e", bits: "glass" },
  { from: 660, name: "MAGMA CAVES", base: "#3a1410", dark: "#220a08", light: "#6a2014", bits: "magma" },
];
const DRILL_FROM = 150; // from this depth on (in points) the pickaxe is swapped for a DRILL you hold in your hands
const RIG_FROM = 600; // the last two layers (OBSIDIAN, MAGMA CAVES): you sit IN the big drill rig
const CORE_AT = 720; // the LAVA starts here: nobody digs through that

type GhostMiner = { name: string | null; depth: number };
type SkinLike = { hull: string; light: string; dark: string; prop: string };

export default function Mine({
  depth,
  font,
  ghosts = [],
  skin,
  vibe = true,
}: {
  depth: number;
  font: string;
  ghosts?: GhostMiner[];
  skin: SkinLike;
  vibe?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const target = useRef(depth);
  target.current = depth;
  const ghostRef = useRef(ghosts);
  ghostRef.current = ghosts;
  const skinRef = useRef(skin);
  skinRef.current = skin;
  const vibeRef = useRef(vibe);
  vibeRef.current = vibe;

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const W = 480, H = 270;
    const c = cv.getContext("2d")!;
    let R = 2;
    const setR = (r: number) => {
      R = r;
      cv.width = W * R;
      cv.height = H * R;
      c.setTransform(R, 0, 0, R, 0, 0);
      c.imageSmoothingEnabled = false;
    };
    setR(detailFor());
    const finish = new Finish(), watch = new Watch();
    const snap = (v: number) => Math.round(v * R) / R;
    const rect = (x: number, y: number, w: number, h: number, col: string) => {
      c.fillStyle = col;
      c.fillRect(snap(x), snap(y), snap(w), snap(h));
    };
    // the same "random" number for the same spot every frame (so the rocks don't flicker)
    const rnd = (a: number, b = 0) => {
      const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return x - Math.floor(x);
    };
    const r2a = (a: number, b: number) => 0.2 + rnd(a + 12, b + 4) * 0.6;
    const layerAt = (pts: number) => {
      let L = MINE_LAYERS[0];
      for (const l of MINE_LAYERS) if (pts >= l.from) L = l;
      return L;
    };

    let raf = 0;
    // a stone: a rounded lump with a lit top and a dark foot
    const stone = (x: number, y: number, w: number, h: number, L: Layer, seed: number) => {
      const k = Math.min(w, h) * 0.34;
      const shape = () => {
        c.beginPath();
        c.moveTo(x + k, y + seed * 1.4);
        c.lineTo(x + w - k * (0.6 + seed), y);
        c.lineTo(x + w, y + k * (0.5 + seed));
        c.lineTo(x + w - seed * 1.6, y + h - k);
        c.lineTo(x + w - k, y + h);
        c.lineTo(x + k * (1.2 - seed * 0.6), y + h - seed);
        c.lineTo(x, y + h - k);
        c.lineTo(x + seed, y + k);
        c.closePath();
      };
      c.fillStyle = L.dark;
      c.globalAlpha = 0.55;
      c.save();
      c.translate(0.5, 0.9);
      shape();
      c.fill();
      c.restore();
      c.globalAlpha = 0.5;
      c.fillStyle = seed > 0.5 ? L.light : L.base;
      shape();
      c.fill();
      c.globalAlpha = 0.5;
      c.strokeStyle = L.light;
      c.lineWidth = 0.5;
      c.beginPath();
      c.moveTo(x + seed, y + k);
      c.lineTo(x + k, y + seed * 1.4);
      c.lineTo(x + w - k * (0.6 + seed), y);
      c.stroke();
      c.globalAlpha = 1;
    };
    // the colours of the lights in the rock
    const GEM: [number, number, number][] = [[255, 95, 210], [86, 240, 255], [183, 124, 255], [140, 255, 154]];
    const lamps: [number, number, number, [number, number, number], number][] = []; // lights to put in after the dark: x, y, size, colour, power

    const glide = new Glide(target.current);
    let cam = target.current;
    const start = performance.now();
    let lastNow = 0;
    let digging = false, digFrom = 0, landT = -10, landPow = 0, rumble = 0, shakeWas = "";
    let lastLayer = -2, flashName = "", flashSub = "", flashAt = -10;
    let hadDrill = cam >= DRILL_FROM;
    let hadRig = cam >= RIG_FROM;
    // bits of rock flying up from where you dig
    const chips: { x: number; y: number; vx: number; vy: number; life: number; col: string; s: number; spin: number; hot?: boolean }[] = [];
    const dust: { x: number; y: number; vx: number; vy: number; life: number; r: number }[] = [];

    // a lump of ore: an uneven little nugget with a lit side, a dark side and a shine
    const nugget = (x: number, y: number, s: number, col: string, lit: string, dark: string, k: number) => {
      const pt = (i: number, m: number) => {
        const a = (i / 7) * Math.PI * 2 + k * 6, q = s * m * (0.72 + rnd(i + k * 50, 9) * 0.42);
        return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.82] as const;
      };
      for (const [m, c2, ox, oy] of [[1.12, dark, 0.3, 0.5], [1, col, 0, 0], [0.55, lit, -s * 0.2, -s * 0.24]] as const) {
        c.fillStyle = c2;
        c.beginPath();
        for (let i = 0; i < 7; i++) {
          const [a, b] = pt(i, m);
          if (i) c.lineTo(a + ox, b + oy);
          else c.moveTo(a + ox, b + oy);
        }
        c.fill();
      }
    };
    // ---------- what's stuck in the rock ----------
    const drawBit = (kind: Bits, x: number, y: number, r: number, t: number) => {
      if (kind === "roots") {
        rect(x, y, 1, 5, "#3a2412");
        rect(x + 1, y + 2, 2, 1, "#3a2412");
        if (r > 0.6) rect(x - 2, y + 4, 2, 1, "#3a2412");
        if (r > 0.85) {
          // a worm
          rect(x + 4, y + 1, 4, 1, "#ff9ab0");
          rect(x + 7, y + (Math.sin(t * 3 + x) > 0 ? 0 : 2), 1, 1, "#ff9ab0");
        }
      } else if (kind === "pebbles") {
        nugget(x + 1.5, y + 1, 1.2 + r * 1.3, "#c8ac92", "#ead8c4", "#8a6a54", r);
      } else if (kind === "coal") {
        nugget(x + 2, y + 2, 2.2 + r * 1.8, "#16161e", "#3a3a4a", "#08080c", r);
        nugget(x + 5, y + 3.4, 1 + r, "#1c1c26", "#44445a", "#08080c", r + 0.3);
      } else if (kind === "iron") {
        nugget(x + 1, y + 1, 1.3 + r, "#cf8a58", "#f6cba6", "#6e4428", r);
        nugget(x + 4, y + 2.4, 1 + r * 0.8, "#b87444", "#f0b888", "#5c3820", r + 0.4);
        nugget(x + 1.6, y + 4.2, 0.8 + r * 0.6, "#d89c70", "#ffdcc0", "#6e4428", r + 0.7);
      } else if (kind === "crystal") {
        // a pointed gem (bright edge on the left, dark on the right) with a soft round glow, no box around it
        const n = Math.floor(r * 4) % 4;
        const col = ["#ff5fd2", "#56f0ff", "#b77cff", "#8cff9a"][n];
        const deep = ["#a02a88", "#1c8aa8", "#6a3cb0", "#3a9a52"][n];
        const pulse = (Math.sin(t * 2 + x * 0.3 + y * 0.2) + 1) / 2;
        lamps.push([x + 1.5, y + 1, 17, GEM[n], 0.3 + pulse * 0.3]);
        // a cluster: one tall crystal and two small ones leaning away, each with a lit and a dark side
        for (const [dx, h, w, lean] of [[-2.2, 5, 2, -1.6], [4, 4.4, 1.8, 1.8], [1.4, 9, 3.2, 0.3]] as const) {
          const bx = x + dx, by = y + 6;
          c.fillStyle = col;
          c.beginPath();
          c.moveTo(bx - w / 2, by);
          c.lineTo(bx - w / 2 + lean * 0.7, by - h * 0.7);
          c.lineTo(bx + lean, by - h);
          c.lineTo(bx + lean * 0.8, by);
          c.fill();
          c.fillStyle = deep;
          c.beginPath();
          c.moveTo(bx + lean * 0.8, by);
          c.lineTo(bx + lean, by - h);
          c.lineTo(bx + w / 2 + lean * 0.7, by - h * 0.66);
          c.lineTo(bx + w / 2, by);
          c.fill();
          c.strokeStyle = "rgba(255,255,255,0.85)";
          c.lineWidth = 0.4;
          c.beginPath();
          c.moveTo(bx - w / 2 + lean * 0.7, by - h * 0.7);
          c.lineTo(bx + lean, by - h);
          c.lineTo(bx + lean * 0.85, by - h * 0.3);
          c.stroke();
        }
        if (pulse > 0.93) rect(x - 1, y - 2, 1, 1, "#ffffff"); // a twinkle
      } else if (kind === "bones") {
        if (r > 0.5) {
          // a skull
          rect(x, y, 6, 4, "#efe6cf");
          rect(x + 1, y + 4, 4, 2, "#efe6cf");
          rect(x + 1, y + 1, 1, 2, "#2a2018");
          rect(x + 4, y + 1, 1, 2, "#2a2018");
        } else {
          rect(x, y + 1, 9, 1, "#efe6cf");
          rect(x, y, 1, 3, "#efe6cf");
          rect(x + 8, y, 1, 3, "#efe6cf");
        }
      } else if (kind === "gold") {
        nugget(x + 1.4, y + 1, 1.5 + r * 1.1, "#f4bc2c", "#fff0a0", "#8c5c0c", r);
        nugget(x + 4.4, y + 2.6, 1 + r * 0.9, "#e8a41c", "#ffe27a", "#7c4c08", r + 0.5);
        const tw = Math.max(0, Math.sin(t * 1.7 + r * 40));
        if (tw > 0.8) {
          // a glint: a little cross of light
          const g2 = (tw - 0.8) * 5;
          rect(x + 1.5 - g2 * 2, y + 0.7, g2 * 4, 0.4, "#ffffff");
          rect(x + 1.3, y + 0.9 - g2 * 2, 0.4, g2 * 4, "#ffffff");
          lamps.push([x + 1.5, y + 1, 9, [255, 220, 110], g2 * 0.6]);
        }
      } else if (kind === "slate") {
        rect(x, y, 8, 1, "#0e0e14");
        rect(x + 2, y + 2, 5, 1, "#0e0e14");
      } else if (kind === "glass") {
        rect(x, y, 1, 6, "#7a4cc0");
        rect(x + 1, y + 1, 1, 4, "#b77cff");
        if (Math.sin(t * 3 + x) > 0.8) rect(x, y, 1, 1, "#ffffff");
      } else if (kind === "magma") {
        const hot = (Math.sin(t * 2.5 + x * 0.4 + y * 0.3) + 1) / 2;
        lamps.push([x + 3.5, y + 2, 20, [255, 90, 28], 0.4 + hot * 0.35]);
        nugget(x + 3.5, y + 2, 2.6 + r * 1.6, hot > 0.5 ? "#ff9a24" : "#ff7a1c", hot > 0.5 ? "#fff0a0" : "#ffc04a", "#8c1c08", r);
      }
    };

    // ---------- the miner (pickaxe) ----------
    const drawMiner = (x0: number, y0: number, t: number, busy: boolean, alpha = 1, tool: "pick" | "drill" = "pick") => {
      const k = skinRef.current;
      // (holding the drill he shakes with it, and stands a little to the left so the bit is in the middle of the shaft)
      const shakes = tool === "drill" && busy;
      const x = x0 - (tool === "drill" ? 3 : 0) + (shakes ? Math.sin(t * 46) * 0.6 : 0);
      const y = y0 - (shakes ? 0.4 + Math.sin(t * 38) * 0.4 : 0);
      c.globalAlpha = alpha;
      // helmet (your skin's colour) with a lamp
      rect(x - 4, y - 15, 8, 3, k.hull);
      rect(x - 5, y - 13, 10, 1, k.dark);
      rect(x - 1, y - 16, 2, 1, k.light);
      rect(x + 3, y - 15, 2, 2, "#fff0a8");
      // pink hair sticking out, face
      rect(x - 5, y - 12, 2, 3, "#ff5fd2");
      rect(x - 3, y - 12, 6, 4, "#f0c09a");
      rect(x + 1, y - 11, 1, 1, "#1a0c14");
      // body, arms, legs
      rect(x - 3, y - 8, 6, 5, "#2c4a8a");
      rect(x - 3, y - 8, 6, 1, "#4a6cc0");
      rect(x - 3, y - 3, 2, 3, "#1c2c50");
      rect(x + 1, y - 3, 2, 3, "#1c2c50");
      if (tool === "drill") {
        // THE HAND DRILL: held with both hands in front of him, pointing straight down. Body in your skin's colours,
        // two handles, and a bit that spins (its stripes run down) and throws sparks while he digs.
        const dx = x + 4;
        rect(x + 1, y - 7, 4, 1, "#f0c09a"); // the arms reaching for it
        rect(dx - 3, y - 9, 8, 1, "#0b0614"); // the handle bar
        rect(dx - 3, y - 10, 1, 2, "#3a3a46");
        rect(dx + 4, y - 10, 1, 2, "#3a3a46");
        rect(dx - 2, y - 8, 6, 6, "#0b0614");
        rect(dx - 1, y - 8, 4, 5, k.hull);
        rect(dx - 1, y - 8, 4, 1, k.light);
        rect(dx - 1, y - 4, 4, 1, k.dark);
        const spin = busy ? t * 30 : 0;
        for (let i = 0; i < 6; i++) {
          const w = i < 2 ? 3 : i < 4 ? 2 : 1;
          rect(dx + 1 - w / 2, y - 2 + i, w, 1, Math.floor(i + spin) % 2 ? "#f4f6fa" : "#8a90a0");
        }
        if (busy)
          for (let i = 0; i < 3; i++) {
            const a2 = rnd(Math.floor(t * 30), i) * Math.PI;
            rect(dx + 1 + Math.cos(a2) * 5, y + 2 - Math.sin(a2) * 4, 1, 1, i % 2 ? "#ffe04a" : "#ffffff");
          }
        c.globalAlpha = 1;
        return;
      }
      // the pickaxe: swings while digging, rests on the shoulder otherwise
      // (it goes up slowly and comes down fast)
      const sw = (t * 2.6) % 1, a = busy ? (sw < 0.62 ? 0.75 - 1.9 * Math.sin((sw / 0.62) * Math.PI * 0.5) : -1.15 + 1.9 * Math.pow((sw - 0.62) / 0.38, 2)) : -0.9 + Math.sin(t * 1.3) * 0.04;
      c.save();
      c.translate(x + 3, y - 7);
      c.rotate(a);
      c.fillStyle = "#8a5a2c";
      c.fillRect(0, -1, 9, 1);
      c.fillStyle = "#c8ccd8";
      c.fillRect(8, -4, 1, 7);
      c.fillRect(7, -4, 1, 1);
      c.fillRect(7, 2, 1, 1);
      c.restore();
      c.globalAlpha = 1;
    };
    // ---------- the drill rig (the last two layers) ----------
    const drawDrill = (x: number, y: number, t: number, busy: boolean) => {
      const k = skinRef.current;
      const jit = busy ? Math.sin(t * 40) * 0.6 : 0;
      const bx = x - 11 + jit, by = y - 24;
      // the body (your skin's colours)
      rect(bx - 1, by - 1, 24, 16, "#0b0614");
      {
        const g = c.createLinearGradient(0, by, 0, by + 14);
        g.addColorStop(0, k.light);
        g.addColorStop(0.3, k.hull);
        g.addColorStop(0.7, k.hull);
        g.addColorStop(1, k.dark);
        c.fillStyle = g;
        c.fillRect(snap(bx), snap(by), 22, 14);
        for (let i = 0; i < 6; i++) rect(bx + 1.5 + i * 3.8, by + 12.4, 0.6, 0.6, "rgba(255,255,255,0.5)"); // rivets
        for (let i = 0; i < 5; i++) rect(bx + 1 + i * 0.9, by + 5, 0.4, 5, k.dark); // a grille
      }
      // the cab window with the miner's head in it
      rect(bx + 5, by + 3, 12, 7, "#0b0614");
      rect(bx + 6, by + 4, 10, 5, "#9fe8ff");
      rect(bx + 9, by + 5, 4, 4, "#f0c09a");
      rect(bx + 8, by + 4, 6, 2, k.dark);
      rect(bx + 8, by + 6, 1, 2, "#ff5fd2");
      // a lamp and the exhaust
      rect(bx + 19, by + 5, 2, 3, "#fff0a8");
      rect(bx + 2, by - 4, 3, 4, "#3a3a46");
      for (let i = 0; i < 3; i++) {
        const st = (t * 0.9 + i / 3) % 1;
        c.globalAlpha = 0.5 * (1 - st);
        rect(bx + 2 + Math.sin(t * 2 + i * 2) * 2, by - 6 - st * 22, 3, 3, "#d8d0e0");
      }
      c.globalAlpha = 1;
      // the drill bit: a cone of stripes that run down it while it spins
      const spin = busy ? t * 26 : t * 3;
      for (let i = 0; i < 11; i += 0.5) {
        const w = Math.max(0.8, 18 - i * 1.7), turn = (i * 0.9 + spin) % 3;
        const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
        const lit = turn < 1 ? ["#c8ccd8", "#ffffff", "#8a90a0"] : ["#5a6070", "#b4bac8", "#4a5060"];
        g.addColorStop(0, lit[0]);
        g.addColorStop(0.35, lit[1]);
        g.addColorStop(1, lit[2]);
        c.fillStyle = g;
        c.fillRect(x - w / 2 + jit, y - 10 + i, w, 0.55);
      }
      rect(x - 10 + jit, y - 11, 20, 1, "#0b0614");
      // sparks
      if (busy)
        for (let i = 0; i < 4; i++) {
          const a = rnd(Math.floor(t * 30), i) * Math.PI;
          rect(x + Math.cos(a) * 9, y - 1 - Math.sin(a) * 5, 1, 1, i % 2 ? "#ffe04a" : "#ffffff");
        }
    };

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const dt = Math.min(0.05, lastNow ? (now - lastNow) / 1000 : 0.016);
      lastNow = now;
      // (nobody digs into the lava: the deepest anyone gets is just above it)
      const goal = Math.min(target.current, CORE_AT - 5);
      if (lastNow && watch.tick(dt) && R > 2) setR(R - 1);
      cam = glide.to(goal, dt);
      lamps.length = 0;
      const fall = goal - cam;
      if (!digging && fall > 4) {
        digging = true;
        digFrom = cam;
        if (vibeRef.current) buzz("dive");
      } else if (digging && fall < 0.7) {
        digging = false;
        landT = t;
        landPow = Math.min(1, Math.max(0.35, (cam - digFrom) / 90));
        if (vibeRef.current) buzz("land");
      }
      const box = cv.getBoundingClientRect();
      const px = Math.max(1, Math.min(box.width, box.height) / 380);
      rumble += ((digging ? (0.8 + Math.min(1.1, fall / 26)) * px : 0) - rumble) * Math.min(1, dt * 5);
      const sinceBump = t - landT;
      const bump = sinceBump < 0.7 ? landPow * 3 * px * Math.exp(-sinceBump * 6) * Math.sin(sinceBump * 11) : 0;
      const swayX = (Math.sin(t * 23) * 0.6 + Math.sin(t * 13.3 + 1) * 0.4) * rumble;
      const swayY = (Math.sin(t * 19 + 2) * 0.5 + Math.cos(t * 9.1) * 0.3) * rumble + bump;
      const shake = Math.abs(swayX) + Math.abs(swayY) > 0.12 ? `translate(${swayX.toFixed(2)}px, ${swayY.toFixed(2)}px)` : "";
      if (shake !== shakeWas) {
        cv.style.transform = shake;
        shakeWas = shake;
      }
      // the part of the picture you can see, and where the miner stands (left of the card on a wide screen, under it upright)
      const upright = box.height > box.width * 1.1;
      const seenW = Math.min(W, Math.max(40, (H * box.width) / Math.max(1, box.height)));
      const seenX = (W - seenW) / 2;
      const camY = cam * 3;
      const meY = upright ? 200 : 118;
      const meX = upright ? W / 2 : seenX + seenW * 0.08 + 21;
      const at = (worldY: number) => worldY - camY + meY;
      const ground = at(0); // where the grass is on screen
      cv.dataset.subx = String(meX * R);
      cv.dataset.suby = String((meY - 8) * R);
      const drill = cam >= DRILL_FROM; // the drill in his hands
      const rig = cam >= RIG_FROM; // sitting in the big one

      c.clearRect(0, 0, W, H);
      // ---------- the sky, the sun, the hills ----------
      if (ground > 0) {
        const g = c.createLinearGradient(0, ground - 200, 0, ground);
        g.addColorStop(0, "#2a1650");
        g.addColorStop(0.6, "#c0508c");
        g.addColorStop(1, "#ffb070");
        c.fillStyle = g;
        c.fillRect(0, 0, W, Math.ceil(ground));
        // the sun going down
        light(c, W * 0.72, ground - 30, 90, [255, 190, 120], 0.6);
        c.fillStyle = "#fff0c0";
        c.beginPath();
        c.arc(W * 0.72, ground - 30, 15, 0, Math.PI * 2);
        c.fill();
        for (let i = 0; i < 4; i++) rect(W * 0.72 - 16, ground - 30 + i * 4, 32, 0.6 + i * 0.4, "rgba(255,140,110,0.75)"); // the haze across it
        for (let i = 0; i < 24; i++) {
          c.globalAlpha = 0.35 + 0.3 * Math.sin(t * (1 + rnd(i, 81) * 2) + i);
          rect(rnd(i, 82) * W, ground - 90 - rnd(i, 83) * 60, 0.75, 0.75, "#ffffff");
        }
        c.globalAlpha = 1;
        // three rows of hills, the far ones paler
        for (const [h0, f, col, seed] of [[26, 0.013, "#a04c78", 0], [17, 0.021, "#7a3868", 2], [9, 0.034, "#4c2452", 5]] as const) {
          c.fillStyle = col;
          c.beginPath();
          c.moveTo(0, ground);
          for (let x = 0; x <= W; x += 4) c.lineTo(x, ground - h0 - Math.sin(x * f + seed) * h0 * 0.42 - Math.sin(x * f * 2.7 + seed) * h0 * 0.2);
          c.lineTo(W, ground);
          c.fill();
        }
        // pine trees, moving a little in the wind
        for (let i = 0; i < 26; i++) {
          const tx = rnd(i, 7) * W;
          if (Math.abs(tx - meX) < 34) continue;
          const th = 10 + rnd(i, 9) * 11, sway = Math.sin(t * 0.9 + i) * 0.5;
          rect(tx - 0.5, ground - 4, 1, 4, "#2a1410");
          for (let j = 0; j < 4; j++) {
            const y = ground - 3 - (j * th) / 4.6, w = (4.6 - j) * 1.5;
            c.fillStyle = j % 2 ? "#2a6a4c" : "#1c4a38";
            c.beginPath();
            c.moveTo(tx - w, y);
            c.lineTo(tx + (sway * (j + 1)) / 2, y - th / 2.6);
            c.lineTo(tx + w, y);
            c.fill();
          }
        }
        // the mine's head frame: two legs, a wheel, the rope going down the shaft
        rect(meX - 15, ground - 30, 2, 30, "#3a2412");
        rect(meX + 13, ground - 30, 2, 30, "#3a2412");
        rect(meX - 16, ground - 31, 32, 2, "#5a3a1c");
        rect(meX - 9, ground - 20, 18, 1, "#5a3a1c");
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + (digging ? t * 6 : t * 0.15);
          rect(meX + Math.cos(a) * 4, ground - 36 + Math.sin(a) * 4, 1, 1, "#c8ccd8");
        }
        rect(meX - 1, ground - 37, 2, 2, "#8a90a0");
        // a little sign
        rect(meX + 22, ground - 12, 1, 12, "#3a2412");
        rect(meX + 17, ground - 17, 23, 7, "#5a3a1c");
        c.font = `4px ${font}, monospace`;
        c.textAlign = "center";
        c.textBaseline = "top";
        c.fillStyle = "#ffd84a";
        c.fillText("PINK MINE", meX + 28.5, ground - 16);
      }

      // ---------- the earth: one band per layer, then its grain and the things stuck in it ----------
      const topPts = Math.max(0, (0 - meY + camY) / 3);
      const botPts = (H - meY + camY) / 3;
      MINE_LAYERS.forEach((L, i) => {
        const next = MINE_LAYERS[i + 1]?.from ?? 9999;
        if (next < topPts || L.from > botPts) return;
        const y0 = Math.max(0, Math.floor(at(L.from * 3)));
        const y1 = Math.min(H, Math.ceil(at(next * 3)));
        if (y1 > y0) {
          // (each layer slowly turns into the next one's colour)
          const g = c.createLinearGradient(0, at(L.from * 3), 0, at(next * 3)), N = MINE_LAYERS[i + 1];
          g.addColorStop(0, L.base);
          g.addColorStop(0.7, L.base);
          g.addColorStop(1, N ? L.dark : L.base);
          c.fillStyle = next > 9000 ? L.base : g;
          c.fillRect(0, y0, W, y1 - y0);
        }
      });
      // the grass on top
      if (ground > -4 && ground < H) {
        c.fillStyle = "#2f7436";
        c.fillRect(0, ground, W, 3.4);
        c.fillStyle = "#5cc054";
        c.fillRect(0, ground, W, 1);
        c.lineWidth = 0.6;
        for (let x = 0; x < W; x += 1.6) {
          const h = 1.5 + rnd(x, 2) * 3.4, bend = Math.sin(t * 1.6 + x * 0.09) * 0.9;
          c.strokeStyle = rnd(x, 1) > 0.5 ? "#6cd060" : "#3f9a44";
          c.beginPath();
          c.moveTo(x, ground + 1);
          c.quadraticCurveTo(x, ground - h * 0.5, x + bend, ground - h);
          c.stroke();
        }
      }
      // ---------- STONES in the rock: big lumps, lit from above, in a brick-like pattern that never repeats ----------
      const BIG = 22;
      for (let gy = Math.floor(Math.max(0, camY - meY) / BIG); gy <= (camY - meY + H) / BIG; gy++)
        for (let gx = -1; gx < W / BIG + 1; gx++) {
          const r = rnd(gx + 300, gy + 70);
          if (r < 0.24) continue;
          const y = at(gy * BIG) + rnd(gx + 5, gy + 9) * 5, L = layerAt((gy * BIG + BIG * 0.5) / 3);
          if (y < ground + 5) continue;
          stone(gx * BIG + (gy % 2) * BIG * 0.5 + r * 5, y, BIG * (0.55 + r * 0.42), BIG * (0.42 + rnd(gx + 31, gy) * 0.34), L, rnd(gx + 77, gy + 3));
          // a crack running through some of them
          if (r > 0.83) {
            c.strokeStyle = L.dark;
            c.lineWidth = 0.6;
            c.beginPath();
            let px2 = gx * BIG + r * 9, py2 = y + 2;
            c.moveTo(px2, py2);
            for (let k = 0; k < 5; k++) c.lineTo((px2 += (rnd(gx + k, gy + 50) - 0.4) * 7), (py2 += 2 + rnd(gx + k, gy + 51) * 4));
            c.stroke();
          }
        }
      // grain: little dark and light flecks, in a fixed grid that moves with the rock
      const CELL = 8;
      const gy0 = Math.floor(Math.max(0, camY - meY) / CELL);
      const gy1 = Math.ceil((camY - meY + H) / CELL);
      for (let gy = gy0; gy <= gy1; gy++) {
        const wy = gy * CELL;
        const L = layerAt(wy / 3);
        // where two layers meet the edge is ragged: some cells still belong to the layer above
        const up = layerAt((wy - CELL) / 3);
        for (let gx = 0; gx < W / CELL; gx++) {
          const r = rnd(gx, gy);
          const x = gx * CELL, y = at(wy);
          if (up !== L && r > 0.3) {
            c.fillStyle = up.dark;
            c.beginPath();
            c.moveTo(x - 1, y - 1);
            c.quadraticCurveTo(x + CELL * r2a(gx, gy), y + 3 + r * 7, x + CELL + 1, y - 1);
            c.fill();
          }
          if (r < 0.2) rect(x + Math.round(r * 30) % 5, y + Math.round(r * 70) % 5, 1 + r * 8, 0.75, L.dark);
          else if (r > 0.84) rect(x + Math.round(r * 50) % 5, y + Math.round(r * 90) % 5, 1.25, 0.5, L.light);
          const r2 = rnd(gx + 91, gy + 37);
          const often = L.bits === "none" ? 0 : L.bits === "crystal" || L.bits === "magma" ? 0.045 : 0.06;
          if (r2 < often && y > ground + 6) drawBit(L.bits, x + 1 + (rnd(gx + 7, gy + 19) - 0.5) * 7, y + 1 + (rnd(gx + 23, gy + 5) - 0.5) * 7, r2 / often, t);
        }
      }

      // ---------- the LAVA at the core ----------
      const lavaY = at(CORE_AT * 3);
      if (lavaY < H + 40) {
        // its glow reaches up into the rock
        const lg = c.createLinearGradient(0, lavaY - 90, 0, lavaY);
        lg.addColorStop(0, "rgba(255,90,28,0)");
        lg.addColorStop(1, `rgba(255,100,30,${0.5 + Math.sin(t * 1.3) * 0.08})`);
        c.fillStyle = lg;
        c.fillRect(0, lavaY - 90, W, 92);
        const wave = (x: number, k: number) => Math.sin(x * 0.06 + t * (1.4 + k * 0.3)) * 2 + Math.sin(x * 0.15 - t * 1.1 + k) * 1.4;
        ([[0, "#ff9a24"], [2.4, "#ff6a14"], [9, "#d8380c"], [20, "#8c1c08"]] as const).forEach(([dy, col], k) => {
          c.fillStyle = col;
          c.beginPath();
          c.moveTo(0, H + 40);
          for (let x = 0; x <= W; x += 4) c.lineTo(x, lavaY + dy + wave(x, k) * (1 + k * 0.5));
          c.lineTo(W, H + 40);
          c.fill();
        });
        c.strokeStyle = "#fff0a0";
        c.lineWidth = 0.9;
        c.beginPath();
        for (let x = 0; x <= W; x += 4) c.lineTo(x, lavaY + wave(x, 0));
        c.stroke();
        for (let i = 0; i < 22; i++) {
          // sparks rising off it
          const st = (t * (0.16 + rnd(i, 90) * 0.2) + rnd(i, 91)) % 1;
          c.globalAlpha = 1 - st;
          rect(rnd(i, 92) * W + Math.sin(t * 2 + i) * 6, lavaY - st * 100, 0.8, 0.8, st < 0.4 ? "#fff0a0" : "#ff7a24");
        }
        c.globalAlpha = 1;
        // bubbles popping
        for (let i = 0; i < 6; i++) {
          const bt = (t * 0.6 + i / 6) % 1;
          rect(rnd(i, Math.floor(t * 0.6 + i / 6)) * W, lavaY - bt * 12, 2, 2, `rgba(255,224,74,${1 - bt})`);
        }
      }

      // ---------- the shaft you dug: dark, with beams, a ladder and lanterns ----------
      const SW = rig ? 28 : 20;
      const shaftTop = Math.max(-2, ground);
      const shaftBot = meY;
      if (shaftBot > shaftTop) {
        // (the part dug by hand is narrower than the part the drill rig made)
        const drillY = at(RIG_FROM * 3);
        const split = Math.max(shaftTop, Math.min(shaftBot, drillY));
        rect(meX - 10, shaftTop, 20, split - shaftTop, "#150c14");
        if (shaftBot > split) rect(meX - 14, split, 28, shaftBot - split, "#150c14");
        // the walls catch a little light
        rect(meX - 10, shaftTop, 1, split - shaftTop, "#2a1a24");
        rect(meX + 9, shaftTop, 1, split - shaftTop, "#2a1a24");
        if (shaftBot > split) {
          rect(meX - 14, split, 1, shaftBot - split, "#2a1a24");
          rect(meX + 13, split, 1, shaftBot - split, "#2a1a24");
        }
        // the rope from the wheel, the ladder, a beam every so often, a lantern on some beams
        rect(meX, shaftTop, 1, shaftBot - shaftTop - 14, "#8a7a5a");
        const w0 = Math.floor(Math.max(0, camY - meY) / 6);
        for (let wy = w0 * 6; wy < camY; wy += 6) {
          const y = at(wy);
          if (y < shaftTop + 2 || y > shaftBot - 4) continue;
          const half = wy >= RIG_FROM * 3 ? 14 : 10;
          rect(meX - half + 2, y, 5, 1, "#6a4a2a"); // a rung
          if (wy % 48 === 0) {
            rect(meX - half, y, half * 2, 2, "#5a3a1c");
            rect(meX - half, y + 2, 2, 4, "#3a2412");
            rect(meX + half - 2, y + 2, 2, 4, "#3a2412");
            if (wy % 144 === 0) {
              lamps.push([meX + half - 4.5, y + 4, 34, [255, 190, 90], 0.62 + Math.sin(t * 5 + wy) * 0.06 + Math.sin(t * 13 + wy) * 0.03]);
              rect(meX + half - 6, y + 2, 3, 4, "#ffe9a0");
              rect(meX + half - 6, y + 2, 3, 1, "#3a2412");
            }
          }
        }
        rect(meX - 9 + 0, shaftTop, 1, split - shaftTop, "#6a4a2a");
      }

      // ---------- today's other miners: each in a little side tunnel at their depth ----------
      c.font = `4px ${font}, monospace`;
      c.textBaseline = "top";
      ghostRef.current.forEach((g, i) => {
        const y = at(Math.min(g.depth, CORE_AT - 5) * 3);
        if (y < Math.max(ground + 8, 6) || y > H - 4) return;
        const side = i % 2 ? 1 : -1;
        const half = g.depth >= RIG_FROM ? 14 : 10;
        const len = 16 + (i % 3) * 7;
        const x0 = side > 0 ? meX + half : meX - half - len;
        // (only in the part you can see, and not off the edge)
        if (x0 < seenX || x0 + len > seenX + seenW) return;
        rect(x0, y - 15, len, 16, "#150c14");
        const gxm = side > 0 ? x0 + len - 6 : x0 + 6;
        drawMiner(gxm, y, t + i, false, 0.75, g.depth >= DRILL_FROM ? "drill" : "pick");
        c.textAlign = side > 0 ? "left" : "right";
        c.fillStyle = "rgba(255,255,255,0.8)";
        c.fillText((g.name || "MINER").slice(0, 12), side > 0 ? x0 + len + 3 : x0 - 3, y - 10);
      });

      // ---------- chips of rock flying up while you dig ----------
      if (digging && chips.length < 90) {
        const L = layerAt(cam);
        for (let n = dt * 120 * (rig ? 1.4 : 1); n > 0; n--)
          if (Math.random() < n)
            chips.push({ x: meX + (Math.random() - 0.5) * (SW - 6), y: meY - 2, vx: (Math.random() - 0.5) * 80, vy: -40 - Math.random() * 80, life: 0.5 + Math.random() * 0.5, col: Math.random() < 0.5 ? L.light : L.dark, s: 0.8 + Math.random() * 1.8, spin: Math.random() * 9, hot: drill && Math.random() < 0.3 });
        if (Math.random() < dt * 22) dust.push({ x: meX + (Math.random() - 0.5) * SW, y: meY - 3, vx: (Math.random() - 0.5) * 10, vy: -8 - Math.random() * 16, life: 1, r: 3 + Math.random() * 4 });
      }
      for (let i = dust.length - 1; i >= 0; i--) {
        const p = dust[i];
        p.life -= dt * 0.8;
        if (p.life <= 0) {
          dust.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        c.globalAlpha = p.life * 0.16;
        c.fillStyle = "#d8c8c0";
        c.beginPath();
        c.arc(p.x, p.y, p.r * (2 - p.life), 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = 1;
      }
      for (let i = chips.length - 1; i >= 0; i--) {
        const p = chips[i];
        p.life -= dt;
        if (p.life <= 0) {
          chips.splice(i, 1);
          continue;
        }
        p.vy += 260 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        // (they bounce off the walls of the shaft)
        if (Math.abs(p.x - meX) > SW / 2 - 1 && p.y > shaftTop) p.vx *= -0.6;
        if (p.hot) {
          // sparks from the drill: thin streaks of light
          c.strokeStyle = p.life > 0.3 ? "#fff0a0" : "#ff8a2c";
          c.lineWidth = 0.6;
          c.beginPath();
          c.moveTo(p.x, p.y);
          c.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
          c.stroke();
          continue;
        }
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.spin * p.life * 3);
        c.fillStyle = p.col;
        c.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.8);
        c.restore();
      }

      // ---------- you ----------
      if (rig) drawDrill(meX, meY, t, digging);
      else drawMiner(meX, meY, t, digging, 1, drill ? "drill" : "pick");

      // ---------- the dark: the deeper, the darker, with your lamp cutting a circle out of it ----------
      const dark = Math.min(0.78, Math.max(0, (cam - 20) / 420));
      if (dark > 0.02) {
        const hot = Math.max(0, Math.min(1, (cam - 600) / 100)); // near the magma the dark turns red
        const g = c.createRadialGradient(meX, meY - 10, 26, meX, meY - 10, 150);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, `rgba(${Math.round(8 + hot * 50)},${Math.round(4 + hot * 4)},${Math.round(14 - hot * 8)},${dark})`);
        c.fillStyle = g;
        // (the sky stays bright: only the earth goes dark)
        // (and so does the lava)
        const y0 = Math.max(0, Math.floor(ground));
        const y1 = Math.min(H, Math.floor(lavaY) - 4);
        if (y1 > y0) c.fillRect(0, y0, W, y1 - y0);
      }
      // ---------- THE LIGHTS: crystals, magma, gold and lanterns shine through the dark; your own lamp is warm ----------
      for (const [x, y, r, col, power] of lamps) light(c, x, y, r, col, power * (0.35 + dark));
      if (dark > 0.05) {
        light(c, meX + 4, meY - 12, 78 + Math.sin(t * 7) * 1.5, [255, 214, 150], dark * 0.42);
        light(c, meX + 4, meY - 13, 12, [255, 240, 200], dark * 0.7);
        // dust hanging in the light
        for (let i = 0; i < 26; i++) {
          const a = rnd(i, 60) * Math.PI * 2 + t * 0.05, d = 10 + rnd(i, 61) * 66, x = meX + Math.cos(a) * d + Math.sin(t * 0.7 + i) * 3, y = meY - 10 + Math.sin(a) * d * 0.8 - ((t * 3 + i * 5) % 12);
          c.globalAlpha = dark * 0.5 * (1 - d / 80) * (0.6 + 0.4 * Math.sin(t * 2 + i));
          rect(x, y, 0.6, 0.6, "#ffeac0");
        }
        c.globalAlpha = 1;
      }
      if (digging && drill) light(c, meX, meY, 26, [255, 180, 80], 0.5 + Math.sin(t * 50) * 0.15);

      // ---------- depth lines and the layers' names ----------
      c.font = `4px ${font}, monospace`;
      c.textBaseline = "bottom";
      for (let pts = Math.ceil(topPts / 10) * 10; pts <= Math.min(CORE_AT, botPts); pts += 10) {
        if (pts <= 0) continue;
        const ly = snap(at(pts * 3));
        if (ly < 3 || ly > H - 1) continue;
        for (let x = Math.round(seenX) + 2; x < seenX + seenW - 2; x += 6) rect(x, ly, 2, 1, "rgba(255,255,255,0.12)");
        c.textAlign = "left";
        c.fillStyle = "rgba(255,255,255,0.34)";
        c.fillText(`-${(pts * 10).toLocaleString("en-US")} m`, seenX + 3, ly - 1);
      }
      [...MINE_LAYERS, { from: CORE_AT, name: "THE CORE" }].forEach((L, i) => {
        if (i === 0) return;
        const ly = snap(at(L.from * 3));
        if (ly < 4 || ly > H - 1) return;
        const col = ["#ffd84a", "#ff5fd2", "#56f0ff", "#b77cff", "#8cff9a"][i % 5];
        for (let x = Math.round(seenX) + 4; x < seenX + seenW - 4; x += 5) rect(x, ly, 3, 1, "rgba(255,255,255,0.4)");
        rect(seenX + seenW - 6, ly - 6, 3, 3, col);
        c.textAlign = "right";
        c.fillStyle = "rgba(255,255,255,0.85)";
        c.fillText(`${L.name} · -${(L.from * 10).toLocaleString("en-US")} m`, seenX + seenW - 9, ly - 2);
      });

      // ---------- breaking into a new layer (or getting the drill): its name flashes at the top ----------
      const layerNow = MINE_LAYERS.reduce((z, L, i) => (cam >= L.from ? i : z), -1);
      if (layerNow !== lastLayer) {
        if (layerNow > lastLayer && lastLayer >= -1 && t > 1 && layerNow > 0) {
          flashName = MINE_LAYERS[layerNow].name;
          flashSub = `-${(MINE_LAYERS[layerNow].from * 10).toLocaleString("en-US")} m`;
          flashAt = t;
        }
        lastLayer = layerNow;
      }
      if (drill && !hadDrill && t > 1) {
        flashName = "DRILL UNLOCKED";
        flashSub = "THE PICKAXE HAS DONE ITS JOB";
        if (rig) flashAt = -10; // (jumped straight past it into the rig: that one flashes instead)
        flashAt = t;
      }
      hadDrill = drill;
      if (rig && !hadRig && t > 1) {
        flashName = "DRILL RIG UNLOCKED";
        flashSub = "HOP IN: IT GETS HOT DOWN HERE";
        flashAt = t;
      }
      hadRig = rig;
      const ft = t - flashAt;
      if (ft < 2.6) {
        c.globalAlpha = ft < 0.3 ? ft / 0.3 : ft > 2 ? (2.6 - ft) / 0.6 : 1;
        c.textAlign = "center";
        c.textBaseline = "top";
        c.font = `7px ${font}, monospace`;
        c.fillStyle = "#12041c";
        c.fillText(flashName, seenX + seenW / 2 + 1, 9);
        c.fillStyle = "#ffffff";
        c.fillText(flashName, seenX + seenW / 2, 8);
        c.font = `4px ${font}, monospace`;
        c.fillStyle = "#ffd84a";
        c.fillText(flashSub, seenX + seenW / 2, 18);
        c.globalAlpha = 1;
      }
      finish.draw(c, cv, W, H, seenX, seenW);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      cv.style.transform = "";
    };
  }, [font]);

  // (the same class as the sea, so it sits behind the game the same way and the share picture finds it)
  return <canvas ref={ref} className="pd-sea" aria-hidden="true" />;
}
