"use client";

import { useEffect, useRef } from "react";
import { ScorePanel, type ScoreApi } from "./Scoreboard";
import { attackOn } from "./ScoreAttack"; // a SCORE ATTACK round: one life, no shop upgrades (the same chances for everyone)

import {
  type ShopRow,
  type ShopHooks,
  type ShopBox,
  newShopUi,
  shopMove,
  shopSide,
  shopAct,
  shopTap,
  drawPinkShop,
  drawSidePanels,
  drawOverScreen,
  drawStartScreen,
  KIT,
  panelShopHit,
  PAUSE_ROWS,
  askNextSong,
  drawPauseMenu,
  pauseTapRow,
} from "./PinkShop";
import { Nug, Q, bombPicture, halo, splash } from "../../game/ninja/art"; // the nugs, the bomb and the splashes (all drawn by the game)
import { buzz } from "../../game/buzz"; // the phone buzz on a hit (game/buzz.ts)

// WEED NINJA: a weed slicing game. Weed nugs in all kinds of colours fly up from the bottom of the screen, you chop them in half
// (and the kief falls out).
//   DRAG the mouse (button held down) / SWIPE with your fingers = slice (on phones every finger is its own blade, so use two!)
// THE GIANT NUG: every now and then one huge nug floats up and time slows down. Cut it as often as you can: every cut = 1 point.
//   SPACE / OK / tap                                            = start / play again
//   ESC / P, the II button (top right) or PAUSE on phones       = the pause menu: RESUME / RESTART / SHOP / GAME MENU
// KIEF: every nug you chop gives kief (a golden nug = 5). It's saved and spent in the PINK SHOP (the same shop screen as the
//   other games, see PinkShop.ts) on blade trails and upgrades. S / DOWN or tap SHOP on the start / game over screen.
//   M = game sounds on / off, - and = = quieter / louder, or the speaker + slider in the top left corner
// Slice 3 or more in one swipe = COMBO (bonus points). A GOLDEN NUG is rare and worth 5.
// Let a nug fall without slicing it = you lose a life (3 lives). Slice a BOMB = game over straight away.
// The background is your trippy picture from PINKMANE VOID (public/backgrounds/field-trippy.png), wobbling like the covers there.
// When the site's music is playing, things are thrown up on the beat and the background pulses with it.
// After the game: the online Top 10 (Scoreboard.tsx, board "ninja"), where a good score can be saved with your name.

type Props = {
  // Goes up by 1 every time the player presses OK / A / Space (= start / play again)
  actionSignal: number;
  // The pixel font from the page, so the game text matches the other games
  fontFamily: string;
  // Follows the mute button
  muted: boolean;
  // true on phones / tablets (the hints say SWIPE / TAP instead of DRAG / SPACE, and the blade is a bit wider)
  touch?: boolean;
  // The page's beat clock (the same one PINK JUNGLE gets). Leave it out and the game simply doesn't react to the music.
  beatRef?: { current: { kick: number; live: boolean } };
};

// The name of the game on its start screen (the PSP game list has its own copy in page.tsx)
const GAME_TITLE = "WEED NINJA";
// Where things are saved in the browser
const BEST_KEY = "pinkmane-ninja-best";
// ZEN MODE (pick it with ← → on the start screen): no bombs, dropping a nug costs nothing, you get ZEN_TIME seconds.
// It has its own best score and doesn't go on the online Top 10 (that one stays for the real game).
const ZEN_TIME = 60;
const ZEN_BEST_KEY = "pinkmane-ninja-zen-best";
const MODE_KEY = "pinkmane-ninja-mode"; // "classic" / "zen"
const FX_KEY = "pinkmane-ninja-fx"; // "on" / "off": the game sounds
const FX_VOL_KEY = "pinkmane-ninja-fx-volume"; // 0..1
const BANK_KEY = "pinkmane-ninja-kief"; // your saved kief
const SHOP_KEY = "pinkmane-ninja-shop"; // what you bought in the shop
// The online Top 10 after each game (true = on, false = off). Its board is "ninja" in app/api/scores/shared.ts.
const SHOW_TOP10 = true;
// The background picture (if it can't be loaded, a dark dojo is drawn instead)
const BG_IMAGE = "/backgrounds/field-trippy.png";
const BG_DARKEN = 0.35; // how much darker the picture is made, so the nugs stand out (0 = not at all, 1 = black)
const BG_WOBBLE = 3; // how far the picture wobbles sideways (pixels, 0 = still)

// ---------- EASY TUNING (change these to make it easier / harder) ----------
const START_LIVES = 3; // things you can drop before it's game over
const GRAVITY = 150; // how fast things fall back down (bigger = faster game)
const WAVE_GAP_START = 2.6; // seconds between two throws at the start (bigger = easier)
const WAVE_GAP_MIN = 1.1; // ...and the shortest it ever gets
const MAX_PER_WAVE = 7; // most things thrown up at once
const BOMB_FROM_WAVE = 4; // bombs start coming from this throw on
const BOMB_CHANCE_MAX = 0.3; // the highest chance that a thrown thing is a bomb (0-1)
const COMBO_MIN = 3; // slices in one swipe that count as a combo
const CUT_REACH = 2; // how many pixels next to something still count as hitting it (bigger = easier)
const CUT_REACH_TOUCH = 4; // ...on phones (a finger is less exact than a mouse)

const HIT_STOP = 0.045; // the tiny freeze on every cut, in seconds (0 = off)
// THE GIANT NUG
const GIANT_FIRST = 7; // it comes after this many throws...
const GIANT_EVERY = 11; // ...and then again after about this many
const GIANT_TIME = 4; // seconds you get to cut it
const GIANT_MAX = 60; // the most cuts that count
const GIANT_R = 42; // how big it is
const GIANT_SLOW = 0.25; // how slow everything else goes meanwhile

// ---------- PINK SHOP ----------
// BLADES: the trail your swipe leaves (price 0 = free)
type BladeId = "classic" | "smoke" | "fire" | "lightning" | "rainbow" | "beat" | "gold";
const BLADES: { id: BladeId; name: string; price: number; info: [string, string] }[] = [
  { id: "classic", name: "PINK BLADE", price: 0, info: ["THE CLASSIC PINK BLADE", ""] },
  { id: "smoke", name: "SMOKE TRAIL", price: 60, info: ["A THICK WHITE SMOKE TRAIL", "IT HANGS IN THE AIR LONGER"] },
  { id: "fire", name: "FIRE BLADE", price: 120, info: ["FLAMES AND SPARKS", ""] },
  { id: "lightning", name: "LIGHTNING", price: 200, info: ["A JAGGED BLUE ZAP", "IT FLICKERS AS YOU SWIPE"] },
  { id: "rainbow", name: "RAINBOW", price: 300, info: ["EVERY COLOUR AT ONCE", ""] },
  { id: "beat", name: "BEAT BLADE", price: 400, info: ["PUMPS TO YOUR MUSIC", "THICKER + BRIGHTER ON THE BEAT"] },
  { id: "gold", name: "SILVER BLADE", price: 600, info: ["SHINY SILVER, WITH SPARKLES", ""] },
];
// how long each blade's trail stays (seconds)
const BLADE_LIFE: Partial<Record<BladeId, number>> = { smoke: 0.25, lightning: 0.09 };
// UPGRADES: one price per level
type UpId = "life" | "guard" | "gold" | "reach";
const UPGRADES: { id: UpId; name: string; prices: number[]; info: [string, string] }[] = [
  { id: "life", name: "EXTRA LIFE", prices: [80, 250], info: ["DROP ONE MORE NUG", "BEFORE IT'S GAME OVER"] },
  { id: "guard", name: "BOMB GUARD", prices: [300], info: ["THE FIRST BOMB YOU CUT", "EACH GAME DOESN'T END IT"] },
  { id: "gold", name: "GOLD RUSH", prices: [100, 250], info: ["GOLDEN NUGS COME MORE OFTEN", "X2 AT LEVEL 1, X3 AT LEVEL 2"] },
  { id: "reach", name: "BIG BLADE", prices: [80, 200], info: ["YOUR BLADE CUTS A BIT WIDER", "EASIER TO HIT EVERYTHING"] },
];
const SHOP_ROWS: ShopRow[] = [
  { kind: "head", label: "BLADES" },
  ...BLADES.map((b): ShopRow => ({ kind: "item", id: `blade:${b.id}`, name: b.name, prices: [b.price], wear: true, info: b.info })),
  { kind: "head", label: "UPGRADES" },
  ...UPGRADES.map((u): ShopRow => ({ kind: "item", id: `up:${u.id}`, name: u.name, prices: u.prices, info: u.info })),
  { kind: "back" },
];

// ---------- Screen ----------
// wide picture, the same shape as the other PSP games, so it fills the PINKMANE handheld screen
const W = 320;
const H = 150;
const BOMB_R = 10; // how big the bomb counts as when you hit it

// ---------- Colours ----------
const PINK = "#ff5fd2";
const GREEN = "#7dff6a";
const YELLOW = "#ffd24a";
const RED = "#ff3b5c";
const INK = "#111111";

// ---------- The nugs you chop ----------
// r:      how big it is (radius in pixels)
// points: score for chopping it
// weight: how often it comes (bigger = more often, compared with the others)
// colors: base / dark (shade) / light / hair (the little hairs) / frost (the crystals)
// inside: the colour you see where it's cut
// kief:   the colours of the dust that falls out when you chop it
type BudColors = { base: string; dark: string; light: string; hair: string; frost: string };
const ITEMS: { id: string; r: number; points: number; weight: number; colors: BudColors; inside: string; kief: string[]; shiny?: boolean }[] = [
  {
    id: "kush",
    r: 10,
    points: 1,
    weight: 3,
    colors: { base: "#3ea83a", dark: "#1d6b2a", light: "#7dff6a", hair: "#ff8a1a", frost: "#e8ffe0" },
    inside: "#b6ff9e",
    kief: ["#f0e6a0", "#d8e8a0", "#ffffff"],
  },
  {
    id: "purple",
    r: 10,
    points: 1,
    weight: 2,
    colors: { base: "#9a4cf0", dark: "#5a1fa0", light: "#d8a8ff", hair: "#ff8a1a", frost: "#f4e8ff" },
    inside: "#e0c0ff",
    kief: ["#f0e6a0", "#e8d8ff", "#ffffff"],
  },
  {
    id: "frost",
    r: 9,
    points: 1,
    weight: 2,
    colors: { base: "#8fd88a", dark: "#3a8a3a", light: "#e8ffe0", hair: "#ffa23a", frost: "#ffffff" },
    inside: "#ffffff",
    kief: ["#ffffff", "#f0f0e0", "#f0e6a0"],
  },
  {
    id: "tangie",
    r: 10,
    points: 1,
    weight: 2,
    colors: { base: "#e07a1a", dark: "#8a3a0c", light: "#ffc070", hair: "#ffe34a", frost: "#fff0d8" },
    inside: "#ffd8a0",
    kief: ["#f0e6a0", "#ffd8a0", "#ffffff"],
  },
  {
    id: "blueberry",
    r: 9,
    points: 1,
    weight: 2,
    colors: { base: "#3a6ad8", dark: "#1a3a8a", light: "#8ab8ff", hair: "#ff8a1a", frost: "#e8f2ff" },
    inside: "#c0d8ff",
    kief: ["#f0e6a0", "#d8e8ff", "#ffffff"],
  },
  {
    id: "pinkkush",
    r: 10,
    points: 1,
    weight: 2,
    colors: { base: "#e04ab8", dark: "#8a1f6a", light: "#ffa8e8", hair: "#ffe34a", frost: "#ffe8f8" },
    inside: "#ffc8ee",
    kief: ["#f0e6a0", "#ffd8f4", "#ffffff"],
  },
  {
    id: "gold",
    r: 10,
    points: 5,
    weight: 0.25,
    colors: { base: "#ffd24a", dark: "#b8860b", light: "#fff3b0", hair: "#ff5fd2", frost: "#ffffff" },
    inside: "#fff6b0",
    kief: ["#ffd24a", "#fff3b0", "#ffffff"],
    shiny: true,
  },
];

type Thing = { x: number; y: number; vx: number; vy: number; rot: number; vr: number; item: number; bomb: boolean; done: boolean; puff: number };
// kief: tiny dust that falls slowly out of a chopped nug and sparkles
type Kief = { x: number; y: number; vx: number; vy: number; life: number; color: string };
// a piece of a cut nug: its own picture, cut exactly where your blade went through
type Half = { x: number; y: number; vx: number; vy: number; rot: number; vr: number; item: number; side: 0 | 1; pic: HTMLCanvasElement; ang: number; off: number; age: number };
type Pt = { x: number; y: number; t: number };
// one finger (or the mouse) = one blade
type Blade = { down: boolean; pts: Pt[]; ax: number; ay: number; inside: number; was: boolean; dx: number; dy: number; hitT: number };
type Giant = { x: number; y: number; rot: number; hits: number; t: number; open: boolean; punch: number; item: number; marks: { x: number; y: number; ang: number; len: number; t: number }[] };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string; size?: number };
type Popup = { x: number; y: number; text: string; life: number; color: string; size?: number };
type Mode = "ready" | "running" | "over";

export default function NinjaGame({ actionSignal, fontFamily, muted, touch = false, beatRef }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const touchRef = useRef(touch);
  touchRef.current = touch;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const beatSrc = useRef(beatRef);
  beatSrc.current = beatRef;
  const boardRef = useRef<ScoreApi | null>(null); // the online Top 10 box (Scoreboard.tsx), board id "ninja"
  const lastSignal = useRef(actionSignal);
  // what the pointer handlers below ask the game loop to do (x, y in game pixels)
  const api = useRef<{
    press: () => void;
    down: (id: number, x: number, y: number, first: boolean) => void;
    move: (id: number, x: number, y: number) => void;
    up: (id: number) => void;
  } | null>(null);

  // OK / A / Space from the page = start / play again
  useEffect(() => {
    if (actionSignal === lastSignal.current) return;
    lastSignal.current = actionSignal;
    api.current?.press();
  }, [actionSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(Q, 0, 0, Q, 0, 0); // everything below counts in game pixels, the real picture is Q times finer
    ctx.imageSmoothingEnabled = false;

    // ---------- pictures ----------
    const nugs = ITEMS.map((it, i) => new Nug(it.r, it.colors, it.inside, 11 + i * 17));
    const giants = [0, 1].map((i) => new Nug(GIANT_R, ITEMS[i].colors, ITEMS[i].inside, 11 + i * 17, 2));
    const splashes = ITEMS.map((it, i) => [splash(46, it.colors.base, 3 + i * 7), splash(38, it.colors.light, 9 + i * 5)]);
    const bombPic = bombPicture(BOMB_R);
    const bombGlow = halo(46, "#ff1e46");
    const giantGlow = halo(150, "#b6ff9e");
    // the background picture
    let bg: HTMLImageElement | null = null;
    const bgImg = new Image();
    bgImg.onload = () => {
      if (bgImg.width > 0) bg = bgImg;
    };
    bgImg.src = BG_IMAGE;
    // (the GOLD RUSH upgrade makes golden nugs come 2x / 3x as often)
    // SCORE ATTACK: one life and no shop upgrades, the same for everyone (up(...) is the level that counts right now)
    let fair = false;
    const up = (k: UpId) => (fair ? 0 : lv[k]);
    const weightOf = (i: number) => ITEMS[i].weight * (ITEMS[i].shiny ? 1 + up("gold") : 1);
    const pickItem = () => {
      let total = 0;
      for (let i = 0; i < ITEMS.length; i++) total += weightOf(i);
      let r = Math.random() * total;
      for (let i = 0; i < ITEMS.length; i++) {
        r -= weightOf(i);
        if (r <= 0) return i;
      }
      return 0;
    };

    // the beat of the song: 1 right on the beat, falling to 0. 0 = no music playing right now
    const beatLive = () => !!beatSrc.current?.current?.live;
    const beatKick = () => {
      const b = beatSrc.current?.current;
      return b && b.live ? Math.max(0, b.kick) : 0;
    };

    // ---------- sound (game sounds only, not your music) ----------
    let fxOn = true;
    let fxVol = 1;
    try {
      fxOn = localStorage.getItem(FX_KEY) !== "off";
      const v = localStorage.getItem(FX_VOL_KEY);
      if (v !== null && !Number.isNaN(Number(v))) fxVol = Math.max(0, Math.min(1, Number(v)));
    } catch {}
    const saveFx = () => {
      try {
        localStorage.setItem(FX_KEY, fxOn ? "on" : "off");
        localStorage.setItem(FX_VOL_KEY, String(fxVol));
      } catch {}
    };
    // (moving the slider up from 0 also turns the sounds back on)
    const setFxVolume = (v: number) => {
      fxVol = Math.max(0, Math.min(1, Math.round(v * 20) / 20));
      if (fxVol > 0) fxOn = true;
      saveFx();
    };
    const toggleFx = () => {
      fxOn = !fxOn;
      if (fxOn && fxVol <= 0) fxVol = 0.5;
      saveFx();
    };
    const soundOk = () => !mutedRef.current && fxOn && fxVol > 0;

    let ac: AudioContext | null = null;
    const audio = () => {
      if (!ac) ac = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      return ac;
    };
    const tone = (f1: number, f2: number, dur: number, type: OscillatorType, vol = 0.08, delay = 0) => {
      if (!soundOk()) return;
      try {
        const a = audio();
        const t0 = a.currentTime + delay;
        const o = a.createOscillator();
        const g = a.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f1, t0);
        o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
        g.gain.setValueAtTime(vol * fxVol, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g).connect(a.destination);
        o.start(t0);
        o.stop(t0 + dur + 0.02);
      } catch {}
    };
    // a burst of noise that sweeps from one pitch to another (the swish of the blade, the bust)
    const noise = (dur: number, vol: number, from: number, to: number) => {
      if (!soundOk()) return;
      try {
        const a = audio();
        const len = Math.max(1, Math.floor(a.sampleRate * dur));
        const buf = a.createBuffer(1, len, a.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = a.createBufferSource();
        src.buffer = buf;
        const f = a.createBiquadFilter();
        f.type = "bandpass";
        f.Q.value = 1.2;
        f.frequency.setValueAtTime(from, a.currentTime);
        f.frequency.exponentialRampToValueAtTime(Math.max(30, to), a.currentTime + dur);
        const g = a.createGain();
        g.gain.value = vol * fxVol;
        src.connect(f).connect(g).connect(a.destination);
        src.start();
      } catch {}
    };
    const sfx = {
      start: () => {
        tone(330, 660, 0.1, "square", 0.05);
        tone(660, 990, 0.12, "square", 0.05, 0.1);
      },
      launch: () => tone(160, 260, 0.08, "triangle", 0.03),
      swish: () => noise(0.12, 0.22, 3200, 700),
      // a cut: the blade, a wet crunch, and a low thump. It goes up in pitch with every nug in the same combo
      chop: (n = 0) => {
        const up = Math.pow(1.09, Math.min(8, n));
        noise(0.05, 0.42, 6200 * up, 2400);
        noise(0.13, 0.42, 1500 * up, 260);
        tone(210 * up, 62, 0.13, "sine", 0.2);
        tone(1250 * up, 2300 * up, 0.045, "triangle", 0.03);
      },
      giantUp: () => {
        tone(70, 240, 0.7, "sawtooth", 0.06);
        noise(0.7, 0.25, 200, 1800);
      },
      giantCut: (n: number) => {
        noise(0.07, 0.4, 3600, 700);
        tone(150 + n * 6, 60, 0.12, "sine", 0.2);
        tone(330 + n * 14, 340 + n * 14, 0.05, "square", 0.025);
      },
      giantPop: () => {
        noise(0.6, 0.65, 2200, 90);
        tone(140, 34, 0.5, "sine", 0.3);
        [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.1, "square", 0.045, 0.08 + i * 0.06));
      },
      bombUp: () => noise(0.5, 0.14, 5200, 2600), // the fuse
      fuse: () => {
        tone(180, 1500, 0.7, "sawtooth", 0.05);
        noise(0.7, 0.3, 400, 5000);
      },
      gold: () => [880, 1320, 1760].forEach((f, i) => tone(f, f, 0.07, "square", 0.05, i * 0.05)),
      combo: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.08, "square", 0.05, i * 0.06)),
      miss: () => tone(220, 90, 0.3, "square", 0.06),
      boom: () => {
        noise(0.7, 0.7, 900, 60);
        tone(120, 30, 0.6, "sawtooth", 0.12);
      },
      click: () => tone(420, 380, 0.04, "square", 0.03),
      buy: () => {
        tone(520, 1040, 0.1, "square", 0.06);
        tone(780, 1560, 0.1, "square", 0.06, 0.1);
        tone(1040, 2080, 0.2, "square", 0.06, 0.2);
      },
      no: () => tone(200, 120, 0.18, "square", 0.06),
      guard: () => {
        tone(900, 300, 0.18, "triangle", 0.09);
        tone(1400, 700, 0.1, "square", 0.04, 0.03);
      },
    };

    // ---------- best score ----------
    let best = 0;
    let zenBest = 0;
    let zen = false; // ZEN MODE
    const bestNow = () => (zen ? zenBest : best);
    const toggleZen = () => {
      zen = !zen;
      sfx.click();
      try {
        localStorage.setItem(MODE_KEY, zen ? "zen" : "classic");
      } catch {}
    };
    try {
      best = Number(localStorage.getItem(BEST_KEY)) || 0;
      zenBest = Number(localStorage.getItem(ZEN_BEST_KEY)) || 0;
      zen = localStorage.getItem(MODE_KEY) === "zen";
    } catch {}

    // ---------- saved kief + shop ----------
    let bank = 0;
    let owned: string[] = []; // the blades you bought
    const lv: Record<UpId, number> = { life: 0, guard: 0, gold: 0, reach: 0 };
    let blade: BladeId = "classic";
    try {
      bank = Math.max(0, Math.floor(Number(localStorage.getItem(BANK_KEY)) || 0));
      const d = JSON.parse(localStorage.getItem(SHOP_KEY) || "null") as { owned?: string[]; lv?: Record<string, number>; blade?: string } | null;
      if (d) {
        if (Array.isArray(d.owned)) owned = d.owned.filter((x) => typeof x === "string");
        for (const u of UPGRADES) lv[u.id] = Math.max(0, Math.min(u.prices.length, Math.floor(Number(d.lv?.[u.id]) || 0)));
        const b = BLADES.find((x) => x.id === d.blade);
        if (b && (b.price === 0 || owned.includes(`blade:${b.id}`))) blade = b.id;
      }
    } catch {}
    const saveShop = () => {
      try {
        localStorage.setItem(BANK_KEY, String(bank));
        localStorage.setItem(SHOP_KEY, JSON.stringify({ owned, lv, blade }));
      } catch {}
    };
    const maxLives = () => (fair ? 2 : START_LIVES + lv.life);

    // ---------- game state ----------
    const pause = { on: false, row: 0 };
    const shop = { open: false, from: "ready" as "ready" | "over" | "pause", ui: newShopUi(SHOP_ROWS) };
    let runId = 0; // goes up every run, so a late Top 10 box never opens in the middle of a new run
    const s = {
      mode: "ready" as Mode,
      t: 0, // seconds in this mode
      runT: 0, // seconds this run has lasted (the scoreboard checks the score is possible for that time)
      score: 0,
      lives: START_LIVES,
      wave: 0, // how many throws so far
      waveT: 0, // seconds until the next throw
      queue: [] as { at: number; bomb: boolean; x: number }[], // things waiting to be thrown up
      things: [] as Thing[],
      halves: [] as Half[],
      parts: [] as Particle[],
      kief: [] as Kief[],
      pops: [] as Popup[],
      misses: [] as { x: number; life: number }[], // red X where something was dropped
      shake: 0,
      flash: 0,
      why: "",
      newBest: false,
      kiefRun: 0, // kief chopped this game (saved at the end)
      guard: 0, // bombs the BOMB GUARD can still stop this game
      stop: 0, // the tiny freeze after a cut (seconds left)
      slashes: [] as { x: number; y: number; ang: number; len: number; life: number }[], // the bright line where you cut
      stains: [] as { x: number; y: number; pic: HTMLCanvasElement; life: number; flip: number }[], // splashes on the wall
      warns: [] as { x: number; life: number }[], // the red ! where a bomb is about to come up
      boom: null as null | { x: number; y: number; t: number }, // a bomb you cut, just before it blows
      giant: null as null | Giant,
      nextGiant: GIANT_FIRST,
    };
    // the blade: where the finger / mouse has been in the last moment (that's the trail you see)
    const blades = new Map<number, Blade>(); // one per finger
    const dropBlades = () => blades.clear();
    const cut = { cut: 0, cutT: 0, cutX: 0, cutY: 0 }; // the combo you're in
    let clock = 0;
    let pauseClock = 0;

    const reset = () => {
      fair = !!attackOn("ninja");
      boardRef.current?.hide();
      runId++;
      s.mode = "running";
      s.t = 0;
      s.runT = 0;
      s.score = 0;
      s.lives = maxLives();
      s.kiefRun = 0;
      s.guard = up("guard");
      s.wave = 0;
      s.waveT = 0.6;
      s.queue = [];
      s.things = [];
      s.halves = [];
      s.parts = [];
      s.kief = [];
      s.pops = [];
      s.misses = [];
      s.stop = 0;
      s.slashes = [];
      s.stains = [];
      s.warns = [];
      s.boom = null;
      s.giant = null;
      s.nextGiant = zen ? 5 : GIANT_FIRST;
      s.why = "";
      s.newBest = false;
      cut.cut = 0;
      sfx.start();
    };

    const gameOver = (why: string) => {
      s.mode = "over";
      s.t = 0;
      s.why = why;
      s.queue = [];
      dropBlades();
      // the kief from this game goes into your saved kief
      bank += s.kiefRun;
      saveShop();
      if (s.score > bestNow()) {
        if (zen) zenBest = s.score;
        else best = s.score;
        s.newBest = true;
        try {
          localStorage.setItem(zen ? ZEN_BEST_KEY : BEST_KEY, String(s.score));
        } catch {}
      }
      if (zen) return; // (ZEN MODE doesn't go on the online Top 10)
      // ONLINE TOP 10: after a moment the name box (good score) or the Top 10 pops up
      const myRun = runId;
      const score = s.score;
      const runT = s.runT;
      setTimeout(() => {
        if (runId === myRun && s.mode === "over") boardRef.current?.gameOver(score, runT);
      }, 900);
    };

    const burst = (x: number, y: number, n: number, colors: string[], power = 70) => {
      if (s.parts.length > 260) return; // (keeps phones smooth)
      for (let i = 0; i < n; i++)
        s.parts.push({
          x,
          y,
          vx: (Math.random() - 0.5) * power * 2,
          vy: (Math.random() - 0.7) * power * 1.6,
          life: 0.35 + Math.random() * 0.45,
          color: colors[Math.floor(Math.random() * colors.length)],
          size: Math.random() < 0.7 ? 2 : 1,
        });
    };

    // ---------- throwing things up ----------
    const spawn = (bomb: boolean, x0: number) => {
      const vy = -(150 + Math.random() * 50); // how high it goes
      const air = (-2 * vy) / GRAVITY; // seconds until it falls back down
      const vx = ((W / 2 - x0) / air) * (0.4 + Math.random() * 0.6) + (Math.random() - 0.5) * 20; // leans towards the middle
      s.things.push({ x: x0, y: H + 20, vx, vy, rot: Math.random() * 6, vr: (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random() * 3), item: pickItem(), bomb, done: false, puff: 0 });
      if (bomb) sfx.bombUp();
      else sfx.launch();
    };
    const waveGap = () => Math.max(WAVE_GAP_MIN, WAVE_GAP_START - s.wave * 0.05);
    const startWave = () => {
      s.wave++;
      const n = Math.min(MAX_PER_WAVE, 1 + Math.floor(s.wave / 3) + (Math.random() < 0.4 ? 1 : 0));
      const bombChance = zen ? 0 : s.wave >= BOMB_FROM_WAVE ? Math.min(BOMB_CHANCE_MAX, 0.06 + s.wave * 0.012) : 0;
      const maxBombs = s.wave > 15 ? 2 : 1;
      let bombs = 0;
      const together = Math.random() < 0.35; // sometimes all at once, otherwise one after the other
      for (let i = 0; i < n; i++) {
        const bomb = i > 0 && bombs < maxBombs && Math.random() < bombChance; // (the first one is never a bomb)
        if (bomb) bombs++;
        const x = 34 + Math.random() * (W - 68);
        // (a bomb shows a red ! at the bottom first, so you see it coming)
        s.queue.push({ at: clock + (together ? 0 : i * 0.22) + (bomb ? 0.4 : 0), bomb, x });
        if (bomb) s.warns.push({ x, life: 0.75 });
      }
      s.waveT = waveGap();
    };

    // ---------- slicing ----------
    // how far point (px, py) is from the line between (ax, ay) and (bx, by)
    const segDist = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
      const dx = bx - ax;
      const dy = by - ay;
      const l2 = dx * dx + dy * dy;
      const k = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
      return Math.hypot(px - (ax + dx * k), py - (ay + dy * k));
    };
    const kiefFall = (x: number, y: number, n: number, colors: string[], spread: number) => {
      if (s.kief.length > 420) return;
      for (let i = 0; i < n; i++)
        s.kief.push({
          x: x + (Math.random() - 0.5) * spread,
          y: y + (Math.random() - 0.5) * spread * 0.8,
          vx: (Math.random() - 0.5) * 30,
          vy: -10 - Math.random() * 25,
          life: 1.4 + Math.random() * 1.4,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
    };
    const chop = (t: Thing, ang: number, ax: number, ay: number) => {
      const it = ITEMS[t.item];
      const nug = nugs[t.item];
      t.done = true;
      // two pieces, cut exactly where the blade went through, fly apart: one each side of the cut
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      const off = Math.max(-it.r * 0.5, Math.min(it.r * 0.5, (ax - t.x) * nx + (ay - t.y) * ny));
      for (const side of [0, 1] as const) {
        const k = side === 0 ? -1 : 1;
        s.halves.push({
          x: t.x,
          y: t.y,
          vx: t.vx * 0.5 + nx * k * 46 + Math.cos(ang) * 16,
          vy: Math.min(t.vy, 0) * 0.35 + ny * k * 46 + Math.sin(ang) * 16 - 22,
          rot: 0,
          vr: k * (2.4 + Math.random() * 2.6),
          item: t.item,
          side,
          pic: nug.slice(t.rot, ang, off, side),
          ang,
          off,
          age: 0,
        });
      }
      s.stop = Math.max(s.stop, HIT_STOP);
      s.slashes.push({ x: t.x + nx * off, y: t.y + ny * off, ang, len: it.r * 5.2, life: 0.2 });
      if (s.stains.length > 7) s.stains.shift();
      s.stains.push({ x: t.x, y: t.y, pic: splashes[t.item][Math.random() < 0.5 ? 0 : 1], life: 2.4, flip: Math.random() * 6.28 });
      burst(t.x, t.y, 15, [it.colors.base, it.colors.light, it.colors.dark, it.inside, it.colors.hair], 85);
      kiefFall(t.x, t.y, 22, it.kief, 8); // the kief falls out: fine dust that drifts down slowly
      s.score += it.points;
      s.kiefRun += it.points;
      if (it.points > 1) s.pops.push({ x: t.x, y: t.y - 12, text: `+${it.points}`, life: 0.8, color: it.shiny ? YELLOW : GREEN });
      cut.cut++;
      cut.cutT = clock;
      cut.cutX = t.x;
      cut.cutY = t.y;
      sfx.chop(cut.cut - 1);
      if (it.shiny) sfx.gold();
    };
    const explode = (t: Thing) => {
      t.done = true;
      // BOMB GUARD upgrade: this bomb just pops
      if (s.guard > 0) {
        s.guard--;
        sfx.guard();
        s.shake = 0.3;
        burst(t.x, t.y, 20, ["#6ae0ff", "#ffffff", YELLOW, INK], 90);
        s.pops.push({ x: t.x, y: t.y - 12, text: "GUARDED!", life: 1, color: "#6ae0ff" });
        return;
      }
      // everything stands still for a moment, light breaks out of the bomb... and then it blows (see step)
      s.boom = { x: t.x, y: t.y, t: 0 };
      s.queue = [];
      s.warns = [];
      dropBlades();
      sfx.fuse();
    };
    const blow = () => {
      const b = s.boom!;
      s.boom = null;
      sfx.boom();
      buzz("end");
      s.shake = 0.6;
      s.flash = 1;
      burst(b.x, b.y, 60, ["#ffffff", YELLOW, "#ff7a1a", RED, INK], 150);
      gameOver("BOOM!");
    };

    // ---------- THE GIANT NUG ----------
    const giantUp = () => {
      s.giant = { x: W / 2, y: H + 60, rot: 0, hits: 0, t: 0, open: false, punch: 0, item: Math.random() < 0.5 ? 0 : 1, marks: [] };
      s.nextGiant = s.wave + (zen ? 8 : GIANT_EVERY) + Math.floor(Math.random() * 4);
      sfx.giantUp();
    };
    const giantHit = (x: number, y: number, ang: number) => {
      const g = s.giant!;
      const it = ITEMS[g.item];
      g.hits++;
      g.punch = 1;
      g.marks.push({ x: (x - g.x) * 0.55, y: (y - g.y) * 0.55, ang, len: GIANT_R * (0.9 + Math.random() * 0.5), t: 0 });
      if (g.marks.length > 16) g.marks.shift();
      s.slashes.push({ x, y, ang, len: 74, life: 0.16 });
      if (s.slashes.length > 10) s.slashes.shift();
      s.stop = Math.max(s.stop, 0.022);
      s.shake = Math.max(s.shake, 0.07);
      burst(x, y, 6, [it.colors.base, it.colors.light, it.inside, it.colors.hair], 95);
      kiefFall(x, y, 9, it.kief, 22);
      sfx.giantCut(g.hits);
      if (g.hits >= GIANT_MAX) g.t = GIANT_TIME;
    };
    // a finger inside the giant nug: going in = a cut, turning round = a cut, and a long way through it = another one
    const cutGiant = (b: Blade, ax: number, ay: number, bx: number, by: number) => {
      const g = s.giant;
      if (!g || !g.open) return;
      const len = Math.hypot(bx - ax, by - ay);
      if (len < 1) return;
      const hit = segDist(g.x, g.y, ax, ay, bx, by) < GIANT_R * 0.92;
      if (!hit) {
        b.was = false;
        b.inside = 0;
        return;
      }
      const dx = (bx - ax) / len;
      const dy = (by - ay) / len;
      b.inside += len;
      const turned = b.inside > 9 && dx * b.dx + dy * b.dy < -0.2;
      if ((!b.was || turned || b.inside > GIANT_R * 1.5) && clock - b.hitT > 0.055) {
        b.was = true;
        b.inside = 0;
        b.dx = dx;
        b.dy = dy;
        b.hitT = clock;
        giantHit(Math.max(g.x - 30, Math.min(g.x + 30, bx)), Math.max(g.y - 30, Math.min(g.y + 30, by)), Math.atan2(dy, dx));
      }
    };
    const giantEnd = () => {
      const g = s.giant!;
      s.giant = null;
      s.waveT = 1;
      if (g.hits === 0) return; // (you didn't touch it: it's just gone)
      const it = ITEMS[g.item];
      s.score += g.hits;
      s.kiefRun += g.hits;
      s.shake = 0.35;
      s.stop = 0.09;
      sfx.giantPop();
      buzz("soft");
      const pic = giants[g.item];
      // it falls apart along your last few cuts
      for (let i = 0; i < 3; i++) {
        const a = (g.marks[g.marks.length - 1 - i]?.ang ?? 0) + i * 1.05;
        for (const side of [0, 1] as const) {
          const k = side === 0 ? -1 : 1;
          const small = nugs[g.item];
          if (i === 0) {
            s.halves.push({ x: g.x, y: g.y, vx: -Math.sin(a) * k * 60, vy: Math.cos(a) * k * 60 - 40, rot: 0, vr: k * 1.6, item: -1 - g.item, side, pic: pic.slice(giantRot(g), a, 0, side), ang: a, off: 0, age: 0 });
          } else
            s.halves.push({ x: g.x + (Math.random() - 0.5) * 40, y: g.y + (Math.random() - 0.5) * 40, vx: (Math.random() - 0.5) * 190, vy: -60 - Math.random() * 70, rot: 0, vr: k * 5, item: g.item, side, pic: small.slice(i * 2, a, 0, side), ang: a, off: 0, age: 0 });
        }
      }
      burst(g.x, g.y, 70, [it.colors.base, it.colors.light, it.colors.dark, it.inside, it.colors.hair], 170);
      kiefFall(g.x, g.y, 150, it.kief, 80);
      for (let i = 0; i < 3; i++) s.stains.push({ x: g.x + (i - 1) * 46, y: g.y + (Math.random() - 0.5) * 40, pic: splashes[g.item][i % 2], life: 2.4, flip: i * 2 });
      s.slashes = [];
      s.pops.push({ x: W / 2, y: 58, text: `${g.hits} CUTS!`, life: 1.8, color: "#ffffff", size: 16 });
      s.pops.push({ x: W / 2, y: 78, text: `+${g.hits}`, life: 1.8, color: YELLOW, size: 16 });
    };
    const giantRot = (g: Giant) => Math.sin(g.rot * 1.4) * 0.35;
    // the blade moved from (ax, ay) to (bx, by): anything on that line gets chopped
    const cutBetween = (b: Blade, ax: number, ay: number, bx: number, by: number) => {
      if (s.mode !== "running" || pause.on || s.boom) return;
      cutGiant(b, ax, ay, bx, by);
      const len = Math.hypot(bx - ax, by - ay);
      if (len < 1.5) return; // (holding still doesn't cut)
      // (no sound for just moving your finger any more: only an actual cut makes a sound)
      const ang = Math.atan2(by - ay, bx - ax);
      const reach = (touchRef.current ? CUT_REACH_TOUCH : CUT_REACH) + up("reach") * 1.5; // (+ the BIG BLADE upgrade)
      for (const t of s.things) {
        if (t.done) continue;
        const r = t.bomb ? BOMB_R : ITEMS[t.item].r;
        // (nugs count a bit before you touch them, bombs only when you really go through them)
        if (segDist(t.x, t.y, ax, ay, bx, by) > (t.bomb ? r - 1 : r + reach)) continue;
        if (t.bomb) {
          explode(t);
          return;
        }
        chop(t, ang, ax, ay);
      }
    };

    // ---------- FX speaker + slider (top left) and the pause button (top right) ----------
    const FX_SLIDER = { x: 4, top: 18, bottom: 58 };
    const PAUSE_BTN = { x: W - 88, y: 2, w: 16, h: 13 }; // (left of the lives, which can be up to 5 now)
    let fxDrag = -1; // the finger that holds the slider (-1 = none)
    const fxHit = (x: number, y: number) => {
      if (shop.open) return null;
      if (x < 16 && y < 14) return "icon";
      if (x < 16 && y >= FX_SLIDER.top - 5 && y <= FX_SLIDER.bottom + 5) return "slider";
      return null;
    };
    const fxFromY = (y: number) => setFxVolume((FX_SLIDER.bottom - y) / (FX_SLIDER.bottom - FX_SLIDER.top));
    const onPauseBtn = (x: number, y: number) =>
      x >= PAUSE_BTN.x - 3 && x <= PAUSE_BTN.x + PAUSE_BTN.w + 3 && y >= 0 && y <= PAUSE_BTN.y + PAUSE_BTN.h + 3;
    const setPause = (on: boolean) => {
      if (s.mode !== "running") return;
      pause.on = on;
      pause.row = 0;
      dropBlades();
      sfx.click();
    };

    // ---------- the shop + pause menu ----------
    const openShop = (from: "ready" | "over" | "pause") => {
      shop.open = true;
      shop.from = from;
      shop.ui.msg = "";
      dropBlades();
      sfx.click();
    };
    const closeShop = () => {
      shop.open = false;
      sfx.click();
    };
    const shopHooks: ShopHooks = {
      money: () => bank,
      moneyName: "KIEF",
      icon: (c, x, y) => kiefIcon(c, x, y),
      level: (id) => {
        const [kind, key] = id.split(":");
        if (kind === "up") return lv[key as UpId] ?? 0;
        return BLADES.find((b) => b.id === key)?.price === 0 || owned.includes(id) ? 1 : 0;
      },
      worn: (id) => id === `blade:${blade}`,
      buy: (id, price) => {
        bank -= price;
        const [kind, key] = id.split(":");
        if (kind === "up") lv[key as UpId]++;
        else {
          owned.push(id);
          blade = key as BladeId;
        }
        saveShop();
      },
      wear: (id) => {
        blade = id.split(":")[1] as BladeId;
        saveShop();
      },
      preview: (c, id, box, t) => drawPreview(c, id, box, t),
      sound: (w) => (w === "buy" ? sfx.buy() : w === "no" ? sfx.no() : sfx.click()),
    };
    const shopOk = () => {
      if (shopAct(SHOP_ROWS, shop.ui, shopHooks) === "close") closeShop();
    };
    // GAME MENU: back to the PSP game list (the kief from the game you left is kept)
    const toMenu = () => {
      boardRef.current?.hide();
      runId++;
      if (s.mode === "running") {
        bank += s.kiefRun;
        saveShop();
      }
      pause.on = false;
      s.mode = "ready";
      s.t = 0;
      s.queue = [];
      s.things = [];
      s.halves = [];
      s.misses = [];
      s.boom = null;
      s.giant = null;
      s.warns = [];
      dropBlades();
      // then leave to the PSP game list, the same way VOID's pause HOME does
      // (one tiny wait, so the page is listening when the key arrives)
      window.setTimeout(() => {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace" }));
      }, 0);
    };
    const pauseChoose = () => {
      const pick = PAUSE_ROWS[pause.row];
      if (pick === "NEXT SONG") return askNextSong();
      if (pick === "RESUME") setPause(false);
      else if (pick === "RESTART") {
        pause.on = false;
        reset();
      } else if (pick === "SHOP") openShop("pause");
      else toMenu();
    };
    const canOpenShop = () => !boardRef.current?.busy() && (s.mode === "ready" || (s.mode === "over" && s.t > 0.8));

    // ---------- input ----------
    const press = () => {
      if (shop.open) {
        shopOk();
        return;
      }
      if (pause.on) {
        pauseChoose();
        return;
      }
      if (boardRef.current?.busy()) return; // the Top 10 / name box is open: close it first
      if (s.mode === "ready") reset();
      else if (s.mode === "over" && s.t > 0.8) reset(); // (wait a moment so you don't skip the game over screen by accident)
    };
    api.current = {
      press,
      down: (id, x, y, first) => {
        if (!first && (s.mode !== "running" || shop.open || pause.on)) return; // (menus listen to one finger)
        if (shop.open) {
          if (shopTap(SHOP_ROWS, shop.ui, shopHooks, x, y) === "close") closeShop();
          return;
        }
        if (boardRef.current?.busy()) return;
        const hit = fxHit(x, y);
        if (hit === "icon") {
          toggleFx();
          sfx.click();
          return;
        }
        if (hit === "slider") {
          fxDrag = id;
          fxFromY(y);
          return;
        }
        if (s.mode === "running" && !pause.on && onPauseBtn(x, y)) {
          setPause(true);
          return;
        }
        if (pause.on) {
          const row = pauseTapRow(x, y, W);
          if (row >= 0) {
            pause.row = row;
            pauseChoose();
          }
          return;
        }
        if (s.mode !== "running") {
          if (panelShopHit(x, y, W) && canOpenShop()) openShop(s.mode === "over" ? "over" : "ready");
          else if (s.mode === "ready" && y >= 32 && y < 48 && Math.abs(x - W / 2) < 90) toggleZen(); // the mode line
          else press();
          return;
        }
        blades.set(id, { down: true, pts: [{ x, y, t: clock }], ax: x, ay: y, inside: 0, was: false, dx: 0, dy: 0, hitT: -1 });
      },
      move: (id, x, y) => {
        if (fxDrag === id) {
          fxFromY(y);
          return;
        }
        const b = blades.get(id);
        if (!b || !b.down) return;
        // cut from where the blade last cut to here. Tiny moves add up (a slow drag on a fast phone screen is many
        // moves of under a pixel each: one by one they were all thrown away, so a slow swipe cut nothing)
        if (Math.hypot(x - b.ax, y - b.ay) >= 1.5) {
          cutBetween(b, b.ax, b.ay, x, y);
          b.ax = x;
          b.ay = y;
        }
        const tip = b.pts[b.pts.length - 1];
        if (!tip || Math.hypot(x - tip.x, y - tip.y) > 0.6) b.pts.push({ x, y, t: clock });
        // the FIRE and GOLD blades throw a few sparks
        if ((blade === "fire" || blade === "gold") && Math.random() < 0.35 && s.parts.length < 300)
          s.parts.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 40,
            vy: -Math.random() * 40,
            life: 0.3 + Math.random() * 0.2,
            color: blade === "fire" ? (Math.random() < 0.5 ? "#ffd24a" : "#ff7a1a") : Math.random() < 0.5 ? "#ffffff" : "#c8ccd8",
          });
      },
      up: (id) => {
        if (fxDrag === id) {
          fxDrag = -1;
          sfx.click(); // a little test sound at the new volume
        }
        const b = blades.get(id);
        if (b) b.down = false; // (its trail still fades out)
      },
    };

    // ← → on the start screen = CLASSIC / ZEN. (capture: true = before the page, so it doesn't also skip the song)
    const onModeKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.repeat) return;
      const k = e.key;
      if (s.mode !== "ready" || shop.open || pause.on || boardRef.current?.busy()) return;
      if (k === "ArrowLeft" || k === "ArrowRight" || k === "a" || k === "A" || k === "d" || k === "D") {
        toggleZen();
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    window.addEventListener("keydown", onModeKey, true);
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return; // typing your name for the Top 10
      const k = e.key;
      // THE SHOP: up / down pick, SPACE / OK buys (that comes from the page), ESC goes back
      if (shop.open) {
        if (k === "ArrowUp" || k === "w" || k === "W") shopMove(SHOP_ROWS, shop.ui, -1, shopHooks);
        else if (k === "ArrowDown" || k === "s" || k === "S") shopMove(SHOP_ROWS, shop.ui, 1, shopHooks);
        else if (k === "ArrowLeft" || k === "a" || k === "A") shopSide(SHOP_ROWS, shop.ui, -1, shopHooks);
        else if (k === "ArrowRight" || k === "d" || k === "D") shopSide(SHOP_ROWS, shop.ui, 1, shopHooks);
        else if (k === "Escape") closeShop();
        return;
      }
      // THE PAUSE MENU: up / down pick, SPACE / OK chooses, ESC / P resumes
      if (pause.on) {
        if (k === "ArrowUp" || k === "w" || k === "W") {
          pause.row = (pause.row + PAUSE_ROWS.length - 1) % PAUSE_ROWS.length;
          sfx.click();
        } else if (k === "ArrowDown" || k === "s" || k === "S") {
          pause.row = (pause.row + 1) % PAUSE_ROWS.length;
          sfx.click();
        } else if (k === "Escape" || k === "p" || k === "P") setPause(false);
        return;
      }
      if (k === "Escape" || k === "p" || k === "P") {
        setPause(true);
        return;
      }
      // S / DOWN on the start or game over screen = the shop
      if ((k === "ArrowDown" || k === "s" || k === "S") && canOpenShop()) {
        openShop(s.mode === "over" ? "over" : "ready");
        return;
      }
      if (k === "m" || k === "M") {
        toggleFx();
        sfx.click();
      }
      if (k === "-" || k === "_" || k === "=" || k === "+") {
        setFxVolume((fxOn ? fxVol : 0) + (k === "-" || k === "_" ? -0.1 : 0.1));
        sfx.click();
      }
    };
    // switching apps / tabs pauses the game
    const onHidden = () => {
      if (!document.hidden) return;
      dropBlades();
      if (s.mode === "running" && !pause.on) {
        pause.on = true;
        pause.row = 0;
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onHidden);

    // ---------- drawing helpers ----------
    const text = (str: string, x: number, y: number, color: string, size = 8, align: CanvasTextAlign = "center") => {
      ctx.font = `${size}px ${fontFamily}`;
      ctx.textAlign = align;
      ctx.textBaseline = "top";
      ctx.fillStyle = "#000";
      ctx.fillText(str, Math.round(x) + 1, Math.round(y) + 1);
      ctx.fillStyle = color;
      ctx.fillText(str, Math.round(x), Math.round(y));
    };
    // a picture, turned around its middle
    const px = (v: number) => Math.round(v * Q) / Q; // onto a real pixel
    const drawPic = (img: HTMLCanvasElement, x: number, y: number, rot = 0, size = 1) => {
      const w = (img.width / Q) * size;
      const h = (img.height / Q) * size;
      if (!rot) {
        ctx.drawImage(img, px(x - w / 2), px(y - h / 2), w, h);
        return;
      }
      ctx.save();
      ctx.translate(px(x), px(y));
      ctx.rotate(rot);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    };
    // a piece of a nug, with the pale cut side opening up while it turns
    const drawHalf = (h: Half) => {
      ctx.save();
      ctx.translate(px(h.x), px(h.y));
      ctx.rotate(h.rot);
      const w = h.pic.width / Q;
      ctx.drawImage(h.pic, -w / 2, -w / 2, w, w);
      ctx.restore();
    };
    // the bright line of a cut: a long thin shape, sharp at both ends
    const drawSlash = (x: number, y: number, ang: number, len: number, wide: number, color: string) => {
      const c = Math.cos(ang);
      const n = Math.sin(ang);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x - (c * len) / 2, y - (n * len) / 2);
      ctx.lineTo(x - n * wide, y + c * wide);
      ctx.lineTo(x + (c * len) / 2, y + (n * len) / 2);
      ctx.lineTo(x + n * wide, y - c * wide);
      ctx.fill();
    };

    const drawThing = (t: Thing) => {
      if (t.bomb) {
        drawBomb(t.x, t.y);
        return;
      }
      const it = ITEMS[t.item];
      drawPic(nugs[t.item].pic, t.x, t.y, t.rot);
      // the golden bud sparkles
      if (it.shiny && Math.floor(clock * 6 + t.x) % 3 === 0) {
        ctx.fillStyle = "#ffffff";
        const a = clock * 4 + t.x;
        ctx.fillRect(Math.round(t.x + Math.cos(a) * 12), Math.round(t.y + Math.sin(a) * 12), 1, 1);
        ctx.fillRect(Math.round(t.x - Math.cos(a) * 9), Math.round(t.y - Math.sin(a) * 9), 1, 1);
      }
    };

    // the bomb, with its fuse and a spark that flickers
    const drawBomb = (bx: number, by: number, size = 1, glow = true) => {
      if (glow) {
        // a red light around it that breathes slowly
        ctx.globalAlpha = Math.sin(clock * 6) > 0 ? 0.9 : 0.6;
        drawPic(bombGlow, bx, by);
        ctx.globalAlpha = 1;
      }
      ctx.save();
      ctx.translate(px(bx), px(by));
      if (size !== 1) ctx.scale(size, size);
      const w = bombPic.width;
      ctx.drawImage(bombPic, -w / 2, -w / 2);
      const y = -BOMB_R - 3;
      ctx.fillStyle = "#8a6a3a"; // the fuse
      ctx.fillRect(1, y - 2, 2, 2);
      ctx.fillRect(3, y - 4, 2, 2);
      const on = Math.floor(clock * 8) % 2 === 0; // the spark
      ctx.fillStyle = on ? "#ffffff" : YELLOW;
      ctx.fillRect(4, y - 7, 3, 3);
      ctx.fillStyle = "#ff7a1a";
      if (on) {
        ctx.fillRect(5, y - 9, 1, 1);
        ctx.fillRect(2, y - 6, 1, 1);
        ctx.fillRect(8, y - 6, 1, 1);
      } else {
        ctx.fillRect(3, y - 8, 1, 1);
        ctx.fillRect(7, y - 8, 1, 1);
        ctx.fillRect(8, y - 4, 1, 1);
      }
      ctx.restore();
    };

    // a little X (lives, and where something was dropped)
    const drawX = (cx: number, cy: number, color: string) => {
      for (let i = -3; i <= 3; i++) {
        ctx.fillStyle = INK;
        ctx.fillRect(cx + i - 1, cy + i - 1, 3, 3);
        ctx.fillRect(cx - i - 1, cy + i - 1, 3, 3);
      }
      ctx.fillStyle = color;
      for (let i = -3; i <= 3; i++) {
        ctx.fillRect(cx + i, cy + i, 1, 1);
        ctx.fillRect(cx - i, cy + i, 1, 1);
      }
    };

    // the background: your trippy picture, wobbling (every couple of rows slides sideways on a slow wave, faster with the music),
    // made a bit darker so the nugs stand out. Until it has loaded (or if it's missing): the night dojo.
    let wob = 0;
    const drawBack = () => {
      if (bg) {
        const iw = bg.width;
        const ih = bg.height;
        const sc = Math.max((W + BG_WOBBLE * 2 + 4) / iw, H / ih); // fill the screen ("cover"), a little wider for the wobble
        const dw = iw * sc;
        const dh = ih * sc;
        const ox = (W - dw) / 2;
        const oy = (H - dh) / 2;
        wob += 1 / 60; // (the picture drifts at one calm speed: it used to jump and flash pink on every beat)
        const STRIP = 2;
        for (let y = 0; y < H; y += STRIP) {
          const shift = Math.sin(wob * 1.6 + y * 0.06) * BG_WOBBLE;
          const sy = (y - oy) / sc;
          ctx.drawImage(bg, 0, sy, iw, STRIP / sc, Math.round(ox + shift), y, dw, STRIP);
        }
        ctx.fillStyle = `rgba(10,4,20,${BG_DARKEN})`;
        ctx.fillRect(0, 0, W, H);
        return;
      }
      const bands = ["#140820", "#1c0c2c", "#241036", "#2c1440", "#34184a"];
      const bh = Math.ceil(H / bands.length);
      bands.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(0, i * bh, W, bh);
      });
      ctx.fillStyle = "rgba(255,224,246,0.16)"; // the moon behind the paper
      ctx.beginPath();
      ctx.arc(W - 64, 44, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#3c1a50"; // wooden frames
      for (let x = 0; x < W; x += 40) ctx.fillRect(x, 0, 2, H);
      for (let y = 30; y < H; y += 40) ctx.fillRect(0, y, W, 2);
      ctx.fillStyle = "#4a2262";
      for (let x = 0; x < W; x += 40) ctx.fillRect(x, 0, 1, H);
      ctx.fillStyle = "#1a0a24"; // the floor
      ctx.fillRect(0, H - 8, W, 8);
      ctx.fillStyle = "#4a2262";
      ctx.fillRect(0, H - 8, W, 1);
    };

    // the speaker + volume slider, top left
    const drawFx = () => {
      const x = 2;
      const y = 5;
      ctx.fillStyle = "#000";
      ctx.fillRect(x - 1, y - 1, 12, 9);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x, y + 2, 2, 3);
      ctx.fillRect(x + 2, y + 1, 1, 5);
      ctx.fillRect(x + 3, y, 1, 7);
      if (fxOn && fxVol > 0) {
        ctx.fillRect(x + 5, y + 2, 1, 3);
        ctx.fillRect(x + 7, y + 1, 1, 5);
      } else {
        ctx.fillStyle = PINK;
        for (let i = 0; i < 5; i++) {
          ctx.fillRect(x + 5 + i, y + 1 + i, 1, 1);
          ctx.fillRect(x + 9 - i, y + 1 + i, 1, 1);
        }
      }
      const { x: sx, top, bottom } = FX_SLIDER;
      const vol = fxOn ? fxVol : 0;
      const knobY = Math.round(bottom - vol * (bottom - top));
      ctx.globalAlpha = fxDrag >= 0 ? 1 : 0.75;
      ctx.fillStyle = INK;
      ctx.fillRect(sx - 1, top - 1, 5, bottom - top + 2);
      ctx.fillStyle = "#6e6478";
      ctx.fillRect(sx, top, 3, bottom - top);
      ctx.fillStyle = PINK;
      ctx.fillRect(sx, knobY, 3, bottom - knobY);
      ctx.fillStyle = INK;
      ctx.fillRect(sx - 3, knobY - 2, 9, 5);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(sx - 2, knobY - 1, 7, 3);
      ctx.globalAlpha = 1;
    };

    // the II pause button, top right (next to the lives)
    const drawPauseBtn = () => {
      const { x, y, w, h } = PAUSE_BTN;
      ctx.fillStyle = INK;
      ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
      ctx.fillStyle = "rgba(74,20,71,0.9)";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x + 5, y + 3, 2, h - 6);
      ctx.fillRect(x + 9, y + 3, 2, h - 6);
    };

    // a blade trail in one of the BLADE styles. pts = oldest ... newest
    const drawBladeWith = (c: CanvasRenderingContext2D, style: BladeId, pts: { x: number; y: number }[]) => {
      if (pts.length < 2) return;
      const n = pts.length;
      const kick = beatKick();
      // the blade is one smooth shape: thin at the old end, fat near your finger, and a sharp tip
      const nx: number[] = [];
      const ny: number[] = [];
      for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)];
        const b = pts[Math.min(n - 1, i + 1)];
        const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        nx.push(-(b.y - a.y) / l);
        ny.push((b.x - a.x) / l);
      }
      const wide = (i: number) => {
        const k = i / (n - 1);
        return k < 0.82 ? Math.pow(k / 0.82, 0.8) : (1 - k) / 0.18;
      };
      const shape = (w: number, color: string, wob = 0) => {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < n; i++) {
          const q = wide(i) * w + (wob && i < n - 1 ? Math.random() * wob : 0);
          c.lineTo(pts[i].x + nx[i] * q, pts[i].y + ny[i] * q);
        }
        for (let i = n - 1; i > 0; i--) {
          const q = wide(i) * w + (wob && i < n - 1 ? Math.random() * wob : 0);
          c.lineTo(pts[i].x - nx[i] * q, pts[i].y - ny[i] * q);
        }
        c.fill();
      };
      // the same shape in pieces, each piece its own colour
      const pieces = (w: number, color: (i: number) => string) => {
        for (let i = 1; i < n; i++) {
          const a = wide(i - 1) * w;
          const b = wide(i) * w;
          c.fillStyle = color(i);
          c.beginPath();
          c.moveTo(pts[i - 1].x + nx[i - 1] * a, pts[i - 1].y + ny[i - 1] * a);
          c.lineTo(pts[i].x + nx[i] * b, pts[i].y + ny[i] * b);
          c.lineTo(pts[i].x - nx[i] * b, pts[i].y - ny[i] * b);
          c.lineTo(pts[i - 1].x - nx[i - 1] * a, pts[i - 1].y - ny[i - 1] * a);
          c.fill();
        }
      };
      if (style === "lightning") {
        // a jagged zap that jumps around
        const zig = pts.map((p, i) => ({ x: p.x + (i > 0 && i < n - 1 ? (Math.random() - 0.5) * 7 : 0), y: p.y + (i > 0 && i < n - 1 ? (Math.random() - 0.5) * 7 : 0) }));
        shape(3.6, "rgba(80,140,255,0.35)");
        c.lineJoin = "round";
        for (const [color, width] of [
          ["rgba(120,180,255,0.9)", 2.4],
          ["#ffffff", 1],
        ] as [string, number][]) {
          c.strokeStyle = color;
          c.lineWidth = width;
          c.beginPath();
          c.moveTo(zig[0].x, zig[0].y);
          for (let i = 1; i < n; i++) c.lineTo(zig[i].x, zig[i].y);
          c.stroke();
        }
        return;
      }
      if (style === "smoke") {
        shape(6.5, "rgba(210,210,225,0.28)", 2.5);
        shape(4, "rgba(235,235,245,0.4)", 1.5);
        shape(1.6, "rgba(255,255,255,0.95)");
      } else if (style === "fire") {
        shape(5, "rgba(214,40,20,0.75)", 2.8);
        shape(3.2, "rgba(255,138,26,0.95)", 1.2);
        shape(1.5, "#ffe98a");
      } else if (style === "rainbow") {
        pieces(4.2, (i) => `hsl(${(i * 22 + clock * 240) % 360},100%,62%)`);
        shape(1.4, "#ffffff");
      } else if (style === "beat") {
        const m = 1 + kick * 1.2;
        shape(4.4 * m, `hsla(${(clock * 90) % 360},100%,60%,0.55)`);
        shape(2.6 * m, `hsl(${(clock * 90) % 360},100%,72%)`);
        shape(1.2 * m, "#ffffff");
      } else if (style === "gold") {
        shape(4, "#3c4258");
        pieces(3, (i) => {
          const sh = 0.5 + 0.5 * Math.sin(clock * 7 - i * 0.5); // a shine running along the blade
          return `rgb(${Math.round(150 + 105 * sh)},${Math.round(160 + 95 * sh)},${Math.round(190 + 65 * sh)})`;
        });
        shape(0.8, "#ffffff");
      } else {
        shape(4.6, "rgba(255,60,200,0.4)");
        shape(3, "#ff5fd2");
        shape(1.7, "#ffffff");
      }
      if (style === "gold" && Math.random() < 0.6) {
        const p = pts[Math.floor(Math.random() * n)];
        c.fillStyle = "#ffffff";
        c.fillRect(Math.round(p.x + (Math.random() - 0.5) * 6), Math.round(p.y + (Math.random() - 0.5) * 6), 1, 1);
      }
    };
    const drawBlades = () => {
      for (const b of blades.values()) drawBladeWith(ctx, blade, b.pts);
    };
    // a looping swipe across an area (for the shop and the SHOP panel)
    const demoSwipe = (x0: number, y0: number, w: number, h: number, t: number) => {
      const ph = (t * 0.9) % 1.4;
      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i < 16; i++) {
        const u = ph - (15 - i) * 0.025;
        if (u < 0 || u > 1) continue;
        pts.push({ x: x0 + u * w, y: y0 + h * 0.8 - Math.sin(u * Math.PI) * h * 0.6 });
      }
      return { pts, ph };
    };
    // the money icon: a little pile of kief (8 x 7)
    const kiefIcon = (c: CanvasRenderingContext2D, x: number, y: number) => {
      c.fillStyle = INK;
      c.fillRect(x + 2, y + 2, 4, 1);
      c.fillRect(x + 1, y + 3, 6, 1);
      c.fillRect(x, y + 4, 8, 3);
      c.fillStyle = "#f0e6a0";
      c.fillRect(x + 3, y + 3, 2, 1);
      c.fillRect(x + 2, y + 4, 4, 1);
      c.fillRect(x + 1, y + 5, 6, 1);
      c.fillStyle = "#d8c870";
      c.fillRect(x + 1, y + 6, 6, 1);
      c.fillStyle = "#ffffff";
      c.fillRect(x + 4, y + 4, 1, 1);
      c.fillRect(x + 2, y + 5, 1, 1);
      c.fillRect(x + 3, y, 1, 1);
      c.fillRect(x + 6, y + 1, 1, 1);
    };
    const demoHalf = [nugs[0].slice(0, -0.3, 0, 0), nugs[0].slice(0, -0.3, 0, 1)]; // (the nug in the shop is always the same one)
    // the picture in the shop's preview box
    const drawPreview = (c: CanvasRenderingContext2D, id: string | null, b: ShopBox, t: number) => {
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      const [kind, key] = (id ?? "").split(":");
      const nugAndSwipe = (style: BladeId) => {
        const sw = demoSwipe(b.x + 6, b.y + 10, b.w - 12, b.h - 24, t);
        if (sw.ph < 0.5) drawPic(nugs[0].pic, cx, cy);
        else {
          const d = (sw.ph - 0.5) * 30;
          for (const side of [0, 1] as const) {
            const k = side ? 1 : -1;
            drawHalf({ x: cx + k * d * 0.4, y: cy + k * d * 0.5, vx: 0, vy: 0, rot: k * d * 0.04, vr: 0, item: 0, side, pic: demoHalf[side], ang: -0.3, off: 0, age: d * 0.03 });
          }
        }
        drawBladeWith(c, style, sw.pts);
      };
      if (kind === "blade") {
        nugAndSwipe(key as BladeId);
        return;
      }
      c.font = `8px ${fontFamily}`;
      c.textAlign = "center";
      c.textBaseline = "top";
      if (key === "life") {
        const n = maxLives() + (lv.life < 2 ? 1 : 0);
        for (let i = 0; i < n; i++) drawX(Math.round(cx - (n - 1) * 6 + i * 12), Math.round(cy - 10), i === n - 1 && lv.life < 2 ? GREEN : "#5a4a6a");
        c.fillStyle = GREEN;
        c.fillText(lv.life < 2 ? "+1 LIFE" : "MAXED", cx, cy + 8);
      } else if (key === "guard") {
        drawBomb(cx, cy + 2);
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * Math.PI * 2 + t * 2;
          c.fillStyle = k % 2 ? "#6ae0ff" : "#ffffff";
          c.fillRect(Math.round(cx + Math.cos(a) * 18), Math.round(cy + 2 + Math.sin(a) * 18), 2, 2);
        }
      } else if (key === "gold") {
        drawPic(nugs[ITEMS.length - 1].pic, cx, cy - 6, Math.sin(t * 2) * 0.3);
        if (Math.floor(t * 6) % 2 === 0) {
          c.fillStyle = "#ffffff";
          c.fillRect(Math.round(cx + Math.cos(t * 4) * 12), Math.round(cy - 6 + Math.sin(t * 4) * 12), 1, 1);
        }
        c.fillStyle = YELLOW;
        c.fillText(`X${Math.min(lv.gold + 2, 3)}`, cx, cy + 14);
      } else if (key === "reach") {
        nugAndSwipe(blade);
        c.strokeStyle = "rgba(255,255,255,0.25)";
        c.lineWidth = 8 + lv.reach * 3;
        const sw = demoSwipe(b.x + 6, b.y + 10, b.w - 12, b.h - 24, t);
        if (sw.pts.length > 1) {
          c.beginPath();
          c.moveTo(sw.pts[0].x, sw.pts[0].y);
          for (const p of sw.pts) c.lineTo(p.x, p.y);
          c.stroke();
        }
      } else {
        nugAndSwipe(blade);
      }
    };

    // ---------- the game loop ----------
    const step = (dt: number) => {
      clock += dt;
      s.t += dt;
      if (s.mode === "running") s.runT += dt;
      const real = dt; // (dt below can be slower than real time)
      s.stop = Math.max(0, s.stop - real);
      for (const c of s.slashes) c.life -= real;
      s.slashes = s.slashes.filter((c) => c.life > 0);
      for (const c of s.stains) c.life -= real;
      s.stains = s.stains.filter((c) => c.life > 0);
      for (const c of s.warns) c.life -= real;
      s.warns = s.warns.filter((c) => c.life > 0);
      if (s.mode === "running") boardRef.current?.live(s.score, s.runT); // (a SCORE ATTACK round counts your score even while you're still alive)
      if (s.shake > 0) s.shake -= dt;
      if (s.flash > 0) s.flash -= dt * 2;

      // you cut a bomb: everything stands still while the light breaks out of it
      if (s.boom) {
        s.boom.t += real;
        if (s.boom.t > 0.8) blow();
        return;
      }
      // THE GIANT NUG
      const g = s.giant;
      if (g && s.mode === "running") {
        g.rot += real * 1.1;
        g.punch = Math.max(0, g.punch - real * 9);
        for (const m of g.marks) m.t += real;
        g.y += (72 - g.y) * Math.min(1, real * 5);
        if (!g.open && g.y < 96) g.open = true;
        if (g.open) g.t += real;
        if (g.t >= GIANT_TIME) giantEnd();
      }
      const quick = s.stop > 0 ? real * 0.06 : real; // (pieces, dust and words never go in slow motion, or they'd hang in front of the giant)
      if (s.giant) dt *= GIANT_SLOW;
      if (s.stop > 0) dt *= 0.06; // the tiny freeze on a cut

      if (s.mode === "running" && zen && s.runT >= ZEN_TIME) {
        if (s.giant) giantEnd();
        gameOver("TIME'S UP!");
      }
      if (s.mode === "running") {
        // time for the next throw (with music on: it waits for the next beat, but never long)
        s.waveT -= dt;
        // time for the giant nug? Then nothing new is thrown until the air is empty
        const due = !s.giant && s.wave >= s.nextGiant && !(zen && s.runT > ZEN_TIME - 6);
        if (due && !s.queue.length && !s.things.length) giantUp();
        if (!due && !s.giant && s.waveT <= 0 && (!beatLive() || beatKick() > 0.85 || s.waveT < -0.5)) startWave();
        for (const q of s.queue)
          if (q.at <= clock) {
            spawn(q.bomb, q.x);
            q.at = -1;
          }
        s.queue = s.queue.filter((q) => q.at >= 0);
      }

      // things fly up and fall back down
      for (const t of s.things) {
        if (t.done) continue;
        t.vy += GRAVITY * dt;
        t.x += t.vx * dt;
        t.y += t.vy * dt;
        t.rot += t.vr * dt;
        if (t.bomb) {
          t.rot = 0; // (the bomb doesn't spin, so its fuse stays on top)
          t.puff -= dt; // sparks and smoke from the fuse
          if (t.puff <= 0 && s.parts.length < 260) {
            t.puff = 0.035;
            s.parts.push({ x: t.x + 5, y: t.y - BOMB_R - 9, vx: (Math.random() - 0.5) * 34 - t.vx * 0.2, vy: -Math.random() * 26, life: 0.25 + Math.random() * 0.4, color: ["#ffd24a", "#ff7a1a", "#ff3b5c", "#fff3b0"][Math.floor(Math.random() * 4)], size: 1 });
          }
        }
        const r = t.bomb ? BOMB_R : ITEMS[t.item].r;
        if (t.vy > 0 && t.y > H + r + 8) {
          t.done = true;
          // a nug got away: lose a life (a bomb falling away is fine)
          if (!t.bomb && s.mode === "running" && zen) {
            s.misses.push({ x: Math.max(8, Math.min(W - 8, t.x)), life: 1.2 }); // (ZEN MODE: no lives lost)
          } else if (!t.bomb && s.mode === "running") {
            s.lives--;
            buzz();
            s.misses.push({ x: Math.max(8, Math.min(W - 8, t.x)), life: 1.2 });
            sfx.miss();
            if (s.lives <= 0) gameOver(`DROPPED ${maxLives()}!`);
          }
        }
      }
      s.things = s.things.filter((t) => !t.done);

      for (const h of s.halves) {
        h.vy += GRAVITY * quick;
        h.x += h.vx * quick;
        h.y += h.vy * quick;
        h.rot += h.vr * quick;
        h.age += quick;
      }
      s.halves = s.halves.filter((h) => h.y < H + 60);

      // a combo ends a moment after the last cut
      if (cut.cut > 0 && clock - cut.cutT > 0.28) {
        if (cut.cut >= COMBO_MIN) {
          s.score += cut.cut;
          s.pops.push({ x: Math.max(50, Math.min(W - 50, cut.cutX)), y: Math.max(26, cut.cutY - 14), text: `COMBO x${cut.cut}! +${cut.cut}`, life: 1.3, color: YELLOW });
          sfx.combo();
        }
        cut.cut = 0;
      }
      // the trails fade quickly
      for (const [id, b] of blades) {
        b.pts = b.pts.filter((p) => p.t > clock - (BLADE_LIFE[blade] ?? 0.14));
        if (!b.down && b.pts.length < 2) blades.delete(id);
      }

      for (const p of s.parts) {
        p.x += p.vx * quick;
        p.y += p.vy * quick;
        p.vy += 220 * quick;
        p.life -= quick;
      }
      s.parts = s.parts.filter((p) => p.life > 0);
      for (const k of s.kief) {
        k.vx *= 1 - 1.5 * quick; // the dust slows down quickly and floats down
        k.vy = Math.min(22, k.vy + 45 * quick);
        k.x += (k.vx + Math.sin(clock * 3 + k.y) * 4) * quick;
        k.y += k.vy * quick;
        k.life -= quick;
      }
      s.kief = s.kief.filter((k) => k.life > 0 && k.y < H + 2);
      for (const p of s.pops) {
        p.y -= 14 * quick;
        p.life -= quick;
      }
      s.pops = s.pops.filter((p) => p.life > 0);
      for (const m of s.misses) m.life -= quick;
      s.misses = s.misses.filter((m) => m.life > 0);
    };

    // THE GIANT NUG, with light behind it and your cuts in it
    const drawGiant = (g: Giant) => {
      ctx.fillStyle = "rgba(8,2,18,0.42)";
      ctx.fillRect(-4, -4, W + 8, H + 8);
      ctx.save();
      ctx.translate(px(g.x), px(g.y));
      ctx.fillStyle = "rgba(200,255,158,0.1)";
      for (let i = 0; i < 9; i++) {
        const a = clock * 0.35 + (i / 9) * 6.2832;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 230, Math.sin(a) * 230);
        ctx.lineTo(Math.cos(a + 0.3) * 230, Math.sin(a + 0.3) * 230);
        ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 0.35;
      drawPic(giantGlow, g.x, g.y);
      ctx.globalAlpha = 1;
      const it = ITEMS[g.item];
      const jx = g.punch * (Math.random() - 0.5) * 4;
      const size = 1 + g.punch * 0.06;
      drawPic(giants[g.item].pic, g.x + jx, g.y, giantRot(g), size);
      for (const m of g.marks) {
        const k = Math.max(0.35, 1 - m.t * 1.2);
        drawSlash(g.x + jx + m.x, g.y + m.y, m.ang, m.len + 4, 4.2 * k, it.colors.dark);
        drawSlash(g.x + jx + m.x, g.y + m.y, m.ang, m.len, 2.6 * k, it.inside);
      }
    };
    // the bomb you cut: beams of light grow out of it
    const drawBoom = (b: { x: number; y: number; t: number }) => {
      const k = Math.min(1, b.t / 0.8);
      ctx.fillStyle = `rgba(8,2,18,${0.55 * Math.min(1, k * 3)})`;
      ctx.fillRect(-4, -4, W + 8, H + 8);
      for (let i = 0; i < 11; i++) {
        if (k < i * 0.06) continue;
        const a = i * 2.39996;
        const w = 0.05 + (k - i * 0.06) * 0.24;
        const l = 40 + k * 380;
        ctx.fillStyle = i % 3 ? "rgba(255,244,214,0.92)" : "rgba(255,95,130,0.9)";
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x + Math.cos(a - w) * l, b.y + Math.sin(a - w) * l);
        ctx.lineTo(b.x + Math.cos(a + w) * l, b.y + Math.sin(a + w) * l);
        ctx.fill();
      }
      drawBomb(b.x + (Math.random() - 0.5) * 3 * k, b.y + (Math.random() - 0.5) * 3 * k, 1 + k * 0.35);
    };

    const render = () => {
      ctx.save();
      if (s.shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * 5), Math.round((Math.random() - 0.5) * 5));
      drawBack();
      for (const c of s.stains) {
        ctx.globalAlpha = Math.min(1, c.life / 1.6) * 0.42;
        drawPic(c.pic, c.x, c.y, c.flip);
      }
      ctx.globalAlpha = 1;
      if (s.giant) drawGiant(s.giant);
      for (const h of s.halves) drawHalf(h);
      for (const t of s.things) if (!t.done) drawThing(t);
      for (const p of s.parts) {
        ctx.fillStyle = p.color;
        ctx.fillRect(px(p.x), px(p.y), p.size ?? 1, p.size ?? 1);
      }
      // kief: 1 pixel dust that twinkles as it falls
      for (const k of s.kief) {
        ctx.globalAlpha = Math.min(1, k.life);
        ctx.fillStyle = Math.random() < 0.08 ? "#ffffff" : k.color;
        ctx.fillRect(px(k.x), px(k.y), 1, 1);
      }
      ctx.globalAlpha = 1;
      for (const c of s.slashes) {
        const k = Math.min(1, c.life / 0.16);
        drawSlash(c.x, c.y, c.ang, c.len * (1.25 - k * 0.25), 3.4 * k, PINK);
        drawSlash(c.x, c.y, c.ang, c.len * (1.2 - k * 0.2), 2 * k, "#ffffff");
      }
      drawBlades();
      if (s.boom) drawBoom(s.boom);
      ctx.restore();
      // a bomb is about to come up here
      for (const c of s.warns) {
        ctx.globalAlpha = Math.min(1, c.life * 4);
        const bob = Math.sin(clock * 9) * 1.5;
        ctx.fillStyle = INK;
        ctx.fillRect(px(c.x - 6), px(H - 22 + bob), 12, 15);
        ctx.fillStyle = RED;
        ctx.fillRect(px(c.x - 5), px(H - 21 + bob), 10, 13);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(px(c.x - 1), px(H - 19 + bob), 2, 6);
        ctx.fillRect(px(c.x - 1), px(H - 12 + bob), 2, 2);
      }
      ctx.globalAlpha = 1;

      // dropped: a red X at the bottom where it fell
      for (const m of s.misses) {
        ctx.globalAlpha = Math.min(1, m.life);
        drawX(Math.round(m.x), H - 14, RED);
      }
      ctx.globalAlpha = 1;
      for (const p of s.pops) text(p.text, p.x, p.y, p.color, p.size ?? 8);
      if (s.giant && s.giant.open) {
        const g = s.giant;
        text(g.hits ? String(g.hits) : "CUT IT!", W / 2, g.hits ? 8 - g.punch * 2 : 12, g.hits ? "#ffffff" : YELLOW, g.hits ? 24 : 16);
        const left = Math.max(0, 1 - g.t / GIANT_TIME); // the time you have left
        ctx.fillStyle = INK;
        ctx.fillRect(W / 2 - 51, H - 13, 102, 7);
        ctx.fillStyle = left < 0.3 ? RED : GREEN;
        ctx.fillRect(W / 2 - 50, H - 12, px(100 * left), 5);
      }

      if (s.mode === "running") {
        text(String(s.score), 18, 4, YELLOW, 16, "left");
        if (bestNow() > 0) text(`BEST ${bestNow()}`, 18, 22, "#b48ad0", 8, "left");
        const ml = maxLives();
        if (zen) {
          // ZEN MODE: the time left instead of lives
          const left = Math.max(0, Math.ceil(ZEN_TIME - s.runT));
          text(`${left}S`, W - 6, 4, left <= 10 && Math.floor(clock * 4) % 2 === 0 ? RED : GREEN, 16, "right");
        } else {
          for (let i = 0; i < ml; i++) drawX(W - 10 - i * 12, 9, i < ml - s.lives ? RED : "#5a4a6a");
          if (s.guard > 0) drawBomb(W - 18 - ml * 12 - 52, 11, 0.55, false); // the BOMB GUARD is still there
        }
        if (!pause.on) drawPauseBtn();
        // how to play, during the first seconds
        if (s.t < 3.5) {
          ctx.globalAlpha = Math.min(1, (3.5 - s.t) / 0.8);
          text(touchRef.current ? "SWIPE! USE 2 FINGERS!" : "HOLD THE MOUSE + DRAG THROUGH THE NUGS!", W / 2, 48, "#ffffff");
          ctx.globalAlpha = 1;
        }
      }

      if (s.mode === "ready") {
        // the start screen every game shares
        const top = boardRef.current?.top();
        drawStartScreen(ctx, fontFamily, {
          W,
          H,
          t: clock,
          title: GAME_TITLE,
          sub: zen ? `< ZEN: ${ZEN_TIME} SEC, NO BOMBS >` : "< CLASSIC >",
          lines: zen
            ? [
                [touchRef.current ? "SWIPE TO CHOP NUGS" : "DRAG TO CHOP NUGS", "#ffffff"],
                ["NO BOMBS, NO LIVES", KIT.lilac],
                [`CHOP ALL YOU CAN IN ${ZEN_TIME}S`, KIT.lilac],
              ]
            : [
                [touchRef.current ? "SWIPE TO CHOP NUGS" : "DRAG TO CHOP NUGS", "#ffffff"],
                ["DON'T CUT THE BOMBS", "#ff6a6a"],
                [`DROP ${maxLives()} = GAME OVER`, KIT.lilac],
              ],
          start: touchRef.current ? "TAP TO START" : "SPACE = START",
          best: !zen && top ? `#1 ${top.name} ${top.score}` : bestNow() > 0 ? `BEST ${bestNow()}` : undefined,
          hint: touchRef.current ? "TAP THE MODE TO SWITCH" : "\u2190 \u2192 = MODE   M = SOUNDS   - / + = FX",
          kick: beatKick(),
        });
        drawPanels();
      }

      if (s.mode === "over") {
        // the game over screen every game shares
        drawOverScreen(ctx, fontFamily, {
          W,
          H,
          t: clock,
          age: s.t,
          title: s.why,
          score: `SCORE ${s.score}`,
          best: `BEST ${bestNow()}`,
          newBest: s.newBest,
          stats: zen ? "ZEN MODE" : undefined,
          again: touchRef.current ? "TAP = AGAIN" : "SPACE = AGAIN",
          saved: `+${s.kiefRun} KIEF SAVED`,
        });
        if (s.t > 0.4) drawPanels();
      }

      if (pause.on) drawPauseMenu(ctx, fontFamily, { W, H, row: pause.row, t: pauseClock, touch: touchRef.current, stats: `SCORE ${s.score}  +${s.kiefRun} KIEF` });

      // the bomb: a white flash
      if (s.flash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${Math.min(1, s.flash) * 0.6})`;
        ctx.fillRect(0, 0, W, H);
      }
      // the shop covers everything (the speaker + slider are hidden then: the shop's X sits there)
      if (shop.open)
        drawPinkShop(ctx, fontFamily, SHOP_ROWS, shop.ui, shopHooks, {
          W,
          H,
          touch: touchRef.current,
          backLine: shop.from === "pause" ? "BACK TO YOUR GAME" : "BACK TO THE START SCREEN",
        });
      else drawFx();
    };
    // the two side panels on the start + game over screens: your kief, and the SHOP
    const drawPanels = () =>
      drawSidePanels(ctx, fontFamily, {
        W,
        money: bank,
        moneyName: "KIEF",
        icon: kiefIcon,
        touch: touchRef.current,
        t: clock,
        preview: (c, cx, cy) => {
          const sw = demoSwipe(cx - 22, cy - 18, 44, 36, clock);
          drawPic(nugs[0].pic, cx, cy);
          drawBladeWith(c, blade, sw.pts);
        },
      });

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (shop.open) {
        shop.ui.t += dt; // (the game behind the shop waits)
        clock += dt;
      } else if (pause.on) pauseClock += dt; // only for the blinking text
      else step(dt);
      render();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onModeKey, true);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onHidden);
      api.current = null;
      try {
        ac?.close();
      } catch {}
    };
  }, [fontFamily]);

  // ---------- mouse + finger ----------
  // The canvas box is measured once when you press (not on every move), and every in-between point the browser
  // collected is used, so fast swipes on phones still cut everything they pass through.
  const rect = useRef({ left: 0, top: 0, sc: 1, ox: 0, oy: 0 });
  const measure = () => {
    const c = canvasRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const sc = Math.min(r.width / W, r.height / H); // the picture is fitted inside the canvas box ("contain")
    rect.current = { left: r.left, top: r.top, sc, ox: (r.width - W * sc) / 2, oy: (r.height - H * sc) / 2 };
  };
  const gx = (cx: number) => (cx - rect.current.left - rect.current.ox) / rect.current.sc;
  const gy = (cy: number) => (cy - rect.current.top - rect.current.oy) / rect.current.sc;

  return (
    <>
      <canvas
        ref={canvasRef}
        width={W * Q}
        height={H * Q}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.preventDefault();
          // (every finger is its own blade, so two hands can cut at the same time)
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {}
          measure();
          api.current?.down(e.pointerId, gx(e.clientX), gy(e.clientY), e.isPrimary);
        }}
        onPointerMove={(e) => {
          const list = e.nativeEvent.getCoalescedEvents?.() ?? [];
          if (list.length > 1) for (const p of list) api.current?.move(e.pointerId, gx(p.clientX), gy(p.clientY));
          else api.current?.move(e.pointerId, gx(e.clientX), gy(e.clientY));
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          api.current?.up(e.pointerId);
        }}
        onPointerCancel={(e) => api.current?.up(e.pointerId)}
        onLostPointerCapture={(e) => api.current?.up(e.pointerId)}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "contain",
          imageRendering: "pixelated",
          background: "#140820",
          touchAction: "none",
          cursor: "crosshair",
        }}
      />
      {SHOW_TOP10 && <ScorePanel game="ninja" title="WEED NINJA" apiRef={boardRef} fontFamily={fontFamily} accent={PINK} />}
    </>
  );
}
