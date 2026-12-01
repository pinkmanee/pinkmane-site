"use client";

// THE PUPPY PLAYGROUND: the background of Pink Ludo's 💋 look. A pack of round little pixel chihuahuas (and BOBO, the white
// poodle from PINKMANE WORLD) lives behind the board while you play, and you can play with them:
//   tap a pup               = pet it (hearts!)                tap an empty spot  = throw a bone, a cookie or a ball
//   tap the WATER FOUNTAIN  = the water runs, they drink     tap the FOOD BOWL  = fill it, they eat
//   tap the TRAMPOLINE      = they run over and bounce       tap the BUBBLE BOX = bubbles! they jump to pop them
//   the BED                 = where they nap (tap a sleeping pup to wake it up gently)
// Everything nice you do is +1 LOVE. Every 10 LOVE a new pup moves in (up to 9); every 25 LOVE they get the ZOOMIES.
// LOVE is remembered on this device. It never gets in the way of the game: taps on the board, the dice and the
// buttons still go to the game.

import { useEffect, useRef } from "react";

// ---------------------------------------------------------------- tiny pixel painter (every sprite is drawn by code)
class Pix {
  d: (string | null)[];
  constructor(public w: number, public h: number) {
    this.d = new Array(w * h).fill(null);
  }
  set(x: number, y: number, c: string | null) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
  }
  rect(x: number, y: number, w: number, h: number, c: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  ell(cx: number, cy: number, rx: number, ry: number, c: string) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.set(x, y, c);
  }
  tri(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: string) {
    const s = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) => (px - rx) * (qy - ry) - (qx - rx) * (py - ry);
    for (let y = Math.floor(Math.min(ay, by, cy)); y <= Math.ceil(Math.max(ay, by, cy)); y++)
      for (let x = Math.floor(Math.min(ax, bx, cx)); x <= Math.ceil(Math.max(ax, bx, cx)); x++) {
        const d1 = s(x, y, ax, ay, bx, by), d2 = s(x, y, bx, by, cx, cy), d3 = s(x, y, cx, cy, ax, ay);
        if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) this.set(x, y, c);
      }
  }
  outline(c: string) {
    const o = this.d.slice(), at = (x: number, y: number) => (x >= 0 && y >= 0 && x < this.w && y < this.h ? o[y * this.w + x] : null);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) this.d[y * this.w + x] = c;
  }
  canvas() {
    const cv = document.createElement("canvas");
    cv.width = this.w;
    cv.height = this.h;
    const g = cv.getContext("2d")!;
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const c = this.d[y * this.w + x];
        if (c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); }
      }
    return cv;
  }
}

type Coat = { fur: string; light: string; dark: string; edge: string; nose: string; bobo?: boolean };
const COATS: Coat[] = [
  { fur: "#e9a25c", light: "#fbe3bd", dark: "#b9713a", edge: "#4a2410", nose: "#2a1208" }, // the classic: tan with a cream chest
  { fur: "#fff0d8", light: "#ffffff", dark: "#e3c79e", edge: "#7a5a3a", nose: "#2a1208" }, // cream
  { fur: "#96603c", light: "#e9c79c", dark: "#5e3820", edge: "#2e160a", nose: "#160a04" }, // chocolate
  { fur: "#3a3038", light: "#e0a868", dark: "#1c161c", edge: "#0c080c", nose: "#000000" }, // black and tan
  { fur: "#ffc9df", light: "#fff0f6", dark: "#ee8fb8", edge: "#8a2c5c", nose: "#4a1030" }, // strawberry (it's a glam world)
];
const BOBO: Coat = { fur: "#fffaf0", light: "#ffffff", dark: "#e9dcc4", edge: "#8a7a62", nose: "#7a4a2a", bobo: true };
const BOWS = ["#ff4fb8", "#7df9ff", "#ffd84a", "#c59bff", "#aaff9e"];
const NAMES = ["COCO", "PEANUT", "BELLA", "TACO", "LOLA", "CHICO", "MIMI", "NACHO", "PRINCESS"];
type Pose = "walk" | "sit" | "happy" | "jump" | "drink" | "sleep";
const SW = 38, SH = 34, FX = 18, FY = 31; // sprite size, and where its feet are

// one frame of a CHIHUAHUA, the classic look: a lean little body on long thin legs, a deep cream chest, the tail curled up
// over the back, an apple head with enormous ears and big dark eyes
function chiSprite(c: Coat, bow: string, pose: Pose, f: number) {
  const P = new Pix(SW, SH);
  const sleep = pose === "sleep", sit = pose === "sit" || pose === "happy", drink = pose === "drink", jump = pose === "jump";
  const bob = pose === "walk" && f % 2 ? -1 : 0;
  let hx = 27, hy = 10 + bob;
  const by = 19 + bob;
  if (drink) { hx = 30; hy = 21; }
  if (sleep) { hx = 27; hy = 25; }
  const ink = "#1a0a12";
  if (sleep) {
    P.ell(16, 27, 10, 4.2, c.fur); P.ell(14, 29, 7, 1.6, c.dark); P.ell(8, 25, 2, 3, c.fur); P.set(8, 22, c.light);
  } else {
    // the tail, up and curled over the back (the tip is cream)
    const wag = f % 2;
    P.rect(8, by - 8, 2, 7, c.fur); P.rect(9 + wag, by - 10, 2, 2, c.fur); P.rect(11 + wag, by - 11, 2, 2, c.light);
    // far legs (darker), then the near ones
    const lift = (i: number) => pose === "walk" && ((f % 4 === 1 && (i === 0 || i === 3)) || (f % 4 === 3 && (i === 1 || i === 2)));
    const leg = (x: number, i: number, col: string) => {
      const top = by + 3;
      if (sit && i < 2) return;
      if (jump) { const dx = i < 2 ? -3 : 3; P.rect(x + dx, top - 1, 2, 4, col); P.rect(x + dx * 2, top + 2, 2, 3, col); P.rect(x + dx * 2, top + 5, 3, 1, c.light); return; }
      const up = lift(i) ? 2 : 0, fw = lift(i) ? 1 : 0;
      P.rect(x + fw, top, 2, FY - top - up, col);
      P.rect(x + fw, FY - 1 - up, 3, 1, c.light); // the paw
    };
    leg(13, 1, c.dark); leg(25, 3, c.dark);
    // the body: a deep chest in front, a tucked waist behind
    if (sit) { P.ell(15, 24, 6, 6, c.fur); P.ell(11, 29, 5, 2, c.fur); P.rect(8, 30, 5, 1, c.light); P.ell(21, 20, 4.5, 5.5, c.fur); P.ell(22, 22, 2.6, 4, c.light); }
    else { P.ell(15, by, 6.5, 3.8, c.fur); P.ell(11, by + 1, 3.4, 4.2, c.fur); P.ell(22, by + 1, 4.6, 5.2, c.fur); P.rect(13, by + 3, 7, 1, c.dark); P.ell(23.5, by + 3, 2.6, 3.6, c.light); }
    leg(10, 0, c.fur); leg(22, 2, c.fur);
    // the neck and the collar
    if (!drink) { P.rect(22, hy + 4, 5, by - hy - 5, c.fur); P.rect(22, hy + 6, 5, 2, bow); P.set(24, hy + 8, "#ffd84a"); }
    else P.rect(24, by - 2, 5, 4, c.fur);
  }
  // the far ear, the head, the near ear (huge, pink inside)
  P.tri(hx + 1, hy - 4, hx + 8, hy - 11, hx + 6, hy - 1, c.dark);
  P.tri(hx + 3, hy - 4, hx + 7, hy - 8, hx + 5, hy - 2, "#f7a8c4");
  P.ell(hx, hy, 6.2, 5.6, c.fur);
  P.tri(hx - 6, hy - 1, hx - 9, hy - 12, hx, hy - 5, c.fur);
  P.tri(hx - 5, hy - 3, hx - 7, hy - 9, hx - 2, hy - 5, "#f7a8c4");
  // the cream mask: muzzle, a stripe up the forehead, dots over the eyes
  P.ell(hx + 4.5, hy + 2.5, 3.2, 2.4, c.light);
  P.rect(hx + 1, hy - 5, 1, 3, c.light);
  P.rect(hx + 6, hy + 1, 2, 2, ink); // nose
  const closed = pose === "happy" || sleep || (pose === "sit" && f % 8 === 7);
  for (const [ex, w] of [[hx - 3, 3], [hx + 3, 2]] as [number, number][]) {
    if (closed) { for (let i = 0; i < w; i++) P.set(ex + i, hy - (i === 1 && !sleep ? 2 : 1), ink); }
    else { P.rect(ex, hy - 3, w, 3, ink); P.set(ex, hy - 3, "#ffffff"); P.set(ex + w - 1, hy - 1, "#6a5a7a"); P.set(ex + (w > 2 ? 1 : 0), hy - 4, c.light); }
  }
  if (pose === "happy" || jump) P.rect(hx + 3, hy + 5, 2, 2, "#ff5f9e"); // tongue
  P.outline(c.edge);
  return P.canvas();
}

// one frame of BOBO: a round fluffy poodle with floppy ears and big shiny eyes
function pupSprite(c: Coat, bow: string, pose: Pose, f: number) {
  if (!c.bobo) return chiSprite(c, bow, pose, f);
  const P = new Pix(SW, SH);
  const sleep = pose === "sleep", sit = pose === "sit" || pose === "happy", drink = pose === "drink", jump = pose === "jump";
  const bob = pose === "walk" && f % 2 ? -1 : 0;
  let hx = 25, hy = 12 + bob, by = 21 + bob;
  if (sit) hy = 11;
  if (drink) { hx = 27; hy = 20; }
  if (sleep) { hx = 26; hy = 25; by = 26; }
  // tail
  const wag = f % 2;
  if (c.bobo) P.ell(7 - wag, sleep ? 23 : by - 6, 2.6, 2.6, c.fur);
  else if (!sleep) { P.ell(8, by - 4, 1.6, 2.2, c.fur); P.ell(7 - wag, by - 7, 1.5, 1.8, c.fur); } // a short curly tail
  // legs
  if (!sleep) {
    const legs = jump ? [[9, 1, -2], [12, 2, -2], [21, 2, 2], [24, 1, 2]] : [[11, 0, 0], [14, 0, 0], [20, 0, 0], [23, 0, 0]];
    legs.forEach(([lx, up, dx], i) => {
      let len = 6 - up, x = lx + dx;
      if (pose === "walk" && ((f % 4 === 1 && (i === 0 || i === 3)) || (f % 4 === 3 && (i === 1 || i === 2)))) { len -= 2; x += 1; }
      if (sit && i < 2) { P.ell(11, 29, 4, 2, c.fur); return; }
      P.rect(x, FY - len - (jump ? 2 : 0), 3, len, i % 2 ? c.fur : c.dark);
      P.rect(x, FY - 1 - (jump ? 2 : 0), 3, 1, c.light); // little white socks
    });
  }
  // body
  if (sleep) P.ell(16, by, 10, 4.6, c.fur);
  else if (sit) { P.ell(15, 23, 7, 6.5, c.fur); P.ell(18, 24, 4, 4.5, c.light); }
  else { P.ell(17, by + 1, 8.4, 5.4, c.fur); P.ell(19, by + 3, 5.5, 3, c.light); }
  if (c.bobo && !sleep) for (const [x, y] of [[12, by - 2], [16, by - 4], [20, by - 3], [14, by + 1], [22, by]]) P.set(x, y, c.dark); // curls
  // collar
  if (!sleep) P.rect(hx - 6, Math.min(hy + 6, by - 3), 5, 2, bow);
  // ears behind the head
  if (c.bobo) { P.ell(hx - 8.5, hy + 3, 3, 5.5, c.dark); }
  else {
    P.tri(hx - 9, hy, hx - 10, hy - 10, hx - 1, hy - 6, c.dark);
    P.ell(hx - 8, hy - 9, 1.6, 1.6, c.dark);
    P.tri(hx - 7, hy - 2, hx - 8, hy - 8, hx - 3, hy - 5, "#ffb3d1");
  }
  // the big round head
  P.ell(hx, hy, 8.8, 7.8, c.fur);
  if (c.bobo) { P.ell(hx, hy - 6, 6, 3.2, c.fur); P.ell(hx + 8, hy + 3, 2.6, 5.2, c.dark); for (const [x, y] of [[hx - 3, hy - 6], [hx + 2, hy - 7], [hx - 1, hy - 4]]) P.set(x, y, c.dark); }
  else {
    P.tri(hx + 1, hy - 6, hx + 10, hy - 10, hx + 9, hy, c.fur);
    P.ell(hx + 8.5, hy - 9, 1.6, 1.6, c.fur);
    P.tri(hx + 4, hy - 5, hx + 8, hy - 8, hx + 7, hy - 2, "#ffb3d1");
    P.rect(hx - 2, hy - 7, 2, 3, c.light); // the stripe up the forehead
  }
  // muzzle and nose
  P.ell(hx + 3, hy + 4.5, 3.6, 2.4, c.light);
  P.rect(hx + 4, hy + 3, 2, 2, c.nose);
  // eyes: huge and shiny (closed and smiling when happy or asleep)
  const closed = pose === "happy" || sleep || (pose === "sit" && f % 8 === 7);
  for (const ex of [hx - 6, hx + 1]) {
    if (closed) { P.set(ex, hy, "#1a0a12"); P.set(ex + 1, sleep ? hy + 1 : hy - 1, "#1a0a12"); P.set(ex + 2, sleep ? hy + 1 : hy - 1, "#1a0a12"); P.set(ex + 3, hy, "#1a0a12"); }
    else { P.rect(ex, hy - 3, 4, 5, "#1a0a12"); P.set(ex, hy - 3, c.fur); P.set(ex + 3, hy - 3, c.fur); P.set(ex, hy + 1, c.fur); P.set(ex + 3, hy + 1, c.fur); P.rect(ex + 1, hy - 3, 2, 2, "#ffffff"); P.set(ex + 2, hy, "#8a7aa8"); }
  }
  P.rect(hx - 7, hy + 3, 2, 1, "#ff8fb8"); // rosy cheeks
  P.rect(hx + 6, hy + 3, 2, 1, "#ff8fb8");
  if (pose === "happy" || jump) P.rect(hx + 3, hy + 6, 2, 2, "#ff5f9e"); // tongue
  if (!c.bobo && !sleep) { P.rect(hx - 4, hy - 9, 2, 2, bow); P.rect(hx - 1, hy - 9, 2, 2, bow); P.set(hx - 2, hy - 8, "#ffffff"); } // a bow
  P.outline(c.edge);
  return P.canvas();
}

// the playground things
type Kind = "water" | "bowl" | "tramp" | "bed" | "bubbles" | "tunnel" | "bridge" | "slide" | "hoop";
type Thing = { kind: Kind; x: number; y: number; on: number; food: number };
const RIDES: Partial<Record<Kind, { secs: number; word: string }>> = { tunnel: { secs: 2.4, word: "PEEKABOO!" }, bridge: { secs: 2.2, word: "TA-DA!" }, slide: { secs: 2.8, word: "WHEE!" }, hoop: { secs: 1.2, word: "HOP!" } };
// where a pup is on a ride: u goes 0 -> 1. dx = sideways from the middle (in pixels of the sprite), z = how high, hid = out of sight
function rideAt(kind: Kind, u: number, dir: number) {
  if (kind === "tunnel") return { dx: (-23 + 46 * u) * dir, z: 0, hid: u > 0.2 && u < 0.8 };
  if (kind === "bridge") return { dx: (-22 + 44 * u) * dir, z: Math.sin(u * Math.PI) * 11, hid: false };
  if (kind === "hoop") return { dx: (-16 + 32 * u) * dir, z: Math.sin(u * Math.PI) * 15, hid: false };
  if (u < 0.45) return { dx: -15, z: (u / 0.45) * 19, hid: false }; // the slide: up the ladder...
  const v = (u - 0.45) / 0.55;
  return { dx: -15 + v * 33, z: Math.pow(1 - v, 1.4) * 19, hid: false }; // ...and down
}
function thingSprite(kind: Kind, state: number) {
  const P = new Pix(kind === "tunnel" || kind === "bridge" || kind === "slide" ? 50 : 34, kind === "slide" || kind === "hoop" ? 34 : 26);
  if (kind === "tunnel") { for (let i = 0; i < 9; i++) P.ell(7 + i * 4.5, 15, 4, 9, ["#ff4fb8", "#ffd84a", "#3ce8f0", "#c59bff"][i % 4]); P.ell(5, 15, 3.4, 8, "#2a0a3a"); P.ell(45, 15, 3.4, 8, "#2a0a3a"); P.ell(45, 15, 2, 6, "#120418"); P.ell(5, 15, 2, 6, "#120418"); }
  if (kind === "bridge") { for (let x = 3; x < 47; x++) { const a = (x - 3) / 43, y = 21 - Math.sin(a * Math.PI) * 11; P.rect(x, Math.round(y), 1, 3, x % 4 < 2 ? "#ffd6f1" : "#ff8ce0"); if (x % 7 === 3) P.rect(x, Math.round(y) - 6, 1, 6, "#c59bff"); P.set(x, Math.round(y) - 6, "#ffd84a"); } for (const x of [3, 4, 45, 46]) P.rect(x, 20, 1, 4, "#c59bff"); }
  if (kind === "slide") { P.rect(8, 10, 2, 22, "#c59bff"); P.rect(13, 10, 2, 22, "#c59bff"); for (let y = 13; y < 31; y += 4) P.rect(9, y, 5, 1, "#ffd6f1"); P.rect(7, 9, 10, 2, "#ff4fb8"); for (let i = 0; i < 30; i++) { const v = i / 29, y = 11 + (1 - Math.pow(1 - v, 1.4)) * 19; P.rect(15 + i, Math.round(y), 1, 3, "#ffd84a"); P.set(15 + i, Math.round(y) - 1, "#fff3a8"); } P.rect(43, 30, 5, 2, "#ffd84a"); }
  if (kind === "hoop") { P.rect(16, 22, 2, 10, "#c59bff"); P.rect(11, 31, 12, 2, "#c59bff"); P.ell(17, 12, 8, 10, "#ff4fb8"); P.ell(17, 12, 6, 8, null as unknown as string); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; P.set(17 + Math.cos(a) * 7, 12 + Math.sin(a) * 9, "#ffd84a"); } }
  if (kind === "water") { P.ell(17, 21, 13, 4, "#c9a0e8"); P.ell(17, 20, 11, 3, state ? "#7df9ff" : "#8a6aa8"); P.rect(15, 8, 4, 12, "#e8d0ff"); P.ell(17, 8, 5, 2.4, "#ffd6f1"); P.ell(17, 7, 3.4, 1.4, state ? "#7df9ff" : "#8a6aa8"); }
  if (kind === "bowl") { P.ell(17, 21, 11, 4, "#ff4fb8"); P.rect(7, 17, 21, 4, "#ff4fb8"); P.ell(17, 17, 10, 3, "#7a0f52"); if (state) { P.ell(17, 16, 8 * (0.5 + state / 6), 2 + state, "#a8683a"); for (let i = 0; i < 5; i++) P.set(11 + i * 3, 15 - (i % 2), "#d99a5a"); } P.rect(13, 21, 8, 2, "#ffd6f1"); }
  if (kind === "tramp") { for (const x of [5, 27]) P.rect(x, 16, 2, 8, "#5a4a8a"); P.ell(17, 15, 15, 5, "#c59bff"); P.ell(17, 14 + state, 12, 3.4, "#3ce8f0"); P.ell(17, 14 + state, 7, 1.6, "#bff8ff"); }
  if (kind === "bed") { P.ell(17, 19, 15, 6, "#ff8ce0"); P.ell(17, 18, 11, 3.6, "#fff0f8"); P.ell(8, 15, 4, 3, "#ff4fb8"); }
  if (kind === "bubbles") { P.rect(9, 12, 16, 11, "#3ce8f0"); P.rect(11, 14, 12, 4, "#bff8ff"); P.rect(14, 7, 6, 5, "#c59bff"); P.ell(17, 6, 4.5, 2, "#ffd6f1"); P.rect(11, 23, 3, 2, "#5a4a8a"); P.rect(20, 23, 3, 2, "#5a4a8a"); }
  P.outline("#3a1040");
  return P.canvas();
}
function treatSprite(kind: number) {
  const P = new Pix(11, 9);
  if (kind === 0) { P.rect(3, 3, 5, 3, "#fff6e8"); for (const [x, y] of [[2, 2], [2, 6], [8, 2], [8, 6]]) P.ell(x, y, 1.2, 1.2, "#fff6e8"); }
  if (kind === 1) { P.ell(5, 4, 3.6, 3.2, "#c98444"); P.set(4, 3, "#5e3820"); P.set(6, 5, "#5e3820"); P.set(6, 2, "#5e3820"); }
  if (kind === 2) { P.ell(5, 4, 3.4, 3.4, "#d8ff5a"); P.set(3, 3, "#ffffff"); P.set(6, 5, "#9fd63a"); P.set(7, 4, "#9fd63a"); }
  P.outline("#3a1040");
  return P.canvas();
}

type Pup = { x: number; y: number; z: number; vz: number; tx: number; ty: number; dir: number; coat: Coat; bow: string; walk: number; wait: number; happy: number; sit: boolean; name: string; goal: Thing | null; act: "" | "drink" | "eat" | "bounce" | "nap" | "ride"; actT: number; hops: number; u: number; rdir: number; hid: boolean; asked: boolean; shiver: number };
type Treat = { x: number; y: number; z: number; vz: number; t: number; kind: number; gone: boolean };
type Pop = { x: number; y: number; t: number; text: string };
type Bub = { x: number; y: number; vx: number; vy: number; t: number; r: number };
const KEY = "pinkludo-pups";

export default function ChiPlayground({ font }: { font: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    let love = 0;
    try {
      love = Math.max(0, Math.floor(Number(localStorage.getItem(KEY)) || 0));
    } catch {}
    const pups: Pup[] = [], treats: Treat[] = [], pops: Pop[] = [], bubs: Bub[] = [], things: Thing[] = [];
    let W = 0, H = 0, raf = 0, last = performance.now(), T = 0, dead = false, banner = "", bannerT = 0, hintT = 9, zoom = 0, PXS = 3;
    const cache = new Map<string, HTMLCanvasElement>();
    const sprite = (p: Pup, pose: Pose, f: number) => {
      const k = `${p.name}|${pose}|${f}`;
      let s = cache.get(k);
      if (!s) cache.set(k, (s = pupSprite(p.coat, p.bow, pose, f)));
      return s;
    };
    const thingPic = (k: string, st: number) => { const key = `${k}|${st}`; let s = cache.get(key); if (!s) cache.set(key, (s = thingSprite(k as Kind, st))); return s; };
    const treatPic = [0, 1, 2].map(treatSprite);

    // where the pups shouldn't stand: under the game (they'd be hidden). The playground things go around it.
    let hide = { x0: 0, y0: 0, x1: 0, y1: 0 }, hideKey = "";
    const inHide = (x: number, y: number) => x > hide.x0 && x < hide.x1 && y > hide.y0 && y < hide.y1;
    const measure = () => {
      const b = document.querySelector(".pl-stage, .pl-panel")?.getBoundingClientRect();
      hide = b ? { x0: b.left - 14, y0: b.top - 14, x1: b.right + 14, y1: b.bottom + 14 } : { x0: 0, y0: 0, x1: 0, y1: 0 };
      const key = [W, H, Math.round(hide.x0), Math.round(hide.y1)].join(",");
      if (key === hideKey) return;
      hideKey = key;
      // lay the playground out, as much of it as there's room for: at the sides when there's space there, otherwise
      // in the strip under the game. (What doesn't fit stays in the shed.)
      const kinds: Kind[] = ["water", "bowl", "tunnel", "tramp", "bridge", "slide", "bed", "bubbles", "hoop"];
      const spots: [number, number][] = [], gx = 56 * PXS, gy = 40 * PXS;
      if (hide.x0 > 60 * PXS) {
        const rows = Math.max(1, Math.floor((H - 110) / gy)), cols = Math.max(1, Math.floor((hide.x0 - 10) / gx));
        for (let r = 0; r < rows; r++) for (const side of [0, 1]) for (let c = 0; c < cols; c++) { const x0 = side ? hide.x1 : 0, w = side ? W - hide.x1 : hide.x0; spots.push([x0 + (w * (c + 0.5)) / cols, 110 + gy * 0.6 + ((H - 150) * r) / rows]); }
      } else {
        const band = H - hide.y1, rows = Math.max(1, Math.floor((band - 20) / gy)), cols = Math.max(2, Math.floor(W / gx));
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) spots.push([(W * (c + 0.5)) / cols + (r % 2 ? gx * 0.2 : 0), band > 150 ? hide.y1 + gy * 0.9 + ((band - 40) * r) / rows : H - 46]);
      }
      kinds.forEach((k, i) => { let t = things.find((o) => o.kind === k); if (!t) things.push((t = { kind: k, x: 0, y: 0, on: 0, food: 0 })); if (i < spots.length) { t.x = spots[i][0]; t.y = spots[i][1]; } else { t.x = -9999; t.y = -9999; } });
    };
    const spot = (): [number, number] => {
      for (let i = 0; i < 14; i++) {
        const x = 30 + Math.random() * (W - 60), y = 80 + Math.random() * (H - 120);
        if (!inHide(x, y)) return [x, y];
      }
      return [30 + Math.random() * (W - 60), H - 40 - Math.random() * 40];
    };
    const addPup = (fromEdge: boolean) => {
      const [x, y] = spot(), i = pups.length, bobo = i === 0;
      pups.push({ x: fromEdge ? -50 : x, y, z: 0, vz: 0, tx: x, ty: y, dir: 1, coat: bobo ? BOBO : COATS[(i - 1) % COATS.length], bow: bobo ? "#ff4fb8" : BOWS[(i * 2) % BOWS.length], walk: Math.random() * 6, wait: Math.random() * 3, happy: 0, sit: false, name: bobo ? "BOBO" : NAMES[(i - 1) % NAMES.length], goal: null, act: "", actT: 0, hops: 0, u: 0, rdir: 1, hid: false, asked: false, shiver: 0 });
    };
    const wanted = () => Math.min(9, 5 + Math.floor(love / 10)); // (BOBO + 4 chihuahuas to start)
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      PXS = Math.min(W, H) < 560 ? 2 : 3;
      cv.width = Math.floor(W * dpr);
      cv.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      measure();
    };
    size();
    while (pups.length < wanted()) addPup(false);
    const addLove = (x: number, y: number, text: string) => {
      love++;
      try {
        localStorage.setItem(KEY, String(love));
      } catch {}
      pops.push({ x, y, t: 0, text });
      if (pups.length < wanted()) { addPup(true); banner = `${pups[pups.length - 1].name} MOVED IN!`; bannerT = 3.5; }
      else if (love % 25 === 0) { zoom = 5; banner = "ZOOMIES!!!"; bannerT = 3; }
    };
    const free = (p: Pup) => !p.goal && !p.act;
    const send = (t: Thing, n: number) => {
      const list = pups.filter(free).sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y)).slice(0, n);
      list.forEach((p, i) => { p.goal = t; p.asked = true; p.sit = false; p.wait = 0; if (RIDES[t.kind]) { p.rdir = t.kind === "slide" || p.x < t.x ? 1 : -1; p.tx = t.x + rideAt(t.kind, 0, p.rdir).dx * PXS - p.rdir * i * 14 * PXS; p.ty = t.y; return; } p.tx = t.kind === "tramp" || t.kind === "bed" ? t.x + (i - (list.length - 1) / 2) * 5 * PXS : t.x + (i === 0 ? -1 : i === 1 ? 1 : 0) * 19 * PXS; p.ty = t.y + (t.kind === "tramp" ? -2 : i === 2 ? 9 * PXS : 3); });
    };

    // taps: a pup = pet, a playground thing = use it, a bubble = pop, an empty spot = a treat. (Taps on the game never get here.)
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t || t.closest("button, a, input, textarea, select, .pl-board, .pl-panel, .pl-chat, .pl-plate, .pl-dice, .pl-over")) return;
      const x = e.clientX, y = e.clientY, s = PXS;
      measure();
      if (inHide(x, y)) return; // (that's the game's own space)
      hintT = 0;
      for (let i = bubs.length - 1; i >= 0; i--) if (Math.hypot(bubs[i].x - x, bubs[i].y - y) < bubs[i].r + 12) { pops.push({ x: bubs[i].x, y: bubs[i].y, t: 0, text: "POP!" }); bubs.splice(i, 1); return; }
      let hit: Pup | null = null;
      for (const p of pups) if (!p.hid && p.act !== "ride" && Math.hypot(p.x - x, p.y - p.z - 12 * s - y) < 15 * s && (!hit || p.y > hit.y)) hit = p;
      if (hit) {
        hit.happy = 1.6; hit.sit = true; hit.wait = 1.8; hit.goal = null; hit.act = ""; hit.vz = 150;
        addLove(hit.x, hit.y - 34 * s, `${hit.name} 💗`);
        return;
      }
      const th = things.find((k) => Math.abs(k.x - x) < (RIDES[k.kind] && k.kind !== "hoop" ? 25 : 17) * s && y > k.y - 30 * s && y < k.y + 8 * s);
      if (th) {
        if (th.kind === "water") { th.on = 9; send(th, 3); }
        if (th.kind === "bowl") { if (th.food <= 0) th.food = 3; send(th, 3); }
        if (th.kind === "tramp") { th.on = 0.3; send(th, 2); }
        if (th.kind === "bed") send(th, 1);
        if (RIDES[th.kind]) send(th, 2);
        if (th.kind === "bubbles") { th.on = 1.6; for (let i = 0; i < 9; i++) bubs.push({ x: th.x + (Math.random() - 0.5) * 20, y: th.y - 20 * s, vx: (Math.random() - 0.5) * 70, vy: -30 - Math.random() * 50, t: -i * 0.15, r: (3 + Math.random() * 3) * s }); }
        return;
      }
      if (treats.filter((k) => !k.gone).length >= 6) return;
      treats.push({ x, y, z: 260, vz: 0, t: 0, kind: Math.floor(Math.random() * 3), gone: false });
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("resize", size);
    const mt = window.setInterval(measure, 1500);

    const frame = (now: number) => {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      T += dt;
      const s = PXS;
      zoom = Math.max(0, zoom - dt);
      ctx.clearRect(0, 0, W, H);

      for (const k of treats) {
        if (k.gone) continue;
        k.t += dt; k.vz -= 900 * dt; k.z += k.vz * dt;
        if (k.z < 0) { k.z = 0; k.vz = k.vz < -120 ? -k.vz * 0.45 : 0; }
        if (k.t > 14) k.gone = true;
      }
      for (const t of things) t.on = Math.max(0, t.on - dt);
      for (let i = bubs.length - 1; i >= 0; i--) { const b = bubs[i]; b.t += dt; if (b.t < 0) continue; b.x += (b.vx + Math.sin(T * 2 + i) * 20) * dt; b.y += b.vy * dt; b.vy += 6 * dt; b.vx *= 1 - dt * 0.6; if (b.t > 9 || b.y < -20) bubs.splice(i, 1); }

      for (const p of pups) {
        p.happy = Math.max(0, p.happy - dt);
        // up in the air?
        if (p.act !== "ride" && (p.z > 0 || p.vz > 0)) { p.vz -= 900 * dt; p.z += p.vz * dt; if (p.z <= 0) { p.z = 0; p.vz = 0; if (p.act === "bounce" && p.hops > 0) { p.hops--; p.vz = 330; if (p.goal) p.goal.on = 0.25; } else if (p.act === "bounce") { p.act = ""; p.goal = null; addLove(p.x, p.y - 34 * s, "WHEE!"); [p.tx, p.ty] = spot(); } } }
        // a treat beats everything
        let best = -1, bd = 1e9;
        treats.forEach((k, i) => { if (!k.gone) { const d = Math.hypot(k.x - p.x, k.y - p.y); if (d < bd) { bd = d; best = i; } } });
        let speed = (zoom > 0 ? 210 : 46) * (s / 3 + 0.4);
        if (best >= 0 && p.act !== "bounce") {
          p.goal = null; p.act = ""; p.tx = treats[best].x; p.ty = treats[best].y; p.sit = false; speed = 200 * (s / 3 + 0.4);
          if (bd < 8 * s && treats[best].z < 12) { treats[best].gone = true; p.happy = 1.4; p.vz = 160; addLove(p.x, p.y - 34 * s, "YUM!"); }
        } else if (p.act === "drink" || p.act === "eat" || p.act === "nap") {
          p.actT -= dt;
          if (p.act === "drink" && p.goal && p.goal.on <= 0) p.actT = Math.min(p.actT, 0.2);
          if (p.actT <= 0) { if (p.act !== "nap") addLove(p.x, p.y - 34 * s, p.act === "drink" ? "💧" : "YUM!"); p.act = ""; p.goal = null; p.happy = 1; p.wait = 0.8; p.sit = true; }
        } else if (p.act === "ride" && p.goal) {
          const g = p.goal, rd = RIDES[g.kind]!;
          p.u += dt / rd.secs;
          const at = rideAt(g.kind, Math.min(1, p.u), p.rdir);
          p.x = g.x + at.dx * s; p.y = g.y; p.z = at.z * s; p.hid = at.hid; p.dir = p.rdir; p.walk += dt * 1.6;
          if (p.u >= 1) { p.act = ""; p.goal = null; p.z = 0; p.hid = false; p.happy = 0.9; if (p.asked) addLove(p.x, p.y - 34 * s, rd.word); p.asked = false; p.tx = p.x + p.rdir * 26 * s; p.ty = p.y + 8; p.wait = 0; }
        } else if (p.goal) {
          speed = 150 * (s / 3 + 0.4);
          if (Math.hypot(p.tx - p.x, p.ty - p.y) < 5) {
            const g = p.goal;
            p.dir = g.x >= p.x ? 1 : -1;
            if (RIDES[g.kind]) { p.act = "ride"; p.u = 0; continue; }
            if (g.kind === "water") { if (g.on > 0) { p.act = "drink"; p.actT = 2.4; } else p.goal = null; }
            else if (g.kind === "bowl") { if (g.food > 0) { g.food--; p.act = "eat"; p.actT = 2.2; } else p.goal = null; }
            else if (g.kind === "tramp") { p.act = "bounce"; p.hops = 3; p.vz = 330; g.on = 0.25; }
            else if (g.kind === "bed") { p.act = "nap"; p.actT = 6 + Math.random() * 5; }
            else p.goal = null;
          }
        } else if (p.wait > 0 && zoom <= 0) {
          p.wait -= dt;
          if (p.wait <= 0) {
            p.sit = false;
            const r = Math.random(), tr = things.find((t) => t.kind === "tramp"), bed = things.find((t) => t.kind === "bed");
            const rides = things.filter((t) => RIDES[t.kind] && t.x > -999 && !pups.some((o) => o.goal === t));
            p.asked = false;
            if (r < 0.34 && rides.length) { const g = rides[Math.floor(Math.random() * rides.length)]; p.goal = g; p.rdir = g.kind === "slide" || p.x < g.x ? 1 : -1; p.tx = g.x + rideAt(g.kind, 0, p.rdir).dx * s; p.ty = g.y; } // off to the playground by itself
            else if (r < 0.44 && tr && tr.x > -999 && !pups.some((o) => o.goal === tr)) { p.goal = tr; p.tx = tr.x; p.ty = tr.y - 2; }       // "I'm going to jump!"
            else if (r < 0.52 && bed && bed.x > -999 && !pups.some((o) => o.goal === bed)) { p.goal = bed; p.tx = bed.x; p.ty = bed.y + 2; } // nap time
            else [p.tx, p.ty] = spot();
          }
        }
        // bubbles overhead: jump for them
        if (p.z === 0 && p.act !== "nap") for (let i = bubs.length - 1; i >= 0; i--) { const b = bubs[i]; if (b.t > 0 && Math.abs(b.x - p.x) < 16 * s && p.y - b.y > 0 && p.y - b.y < 60 * s) { p.vz = 300; break; } }
        if (p.z > 6) for (let i = bubs.length - 1; i >= 0; i--) { const b = bubs[i]; if (Math.hypot(b.x - p.x, b.y - (p.y - p.z - 18 * s)) < 12 * s) { bubs.splice(i, 1); addLove(b.x, b.y, "POP!"); p.happy = 1; } }
        // (they don't stand on top of each other)
        if (!p.act && !p.goal) for (const o of pups) if (o !== p && !o.act) { const ox = p.x - o.x, oy = p.y - o.y; if (Math.abs(ox) < 20 * s && Math.abs(oy) < 7 * s) { p.x += (ox >= 0 ? 1 : -1) * 26 * dt * s; p.y += (oy >= 0 ? 1 : -1) * 12 * dt * s; } }
        // walk
        const dx = p.tx - p.x, dy = p.ty - p.y, dl = Math.hypot(dx, dy), busy = p.act === "drink" || p.act === "eat" || p.act === "nap" || p.act === "bounce" || p.act === "ride";
        p.shiver = Math.max(0, p.shiver - dt); // (chihuahuas tremble a little when they stand still)
        if (!p.coat.bobo && !busy && dl <= 3 && p.shiver <= 0 && Math.random() < dt * 0.25) p.shiver = 0.9;
        if (dl > 3 && !busy && !(p.sit && best < 0 && !p.goal)) {
          p.x += (dx / dl) * Math.min(dl, speed * dt);
          p.y += (dy / dl) * Math.min(dl, speed * dt * 0.8);
          if (Math.abs(dx) > 2) p.dir = dx > 0 ? 1 : -1;
          p.walk += dt * (speed > 100 ? 2.6 : 1);
          if (zoom > 0 && p.z === 0 && Math.random() < dt * 2) p.vz = 220;
        } else if (!busy && best < 0 && !p.goal && p.wait <= 0) {
          if (zoom > 0) [p.tx, p.ty] = spot();
          else { p.wait = 1.5 + Math.random() * 4; p.sit = Math.random() < 0.45; if (Math.random() < 0.25) p.vz = 190; } // (a happy little hop)
        }
      }

      // draw everything, far things first
      type D = { y: number; draw: () => void };
      const list: D[] = [];
      for (const t of things) list.push({ y: t.y, draw: () => {
        const st = t.kind === "water" ? (t.on > 0 ? 1 : 0) : t.kind === "bowl" ? t.food : t.kind === "tramp" ? (t.on > 0.12 ? 2 : 0) : 0;
        const pic = thingPic(t.kind, st), w = pic.width * s, h = pic.height * s;
        if (t.x < -999) return;
        ctx.drawImage(pic, Math.round(t.x - w / 2), Math.round(t.y - h + (RIDES[t.kind] ? 2 : 4) * s), w, h);
        if (t.kind === "water" && t.on > 0) { ctx.fillStyle = "#bff8ff"; for (let i = 0; i < 6; i++) { const a = ((T * 2.2 + i / 6) % 1); for (const sd of [-1, 1]) ctx.fillRect(Math.round(t.x + sd * a * 9 * s - s / 2), Math.round(t.y - 16 * s - Math.sin(a * Math.PI) * 7 * s + a * 12 * s), s, s); } }
        if (t.kind === "bubbles" && t.on > 0) { ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(t.x - s), Math.round(t.y - 22 * s - (1.6 - t.on) * 6 * s), 2 * s, 2 * s); }
      } });
      for (const k of treats) if (!k.gone) list.push({ y: k.y, draw: () => {
        ctx.fillStyle = "rgba(40, 0, 60, 0.25)"; ctx.beginPath(); ctx.ellipse(k.x, k.y + 2, 5 * s, 1.6 * s, 0, 0, Math.PI * 2); ctx.fill();
        const pic = treatPic[k.kind]; ctx.drawImage(pic, Math.round(k.x - 5.5 * s), Math.round(k.y - 8 * s - k.z * 0.5), 11 * s, 9 * s);
      } });
      for (const p of pups) list.push({ y: p.y + (p.act === "nap" || p.act === "bounce" || p.act === "ride" ? 6 : 0), draw: () => {
        if (p.hid) return; // (inside the tunnel)
        const moving = Math.hypot(p.tx - p.x, p.ty - p.y) > 3 && !p.act && !(p.sit && !p.goal);
        const pose: Pose = p.act === "ride" ? (p.goal && p.goal.kind === "hoop" ? "jump" : p.goal && p.goal.kind === "slide" && p.u > 0.45 ? "sit" : "walk") : p.act === "nap" ? "sleep" : p.act === "drink" || p.act === "eat" ? "drink" : p.z > 3 ? "jump" : p.happy > 0 ? "happy" : moving ? "walk" : p.sit ? "sit" : "walk";
        const f = pose === "walk" ? (moving || p.act === "ride" ? Math.floor(p.walk * 9) % 4 : Math.floor(T * 2 + p.walk) % 2 ? 0 : 2) : pose === "sit" ? Math.floor(T * 2.5 + p.walk * 3) % 8 : pose === "drink" ? 0 : Math.floor(T * 8) % 2;
        const pic = sprite(p, pose, f), nod = pose === "drink" ? Math.round(Math.sin(T * 14)) * s : 0;
        if (pose !== "sleep") { ctx.fillStyle = "rgba(40, 0, 60, 0.28)"; ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, (11 - Math.min(5, p.z / 30)) * s, 2.4 * s, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.save();
        ctx.translate(Math.round(p.x) + (p.shiver > 0 && Math.floor(T * 26) % 2 ? s : 0), Math.round(p.y - p.z + nod));
        ctx.scale(p.dir, 1);
        ctx.drawImage(pic, -FX * s, -FY * s, SW * s, SH * s);
        ctx.restore();
        if (p.act === "nap") { ctx.font = `bold ${7 * s}px ${font}`; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText("z".repeat(1 + (Math.floor(T * 1.5) % 3)), p.x + 14 * s, p.y - 16 * s - (T % 1) * 6); }
        if (p.coat.bobo) { ctx.font = `bold ${5 * s}px ${font}`; ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = "#5a0a3a"; ctx.strokeText("BOBO", p.x, p.y - p.z - 31 * s); ctx.fillStyle = "#ffd84a"; ctx.fillText("BOBO", p.x, p.y - p.z - 31 * s); }
      } });
      list.sort((a, b) => a.y - b.y);
      for (const d of list) d.draw();
      for (let i = treats.length - 1; i >= 0; i--) if (treats[i].gone) treats.splice(i, 1);
      // bubbles (in front)
      for (const b of bubs) if (b.t > 0) { ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = Math.max(1.5, s * 0.6); ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = "rgba(125, 249, 255, 0.25)"; ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillRect(b.x - b.r * 0.5, b.y - b.r * 0.5, s * 0.7, s * 0.7); }
      // hearts and words
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = pops.length - 1; i >= 0; i--) {
        const q = pops[i];
        q.t += dt;
        if (q.t > 1.4) { pops.splice(i, 1); continue; }
        ctx.globalAlpha = 1 - q.t / 1.4;
        ctx.font = `bold ${5.2 * s}px ${font}`;
        ctx.fillStyle = "#fff"; ctx.strokeStyle = "#7a0f52"; ctx.lineWidth = 3;
        ctx.strokeText(q.text, q.x, q.y - q.t * 40);
        ctx.fillText(q.text, q.x, q.y - q.t * 40);
        ctx.globalAlpha = 1;
      }
      ctx.textBaseline = "alphabetic";
      // LOVE, bottom left; news and the first hint in the middle
      ctx.font = `bold ${Math.max(12, 5 * s)}px ${font}`;
      ctx.textAlign = "left"; ctx.lineWidth = 3; ctx.strokeStyle = "#5a0a3a";
      const lt = `💗 LOVE ${love} · ${pups.length} PUPS`;
      ctx.strokeText(lt, 12, H - 12); ctx.fillStyle = "#fff"; ctx.fillText(lt, 12, H - 12);
      const mid = bannerT > 0 ? banner : hintT > 0 ? "TAP THE PUPS AND THEIR TOYS · TAP AN EMPTY SPOT TO THROW A TREAT" : "";
      bannerT -= dt; hintT -= dt;
      if (mid) { ctx.textAlign = "center"; ctx.font = `bold ${Math.min(16, W / 44)}px ${font}`; ctx.strokeText(mid, W / 2, H - 30); ctx.fillText(mid, W / 2, H - 30); }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      clearInterval(mt);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", size);
    };
  }, [font]);

  return <canvas ref={ref} aria-hidden="true" style={{ position: "fixed", inset: 0, width: "100%", height: "100%", zIndex: 1, pointerEvents: "none" }} />;
}
