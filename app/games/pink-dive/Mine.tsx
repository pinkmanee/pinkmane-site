"use client";

// PINK MINE: the other look of the daily dive. Same game (answer the prompt, the rarer the answer the deeper you go),
// but instead of a sub sinking into the sea, a little miner digs a shaft into the earth: a PICKAXE at first, a DRILL
// in his hands once he's deep enough, the big DRILL RIG he sits in for the last two layers, through layers like in a block game (soil, clay, stone, coal, iron, crystals, fossils, gold,
// deepslate, obsidian, magma) all the way down to the LAVA at the core.
//
// It is drawn the same way as the sea (PinkDive.tsx, "Sea"): 480 x 270 big pixels, 1 point of depth = 3 pixels = 10 m,
// and it takes the same things (how deep you are, the other players of today, your skin's colours).

import { useEffect, useRef } from "react";
import { buzz } from "../../../game/buzz";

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
    cv.width = W * 2;
    cv.height = H * 2;
    const c = cv.getContext("2d")!;
    c.imageSmoothingEnabled = false;
    c.setTransform(2, 0, 0, 2, 0, 0);
    const rect = (x: number, y: number, w: number, h: number, col: string) => {
      c.fillStyle = col;
      c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    // the same "random" number for the same spot every frame (so the rocks don't flicker)
    const rnd = (a: number, b = 0) => {
      const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return x - Math.floor(x);
    };
    const layerAt = (pts: number) => {
      let L = MINE_LAYERS[0];
      for (const l of MINE_LAYERS) if (pts >= l.from) L = l;
      return L;
    };

    let raf = 0;
    let cam = target.current;
    const start = performance.now();
    let lastNow = 0;
    let digging = false, digFrom = 0, landT = -10, landPow = 0, rumble = 0, shakeWas = "";
    let lastLayer = -2, flashName = "", flashSub = "", flashAt = -10;
    let hadDrill = cam >= DRILL_FROM;
    let hadRig = cam >= RIG_FROM;
    // bits of rock flying up from where you dig
    const chips: { x: number; y: number; vx: number; vy: number; life: number; col: string }[] = [];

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
        rect(x, y, 3, 2, "#d8c0a8");
        rect(x, y + 1, 3, 1, "#a88c74");
      } else if (kind === "coal") {
        rect(x, y, 5, 4, "#14141a");
        rect(x + 1, y - 1, 3, 1, "#14141a");
        rect(x + 1, y + 1, 1, 1, "#5a5a6a");
      } else if (kind === "iron") {
        rect(x, y, 2, 2, "#e0a070");
        rect(x + 3, y + 1, 2, 2, "#c8824c");
        rect(x + 1, y + 3, 2, 2, "#f0c0a0");
      } else if (kind === "crystal") {
        // a pointed gem (bright edge on the left, dark on the right) with a soft round glow, no box around it
        const n = Math.floor(r * 4) % 4;
        const col = ["#ff5fd2", "#56f0ff", "#b77cff", "#8cff9a"][n];
        const deep = ["#a02a88", "#1c8aa8", "#6a3cb0", "#3a9a52"][n];
        const pulse = (Math.sin(t * 2 + x * 0.3 + y * 0.2) + 1) / 2;
        c.globalAlpha = 0.07 + pulse * 0.06;
        rect(x - 1, y - 4, 5, 13, col);
        rect(x - 3, y - 2, 9, 9, col);
        rect(x - 2, y - 3, 7, 11, col);
        c.globalAlpha = 1;
        rect(x + 1, y - 2, 1, 1, col); // the tip
        rect(x, y - 1, 3, 1, col);
        rect(x, y, 3, 4, col);
        rect(x + 2, y, 1, 4, deep);
        rect(x, y - 1, 1, 4, "#ffffff");
        rect(x, y + 4, 3, 1, deep);
        rect(x + 1, y + 5, 1, 1, deep);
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
        rect(x, y, 3, 2, "#ffd84a");
        rect(x + 2, y + 2, 3, 2, "#f0a81c");
        rect(x + 4, y, 2, 2, "#ffd84a");
        if (Math.sin(t * 4 + x + y) > 0.85) rect(x + 1, y, 1, 1, "#ffffff");
      } else if (kind === "slate") {
        rect(x, y, 8, 1, "#0e0e14");
        rect(x + 2, y + 2, 5, 1, "#0e0e14");
      } else if (kind === "glass") {
        rect(x, y, 1, 6, "#7a4cc0");
        rect(x + 1, y + 1, 1, 4, "#b77cff");
        if (Math.sin(t * 3 + x) > 0.8) rect(x, y, 1, 1, "#ffffff");
      } else if (kind === "magma") {
        const hot = (Math.sin(t * 2.5 + x * 0.4 + y * 0.3) + 1) / 2;
        // (a soft round glow, no box)
        c.globalAlpha = 0.1 + hot * 0.1;
        rect(x - 1, y - 2, 9, 8, "#ff5a1c");
        rect(x - 3, y, 13, 4, "#ff5a1c");
        rect(x - 2, y - 1, 11, 6, "#ff5a1c");
        c.globalAlpha = 1;
        rect(x, y, 7, 4, "#ff8a1c");
        rect(x + 1, y + 1, 4, 2, hot > 0.5 ? "#ffe04a" : "#ffb02c");
      }
    };

    // ---------- the miner (pickaxe) ----------
    const drawMiner = (x0: number, y0: number, t: number, busy: boolean, alpha = 1, tool: "pick" | "drill" = "pick") => {
      const k = skinRef.current;
      // (holding the drill he shakes with it, and stands a little to the left so the bit is in the middle of the shaft)
      const shakes = tool === "drill" && busy;
      const x = x0 - (tool === "drill" ? 3 : 0) + (shakes ? Math.round(Math.sin(t * 46)) : 0);
      const y = y0 - (shakes && Math.sin(t * 38) > 0 ? 1 : 0);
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
      const a = busy ? Math.sin(t * 16) * 0.9 - 0.2 : -0.9;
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
      const jit = busy ? Math.round(Math.sin(t * 40)) : 0;
      const bx = x - 11 + jit, by = y - 24;
      // the body (your skin's colours)
      rect(bx - 1, by - 1, 24, 16, "#0b0614");
      rect(bx, by, 22, 14, k.hull);
      rect(bx, by, 22, 3, k.light);
      rect(bx, by + 11, 22, 3, k.dark);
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
      for (let i = 0; i < 11; i++) {
        const w = Math.max(1, 18 - i * 1.7);
        const stripe = Math.floor(i + spin) % 3 === 0;
        rect(x - w / 2 + jit, y - 10 + i, w, 1, stripe ? "#f4f6fa" : i % 2 ? "#8a90a0" : "#b4bac8");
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
      cam += (goal - cam) * 0.045;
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
      const meX = Math.round(upright ? W / 2 : seenX + seenW * 0.08 + 21);
      const at = (worldY: number) => worldY - camY + meY;
      const ground = at(0); // where the grass is on screen
      cv.dataset.subx = String(meX * 2);
      cv.dataset.suby = String((meY - 8) * 2);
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
        for (let i = 0; i < 14; i++) rect(W * 0.72 - Math.sqrt(196 - (i - 7) * (i - 7) * 4) , ground - 44 + i * 2, Math.sqrt(196 - (i - 7) * (i - 7) * 4) * 2, 2, i % 4 === 3 ? "#ffd0a0" : "#ffe9b0");
        // far hills, then pine trees
        for (let x = 0; x < W; x += 2) {
          const h = 10 + Math.sin(x * 0.021) * 6 + Math.sin(x * 0.057 + 2) * 3;
          rect(x, ground - h, 2, h, "#5a2c5c");
        }
        for (let i = 0; i < 16; i++) {
          const tx = Math.round(rnd(i, 7) * W);
          if (Math.abs(tx - meX) < 34) continue;
          const th = 10 + Math.round(rnd(i, 9) * 9);
          rect(tx, ground - 3, 1, 3, "#2a1410");
          for (let j = 0; j < th; j += 2) rect(tx - j / 4 - 1, ground - 3 - th + j, j / 2 + 3, 2, j % 4 ? "#1c4a34" : "#246044");
        }
        // the mine's head frame: two legs, a wheel, the rope going down the shaft
        rect(meX - 15, ground - 30, 2, 30, "#3a2412");
        rect(meX + 13, ground - 30, 2, 30, "#3a2412");
        rect(meX - 16, ground - 31, 32, 2, "#5a3a1c");
        rect(meX - 9, ground - 20, 18, 1, "#5a3a1c");
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + (digging ? t * 6 : 0);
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
        if (y1 > y0) rect(0, y0, W, y1 - y0, L.base);
      });
      // the grass on top
      if (ground > -4 && ground < H) {
        rect(0, ground, W, 3, "#3c8a3c");
        for (let x = 0; x < W; x += 3) if (rnd(x, 1) > 0.5) rect(x, ground - 1 - Math.round(rnd(x, 2) * 2), 1, 2, "#56b04a");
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
          if (up !== L && r > 0.45) rect(x, y, CELL, Math.round(2 + r * 4), up.base);
          if (r < 0.2) rect(x + Math.round(r * 30) % 5, y + Math.round(r * 70) % 5, 3, 2, L.dark);
          else if (r > 0.84) rect(x + Math.round(r * 50) % 5, y + Math.round(r * 90) % 5, 2, 1, L.light);
          const r2 = rnd(gx + 91, gy + 37);
          const often = L.bits === "none" ? 0 : L.bits === "crystal" || L.bits === "magma" ? 0.045 : 0.06;
          if (r2 < often && y > ground + 6) drawBit(L.bits, x + 1, y + 1, r2 / often, t);
        }
      }

      // ---------- the LAVA at the core ----------
      const lavaY = at(CORE_AT * 3);
      if (lavaY < H + 40) {
        // its glow reaches up into the rock
        for (let i = 0; i < 60; i += 3) {
          c.globalAlpha = 0.3 * (1 - i / 60);
          rect(0, lavaY - 3 - i, W, 3, "#ff5a1c");
        }
        c.globalAlpha = 1;
        for (let x = 0; x < W; x += 2) {
          const wave = Math.sin(x * 0.08 + t * 2) * 2 + Math.sin(x * 0.19 - t * 1.4) * 1.5;
          rect(x, lavaY + wave, 2, H, "#ff6a14");
          rect(x, lavaY + wave, 2, 2, "#ffe04a");
          if (rnd(x, Math.floor(t * 2)) > 0.97) rect(x, lavaY + wave + 6 + rnd(x, 3) * 30, 2, 2, "#ffb02c");
        }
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
              c.globalAlpha = 0.18 + Math.sin(t * 5 + wy) * 0.04;
              rect(meX + half - 12, y - 4, 14, 14, "#ffd84a");
              c.globalAlpha = 1;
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
      if (digging && chips.length < 60) {
        const L = layerAt(cam);
        for (let i = 0; i < 2; i++)
          chips.push({ x: meX + (Math.random() - 0.5) * (SW - 6), y: meY - 2, vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 70, life: 0.5 + Math.random() * 0.4, col: Math.random() < 0.5 ? L.light : L.dark });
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
        rect(p.x, p.y, 2, 2, p.col);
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

      // ---------- depth lines and the layers' names ----------
      c.font = `4px ${font}, monospace`;
      c.textBaseline = "bottom";
      for (let pts = Math.ceil(topPts / 10) * 10; pts <= Math.min(CORE_AT, botPts); pts += 10) {
        if (pts <= 0) continue;
        const ly = Math.round(at(pts * 3));
        if (ly < 3 || ly > H - 1) continue;
        for (let x = Math.round(seenX) + 2; x < seenX + seenW - 2; x += 6) rect(x, ly, 2, 1, "rgba(255,255,255,0.12)");
        c.textAlign = "left";
        c.fillStyle = "rgba(255,255,255,0.34)";
        c.fillText(`-${(pts * 10).toLocaleString("en-US")} m`, seenX + 3, ly - 1);
      }
      [...MINE_LAYERS, { from: CORE_AT, name: "THE CORE" }].forEach((L, i) => {
        if (i === 0) return;
        const ly = Math.round(at(L.from * 3));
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
