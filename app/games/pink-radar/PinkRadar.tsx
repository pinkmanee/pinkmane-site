"use client";

// PINK RADAR: the daily secret word.
// One secret word a day, the same for everyone. Type any word and PING it: you get a number. 1 is the secret word, and
// the lower the number, the closer your word is in meaning. The radar shows every guess as a dot (the middle is the
// secret), and the radar dog (PINK BARK, PINK BARKILLA or BARKIE) sleeps when you're far and goes wild when you're close.
//
// - the words and how close they are:  game/radar/words.ts   (add words and secret words there)
// - today's board and the weekly board: app/api/radar/route.ts
// - what's saved in the browser: today's guesses (so a reload carries on), your leaves, your dog and its coats
//
// POINTS for a day: 100 for finding the word, minus 2 for every guess after the first, minus 8 for every hint
// (never under 10). Giving up = 0. Points go on today's board and add up on the weekly board. Half of them are
// paid out as LEAVES for the DOG SHOP.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { FullscreenBlinkButton } from "../../components/Fullscreen";
import { GROUPS, PRACTICE, RADAR_LAUNCH, dailyPuzzle, groupOf, knownWord, radarDay, radarPoints, rankList, type Puzzle } from "../../../game/radar/words";
import { finer } from "../../../game/dive/look"; // makes pixel art finer without blurring it
import { Scope, angleOf } from "./scope"; // THE RADAR SCREEN

const PINK = "#ff5fd2";
const SAVE_KEY = "pinkradar-save"; // today's round (so a reload carries on)
const LEAVES_KEY = "pinkradar-leaves";
const OWNED_KEY = "pinkradar-coats";
const COAT_KEY = "pinkradar-coat";
const DOG_KEY = "pinkradar-dog"; // 0 = PINK BARK, 1 = PINK BARKILLA, 2 = BARKIE
const NAME_KEY = "pinkrun-name"; // the same name as on every other scoreboard
const DEVICE_KEY = "pinkrun-device"; // the same "you" as the scoreboards
const OWNER_KEY = "pinkrun-owner";

// ---------- THE THREE DOGS ----------
// PINK BARK (boy): a spiked collar. PINK BARKILLA (girl): a pink collar, pink nails and a bow.
// BARKIE (non-binary): a striped bandana (yellow, white, purple, black), purple nails and a star tag.
const DOGS = [
  { name: "PINK BARK", sym: "♂", good: "good boy earned it" },
  { name: "PINK BARKILLA", sym: "♀", good: "good girl earned it" },
  { name: "BARKIE", sym: "⚲", good: "good pup earned it" },
];

// ---------- THE DOG SHOP: coats (in price order). tan = the coat, tan2 = its darker parts, cream = belly and muzzle ----------
type Coat = { id: string; name: string; price: number; tan: string; tan2: string; cream: string; ear: string; ghost?: boolean };
const COATS: Coat[] = [
  { id: "classic", name: "CLASSIC TAN", price: 0, tan: "#e2a866", tan2: "#c48a4a", cream: "#f8e2bc", ear: "#ff9ac0" },
  { id: "snow", name: "SNOW", price: 60, tan: "#f4f0ea", tan2: "#cfc8bc", cream: "#ffffff", ear: "#ffb0cc" },
  { id: "midnight", name: "MIDNIGHT", price: 90, tan: "#2c2630", tan2: "#18141c", cream: "#c88a4a", ear: "#ff9ac0" },
  { id: "cocoa", name: "COCOA", price: 120, tan: "#7a4a2c", tan2: "#5a3418", cream: "#d8a878", ear: "#ffb0a0" },
  { id: "smoke", name: "SMOKE", price: 150, tan: "#8a8a96", tan2: "#62626e", cream: "#d8d8e2", ear: "#ffb0cc" },
  { id: "pinkmane", name: "PINK MANE", price: 200, tan: "#ff7ad8", tan2: "#d848b0", cream: "#ffd0f2", ear: "#ffffff" },
  { id: "gold", name: "GOLD RUSH", price: 280, tan: "#f0b828", tan2: "#b8800c", cream: "#ffe9a0", ear: "#fff2c0" },
  { id: "alien", name: "ALIEN", price: 350, tan: "#5adc3c", tan2: "#2a8a1c", cream: "#c8ffb0", ear: "#b77cff" },
  { id: "ghost", name: "GHOST DOG", price: 500, tan: "#d6ccf0", tan2: "#a898d0", cream: "#ffffff", ear: "#e8e0ff", ghost: true },
];
const coatOf = (id: string) => COATS.find((k) => k.id === id) ?? COATS[0];

type Guess = { w: string; r: number; hint: boolean; a: number };
type Save = { day: number; guesses: { w: string; hint: boolean }[]; over: boolean; won: boolean; paid: boolean };
type Boards = { top: { name: string; points: number; guesses: number }[]; week: { name: string; points: number }[]; players: number; daysLeft: number; mine: { name: string; guesses: number; hints: number; points: number } | null };

// HEAD TO HEAD: every other player has a colour: a ring on YOUR radar shows how close their best guess is (never their words)
const FOE_COLORS = ["#ffd84a", "#5ce8ff", "#ff9a1a", "#b48cff", "#7dff6a", "#ff4a6a", "#ffffff"];
// HEAD TO HEAD: the room as the server tells it (app/api/radar, act "duel")
type DuelRoom = { code: string; round: number; word: number; start: number; now: number; win: number; seat: number; players: { name: string; n: number; best: number; done: boolean; won: boolean }[] };
const DUEL_WHY: Record<string, string> = { "no such room": "NO ROOM WITH THAT CODE", "room is full": "THAT ROOM IS FULL (8 PLAYERS)", "pick another name": "PICK ANOTHER NAME", "try again": "TRY AGAIN" };

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {}
};
function deviceId() {
  let id = read(DEVICE_KEY);
  if (!id) {
    id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
    write(DEVICE_KEY, id);
  }
  return id;
}
const hash2 = (a: number, b: number) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
// the little weed leaf (the middle of the radar when you're done, and the green column)
const LEAF = ["......#......", "......#......", ".#....#....#.", ".##...#...##.", "..##.###.##..", "...#######...", "#...#####...#", "###.#####.###", "..#########..", "....#####....", "...#..#..#...", "......#......", "......#......"];
const CH = { W: 320, H: 160, L: 22, B: 30, T: 28, bw: 46 }; // the column chart's measurements

function LeafIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 13 13" style={{ verticalAlign: "-2px", imageRendering: "pixelated" }} aria-hidden="true">
      {LEAF.map((row, y) => row.split("").map((ch, x) => (ch === "#" ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#3ee05a" /> : null)))}
    </svg>
  );
}

// ---------------------------------------------------------------- the liquid background
// The background picture (public/radar/bg.jpg) wiggles like liquid: every row slides left and right on a slow wave
// (the same effect as on earfzilla's page). The whole picture fits the height of the screen and repeats side by side.
// If the browser can't do it (or "reduce motion" is on), the still picture from the styles below shows instead.
const BG_SRC = "/radar/bg.jpg";
const WIGGLE_PX = 4; // how far it moves (0 = still)
function Liquid({ onReady }: { onReady: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    try {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    } catch {}
    const gl = cv.getContext("webgl", { antialias: false });
    if (!gl) return;
    const sh = (type: number, src: string) => {
      const x = gl.createShader(type)!;
      gl.shaderSource(x, src);
      gl.compileShader(x);
      return x;
    };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 pos;varying vec2 uv;void main(){uv=pos*0.5+0.5;uv.y=1.0-uv.y;gl_Position=vec4(pos,0.0,1.0);}"));
    gl.attachShader(
      pr,
      sh(
        gl.FRAGMENT_SHADER,
        "precision mediump float;varying vec2 uv;uniform sampler2D img;uniform vec2 res;uniform vec2 isz;uniform float t;uniform float wig;" +
          "void main(){float y=uv.y*res.y;float dx=(sin(t*0.8+y*0.016)*wig+sin(t*0.45+y*0.007)*wig*0.6)/res.x;" +
          "float dy=(sin(t*0.6+uv.x*res.x*0.012)*wig*0.5)/res.y;" +
          "float tiles=(res.x/res.y)/(isz.x/isz.y);vec2 tc=vec2((uv.x+dx-0.5)*tiles+0.5,clamp(uv.y+dy,0.002,0.998));tc.x=fract(tc.x);" +
          "gl_FragColor=vec4(texture2D(img,tc).rgb,1.0);}",
      ),
    );
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(pr, n);
    let ok = false, raf = 0, size = [1, 1], gone = false, drawn = 0;
    const im = new Image();
    im.onload = () => {
      if (gone) return;
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      size = [im.naturalWidth, im.naturalHeight];
      ok = true;
      onReady();
    };
    im.src = BG_SRC;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!ok || document.hidden || now - drawn < 45) return;
      drawn = now;
      const w = Math.round(cv.clientWidth), h = Math.round(cv.clientHeight);
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(U("res"), w, h);
      gl.uniform2f(U("isz"), size[0], size[1]);
      gl.uniform1f(U("t"), now / 1000);
      gl.uniform1f(U("wig"), WIGGLE_PX);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <canvas ref={ref} className="pr-liquid" aria-hidden="true" />;
}

// ---------------------------------------------------------------- liquid dripping off the panels
// Light blue goo, in chunky pixels, like the drips on the WET SOCKS cover: a wavy fringe hangs off the bottom edge of a
// panel and drips grow out of it, let go of a drop and grow back; a thinner fringe hangs just inside the top edge, and
// goo runs down the inside of the two side edges with fat drops sliding through it. The pink frame itself stays pink.
// Put <Drips /> inside any box that has position: relative. Colours and sizes:
const GOO = "#5ce8ff", GOO_LIGHT = "#e2fcff", GOO_DARK = "#1a9ac8";
const DRIP_PX = 2; // how big one goo pixel is on screen
const DRIP_ROOM = 44; // how far below the panel a drop can fall before it's gone (screen pixels)
function Drips() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const box = cv?.parentElement;
    const c = cv?.getContext("2d");
    if (!cv || !box || !c) return;
    let still = false;
    try {
      still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {}
    let W = 0, H = 0; // the panel, in goo pixels
    let sidesAt = -9; // when the goo down the sides was last drawn (it is slow and long, so only a few times a second)
    // WHAT'S UNDERNEATH: if another panel sits right below this one (within reach of a drop), the goo CONNECTS to it:
    // drops land on its top edge with a little splash, and some drips stretch into a strand that reaches it, holds,
    // then snaps. land = how far down that panel's top edge is (in goo pixels below this panel), 0 = nothing there.
    let land = 0, looked = -10;
    const lookBelow = () => {
      const me = box.getBoundingClientRect();
      let best = 0;
      document.querySelectorAll(".pr-panel").forEach((el) => {
        if (el === box) return;
        const r = el.getBoundingClientRect();
        const gap = r.top - me.bottom;
        if (gap >= 4 && gap <= DRIP_ROOM - 6 && r.left < me.right - 20 && r.right > me.left + 20 && (!best || gap < best)) best = gap;
      });
      land = best ? Math.round(best / DRIP_PX) : 0;
    };
    const size = () => {
      W = Math.ceil(box.clientWidth / DRIP_PX) + 2;
      H = Math.ceil(box.clientHeight / DRIP_PX) + 2;
      if (cv.width !== W) cv.width = W;
      const tall = H + Math.ceil(DRIP_ROOM / DRIP_PX);
      if (cv.height !== tall) cv.height = tall;
      sidesAt = -9;
      if (still) draw(3);
    };
    const R = (x: number, y: number, w: number, h: number, col: string) => {
      c.fillStyle = col;
      c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    const ease = (v: number) => v * v * (3 - 2 * v);
    // one drip hanging from y0 at column x: a stem with a fat tip, a highlight down its left side
    const stem = (x: number, y0: number, len: number, w: number) => {
      if (len < 1) return;
      R(x, y0, w, len, GOO);
      R(x - 1, y0 + Math.max(0, len - 3), w + 2, Math.min(len, 2), GOO);
      R(x, y0 + len, w, 1, GOO);
      R(x, y0, 1, Math.max(1, len - 1), GOO_LIGHT);
      R(x + w - 1, y0 + Math.max(0, len - 2), 1, 2, GOO_DARK);
    };
    const drop = (x: number, y: number, w: number, a: number) => {
      c.globalAlpha = a;
      R(x, y, w, 1, GOO);
      R(x - 1, y + 1, w + 2, 2, GOO);
      R(x, y + 3, w, 1, GOO);
      R(x, y + 1, 1, 1, GOO_LIGHT);
      c.globalAlpha = 1;
    };
    const draw = (t: number) => {
      if (t - looked > 0.5) {
        looked = t;
        lookBelow();
      }
      // (a long panel full of guesses used to be cleared and redrawn from top to bottom 60 times a second: that was the lag)
      const sides = t - sidesAt > 0.14;
      if (sides) {
        sidesAt = t;
        c.clearRect(0, 0, W, cv.height);
      } else {
        c.clearRect(4, 0, W - 8, 14);
        c.clearRect(0, H - 1, W, cv.height - H + 1);
      }
      const seed = W * 0.37;
      // ---- the bottom edge: a wavy fringe hanging off the frame ----
      for (let x = 1; x < W - 1; x++) {
        const th = Math.max(1, Math.min(4, Math.round(2 + Math.sin(x * 0.35 + seed) * 1.3 + Math.sin(x * 0.13 + t * 0.9) * 0.9)));
        R(x, H, 1, th, GOO);
        R(x, H + th, 1, 1, GOO_DARK);
        if (hash2(x, 3) > 0.8) R(x, H, 1, 1, GOO_LIGHT);
      }
      // ---- drips growing out of it, letting go of a drop, growing back ----
      const n = Math.max(2, Math.floor(W / 15));
      for (let i = 0; i < n; i++) {
        const x = Math.round(((i + 0.3 + hash2(i, 1) * 0.5) * W) / n);
        const w = hash2(i, 2) > 0.6 ? 3 : 2;
        const L = 4 + hash2(i, 4) * 10;
        const u = (t / (3.2 + hash2(i, 5) * 4) + hash2(i, 6)) % 1;
        if (land && hash2(i, 7) > 0.45) {
          // A STRAND that reaches the panel below: it stretches down, sticks (a little puddle where it lands, thin in the
          // middle), holds, then snaps in the middle: the top half pulls back up, the bottom half sinks into the puddle
          const full = land - 1;
          if (u < 0.3) stem(x, H, 2 + (full - 2) * ease(u / 0.3), w);
          else if (u < 0.72) {
            const wob = Math.round(Math.sin(t * 3 + i) * 0.6);
            R(x, H, w, Math.ceil(full * 0.35), GOO);
            R(x + (w > 2 ? 1 : 0) + wob, H + Math.floor(full * 0.3), 1, Math.ceil(full * 0.45), GOO);
            R(x, H + Math.floor(full * 0.7), w, Math.ceil(full * 0.3), GOO);
            R(x, H, 1, Math.ceil(full * 0.35), GOO_LIGHT);
            R(x - 2, H + full - 1, w + 4, 2, GOO); // the puddle it made on the panel below
            R(x - 1, H + full - 1, 1, 1, GOO_LIGHT);
          } else if (u < 0.86) {
            const f = (u - 0.72) / 0.14;
            stem(x, H, Math.max(2, full * 0.4 * (1 - ease(f)) + 2), w);
            const low = Math.round(full * 0.35 * (1 - f));
            R(x, H + full - low, w, low, GOO);
            R(x - 2, H + full - 1, w + 4, 2, GOO);
          } else {
            stem(x, H, 2, w);
            c.globalAlpha = 1 - (u - 0.86) / 0.14; // (the puddle soaks away)
            R(x - 2, H + full - 1, w + 4, 2, GOO);
            c.globalAlpha = 1;
          }
        } else if (u < 0.55) stem(x, H, L * (0.4 + 0.6 * ease(u / 0.55)), w);
        else if (u < 0.82) {
          const f = (u - 0.55) / 0.27;
          stem(x, H, L * (1 - 0.6 * ease(Math.min(1, f * 2))), w);
          if (land) {
            // the drop falls onto the panel below and splashes there
            const from = Math.min(L, land - 4), fall = land - 4 - from, g = Math.min(1, f * 1.5);
            if (g < 1) drop(x, H + from + g * g * fall, w, 1);
            else {
              const k = (f * 1.5 - 1) / 0.5; // 0 to 1 after it lands
              c.globalAlpha = 1 - k;
              R(x - 1 - Math.round(k * 3), H + land - 2, w + 2 + Math.round(k * 6), 2, GOO);
              R(x - 2 - Math.round(k * 5), H + land - 3 - Math.round(k * 2), 1, 1, GOO_LIGHT);
              R(x + w + 1 + Math.round(k * 5), H + land - 3 - Math.round(k * 2), 1, 1, GOO_LIGHT);
              c.globalAlpha = 1;
            }
          } else drop(x, H + L + f * f * (DRIP_ROOM / DRIP_PX - L - 5), w, 1 - f * f);
        } else stem(x, H, L * 0.4, w);
      }
      // ---- just inside the top edge: a thinner fringe, with short drips that swell and shrink ----
      for (let x = 2; x < W - 2; x++) {
        const th = Math.max(1, Math.min(3, Math.round(1.4 + Math.sin(x * 0.4 + seed * 2) + Math.sin(x * 0.17 - t * 0.7) * 0.6)));
        R(x, 1, 1, th, GOO);
        if (hash2(x, 8) > 0.85) R(x, 1, 1, 1, GOO_LIGHT);
      }
      const m = Math.max(2, Math.floor(W / 26));
      for (let i = 0; i < m; i++) {
        const x = Math.round(((i + 0.2 + hash2(i, 11) * 0.6) * W) / m);
        stem(x, 1, 2 + (hash2(i, 12) * 4 + 1) * (0.5 + 0.5 * Math.sin(t * (0.5 + hash2(i, 13)) + i * 2)), 2);
      }
      // ---- the two side edges: goo runs down the inside of the frame (its waves travel downward), with fat drops
      //      sliding down through it ----
      if (!sides) return;
      for (let y = 2; y < H - 1; y++) {
        for (let side = 0; side < 2; side++) {
          const th = Math.max(1, Math.min(3, Math.round(1.6 + Math.sin(y * 0.3 + seed + side * 2 - t * 1.6) * 1.1 + Math.sin(y * 0.11 + side - t * 0.6) * 0.8)));
          const x = side ? W - 1 - th : 1;
          R(x, y, th, 1, GOO);
          R(side ? x - 1 : x + th, y, 1, 1, GOO_DARK);
          if (hash2(y, 20 + side) > 0.82) R(side ? W - 2 : 1, y, 1, 1, GOO_LIGHT);
        }
      }
      for (let side = 0; side < 2; side++)
        for (let i = 0; i < 3; i++) {
          const u = (t / (5 + i * 1.7 + side * 0.9) + hash2(i, 30 + side) + hash2(W, side)) % 1;
          // (it speeds up as it goes, like a real drop, and is gone at the bottom)
          drop(side ? W - 5 : 2, 3 + u * u * (H - 9), 2, u > 0.9 ? (1 - u) * 10 : 1);
        }
    };
    size();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(size) : null;
    ro?.observe(box);
    let raf = 0;
    let seen = true, drawn = 0;
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((e) => (seen = e[e.length - 1].isIntersecting), { rootMargin: "60px" }) : null;
    io?.observe(box);
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden || !seen || now - drawn < 60) return; // (16 pictures a second is plenty for goo)
      drawn = now;
      draw(now / 1000);
    };
    if (!still) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
    };
  }, []);
  return <canvas ref={ref} className="pr-drips" aria-hidden="true" />;
}

// ---------------------------------------------------------------- drawing the dog
// mood: 0 asleep, 1 sits up, 2 stands and wags, 3 hops, 4 jumps and barks, 5 you found it (a party, then a joint)
function drawDog(d: CanvasRenderingContext2D, t: number, mood: number, chill: boolean, kind: number, coat: Coat) {
  const { tan: TAN, tan2: TAN2, cream: CREAM, ear: EAR } = coat;
  const DARK = "#2a1a14", COLLAR = "#ff5fd2", STEEL = "#e8ecf4", LEATHER = "#2a2430";
  const NAIL = kind === 2 ? "#b77cff" : "#ff5fd2";
  const BANDANA = ["#ffe04a", "#ffffff", "#b77cff", "#2a2430"];
  const girl = kind === 1, nb = kind === 2, nails = kind !== 0;
  const base = coat.ghost ? 0.6 : 1;
  d.clearRect(0, 0, 84, 48);
  const G = 44;
  const R = (x: number, y: number, w: number, h: number, col: string) => {
    d.fillStyle = col;
    d.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const bow = (x: number, y: number) => {
    R(x, y, 2, 4, COLLAR);
    R(x + 4, y, 2, 4, COLLAR);
    R(x + 1, y + 1, 4, 2, COLLAR);
    R(x + 2, y + 1, 2, 2, "#c82a9c");
  };
  R(4, G, 76, 2, "#3a2658");
  const bx = 28;
  d.globalAlpha = base;
  if (mood === 0) {
    // ASLEEP: curled flat, ears down, breathing, z z z
    const br = Math.sin(t * 2) > 0 ? 1 : 0;
    R(bx - 2, G - 9 - br, 24, 9 + br, TAN);
    R(bx - 2, G - 3, 24, 3, CREAM);
    R(bx - 5, G - 5, 5, 3, TAN2);
    R(bx + 18, G - 10, 13, 10, TAN);
    R(bx + 26, G - 5, 6, 5, CREAM);
    R(bx + 30, G - 5, 2, 2, DARK);
    R(bx + 22, G - 6, 4, 1, DARK);
    R(bx + 16, G - 11, 5, 4, TAN2);
    R(bx + 24, G - 12, 5, 3, TAN2);
    R(bx + 12, G - 2, 5, 2, TAN2);
    if (nails) R(bx + 16, G - 2, 1, 2, NAIL);
    if (girl) bow(bx + 19, G - 14);
    else if (nb) BANDANA.forEach((c, i) => R(bx + 16 + (i % 2), G - 9 + i, 2, 1, c));
    else {
      R(bx + 17, G - 9, 2, 5, LEATHER);
      R(bx + 16, G - 8, 1, 1, STEEL);
      R(bx + 16, G - 6, 1, 1, STEEL);
    }
    d.font = "6px monospace";
    for (let i = 0; i < 3; i++) {
      const z = (t * 0.5 + i / 3) % 1;
      d.globalAlpha = 1 - z;
      d.fillStyle = "#b9a6d6";
      d.font = `${6 + i * 2}px monospace`;
      d.fillText("z", bx + 34 + z * 12 + i * 3, G - 14 - z * 22);
    }
    d.globalAlpha = 1;
    return;
  }
  const hop = chill ? 0 : mood === 3 ? Math.abs(Math.sin(t * 9)) * 4 : mood >= 4 ? Math.abs(Math.sin(t * 11)) * 11 : 0;
  const y = G - hop;
  const wag = chill ? Math.sin(t * 2.5) * 2 : mood === 1 ? Math.sin(t * 3) * 1.5 : Math.sin(t * (mood === 2 ? 12 : 22)) * 3;
  const sit = mood === 1;
  if (mood >= 4 && !chill) R(bx - 2 + hop * 0.15, G - 1, 24 - hop * 0.3, 1, "#120a20");
  R(bx - 2 + wag, y - (sit ? 9 : 17), 2, 5, TAN2);
  R(bx - 1, y - (sit ? 5 : 13), 2, 3, TAN2);
  if (sit) {
    R(bx, y - 12, 14, 12, TAN);
    R(bx + 4, y - 4, 10, 4, CREAM);
    R(bx + 11, y - 6, 3, 6, TAN2);
    R(bx, y - 2, 6, 2, TAN2);
    if (nails) {
      R(bx + 11, y - 1, 3, 1, NAIL);
      R(bx + 4, y - 1, 2, 1, NAIL);
    }
  } else {
    const kick = mood >= 3 && hop > 2 ? 1 : 0;
    R(bx, y - 13, 20, 8, TAN);
    R(bx + 2, y - 7, 16, 2, CREAM);
    const legs = [bx + 1 - kick, bx + 5 - kick, bx + 14 + kick, bx + 17 + kick];
    for (const lx of legs) R(lx, y - 5, 2, 5, TAN2);
    if (nails) for (const lx of legs) R(lx, y - 1, 2, 1, NAIL);
  }
  const hx = bx + (sit ? 8 : 14), hy = y - (sit ? 23 : 24) + (mood === 1 && Math.sin(t * 1.5) > 0.6 ? 1 : 0);
  if (girl) {
    R(hx - 1, hy + 9, 6, 3, COLLAR);
    R(hx + 1, hy + 11, 2, 2, "#ffd84a");
  } else if (nb) {
    // the bandana: four stripes, with a point hanging down and a star tag
    BANDANA.forEach((c, i) => R(hx - 1 + (i > 1 ? 1 : 0), hy + 9 + i, i > 1 ? 4 : 6, 1, c));
    R(hx + 1, hy + 13, 2, 1, BANDANA[2]);
    R(hx + 5, hy + 10, 1, 1, "#ffe04a");
  } else {
    R(hx - 1, hy + 9, 6, 3, LEATHER);
    for (const sx of [hx - 1, hx + 1, hx + 3]) {
      R(sx, hy + 10, 1, 1, STEEL);
      R(sx, hy + 12, 1, 1, STEEL);
    }
    R(hx + 5, hy + 10, 1, 1, STEEL);
  }
  // the big ears: two tall triangles, pink inside; they twitch when it's excited
  const tw = mood >= 3 && !chill && Math.sin(t * 14) > 0 ? 1 : 0;
  for (let i = 0; i < 8; i++) {
    const w = 1 + Math.round(i * 0.6);
    R(hx - 3 - tw + Math.round((7 - i) * 0.3), hy - 8 + i, w, 1, TAN);
    R(hx + 12 + tw - w - Math.round((7 - i) * 0.3), hy - 8 + i, w, 1, TAN);
    if (i > 2) {
      R(hx - 2 - tw + Math.round((7 - i) * 0.3), hy - 8 + i, Math.max(1, w - 2), 1, EAR);
      R(hx + 13 + tw - w - Math.round((7 - i) * 0.3), hy - 8 + i, Math.max(1, w - 2), 1, EAR);
    }
  }
  R(hx - 2, hy - 1, 13, 10, TAN);
  R(hx + 7, hy + 4, 7, 5, CREAM);
  R(hx + 12, hy + 4, 2, 2, DARK);
  if (girl) bow(hx + 2, hy - 4);
  if (chill) {
    // relaxed: eyes half shut, and THE JOINT: the tip glows when it pulls, then a cloud comes out
    R(hx + 4, hy + 2, 3, 2, DARK);
    R(hx + 9, hy + 2, 2, 2, DARK);
    R(hx + 3, hy + 1, 5, 1, TAN2);
    R(hx + 8, hy + 1, 4, 1, TAN2);
    const cyc = (t % 3.2) / 3.2;
    const pull = cyc < 0.3;
    d.globalAlpha = 1;
    R(hx + 12, hy + 8, 7, 1, "#f4efe2");
    R(hx + 12, hy + 9, 6, 1, "#d8d0bc");
    R(hx + 19, hy + 8, pull ? 2 : 1, pull ? 2 : 1, pull ? (Math.floor(t * 14) % 2 ? "#ffe04a" : "#ff6a14") : "#c8401c");
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.6 + i / 4) % 1;
      d.globalAlpha = 0.5 * (1 - p);
      R(hx + 20 + Math.sin(t * 2 + i * 1.7) * 2, hy + 7 - p * 16, 1, 1, "#e8e0f0");
    }
    if (cyc > 0.45) {
      const p = (cyc - 0.45) / 0.55;
      for (let i = 0; i < 7; i++) {
        const s = 2 + p * 5 + (i % 3);
        d.globalAlpha = 0.55 * (1 - p);
        R(hx + 15 + p * (10 + i * 3) + Math.sin(i * 2.1) * 3, hy + 5 - p * (6 + i * 2) + Math.cos(i * 1.3) * 2, s, s, i % 2 ? "#e8e0f0" : "#c8bcd8");
      }
    }
    d.globalAlpha = 1;
    return;
  }
  R(hx + 4, hy + 1, 3, mood >= 3 ? 4 : 3, DARK);
  R(hx + 9, hy + 1, 2, mood >= 3 ? 4 : 3, DARK);
  R(hx + 4, hy + 1, 1, 1, "#ffffff");
  R(hx + 9, hy + 1, 1, 1, "#ffffff");
  if (mood >= 2) R(hx + 9, hy + 9, 2, mood >= 3 ? 3 : 2, "#ff6a8a");
  d.globalAlpha = 1;
  if (mood >= 4)
    for (let i = 0; i < 3; i++) {
      const p = (t * 3 + i / 3) % 1;
      d.globalAlpha = 1 - p;
      R(hx + 17 + p * 10, hy + 3 + (i - 1) * 4 * (0.5 + p), 4, 1, "#ffd84a");
    }
  if (mood === 5)
    for (let i = 0; i < 5; i++) {
      const p = (t * 0.7 + i / 5) % 1, x = 6 + i * 16 + Math.sin(t * 2 + i) * 3, yy = G - 6 - p * 36;
      d.globalAlpha = 1 - p;
      R(x, yy, 2, 2, COLLAR);
      R(x + 3, yy, 2, 2, COLLAR);
      R(x, yy + 2, 5, 2, COLLAR);
      R(x + 1, yy + 4, 3, 1, COLLAR);
      R(x + 2, yy + 5, 1, 1, COLLAR);
    }
  d.globalAlpha = 1;
}
// THE DOG, 4 TIMES AS FINE: drawn small like always, then every pixel is cut into smaller ones with round corners
let smallDog: HTMLCanvasElement | null = null;
function paintDog(d: CanvasRenderingContext2D, t: number, mood: number, chill: boolean, kind: number, coat: Coat) {
  if (!smallDog) {
    smallDog = document.createElement("canvas");
    smallDog.width = 84;
    smallDog.height = 48;
  }
  const c = smallDog.getContext("2d", { willReadFrequently: true });
  if (!c) return;
  drawDog(c, t, mood, chill, kind, coat);
  d.clearRect(0, 0, 336, 192);
  d.imageSmoothingEnabled = false;
  d.drawImage(finer(smallDog, 2), 0, 0);
}
// a still picture of a dog in a coat (for the shop)
function DogPic({ coat, kind }: { coat: Coat; kind: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (c) paintDog(c, 0.4, 2, false, kind, coat);
  }, [coat, kind]);
  return <canvas ref={ref} width={336} height={192} className="pr-dogpic" aria-hidden="true" />;
}

// ---------------------------------------------------------------- the game
export default function PinkRadar({ pixelFont }: { pixelFont: string }) {
  const [ready, setReady] = useState(false);
  const [day, setDay] = useState(1);
  const [practice, setPractice] = useState(false);
  const [puzzle, setPuzzle] = useState<Puzzle>(() => dailyPuzzle(1));
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [over, setOver] = useState(false);
  const [won, setWon] = useState(false);
  const [paid, setPaid] = useState(false);
  const [last, setLast] = useState<Guess | null>(null);
  const [sel, setSel] = useState(0); // the group picked on the result board (1 to 4, 0 = none): its dots flash on the radar
  const [msg, setMsg] = useState("");
  const [text, setText] = useState("");
  const [kind, setKind] = useState(0);
  const [coat, setCoat] = useState("classic");
  const [owned, setOwned] = useState<string[]>(["classic"]);
  const [leaves, setLeaves] = useState(0);
  const [shop, setShop] = useState(false);
  const [boards, setBoards] = useState<Boards | null>(null);
  const [name, setName] = useState("");
  const [nameMsg, setNameMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [left, setLeft] = useState("");
  const [copied, setCopied] = useState(false);
  const [liq, setLiq] = useState(false); // the liquid background is running (so the still one can go)
  // ON A PHONE the game is laid out like an app: it fills the screen, only the list of guesses scrolls, and the boards and
  // everything else open as a sheet from the bottom
  const [phone, setPhone] = useState(false);
  const [keys, setKeys] = useState(false); // the keyboard is open
  const [sheet, setSheet] = useState<"" | "board" | "more" | "how">("");
  const [picked, setPicked] = useState(""); // the word you tapped on the radar
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const overAt = useRef(0);
  // INVITE A FRIEND: someone opened your link (?vs=NAME&g=12&d=day): their result for today, to beat
  const [rival, setRival] = useState<{ name: string; g: number } | null>(null);
  const [shared, setShared] = useState("");
  // HEAD TO HEAD
  const [duel, setDuel] = useState<DuelRoom | null>(null);
  const [duelOpen, setDuelOpen] = useState(false);
  const [duelCode, setDuelCode] = useState("");
  const [duelMsg, setDuelMsg] = useState("");
  const [tick, setTick] = useState(0);
  const duelRound = useRef(0);
  const clockOff = useRef(0); // the server's clock minus this device's
  const versus = !!duel && duel.start > 0; // a round has been started in your room (2 to 8 players)
  const foes = versus ? duel!.players.filter((_, i) => i !== duel!.seat) : [];
  const foe = versus && duel!.win >= 0 && duel!.win !== duel!.seat ? duel!.players[duel!.win] : null; // the one who found it first
  const waitLeft = versus ? Math.max(0, Math.ceil((duel!.start - clockOff.current - Date.now()) / 1000)) : 0;
  void tick;

  const words = useMemo(() => rankList(puzzle), [puzzle]);
  const ranks = useMemo(() => new Map(words.map((w, i) => [w, i + 1])), [words]);
  const hints = guesses.filter((g) => g.hint).length;
  const mineCount = guesses.filter((g) => !g.hint).length;
  const tally = useMemo(() => [0, 1, 2, 3, 4].map((k) => (k ? guesses.filter((g) => g.r > 1 && groupOf(g.r) === k).length : 0)), [guesses]);
  const points = radarPoints(won, mineCount, hints);
  const dog = DOGS[kind];

  // ---- start: today's word, what's saved, the boards
  const loadBoards = useCallback((d: number) => {
    fetch(`/api/radar?day=${d}&me=${encodeURIComponent(deviceId())}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => b && Array.isArray(b.top) && setBoards(b))
      .catch(() => {});
  }, []);
  useEffect(() => {
    const d = radarDay();
    const p = dailyPuzzle(d);
    setDay(d);
    setPuzzle(p);
    setKind(Math.max(0, Math.min(2, Number(read(DOG_KEY)) || 0)));
    setLeaves(Math.max(0, Number(read(LEAVES_KEY)) || 0));
    setName((read(NAME_KEY) || "").slice(0, 12));
    try {
      const o = JSON.parse(read(OWNED_KEY) || "[]");
      if (Array.isArray(o)) setOwned(["classic", ...o.filter((x) => typeof x === "string" && x !== "classic")]);
    } catch {}
    setCoat(coatOf(read(COAT_KEY) || "classic").id);
    try {
      const s = JSON.parse(read(SAVE_KEY) || "null") as Save | null;
      if (s && s.day === d && Array.isArray(s.guesses)) {
        const list = rankList(p);
        const rk = new Map(list.map((w, i) => [w, i + 1]));
        const g = s.guesses.filter((x) => rk.has(x.w)).map((x) => ({ w: x.w, r: rk.get(x.w)!, hint: !!x.hint, a: angleOf(x.w) }));
        setGuesses(g);
        setLast(g.length ? g[g.length - 1] : null);
        setOver(!!s.over);
        setWon(!!s.won);
        setPaid(!!s.paid);
        if (s.over) overAt.current = performance.now() - 5000;
      }
    } catch {}
    setMsg("Ping any word to start.");
    setReady(true);
    loadBoards(d);
    // links: ?vs=NAME&g=12&d=3 (a friend's result to beat today) and ?room=ABCD (a head to head room)
    try {
      const q = new URLSearchParams(window.location.search);
      const g = Number(q.get("g"));
      if (q.get("vs") && Number(q.get("d")) === d && Number.isInteger(g) && g >= 1 && g <= 999) setRival({ name: (q.get("vs") || "").toUpperCase().replace(/[^A-Z0-9 _.\-]/g, "").slice(0, 12) || "A FRIEND", g });
      const room = (q.get("room") || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
      if (room.length === 4) {
        setDuelCode(room);
        setDuelOpen(true);
      }
    } catch {}
  }, [loadBoards]);

  useLayoutEffect(() => {
    const q = window.matchMedia("(max-width: 760px), (orientation: landscape) and (max-height: 520px)");
    const on = () => setPhone(q.matches);
    on();
    q.addEventListener?.("change", on);
    return () => q.removeEventListener?.("change", on);
  }, []);
  // THE KEYBOARD: the game always gets exactly the part of the screen that's still free (without this the page jumps up and
  // the box you type in ends up under the keyboard)
  useEffect(() => {
    if (!phone) return;
    const vv = window.visualViewport, el = document.documentElement;
    const was = [document.body.style.overflow, el.style.overflow];
    document.body.style.overflow = el.style.overflow = "hidden";
    let full = 0;
    const fit = () => {
      const h = vv ? vv.height * (vv.scale || 1) : window.innerHeight, root = rootRef.current;
      full = Math.max(full, h, window.innerHeight);
      if (!root) return;
      root.style.height = `${Math.round(h)}px`;
      root.style.transform = vv && vv.offsetTop > 1 ? `translateY(${Math.round(vv.offsetTop)}px)` : "";
      const typing = document.activeElement === inputRef.current;
      setKeys(typing && h < full * 0.78);
      if (window.scrollY) window.scrollTo(0, 0);
    };
    let wide = window.innerWidth;
    const turned = () => {
      if (Math.abs(window.innerWidth - wide) < 80) return; // (only the keyboard, not really turned)
      wide = window.innerWidth;
      full = 0;
      window.setTimeout(fit, 250);
    };
    const soon = () => window.setTimeout(fit, 60);
    fit();
    vv?.addEventListener("resize", fit);
    vv?.addEventListener("scroll", fit);
    window.addEventListener("resize", fit);
    window.addEventListener("orientationchange", turned);
    document.addEventListener("focusin", soon);
    document.addEventListener("focusout", soon);
    return () => {
      vv?.removeEventListener("resize", fit);
      vv?.removeEventListener("scroll", fit);
      window.removeEventListener("resize", fit);
      window.removeEventListener("orientationchange", turned);
      document.removeEventListener("focusin", soon);
      document.removeEventListener("focusout", soon);
      document.body.style.overflow = was[0];
      el.style.overflow = was[1];
      if (rootRef.current) rootRef.current.style.height = rootRef.current.style.transform = "";
    };
  }, [phone]);
  // every new ping: the list goes back to the top, where the newest one is
  useEffect(() => {
    if (phone) listRef.current?.scrollTo({ top: 0 });
  }, [phone, last, over]);

  // save today's round after every change (practice rounds aren't saved)
  useEffect(() => {
    if (!ready || practice) return;
    const save: Save = { day, guesses: guesses.map((g) => ({ w: g.w, hint: g.hint })), over, won, paid };
    write(SAVE_KEY, JSON.stringify(save));
  }, [ready, practice, day, guesses, over, won, paid]);

  // the countdown to the next word (midnight UTC)
  useEffect(() => {
    const tick = () => {
      const ms = Math.max(0, RADAR_LAUNCH + day * 86400000 - Date.now());
      const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000);
      setLeft(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [day]);

  // ---------------------------------------------------------------- HEAD TO HEAD
  const duelCall = useCallback(async (op: string, more: Record<string, unknown> = {}) => {
    try {
      const res = await fetch("/api/radar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ act: "duel", op, device: deviceId(), owner: read(OWNER_KEY) || undefined, ...more }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDuelMsg(DUEL_WHY[String(data.error)] || "HEAD TO HEAD IS OFFLINE RIGHT NOW");
        return null;
      }
      clockOff.current = Number(data.now) - Date.now();
      setDuel(data as DuelRoom);
      setDuelMsg("");
      return data as DuelRoom;
    } catch {
      setDuelMsg("HEAD TO HEAD IS OFFLINE RIGHT NOW");
      return null;
    }
  }, []);
  const duelCodeNow = duel?.code;
  // while you're in a room: ask how it stands every second and a half (and tick the countdown)
  useEffect(() => {
    if (!duelCodeNow) return;
    const a = window.setInterval(() => void duelCall("poll", { code: duelCodeNow }), 1500);
    const b = window.setInterval(() => setTick((n) => n + 1), 250);
    return () => {
      window.clearInterval(a);
      window.clearInterval(b);
    };
  }, [duelCodeNow, duelCall]);
  // a new round in the room (the first one, or a rematch): the same new word for both
  useEffect(() => {
    if (!duel || duel.start === 0 || duelRound.current === duel.round) return;
    duelRound.current = duel.round;
    setPractice(true);
    setPuzzle(PRACTICE[duel.word % PRACTICE.length]);
    setGuesses([]);
    setLast(null);
    setOver(false);
    setWon(false);
    setSel(0);
    setDuelOpen(false);
    setMsg(`HEAD TO HEAD, ${duel.players.length} players: the first to find the word wins.`);
  }, [duel]);
  const sendDuel = (list: Guess[], done: boolean, didWin: boolean) => {
    if (!duel) return;
    const mine = list.filter((g) => !g.hint);
    void duelCall("state", { code: duel.code, n: mine.length, best: list.reduce((m, g) => Math.min(m, g.r), 99999), done, won: didWin });
  };

  // ---- a round ends: the leaves are paid out once (daily rounds only)
  const finish = (didWin: boolean, list: Guess[]) => {
    setOver(true);
    setWon(didWin);
    overAt.current = performance.now();
    sendDuel(list, true, didWin);
    if (!practice && !paid) {
      const pts = radarPoints(didWin, list.filter((g) => !g.hint).length, list.filter((g) => g.hint).length);
      const pay = Math.round(pts / 2);
      setPaid(true);
      if (pay > 0) {
        setLeaves((n) => {
          write(LEAVES_KEY, String(n + pay));
          return n + pay;
        });
      }
    }
  };
  const guess = (raw: string, hint = false) => {
    if (over || waitLeft > 0) return;
    const w = knownWord(raw, ranks);
    if (!w) {
      setMsg(`"${raw.trim().toUpperCase().slice(0, 20)}" isn't on the radar (it knows ${words.length.toLocaleString("en-US")} words). Try another.`);
      return;
    }
    const had = guesses.find((g) => g.w === w);
    if (had) {
      setLast(had);
      setMsg(`You already pinged ${w.toUpperCase()}: ${had.r}.`);
      return;
    }
    const g: Guess = { w, r: ranks.get(w)!, hint, a: angleOf(w) };
    const list = [...guesses, g];
    setGuesses(list);
    setLast(g);
    setSel(0);
    setPicked("");
    if (g.r === 1) {
      inputRef.current?.blur();
      finish(true, list);
      setMsg(`FOUND IT: ${w.toUpperCase()}!`);
    } else {
      sendDuel(list, false, false);
      setMsg(
        g.r <= 20 ? `SO close. ${dog.name} is losing it.` : g.r <= 100 ? "Very close." : g.r <= 500 ? `Getting there. ${dog.name} is up.` : g.r <= 1500 ? `Far away. ${dog.name} opened an eye.` : `Ice cold. ${dog.name} sleeps.`,
      );
    }
  };
  const foeWon = versus && duel!.win >= 0 && duel!.win !== duel!.seat && duelRound.current === duel!.round;
  useEffect(() => {
    if (!foeWon || over) return;
    const g: Guess = { w: words[0], r: 1, hint: true, a: 0 };
    setGuesses((l) => [...l, g]);
    setLast(g);
    setOver(true);
    setWon(false);
    overAt.current = performance.now();
    setMsg(`${foe?.name ?? "THEY"} found it first: ${words[0].toUpperCase()}.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foeWon, over]);
  const makeRoom = () => name.trim() ? void duelCall("make", { name: name.trim() }) : setDuelMsg("TYPE YOUR NAME FIRST");
  const joinRoom = () => (name.trim() ? (duelCode.length === 4 ? void duelCall("join", { code: duelCode, name: name.trim() }) : setDuelMsg("THE CODE HAS 4 LETTERS")) : setDuelMsg("TYPE YOUR NAME FIRST"));
  const roomLink = () => `${window.location.origin}/games/pink-radar?room=${duel?.code ?? ""}`;
  // INVITE A FRIEND: a link to the game. After you found today's word it carries your result, for them to beat.
  const share = async (url: string, textLine: string) => {
    try {
      if (navigator.share) {
        await navigator.share({ title: "PINK RADAR", text: textLine, url });
        return;
      }
    } catch {
      return; // (they closed the share sheet)
    }
    try {
      await navigator.clipboard.writeText(`${textLine} ${url}`);
      setShared("LINK COPIED: PASTE IT TO YOUR FRIEND");
    } catch {
      setShared(url);
    }
    window.setTimeout(() => setShared(""), 4000);
  };
  const invite = () => {
    const base = `${window.location.origin}/games/pink-radar`;
    if (!practice && over && won) {
      const who = (boards?.mine?.name || name.trim() || "A FRIEND").slice(0, 12);
      void share(`${base}?vs=${encodeURIComponent(who)}&g=${mineCount}&d=${day}`, `I found today's PINK RADAR word in ${mineCount} ${mineCount === 1 ? "guess" : "guesses"}. Beat that:`);
    } else void share(base, "Play PINK RADAR with me: one secret word a day.");
  };

  const giveHint = () => {
    if (over || waitLeft > 0) return;
    const best = guesses.reduce((m, g) => Math.min(m, g.r), words.length);
    let r = Math.max(2, Math.floor(best / 2));
    while (r > 1 && guesses.some((g) => g.r === r)) r--;
    if (r <= 1) return setMsg("No hints left: you're right next to it.");
    guess(words[r - 1], true);
  };
  const giveUp = () => {
    if (over || waitLeft > 0) return;
    const g: Guess = { w: words[0], r: 1, hint: true, a: 0 };
    const list = [...guesses, g];
    setGuesses(list);
    setLast(g);
    finish(false, list);
    setMsg(`The secret word was ${words[0].toUpperCase()}.`);
  };
  const startPractice = () => {
    const pool = PRACTICE.filter((p) => p.secret !== puzzle.secret);
    setPractice(true);
    setPuzzle(pool[Math.floor(Math.random() * pool.length)]);
    setGuesses([]);
    setLast(null);
    setOver(false);
    setWon(false);
    setSel(0);
    setMsg("PRACTICE: a random word. It doesn't count and can't spoil a day.");
    setSheet("");
    setPicked("");
    if (!phone) window.setTimeout(() => inputRef.current?.focus(), 30);
  };
  const backToDaily = () => window.location.reload();

  // ---- the boards
  const saveName = async () => {
    const n = name.trim();
    if (!n || saving) return;
    setSaving(true);
    setNameMsg("");
    try {
      const res = await fetch("/api/radar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ day, device: deviceId(), name: n, guesses: Math.max(1, mineCount), hints, won, owner: read(OWNER_KEY) || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setNameMsg(String(data.error || "couldn't save").toUpperCase());
      else {
        setBoards(data);
        if (data.mine?.name) {
          write(NAME_KEY, data.mine.name);
          setName(data.mine.name);
        }
        setNameMsg("SAVED");
      }
    } catch {
      setNameMsg("THE BOARD IS OFFLINE RIGHT NOW");
    }
    setSaving(false);
  };

  // ---- the shop
  const pickDog = () => {
    const k = (kind + 1) % DOGS.length;
    setKind(k);
    write(DOG_KEY, String(k));
  };
  const buyOrWear = (c: Coat) => {
    if (owned.includes(c.id)) {
      setCoat(c.id);
      write(COAT_KEY, c.id);
      return;
    }
    if (leaves < c.price) return;
    const o = [...owned, c.id];
    setOwned(o);
    write(OWNED_KEY, JSON.stringify(o));
    setLeaves(leaves - c.price);
    write(LEAVES_KEY, String(leaves - c.price));
    setCoat(c.id);
    write(COAT_KEY, c.id);
  };

  const copyResult = () => {
    const sq = guesses.map((g) => (g.r === 1 ? "\u{1F33F}" : GROUPS[groupOf(g.r)].sq)).join("");
    const out = `PINK RADAR #${day}: ${won ? `found in ${mineCount}` : "gave up"}${hints ? `, ${hints} hints` : ""}\n${sq}\npinkmane.site/games/pink-radar`;
    const done = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(out).then(done, () => setMsg(out));
    else setMsg(out);
  };

  // ---------------------------------------------------------------- the three moving pictures: radar, dog, column chart
  const radarRef = useRef<HTMLCanvasElement>(null);
  const dogRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<HTMLCanvasElement>(null);
  const scope = useRef<Scope | null>(null);
  const live = useRef({ guesses, last, over, won, sel, tally, total: words.length, kind, coat, font: pixelFont, foes, picked, phone });
  live.current = { guesses, last, over, won, sel, tally, total: words.length, kind, coat, font: pixelFont, foes, picked, phone };
  const [dogSay, setDogSay] = useState("zzz");
  useEffect(() => {
    let raf = 0;
    let said = "", dogAt = 0, chartAt = 0, radarAt = 0;
    let still = false;
    try {
      still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {}
    const SAY = ["zzz", "hm?", "ooh, warmer", "close! close!", "RIGHT THERE! WOOF!", "YOU GOT IT!"];
    const frame = (now: number) => {
      const S = live.current;
      const t = now / 1000;
      // ---- the radar: the secret in the middle, every guess a dot (closer in = closer in meaning)
      const rc = radarRef.current, c = rc?.getContext("2d");
      const touch = live.current.phone;
      if (rc && c && rc.clientWidth > 0 && !document.hidden && (!touch || now - radarAt > 30)) {
        radarAt = now; // (a phone gets 30 pictures a second at double sharpness, a computer everything)
        const Z = Math.min(touch ? 540 : 840, Math.round(rc.clientWidth * Math.min(touch ? 2 : 3, window.devicePixelRatio || 1)));
        if (rc.width !== Z) rc.width = rc.height = Z;
        (scope.current ??= new Scope()).draw(c, Z, t, { guesses: S.guesses, last: S.last, over: S.over, won: S.won, sel: S.sel, total: S.total, font: S.font, foes: S.foes, foeColors: FOE_COLORS, picked: S.picked, still });
      }
      // ---- the dog reacts to your last ping
      const d = dogRef.current?.getContext("2d");
      if (d && now - dogAt > (live.current.phone ? 80 : 45)) {
        dogAt = now;
        const r = S.last ? S.last.r : 0;
        const mood = !S.last ? 0 : S.over && S.won ? 5 : S.over ? 1 : r <= 20 ? 4 : r <= 100 ? 3 : r <= 500 ? 2 : r <= 1500 ? 1 : 0;
        const chill = mood === 5 && (now - overAt.current) / 1000 > 2.2;
        paintDog(d, t, mood, chill, S.kind, coatOf(S.coat));
        const say = chill ? DOGS[S.kind].good : S.over && !S.won ? "next time..." : SAY[mood];
        if (say !== said) {
          said = say;
          setDogSay(say);
        }
      }
      // ---- the column chart on the result board: weed, flames, pink bark, ice
      const cv = chartRef.current;
      const k = S.over && now - chartAt > 32 ? cv?.getContext("2d") : null;
      if (k) {
        chartAt = now;
        const { W, H, L, B, T, bw } = CH;
        const n = S.tally;
        k.setTransform(2, 0, 0, 2, 0, 0);
        k.imageSmoothingEnabled = false;
        k.clearRect(0, 0, W, H);
        const R = (x: number, y: number, w: number, hh: number, col: string) => {
          k.fillStyle = col;
          k.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(hh));
        };
        const max = Math.max(1, n[1], n[2], n[3], n[4]);
        const cw = (W - L - 6) / 4, unit = (H - B - T) / max, base = H - B;
        k.font = `6px ${S.font}, monospace`;
        k.textBaseline = "middle";
        for (let v = 0; v <= max; v += Math.max(1, Math.ceil(max / 4))) {
          R(L, base - v * unit, W - L - 4, 1, "#2a1a40");
          k.fillStyle = "#b9a6d6";
          k.textAlign = "right";
          k.fillText(String(v), L - 4, base - v * unit);
        }
        for (const g of [1, 2, 3, 4]) {
          const x = Math.round(L + (g - 1) * cw + (cw - bw) / 2), hh = Math.round(n[g] * unit), y = base - hh;
          const dim = S.sel && S.sel !== g ? 0.25 : 1;
          k.globalAlpha = dim;
          if (hh > 0) {
            k.save();
            k.beginPath();
            if (g === 1) {
              // WEED: dark green, with leaves drifting up through it
              k.rect(x, y - 7, bw, hh + 7);
              k.clip();
              R(x, y, bw, hh, "#123a1c");
              const drift = (t * 7) % 16;
              for (let gy = -1; gy < hh / 16 + 2; gy++)
                for (let gx = 0; gx < 3; gx++) {
                  const lx = x + 2 + gx * 15 + (gy % 2 ? 7 : 0) + Math.round(Math.sin(t * 2 + gy + gx)), ly = base - gy * 16 - 14 + drift;
                  k.fillStyle = hash2(gx, gy) > 0.5 ? "#5cff8a" : "#2fae4e";
                  LEAF.forEach((row, yy) => {
                    for (let xx = 0; xx < row.length; xx++) if (row[xx] === "#") k.fillRect(lx + xx, ly + yy, 1, 1);
                  });
                }
              for (let i = 0; i < bw; i += 4) R(x + i, y - 2 - Math.round((Math.sin(i * 0.9 + t * 3) + 1) * 2), 3, 5, i % 8 ? "#2fae4e" : "#5cff8a");
            } else if (g === 2) {
              // FLAMES: yellow at the bottom, orange, red tips that lick up and flicker, sparks
              for (let i = 0; i < bw; i += 2) {
                const lick = Math.sin(i * 0.45 + t * 9) * 3 + Math.sin(i * 0.21 - t * 6) * 2.5 + hash2(i, Math.floor(t * 12)) * 3;
                const top = y - 4 - lick, full = base - top;
                for (let yy = 0; yy < full; yy += 2) {
                  const f = yy / full;
                  R(x + i, base - yy - 2, 2, 2, f < 0.35 ? "#ffe04a" : f < 0.65 ? "#ffb02c" : f < 0.85 ? "#ff7a1c" : "#d8361c");
                }
              }
              for (let i = 0; i < 5; i++) {
                const p = (t * 0.9 + i / 5) % 1;
                k.globalAlpha = dim * (1 - p);
                R(x + 4 + hash2(i, Math.floor(t * 0.9 + i / 5)) * (bw - 8), y - 6 - p * 18, 2, 2, "#ffe04a");
              }
              k.globalAlpha = dim;
            } else if (g === 3) {
              // PINK BARK: a pink tree trunk with grooves and knots, blossom on top, petals falling
              R(x, y, bw, hh, "#b02a7c");
              for (let i = 0; i < bw; i += 5) {
                const dark = hash2(i, 3) > 0.45;
                for (let yy = 0; yy < hh; yy += 2) R(x + i + Math.round(Math.sin((yy + i * 7) * 0.12) * 1.5), y + yy, dark ? 2 : 1, 2, dark ? "#6e1650" : "#e666b0");
              }
              for (let i = 0; i < 3; i++) {
                const ky = y + 8 + hash2(i, 9) * Math.max(1, hh - 16), kx = x + 8 + hash2(i, 5) * (bw - 20);
                if (ky < base - 6) {
                  R(kx, ky, 8, 5, "#6e1650");
                  R(kx + 2, ky + 1, 4, 3, "#40082c");
                }
              }
              R(x, y, 2, hh, "#6e1650");
              R(x + bw - 2, y, 2, hh, "#6e1650");
              for (let i = 0; i < bw + 8; i += 6) R(x - 4 + i, y - 6 + Math.round(Math.sin(i * 1.3) * 2), 8, 7, i % 12 ? "#ff8ad0" : "#ffc0e8");
              for (let i = 0; i < 4; i++) {
                const p = (t * 0.35 + i / 4) % 1;
                R(x + 4 + i * 11 + Math.sin(t * 2 + i * 2) * 4, y + p * hh, 2, 2, "#ffc0e8");
              }
            } else {
              // ICE: a block of ice with cracks, a shine sliding over it, snow on top and icicles hanging from it
              R(x, y, bw, hh, "#7ad4ff");
              R(x, y, 3, hh, "#c8f0ff");
              R(x + bw - 4, y, 4, hh, "#3a9ad8");
              for (let i = 0; i < 4; i++) {
                const cx = x + 8 + hash2(i, 2) * (bw - 16), cy = y + 6 + hash2(i, 4) * Math.max(1, hh - 12);
                if (cy < base - 8) {
                  R(cx, cy, 1, 6, "#3a9ad8");
                  R(cx + 1, cy + 5, 4, 1, "#3a9ad8");
                  R(cx - 3, cy + 2, 3, 1, "#3a9ad8");
                }
              }
              k.rect(x, y, bw, hh);
              k.clip();
              const sh = ((t * 0.3) % 1) * (hh + bw) - bw;
              k.fillStyle = "rgba(255,255,255,0.55)";
              for (let i = 0; i < bw; i += 2) k.fillRect(x + i, y + sh + (bw - i), 2, 5);
              k.restore();
              k.save();
              R(x - 2, y - 4, bw + 4, 5, "#ffffff");
              R(x, y - 6, bw - 6, 2, "#ffffff");
              for (let i = 0; i < bw; i += 5) {
                const len = Math.min(hh - 1, 4 + Math.round(hash2(i, 7) * 11));
                for (let yy = 0; yy < len; yy++) R(x + i + (yy > len * 0.6 ? 1 : 0), y + 1 + yy, yy > len * 0.6 ? 1 : yy > len * 0.3 ? 2 : 3, 1, yy < 2 ? "#ffffff" : "#e0f6ff");
              }
              for (let i = 0; i < 4; i++)
                if (Math.sin(t * 5 + i * 2.3) > 0.7) {
                  const sx = x + 6 + hash2(i, 11) * (bw - 12), sy = y + 6 + hash2(i, 13) * Math.max(1, hh - 10);
                  R(sx - 2, sy, 5, 1, "#ffffff");
                  R(sx, sy - 2, 1, 5, "#ffffff");
                }
            }
            k.restore();
            if (S.sel === g) {
              k.strokeStyle = "#ffffff";
              k.lineWidth = 2;
              k.strokeRect(x - 1, y - 1, bw + 2, hh + 2);
            }
          } else R(x, base - 1, bw, 1, GROUPS[g].bar);
          k.globalAlpha = S.sel && S.sel !== g ? 0.35 : 1;
          k.textAlign = "center";
          k.font = `8px ${S.font}, monospace`;
          k.fillStyle = "#ffffff";
          k.fillText(String(n[g]), x + bw / 2, y - (g === 2 ? 20 : 15));
          k.fillText(String(g), x + bw / 2, base + 10);
          k.font = `5px ${S.font}, monospace`;
          k.fillStyle = GROUPS[g].dot;
          k.fillText(GROUPS[g].name, x + bw / 2, base + 22);
          k.globalAlpha = 1;
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const pickSel = (g: number) => setSel((s) => (s === g ? 0 : g));
  const chartClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * CH.W;
    const g = Math.floor((x - CH.L) / ((CH.W - CH.L - 6) / 4)) + 1;
    if (g >= 1 && g <= 4) pickSel(g);
  };

  const sorted = guesses.slice().sort((a, b) => a.r - b.r);
  const barW = (r: number) => Math.max(3, 100 * (1 - Math.log(r) / Math.log(words.length + 1)));
  const row = (g: Guess, cls: string, key: string) => (
    <div key={key} className={`pr-row pr-k${groupOf(g.r)} ${cls} ${sel && groupOf(g.r) !== sel ? "pr-dim" : ""}`}>
      <div className="pr-bar" style={{ width: `${barW(g.r).toFixed(1)}%` }} />
      <span>
        {g.w.toUpperCase()}
        {g.hint && g.r !== 1 ? " (hint)" : ""}
      </span>
      <span>{g.r}</span>
    </div>
  );
  const tapRadar = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const w = scope.current?.hit((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, { ...live.current, foeColors: FOE_COLORS, still: false }) ?? "";
    setPicked((p) => (p === w ? "" : w));
  };

  // ---- the pieces, used by the computer page and by the phone app
  const vsBlock = (
    <>
          {rival && !practice && (
            <div className="pr-vs">
              <b>{rival.name}</b> FOUND TODAY&apos;S WORD IN <b>{rival.g}</b> {rival.g === 1 ? "GUESS" : "GUESSES"}. {over ? (won ? (mineCount < rival.g ? `YOU WIN: ${mineCount} vs ${rival.g}!` : mineCount === rival.g ? "A DRAW!" : `${rival.name} WINS: ${rival.g} vs ${mineCount}.`) : `${rival.name} WINS.`) : "BEAT THAT."}
            </div>
          )}
          {versus && (
            <div className="pr-vs">
              {waitLeft > 0 ? (
                <>
                  GET READY... <b>{waitLeft}</b>
                </>
              ) : (
                foes.map((f, i) => (
                  <div key={i}>
                    <span style={{ display: "inline-block", width: 7, height: 7, border: `2px solid ${FOE_COLORS[i % FOE_COLORS.length]}`, marginRight: 6, verticalAlign: "middle" }} />
                    VS <b>{f.name}</b> · {f.n} {f.n === 1 ? "GUESS" : "GUESSES"} · CLOSEST <b style={{ color: f.best ? GROUPS[groupOf(f.best)].dot : "#fff" }}>{f.best || "-"}</b>
                    {f.won ? " · FOUND IT" : f.done ? " · GAVE UP" : ""}
                  </div>
                ))
              )}
            </div>
          )}

    </>
  );
  const askBox = (
          <form
            className="pr-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) guess(text);
              setText("");
              if (text.trim()) inputRef.current?.focus();
            }}
          >
            <input ref={inputRef} enterKeyHint="send" inputMode="text" autoCorrect="off" onPointerUp={(e) => e.stopPropagation()} value={text} onChange={(e) => setText(e.target.value)} disabled={over || waitLeft > 0} autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={24} placeholder={waitLeft > 0 ? "get ready..." : over ? (practice ? "round over" : "done for today") : "type any word"} aria-label="Your guess" />
            <button className="pr-go" disabled={over || waitLeft > 0} onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()}>
              PING
            </button>
          </form>
  );
  const statLine = (
          <div className="pr-stats">
            <span>
              GUESSES <b>{mineCount}</b>
            </span>
            <span>
              HINTS <b>{hints}</b>
            </span>
            <span>
              CLOSEST <b>{sorted.length ? sorted[0].r : "-"}</b>
            </span>
            <span className="pr-leaves">
              <LeafIcon /> <b>{leaves}</b>
            </span>
          </div>
  );
  const resultBoard = (
    <>
          {over && (
            <div className="pr-dash">
              <h2>
                {versus ? (won ? "YOU WON" : foeWon ? `${foe?.name ?? "THEY"} WON` : duel!.players.every((x) => x.done) ? "NOBODY WON" : "YOU GAVE UP") : won ? "FOUND IT" : "GAVE UP"}: {words[0].toUpperCase()}
              </h2>
              <div className="pr-big">
                {won ? "in" : "after"} {mineCount} {mineCount === 1 ? "guess" : "guesses"}
                {hints ? ` and ${hints} ${hints === 1 ? "hint" : "hints"}` : ""}
                {!practice && (
                  <>
                    {" "}
                    · <b>{points} POINTS</b> · +{Math.round(points / 2)} <LeafIcon size={10} />
                  </>
                )}
              </div>
              <div className="pr-tiles">
                {[1, 2, 3, 4].map((g) => (
                  <button key={g} type="button" className={`pr-tile ${sel === g ? "pr-sel" : ""}`} onClick={() => pickSel(g)}>
                    <b style={{ color: GROUPS[g].dot }}>{tally[g]}</b>
                    <span>
                      {g} · {GROUPS[g].name}
                    </span>
                  </button>
                ))}
                <div className="pr-tile">
                  <b>{hints}</b>
                  <span>HINTS</span>
                </div>
              </div>
              <div className="pr-chart">
                <canvas ref={chartRef} width={CH.W * 2} height={CH.H * 2} onClick={chartClick} role="img" aria-label="How many of your guesses landed in each group: the counters above say the same and can be clicked" />
              </div>
              <div className="pr-cap">{sel ? "ITS DOTS ARE FLASHING ON THE RADAR · CLICK AGAIN TO CLEAR" : "CLICK A COLUMN TO LIGHT UP ITS DOTS ON THE RADAR"}</div>
              <div className="pr-path">
                {guesses.map((g, i) => (g.r === 1 ? <i key={i} className="pr-leafsq" title={g.w} /> : <i key={i} style={{ background: GROUPS[groupOf(g.r)].bar, opacity: g.hint ? 0.45 : 1 }} title={`${g.w} ${g.r}`} />))}
              </div>
              <div className="pr-cap">YOUR PATH, FIRST GUESS TO LAST (faded = a hint)</div>
              <div className="pr-tools">
                <button type="button" onClick={copyResult}>
                  {copied ? "COPIED" : "COPY RESULT"}
                </button>
                {versus ? (
                  <>
                    <button type="button" className="pr-go" onClick={() => void duelCall("again", { code: duel!.code })}>
                      REMATCH
                    </button>
                    <button type="button" onClick={backToDaily}>
                      LEAVE THE ROOM
                    </button>
                  </>
                ) : practice ? (
                  <>
                    <button type="button" onClick={startPractice}>
                      ANOTHER WORD
                    </button>
                    <button type="button" onClick={backToDaily}>
                      BACK TO TODAY
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={startPractice}>
                    PRACTICE
                  </button>
                )}
              </div>
              {versus && over && <div className="pr-cap">REMATCH STARTS A NEW WORD FOR EVERYONE IN THE ROOM (ONCE SOMEBODY FOUND IT, OR EVERYBODY GAVE UP).</div>}
              {!practice && (
                <div className="pr-next">
                  NEXT WORD IN <b>{left}</b>
                </div>
              )}
            </div>
          )}

          {/* the boards: put your name on after a daily round */}
          {over && !practice && (
            <div className="pr-boards">
              {boards?.mine ? (
                <div className="pr-cap">
                  YOU&apos;RE ON THE BOARD AS <b style={{ color: "#fff" }}>{boards.mine.name}</b> · {boards.mine.points} POINTS
                </div>
              ) : won ? (
                <>
                <div className="pr-callhead">▼ PUT YOUR NAME ON THE BOARD ▼</div>
                <form
                  className="pr-form pr-callout"
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveName();
                  }}
                >
                  <input value={name} onChange={(e) => setName(e.target.value.toUpperCase().slice(0, 12))} maxLength={12} placeholder="your name" aria-label="Your name for the board" autoComplete="off" />
                  <button className="pr-go" disabled={saving}>
                    {saving ? "..." : "POST SCORE"}
                  </button>
                </form>
                </>
              ) : (
                <div className="pr-cap">GIVING UP IS 0 POINTS: NO BOARD TODAY. COME BACK TOMORROW.</div>
              )}
              {nameMsg && <div className="pr-msg">{nameMsg}</div>}
            </div>
          )}

    </>
  );
  const lastRow = last && last.r > 1 ? row(last, "pr-last", "last") : null;
  const allRows = sorted.map((g) => row(g, g.r === 1 ? "pr-win" : "", g.w));
  const boardPanels = (
    <>
          <div className="pr-panel pr-bd">
            <Drips />
            <h3>TODAY · #{day}</h3>
            <div className="pr-cap">{boards ? `${boards.players} ${boards.players === 1 ? "PLAYER" : "PLAYERS"} TODAY` : "LOADING..."}</div>
            {boards && boards.top.length === 0 && <div className="pr-cap">NOBODY YET. BE THE FIRST.</div>}
            {boards?.top.map((e, i) => (
              <div key={e.name} className={`pr-line ${boards.mine?.name === e.name ? "pr-me" : ""}`}>
                <span>
                  {i + 1}. {e.name}
                </span>
                <span>
                  {e.points} · {e.guesses}G
                </span>
              </div>
            ))}
          </div>
          <div className="pr-panel pr-bd">
            <Drips />
            <h3>THIS WEEK</h3>
            <div className="pr-cap">{boards ? (boards.daysLeft === 0 ? "LAST DAY OF THE WEEK" : `${boards.daysLeft} ${boards.daysLeft === 1 ? "DAY" : "DAYS"} LEFT · EVERY DAY'S POINTS ADD UP`) : ""}</div>
            {boards && boards.week.length === 0 && <div className="pr-cap">NOBODY YET.</div>}
            {boards?.week.map((e, i) => (
              <div key={e.name} className={`pr-line ${boards.mine?.name === e.name ? "pr-me" : ""}`}>
                <span>
                  {i + 1}. {e.name}
                </span>
                <span>{e.points}</span>
              </div>
            ))}
          </div>
    </>
  );
  const radarPic = <canvas ref={radarRef} width={252} height={252} className="pr-radar" onClick={tapRadar} aria-hidden="true" />;
  const dogPic = <canvas ref={dogRef} width={336} height={192} className="pr-dog" aria-hidden="true" />;
  const legend = (
    <div className="pr-legend">
      {[1, 2, 3, 4].map((g) => (
        <div key={g}>
          <span className="pr-dot" style={{ background: GROUPS[g].dot }} />
          {GROUPS[g].name.toLowerCase()} <i>{["1 to 100", "101 to 500", "501 to 1,500", "over 1,500"][g - 1]}</i>
        </div>
      ))}
    </div>
  );
  const how = (
    <div className="pr-how">
      Every word you ping gets a number. <b>1 is the secret word.</b> The lower the number, the closer your word is in meaning. One word a day, the same for everyone. Fewer guesses = more points.
    </div>
  );
  const subLine = versus ? `HEAD TO HEAD · ROOM ${duel!.code} · ROUND ${duel!.round} · ${duel!.players.length} PLAYERS` : practice ? "PRACTICE · DOESN'T COUNT" : `THE DAILY SECRET WORD · #${day}`;
  const goBack = () => {
    try {
      sessionStorage.setItem("pinkmane-open-games", "1");
    } catch {}
  };
  const closeSheet = () => setSheet("");

  return (
    <div ref={rootRef} className={`pr-root ${liq ? "pr-liq" : ""} ${phone ? "pr-phone" : ""} ${keys ? "pr-keys" : ""} ${over ? "pr-isover" : ""}`} style={{ fontFamily: pixelFont }}>
      <Liquid onReady={() => setLiq(true)} />
      {phone ? (
        <div className="pr-app">
          {/* THE TOP BAR */}
          <div className="pr-top">
            <Drips />
            <a className="pr-ic" href="/" onClick={goBack} aria-label="Back to the games">
              ←
            </a>
            <div className="pr-name">
              <b>PINK RADAR</b>
              <span>{versus ? `ROOM ${duel!.code} · ROUND ${duel!.round}` : practice ? "PRACTICE" : `TODAY'S WORD · #${day}`}</span>
            </div>
            <button type="button" className="pr-ic pr-leafbtn" onClick={() => setShop(true)} aria-label="Dog shop">
              <LeafIcon size={13} /> {leaves}
            </button>
            <FullscreenBlinkButton className="pr-fsauto" />
          </div>
          {/* THE RADAR AND THE DOG */}
          <div className="pr-hero">
            {radarPic}
            <button type="button" className="pr-pup" onClick={pickDog} aria-label="Switch dog: PINK BARK, PINK BARKILLA or BARKIE">
              <em>{dogSay}</em>
              {dogPic}
              <span>
                <span className="pr-sym">{dog.sym}</span> {dog.name}
              </span>
            </button>
          </div>
          {/* THE BOX YOU TYPE IN (always in view, right above the keyboard's part of the screen) */}
          {!over && (
            <div className="pr-ask">
              {askBox}
              <div className="pr-msg" role="status">
                {msg}
              </div>
            </div>
          )}
          {/* ONLY THIS SCROLLS */}
          <div className="pr-list" ref={listRef}>
            {vsBlock}
            {resultBoard}
            {!over && lastRow && (
              <div className="pr-lastwrap">
                <small>YOUR LAST PING</small>
                {lastRow}
              </div>
            )}
            {!over && guesses.length === 0 && (
              <div className="pr-empty">
                {how}
                {legend}
              </div>
            )}
            {guesses.length > 0 && <small className="pr-listhead">{over ? "ALL YOUR WORDS" : `${mineCount} ${mineCount === 1 ? "GUESS" : "GUESSES"}${hints ? ` · ${hints} ${hints === 1 ? "HINT" : "HINTS"}` : ""} · CLOSEST FIRST`}</small>}
            {allRows}
          </div>
          {/* THE BUTTONS */}
          <div className="pr-tabs">
            {over ? (
              <button type="button" onClick={startPractice} disabled={versus}>
                PRACTICE
              </button>
            ) : (
              <button type="button" onClick={giveHint}>
                HINT
              </button>
            )}
            <button type="button" onClick={() => setSheet("board")}>
              BOARD
            </button>
            <button type="button" onClick={() => setShop(true)}>
              DOG SHOP
            </button>
            <button type="button" onClick={() => setSheet("more")}>
              MORE
            </button>
          </div>
          {sheet && (
            <div className="pr-sheetwrap" onClick={(e) => e.target === e.currentTarget && closeSheet()}>
              <div className="pr-sheet" role="dialog" aria-label={sheet === "board" ? "The boards" : "More"}>
                <button type="button" className="pr-x" onClick={closeSheet} aria-label="Close">
                  ✕
                </button>
                {sheet === "board" ? (
                  boardPanels
                ) : sheet === "how" ? (
                  <>
                    <h3>HOW TO PLAY</h3>
                    {how}
                    {legend}
                    <div className="pr-how">Tap a dot on the radar to see its word. A hint costs 8 points, every extra guess 2.</div>
                  </>
                ) : (
                  <div className="pr-menu">
                    <h3>MORE</h3>
                    {!versus && (
                      <button type="button" onClick={() => (closeSheet(), setDuelOpen(true))}>
                        HEAD TO HEAD
                      </button>
                    )}
                    {!versus && (
                      <button type="button" onClick={invite}>
                        INVITE A FRIEND
                      </button>
                    )}
                    {!versus && !practice && (
                      <button type="button" onClick={startPractice}>
                        PRACTICE A RANDOM WORD
                      </button>
                    )}
                    {practice && (
                      <button type="button" onClick={backToDaily}>
                        {versus ? "LEAVE THE ROOM" : "BACK TO TODAY'S WORD"}
                      </button>
                    )}
                    <button type="button" onClick={() => setSheet("how")}>
                      HOW TO PLAY
                    </button>
                    {!over && (
                      <button type="button" className="pr-quit" onClick={() => (closeSheet(), giveUp())}>
                        GIVE UP (SHOWS THE WORD)
                      </button>
                    )}
                    {shared && <div className="pr-msg">{shared}</div>}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
          <a className="pr-back" href="/" onClick={goBack}>
            ← GAMES
          </a>
          {/* FULL SCREEN, next to it (it shines and blinks for a few seconds when you arrive) */}
          <FullscreenBlinkButton className="pr-back pr-full" />
          <div className="pr-wrap">
            {/* (a div, NOT a <main>: opened from the Home Screen, the site makes every <main> exactly as tall as the screen) */}
            <div className="pr-panel pr-main">
              <Drips />
              <h1 className="pr-title">PINK RADAR</h1>
              <div className="pr-sub">{subLine}</div>
              {vsBlock}
              {askBox}
              <div className="pr-msg" role="status">
                {msg}
              </div>
              {statLine}
              {resultBoard}
              {lastRow && <div className="pr-lastwrap">{lastRow}</div>}
              <div>{allRows}</div>
          <div className="pr-tools">
            {!over && (
              <>
                <button type="button" onClick={giveHint}>
                  HINT
                </button>
                <button type="button" onClick={giveUp}>
                  GIVE UP
                </button>
              </>
            )}
            {practice && !versus && !over && (
              <button type="button" onClick={backToDaily}>
                BACK TO TODAY
              </button>
            )}
            <button type="button" onClick={() => setShop(true)}>
              DOG SHOP
            </button>
            {!versus && (
              <>
                <button type="button" onClick={invite}>
                  INVITE A FRIEND
                </button>
                <button type="button" onClick={() => setDuelOpen(true)}>
                  HEAD TO HEAD
                </button>
              </>
            )}
            {versus && !over && (
              <button type="button" onClick={backToDaily}>
                LEAVE THE ROOM
              </button>
            )}
          </div>
              {shared && <div className="pr-msg">{shared}</div>}
            </div>
            <aside className="pr-side">
              <div className="pr-panel pr-center">
                <Drips />
                {radarPic}
                {dogPic}
                <div className="pr-dogsay">{dogSay}</div>
                <button type="button" className="pr-sex" onClick={pickDog} aria-label="Switch dog: PINK BARK, PINK BARKILLA or BARKIE">
                  <span className="pr-sym">{dog.sym}</span> {dog.name}
                </button>
                {legend}
                {how}
              </div>
              {boardPanels}
            </aside>
          </div>
        </>
      )}

      {duelOpen && (
        <div className="pr-shopwrap" onClick={(e) => e.target === e.currentTarget && !duel && setDuelOpen(false)}>
          <div className="pr-panel pr-shop" role="dialog" aria-label="Head to head">
            <h2 className="pr-title" style={{ fontSize: 18 }}>
              HEAD TO HEAD
            </h2>
            {!duel ? (
              <>
                <div className="pr-cap">2 TO 8 PLAYERS, ONE SECRET WORD. THE FIRST TO FIND IT WINS. IT DOESN&apos;T TOUCH YOUR DAILY WORD.</div>
                <div className="pr-form" style={{ marginTop: 10 }}>
                  <input value={name} onChange={(e) => setName(e.target.value.toUpperCase().slice(0, 12))} maxLength={12} placeholder="your name" aria-label="Your name" autoComplete="off" />
                </div>
                <div className="pr-tools">
                  <button type="button" className="pr-go" onClick={makeRoom}>
                    MAKE A ROOM
                  </button>
                </div>
                <div className="pr-cap" style={{ marginTop: 14 }}>
                  OR JOIN A FRIEND&apos;S ROOM WITH THEIR CODE
                </div>
                <div className="pr-form">
                  <input value={duelCode} onChange={(e) => setDuelCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4))} maxLength={4} placeholder="code" aria-label="Room code" autoComplete="off" />
                  <button type="button" className="pr-go" onClick={joinRoom}>
                    JOIN
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="pr-cap">YOUR ROOM CODE</div>
                <div className="pr-code">{duel.code}</div>
                <div className="pr-cap">TELL YOUR FRIENDS THE CODE, OR SEND THEM THE LINK (UP TO 8 PLAYERS).</div>
                <div className="pr-cap" style={{ marginTop: 10 }}>
                  IN THE ROOM ({duel.players.length}):
                </div>
                {duel.players.map((pl, i) => (
                  <div key={i} className={`pr-line ${i === duel.seat ? "pr-me" : ""}`}>
                    <span>
                      {i + 1}. {pl.name}
                    </span>
                    <span>{i === 0 ? "HOST" : ""}</span>
                  </div>
                ))}
                <div className="pr-tools">
                  {duel.seat === 0 && (
                    <button type="button" className="pr-go" disabled={duel.players.length < 2} onClick={() => void duelCall("start", { code: duel.code })}>
                      START
                    </button>
                  )}
                  <button type="button" onClick={() => void share(roomLink(), `Play me at PINK RADAR. Room code ${duel.code}:`)}>
                    SEND THE LINK
                  </button>
                  <button type="button" onClick={backToDaily}>
                    LEAVE
                  </button>
                </div>
                <div className="pr-msg pr-wait">{duel.seat === 0 ? (duel.players.length < 2 ? "WAITING FOR SOMEONE TO JOIN..." : "PRESS START WHEN EVERYONE IS IN") : `WAITING FOR ${duel.players[0].name} TO START...`}</div>
              </>
            )}
            {duelMsg && <div className="pr-msg">{duelMsg}</div>}
            {shared && <div className="pr-msg">{shared}</div>}
            {!duel && (
              <div className="pr-tools">
                <button type="button" onClick={() => setDuelOpen(false)}>
                  CLOSE
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {shop && (
        <div className="pr-shopwrap" onClick={(e) => e.target === e.currentTarget && setShop(false)}>
          <div className="pr-panel pr-shop" role="dialog" aria-label="Dog shop">
            <h2 className="pr-title" style={{ fontSize: 18 }}>
              DOG SHOP
            </h2>
            <div className="pr-cap">
              YOU HAVE <LeafIcon /> <b style={{ color: "#fff" }}>{leaves}</b> · A DAY PAYS HALF ITS POINTS IN LEAVES
            </div>
            <div className="pr-coats">
              {COATS.map((c) => {
                const have = owned.includes(c.id);
                return (
                  <button key={c.id} type="button" className={`pr-coat ${coat === c.id ? "pr-sel" : ""}`} onClick={() => buyOrWear(c)} disabled={!have && leaves < c.price}>
                    <DogPic coat={c} kind={kind} />
                    <b>{c.name}</b>
                    <span>
                      {coat === c.id ? "ON" : have ? "WEAR" : (
                        <>
                          <LeafIcon size={10} /> {c.price}
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="pr-tools">
              <button type="button" onClick={pickDog}>
                <span className="pr-sym">{dog.sym}</span> {dog.name}
              </button>
              <button type="button" onClick={() => setShop(false)}>
                CLOSE
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .pr-root { min-height: 100vh; background: #0b0614; color: #fff; font-size: 10px; line-height: 1.5; padding: 44px 12px 40px; display: flex; justify-content: center; }
        .pr-root * { box-sizing: border-box; }
        /* OPENED FROM THE HOME SCREEN the page itself is locked to the screen (see Fullscreen.tsx), so THIS is what scrolls:
           the whole Pink Radar page, top to bottom, like in Safari. */
        html.pm-standalone .pr-root:not(.pr-phone) { position: fixed; inset: 0; min-height: 0; overflow-x: hidden; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; }
        /* THE BACKGROUND PICTURE (public/radar/bg.jpg): behind everything, faded and a little soft so it doesn't pull focus.
           More of it: raise opacity (0.2 = faint, 0.5 = strong). Another picture: replace the file. */
        .pr-root::before { content: ""; position: fixed; inset: 0; background: url(/radar/bg.jpg) center top / auto 100vh repeat-x; opacity: 0.2; filter: blur(1px); pointer-events: none; z-index: 0; }
        /* (zoomed out: the WHOLE picture fits the height of the screen, and it repeats side by side on a wide screen) */
        .pr-vs { border: 2px solid #ffd84a; background: #120a20; padding: 8px; font-size: 8px; color: #d8cbee; margin: 0 0 10px; line-height: 1.8; overflow-wrap: anywhere; }
        .pr-vs b { color: #fff; }
        .pr-code { font-size: 34px; letter-spacing: 6px; color: #ffd84a; text-align: center; margin: 8px 0; }
        .pr-wait { animation: pr-blink 0.9s steps(2, jump-none) infinite; }
        .pr-wrap { position: relative; z-index: 1; }
        .pr-liquid { position: fixed; inset: 0; width: 100%; height: 100%; display: block; opacity: 0; pointer-events: none; z-index: 0; }
        .pr-liq .pr-liquid { opacity: 0.2; }
        .pr-liq::before { display: none; }
        /* POST SCORE: the name box blinks and shines until you've posted, so nobody misses it */
        .pr-callhead { font-size: 8px; color: #ffd84a; text-align: center; margin: 4px 0 8px; animation: pr-blink 0.9s steps(2, jump-none) infinite; }
        .pr-callout { padding: 6px; border: 2px solid #ffd84a; background: #2a1640; animation: pr-glow 1.1s ease-in-out infinite; }
        .pr-callout input { border-color: #ffd84a; }
        .pr-callout .pr-go { position: relative; overflow: hidden; background: #ffd84a; }
        .pr-callout .pr-go::after { content: ""; position: absolute; top: -20%; bottom: -20%; width: 40%; left: -60%; background: linear-gradient(100deg, transparent, rgba(255,255,255,0.95), transparent); transform: skewX(-20deg); animation: pr-shine 1.6s ease-in-out infinite; }
        @keyframes pr-blink { 0% { opacity: 1; } 100% { opacity: 0.25; } }
        @keyframes pr-glow { 0%, 100% { box-shadow: 0 0 0 0 rgba(255,216,74,0); border-color: #ffd84a; } 50% { box-shadow: 0 0 18px 4px rgba(255,216,74,0.85); border-color: #ffffff; } }
        @keyframes pr-shine { 0% { left: -60%; } 60%, 100% { left: 130%; } }
        @media (prefers-reduced-motion: reduce) { .pr-callhead, .pr-callout, .pr-callout .pr-go::after { animation: none; } .pr-callout { box-shadow: 0 0 12px 2px rgba(255,216,74,0.6); } }
        .pr-back { position: fixed; left: max(10px, env(safe-area-inset-left)); top: calc(env(safe-area-inset-top, 0px) + 10px); z-index: 5; color: #fff; text-decoration: none; font-size: 9px; background: #2a1640; border: 2px solid #6a4c8c; padding: 7px 9px; }
        .pr-back:hover, .pr-back:focus-visible { border-color: #fff; outline: none; }
        button.pr-back { font-family: inherit; cursor: pointer; }
        .pr-back.pr-full { left: calc(max(10px, env(safe-area-inset-left)) + 102px); }
        @media (pointer: coarse) { .pr-back.pr-full { left: calc(max(10px, env(safe-area-inset-left)) + 110px); } }
        /* ON A PHONE the back button sits clearly BELOW the clock / the notch (it couldn't be tapped up there) and is bigger
           to hit; the page starts lower to make room. Opened from the home screen like an app: at least 54px down. */
        @media (pointer: coarse) {
          .pr-back { top: calc(env(safe-area-inset-top, 0px) + 14px); padding: 10px 12px; }
          .pr-root { padding-top: calc(env(safe-area-inset-top, 0px) + 60px); }
        }
        @media (pointer: coarse) and (display-mode: standalone) {
          .pr-back { top: max(54px, calc(env(safe-area-inset-top, 0px) + 14px)); }
          .pr-root { padding-top: max(100px, calc(env(safe-area-inset-top, 0px) + 60px)); }
        }
        .pr-wrap { width: 100%; max-width: 980px; display: grid; grid-template-columns: minmax(0, 1fr) 330px; gap: 18px; align-items: start; }
        .pr-side { display: grid; gap: 16px; }
        .pr-panel { background: #1c1030; border: 2px solid ${PINK}; padding: 14px; min-width: 0; position: relative; }
        /* the dripping goo: over the panel's edges, never in the way of a click (it hangs ${DRIP_ROOM}px below the panel) */
        .pr-drips { position: absolute; left: -2px; top: -2px; width: calc(100% + 4px); height: calc(100% + 4px + ${DRIP_ROOM}px); image-rendering: pixelated; pointer-events: none; z-index: 3; }
        .pr-center { text-align: center; }
        .pr-title { margin: 0; color: ${PINK}; font-size: 24px; letter-spacing: 1px; text-shadow: 3px 3px 0 #4a1a5c; line-height: 1.2; }
        .pr-sub { color: #b9a6d6; font-size: 8px; margin: 8px 0 14px; }
        .pr-root h3 { margin: 0 0 6px; font-size: 11px; color: ${PINK}; }
        .pr-root button { font: inherit; color: #fff; background: #2a1640; border: 2px solid #6a4c8c; padding: 9px 10px; cursor: pointer; }
        .pr-root button:hover:not(:disabled), .pr-root button:focus-visible { border-color: #fff; background: #4a2068; outline: none; }
        .pr-root button:disabled { opacity: 0.5; cursor: default; }
        .pr-form { display: flex; gap: 8px; }
        .pr-form input { flex: 1; min-width: 0; font: inherit; font-size: 12px; padding: 11px 10px; background: #0b0614; color: #fff; border: 2px solid #6a4c8c; text-transform: uppercase; }
        .pr-form input:focus { outline: none; border-color: ${PINK}; }
        .pr-root .pr-go { background: ${PINK}; color: #0b0614; border-color: #fff; }
        .pr-root .pr-go:hover:not(:disabled) { background: #ff8ae0; }
        .pr-msg { min-height: 16px; margin: 10px 0 4px; font-size: 9px; color: #ffd84a; overflow-wrap: anywhere; }
        .pr-stats { display: flex; gap: 14px; font-size: 8px; color: #b9a6d6; margin: 4px 0 10px; flex-wrap: wrap; align-items: center; }
        .pr-stats b { color: #fff; }
        .pr-leaves { margin-left: auto; }
        .pr-row { position: relative; display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 8px 9px; margin-top: 6px; border: 2px solid #3a2658; background: #120a20; overflow: hidden; font-size: 10px; }
        .pr-row .pr-bar { position: absolute; left: 0; top: 0; bottom: 0; opacity: 0.85; }
        .pr-row span { position: relative; z-index: 1; text-shadow: 1px 1px 0 #0b0614; overflow-wrap: anywhere; }
        .pr-k1 .pr-bar { background: #2fae4e; } .pr-k2 .pr-bar { background: #c79a12; } .pr-k3 .pr-bar { background: #b02a7c; } .pr-k4 .pr-bar { background: #3a9ad8; }
        .pr-row.pr-last { border-color: #fff; } .pr-row.pr-win { border-color: #ffd84a; } .pr-row.pr-dim { opacity: 0.28; }
        .pr-lastwrap { margin: 10px 0; border-bottom: 2px dashed #3a2658; padding-bottom: 10px; }
        .pr-tools { display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap; }
        .pr-dash { border: 2px solid #ffd84a; background: #120a20; padding: 12px; margin: 6px 0 12px; }
        .pr-dash h2 { margin: 0 0 6px; font-size: 13px; color: #ffd84a; line-height: 1.4; overflow-wrap: anywhere; }
        .pr-big { font-size: 8px; color: #d8cbee; margin-bottom: 10px; line-height: 1.8; }
        .pr-big b { color: #fff; }
        .pr-tiles { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
        @media (max-width: 520px) { .pr-tiles { grid-template-columns: repeat(3, 1fr); } }
        .pr-root .pr-tile { border: 2px solid #3a2658; background: none; padding: 8px 2px; text-align: center; display: block; width: 100%; margin: 0; }
        .pr-root .pr-tile.pr-sel, .pr-root .pr-coat.pr-sel { border-color: #fff; background: #2a1640; }
        .pr-tile b { display: block; font-size: 15px; margin-bottom: 4px; }
        .pr-tile span { font-size: 7px; color: #b9a6d6; line-height: 1.6; display: block; }
        .pr-chart { margin-top: 12px; border: 2px solid #3a2658; padding: 8px 8px 4px; background: #0b0614; }
        .pr-chart canvas { display: block; width: 100%; height: auto; cursor: pointer; }
        .pr-cap { font-size: 7.5px; color: #b9a6d6; margin: 6px 0 2px; line-height: 1.7; }
        .pr-path { display: flex; flex-wrap: wrap; gap: 3px; margin: 12px 0 4px; }
        .pr-path i { width: 12px; height: 12px; display: block; }
        .pr-path .pr-leafsq { background: #5cff8a; outline: 2px solid #fff; }
        .pr-next { margin-top: 12px; font-size: 8px; color: #b9a6d6; } .pr-next b { color: #fff; }
        .pr-boards { margin: 0 0 12px; }
        .pr-radar { width: 100%; max-width: 300px; height: auto; cursor: pointer; display: block; margin: 0 auto; }
        .pr-dog { width: 100%; max-width: 252px; height: auto; image-rendering: pixelated; display: block; margin: 0 auto; }
        .pr-dogpic { width: 126px; max-width: 100%; height: auto; image-rendering: pixelated; display: block; margin: 0 auto; }
        .pr-dogsay { font-size: 8px; color: #ffd84a; min-height: 14px; margin: 2px 0 6px; }
        .pr-sex { font-size: 8px; }
        .pr-sym { font-family: system-ui, "Segoe UI Symbol", sans-serif; font-size: 13px; line-height: 1; vertical-align: -1px; }
        .pr-legend { font-size: 7.5px; color: #b9a6d6; line-height: 2.1; text-align: left; margin-top: 12px; }
        .pr-dot { display: inline-block; width: 8px; height: 8px; margin-right: 6px; vertical-align: -1px; }
        .pr-how { font-size: 8px; color: #d8cbee; line-height: 1.9; margin-top: 12px; text-align: left; }
        .pr-line { display: flex; justify-content: space-between; gap: 8px; font-size: 8px; padding: 5px 0; border-bottom: 1px dashed #3a2658; }
        .pr-line.pr-me { color: #ffd84a; }
        .pr-shopwrap { position: fixed; inset: 0; background: rgba(5, 2, 10, 0.8); display: flex; align-items: center; justify-content: center; padding: 12px; z-index: 10; }
        .pr-shop { width: 100%; max-width: 560px; max-height: 92vh; overflow: auto; }
        .pr-coats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 10px; }
        @media (max-width: 480px) { .pr-coats { grid-template-columns: repeat(2, 1fr); } }
        .pr-root .pr-coat { padding: 8px 4px; text-align: center; }
        .pr-coat b { display: block; font-size: 7px; margin: 4px 0; font-weight: normal; }
        .pr-coat span { font-size: 7px; color: #b4ff8c; }
        .pr-legend i { font-style: normal; opacity: 0.65; margin-left: 4px; }
        /* ============ ON A PHONE: AN APP ============ (these rules come last on purpose) */
        .pr-root.pr-phone { position: fixed; left: 0; top: 0; right: 0; bottom: auto; height: 100dvh; min-height: 0; padding: 0; display: block; overflow: hidden; font-size: 10px; touch-action: manipulation; overscroll-behavior: none; -webkit-text-size-adjust: 100%; }
        .pr-app { position: relative; z-index: 1; height: 100%; display: flex; flex-direction: column; max-width: 560px; margin: 0 auto; padding: 0 env(safe-area-inset-right, 0px) 0 env(safe-area-inset-left, 0px); }
        .pr-top .pr-drips { z-index: 1; } .pr-top > :not(.pr-drips) { position: relative; z-index: 2; }
        .pr-phone button { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
        .pr-phone button:active:not(:disabled) { transform: translateY(2px); }
        .pr-top { position: relative; background: #1c1030; border-bottom: 2px solid ${PINK}; margin-bottom: 8px; display: flex; align-items: center; gap: 8px; padding: calc(env(safe-area-inset-top, 0px) + 8px) 14px 8px; flex: 0 0 auto; }
        .pr-top .pr-ic { min-width: 44px; height: 44px; padding: 0 10px; display: flex; align-items: center; justify-content: center; gap: 6px; background: #1c1030; border: 2px solid #6a4c8c; color: #fff; text-decoration: none; font-size: 12px; }
        .pr-top .pr-leafbtn { font-size: 10px; color: #b4ff8c; }
        .pr-name { flex: 1; min-width: 0; text-align: center; }
        .pr-name b { display: block; color: ${PINK}; font-size: 14px; font-weight: normal; text-shadow: 2px 2px 0 #4a1a5c; }
        .pr-name span { display: block; margin-top: 5px; font-size: 8px; color: #b9a6d6; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .pr-root.pr-phone .pr-fsauto { display: none; }
        .pr-hero { position: relative; flex: 0 0 auto; display: flex; align-items: center; justify-content: center; padding: 2px 10px 6px; }
        .pr-phone .pr-radar { width: min(66vw, 35vh); max-width: none; height: auto; flex: 0 0 auto; image-rendering: auto; margin-right: 27vw; }
        .pr-root.pr-phone .pr-pup { position: absolute; right: 8px; bottom: 6px; width: 34vw; max-width: 170px; background: none; border: 0; padding: 0; text-align: center; font-size: 8px; color: #d8cbee; }
        .pr-pup em { display: inline-block; font-style: normal; font-size: 8px; line-height: 1.5; color: #1c1030; background: #fff; padding: 5px 7px; margin-bottom: 5px; position: relative; max-width: 100%; }
        .pr-pup em::after { content: ""; position: absolute; left: 50%; bottom: -5px; width: 6px; height: 6px; background: #fff; }
        .pr-phone .pr-dog { max-width: none; width: 100%; }
        .pr-phone .pr-pup > span { display: block; margin-top: 4px; white-space: nowrap; }
        .pr-ask { flex: 0 0 auto; padding: 4px 10px 2px; }
        /* 16px and not smaller: an iPhone zooms the whole page in when you tap a box with smaller letters */
        .pr-phone input { font-size: 16px !important; }
        .pr-phone .pr-form input { height: 50px; padding: 0 12px; border-color: ${PINK}; background: rgba(11,6,20,0.92); border-radius: 0; -webkit-appearance: none; }
        .pr-phone .pr-form .pr-go { min-width: 84px; height: 50px; font-size: 12px; padding: 0 12px; }
        .pr-phone .pr-msg { font-size: 9px; line-height: 1.6; min-height: 15px; margin: 8px 0 4px; }
        .pr-list { flex: 1 1 0; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; padding: 4px 10px 14px; touch-action: pan-y; }
        .pr-list small { display: block; font-size: 8px; color: #b9a6d6; margin: 8px 0 2px; }
        .pr-phone .pr-row { padding: 0 11px; min-height: 36px; margin-top: 5px; font-size: 11px; }
        .pr-phone .pr-lastwrap { margin: 0 0 6px; padding-bottom: 10px; }
        .pr-phone .pr-lastwrap .pr-row { min-height: 44px; font-size: 13px; }
        .pr-phone .pr-row.pr-last { animation: pr-land 0.35s ease-out; }
        @keyframes pr-land { 0% { transform: scale(1.05); } 100% { transform: none; } }
        .pr-tabs { flex: 0 0 auto; display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; padding: 8px 10px calc(env(safe-area-inset-bottom, 0px) + 8px); background: #140a22; border-top: 2px solid #3a2658; }
        .pr-root.pr-phone .pr-tabs button { height: 46px; padding: 0 2px; font-size: 8px; }
        /* the keyboard is open: a small radar, no buttons, so your words stay in view */
        .pr-keys .pr-tabs { display: none; }
        .pr-keys .pr-top { padding: 4px 10px; } .pr-keys .pr-top .pr-ic { height: 34px; } .pr-keys .pr-name span { display: none; }
        .pr-keys .pr-hero { justify-content: flex-start; padding-bottom: 2px; }
        .pr-root.pr-phone.pr-keys .pr-radar { width: min(38vw, 27vh); margin: 0 0 0 6px; }
        .pr-root.pr-phone.pr-keys .pr-pup { width: 30vw; right: 14vw; bottom: 0; } .pr-keys .pr-pup > span { display: none !important; }
        .pr-isover .pr-hero { padding-bottom: 8px; }
        .pr-root.pr-phone.pr-isover .pr-radar { width: min(50vw, 26vh); margin-right: 34vw; }
        .pr-phone .pr-how { font-size: 9.5px; line-height: 2; margin-top: 8px; }
        .pr-phone .pr-legend { font-size: 9px; line-height: 2.5; margin-top: 10px; }
        .pr-phone .pr-dot { width: 10px; height: 10px; }
        .pr-phone .pr-vs { font-size: 8.5px; margin: 4px 0 8px; }
        .pr-phone .pr-dash { margin: 2px 0 10px; }
        .pr-phone .pr-dash h2 { font-size: 13px; } .pr-phone .pr-big { font-size: 9px; }
        .pr-phone .pr-tiles { grid-template-columns: repeat(2, 1fr); } .pr-phone .pr-tiles > :last-child { grid-column: 1 / 3; }
        .pr-phone .pr-tile span { font-size: 8px; } .pr-root.pr-phone .pr-tile { min-height: 48px; }
        .pr-phone .pr-cap { font-size: 8px; }
        .pr-phone .pr-tools button { min-height: 44px; font-size: 9px; flex: 1 1 auto; }
        .pr-phone .pr-next { font-size: 9px; }
        .pr-phone .pr-line { font-size: 10px; padding: 9px 0; }
        .pr-phone h3 { font-size: 13px; }
        .pr-sheetwrap { position: absolute; inset: 0; z-index: 8; background: rgba(5,2,10,0.72); display: flex; align-items: flex-end; }
        .pr-sheet { position: relative; width: 100%; max-height: 82%; overflow-y: auto; overscroll-behavior: contain; background: #1c1030; border-top: 3px solid ${PINK}; padding: 18px 14px calc(env(safe-area-inset-bottom, 0px) + 18px); animation: pr-up 0.18s ease-out; }
        @keyframes pr-up { 0% { transform: translateY(40%); } 100% { transform: none; } }
        .pr-sheet .pr-panel { border: 0; padding: 0; background: none; margin-bottom: 22px; } .pr-sheet .pr-drips { display: none; }
        .pr-root.pr-phone .pr-x { position: absolute; right: 8px; top: 8px; width: 44px; height: 44px; padding: 0; font-size: 14px; z-index: 2; font-family: system-ui, sans-serif; }
        .pr-menu { display: grid; gap: 8px; } .pr-menu h3 { margin-bottom: 10px; }
        .pr-root.pr-phone .pr-menu button { min-height: 50px; font-size: 10px; text-align: left; padding: 0 14px; }
        .pr-root.pr-phone .pr-menu .pr-quit { border-color: #8a2c4c; color: #ff9ab4; }
        .pr-phone .pr-shopwrap { padding: 8px; position: absolute; } .pr-phone .pr-shop { max-height: 96%; padding: 14px 12px; overscroll-behavior: contain; }
        .pr-phone .pr-coat b, .pr-phone .pr-coat span { font-size: 8.5px; }
        /* A PHONE HELD SIDEWAYS: the radar on the left, the words on the right */
        /* (at least 540px wide: with the keyboard open, a small phone held upright is also "wider than it is high") */
        @media (orientation: landscape) and (max-height: 520px) and (min-width: 540px) {
          .pr-app { max-width: none; display: grid; grid-template-columns: minmax(200px, 44vh) minmax(0, 1fr); grid-template-rows: auto auto minmax(0, 1fr) auto; column-gap: 12px; }
          .pr-top { grid-column: 1 / 3; padding: 4px 10px; } .pr-top .pr-ic { height: 34px; }
          .pr-name { display: flex; justify-content: center; gap: 14px; align-items: center; } .pr-name span { margin: 0; }
          .pr-hero { grid-column: 1; grid-row: 2 / 5; align-items: flex-start; padding: 0 0 0 10px; }
          .pr-root.pr-phone .pr-radar, .pr-root.pr-phone.pr-isover .pr-radar { width: min(100%, calc(100vh - 118px)); margin: 0; }
          .pr-root.pr-phone.pr-keys .pr-radar { width: min(100%, calc(var(--vvh, 50vh) - 50px)); }
          .pr-root.pr-phone .pr-pup { bottom: 2px; right: 0; width: 92px; } .pr-pup > span { display: none !important; }
          .pr-ask { grid-column: 2; grid-row: 2; padding: 0 10px 0 0; } .pr-list { grid-column: 2; grid-row: 3; padding: 0 10px 8px 0; }
          .pr-tabs { grid-column: 2; grid-row: 4; padding: 5px 10px 5px 0; background: none; border: 0; } .pr-root.pr-phone .pr-tabs button { height: 36px; }
          .pr-phone .pr-form input, .pr-phone .pr-form .pr-go { height: 40px; }
          .pr-phone .pr-msg { margin: 4px 0; }
        }
      `}</style>
    </div>
  );
}
