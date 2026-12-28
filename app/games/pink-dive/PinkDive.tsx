"use client";

// PINK DIVE: the daily word dive.
// 7 prompts a day (the same for everyone), 25 seconds each. Type an answer: the RARER it is, the DEEPER your pink sub sinks.
// At the end you see how deep you got, how you did against today's other divers, and you can share it.
//
//   the prompts + answers ......... game/dive/prompts.ts   (add your own there)
//   which prompts today, checking . game/dive/daily.ts
//   today's players (live rarity) . app/api/dive/route.ts  (same database as the scoreboards)
//
// The sea behind the cards is drawn on a canvas (how fine it is: game/dive/look.ts), everything you read and tap is normal page text.

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { PROMPTS, TIERS, type Prompt } from "../../../game/dive/prompts";
import { BANDS, DUEL, PER_DAY, SECONDS, bandOf, check, diveNumber, isMusicFriday, norm, practicePrompts, promptsForDive, suggest, type Hit } from "../../../game/dive/daily";
import BackToWorld from "../../components/BackToWorld";
import { FullscreenBlinkButton } from "../../components/Fullscreen";
import { Finish, Glide, Watch, artOf, detailFor, ease, finer, light } from "../../../game/dive/look"; // the graphics toolkit
import Answers from "./Answers"; // the rarest answers, after the game
import Mine from "./Mine"; // PINK MINE: the other look of the dive (digging into the earth instead of sinking into the sea)
import { buzz } from "../../../game/buzz"; // the phone buzz on a hit (game/buzz.ts)

const PINK = "#ff5fd2";
const INK = "#0b0614";
// PINK MINE (the demo): the same daily game with the other look. For now it only shows when the address ends in ?mine
//   pinkmane.site/games/pink-dive?mine
// MINE_DAILY = true makes the two take turns for everybody: mine on odd dive numbers, sea on even ones (dive 17 = 12 December 2026 = the first mine day)
// (?mine and ?sea in the address still force one of them).
const MINE_DAILY = true;
const SAVE_KEY = "pinkdive-save";
const SEEN_KEY = "pinkdive-seen"; // the prompts you've had lately (practice picks ones you haven't)
const SOUND_KEY = "pinkmane-dive-sound";
const VOL_KEY = "pinkmane-dive-vol"; // how loud the beeps are (0-1)
const OPTS_KEY = "pinkmane-dive-options"; // the other settings from the ESC menu
const NAME_KEY = "pinkrun-name"; // the same name as on every other scoreboard
const NAMED_KEY = "pinkdive-named"; // the name you put on today's board
const REPLAY_KEY = "pinkdive-replay"; // the dive number you used your one REPLAY on
// WEED LEAVES: every daily dive pays some (more the deeper you got), spend them on sub skins in the SUB SHOP.
// Kept in this browser only (like the best scores in the other games).
const LEAVES_KEY = "pinkdive-leaves";
const PAID_KEY = "pinkdive-paid"; // the last dive that paid out (so a dive only pays once)
const OWNED_KEY = "pinkdive-skins";
const SKIN_KEY = "pinkdive-skin";
const leavesFor = (total: number) => 5 + Math.round(total / 10); // 5 for diving at all, +1 for every 100 m
// THE SUB SKINS: hull colour, the light top edge, the dark bottom edge, the propeller. rainbow = the colours run along the
// hull, ghost = see-through. To add one: copy a line, give it a new id, name, price and colours.
type Skin = { id: string; name: string; price: number; hull: string; light: string; dark: string; prop: string; rainbow?: boolean; ghost?: boolean };
// (kept in price order, cheapest first: the SUB SHOP shows them in this order)
const SKINS: Skin[] = [
  { id: "pink", name: "PINK SUB", price: 0, hull: "#ff46c8", light: "#ff9be8", dark: "#b0208c", prop: "#ffd6ef" },
  { id: "toxic", name: "TOXIC", price: 60, hull: "#5adc3c", light: "#b4ff8c", dark: "#2a8a1c", prop: "#e6ffd0" },
  { id: "ice", name: "ICE", price: 90, hull: "#7ad8ff", light: "#d8f6ff", dark: "#3a8cc0", prop: "#ffffff" },
  { id: "mint", name: "MINT CHIP", price: 100, hull: "#7ce8c0", light: "#d8fff0", dark: "#2c9a7c", prop: "#ffffff" },
  { id: "void", name: "VOID", price: 120, hull: "#2a1c3c", light: "#6a4c8c", dark: "#0c0614", prop: "#b48cff" },
  { id: "sunset", name: "SUNSET", price: 140, hull: "#ff8a3c", light: "#ffd27a", dark: "#b03a5c", prop: "#ffe6c0" },
  { id: "gold", name: "GOLD RUSH", price: 160, hull: "#f0b828", light: "#ffe48a", dark: "#a8700c", prop: "#fff2c0" },
  { id: "kush", name: "KUSH", price: 180, hull: "#2c7a34", light: "#7adc6a", dark: "#124018", prop: "#c8ffb0" },
  { id: "blood", name: "BLOOD MOON", price: 200, hull: "#8a0c1c", light: "#e03a4a", dark: "#3c0410", prop: "#ffb0b8" },
  { id: "bone", name: "BONE", price: 220, hull: "#ece4d4", light: "#ffffff", dark: "#a89c88", prop: "#ffffff" },
  { id: "blackout", name: "BLACKOUT", price: 240, hull: "#171026", light: "#fff0a8", dark: "#05020a", prop: "#fff0a8" },
  { id: "lava", name: "LAVA", price: 280, hull: "#e8401c", light: "#ffa040", dark: "#8a1808", prop: "#ffd080" },
  { id: "neon", name: "NEON", price: 320, hull: "#18f0ff", light: "#c0fbff", dark: "#0a7c9c", prop: "#ff46c8" },
  { id: "chrome", name: "CHROME", price: 350, hull: "#c4ccd8", light: "#ffffff", dark: "#68727f", prop: "#f0f6ff" },
  { id: "rainbow", name: "RAINBOW", price: 420, hull: "#ff46c8", light: "#ffffff", dark: "#6a2c8c", prop: "#ffffff", rainbow: true },
  { id: "ghost", name: "GHOST SHIP", price: 650, hull: "#d6ccf0", light: "#ffffff", dark: "#8a7cb0", prop: "#ffffff", ghost: true },
];
// PINK MINE has its own short list: on the little miner most colours looked the same, so the MINER SHOP only sells these
// (plus the free pink one). The sub still has every skin. A skin that isn't a miner skin shows as the pink miner on a mine day.
const MINER_SKINS = ["pink", "toxic", "void", "chrome", "ghost", "bone"];
const skinOf = (id: string) => SKINS.find((k) => k.id === id) ?? SKINS[0];
// THE CUSTOM SUB: yours to paint (the hull and the propeller, any colour) once you've WON THE WEEK 3 times.
// The light top edge and the dark bottom edge are worked out from the hull colour.
const CUSTOM_KEY = "pinkdive-custom"; // your two colours
const CUSTOM_OPEN_KEY = "pinkdive-custom-open"; // "1" once it's unlocked (it stays unlocked)
type CustomPaint = { hull: string; prop: string };
const CUSTOM_START: CustomPaint = { hull: "#ff46c8", prop: "#ffd6ef" };
const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
const mixHex = (hex: string, to: number, k: number) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + to * k).toString(16).padStart(2, "0")).join("");
const customSkin = (p: CustomPaint): Skin => ({ id: "custom", name: "CUSTOM SUB", price: 0, hull: p.hull, light: mixHex(p.hull, 255, 0.5), dark: mixHex(p.hull, 0, 0.5), prop: p.prop });
// colours to tap in the painter (the wheel does every colour in between)
const PAINT_SWATCHES = ["#ff46c8", "#ff5a5a", "#ff8a3c", "#ffd84a", "#5adc3c", "#18f0ff", "#56a0ff", "#b77cff", "#ffffff", "#c4ccd8", "#2a1c3c", "#0b0614"];
const hsvHex = (h: number, sv: number, v: number) => {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round((v - v * sv * Math.max(0, Math.min(k, 4 - k, 1))) * 255).toString(16).padStart(2, "0");
  };
  return `#${f(5)}${f(3)}${f(1)}`;
};
// THE COLOUR WHEEL: drag on it for the colour (round = which colour, out from the middle = how strong), the slider
// under it for how bright.
function ColorWheel({ value, onPick }: { value: string; onPick: (hex: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [bright, setBright] = useState(100);
  const spot = useRef<{ h: number; s: number }>({ h: 320, s: 0.7 });
  const N = 132;
  useEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext("2d");
    if (!cv || !c) return;
    const img = c.createImageData(N, N), r = N / 2;
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const dx = x + 0.5 - r, dy = y + 0.5 - r, d = Math.hypot(dx, dy) / (r - 1), i = (y * N + x) * 4;
        if (d > 1) continue;
        const hex = hsvHex((Math.atan2(dy, dx) * 180) / Math.PI + 180, d, bright / 100);
        img.data[i] = parseInt(hex.slice(1, 3), 16);
        img.data[i + 1] = parseInt(hex.slice(3, 5), 16);
        img.data[i + 2] = parseInt(hex.slice(5, 7), 16);
        img.data[i + 3] = 255;
      }
    c.putImageData(img, 0, 0);
  }, [bright]);
  const pick = (e: { clientX: number; clientY: number }) => {
    const cv = ref.current;
    if (!cv) return;
    const b = cv.getBoundingClientRect(), dx = (e.clientX - b.left) / b.width - 0.5, dy = (e.clientY - b.top) / b.height - 0.5;
    spot.current = { h: (Math.atan2(dy, dx) * 180) / Math.PI + 180, s: Math.min(1, Math.hypot(dx, dy) * 2) };
    onPick(hsvHex(spot.current.h, spot.current.s, bright / 100));
  };
  return (
    <div className="pd-wheel">
      <canvas
        ref={ref}
        width={N}
        height={N}
        className="pd-wheel-cv"
        style={{ outlineColor: value }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pick(e);
        }}
        onPointerMove={(e) => e.buttons > 0 && pick(e)}
        aria-label="Colour wheel: drag to pick a colour"
      />
      <label className="pd-wheel-bright">
        BRIGHT
        <input
          type="range"
          min={15}
          max={100}
          step={1}
          value={bright}
          onChange={(e) => {
            const v = Number(e.target.value);
            setBright(v);
            onPick(hsvHex(spot.current.h, spot.current.s, v / 100));
          }}
          aria-label="How bright the colour is"
        />
      </label>
    </div>
  );
}

// MORE SHOP THINGS: what streams out behind your sub (TRAILS), the colour of its headlight in the dark (LIGHTS),
// and something on top of the dome (TOPPERS). The free ones (price 0) everyone has.
type Gear = { id: string; kind: "trail" | "light" | "top"; name: string; price: number };
const GEAR: Gear[] = [
  { id: "t-bubbles", kind: "trail", name: "BUBBLES", price: 0 },
  { id: "t-glitter", kind: "trail", name: "GLITTER", price: 80 },
  { id: "t-smoke", kind: "trail", name: "SMOKE", price: 110 },
  { id: "t-notes", kind: "trail", name: "MUSIC NOTES", price: 150 },
  { id: "t-hearts", kind: "trail", name: "HEARTS", price: 150 },
  { id: "l-warm", kind: "light", name: "WARM LIGHT", price: 0 },
  { id: "l-pink", kind: "light", name: "PINK LIGHT", price: 70 },
  { id: "l-uv", kind: "light", name: "UV LIGHT", price: 120 },
  { id: "l-rainbow", kind: "light", name: "RAINBOW LIGHT", price: 300 },
  { id: "x-none", kind: "top", name: "NOTHING ON TOP", price: 0 },
  { id: "x-horns", kind: "top", name: "DEVIL HORNS", price: 100 },
  { id: "x-crown", kind: "top", name: "CROWN", price: 200 },
  { id: "x-halo", kind: "top", name: "HALO", price: 250 },
];
type GearOn = { trail: string; light: string; top: string };
const GEAR_KEY = "pinkdive-gear";
const GEAR_START: GearOn = { trail: "t-bubbles", light: "l-warm", top: "x-none" };

// STREAKS: dive the daily dive on days in a row. These streaks pay a bonus (on top of the dive's own leaves).
const STREAK_KEY = "pinkdive-streak";
const STREAK_BONUS: Record<number, number> = { 3: 15, 7: 40, 14: 80, 30: 150, 60: 300 };

// BADGES: little trophies you collect (each new one pays 10 leaves). Kept in this browser.
const BADGES_KEY = "pinkdive-badges";
const BADGES: { id: string; name: string; how: string; icon: string }[] = [
  { id: "first", name: "FIRST DIVE", how: "finish a daily dive", icon: "🌊" },
  { id: "million", name: "ONE IN A MILLION", how: "give a ONE IN A MILLION answer", icon: "💎" },
  { id: "deep3", name: "DEEP CUTTER", how: "3 DEEP CUT or rarer answers in one dive", icon: "🔪" },
  { id: "perfect", name: "NO SKIPS", how: "answer all 7 in a daily dive", icon: "✅" },
  { id: "abyss", name: "THE ABYSS", how: "reach 5,000 m in a daily dive", icon: "🕳" },
  { id: "top", name: "DEEPER THAN 90%", how: "beat 90% of the day's divers (5 or more)", icon: "👑" },
  { id: "streak7", name: "7 DAYS IN A ROW", how: "a 7 day streak", icon: "🔥" },
  { id: "streak30", name: "30 DAYS IN A ROW", how: "a 30 day streak", icon: "☄" },
  { id: "friday", name: "MUSIC HEAD", how: "finish a MUSIC FRIDAY dive", icon: "🎧" },
  { id: "collector", name: "COLLECTOR", how: "own 6 things from the shop", icon: "🛍" },
  { id: "beatfriend", name: "FRIEND BEATER", how: "beat a friend's challenge", icon: "⚔" },
  { id: "leviathan", name: "I SAW IT", how: "meet the thing in the deep", icon: "👁" },
];

// MUSIC: every depth zone plays a different PINKMANE track (from the site's own music), muffled more and more the
// deeper you are, with sonar pings from the MIDNIGHT ZONE down. index 0 = at the surface, then one per zone (ZONES).
const ZONE_SONGS: { title: string; file: string }[] = [
  { title: "pinkmane random beat [cartman playing cart off a cart]", file: "/music/beat-6.mp3" },
  { title: "pinkmane random beat [jellycrystal]", file: "/music/beat-16.mp3" },
  { title: "pinkmane random beat [nightshade]", file: "/music/beat-12.mp3" },
  { title: "pinkmane random beat [skeleton trip]", file: "/music/beat-9.mp3" },
  { title: "pinkmane random beat [wicked kid]", file: "/music/beat-13.mp3" },
  { title: "pinkmane random beat [oggy spacesip]", file: "/music/beat-17.mp3" },
  { title: "pinkmane random beat [gotta dip]", file: "/music/beat-10.mp3" },
  { title: "pinkmane random beat [bumbu]", file: "/music/beat-11.mp3" },
  { title: "pinkmane random beat [bee attack]", file: "/music/beat-14.mp3" },
  { title: "pinkmane random beat [skate n create]", file: "/music/beat-15.mp3" },
  { title: "pinkmane random beat [ice cave]", file: "/sounds/song.mp3" },
  { title: "pinkmane random beat [bright colors]", file: "/music/beat-2.mp3" },
  { title: "pinkmane random beat [arcade decay]", file: "/music/beat-3.mp3" },
  { title: "pinkmane random beat [signature pickles]", file: "/music/beat-4.mp3" },
  { title: "pinkmane random beat [gabby chewing tobacco]", file: "/music/beat-5.mp3" },
  { title: "pinkmane random beat [lost keys]", file: "/music/beat-7.mp3" },
];
const SOUNDCLOUD = "https://soundcloud.com/pinkmanee";

// a little pixel weed leaf (7 leaflets) for the WEED LEAVES counter
function Leaf({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 13 13" style={{ verticalAlign: "-2px", imageRendering: "pixelated" }} aria-hidden="true">
      <path fill="#3ee05a" d="M6 0h1v8H6zM5 2h1v5H5zM7 2h1v5H7zM2 3h1v1H2zM3 4h1v1H3zM4 5h1v2H4zM10 3h1v1h-1zM9 4h1v1H9zM8 5h1v2H8zM0 7h2v1H0zM2 7h2v1H2zM9 7h2v1H9zM11 7h2v1h-2zM1 8h3v1H1zM9 8h3v1H9z" />
      <path fill="#1c8a2c" d="M6 8h1v5H6z" />
    </svg>
  );
}
// a small picture of a sub in a skin's colours (for the shop)
// (miner = a PINK MINE day: the same skin on the miner's helmet instead)
function SubPic({ skin, w = 60, miner = false }: { skin: Skin; w?: number; miner?: boolean }) {
  const col = (x: number) => (skin.rainbow ? `hsl(${(x * 9) % 360}, 90%, 62%)` : skin.hull);
  if (miner) {
    const h = Math.round(w * 0.75); // (taller than the sub's picture, so the miner isn't tiny)
    return (
      <svg width={h} height={h} viewBox="-2 -1 19 19" style={{ imageRendering: "pixelated", opacity: skin.ghost ? 0.6 : 1 }} aria-hidden="true">
        {/* the helmet in the skin's colours, with its lamp */}
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x={1 + i} y={1} width={1} height={3} fill={col(i * 5)} />
        ))}
        <rect x={0} y={3} width={10} height={1} fill={skin.dark} />
        <rect x={4} y={0} width={2} height={1} fill={skin.light} />
        <rect x={8} y={1} width={2} height={2} fill="#fff0a8" />
        {/* pink hair, face, overalls, boots */}
        <rect x={0} y={4} width={2} height={3} fill="#ff5fd2" />
        <rect x={2} y={4} width={6} height={4} fill="#f0c09a" />
        <rect x={6} y={5} width={1} height={1} fill="#1a0c14" />
        <rect x={2} y={8} width={6} height={5} fill="#2c4a8a" />
        <rect x={2} y={8} width={6} height={1} fill="#4a6cc0" />
        <rect x={2} y={13} width={2} height={3} fill="#1c2c50" />
        <rect x={6} y={13} width={2} height={3} fill="#1c2c50" />
        {/* the pickaxe (its head in the skin's colours too) */}
        <rect x={11} y={3} width={1} height={11} fill="#8a5a2a" />
        <rect x={9} y={2} width={5} height={1} fill={skin.prop} />
        <rect x={8} y={3} width={1} height={1} fill={skin.prop} />
        <rect x={14} y={3} width={1} height={1} fill={skin.prop} />
      </svg>
    );
  }
  return (
    <svg width={w} height={(w * 24) / 46} viewBox="-4 -12 46 24" style={{ imageRendering: "pixelated", opacity: skin.ghost ? 0.6 : 1 }} aria-hidden="true">
      <path fill="rgba(170,240,255,0.35)" d="M10 0h12v-3h-2v-2h-2v-1h-4v1h-2v2h-2z" />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={1 + i * 4} y={2} width={4} height={8} fill={col(i * 4)} />
      ))}
      <rect x={3} y={0} width={36} height={2} fill={skin.light} />
      <rect x={3} y={10} width={36} height={2} fill={skin.dark} />
      <rect x={-2} y={2} width={4} height={8} fill={skin.dark} />
      <rect x={30} y={4} width={4} height={4} fill="#12041c" />
      <rect x={-5} y={1} width={3} height={10} fill={skin.prop} />
    </svg>
  );
}
const DEVICE_KEY = "pinkrun-device"; // the same "you" as the scoreboards

type Slot = { answer: string | null; tier: number; depth: number }; // tier -1 = no answer
type Result = { dive: number; slots: Slot[]; total: number; players: number; hist: Record<string, number>; better: number | null; live: boolean; off?: boolean };
type Screen = "intro" | "play" | "results" | "duel";
// HEAD TO HEAD: the room as the server tells it (app/api/dive, act "duel")
type DuelRound = { done: boolean; d: number; a: string | null; t: number };
type DuelRoom = {
  code: string;
  round: number;
  seat: number;
  now: number;
  phase: "wait" | "count" | "play" | "done";
  start: number;
  idx: number;
  starts: number[];
  ends: number[];
  prompts: { id: string; q: string; cat: string }[];
  players: ({ name: string; total: number; rounds: DuelRound[] } | null)[];
};
const DUEL_WHY: Record<string, string> = {
  "no such room": "NO ROOM WITH THAT CODE",
  "room is full": "THAT ROOM ALREADY HAS TWO DIVERS",
  "pick another name": "PICK ANOTHER NAME",
  "slow down": "ONE MOMENT...",
  offline: "HEAD TO HEAD IS OFFLINE RIGHT NOW",
};

function deviceId() {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

// how many of today's divers you're deeper than, in percent (the same sum as the server: steps of 20, ties count half)
function betterThan(total: number, hist: Record<string, number>, players: number) {
  if (players <= 1) return 100;
  const mine = Math.floor(total / 20);
  let below = 0, same = 0;
  for (const [k, v] of Object.entries(hist)) {
    if (Number(k) < mine) below += Number(v) || 0;
    else if (Number(k) === mine) same += Number(v) || 0;
  }
  return Math.max(0, Math.min(100, Math.round(((below + Math.max(0, same - 1) / 2) / (players - 1)) * 100)));
}

const metres = (score: number) => `-${(score * 10).toLocaleString("en-US")} m`;

// ---------------------------------------------------------------- sound (tiny beeps made in code)
function useBeeps() {
  const ctxRef = useRef<AudioContext | null>(null);
  const [on, setOn] = useState(true);
  const [level, setLevel] = useState(0.8);
  useEffect(() => {
    try {
      setOn(localStorage.getItem(SOUND_KEY) !== "off");
      const v = parseFloat(localStorage.getItem(VOL_KEY) ?? "");
      if (v >= 0 && v <= 1) setLevel(v);
    } catch {}
  }, []);
  const beep = useCallback(
    (from: number, to: number, dur: number, type: OscillatorType = "square", vol = 0.12, delay = 0) => {
      if (!on || level <= 0) return;
      vol *= level;
      try {
        if (!ctxRef.current) {
          const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (!AC) return;
          ctxRef.current = new AC();
        }
        const ctx = ctxRef.current;
        if (ctx.state === "suspended") void ctx.resume();
        const t = ctx.currentTime + delay;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(from, t);
        if (to !== from) o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t);
        o.stop(t + dur + 0.05);
      } catch {}
    },
    [on, level],
  );
  const toggle = () => {
    setOn((v) => {
      try {
        localStorage.setItem(SOUND_KEY, v ? "off" : "on");
      } catch {}
      return !v;
    });
  };
  const setVolume = (v: number) => {
    const n = Math.round(Math.max(0, Math.min(1, v)) * 10) / 10;
    setLevel(n);
    try {
      localStorage.setItem(VOL_KEY, String(n));
    } catch {}
  };
  return { on, toggle, beep, level, setVolume };
}

// ---------------------------------------------------------------- the sea (canvas)
// depth = how far down the camera is, in score points (0 = at the surface, 700 = the trench)
// THE DIVE SCENE, made from PINKMANE's own game art:
//   at the surface: the VOID ghost ship (public/game/ghostship.png) sails past the sunset
//   PINKMANE himself (public/game/pinkdude.png) drives the pink sub, smoking under a glass dome
//   the deeper you sink, the stranger it gets:
//     ~110-320  the weed forest (the plants from Pink Kart, public/kart/props.png)
//     ~250-450  skeletons swimming around (the ship's crew)
//     ~380-560  lost Pink Kart items drifting down (skull bomb, lightning bolt, the eye, a sigil)
//     ~215-475  PINKMANE scuba divers swimming past
//     ~500+     PINKMANE in full armoured hard-hat diving suits, down in the deep
//     the floor: a sunken Pink Kart between the weed plants
// (the numbers are scores: 1 point = 3 pixels of water)
// the little fish (facing right): a proper fish shape, rounded body, forked tail, an eye near the front
const FISH = [
  ["....xx....", "x..xxxxx..", "xxxxxxxxox", "x..xxxxx..", ".....x...."],
  ["...xx...", "x.xxxxx.", "xxxxxxox", "x.xxxx..", "....x..."],
  ["....xxx.....", "x..xxxxxxx..", "xxxxxxxxxxox", "xxxxxxxxxxx.", "x..xxxxxx...", ".....xx....."],
];
const SKELETON = [
  ["..www..", ".wkwkw.", "..www..", "...w...", "w.www.w", ".wwwww.", "...w...", "..www..", "..w.w..", ".w...w."],
  ["..www..", ".wkwkw.", "..www..", "...w...", "..www..", ".wwwww.", "w..w..w", "..www..", "..w.w..", "..w.w.."],
];
// PINKMANE DIVERS (13 wide, drawn pixel by pixel, facing right). Letters = colours, see DIVER_COL.
// SCUBA: wetsuit with pink stripes, goggles, a tank on his back, fins, and his pink mohawk sticking up.
// ARMOR (the deep ones): a full copper hard-hat diving suit, his face behind the round porthole, the mohawk on top.
const SCUBA = [
  "....p.p......", "...ppppp.....", "..kkkkkkk.TT.", "..kyyyyyk.tT.", "..kgggggk.tT.", "..kgwggyk.tT.", "..kyyrrrk.tT.",
  "...kkkkkr.tT.", ".kbbbbbbbktT.", "kbbBbbbBbbkk.", "kb.bbbbb.bk..", "yk.bbbbb.ky..", "...bBbbBb....", "...bb.bbb....",
  "...bb..bb....", "..ffk..kff...", ".fff....fff..",
];
const ARMOR = [
  "......p......", ".....ppp.....", "....kpppk....", "...kcccccc...", "..kcccooocck.", ".kccoyyyyocck", "kCcoygwggyocC",
  "kCcoyyyyyyocC", ".kccoyrryocck", "..kccooocck..", "...kCcccCk...", ".kssssssssk..", "kssSssssSssk.", "ks.sssssss.sk",
  "GG.sSsssSs.GG", "GG.LLLLLLL.GG", "...sssksss...", "...sss.sss...", "...sSs.sSs...", "...sss.sss...", "..DDDk.kDDD..",
  ".DDDD...DDDD.",
];
const DIVER_COL: Record<string, string> = {
  k: "#12041c", y: "#ffd84a", p: "#ff46c8", g: "#7ae0ff", w: "#ffffff", r: "#3a2a40", b: "#1c1832", B: "#ff46c8",
  t: "#a8a8c0", T: "#6c6c86", f: "#3ad0e0", c: "#e2803a", C: "#9c4a1e", o: "#ffc77a", s: "#d4702e", S: "#8e3e18",
  G: "#3ab4cc", L: "#6ad8ee", D: "#3ab4cc",
};
// THE BLACKOUT: a stretch of the sea (from - to, in points) where it goes pitch black. All you see is your own sub and
// the little lights of the anglerfish: small fish swim to the light... and get eaten.
const BLACKOUT: [number, number] = [170, 215];
// THE ZONES of the sea (in points: 1 point = 10 m). The first ones are about 450 m apart, so the sea changes after
// nearly every good answer: light rays, then JELLY FIELDS (glowing jellyfish), the WEED FOREST, THE BLACKOUT (pitch
// black, anglerfish), THE HAZE (green smoke clouds), the TWILIGHT ZONE (a whale goes by, plankton sparkles), then the
// ship's crew, the lost karts and the deep. Further down they are about 700 m apart. A dotted line with the name where each starts; in
// between, a faint line every 100 m. Crossing into a new zone flashes its name.
const ZONES: [number, string][] = [
  [40, "SUNLIGHT ZONE"], [80, "JELLY FIELDS"], [125, "WEED FOREST"], [BLACKOUT[0], "THE BLACKOUT"], [BLACKOUT[1], "THE HAZE"], [260, "TWILIGHT ZONE"], [320, "SHIPWRECK ALLEY"],
  [390, "KART GRAVEYARD"], [460, "MIDNIGHT ZONE"], [530, "THE ABYSS"], [600, "HADAL ZONE"], [680, "THE TRENCH"],
];

// a GHOST SUB: another diver from today, at the depth they had reached at the same point of the dive
type GhostSub = { name: string | null; depth: number };

function Sea({ depth, font, ghosts = [], skin = SKINS[0], vibe = true, gear = GEAR_START, onSee }: { depth: number; font: string; ghosts?: GhostSub[]; skin?: Skin; vibe?: boolean; gear?: GearOn; onSee?: () => void }) {
  const gearRef = useRef(gear);
  gearRef.current = gear;
  const seeRef = useRef(onSee);
  seeRef.current = onSee;
  const skinRef = useRef(skin);
  skinRef.current = skin;
  const vibeRef = useRef(vibe);
  vibeRef.current = vibe;
  const ref = useRef<HTMLCanvasElement>(null);
  const target = useRef(depth);
  target.current = depth;
  const ghostRef = useRef(ghosts);
  ghostRef.current = ghosts;
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    // laid out on 480 x 270; the canvas itself is R times finer (game/dive/look.ts), so everything moves smoothly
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
    const snap = (v: number) => Math.round(v * R) / R; // to the nearest fine pixel
    // (every picture is made twice as fine once it's loaded, so it fits the finer sea)
    const load = (src: string) => {
      const im = new Image() as HTMLImageElement & { fine?: HTMLCanvasElement };
      im.onload = () => {
        try {
          im.fine = finer(im, 1);
        } catch {}
      };
      im.src = src;
      return im;
    };
    const DUDE = load("/game/pinkdude.png");
    const SHIP = load("/game/ghostship.png");
    const PROPS = load("/kart/props.png");
    const KART = load("/kart/kart-mane-side.png");
    const JUNK = ["bomb", "bolt", "mute", "vinyl"].map((n) => load(`/kart/item-${n}.png`)); // skull bomb, lightning, the eye, a sigil
    const ready = (im: HTMLImageElement) => im.complete && im.naturalWidth > 0;
    // a picture from a sheet: (sx, sy, sw, sh) on the sheet -> (x, y, w, h) on screen, optionally mirrored
    const spr = (im: HTMLImageElement & { fine?: HTMLCanvasElement }, sx: number, sy: number, sw: number, sh: number, x: number, y: number, w: number, h: number, flip = false) => {
      if (!ready(im)) return;
      const src = im.fine ?? im, k = im.fine ? 2 : 1;
      if (!flip) {
        c.drawImage(src, sx * k, sy * k, sw * k, sh * k, snap(x), snap(y), w, h);
        return;
      }
      c.save();
      c.translate(snap(x) + w, snap(y));
      c.scale(-1, 1);
      c.drawImage(src, sx * k, sy * k, sw * k, sh * k, 0, 0, w, h);
      c.restore();
    };
    // the drawings made of letters, as fine pictures
    const pic = (im: HTMLCanvasElement, x: number, y: number, w: number, h: number, flip = false) => {
      if (!flip) {
        c.drawImage(im, snap(x), snap(y), w, h);
        return;
      }
      c.save();
      c.translate(snap(x) + w, snap(y));
      c.scale(-1, 1);
      c.drawImage(im, 0, 0, w, h);
      c.restore();
    };
    // the fish: darker on the back, lighter on the belly (up high: dusk colours, down deep: glowing pink)
    const FISH_COLS = [["#2a1040", "#5c2c74", "#a060a8"], ["#123048", "#2c6480", "#7cc4d4"], ["#40102c", "#8c2c5c", "#e07ca8"], ["#7a1c68", "#ff5fd2", "#ffc4f0"]];
    const FISH_PIC = FISH_COLS.map((cols) => FISH.map((rows) => artOf(rows, (ch, _x, y) => (ch === "o" ? "#ffffff" : cols[Math.min(2, Math.floor((y / rows.length) * 3))]))));
    const SKEL_PIC = SKELETON.map((rows) => artOf(rows, (ch) => (ch === "w" ? "#efe6f4" : "#14061f")));
    const SCUBA_PIC = artOf(SCUBA, (ch) => DIVER_COL[ch] ?? "#fff"), ARMOR_PIC = artOf(ARMOR, (ch) => DIVER_COL[ch] ?? "#fff");
    const SOUL_PIC = artOf(["....wwwwww....", "..wwwwwwwwww..", ".wwwwwwwwwwww.", ".wwkkwwwwkkww.", ".wwkkwwwwkkww.", "wwwwwwwwwwwwww", "wwwwwwkkwwwwww", "wwwwwwkkwwwwww", "wwwwwwwwwwwwww", "wwwwwwwwwwwwww", "wwwwwwwwwwwwww"], (ch) => (ch === "k" ? "#2a1a40" : "#f2eaff"));
    // EVERY ZONE HAS ITS OWN WATER: the colour at each depth (in points), blended in between
    const WATER: [number, number[]][] = [
      [0, [222, 82, 184]], [40, [186, 70, 186]], [80, [120, 66, 192]], [125, [38, 116, 128]], [168, [16, 52, 62]], [215, [44, 104, 60]],
      [258, [44, 58, 146]], [320, [26, 74, 122]], [390, [84, 34, 118]], [460, [22, 26, 86]], [530, [20, 10, 54]], [600, [44, 6, 44]], [680, [18, 2, 16]], [760, [6, 1, 8]],
    ];
    const waterAt = (pts: number): number[] => {
      for (let i = 1; i < WATER.length; i++)
        if (pts < WATER[i][0]) {
          const [a, ca] = WATER[i - 1], [b, cb] = WATER[i], k = Math.max(0, (pts - a) / (b - a));
          return ca.map((v, j) => v + (cb[j] - v) * k);
        }
      return WATER[WATER.length - 1][1];
    };
    const rgb = (v: number[], k = 1, a = 1) => `rgba(${v.map((n) => Math.round(n * k)).join(",")},${a})`;
    // the rock walls far behind you: bumps that are always the same at the same depth
    const bumps = (y: number, seed: number) => Math.sin(y * 0.031 + seed) * 9 + Math.sin(y * 0.083 + seed * 2.3) * 5 + Math.sin(y * 0.21 + seed * 5.1) * 2;
    let raf = 0;
    const glide = new Glide(target.current);
    let cam = target.current, tilt = 0, spinA = 0;
    const start = performance.now();
    // fixed "random" things in the water, so they don't jump around between frames
    const rnd = (n: number) => {
      const x = Math.sin(n * 127.1) * 43758.5453;
      return x - Math.floor(x);
    };
    // (fo / fl / dir: a fish darting away when your sub crashes past it)
    const fish = Array.from({ length: 40 }, (_, i) => ({ y: 40 + rnd(i) * 2300, x: rnd(i + 50) * W, s: rnd(i + 99) < 0.5 ? -1 : 1, v: 4 + rnd(i + 7) * 10, kind: Math.floor(rnd(i + 3) * 3), fo: 0, fl: 0, dir: 1 }));
    let seenIt = false; // (the thing in the deep, once)
    // THE BLACKOUT's anglerfish: each hangs around its own spot with its lure lit; its prey are the small fish that
    // swim in to the light (ox / oy = how far from the lure, wait = seconds until the next one turns up after a meal)
    const anglers = Array.from({ length: 5 }, (_, i) => ({
      wy: BLACKOUT[0] * 3 - 30 + i * 52 + rnd(i + 1000) * 16,
      fx: 0.18 + ((i * 0.37 + rnd(i + 1010) * 0.2) % 0.72),
      ph: rnd(i + 1020) * 9,
      snap: -10,
      prey: Array.from({ length: 3 }, (_, k) => ({ ox: 0, oy: 0, wait: rnd(i * 7 + k + 1030) * 5, wig: rnd(i * 7 + k + 1040) * 6 })),
    }));
    const specks = Array.from({ length: 60 }, (_, i) => ({ y: rnd(i + 200) * 2400, x: rnd(i + 300) * W, v: 0.5 + rnd(i + 400) }));
    const weeds = Array.from({ length: 12 }, (_, i) => ({ y: 384 + i * 12 + rnd(i + 500) * 8, left: i % 2 === 0, pic: 3 + (i % 3), off: rnd(i + 600), back: i % 3 === 2 })); // (the WEED FOREST, 1,250 - 1,700 m)
    // JELLY FIELDS (800 - 1,250 m): glowing jellyfish, pulsing as they drift
    const jellies = Array.from({ length: 16 }, (_, i) => ({ y: 246 + rnd(i + 1100) * 124, x: rnd(i + 1110), v: 1.5 + rnd(i + 1120) * 3, s: i % 2 ? 1 : -1, ph: rnd(i + 1130) * 6, big: i % 4 === 0, col: i % 3 }));
    // THE HAZE (2,150 - 2,600 m): slow clouds of green smoke
    const puffs = Array.from({ length: 11 }, (_, i) => ({ y: 652 + rnd(i + 1200) * 120, x: rnd(i + 1210), v: 1 + rnd(i + 1220) * 2.5, r: 13 + Math.floor(rnd(i + 1230) * 10), ph: rnd(i + 1240) * 6 }));
    // the TWILIGHT ZONE (2,600 - 3,200 m): plankton that sparkles (and a whale, drawn further down)
    const plankton = Array.from({ length: 46 }, (_, i) => ({ y: 784 + rnd(i + 1300) * 172, x: rnd(i + 1310) * W, ph: rnd(i + 1320) * 6, v: 0.5 + rnd(i + 1330) }));
    const skels = Array.from({ length: 7 }, (_, i) => ({ y: 760 + i * 80 + rnd(i + 700) * 40, x: rnd(i + 710), v: 3 + rnd(i + 720) * 5, s: i % 2 ? 1 : -1 }));
    const junk = Array.from({ length: 6 }, (_, i) => ({ y: 1150 + i * 85, x: 0.15 + rnd(i + 800) * 0.7, pic: i % 4 }));
    const scubas = Array.from({ length: 6 }, (_, i) => ({ y: 650 + i * 130 + rnd(i + 900) * 50, x: rnd(i + 910), v: 2 + rnd(i + 920) * 3, s: i % 2 ? 1 : -1 }));
    const armors = Array.from({ length: 5 }, (_, i) => ({ y: 1500 + i * 130 + rnd(i + 930) * 40, x: 0.15 + rnd(i + 940) * 0.7, flip: i % 2 === 1 }));
    const diver = (rows: string[], x: number, y: number, flip: boolean) => pic(rows === SCUBA ? SCUBA_PIC : ARMOR_PIC, x, y, 13 + (rows === SCUBA ? 0 : 2), rows.length, flip);
    let lastZone = -1, flashName = "", flashAt = -10;
    // THE DIVE FEEL: while the sub sinks to its new depth it rumbles (the picture shakes a little, bubbles stream up, the
    // phone buzzes), and when it gets there it lands with a bump: it dips and bounces back, a ring of bubbles bursts
    // out, the picture jolts and the phone gives a thud. The deeper the drop, the bigger the landing.
    let sinking = false, diveFrom = 0, landT = -10, landPow = 0, lastNow = 0, shakeWas = "", rumble = 0;
    const bubbles: { x: number; y: number; vx: number; vy: number; life: number; r: number; k?: string }[] = [];
    const rect = (x: number, y: number, w: number, h: number, col: string) => {
      c.fillStyle = col;
      c.fillRect(snap(x), snap(y), w, h);
    };
    const lerp = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
    // a filled circle
    const disk = (cx: number, cy: number, r: number, col: string) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(cx, cy, Math.max(0.1, r), 0, Math.PI * 2);
      c.fill();
    };
    // a filled oval, optionally only its lower part (for bellies)
    const oval = (cx: number, cy: number, rx: number, ry: number, col: string | CanvasGradient) => {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      c.fill();
    };
    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const dt = Math.min(0.05, lastNow ? (now - lastNow) / 1000 : 0.016);
      lastNow = now;
      if (lastNow && watch.tick(dt) && R > 2) setR(R - 1);
      cam = glide.to(target.current, dt);
      const fall = target.current - cam; // how far the sub still has to sink
      if (!sinking && fall > 4) {
        sinking = true;
        diveFrom = cam;
        if (vibeRef.current) buzz("dive");
      } else if (sinking && fall < 0.7) {
        sinking = false;
        landT = t;
        landPow = Math.min(1, Math.max(0.35, (cam - diveFrom) / 90));
        if (vibeRef.current) buzz("land");
      }
      // The picture is cut to fit the screen (sides on a phone held upright, top/bottom on a wide screen): "seenW" is the part
      // you can see. On a wide screen the sub floats on the LEFT, next to the card; upright it floats BELOW the card.
      const box = cv.getBoundingClientRect();
      // the shake: a clear rumble the whole way down, then a big jolt on landing that settles out.
      // It's measured against the screen size, so it feels the same on a phone and on a big monitor.
      const px = Math.max(1, Math.min(box.width, box.height) / 380);
      // SMOOTH: the rumble is a soft sway (slow waves, no random jumps) that swells while the sub sinks and fades out by
      // itself; the landing is ONE soft bump down that settles, not a rattle.
      rumble += ((sinking ? (0.7 + Math.min(1.1, fall / 26)) * px : 0) - rumble) * Math.min(1, dt * 5);
      const sinceBump = t - landT;
      const bump = sinceBump < 0.7 ? landPow * 4 * px * Math.exp(-sinceBump * 6) * Math.sin(sinceBump * 11) : 0;
      const swayX = (Math.sin(t * 13) * 0.6 + Math.sin(t * 7.3 + 1) * 0.4) * rumble;
      const swayY = (Math.sin(t * 11 + 2) * 0.6 + Math.cos(t * 6.1) * 0.4) * rumble + bump;
      const shake = Math.abs(swayX) + Math.abs(swayY) > 0.12 ? `translate(${swayX.toFixed(2)}px, ${swayY.toFixed(2)}px)` : "";
      if (shake !== shakeWas) {
        cv.style.transform = shake;
        shakeWas = shake;
      }
      const upright = box.height > box.width * 1.1;
      const seenW = Math.min(W, Math.max(40, (H * box.width) / Math.max(1, box.height)));
      const seenX = (W - seenW) / 2;
      const camY = cam * 3; // pixels of water above the sub
      const subY = upright ? 200 : 118;
      const surface = subY - camY - 2; // where the waterline is on screen
      const at = (worldY: number) => worldY - camY + subY; // a depth in the sea -> a height on the screen
      c.clearRect(0, 0, W, H);
      // ---- sky (dusk pink), the sun and the ghost ship ----
      if (surface > 0) {
        const sk2 = c.createLinearGradient(0, surface - 130, 0, surface);
        sk2.addColorStop(0, "#2a1050");
        sk2.addColorStop(0.45, "#8c2c84");
        sk2.addColorStop(0.8, "#ff7ac8");
        sk2.addColorStop(1, "#ffc29a");
        c.fillStyle = sk2;
        c.fillRect(0, 0, W, Math.min(H, surface));
        for (let i = 0; i < 26; i++) {
          c.globalAlpha = 0.35 + 0.35 * Math.sin(t * (1 + rnd(i) * 2) + i);
          rect(rnd(i + 60) * W, surface - 60 - rnd(i + 61) * 70, 0.75, 0.75, "#ffffff"); // the first stars
        }
        c.globalAlpha = 1;
        const sunX = seenX + seenW * (upright ? 0.18 : 0.93);
        light(c, sunX, surface - 3, 70, [255, 170, 190], 0.55);
        c.save();
        c.beginPath();
        c.rect(0, 0, W, surface);
        c.clip();
        disk(sunX, surface - 1, 13, "#ffeaf8");
        for (let i = 0; i < 3; i++) rect(sunX - 14, surface - 4 - i * 3, 28, 0.6 - i * 0.12, "rgba(255,150,190,0.8)"); // the haze across it
        c.restore();
        for (let i = 0; i < 4; i++) {
          const cx = ((i * 73 + t * (3 + i)) % (W + 60)) - 30, cy = 10 + i * 9 + surface - 60;
          oval(cx + 13, cy + 2, 15, 2.6, "rgba(255,255,255,0.2)");
          oval(cx + 11, cy, 8, 3, "rgba(255,255,255,0.2)");
          oval(cx + 18, cy + 0.6, 6, 2.4, "rgba(255,225,240,0.24)");
        }
        // the VOID ghost ship, rocking on the waves (only the ship: the cloud it sails on in VOID is left off)
        // (upright, the sub is in the middle: the ship stays out at the right edge, partly cut off)
        const shipX = upright ? seenX + seenW - 8 + Math.sin(t * 0.15) * 3 : seenX + seenW * 0.8 + Math.sin(t * 0.15) * 6;
        const rock = Math.sin(t * 1.3) * 0.8;
        spr(SHIP, 0, 0, 72, 46, shipX - 18, surface - 20 + rock, 36, 23);
      }
      // ---- water: darker the deeper you are ----
      {
        const top = Math.max(0, surface), g = c.createLinearGradient(0, top, 0, H);
        for (let i = 0; i <= 6; i++) {
          const y = top + ((H - top) * i) / 6;
          g.addColorStop(i / 6, rgb(waterAt(Math.max(0, (y - surface) / 3)), 1.06 - (y / H) * 0.34));
        }
        c.fillStyle = g;
        if (top < H) c.fillRect(0, top, W, H - top);
      }
      // ---- THE CANYON: two rows of rock walls far behind you. The further one moves slower, so the sea feels deep
      if (cam > 14)
        for (const [far, inX, dark, seed] of [[0.45, 0.16, 0.7, 3], [0.7, 0.09, 0.46, 8]] as const) {
          const deepIn = Math.min(1, (cam - 14) / 50), wall = waterAt(cam + 12);
          c.fillStyle = rgb(wall, dark);
          for (const side of [-1, 1]) {
            c.beginPath();
            const edge = side < 0 ? seenX : seenX + seenW;
            c.moveTo(edge, Math.max(0, surface));
            for (let y = Math.max(0, surface); y <= H + 6; y += 5) {
              const wy = y + camY * far;
              c.lineTo(edge - side * Math.max(0, (seenW * inX + bumps(wy, seed + side)) * deepIn), y);
            }
            c.lineTo(edge, H + 6);
            c.fill();
          }
          // weeds and ledges on the nearer wall
          if (far > 0.6)
            for (let k = Math.floor((camY * far) / 34); k * 34 - camY * far < H; k++) {
              const y = k * 34 + rnd(k + 40) * 20 - camY * far, side = rnd(k + 41) < 0.5 ? -1 : 1;
              if (y < surface + 20) continue;
              const x = (side < 0 ? seenX : seenX + seenW) - side * (seenW * inX + bumps(y + camY * far, seed + side)) * deepIn;
              c.strokeStyle = rgb(wall, dark);
              c.lineWidth = 0.9;
              for (let b = 0; b < 3; b++) {
                c.beginPath();
                c.moveTo(x + side * 2, y);
                c.quadraticCurveTo(x - side * (4 + b * 2), y - 6 - b * 3, x - side * (3 + b * 3) + Math.sin(t * 0.9 + k + b) * 1.6, y - 10 - b * 5);
                c.stroke();
              }
            }
        }
      // the surface: two rows of waves, with the light on their tops
      if (surface > -6 && surface < H)
        for (const [a, sp, col, dy] of [[1.6, 1.3, "rgba(255,150,214,0.75)", 1.6], [1.1, 2, "#ffd6f2", 0]] as const) {
          c.fillStyle = col;
          c.beginPath();
          c.moveTo(0, surface + 5);
          for (let x = 0; x <= W; x += 3) c.lineTo(x, surface + dy + Math.sin(x * 0.11 + t * sp) * a + Math.sin(x * 0.043 - t * 0.8) * a);
          for (let x = W; x >= 0; x -= 3) c.lineTo(x, surface + dy + 1.4 + Math.sin(x * 0.11 + t * sp) * a + Math.sin(x * 0.043 - t * 0.8) * a);
          c.fill();
        }
      // GOD RAYS: slanted beams of light from the surface, fading out as you go down
      const rays = Math.max(0, 1 - cam / 135);
      if (rays > 0.01) {
        c.save();
        c.globalCompositeOperation = "lighter";
        const g = c.createLinearGradient(0, Math.max(0, surface), 0, Math.max(0, surface) + 210);
        g.addColorStop(0, `rgba(255,214,240,${0.2 * rays})`);
        g.addColorStop(1, "rgba(255,190,240,0)");
        c.fillStyle = g;
        for (let i = 0; i < 9; i++) {
          const x = seenX + ((i + 0.5) / 9) * seenW + Math.sin(t * 0.23 + i * 1.9) * 16, w = 5 + (i % 3) * 6 + Math.sin(t * 0.5 + i) * 2, y = Math.max(0, surface + 2);
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + w, y);
          c.lineTo(x + w * 2.4 - 40, y + 210);
          c.lineTo(x - 52, y + 210);
          c.fill();
        }
        c.restore();
      }
      const wet = (y: number, h: number) => y + h > Math.max(0, surface + 3) && y < H; // on screen and under water
      // the dust in the water: near specks move faster and are bigger than far ones; while you sink they streak
      const rush = Math.min(1, Math.abs(glide.v) / 60);
      for (const sp of specks) {
        const near = 0.5 + (sp.v - 0.5) * 0.9, y = (((sp.y - t * 6 * sp.v - camY * (near - 1)) % 2400) + 2400) % 2400;
        const sy = at(y), len = 0.75 + rush * 11 * near;
        if (wet(sy, 1)) rect(sp.x + Math.sin(t * 0.6 + sp.y) * 1.5, sy - len / 2, 0.5 + near * 0.5, len, `rgba(255,230,250,${0.2 + near * 0.25})`);
      }
      // ---- the weed forest (back row first, dimmer) ----
      const weed = (back: boolean) => {
        for (const w of weeds) {
          if (w.back !== back) continue;
          const base = at(w.y);
          if (!wet(base - 32, 34)) continue;
          const sway = Math.sin(t * 0.9 + w.off * 6) * 1.2;
          const x = back ? seenX + seenW * (0.25 + w.off * 0.5) : w.left ? seenX - 3 + w.off * 6 : seenX + seenW - 17 - w.off * 6;
          c.globalAlpha = back ? 0.45 : 1;
          spr(PROPS, w.pic * 80, 0, 80, 128, x + sway, base - 32, 20, 32, !w.left);
          c.globalAlpha = 1;
          if (!back) {
            oval(x + 10, base + 1.4, 13, 3, "#14061f"); // the rock it grows on
            oval(x + 8, base + 0.4, 9, 1.4, "rgba(120,200,190,0.16)");
          }
        }
      };
      weed(true);
      // ---- the TWILIGHT ZONE: a whale glides by in the distance, plankton sparkles around you ----
      {
        const wy = at(872 + Math.sin(t * 0.2) * 10);
        if (wet(wy - 22, 44)) {
          const ph = (t % 46) / 46; // one pass every 46 seconds, left to right
          const wx = seenX - 130 + ph * (seenW + 260);
          c.globalAlpha = 0.6;
          const wag = Math.sin(t * 1.4) * 4, wg = c.createLinearGradient(0, wy - 14, 0, wy + 14);
          wg.addColorStop(0, "#3a2466");
          wg.addColorStop(0.55, "#2c1a4c");
          wg.addColorStop(1, "#6a50a0"); // (a paler belly)
          c.fillStyle = wg;
          c.beginPath();
          c.moveTo(wx + 58, wy + 1);
          c.bezierCurveTo(wx + 54, wy - 12, wx + 20, wy - 15, wx - 6, wy - 13);
          c.bezierCurveTo(wx - 34, wy - 11, wx - 62, wy - 5 + wag * 0.4, wx - 84, wy - 1 + wag);
          c.bezierCurveTo(wx - 90, wy - 8 + wag, wx - 98, wy - 12 + wag, wx - 104, wy - 11 + wag); // the flukes
          c.quadraticCurveTo(wx - 96, wy + wag, wx - 103, wy + 10 + wag);
          c.bezierCurveTo(wx - 96, wy + 10 + wag, wx - 90, wy + 5 + wag, wx - 84, wy + 3 + wag);
          c.bezierCurveTo(wx - 60, wy + 6 + wag * 0.4, wx - 30, wy + 14, wx + 6, wy + 14);
          c.bezierCurveTo(wx + 36, wy + 14, wx + 56, wy + 10, wx + 58, wy + 1);
          c.fill();
          c.strokeStyle = "rgba(180,150,230,0.35)";
          c.lineWidth = 0.6;
          for (let i = 0; i < 6; i++) { // throat grooves
            c.beginPath();
            c.moveTo(wx + 50 - i * 2, wy + 5 + i * 1.3);
            c.quadraticCurveTo(wx + 26, wy + 8 + i * 1.2, wx + 4, wy + 7 + i * 1.2);
            c.stroke();
          }
          c.fillStyle = "#24143e"; // a flipper, paddling slowly
          c.beginPath();
          c.moveTo(wx + 14, wy + 8);
          c.quadraticCurveTo(wx + 4, wy + 16 + Math.sin(t) * 3, wx - 12, wy + 24 + Math.sin(t) * 5);
          c.quadraticCurveTo(wx - 4, wy + 12, wx + 2, wy + 9);
          c.fill();
          rect(wx + 40, wy - 3, 2, 2, "#e8e0f0"); // its eye
          c.globalAlpha = 1;
        }
        for (const pk of plankton) {
          const py = at(pk.y + Math.sin(t * 0.5 + pk.ph) * 3);
          if (!wet(py, 1)) continue;
          const tw = 0.5 + Math.sin(t * (1.5 + pk.v) + pk.ph) * 0.5;
          if (tw < 0.25) continue;
          c.globalAlpha = tw * 0.9;
          {
            const kx = (((pk.x + t * pk.v * 2) % W) + W) % W;
            rect(kx, py, 0.75, 0.75, "#d8fcff");
            light(c, kx + 0.4, py + 0.4, 3.4, [110, 230, 255], tw * 0.6);
          }
        }
        c.globalAlpha = 1;
      }
      // ---- JELLY FIELDS: jellyfish, each with a soft glow, pulsing ----
      for (const j of jellies) {
        const jy = at(j.y) + Math.sin(t * 0.8 + j.ph) * 5;
        if (!wet(jy - 8, 26)) continue;
        const jx = seenX + ((((j.x * seenW + t * j.v * j.s) % (seenW + 30)) + seenW + 30) % (seenW + 30)) - 15;
        const beat = Math.sin(t * 2.2 + j.ph); // squeezing in and out
        const bw = (j.big ? 8 : 5.5) + beat * 0.9, bh = (j.big ? 7 : 5) - beat * 0.7;
        const jc = ([[255, 130, 226], [130, 220, 255], [200, 160, 255]] as [number, number, number][])[j.col], js = jc.join(",");
        light(c, jx, jy - 1, bw * 3.4, jc, 0.42 + beat * 0.08);
        // the tentacles, trailing and waving
        c.lineWidth = 0.55;
        for (let k = -2; k <= 2; k++) {
          c.strokeStyle = `rgba(${js},${0.6 - Math.abs(k) * 0.1})`;
          c.beginPath();
          c.moveTo(jx + k * bw * 0.36, jy);
          for (let i = 1; i <= (j.big ? 9 : 6); i++) c.lineTo(jx + k * bw * 0.36 + Math.sin(t * 2.4 - i * 0.7 + k + j.ph) * (0.4 + i * 0.18), jy + i * 1.7);
          c.stroke();
        }
        // the bell: see-through, bright at the rim, a shine on top
        const jg = c.createLinearGradient(0, jy - bh, 0, jy + 1);
        jg.addColorStop(0, `rgba(${js},0.9)`);
        jg.addColorStop(1, `rgba(${js},0.35)`);
        c.fillStyle = jg;
        c.beginPath();
        c.moveTo(jx - bw, jy);
        c.bezierCurveTo(jx - bw, jy - bh * 1.35, jx + bw, jy - bh * 1.35, jx + bw, jy);
        for (let k = 3; k >= 0; k--) c.quadraticCurveTo(jx - bw + (k + 0.5) * bw * 0.5, jy + 1.6, jx - bw + k * bw * 0.5, jy);
        c.fill();
        c.strokeStyle = "rgba(255,255,255,0.75)";
        c.lineWidth = 0.4;
        c.stroke();
        oval(jx - bw * 0.3, jy - bh * 0.62, bw * 0.24, bh * 0.14, "rgba(255,255,255,0.75)");
        c.globalAlpha = 1;
      }
      // ---- fish ----
      // ---- THE THING IN THE DEEP: from THE ABYSS down, now and then a giant anglerfish glides past far behind you,
      // its lure glowing pink (most divers never get deep enough to see it)
      if (cam >= 520) {
        const ph = ((t + 6) % 34) / 34;
        if (ph < 0.75) {
          const lx = -240 + (ph / 0.75) * (W + 480), ly = subY + 44 + Math.sin(t * 0.6) * 8;
          c.globalAlpha = 0.85;
          const lg2 = c.createLinearGradient(0, ly - 26, 0, ly + 26);
          lg2.addColorStop(0, "#54286a");
          lg2.addColorStop(0.35, "#2c1240");
          lg2.addColorStop(1, "#160620");
          oval(lx, ly, 92, 26, lg2);
          c.strokeStyle = "rgba(190,110,215,0.55)"; // a faint pink rim, so you can make out its shape
          c.lineWidth = 0.8;
          c.beginPath();
          c.ellipse(lx, ly, 92, 26, 0, Math.PI * 1.03, Math.PI * 1.97);
          c.stroke();
          for (let i = 0; i < 30; i++) oval(lx - 60 + rnd(i + 70) * 100, ly - 14 + rnd(i + 71) * 26, 1 + rnd(i + 72) * 2, 0.8, "rgba(120,60,150,0.4)"); // its spots
          for (let i = 0; i < 9; i++) rect(lx + 54 + i * 4, ly + 4 + (i % 2), 2, 6, "#e8e0f0"); // teeth
          rect(lx + 50, ly + 10, 40, 2, "#05020a"); // the jaw
          rect(lx + 60, ly - 10, 5, 5, "#ff5fd2"); // its eye
          rect(lx + 61, ly - 9, 2, 2, "#ffffff");
          for (let i = 0; i < 14; i++) rect(lx + 62 + i * 2, ly - 26 - Math.round(Math.sin(i / 4) * 10), 1, 1, "#3a1a4a"); // the lure's stalk
          const glow = 0.6 + Math.sin(t * 4) * 0.25;
          c.globalAlpha = glow * 0.35;
          light(c, lx + 91, ly - 27, 44, [255, 95, 210], glow);
          c.globalAlpha = glow;
          disk(lx + 91, ly - 27, 3.4, "#ffe4f8");
          // the fins and the tail
          c.globalAlpha = 0.85;
          for (let i = 0; i < 24; i++) rect(lx - 92 - i, ly - i / 2, 1, i + 1, "#12061c");
          for (let i = 0; i < 16; i++) rect(lx - 20 + i * 2, ly - 26 - (16 - i), 2, 16 - i, "#1c0a2a");
          c.globalAlpha = 1;
          if (!seenIt && lx > seenX && lx < seenX + seenW) {
            seenIt = true;
            seeRef.current?.();
          }
        }
      }
      const subCX = (upright ? W / 2 - 21 : seenX + seenW * 0.08) + 20;
      for (const f of fish) {
        const sy = at(f.y);
        if (!wet(sy, 4)) continue;
        let x = ((((f.x + t * f.v * f.s) % (W + 30)) + W + 30) % (W + 30)) - 15;
        // SCATTER: the sub crashing down past a fish makes it dart away (and drift back later)
        if (sinking && Math.abs(sy - subY) < 34 && Math.abs(x + f.fo - subCX) < 70) {
          f.fl = 1;
          f.dir = x + f.fo >= subCX ? 1 : -1;
        }
        f.fo = (f.fo + f.dir * 170 * f.fl * dt) * Math.pow(0.995, dt * 60);
        f.fl *= Math.pow(0.95, dt * 60);
        x += f.fo;
        // it swims: the picture is drawn in thin slices, and a wave runs from the head to the tail
        const im = FISH_PIC[f.y > 1200 ? 3 : Math.floor(f.y / 7) % 3][f.kind], fw = FISH[f.kind][0].length, fh = FISH[f.kind].length;
        const face = f.fl > 0.15 ? f.dir : f.s, wild = 1 + f.fl * 2.5;
        c.globalAlpha = f.y > 1200 ? 0.85 : 0.8;
        for (let k = 0; k < fw; k++) {
          const tail = 1 - k / fw, dy = Math.sin(t * 7 * wild + k * 0.75 + f.x) * tail * tail * 1.3;
          c.drawImage(im, k * 4, 0, 4, fh * 4, snap(face > 0 ? x + k : x + fw - 1 - k), snap(sy - 2 + dy), 1 + 1 / R, fh);
        }
        c.globalAlpha = 1;
        if (f.y > 1200) light(c, x + fw / 2, sy, 9, [255, 95, 210], 0.22);
      }
      // ---- the ship's crew: skeletons swimming ----
      for (const k of skels) {
        const sy = at(k.y) + Math.sin(t * 1.5 + k.x * 9) * 2;
        if (!wet(sy, 10)) continue;
        const x = seenX + ((((k.x * seenW + t * k.v * k.s) % (seenW + 20)) + seenW + 20) % (seenW + 20)) - 10;
        pic(SKEL_PIC[Math.floor(t * 2 + k.x * 5) % 2], x, sy, 7, 10, k.s < 0);
      }
      // ---- lost Pink Kart items drifting down ----
      for (const j of junk) {
        const sy = at(j.y + Math.sin(t * 0.7 + j.pic) * 4);
        if (!wet(sy, 20)) continue;
        spr(JUNK[j.pic], 0, 0, 96, 96, seenX + seenW * j.x + Math.sin(t * 0.5 + j.x * 7) * 3, sy, 20, 20);
      }
      // ---- PINKMANE divers: scuba gear in the middle of the sea, full armoured hard-hat suits down in the deep ----
      for (const d of scubas) {
        const sy = at(d.y) + Math.sin(t * 1.3 + d.x * 9) * 2;
        if (!wet(sy, 17)) continue;
        const x = seenX + ((((d.x * seenW + t * d.v * d.s) % (seenW + 30)) + seenW + 30) % (seenW + 30)) - 15;
        diver(SCUBA, x, sy, d.s < 0);
        for (let i = 0; i < 3; i++) {
          const bt = (t * 0.8 + i / 3 + d.x) % 1; // bubbles from the regulator
          rect(x + (d.s < 0 ? 4 : 8) + Math.sin(t * 3 + i) , sy + 6 - bt * 22, 1, 1, `rgba(220,245,255,${0.8 * (1 - bt)})`);
        }
      }
      for (const d of armors) {
        const sy = at(d.y) + Math.sin(t * 0.7 + d.x * 8) * 1.5; // heavy: they bob slowly
        if (!wet(sy, 22)) continue;
        const ax = seenX + seenW * d.x + Math.sin(t * 0.25 + d.x * 4) * 6;
        diver(ARMOR, ax, sy, d.flip);
        for (let i = 0; i < 4; i++) {
          const bt = (t * 0.6 + i / 4 + d.x) % 1; // bubbles out of the helmet
          rect(ax + 6 + Math.sin(t * 2 + i * 2) * 2, sy - 1 - bt * 30, i % 2 ? 1 : 2, i % 2 ? 1 : 2, `rgba(220,245,255,${0.7 * (1 - bt)})`);
        }
      }
      weed(false);
      // ---- THE HAZE: clouds of green smoke hang in the water and drift ----
      for (const pf of puffs) {
        const hy = at(pf.y) + Math.sin(t * 0.3 + pf.ph) * 4;
        if (!wet(hy - 30, 60)) continue;
        const hx = seenX + ((((pf.x * seenW + t * pf.v) % (seenW + 120)) + seenW + 120) % (seenW + 120)) - 60;
        const swell = Math.sin(t * 0.6 + pf.ph) * 2;
        for (const [dx, dy, k, col, a] of [[0, 0, 2.1, [80, 190, 70], 0.34], [0.9, -4, 1.6, [140, 220, 120], 0.3], [-0.8, 3, 1.7, [70, 150, 70], 0.3], [0.2, -8, 1.1, [210, 255, 190], 0.16]] as [number, number, number, [number, number, number], number][])
          light(c, hx + dx * pf.r, hy + dy, pf.r * k + swell, col, a, 0.8);
      }
      c.globalAlpha = 1;
      // ---- THE BLACKOUT: the water goes black (it fades in and out at the edges of the zone); only the lights show
      const smooth = (a: number, b: number, v: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
      const dk = smooth(BLACKOUT[0] - 5, BLACKOUT[0] + 4, cam) * (1 - smooth(BLACKOUT[1] - 4, BLACKOUT[1] + 5, cam));
      if (dk > 0.01) {
        c.globalAlpha = dk * 0.94;
        rect(0, 0, W, H, "#020106");
        // the sub's own lamps: a faint pool of light around it
        const lampX = (upright ? W / 2 - 21 : seenX + seenW * 0.08) + 20;
        light(c, lampX, subY + 6, 74, [255, 170, 226], dk * 0.3);
        for (const a of anglers) {
          const sway = t * 0.22 + a.ph;
          const d = Math.cos(sway) >= 0 ? 1 : -1; // which way it faces (the way it's drifting)
          const lunge = Math.max(0, 1 - (t - a.snap) / 0.28);
          const ax = seenX + seenW * a.fx + Math.sin(sway) * 20 + d * lunge * 5;
          const ay = at(a.wy) + Math.sin(t * 0.5 + a.ph) * 4;
          if (ay < -40 || ay > H + 40) continue;
          const lx = ax + d * 13, ly = ay - 8; // the lure
          // ---- its prey: little fish that can't resist the light
          let near = 999;
          for (const f of a.prey) {
            if (f.wait > 0) {
              f.wait -= dt;
              if (f.wait <= 0) {
                const ang = Math.random() * Math.PI * 2, far = 55 + Math.random() * 40;
                f.ox = Math.cos(ang) * far;
                f.oy = Math.sin(ang) * far * 0.6;
              }
              continue;
            }
            const dist = Math.hypot(f.ox, f.oy);
            near = Math.min(near, dist);
            if (dist < 3.2) {
              // SNAP: the jaws shut on it, a few bubbles, and it's gone
              a.snap = t;
              f.wait = 2.5 + Math.random() * 5;
              for (let k = 0; k < 4; k++) bubbles.push({ x: lx + (Math.random() - 0.5) * 6, y: camY + ly - subY + 4, vx: (Math.random() - 0.5) * 10, vy: -(8 + Math.random() * 12), life: 0.7, r: 1 });
              continue;
            }
            const sp = (7 + Math.min(10, 300 / (dist + 10))) * dt; // slowly at first, then it can't stop
            const wig = Math.sin(t * 5 + f.wig) * 5 * dt;
            f.ox += (-f.ox / dist) * sp + (-f.oy / dist) * wig;
            f.oy += (-f.oy / dist) * sp + (f.ox / dist) * wig;
            const fxp = lx + f.ox, fyp = ly + 3 + f.oy;
            c.globalAlpha = dk * Math.max(0.14, Math.min(1, 1.15 - dist / 60)); // lit up by the lure as it gets close
            const fd = f.ox > 0 ? -1 : 1; // swimming towards the light
            rect(fxp - 1, fyp, 3, 1, "#bfe8ff");
            rect(fxp - 1, fyp + 1, 2, 1, "#8cc4e8");
            rect(fxp - fd * 2, fyp, 1, 2, "#8cc4e8"); // its tail
            rect(fxp + fd, fyp, 1, 1, "#ffffff"); // its eye
          }
          // ---- the anglerfish (drawn facing right; mirrored when it faces left)
          const px = (dx: number, dy: number, w: number, h: number, col: string) => rect(d > 0 ? ax + dx : ax - dx - w, ay + dy, w, h, col);
          const open = lunge > 0 ? 0 : near < 16 ? 1 : 0.45 + Math.sin(t * 1.3 + a.ph) * 0.15; // wide open as a fish comes in
          const gape = Math.round(open * 4);
          c.globalAlpha = dk;
          for (let yy = -6; yy <= 6; yy += 0.5) {
            const hw = Math.sqrt(Math.max(0, 1 - (yy / 6.5) ** 2)) * 9;
            px(-hw, yy, hw * 2, 0.5, yy < -1 ? "#2a1640" : "#190c28");
            if (yy < 0) px(-hw, yy, 0.6, 0.5, "#7a48a0");
          }
          for (let i = 0; i < 6; i++) px(-10 - i, -1 - (i >> 1), 1, i + 3, "#1e1030"); // the tail
          px(-4, -8, 5, 2, "#1e1030"); // the fin on its back
          px(-2, 5, 4, 2, "#1e1030"); // and under its belly
          px(1, 0, 8, gape + 2, "#05020a"); // the mouth
          for (let i = 0; i < 4; i++) px(2 + i * 2, 0, 1, 2, "#efe9f6"); // upper teeth
          if (gape >= 1) for (let i = 0; i < 3; i++) px(3 + i * 2, gape, 1, 2, "#efe9f6"); // lower teeth
          px(1, gape + 2, 8, 1, "#33194a"); // the lower lip
          px(3, -4, 2, 2, "#ffe27a"); // its eye
          px(4, -4, 1, 1, "#ffffff");
          for (let i = 0; i <= 12; i++) px(1 + i, -7 - Math.round(Math.sin((i / 12) * Math.PI) * 3.4), 1, 1, "#4a2a66"); // the stalk
          // the lure: a little light bulb, pulsing
          const pulse = 0.78 + Math.sin(t * 5 + a.ph) * 0.22;
          light(c, lx, ly, 30, [255, 226, 130], dk * 0.55 * pulse);
          light(c, lx, ly, 9, [255, 246, 200], dk * 0.8 * pulse);
          c.globalAlpha = dk;
          disk(lx, ly, 1.3, "#fffbe0");
        }
        c.globalAlpha = 1;
      }
      // ---- THE DEPTH LINES: a faint dotted line every 100 m (with its depth on the left), and a brighter one with the
      // name where each ZONE starts (on the right)
      c.textBaseline = "bottom";
      c.font = `5px ${font}, monospace`;
      const fromPts = Math.max(1, Math.floor((camY - subY) / 3)), toPts = Math.ceil((camY - subY + H) / 3);
      for (let pts = fromPts; pts <= Math.min(720, toPts); pts++) {
        if (pts % 10) continue;
        const ly = snap(at(pts * 3));
        if (ly < 3 || ly > H - 1 || ly < surface + 4) continue;
        for (let x = Math.round(seenX) + 2; x < seenX + seenW - 2; x += 6) rect(x, ly, 2, 1, "rgba(255,255,255,0.13)");
        c.textAlign = "left";
        c.fillStyle = "rgba(255,255,255,0.32)";
        c.fillText(`-${(pts * 10).toLocaleString("en-US")} m`, seenX + 3, ly - 1);
      }
      ZONES.forEach(([pts, name], i) => {
        const ly = snap(at(pts * 3));
        if (ly < 4 || ly > H - 1 || ly < surface + 4) return;
        const col = ["#9fe8ff", "#56c8ff", "#ff5fd2", "#b77cff", "#ffd84a"][i % 5];
        for (let x = Math.round(seenX) + 4; x < seenX + seenW - 4; x += 5) rect(x, ly, 3, 1, "rgba(255,255,255,0.38)");
        rect(seenX + seenW - 6, ly - 6, 3, 3, col);
        c.textAlign = "right";
        c.fillStyle = "rgba(255,255,255,0.8)";
        c.fillText(`${name} · -${(pts * 10).toLocaleString("en-US")} m`, seenX + seenW - 9, ly - 2);
      });
      // crossing into a new zone: its name flashes big at the top for a moment
      const zoneNow = ZONES.reduce((z, [pts], i) => (cam >= pts ? i : z), -1);
      if (zoneNow !== lastZone) {
        if (zoneNow > lastZone && zoneNow >= 0 && lastZone >= -1 && t > 1) {
          flashName = ZONES[zoneNow][1];
          flashAt = t;
        }
        lastZone = zoneNow;
      }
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
        c.fillStyle = "#9fe8ff";
        c.fillText("NOW ENTERING", seenX + seenW / 2, 2);
        c.globalAlpha = 1;
      }
      // ---- the sea floor: a sunken Pink Kart between the plants ----
      const floor = at(700 * 3 + 40);
      if (floor < H) {
        rect(0, floor, W, H - floor, "#05020a");
        for (let x = 0; x < W; x += 9) oval(x, floor + 1, 6 + rnd(x + 5) * 6, 2 + rnd(x) * 5, "#0c0518");
        spr(KART, 2, 0, 116, 67, seenX + seenW * 0.55, floor - 14, 29, 17);
        for (let i = 0; i < 3; i++) spr(PROPS, (3 + i) * 80, 0, 80, 128, seenX + seenW * (0.08 + i * 0.3), floor - 30, 18, 29, i === 1);
      }
      // ---- PINKMANE in the pink sub ----
      const bob = Math.sin(t * 2) * 1.5;
      // (the nose goes down while it sinks, and comes back up when it lands)
      tilt += (Math.min(0.2, Math.max(-0.12, glide.v * 0.0034)) - tilt) * ease(0.09, dt);
      // (sinking: a little jitter; landing: it dips down and bounces back)
      const sinceLand = t - landT;
      const dip = sinceLand < 1 ? landPow * 5 * Math.exp(-sinceLand * 5.5) * Math.sin(sinceLand * 8) : 0; // one soft dip, then it settles
      const jit = 0;
      const sx = (upright ? W / 2 - 21 : seenX + seenW * 0.08) + jit, sy2 = subY - 6 + bob + dip;
      const tilted = (on: boolean) => {
        if (!on) return c.restore();
        c.save();
        c.translate(sx + 20, sy2 + 13);
        c.rotate(tilt + Math.sin(t * 1.1) * 0.014);
        c.translate(-sx - 20, -sy2 - 13);
      };
      // the bubbles: a stream from the sub while it sinks, and the ring that bursts out when it lands
      if (sinking && Math.random() < dt * 54)
        for (let k = 0; k < 2; k++) bubbles.push({ x: sx + 6 + Math.random() * 30, y: camY + sy2 - subY + 4, vx: (Math.random() - 0.5) * 6, vy: -(10 + Math.random() * 20), life: 1, r: Math.random() < 0.3 ? 2 : 1, k: gearRef.current.trail });
      if (sinceLand < dt * 1.5 && landT > 0)
        for (let k = 0; k < 26; k++) {
          const a = (k / 26) * Math.PI * 2;
          bubbles.push({ x: sx + 20, y: camY + sy2 - subY + 14, vx: Math.cos(a) * (30 + Math.random() * 30) * landPow, vy: Math.sin(a) * 22 * landPow - 18, life: 1, r: k % 3 === 0 ? 2 : 1 });
        }
      // ---- THE SOULS (today's other divers): each one's ghost floats on the line where their dive ended, wiggling and
      // waving, with their name (or "DIVER" for one without a name). You see them as you sink past them.
      const gs = ghostRef.current;
      for (let i = 0; i < gs.length; i++) {
        const g = gs[i];
        const lineY = Math.round(at(g.depth * 3));
        if (lineY < -30 || lineY > H + 30) continue;
        let gx2: number;
        if (upright) {
          const spots = [seenX + 6, seenX + seenW - 22, seenX + seenW * 0.5 - 8, seenX + seenW * 0.25 - 4, seenX + seenW * 0.75 - 12];
          gx2 = spots[i % spots.length] + (i >= spots.length ? 9 : 0);
        } else {
          const half = (Math.min(520, box.width * 0.94) / 2) * (seenW / Math.max(1, box.width)) + 6; // half the card, in sea pixels
          const leftFrom = sx + 52, leftTo = W / 2 - half - 18, rightFrom = W / 2 + half + 10, rightTo = seenX + seenW - 20;
          const spots: number[] = [];
          for (let x = rightFrom; x <= rightTo; x += 30) spots.push(x);
          for (let x = leftFrom; x <= leftTo; x += 30) spots.push(x);
          if (!spots.length) spots.push(sx + 52);
          gx2 = spots[i % spots.length] + (i >= spots.length ? 12 : 0);
        }
        // the line where they stopped
        c.globalAlpha = 0.5;
        for (let x = -10; x < 24; x += 4) rect(gx2 + x, lineY, 2, 1, "#e6dcff");
        // the soul: a little ghost, bobbing and wiggling side to side, one arm waving
        const wx = gx2 + Math.sin(t * 2.6 + i * 1.3) * 2;
        const wy = lineY - 17 + Math.sin(t * 1.9 + i) * 2;
        light(c, wx + 7, wy + 6, 20, [200, 180, 255], 0.3);
        c.globalAlpha = 0.72;
        pic(SOUL_PIC, wx, wy, 14, 11);
        c.fillStyle = "#f2eaff"; // the hem, rippling
        for (let k = 0; k < 5; k++) {
          const hx = wx + 1.4 + k * 2.8, hl = 2 + Math.sin(t * 5 + i + k * 1.4) * 1.3;
          c.beginPath();
          c.moveTo(hx - 1.4, wy + 10.8);
          c.quadraticCurveTo(hx, wy + 11 + hl * 1.6, hx + 1.4, wy + 10.8);
          c.fill();
        }
        // the waving arm (up, down, up...)
        {
          const wv = Math.sin(t * 6 + i) * 0.7;
          c.strokeStyle = "#f2eaff";
          c.lineWidth = 1.4;
          c.lineCap = "round";
          c.beginPath();
          c.moveTo(wx + 13.4, wy + 6);
          c.quadraticCurveTo(wx + 16, wy + 6, wx + 16 + Math.sin(wv) * 2.4, wy + 2.4 - Math.cos(wv) * 1.4);
          c.stroke();
        }
        rect(wx - 1, wy + 6, 1, 2, "#f2eaff"); // the other arm, hanging
        c.globalAlpha = 0.8;
        const label = (g.name ?? "DIVER").slice(0, 12);
        c.font = `5px ${font}`;
        c.textAlign = "center";
        c.fillStyle = "#000";
        c.fillText(label, wx + 7 + 0.5, wy - 3.5);
        c.fillStyle = g.name ? "#ffe6f7" : "#c8bce8";
        c.fillText(label, wx + 7, wy - 4);
        c.globalAlpha = 1;
      }
      if (cam > 250) {
        // the headlight once it's dark
        const lg = gearRef.current.light;
        const lc = lg === "l-pink" ? "255,140,224" : lg === "l-uv" ? "170,120,255" : "255,240,168";
        tilted(true);
        c.globalCompositeOperation = "lighter";
        const on = Math.min(1, (cam - 250) / 30), beam = c.createLinearGradient(sx + 43, 0, sx + 150, 0);
        if (lg === "l-rainbow") for (let i = 0; i <= 6; i++) beam.addColorStop(i / 6, `hsla(${(i * 60 + t * 90) % 360}, 90%, 65%, ${0.4 * on * (1 - i / 6)})`);
        else {
          beam.addColorStop(0, `rgba(${lc},${0.42 * on})`);
          beam.addColorStop(1, `rgba(${lc},0)`);
        }
        c.fillStyle = beam;
        for (const wide of [1, 0.55]) {
          c.beginPath();
          c.moveTo(sx + 43, sy2 + 12.5);
          c.lineTo(sx + 150, sy2 + 13 - 26 * wide);
          c.lineTo(sx + 150, sy2 + 15 + 30 * wide);
          c.lineTo(sx + 43, sy2 + 15.5);
          c.fill();
        }
        tilted(false);
      }
      // the glass dome: a half circle (radius 11) sitting on the hull. Everything inside it is cut to its exact shape.
      const gx = sx + 18, gy = sy2 + 8;
      tilted(true);
      const dome = () => {
        c.beginPath();
        c.arc(gx, gy, 10.6, Math.PI, 0);
        c.closePath();
      };
      c.save();
      dome();
      c.clip();
      // PINKMANE (the third picture has the smoke coming off the joint), sitting low enough that his hair stays inside
      const frame = Math.floor(t * 1.6) % 4 === 3 ? 2 : Math.floor(t * 1.6) % 2;
      spr(DUDE, frame * 24, 0, 24, 23, sx + 12, gy - 10, 12, 11.5);
      // HOTBOXED: the smoke fills the dome, thicker and thinner in slow waves (it builds up, then clears a bit)
      const fill = 0.5 + 0.5 * Math.sin(t * 0.35);
      c.fillStyle = `rgba(206, 198, 218, ${0.2 + fill * 0.3})`;
      c.fillRect(gx - 11, gy - 12, 22, 12);
      for (let i = 0; i < 9; i++) {
        // puffs drifting round and round inside the glass
        const ph = t * (0.25 + (i % 3) * 0.08) + i * 1.7;
        const px = gx + Math.sin(ph) * (4 + (i % 4) * 1.5);
        const py = gy - 4 - ((i * 2.3 + t * 1.2) % 7);
        const size = 4 + (i % 3);
        c.fillStyle = `rgba(238, 234, 246, ${(0.3 + fill * 0.4) * (0.6 + 0.4 * Math.sin(ph * 2))})`;
        c.beginPath();
        c.arc(px, py, size * 0.62, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
      // the glass on top: a faint tint, a bright rim and a shine
      const glass = c.createLinearGradient(gx - 11, gy - 11, gx + 11, gy);
      glass.addColorStop(0, "rgba(220,250,255,0.32)");
      glass.addColorStop(0.5, "rgba(170,240,255,0.05)");
      glass.addColorStop(1, "rgba(255,150,230,0.2)");
      c.fillStyle = glass;
      c.beginPath();
      c.arc(gx, gy, 11, Math.PI, 0);
      c.fill();
      c.strokeStyle = "rgba(225,250,255,0.9)";
      c.lineWidth = 0.7;
      c.beginPath();
      c.arc(gx, gy, 11, Math.PI, 0);
      c.stroke();
      c.strokeStyle = "rgba(255,255,255,0.95)"; // the shine
      c.lineWidth = 1.1;
      c.lineCap = "round";
      c.beginPath();
      c.arc(gx, gy, 8.6, Math.PI * 1.14, Math.PI * 1.36);
      c.stroke();
      // (where the sub is, for the SHARE TO INSTAGRAM picture: it frames the sea around your sub)
      cv.dataset.subx = String((sx + 20) * R);
      cv.dataset.suby = String((sy2 + 12) * R);
      // the hull (in the skin from the SUB SHOP)
      const sk = skinRef.current;
      if (sk.ghost) c.globalAlpha = 0.6;
      // the propeller: three blades going round (faster while you sink)
      spinA += dt * (7 + Math.min(22, Math.abs(glide.v) * 0.5));
      for (let b = 0; b < 3; b++) {
        const a = spinA + (b * Math.PI * 2) / 3, len = Math.sin(a) * 6.4;
        c.globalAlpha = (sk.ghost ? 0.6 : 1) * (0.55 + 0.45 * Math.abs(Math.cos(a)));
        oval(sx - 3.6, sy2 + 14 + len / 2, 1.1 + Math.abs(Math.cos(a)) * 0.8, Math.abs(len) / 2 + 0.6, sk.prop);
      }
      c.globalAlpha = sk.ghost ? 0.6 : 1;
      rect(sx - 4, sy2 + 13, 5, 2, sk.dark); // the shaft
      // the fins at the back
      c.fillStyle = sk.dark;
      for (const d of [-1, 1]) {
        c.beginPath();
        c.moveTo(sx + 7, sy2 + 14 + d * 4);
        c.lineTo(sx - 2.5, sy2 + 14 + d * 9.5);
        c.lineTo(sx + 1, sy2 + 14 + d * 3);
        c.fill();
      }
      // the hull: one smooth body, lit from above
      const body = () => {
        c.beginPath();
        c.moveTo(sx + 1, sy2 + 11);
        c.bezierCurveTo(sx + 3, sy2 + 7.6, sx + 8, sy2 + 7.6, sx + 14, sy2 + 7.6);
        c.lineTo(sx + 32, sy2 + 7.6);
        c.bezierCurveTo(sx + 39, sy2 + 7.8, sx + 43.4, sy2 + 11, sx + 43.4, sy2 + 14);
        c.bezierCurveTo(sx + 43.4, sy2 + 17.4, sx + 39, sy2 + 20.6, sx + 32, sy2 + 20.6);
        c.lineTo(sx + 12, sy2 + 20.6);
        c.bezierCurveTo(sx + 5, sy2 + 20.6, sx + 2, sy2 + 19, sx + 0.4, sy2 + 16.6);
        c.closePath();
      };
      const hull = c.createLinearGradient(0, sy2 + 7, 0, sy2 + 21);
      hull.addColorStop(0, sk.light);
      hull.addColorStop(0.24, sk.hull);
      hull.addColorStop(0.68, sk.hull);
      hull.addColorStop(1, sk.dark);
      c.fillStyle = hull;
      body();
      c.fill();
      c.save();
      body();
      c.clip();
      if (sk.rainbow) {
        const rb = c.createLinearGradient(sx, 0, sx + 43, 0);
        for (let i = 0; i <= 6; i++) rb.addColorStop(i / 6, `hsl(${(i * 60 + t * 80) % 360}, 90%, 62%)`);
        c.fillStyle = rb;
        c.fillRect(sx - 2, sy2 + 6, 48, 16);
        c.fillStyle = "rgba(255,255,255,0.35)";
        c.fillRect(sx, sy2 + 8, 44, 1.6);
        c.fillStyle = "rgba(20,0,40,0.3)";
        c.fillRect(sx, sy2 + 18, 44, 3);
      }
      rect(sx + 2, sy2 + 15.6, 42, 0.5, "rgba(255,255,255,0.35)"); // a thin stripe along the side
      rect(sx + 13, sy2 + 7, 0.4, 14, "rgba(0,0,0,0.25)"); // the plates it's made of, with their rivets
      rect(sx + 27, sy2 + 7, 0.4, 14, "rgba(0,0,0,0.25)");
      for (let i = 0; i < 5; i++) for (const x of [13.9, 26, 27.9]) rect(sx + x, sy2 + 9 + i * 2.4, 0.5, 0.5, "rgba(255,255,255,0.45)");
      // light from the water moving over it
      if (rays > 0.01) for (let i = 0; i < 4; i++) rect(sx + ((i * 13 + t * 5) % 46), sy2 + 8, 2.4, 6, `rgba(255,240,250,${0.2 * rays})`);
      c.restore();
      rect(sx + 7, sy2 + 7.2, 23, 0.8, sk.light); // the ring the dome sits on
      // the portholes: warm light inside, a metal ring around
      for (const [px2, r2] of [[32.4, 2.7], [9, 1.9], [20, 1.9]] as const) {
        disk(sx + px2, sy2 + 13.4, r2 + 0.7, sk.dark);
        disk(sx + px2, sy2 + 13.4, r2, "#12041c");
        disk(sx + px2, sy2 + 13.4, r2 - 0.4, cam > 120 ? "#ffe6a0" : "#7ed0f0");
        disk(sx + px2 - r2 * 0.3, sy2 + 13.4 - r2 * 0.3, r2 * 0.3, "#ffffff");
        if (cam > 120) light(c, sx + px2, sy2 + 13.4, r2 * 4, [255, 220, 140], 0.4);
      }
      disk(sx + 43, sy2 + 14, 1.5, sk.light); // the lamp in the nose
      tilted(false);
      c.globalAlpha = 1;
      // the bubbles (in the sea, so they stream up past you as you sink)
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const q = bubbles[i];
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.vx *= Math.pow(0.96, dt * 60);
        q.vy -= 14 * dt;
        q.life -= dt * 0.9;
        const by = q.y - camY + subY;
        if (q.life <= 0 || by < -10 || by > H + 10) {
          bubbles.splice(i, 1);
          continue;
        }
        c.globalAlpha = Math.min(1, q.life * 1.4) * 0.8;
        const bx = q.x + Math.sin(t * 6 + i) * 0.8;
        // (the TRAIL from the shop)
        if (q.k === "t-glitter") rect(bx, by, 1, 1, `hsl(${(i * 47 + t * 400) % 360}, 100%, ${Math.floor(t * 20 + i) % 3 ? 70 : 95}%)`);
        else if (q.k === "t-smoke") {
          c.globalAlpha *= 0.5;
          rect(bx - 1, by - 1, q.r + 2, q.r + 2, "#d8d0e4");
        } else if (q.k === "t-notes" && i % 3 === 0) {
          rect(bx, by, 2, 2, "#ff8ce0");
          rect(bx + 1, by - 4, 1, 4, "#ff8ce0");
          rect(bx + 2, by - 4, 1, 1, "#ff8ce0");
        } else if (q.k === "t-hearts" && i % 3 === 0) {
          rect(bx, by, 1, 1, "#ff5f9a");
          rect(bx + 2, by, 1, 1, "#ff5f9a");
          rect(bx, by + 1, 3, 1, "#ff5f9a");
          rect(bx + 1, by + 2, 1, 1, "#ff5f9a");
        } else {
          // a real little bubble: a thin ring with a shine
          c.strokeStyle = "#e6faff";
          c.lineWidth = 0.4;
          c.beginPath();
          c.arc(bx, by, q.r * 0.9, 0, Math.PI * 2);
          c.stroke();
          rect(bx - q.r * 0.4, by - q.r * 0.4, 0.5, 0.5, "#ffffff");
        }
        c.globalAlpha = 1;
      }
      if (bubbles.length > 220) bubbles.splice(0, bubbles.length - 220);
      // the TOPPER from the shop, on top of the dome
      const tp = gearRef.current.top, tx = sx + 18, ty = sy2 - 3;
      tilted(true);
      if (tp === "x-horns")
        for (let i = 0; i < 4; i++) {
          rect(tx - 8 + i, ty - 1 - i, 2, 1, "#e8202c");
          rect(tx + 6 - i, ty - 1 - i, 2, 1, "#e8202c");
        }
      else if (tp === "x-crown") {
        rect(tx - 5, ty - 2, 11, 2, "#ffd02c");
        for (const k of [-5, 0, 5]) rect(tx + k, ty - 5, 1, 3, "#ffd02c");
        rect(tx, ty - 6, 1, 1, "#ff3c78");
      } else if (tp === "x-halo") {
        c.globalAlpha = 0.85 + Math.sin(t * 3) * 0.15;
        rect(tx - 6, ty - 6, 13, 1, "#fff26a");
        rect(tx - 7, ty - 5, 1, 1, "#fff26a");
        rect(tx + 7, ty - 5, 1, 1, "#fff26a");
        rect(tx - 6, ty - 4, 13, 1, "#fff26a");
        c.globalAlpha = 1;
      }
      tilted(false);
      // the landing flash: a quick bright ring round the sub
      if (sinceLand < 0.3 && landT > 0) {
        const rr = 10 + sinceLand * 120 * landPow;
        c.globalAlpha = (1 - sinceLand / 0.3) * 0.6;
        c.strokeStyle = "#ffffff";
        c.lineWidth = 1;
        c.beginPath();
        c.ellipse(sx + 20, sy2 + 14, rr, rr * 0.45, 0, 0, Math.PI * 2);
        c.stroke();
        c.globalAlpha = 1;
      }
      for (let i = 0; i < 5; i++) {
        const bt = (t * 1.2 + i * 0.2) % 1;
        c.strokeStyle = `rgba(255,255,255,${0.75 * (1 - bt)})`;
        c.lineWidth = 0.4;
        c.beginPath();
        c.arc(sx - 8 - bt * 16, sy2 + 13 - bt * 18 + Math.sin(i + t * 3) * 2, 0.6 + bt * 1.3, 0, Math.PI * 2);
        c.stroke();
      }
      // a little smoke leaking out of the top of the dome
      for (let i = 0; i < 3; i++) {
        const bt = (t * 0.5 + i / 3) % 1;
        if (surface < sy2 - 4 - bt * 30) disk(gx + 2 + Math.sin(t * 2 + i * 2) * (1 + bt * 3), sy2 - 4 - bt * 30, 1 + bt * 2.4, `rgba(230,220,240,${0.4 * (1 - bt)})`);
      }
      finish.draw(c, cv, W, H, seenX, seenW, Math.min(1, 0.3 + cam / 90)); // (less glow up at the bright surface)
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      cv.style.transform = "";
    };
  }, []);
  return <canvas ref={ref} className="pd-sea" aria-hidden="true" />;
}

// ---------------------------------------------------------------- the curve of today's players
function Curve({ hist, mine }: { hist: Record<string, number>; mine: number }) {
  // counts per 20 points, smoothed into a hill
  const N = 36; // 0 .. 700 in steps of 20
  const raw = Array.from({ length: N }, (_, i) => hist[String(i)] ?? 0);
  const smooth = raw.map((_, i) => {
    let s = 0, w = 0;
    for (let k = -3; k <= 3; k++) {
      const v = raw[i + k];
      if (v === undefined) continue;
      const g = Math.exp(-(k * k) / 4);
      s += v * g;
      w += g;
    }
    return s / w;
  });
  const top = Math.max(...smooth, 0.001);
  const W = 320, H = 90;
  const x = (score: number) => (score / 700) * W;
  const pts = smooth.map((v, i) => `${x(i * 20 + 10).toFixed(1)},${(H - 6 - (v / top) * (H - 16)).toFixed(1)}`);
  const mx = x(Math.min(700, mine));
  return (
    <svg viewBox={`0 0 ${W} ${H + 14}`} className="pd-curve" role="img" aria-label="How today's divers scored">
      <polygon points={`0,${H - 6} ${pts.join(" ")} ${W},${H - 6}`} fill="rgba(86,200,255,0.25)" />
      <polyline points={pts.join(" ")} fill="none" stroke="#56c8ff" strokeWidth="2" />
      <line x1="0" y1={H - 6} x2={W} y2={H - 6} stroke="rgba(255,255,255,0.3)" />
      <line x1={mx} y1="8" x2={mx} y2={H - 6} stroke={PINK} strokeWidth="2" />
      <rect x={mx - 3} y="5" width="6" height="6" fill={PINK} />
      <text x={Math.max(12, Math.min(W - 12, mx))} y={H + 9} fill={PINK} fontSize="8" textAnchor="middle">
        YOU
      </text>
      {[0, 350, 700].map((v) => (
        <text key={v} x={v === 0 ? 2 : v === 700 ? W - 2 : W / 2} y={H + 9} fill="rgba(255,255,255,0.45)" fontSize="7" textAnchor={v === 0 ? "start" : v === 700 ? "end" : "middle"}>
          {Math.abs(mx - x(v)) < 26 ? "" : v}
        </text>
      ))}
    </svg>
  );
}

// ---------------------------------------------------------------- the game
export default function PinkDive({ pixelFont }: { pixelFont: string }) {
  const [screen, setScreen] = useState<Screen>("intro");
  // TEST MODE (for trying a coming day on the live site): pinkmane.site/games/pink-dive?test=tomorrow (or ?test=3 = DIVE #3,
  // up to 7 days ahead). It plays that day's 7 prompts like a practice: nothing is saved or sent, so it never counts.
  const [testDive, setTestDive] = useState(0);
  // ONE REPLAY A DAY: after today's dive you can play the same 7 prompts once more, just for fun (it never counts)
  const [replay, setReplay] = useState(false); // this run is the replay
  const [replayUsed, setReplayUsed] = useState(false);
  const [realTotal, setRealTotal] = useState<number | null>(null); // today's real result (the one that counts)
  const [realAnswers, setRealAnswers] = useState<(string | null)[]>([]); // its answers: the replay can't use them again
  // WEED LEAVES + THE SUB SHOP
  const [leaves, setLeaves] = useState(0);
  const [earned, setEarned] = useState(0); // what this dive paid
  const [owned, setOwned] = useState<string[]>(["pink"]);
  const [skinId, setSkinId] = useState("pink");
  const [shop, setShop] = useState(false);
  const [shopTab, setShopTab] = useState<"subs" | "trail" | "light" | "top" | "badges">("subs");
  // THE WEEKLY BOARD (this week's deepest names, last week's winner, your weekly wins) + THE CUSTOM SUB they unlock
  const [week, setWeek] = useState<{ top: { name: string; score: number }[]; daysLeft: number; last: { name: string; score: number } | null; wins: number; need: number } | null>(null);
  const [custom, setCustom] = useState<CustomPaint>(CUSTOM_START);
  const [customOpen, setCustomOpen] = useState(false);
  const [painting, setPainting] = useState(false); // the painter is showing (in the SUB SHOP)
  const [paintPart, setPaintPart] = useState<"hull" | "prop">("hull");
  const mySkin = skinId === "custom" ? customSkin(custom) : skinOf(skinId);
  // HEAD TO HEAD: the room you're in, the code you're typing, your answer, and the clock (the server's, so both divers
  // see the same seconds: skew = how far this device's clock is off from it)
  const [duel, setDuel] = useState<DuelRoom | null>(null);
  const [duelCode, setDuelCode] = useState("");
  const [duelMsg, setDuelMsg] = useState("");
  const [duelTyped, setDuelTyped] = useState("");
  const [duelNote, setDuelNote] = useState("");
  const [duelBusy, setDuelBusy] = useState(false);
  const [, setDuelTick] = useState(0);
  const duelSkew = useRef(0);
  const duelInput = useRef<HTMLInputElement>(null);
  const [gear, setGear] = useState<GearOn>(GEAR_START);
  const [streak, setStreak] = useState(0);
  const [badges, setBadges] = useState<string[]>([]);
  const [newBadges, setNewBadges] = useState<string[]>([]); // won on this screen
  const [earnNotes, setEarnNotes] = useState<string[]>([]); // why this dive paid what it paid
  // A FRIEND'S CHALLENGE (from a link: ?vs=...): their name, which dive, their depth and their 7 depths
  const [challenge, setChallenge] = useState<{ name: string; dive: number; total: number; depths: number[] } | null>(null);
  const [challengeMsg, setChallengeMsg] = useState("");
  const [nowPlaying, setNowPlaying] = useState("");
  const [shareMsg, setShareMsg] = useState("");
  // TODAY'S BOARD + THE GHOST SUBS (other divers of the day, from app/api/dive)
  const [board, setBoard] = useState<{ top: { name: string; score: number; note?: string }[]; ghosts: { name: string | null; depths: number[] }[] } | null>(null);
  const [ghostsOn, setGhostsOn] = useState(false); // this dive has today's real prompts, so the ghosts fit
  const [myName, setMyName] = useState("");
  const [named, setNamed] = useState<{ name: string; rank: number | null } | null>(null);
  const [nameMsg, setNameMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [myNote, setMyNote] = useState(""); // a few words next to your name on the board
  const [noteMsg, setNoteMsg] = useState("");
  const [dive, setDive] = useState(1);
  // which look today has: the sea or the mine (see MINE_DAILY at the top)
  const [forced, setForced] = useState<"" | "mine" | "sea">("");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setForced(q.has("mine") ? "mine" : q.has("sea") ? "sea" : "");
  }, []);
  const mine = forced ? forced === "mine" : MINE_DAILY && dive % 2 === 1;
  // THE SHOP ON A MINE DAY is the MINER SHOP: the same skins (the ones you own stay yours), shown on the miner's helmet.
  // The trails, lights and toppers are things for the sub, so their tabs stay away until the next sea day.
  const tabNow = mine && (shopTab === "trail" || shopTab === "light" || shopTab === "top") ? "subs" : shopTab;
  const shopName = mine ? "MINER SHOP" : "SUB SHOP";
  const [practice, setPractice] = useState(false);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [at, setAt] = useState(0);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [typed, setTyped] = useState("");
  const [left, setLeft] = useState(SECONDS);
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null);
  const [sugg, setSugg] = useState<Hit[]>([]);
  const [canGo, setCanGo] = useState(false); // the answer card is up and waiting for you to carry on
  const nextRef = useRef<(() => void) | null>(null); // "DID YOU MEAN ...?" after a word that didn't count
  const [reveal, setReveal] = useState<Hit | "none" | null>(null); // the answer card between two prompts
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);
  const [answersOn, setAnswersOn] = useState(false); // THE RAREST ANSWERS panel is open
  const closeAnswers = useCallback(() => setAnswersOn(false), []);
  const [nextIn, setNextIn] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const deadline = useRef(0);
  const lockedAt = useRef(-1); // the prompt that's already been answered (so the clock can't end it twice)
  const { on: soundOn, toggle: toggleSound, beep, level, setVolume } = useBeeps();
  // THE ESC MENU (ESC, or the MENU button on phones): pauses the clock and hides the prompt (no peeking), and holds the settings
  const [menu, setMenu] = useState(false);
  const [row, setRow] = useState(0);
  const [help, setHelp] = useState(false); // HOW TO PLAY shown inside the menu
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [opts, setOpts] = useState({ spellHelp: true, bigText: false, clockBeeps: true, vibration: true, music: true });
  const pausedLeft = useRef(-1); // seconds that were left on the clock when the menu opened
  useEffect(() => {
    try {
      const o = JSON.parse(localStorage.getItem(OPTS_KEY) || "null");
      if (o && typeof o === "object") setOpts((d) => ({ ...d, ...o }));
    } catch {}
  }, []);
  const setOpt = (k: keyof typeof opts) => {
    setOpts((o) => {
      const n = { ...o, [k]: !o[k] };
      try {
        localStorage.setItem(OPTS_KEY, JSON.stringify(n));
      } catch {}
      return n;
    });
  };

  // ---------------- HEAD TO HEAD
  const duelCall = async (op: string, more: Record<string, unknown> = {}): Promise<DuelRoom | { miss: true } | null> => {
    let owner = "";
    try {
      owner = localStorage.getItem("pinkrun-owner") || "";
    } catch {}
    try {
      const r = await fetch("/api/dive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ act: "duel", op, dive: diveNumber(), device: deviceId(), name: myName, owner, ...more }),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j) {
        if (op !== "poll") setDuelMsg(DUEL_WHY[j?.error] ?? "COULDN'T REACH THE ROOM, TRY AGAIN");
        // (the room is gone: back to the start of HEAD TO HEAD)
        if (op === "poll" && r.status === 404) {
          setDuel(null);
          setDuelMsg("THAT ROOM HAS CLOSED");
        }
        return null;
      }
      if (j.miss) return { miss: true };
      if (typeof j.code !== "string" || !Array.isArray(j.players)) return null;
      duelSkew.current = Number(j.now) - Date.now();
      setDuel(j as DuelRoom);
      return j as DuelRoom;
    } catch {
      if (op !== "poll") setDuelMsg("HEAD TO HEAD IS OFFLINE RIGHT NOW");
      return null;
    }
  };
  const openDuel = (code = "") => {
    setDuel(null);
    setDuelCode(code);
    setDuelMsg("");
    setDuelTyped("");
    setDuelNote("");
    setShop(false);
    setScreen("duel");
  };
  // the prompts you've had lately, in any way of playing (daily, practice, head to head)
  const seenList = (): string[] => {
    try {
      const l = JSON.parse(localStorage.getItem(SEEN_KEY) || "[]");
      return Array.isArray(l) ? l.filter((x) => typeof x === "string") : [];
    } catch {
      return [];
    }
  };
  // HEAD TO HEAD questions count as "had" too
  const duelIds = duel?.prompts.map((q) => q.id).join(",") ?? "";
  useEffect(() => {
    if (!duelIds) return;
    const ids = duelIds.split(",");
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify([...seenList().filter((id) => !ids.includes(id)), ...ids].slice(-500)));
    } catch {}
  }, [duelIds]);
  const duelStart = async (op: "make" | "join") => {
    if (duelBusy) return;
    if (op === "join" && duelCode.length !== 4) {
      setDuelMsg("THE CODE HAS 4 LETTERS");
      return;
    }
    setDuelBusy(true);
    setDuelMsg("");
    try {
      if (myName.trim().length >= 2) localStorage.setItem(NAME_KEY, myName.trim());
    } catch {}
    await duelCall(op, { ...(op === "join" ? { code: duelCode } : {}), had: seenList().slice(-150) });
    setDuelBusy(false);
  };
  const duelAnswer = async () => {
    if (!duel || duelBusy) return;
    const i = duel.idx;
    const full = PROMPTS.find((x) => x.id === duel.prompts[i]?.id);
    const text = duelTyped.trim();
    if (!full || !text) return;
    const hit = check(full, text);
    setDuelBusy(true);
    const res = await duelCall("answer", { code: duel.code, i, answer: hit ? hit.answer : text });
    setDuelBusy(false);
    if (res && "miss" in res) {
      setDuelNote("NOT ON THE LIST · TRY ANOTHER ONE");
      beep(160, 110, 0.15, "square", 0.06);
      return;
    }
    setDuelTyped("");
    setDuelNote("");
    if (res) [523, 784].forEach((f, k) => beep(f, f, 0.1, "square", 0.08, k * 0.08));
  };
  const duelLink = () => {
    if (!duel) return;
    const url = `${window.location.origin}/games/pink-dive?duel=${duel.code}`;
    void navigator.clipboard
      ?.writeText(url)
      .then(() => setDuelMsg("LINK COPIED · SEND IT TO YOUR FRIEND"))
      .catch(() => setDuelMsg(url));
  };
  // while you're in a room: ask how it stands once a second, and tick the clock 5 times a second
  const duelCodeNow = screen === "duel" ? (duel?.code ?? "") : "";
  useEffect(() => {
    if (!duelCodeNow) return;
    const poll = window.setInterval(() => void duelCall("poll", { code: duelCodeNow }), 1000);
    const tick = window.setInterval(() => setDuelTick((n) => n + 1), 200);
    return () => {
      window.clearInterval(poll);
      window.clearInterval(tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duelCodeNow]);
  // where the duel stands right now, by the server's clock (worked out again on every tick, between two polls)
  const duelView = (() => {
    if (!duel) return null;
    const now = Date.now() + duelSkew.current;
    const last = duel.ends.length - 1;
    const phase = duel.phase === "wait" ? "wait" : now < duel.start ? "count" : now >= duel.ends[last] ? "done" : "play";
    let idx = 0;
    for (let i = 0; i < duel.starts.length; i++) if (now >= duel.starts[i]) idx = i;
    idx = Math.min(idx, Math.max(0, duel.prompts.length - 1)); // (never ahead of the prompts the server has shown)
    const me = duel.players[duel.seat], rival = duel.players[duel.seat === 0 ? 1 : 0];
    const left = Math.max(0, (duel.ends[idx] - now) / 1000);
    return { now, phase, idx, me, rival, left, open: phase === "play" && now < duel.ends[idx] && !me?.rounds[idx]?.done, countdown: Math.max(0, Math.ceil((duel.start - now) / 1000)) };
  })();
  const duelOpen = !!duelView?.open;
  useEffect(() => {
    if (duelOpen) window.setTimeout(() => duelInput.current?.focus(), 30);
  }, [duelOpen, duelView?.idx]);

  const loadWeek = () => {
    let owner = "";
    try {
      owner = localStorage.getItem("pinkrun-owner") || "";
    } catch {}
    fetch("/api/dive", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ act: "week", dive: diveNumber(), device: deviceId(), owner }) })
      .then((r) => (r.ok ? r.json() : null))
      .then((w) => {
        if (!w || !Array.isArray(w.top)) return;
        setWeek({ top: w.top, daysLeft: Number(w.daysLeft) || 0, last: w.last && typeof w.last.name === "string" ? w.last : null, wins: Number(w.wins) || 0, need: Number(w.need) || 3 });
        if ((Number(w.wins) || 0) >= (Number(w.need) || 3)) {
          setCustomOpen(true);
          try {
            localStorage.setItem(CUSTOM_OPEN_KEY, "1");
          } catch {}
        }
      })
      .catch(() => {});
  };
  const paintCustom = (part: "hull" | "prop", hex: string) => {
    if (!isHex(hex)) return;
    setCustom((c) => {
      const n = { ...c, [part]: hex.toLowerCase() };
      try {
        localStorage.setItem(CUSTOM_KEY, JSON.stringify(n));
      } catch {}
      return n;
    });
  };
  const wearCustom = () => {
    setSkinId("custom");
    try {
      localStorage.setItem(SKIN_KEY, "custom");
    } catch {}
    setPainting(true);
    beep(700, 900, 0.08, "square", 0.06);
  };
  const loadBoard = (d: number) => {
    fetch(`/api/dive?dive=${d}&board=1&me=${encodeURIComponent(deviceId())}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => {
        if (b && Array.isArray(b.top)) setBoard({ top: b.top, ghosts: Array.isArray(b.ghosts) ? b.ghosts : [] });
        // the newest count of today's divers: "DEEPER THAN X%" keeps up as more people dive (it was only worked out once)
        if (b && typeof b.players === "number" && b.hist)
          setResult((r) => (r && r.live && r.dive === d ? { ...r, players: b.players, hist: b.hist, better: betterThan(r.total, b.hist, b.players) } : r));
      })
      .catch(() => {});
  };
  useEffect(() => {
    loadWeek();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    try {
      setReplayUsed(Number(localStorage.getItem(REPLAY_KEY)) === diveNumber());
      const sv = JSON.parse(localStorage.getItem(SAVE_KEY) || "null") as Result | null;
      if (sv && sv.dive === diveNumber() && typeof sv.total === "number") {
        setRealTotal(sv.total);
        setRealAnswers(sv.slots.map((x) => x.answer));
      }
    } catch {}
    try {
      setLeaves(Math.max(0, Number(localStorage.getItem(LEAVES_KEY)) || 0));
      const o = JSON.parse(localStorage.getItem(OWNED_KEY) || "[]");
      if (Array.isArray(o)) setOwned(["pink", ...o.filter((x: unknown) => typeof x === "string" && x !== "pink")]);
      const k = localStorage.getItem(SKIN_KEY);
      const open = localStorage.getItem(CUSTOM_OPEN_KEY) === "1";
      setCustomOpen(open);
      if (k) setSkinId(k === "custom" && !open ? "pink" : k);
      const cp = JSON.parse(localStorage.getItem(CUSTOM_KEY) || "null");
      if (cp && isHex(cp.hull) && isHex(cp.prop)) setCustom({ hull: cp.hull, prop: cp.prop });
      const ge = JSON.parse(localStorage.getItem(GEAR_KEY) || "null");
      if (ge && typeof ge === "object") setGear((g) => ({ ...g, ...ge }));
      const st = JSON.parse(localStorage.getItem(STREAK_KEY) || "null") as { last: number; count: number } | null;
      setStreak(st && st.last >= diveNumber() - 1 ? st.count : 0); // (a missed day breaks it)
      const bd = JSON.parse(localStorage.getItem(BADGES_KEY) || "[]");
      if (Array.isArray(bd)) setBadges(bd.filter((x: unknown) => typeof x === "string"));
    } catch {}
    try {
      // a HEAD TO HEAD link from a friend (?duel=ABCD): straight to the room, the code filled in
      const dl = (new URLSearchParams(window.location.search).get("duel") || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
      if (dl.length === 4) {
        setDuelCode(dl);
        setScreen("duel");
      }
      const vs = new URLSearchParams(window.location.search).get("vs");
      if (vs) {
        const j = JSON.parse(decodeURIComponent(escape(atob(vs.replace(/-/g, "+").replace(/_/g, "/")))));
        if (j && typeof j.n === "string" && Number.isFinite(j.d) && Number.isFinite(j.t) && Array.isArray(j.p))
          setChallenge({ name: j.n.toUpperCase().replace(/[^A-Z0-9 _.\-]/g, "").slice(0, 12) || "A FRIEND", dive: Math.round(j.d), total: Math.max(0, Math.round(j.t)), depths: j.p.slice(0, PER_DAY).map((x: unknown) => Math.max(0, Number(x) || 0)) });
      }
    } catch {}
    try {
      setMyName(localStorage.getItem(NAME_KEY) || "");
      const n = JSON.parse(localStorage.getItem(NAMED_KEY) || "null") as { dive: number; name: string; rank: number | null } | null;
      if (n && n.dive === diveNumber()) setNamed({ name: n.name, rank: n.rank });
    } catch {}
  }, []);

  // today's dive; if you already dove today, straight to your result
  useEffect(() => {
    const d = diveNumber();
    setDive(d);
    try {
      const t = new URLSearchParams(window.location.search).get("test");
      if (t) {
        const n = t === "tomorrow" ? d + 1 : t === "today" ? d : parseInt(t, 10);
        if (n >= 1 && n <= d + 7) {
          setTestDive(n);
          setDive(n);
          return; // test mode: don't jump to today's saved result
        }
      }
    } catch {}
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null") as Result | null;
      if (saved && saved.dive === d && Array.isArray(saved.slots)) {
        setPrompts(promptsForDive(d));
        setSlots(saved.slots);
        setResult(saved);
        setScreen("results");
        setGhostsOn(true);
        loadBoard(d);
        // the curve keeps filling up during the day: get the newest one
        fetch(`/api/dive?dive=${d}`)
          .then((r) => r.json())
          .then((c) => {
            if (c && typeof c.players === "number") setResult((r) => (r && !practice ? { ...r, players: c.players, hist: c.hist ?? r.hist } : r));
          })
          .catch(() => {});
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the clock to the next dive (midnight UTC)
  useEffect(() => {
    if (screen !== "results") return;
    const tick = () => {
      const ms = 86400000 - (Date.now() % 86400000);
      const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000);
      setNextIn(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [screen]);

  const total = slots.reduce((a, s) => a + s.depth, 0);

  const begin = (isPracticeAsked: boolean, isReplay = false) => {
    const d = testDive && !isPracticeAsked && !isReplay ? testDive : diveNumber();
    const isPractice = isPracticeAsked || isReplay || testDive > 0; // a test dive or the replay counts like a practice (never saved or sent)
    setReplay(isReplay);
    if (isReplay) {
      setReplayUsed(true);
      try {
        localStorage.setItem(REPLAY_KEY, String(d));
      } catch {}
    }
    setDive(d);
    setPractice(isPractice);
    const today = promptsForDive(d);
    // practice remembers the prompts you've had (today's dive counts too), so they don't keep coming back
    let seen: string[] = [];
    try {
      seen = JSON.parse(localStorage.getItem(SEEN_KEY) || "[]");
      if (!Array.isArray(seen)) seen = [];
    } catch {}
    const these = isPracticeAsked && !isReplay ? practicePrompts(today, seen) : today;
    try {
      const next = [...seen.filter((id) => !these.some((p) => p.id === id)), ...these.map((p) => p.id)].slice(-500);
      localStorage.setItem(SEEN_KEY, JSON.stringify(next));
    } catch {}
    setPrompts(these);
    // the ghost subs: only when these are today's real prompts (the daily dive, or a test of today's)
    const realToday = (!isPracticeAsked || isReplay) && d === diveNumber();
    setGhostsOn(realToday);
    if (realToday) loadBoard(d);
    else setBoard(null);
    setSlots([]);
    setAt(0);
    setTyped("");
    setNote(null);
    setSugg([]);
    setReveal(null);
    setResult(null);
    setCopied(false);
    setAnswersOn(false);
    setEarned(0);
    setShareMsg("");
    setEarnNotes([]);
    setNewBadges([]);
    setChallengeMsg("");
    startMusic();
    lockedAt.current = -1;
    deadline.current = Date.now() + SECONDS * 1000;
    setLeft(SECONDS);
    setScreen("play");
    beep(300, 90, 0.5, "sine", 0.2);
    window.setTimeout(() => inputRef.current?.focus(), 60);
  };

  // the dive is over: save it, and ask the server for the live depths + today's curve
  // BADGES: add the ones not won yet; each new one pays 10 leaves (pay = false: the caller adds them to its own payout)
  const giveBadges = (ids: string[], pay = true): string[] => {
    try {
      const have = JSON.parse(localStorage.getItem(BADGES_KEY) || "[]") as string[];
      const fresh = ids.filter((id) => !have.includes(id) && BADGES.some((b) => b.id === id));
      if (!fresh.length) return [];
      const all = [...have, ...fresh];
      localStorage.setItem(BADGES_KEY, JSON.stringify(all));
      setBadges(all);
      setNewBadges((n) => [...n, ...fresh]);
      if (pay) {
        const now = Math.max(0, Number(localStorage.getItem(LEAVES_KEY)) || 0) + fresh.length * 10;
        localStorage.setItem(LEAVES_KEY, String(now));
        setLeaves(now);
      }
      [784, 988, 1318].forEach((f, i) => beep(f, f, 0.09, "square", 0.07, 0.5 + i * 0.08));
      return fresh;
    } catch {
      return [];
    }
  };

  const finish = (all: Slot[], isPractice: boolean, d: number) => {
    const base: Result = { dive: d, slots: all, total: all.reduce((a, s) => a + s.depth, 0), players: 0, hist: {}, better: null, live: false };
    setResult(base);
    setScreen("results");
    [523, 659, 784, 1046].forEach((f, i) => beep(f, f, i === 3 ? 0.4 : 0.12, "square", 0.1, i * 0.11));
    if (isPractice) return;
    setRealTotal(base.total);
    setRealAnswers(all.map((x) => x.answer));
    // WEED LEAVES (today's dive pays once; double on MUSIC FRIDAY), the STREAK, and the BADGES
    try {
      if (Number(localStorage.getItem(PAID_KEY)) !== d) {
        const notes: string[] = [];
        let pay = leavesFor(base.total);
        if (isMusicFriday(d)) {
          pay *= 2;
          notes.push("MUSIC FRIDAY x2");
        }
        const st = JSON.parse(localStorage.getItem(STREAK_KEY) || "null") as { last: number; count: number } | null;
        const count = st && st.last === d - 1 ? st.count + 1 : st && st.last === d ? st.count : 1;
        localStorage.setItem(STREAK_KEY, JSON.stringify({ last: d, count }));
        setStreak(count);
        const bonus = STREAK_BONUS[count] ?? 0;
        if (bonus) {
          pay += bonus;
          notes.push(`${count} DAY STREAK +${bonus}`);
        }
        const got = ["first"];
        if (all.some((x) => x.tier === 4)) got.push("million");
        if (all.filter((x) => x.tier >= 3).length >= 3) got.push("deep3");
        if (all.every((x) => x.tier >= 0)) got.push("perfect");
        if (base.total >= 500) got.push("abyss");
        if (count >= 7) got.push("streak7");
        if (count >= 30) got.push("streak30");
        if (isMusicFriday(d)) got.push("friday");
        const fresh = giveBadges(got, false);
        if (fresh.length) {
          pay += fresh.length * 10;
          notes.push(`${fresh.length} NEW BADGE${fresh.length > 1 ? "S" : ""} +${fresh.length * 10}`);
        }
        const now = Math.max(0, Number(localStorage.getItem(LEAVES_KEY)) || 0) + pay;
        localStorage.setItem(LEAVES_KEY, String(now));
        localStorage.setItem(PAID_KEY, String(d));
        setLeaves(now);
        setEarned(pay);
        setEarnNotes(notes);
      }
    } catch {}
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(base));
    } catch {}
    fetch("/api/dive", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dive: d, device: deviceId(), answers: all.map((s) => s.answer) }),
    })
      .then((r) => r.json())
      .then((res) => {
        if (!res || !Array.isArray(res.depths)) {
          setResult((r) => (r ? { ...r, off: true } : r)); // the database is offline: your own depths still count
          return;
        }
        const live: Result = {
          dive: d,
          slots: all.map((s, i) => ({ ...s, depth: Number(res.depths[i]) || 0 })),
          total: Number(res.total) || 0,
          players: Number(res.players) || 0,
          hist: res.hist ?? {},
          better: typeof res.better === "number" ? res.better : null,
          live: true,
        };
        setSlots(live.slots);
        setResult(live);
        setRealTotal(live.total);
        loadBoard(d);
        try {
          localStorage.setItem(SAVE_KEY, JSON.stringify(live));
        } catch {}
      })
      .catch(() => setResult((r) => (r ? { ...r, off: true } : r)));
  };

  // one prompt is done (with an answer, or without)
  const lock = (hit: Hit | null) => {
    if (reveal || lockedAt.current === at) return;
    lockedAt.current = at;
    const slot: Slot = hit ? { answer: hit.answer, tier: hit.tier, depth: hit.depth } : { answer: null, tier: -1, depth: 0 };
    const all = [...slots, slot];
    setSlots(all);
    setReveal(hit ?? "none");
    setNote(null);
    setSugg([]);
    if (hit) [0, 1, 2].slice(0, 1 + Math.min(2, hit.tier)).forEach((i) => beep(500 + hit.tier * 120 + i * 160, 500 + hit.tier * 120 + i * 160, 0.1, "square", 0.1, i * 0.08));
    else beep(180, 70, 0.4, "sawtooth", 0.1);
    const isPractice = practice, d = dive, n = at;
    // the answer card stays up (enjoy it) until you type, press a key or tap: then the next prompt starts
    window.setTimeout(() => setCanGo(true), hit ? 700 : 500);
    nextRef.current = () => {
        nextRef.current = null;
        setCanGo(false);
        setReveal(null);
        setTyped("");
        if (n + 1 >= PER_DAY) finish(all, isPractice, d);
        else {
          setAt(n + 1);
          deadline.current = Date.now() + SECONDS * 1000;
          setLeft(SECONDS);
          window.setTimeout(() => inputRef.current?.focus(), 30);
        }
    };
  };
  const goOn = () => {
    if (canGo && nextRef.current) nextRef.current();
  };
  // typing (any letter) or ENTER / SPACE carries on; the letter you typed becomes the start of your next answer
  useEffect(() => {
    if (screen !== "play" || !reveal || !canGo) return;
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const letter = e.key.length === 1 && e.key !== " " ? e.key : "";
      if (!letter && e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      const last = at + 1 >= PER_DAY; // (after the last one comes the results screen: nothing to type there)
      goOn();
      if (letter && !last) setTyped(letter);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, reveal, canGo, at]);

  // the 25 second clock
  useEffect(() => {
    if (screen !== "play" || reveal || menu) return;
    const id = window.setInterval(() => {
      const s = Math.max(0, (deadline.current - Date.now()) / 1000);
      setLeft((prev) => {
        if (opts.clockBeeps && Math.ceil(s) !== Math.ceil(prev) && s <= 5 && s > 0) beep(880, 880, 0.05, "square", 0.05);
        return s;
      });
      if (s <= 0) lock(null);
    }, 100);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, reveal, at, slots, menu, opts.clockBeeps]);

  const checking = useRef(false);
  const submit = async () => {
    if (screen !== "play" || reveal || checking.current) return;
    const p = prompts[at];
    if (!p || !typed.trim()) return;
    let hit = check(p, typed);
    if (!hit) {
      // not on our lists: ask THE BIG LOOKUP (the server checks it on Wikidata, app/api/dive + game/dive/lookup.ts)
      checking.current = true;
      setNote({ text: "CHECKING...", bad: false });
      const here = at;
      try {
        const ctrl = new AbortController();
        const timer = window.setTimeout(() => ctrl.abort(), 5000);
        const r = await fetch(`/api/dive?look=${encodeURIComponent(p.id)}&q=${encodeURIComponent(typed.trim().slice(0, 50))}`, { signal: ctrl.signal });
        window.clearTimeout(timer);
        const j = r.ok ? ((await r.json()) as { answer?: string | null }) : null;
        if (j?.answer) hit = { answer: j.answer, tier: 3, depth: TIERS[3].depth };
      } catch {}
      checking.current = false;
      if (lockedAt.current === here) return; // the clock ran out while checking
    }
    // THE REPLAY: an answer you already gave in today's real dive doesn't count again
    const usedBefore = (h: Hit | null) => !!h && replay && !!realAnswers[at] && norm(realAnswers[at] ?? "") === norm(h.answer);
    if (hit && usedBefore(hit)) {
      if (opts.vibration) buzz("soft");
      setSugg([]);
      setNote({ text: `YOU ALREADY USED ${hit.answer.toUpperCase()} IN TODAY'S DIVE - PICK ANOTHER`, bad: true });
      beep(160, 110, 0.18, "square", 0.08);
      inputRef.current?.focus();
      inputRef.current?.select();
      return;
    }
    if (hit) lock(hit);
    else {
      // didn't count: keep what was typed (so a typo is quick to fix) and offer the closest answers to tap
      if (opts.vibration) buzz("soft");
      const close = (opts.spellHelp ? suggest(p, typed) : []).filter((h) => !usedBefore(h));
      setSugg(close);
      setNote({ text: close.length ? "NOT QUITE - DID YOU MEAN:" : `"${typed.trim().toUpperCase().slice(0, 24)}" ISN'T ON THE LIST - FIX IT OR TRY ANOTHER`, bad: true });
      beep(160, 110, 0.18, "square", 0.08);
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  };

  // ENTER starts the dive on the first screen
  useEffect(() => {
    if (screen !== "intro" || shop) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        begin(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, shop]);

  // ---------------- TODAY'S BOARD: put your name next to your depth
  const NAME_WHY: Record<string, string> = {
    "name too short": "NAME TOO SHORT",
    "pick another name": "PICK ANOTHER NAME",
    "name reserved": "THAT NAME IS RESERVED",
    "name taken": "THAT NAME BELONGS TO SOMEONE ELSE",
    "slow down": "WAIT A FEW SECONDS",
    "dive first": "DIVE FIRST",
    offline: "THE BOARD IS OFFLINE RIGHT NOW",
  };
  const saveName = async () => {
    const n = myName.toUpperCase().replace(/[^A-Z0-9 _.\-]/g, "").trim().slice(0, 12);
    if (n.length < 2) {
      setNameMsg("NAME TOO SHORT");
      return;
    }
    if (saving || !result) return;
    setSaving(true);
    setNameMsg("");
    try {
      let owner = "";
      try {
        owner = localStorage.getItem("pinkrun-owner") || "";
      } catch {}
      const r = await fetch("/api/dive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ act: "name", dive: result.dive, device: deviceId(), name: n, owner }),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || !Array.isArray(j.top)) {
        setNameMsg(NAME_WHY[j?.error] ?? "COULDN'T SAVE, TRY AGAIN");
      } else {
        setBoard((b) => ({ top: j.top, ghosts: b?.ghosts ?? [] }));
        loadWeek(); // (your day just went onto the weekly board)
        setNamed({ name: j.name, rank: j.rank });
        setMyName(j.name);
        try {
          localStorage.setItem(NAME_KEY, j.name);
          localStorage.setItem(NAMED_KEY, JSON.stringify({ dive: result.dive, name: j.name, rank: j.rank }));
        } catch {}
        [660, 880].forEach((f, i) => beep(f, f, 0.1, "square", 0.08, i * 0.09));
      }
    } catch {
      setNameMsg("THE BOARD IS OFFLINE RIGHT NOW");
    }
    setSaving(false);
  };

  // a note next to your name ("hahaha", "too easy"...): you need your name on the board first
  const saveNote = async () => {
    if (saving || !result || !named) return;
    setSaving(true);
    setNoteMsg("");
    try {
      const r = await fetch("/api/dive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ act: "note", dive: result.dive, device: deviceId(), text: myNote }),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || !Array.isArray(j.top)) {
        setNoteMsg(({ "pick other words": "PICK OTHER WORDS", "slow down": "WAIT A FEW SECONDS", "name first": "ADD YOUR NAME FIRST", offline: "THE BOARD IS OFFLINE RIGHT NOW" } as Record<string, string>)[j?.error] ?? "COULDN'T SAVE, TRY AGAIN");
      } else {
        setBoard((b) => ({ top: j.top, ghosts: b?.ghosts ?? [] }));
        setMyNote(typeof j.note === "string" ? j.note : "");
        setNoteMsg(j.note ? "POSTED!" : "NOTE REMOVED");
        beep(880, 880, 0.08, "square", 0.07, 0);
      }
    } catch {
      setNoteMsg("THE BOARD IS OFFLINE RIGHT NOW");
    }
    setSaving(false);
  };

  const musicDepth = screen === "duel" ? (duelView?.me?.total ?? 0) : screen === "intro" ? 0 : screen === "play" ? slots.reduce((a, x) => a + x.depth, 0) : (result?.total ?? 0);
  const musicZone = ZONES.filter((z) => musicDepth >= z[0]).length; // 0 = the surface, then one per zone
  const musicOn = opts.music && soundOn && screen !== "intro";
  useEffect(() => {
    const m = musicRef.current;
    if (!m) return;
    const now = m.ctx.currentTime;
    m.master.gain.setTargetAtTime(musicOn ? 0.5 * level : 0, now, 0.4);
    m.filter.frequency.setTargetAtTime(Math.max(260, 16000 * Math.exp(-musicDepth / 110)), now, 0.8); // deeper = more muffled
    if (!musicOn || m.zone === musicZone) return;
    // a new zone: its song fades in, the last one fades out
    const song = ZONE_SONGS[Math.min(ZONE_SONGS.length - 1, musicZone)];
    // (the same song as the zone before: it just keeps playing)
    if (m.cur && decodeURIComponent(m.cur.el.src).endsWith(song.file)) {
      m.zone = musicZone;
      return;
    }
    try {
      const el = new Audio(song.file);
      el.loop = true;
      const src = m.ctx.createMediaElementSource(el);
      const g = m.ctx.createGain();
      g.gain.value = 0;
      src.connect(g);
      g.connect(m.filter);
      void el.play().catch(() => {});
      g.gain.setTargetAtTime(1, now, 0.7);
      const old = m.cur;
      if (old) {
        old.g.gain.setTargetAtTime(0, now, 0.5);
        window.setTimeout(() => {
          old.el.pause();
          try {
            old.g.disconnect();
          } catch {}
        }, 2600);
      }
      m.cur = { el, g };
      m.zone = musicZone;
      setNowPlaying(song.title);
    } catch {}
  }, [musicOn, musicZone, musicDepth, level, screen]);
  // the sonar: a ping every few seconds from the MIDNIGHT ZONE down (with its echo)
  useEffect(() => {
    if (!musicOn || musicDepth < 460) return;
    const id = window.setInterval(() => {
      const m = musicRef.current;
      if (!m) return;
      const t0 = m.ctx.currentTime, o = m.ctx.createOscillator(), g = m.ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(1500, t0);
      o.frequency.exponentialRampToValueAtTime(1380, t0 + 0.6);
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.16, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.9);
      o.connect(g);
      g.connect(m.master);
      g.connect(m.echo);
      o.start(t0);
      o.stop(t0 + 1);
    }, 3400);
    return () => window.clearInterval(id);
  }, [musicOn, musicDepth]);
  // the music stops when you leave the page
  useEffect(
    () => () => {
      const m = musicRef.current;
      if (!m) return;
      m.cur?.el.pause();
      void m.ctx.close().catch(() => {});
    },
    [],
  );
  // (a saved result on the screen: the music starts on the first tap, browsers don't allow it sooner)
  useEffect(() => {
    if (screen !== "results") return;
    const go = () => startMusic();
    window.addEventListener("pointerdown", go, { once: true });
    return () => window.removeEventListener("pointerdown", go);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);
  // badges from the results: deeper than 90% of today's divers, beating a friend
  const vsToday = challenge && result && challenge.dive === result.dive;
  useEffect(() => {
    if (!result || practice) return;
    if (result.live && result.players >= 5 && (result.better ?? 0) >= 90) giveBadges(["top"]);
    if (vsToday && challenge && result.total > challenge.total) giveBadges(["beatfriend"]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, practice]);

  // ---------------- the ESC menu
  const openMenu = () => {
    if (screen === "play" && !reveal) pausedLeft.current = Math.max(0, (deadline.current - Date.now()) / 1000);
    else pausedLeft.current = -1;
    inputRef.current?.blur();
    setRow(0);
    setHelp(false);
    setConfirmQuit(false);
    setMenu(true);
    beep(400, 300, 0.08, "square", 0.06);
  };
  const closeMenu = () => {
    if (pausedLeft.current >= 0) {
      deadline.current = Date.now() + pausedLeft.current * 1000; // the clock carries on where it stopped
      setLeft(pausedLeft.current);
    }
    pausedLeft.current = -1;
    setMenu(false);
    beep(300, 400, 0.08, "square", 0.06);
    if (screen === "play" && !reveal) window.setTimeout(() => inputRef.current?.focus(), 30);
  };
  // quitting: a daily dive ends right there (the prompts you didn't get to count as 0 m, so it stays fair),
  // a practice dive just goes back to the start
  const quitDive = () => {
    setMenu(false);
    pausedLeft.current = -1;
    nextRef.current = null;
    setCanGo(false);
    setReveal(null);
    if (practice) {
      setScreen("intro");
      return;
    }
    const all = [...slots];
    while (all.length < PER_DAY) all.push({ answer: null, tier: -1, depth: 0 });
    setSlots(all);
    finish(all, false, dive);
  };
  type Row = { label: string; value?: string; act: () => void; side?: (d: number) => void };
  const rows: Row[] = [
    { label: "RESUME", act: closeMenu },
    { label: "SOUND", value: soundOn ? "ON" : "OFF", act: toggleSound, side: () => toggleSound() },
    {
      label: "VOLUME",
      value: `${"■".repeat(Math.round(level * 10))}${"□".repeat(10 - Math.round(level * 10))}`,
      act: () => setVolume(level >= 1 ? 0 : level + 0.1),
      side: (d) => setVolume(level + d * 0.1),
    },
    { label: "SPELL HELP", value: opts.spellHelp ? "ON" : "OFF", act: () => setOpt("spellHelp"), side: () => setOpt("spellHelp") },
    { label: "CLOCK BEEPS", value: opts.clockBeeps ? "ON" : "OFF", act: () => setOpt("clockBeeps"), side: () => setOpt("clockBeeps") },
    { label: "BIG TEXT", value: opts.bigText ? "ON" : "OFF", act: () => setOpt("bigText"), side: () => setOpt("bigText") },
    { label: "VIBRATION", value: opts.vibration ? "ON" : "OFF", act: () => setOpt("vibration"), side: () => setOpt("vibration") },
    { label: "MUSIC", value: opts.music ? "ON" : "OFF", act: () => setOpt("music"), side: () => setOpt("music") },
    { label: "HOW TO PLAY", act: () => setHelp((h) => !h) },
    ...(screen === "play" ? [] : [
          {
            label: shopName,
            act: () => {
              setMenu(false);
              setShop(true);
            },
          },
        ]),
  ];
  if (screen === "play")
    rows.push({
      label: practice ? "QUIT PRACTICE" : confirmQuit ? "SURE? ENDS TODAY'S DIVE" : "END DIVE",
      act: () => (practice || confirmQuit ? quitDive() : setConfirmQuit(true)),
    });
  rows.push({
    label: "← BACK TO GAMES",
    act: () => {
      try {
        sessionStorage.setItem("pinkmane-open-games", "1");
      } catch {}
      window.location.href = "/";
    },
  });
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const rowRef = useRef(row);
  rowRef.current = row;
  // ESC opens / closes it. While it's open it takes every key first (so typing doesn't carry on behind it):
  // UP / DOWN pick, ENTER / SPACE press, LEFT / RIGHT change a setting
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && answersOn) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setAnswersOn(false);
        return;
      }
      if (e.key === "Escape" && shop) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setShop(false);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (menu) closeMenu();
        else openMenu();
        return;
      }
      if (!menu) return;
      e.stopImmediatePropagation();
      const list = rowsRef.current, r = Math.min(rowRef.current, list.length - 1);
      if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        setRow((r + 1) % list.length);
        setConfirmQuit(false);
        beep(600, 600, 0.03, "square", 0.04);
      } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        setRow((r - 1 + list.length) % list.length);
        setConfirmQuit(false);
        beep(600, 600, 0.03, "square", 0.04);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "a" || e.key === "d" || e.key === "A" || e.key === "D") {
        e.preventDefault();
        list[r].side?.(e.key === "ArrowLeft" || e.key === "a" || e.key === "A" ? -1 : 1);
        beep(700, 700, 0.03, "square", 0.04);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        list[r].act();
        beep(800, 800, 0.04, "square", 0.05);
      }
    };
    window.addEventListener("keydown", key, { capture: true });
    return () => window.removeEventListener("keydown", key, { capture: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu, shop, answersOn, screen, reveal, practice, slots, dive, beep]);

  // ---------------- THE SUB SHOP
  const ownsCount = (list: string[]) => list.filter((id) => SKINS.some((k) => k.id === id && k.price > 0) || GEAR.some((g) => g.id === id && g.price > 0)).length;
  const buyGear = (g: Gear) => {
    const has = g.price === 0 || owned.includes(g.id);
    if (!has && leaves < g.price) {
      beep(160, 110, 0.15, "square", 0.06);
      return;
    }
    let list = owned;
    if (!has) {
      const left = leaves - g.price;
      list = [...owned, g.id];
      setLeaves(left);
      setOwned(list);
      try {
        localStorage.setItem(LEAVES_KEY, String(left));
        localStorage.setItem(OWNED_KEY, JSON.stringify(list));
      } catch {}
      [523, 784, 1046].forEach((f, i) => beep(f, f, 0.1, "square", 0.08, i * 0.08));
      if (ownsCount(list) >= 6) giveBadges(["collector"]);
    } else beep(700, 900, 0.08, "square", 0.06);
    const on = { ...gear, [g.kind]: g.id };
    setGear(on);
    try {
      localStorage.setItem(GEAR_KEY, JSON.stringify(on));
    } catch {}
  };
  const buySkin = (k: Skin) => {
    if (owned.includes(k.id)) {
      setSkinId(k.id);
      try {
        localStorage.setItem(SKIN_KEY, k.id);
      } catch {}
      beep(700, 900, 0.08, "square", 0.06);
      return;
    }
    if (leaves < k.price) {
      beep(160, 110, 0.15, "square", 0.06);
      return;
    }
    const left = leaves - k.price;
    const now = [...owned, k.id];
    setLeaves(left);
    setOwned(now);
    setSkinId(k.id);
    try {
      localStorage.setItem(LEAVES_KEY, String(left));
      localStorage.setItem(OWNED_KEY, JSON.stringify(now));
      localStorage.setItem(SKIN_KEY, k.id);
    } catch {}
    [523, 784, 1046].forEach((f, i) => beep(f, f, 0.1, "square", 0.08, i * 0.08));
    if (ownsCount(now) >= 6) giveBadges(["collector"]);
  };

  // ---------------- CHALLENGE A FRIEND: a link with your depth in it. Your friend plays the same daily dive, sees
  // your soul in the sea where you ended, and at the end finds out who went deeper.
  const challengeFriend = async () => {
    if (!result) return;
    const name = named?.name || myName.toUpperCase().slice(0, 12) || "A FRIEND";
    const data = JSON.stringify({ n: name, d: result.dive, t: result.total, p: result.slots.map((x) => x.depth) });
    const code = btoa(unescape(encodeURIComponent(data))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const url = `${window.location.origin}/games/pink-dive?vs=${code}`;
    const text = `I dove ${metres(result.total)} on PINK DIVE #${result.dive}. Can you go deeper?`;
    try {
      if (navigator.share) {
        await navigator.share({ text, url });
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setChallengeMsg("CHALLENGE LINK COPIED - SEND IT TO A FRIEND");
    } catch {
      setChallengeMsg(url);
    }
  };

  // ---------------- MUSIC: the zone's PINKMANE track, muffled by the depth (a low-pass filter), sonar pings deep down
  type Music = { ctx: AudioContext; master: GainNode; filter: BiquadFilterNode; echo: DelayNode; cur: { el: HTMLAudioElement; g: GainNode } | null; zone: number };
  const musicRef = useRef<Music | null>(null);
  function startMusic() {
    if (musicRef.current) {
      void musicRef.current.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 16000;
      filter.Q.value = 0.8;
      filter.connect(master);
      // the sonar's echo
      const echo = ctx.createDelay(1);
      echo.delayTime.value = 0.42;
      const fb = ctx.createGain();
      fb.gain.value = 0.35;
      echo.connect(fb);
      fb.connect(echo);
      echo.connect(master);
      master.connect(ctx.destination);
      musicRef.current = { ctx, master, filter, echo, cur: null, zone: -1 };
    } catch {}
  }

  // ---------------- SHARE TO INSTAGRAM: a story-sized picture (1080 x 1920) of the sea right now (your sub and the souls
  // around it) with your score on top. On a phone it opens the share menu (pick Instagram), on a computer it downloads.
  const storyPicture = async (): Promise<Blob | null> => {
    if (!result) return null;
    try {
      await document.fonts?.ready;
    } catch {}
    const cv = document.createElement("canvas");
    cv.width = 1080;
    cv.height = 1920;
    const g = cv.getContext("2d");
    if (!g) return null;
    g.imageSmoothingEnabled = false;
    g.fillStyle = INK;
    g.fillRect(0, 0, 1080, 1920);
    const sea = document.querySelector(".pd-sea") as HTMLCanvasElement | null;
    if (sea && sea.width) {
      // the sea around your sub: a tall slice of it, with your sub in the lower part of the picture (below the card)
      const sc = 1920 / sea.height; // the sea's full height fills the picture
      const cw = 1080 / sc; // how wide a slice that is
      const subX = Number(sea.dataset.subx) || sea.width / 2, subY = Number(sea.dataset.suby) || sea.height / 2;
      const srcX = Math.max(0, Math.min(sea.width - cw, subX - cw * 0.35));
      const dy = 1420 - subY * sc;
      g.drawImage(sea, srcX, 0, cw, sea.height, 0, dy, 1080, sea.height * sc);
      if (dy > 0) g.drawImage(sea, srcX, 0, cw, 1, 0, 0, 1080, dy + 1); // above it: the top of the sea, stretched
      if (dy < 0) g.drawImage(sea, srcX, sea.height - 1, cw, 1, 0, dy + sea.height * sc - 1, 1080, -dy + 2);
    }
    const fam = pixelFont;
    const text = (t: string, x: number, y: number, size: number, col: string, align: CanvasTextAlign = "center") => {
      g.font = `${size}px ${fam}`;
      g.textAlign = align;
      g.fillStyle = "#000";
      g.fillText(t, x + size / 8, y + size / 8);
      g.fillStyle = col;
      g.fillText(t, x, y);
    };
    // the card
    g.fillStyle = "rgba(11, 6, 20, 0.84)";
    g.fillRect(90, 170, 900, 760);
    g.fillStyle = PINK;
    g.fillRect(90, 170, 900, 10);
    g.fillRect(90, 920, 900, 10);
    g.fillRect(90, 170, 10, 760);
    g.fillRect(980, 170, 10, 760);
    text("PINK DIVE", 540, 300, 84, PINK);
    text(replay ? `REPLAY OF DIVE #${result.dive}` : `DAILY DIVE #${result.dive}`, 540, 380, 30, "#9fe8ff");
    text(metres(result.total), 540, 540, 92, "#ffffff");
    const b = BANDS[bandOf(result.total)];
    text(b.name, 540, 630, 40, TIERS[bandOf(result.total)].color);
    // the 7 squares (how rare each answer was)
    result.slots.forEach((sl, i) => {
      g.fillStyle = sl.tier >= 0 ? TIERS[sl.tier].color : "#3a2a4a";
      g.fillRect(540 - 7 * 50 + i * 100 + 10, 690, 80, 80);
    });
    if (!practice && result.better !== null && result.players > 1) text(`DEEPER THAN ${result.better}% OF TODAY'S DIVERS`, 540, 850, 26, "#ffd84a");
    else text("HOW DEEP CAN YOU GO?", 540, 850, 28, "#ffd84a");
    text("pinkmane.site/games/pink-dive", 540, 1830, 34, "#ffe6f7");
    return await new Promise((res) => cv.toBlob((bl) => res(bl), "image/png"));
  };
  const shareStory = async () => {
    if (!result) return;
    setShareMsg("MAKING YOUR PICTURE...");
    const blob = await storyPicture();
    if (!blob) {
      setShareMsg("COULDN'T MAKE THE PICTURE");
      return;
    }
    const file = new File([blob], `pink-dive-${result.dive}.png`, { type: "image/png" });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text: "pinkmane.site/games/pink-dive" });
        setShareMsg("");
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") {
        setShareMsg("");
        return;
      }
    }
    // no share menu here (a computer): download it instead
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    setShareMsg("SAVED! POST IT ON YOUR INSTAGRAM STORY");
  };

  const shareText = () => {
    if (!result) return "";
    const squares = result.slots.map((s) => ["⬛", "⬜", "🟦", "🟥", "🟪", "🟨"][s.tier + 1]).join("");
    return `PINK DIVE #${result.dive}\n${metres(result.total)} · ${BANDS[bandOf(result.total)].name}\n${squares}\npinkmane.site/games/pink-dive`;
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {}
  };
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ text: shareText() });
      else await copy();
    } catch {}
  };

  const p = prompts[at];
  const band = result ? bandOf(result.total) : 0;
  // where the camera is: the depth so far while playing, your total on the results, the surface on the first screen
  const camDepth = screen === "duel" ? (duelView?.me?.total ?? 0) : screen === "intro" ? 0 : screen === "play" ? total : (result?.total ?? 0);
  // the souls: each other diver's ghost floats where their dive ended
  const ghostSubs: GhostSub[] = screen === "duel" ? (duelView?.rival ? [{ name: `VS ${duelView.rival.name}`, depth: duelView.rival.total }] : []) : [
    ...(ghostsOn && board && screen !== "intro" ? board.ghosts.map((g) => ({ name: g.name, depth: g.depths.slice(0, PER_DAY).reduce((a, b) => a + b, 0) })) : []),
    // (the friend who challenged you, on today's dive: their soul waits where they ended)
    ...(challenge && ghostsOn && screen !== "intro" && challenge.dive === dive ? [{ name: `VS ${challenge.name}`, depth: challenge.depths.reduce((a, b) => a + b, 0) }] : []),
  ];

  return (
    <div className={`pd-root ${opts.bigText ? "pd-bigtext" : ""}`} style={{ fontFamily: pixelFont }}>
      <BackToWorld font={pixelFont} />
      {mine ? (
        <Mine depth={camDepth} font={pixelFont} ghosts={ghostSubs} skin={skinId === "custom" || MINER_SKINS.includes(skinId) ? mySkin : SKINS[0]} vibe={opts.vibration} />
      ) : (
        <Sea depth={camDepth} font={pixelFont} ghosts={ghostSubs} skin={mySkin} vibe={opts.vibration} gear={gear} onSee={() => giveBadges(["leviathan"])} />
      )}
      {musicOn && nowPlaying && (
        <a className="pd-np" href={SOUNDCLOUD} target="_blank" rel="noreferrer">
          ♪ {nowPlaying.toUpperCase()} · PINKMANE
        </a>
      )}

      <Link
        href="/"
        className="pd-back"
        onClick={() => {
          try {
            sessionStorage.setItem("pinkmane-open-games", "1");
          } catch {}
        }}
      >
        ← GAMES
      </Link>
      {/* FULL SCREEN, next to it (it shines and blinks for a few seconds when you arrive) */}
      <FullscreenBlinkButton className="pd-back pd-full" />
      <button className="pd-sound" onClick={() => (menu ? closeMenu() : openMenu())} aria-label="Menu and settings">
        {menu ? "✕ CLOSE" : "☰ MENU · ESC"}
      </button>

      {menu && (
        <div className="pd-menu-wrap" onClick={(e) => e.target === e.currentTarget && closeMenu()}>
          <div className="pd-panel pd-menu" role="dialog" aria-label="Menu">
            <h2 className="pd-menu-title">{screen === "play" ? "PAUSED" : "MENU"}</h2>
            {screen === "play" && pausedLeft.current >= 0 && <div className="pd-menu-sub">the clock is stopped · 0:{String(Math.ceil(pausedLeft.current)).padStart(2, "0")} left</div>}
            <div className="pd-menu-list">
              {rows.map((r, i) => (
                <button
                  key={r.label}
                  className={`pd-menu-row ${i === row ? "pd-menu-on" : ""} ${r.label.startsWith("SURE") ? "pd-menu-warn" : ""}`}
                  onMouseEnter={() => setRow(i)}
                  onClick={(e) => {
                    setRow(i);
                    // a click on the ◀ value ▶ part: its left half turns it down, its right half up (like the arrow keys).
                    // A click anywhere else on the row presses it, as before.
                    const val = r.side ? e.currentTarget.querySelector(".pd-menu-val") : null;
                    const box = val?.getBoundingClientRect();
                    if (r.side && box && e.clientX >= box.left - 6) r.side(e.clientX < box.left + box.width / 2 ? -1 : 1);
                    else r.act();
                  }}
                >
                  <span>{i === row ? "▶ " : ""}{r.label}</span>
                  {r.value !== undefined && <span className="pd-menu-val">{r.side ? "◀ " : ""}{r.value}{r.side ? " ▶" : ""}</span>}
                </button>
              ))}
            </div>
            {help && (
              <div className="pd-menu-help">
                7 prompts a day, the same for everyone. You get {SECONDS} seconds for each one.
                <br />
                Type an answer that fits: the RARER it is, the DEEPER your sub sinks.
                <br />
                Typo? It still counts if it&apos;s close, and SPELL HELP offers the nearest answers to tap.
                <br />
                Practice dives don&apos;t count. A new daily dive comes at midnight (UTC).
              </div>
            )}
            <div className="pd-menu-keys">↑ ↓ PICK · ← → CHANGE · ENTER PRESS · ESC BACK</div>
          </div>
        </div>
      )}

      {answersOn && screen === "results" && result && (
        <Answers prompts={prompts} mine={result.slots} dive={(!practice || replay) && result.dive === diveNumber() ? result.dive : null} device={deviceId()} onClose={closeAnswers} />
      )}
      {answersOn && screen === "duel" && duel && duelView && (
        <Answers
          prompts={duel.prompts.map((q) => PROMPTS.find((x) => x.id === q.id)).filter((x): x is Prompt => !!x)}
          mine={duel.prompts.map((_, i) => ({ answer: duelView.me?.rounds[i]?.a ?? null, tier: duelView.me?.rounds[i]?.done ? duelView.me.rounds[i].t : -1 }))}
          dive={null}
          device=""
          onClose={closeAnswers}
        />
      )}
      {shop && (
        <div className="pd-menu-wrap" onClick={(e) => e.target === e.currentTarget && setShop(false)}>
          <div className="pd-panel pd-menu pd-shop" role="dialog" aria-label={mine ? "Miner shop" : "Sub shop"}>
            <h2 className="pd-menu-title">{shopName}</h2>
            <div className="pd-menu-sub">
              <Leaf /> {leaves} WEED LEAVES · every daily dive pays 5, +1 for every 100 m
            </div>
            <div className="pd-shop-tabs">
              {(
                [
                  ["subs", mine ? "MINERS" : "SUBS"],
                  ["trail", "TRAILS"],
                  ["light", "LIGHTS"],
                  ["top", "TOPPERS"],
                  ["badges", `BADGES ${badges.length}/${BADGES.length}`],
                ] as const
              )
                .filter(([id]) => !mine || id === "subs" || id === "badges")
                .map(([id, label]) => (
                <button key={id} className={`pd-shop-tab ${tabNow === id ? "pd-shop-tab-on" : ""}`} onClick={() => setShopTab(id)}>
                  {label}
                </button>
              ))}
            </div>
            {tabNow === "badges" && (
              <div className="pd-badge-grid">
                {BADGES.map((b) => {
                  const has = badges.includes(b.id);
                  return (
                    <div key={b.id} className={`pd-badge ${has ? "pd-badge-has" : ""}`}>
                      <span className="pd-badge-icon">{has ? b.icon : "?"}</span>
                      <span className="pd-shop-name">{b.name}</span>
                      <span className="pd-badge-how">{b.how}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {(tabNow === "trail" || tabNow === "light" || tabNow === "top") && (
              <div className="pd-shop-grid">
                {GEAR.filter((g) => g.kind === shopTab).map((g) => {
                  const has = g.price === 0 || owned.includes(g.id), on = gear[g.kind] === g.id, can = leaves >= g.price;
                  return (
                    <button key={g.id} className={`pd-shop-item ${on ? "pd-shop-on" : ""}`} onClick={() => buyGear(g)} disabled={!has && !can}>
                      <span className="pd-gear-icon">{g.kind === "trail" ? "≋" : g.kind === "light" ? "◐" : "♛"}</span>
                      <span className="pd-shop-name">{g.name}</span>
                      <span className="pd-shop-price">
                        {on ? "ON" : has ? "USE" : (
                          <>
                            <Leaf size={10} /> {g.price}
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {tabNow === "subs" && painting && customOpen && (
              <div className="pd-paint">
                <div className="pd-paint-top">
                  <SubPic miner={mine} skin={customSkin(custom)} w={120} />
                  <div className="pd-paint-parts">
                    {(
                      [
                        ["hull", "HULL"],
                        ["prop", "PROPELLER"],
                      ] as const
                    ).map(([id, label]) => (
                      <button key={id} className={`pd-shop-tab ${paintPart === id ? "pd-shop-tab-on" : ""}`} onClick={() => setPaintPart(id)}>
                        <span className="pd-paint-dot" style={{ background: custom[id] }} /> {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="pd-paint-pick">
                  <ColorWheel value={custom[paintPart]} onPick={(hex) => paintCustom(paintPart, hex)} />
                  <div className="pd-paint-swatches">
                    {PAINT_SWATCHES.map((hex) => (
                      <button key={hex} className={`pd-paint-swatch ${custom[paintPart] === hex ? "pd-paint-swatch-on" : ""}`} style={{ background: hex }} onClick={() => paintCustom(paintPart, hex)} aria-label={`Colour ${hex}`} />
                    ))}
                  </div>
                </div>
                <button className="pd-btn" onClick={() => setPainting(false)}>
                  DONE PAINTING
                </button>
              </div>
            )}
            {tabNow === "subs" && !(painting && customOpen) && (
            <div className="pd-shop-grid">
              <button className={`pd-shop-item pd-shop-custom ${skinId === "custom" ? "pd-shop-on" : ""}`} onClick={() => (customOpen ? wearCustom() : beep(160, 110, 0.15, "square", 0.06))}>
                {customOpen ? <SubPic miner={mine} skin={customSkin(custom)} /> : <span className="pd-gear-icon">♛</span>}
                <span className="pd-shop-name">{mine ? "CUSTOM MINER" : "CUSTOM SUB"}</span>
                <span className="pd-shop-price">{customOpen ? (skinId === "custom" ? "ON · PAINT" : "USE · PAINT") : `WIN THE WEEK ${week ? Math.min(week.wins, week.need) : 0}/${week?.need ?? 3}`}</span>
              </button>
              {SKINS.filter((k) => !mine || MINER_SKINS.includes(k.id)).map((k) => {
                const has = owned.includes(k.id), on = skinId === k.id, can = leaves >= k.price;
                return (
                  <button key={k.id} className={`pd-shop-item ${on ? "pd-shop-on" : ""}`} onClick={() => buySkin(k)} disabled={!has && !can}>
                    <SubPic miner={mine} skin={k} />
                    <span className="pd-shop-name">{mine ? k.name.replace("SUB", "MINER") : k.name}</span>
                    <span className="pd-shop-price">
                      {on ? "ON" : has ? "USE" : (
                        <>
                          <Leaf size={10} /> {k.price}
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            )}
            <button className="pd-btn" style={{ marginTop: 14 }} onClick={() => setShop(false)}>
              BACK
            </button>
          </div>
        </div>
      )}

      {screen === "intro" && (
        <div className="pd-panel pd-intro">
          <h1 className="pd-title">{mine ? "PINK MINE" : "PINK DIVE"}</h1>
          <div className="pd-sub">{mine ? "THE DAILY DIG" : "THE DAILY DIVE"} · #{dive}</div>
          {testDive > 0 && <div className="pd-sub" style={{ color: "#ffd84a" }}>TEST MODE · DIVE #{testDive} · NOTHING IS SAVED</div>}
          <p className="pd-how">
            7 prompts · {SECONDS} seconds each
            <br />
            {mine ? "the rarer your answer, the deeper you dig" : "the rarer your answer, the deeper you sink"}
          </p>
          {isMusicFriday(dive) && <div className="pd-banner pd-banner-friday">🎧 MUSIC FRIDAY · ALL MUSIC QUESTIONS · DOUBLE LEAVES</div>}
          {challenge && (
            <div className="pd-banner pd-banner-vs">
              {challenge.dive === dive
                ? `⚔ ${challenge.name} DOVE ${metres(challenge.total)} TODAY · CAN YOU GO DEEPER?`
                : `⚔ ${challenge.name}'S CHALLENGE WAS FOR DIVE #${challenge.dive} · TODAY'S DIVE IS A NEW ONE`}
            </div>
          )}
          <button className="pd-btn pd-big" onClick={() => begin(false)}>
            {mine ? "DIG" : "DIVE"}
          </button>
          <div>
            <button className="pd-btn pd-duel-btn" onClick={() => openDuel()}>
              ⚔ HEAD TO HEAD
            </button>
          </div>
          <div className="pd-shop-row">
            {streak > 0 && <span className="pd-streak">🔥 {streak} DAY{streak > 1 ? "S" : ""}</span>}
            <span className="pd-leaves">
              <Leaf /> {leaves}
            </span>
            <button className="pd-btn pd-shop-btn" onClick={() => setShop(true)}>
              {shopName}
            </button>
          </div>
          <div className="pd-tiers">
            {TIERS.map((t) => (
              <span key={t.name} style={{ color: t.color }}>
                {t.name} {t.depth}
              </span>
            ))}
          </div>
        </div>
      )}

      {screen === "duel" && !menu && !duel && (
        <div className="pd-panel pd-intro pd-duel">
          <h2 className="pd-menu-title">⚔ HEAD TO HEAD</h2>
          <p className="pd-how">
            you against a friend · the same {DUEL.rounds} prompts · {DUEL.seconds} seconds each
            <br />
            you watch each other&apos;s sub sink · the deepest wins
          </p>
          <input
            className="pd-input pd-duel-name"
            value={myName}
            onChange={(e) => {
              setMyName(e.target.value.toUpperCase().slice(0, 12));
              setDuelMsg("");
            }}
            placeholder="YOUR NAME"
            maxLength={12}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-label="Your name"
          />
          <button className="pd-btn pd-big" onClick={() => void duelStart("make")} disabled={duelBusy}>
            MAKE A ROOM
          </button>
          <div className="pd-duel-or">OR JOIN A FRIEND&apos;S ROOM</div>
          <form
            className="pd-form pd-duel-join"
            onSubmit={(e) => {
              e.preventDefault();
              void duelStart("join");
            }}
          >
            <input
              className="pd-input"
              value={duelCode}
              onChange={(e) => {
                setDuelCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4));
                setDuelMsg("");
              }}
              placeholder="CODE"
              maxLength={4}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-label="Room code, 4 letters"
            />
            <button className="pd-btn" type="submit" disabled={duelBusy}>
              JOIN
            </button>
          </form>
          {duelMsg && <div className="pd-note pd-bad">{duelMsg}</div>}
          <button className="pd-btn" style={{ marginTop: 14 }} onClick={() => setScreen("intro")}>
            BACK
          </button>
        </div>
      )}
      {screen === "duel" && !menu && duel && duelView && (
        <div className="pd-panel pd-play pd-duel">
          {duelView.phase === "wait" && (
            <>
              <div className="pd-top">
                <span>⚔ HEAD TO HEAD</span>
                <span>WAITING FOR YOUR FRIEND</span>
              </div>
              <div className="pd-duel-codelabel">YOUR ROOM CODE</div>
              <div className="pd-duel-code">{duel.code}</div>
              <p className="pd-how">tell your friend the code, or send them the link · it starts the moment they join</p>
              <button className="pd-btn" onClick={duelLink}>
                COPY THE LINK
              </button>
              {duelMsg && <div className="pd-note">{duelMsg}</div>}
            </>
          )}
          {duelView.phase === "count" && (
            <>
              <div className="pd-top">
                <span>⚔ {duelView.me?.name}</span>
                <span>VS {duelView.rival?.name}</span>
              </div>
              <div className="pd-duel-codelabel">{duel.round > 0 ? "REMATCH · " : ""}GET READY</div>
              <div className="pd-duel-code">{duelView.countdown}</div>
            </>
          )}
          {duelView.phase === "play" &&
            (() => {
              const i = duelView.idx, q = duel.prompts[i], mine = duelView.me?.rounds[i], theirs = duelView.rival?.rounds[i];
              const over = duelView.now >= duel.ends[i];
              return (
                <>
                  <div className="pd-top">
                    <span>
                      {i + 1}/{DUEL.rounds} · {q?.cat}
                    </span>
                    <span className="pd-depth">{metres(duelView.me?.total ?? 0)}</span>
                  </div>
                  <div className={`pd-clock ${!over && duelView.left <= 5 ? "pd-clock-low" : ""}`}>{over ? "NEXT UP..." : `0:${String(Math.ceil(duelView.left)).padStart(2, "0")}`}</div>
                  <div className="pd-bar" aria-hidden="true">
                    <div className={`pd-bar-in ${duelView.left <= 5 ? "pd-low" : ""}`} style={{ width: `${over ? 0 : (duelView.left / DUEL.seconds) * 100}%` }} />
                  </div>
                  <h2 className="pd-q">{q?.q}</h2>
                  {duelView.open ? (
                    <form
                      className="pd-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void duelAnswer();
                      }}
                    >
                      <input
                        ref={duelInput}
                        className="pd-input"
                        value={duelTyped}
                        onChange={(e) => {
                          setDuelTyped(e.target.value);
                          setDuelNote("");
                        }}
                        placeholder="TYPE YOUR ANSWER"
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        maxLength={40}
                        enterKeyHint="go"
                        aria-label={q?.q}
                      />
                      <button className="pd-btn" type="submit" disabled={duelBusy}>
                        OK
                      </button>
                    </form>
                  ) : mine?.done ? (
                    <div className="pd-reveal" style={{ borderColor: TIERS[mine.t]?.color, color: TIERS[mine.t]?.color }}>
                      <div className="pd-reveal-a">{mine.a}</div>
                      <div>
                        {TIERS[mine.t]?.name} · -{mine.d * 10} m
                      </div>
                    </div>
                  ) : (
                    <div className="pd-reveal pd-miss">NO ANSWER · 0 m</div>
                  )}
                  <div className={`pd-note ${duelNote ? "pd-bad" : ""}`}>{duelNote || (duelView.open ? "ONE ANSWER COUNTS" : "")}</div>
                  <div className="pd-duel-rival">
                    <span>
                      VS {duelView.rival?.name} · {metres(duelView.rival?.total ?? 0)}
                    </span>
                    <span>
                      {theirs?.done ? (theirs.a ? `${theirs.a} · -${theirs.d * 10} m` : "HAS ANSWERED ✓") : over ? "NO ANSWER" : "STILL THINKING..."}
                    </span>
                  </div>
                </>
              );
            })()}
          {duelView.phase === "done" &&
            (() => {
              const a = duelView.me?.total ?? 0, b = duelView.rival?.total ?? 0;
              return (
                <>
                  <div className="pd-top">
                    <span>⚔ HEAD TO HEAD</span>
                    <span>ROOM {duel.code}</span>
                  </div>
                  <div className="pd-duel-codelabel" style={{ color: a > b ? "#ffd84a" : a < b ? "#ff8ea0" : "#9fe8ff" }}>
                    {a > b ? "♛ YOU WIN" : a < b ? `${duelView.rival?.name} WINS` : "A DRAW"}
                  </div>
                  <div className="pd-duel-score">
                    <span>
                      {duelView.me?.name}
                      <b>{metres(a)}</b>
                    </span>
                    <span>
                      {duelView.rival?.name}
                      <b>{metres(b)}</b>
                    </span>
                  </div>
                  <div className="pd-duel-table">
                    {duel.prompts.map((q, i) => {
                      const m = duelView.me?.rounds[i], r = duelView.rival?.rounds[i];
                      return (
                        <div key={q.id} className="pd-duel-row">
                          <div className="pd-duel-q">{q.q}</div>
                          <div className="pd-duel-as">
                            <span style={{ color: m?.done ? TIERS[m.t]?.color : undefined }}>{m?.done ? `${m.a} · ${m.d}` : "-"}</span>
                            <span style={{ color: r?.done ? TIERS[r.t]?.color : undefined }}>{r?.done ? `${r.a ?? "?"} · ${r.d}` : "-"}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <button className="pd-btn pd-rare-btn" onClick={() => setAnswersOn(true)}>
                    ★ SEE THE ONE IN A MILLION ANSWERS
                  </button>
                  <button className="pd-btn pd-big" onClick={() => void duelCall("again", { code: duel.code })}>
                    REMATCH
                  </button>
                </>
              );
            })()}
          <div>
            <button
              className="pd-btn"
              style={{ marginTop: 14 }}
              onClick={() => {
                setDuel(null);
                setDuelMsg("");
                setScreen("intro");
              }}
            >
              LEAVE
            </button>
          </div>
        </div>
      )}

      {screen === "play" && p && !menu && (
        <div className="pd-panel pd-play">
          <div className="pd-top">
            <span>
              {at + 1}/{PER_DAY} · {p.cat}
              {replay ? " · REPLAY" : testDive && practice ? ` · TEST #${dive}` : practice ? " · PRACTICE" : ""}
            </span>
            <span className="pd-depth">{metres(total)}</span>
          </div>
          <div className={`pd-clock ${left <= 5 ? "pd-clock-low" : ""}`} aria-label={`${Math.ceil(left)} seconds left`}>
            0:{String(Math.ceil(left)).padStart(2, "0")}
          </div>
          <div className="pd-bar" aria-hidden="true">
            <div className={`pd-bar-in ${left <= 5 ? "pd-low" : ""}`} style={{ width: `${(left / SECONDS) * 100}%` }} />
          </div>
          <h2 className="pd-q">{p.q}</h2>
          {reveal ? (
            reveal === "none" ? (
              <div className="pd-reveal pd-miss" onClick={goOn}>
                NO ANSWER · 0 m
              </div>
            ) : (
              <div className="pd-reveal" onClick={goOn} style={{ borderColor: TIERS[reveal.tier].color, color: TIERS[reveal.tier].color }}>
                <div className="pd-reveal-a">{reveal.answer}</div>
                <div>
                  {TIERS[reveal.tier].name} · -{reveal.depth * 10} m
                </div>
              </div>
            )
          ) : (
            <form
              className="pd-form"
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <input
                ref={inputRef}
                className="pd-input"
                value={typed}
                onChange={(e) => {
                  setTyped(e.target.value);
                  if (sugg.length || note) {
                    setSugg([]);
                    setNote(null);
                  }
                }}
                placeholder="TYPE YOUR ANSWER"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                maxLength={40}
                enterKeyHint="go"
                aria-label={p.q}
              />
              <button className="pd-btn" type="submit">
                OK
              </button>
            </form>
          )}
          <div className={`pd-note ${note?.bad ? "pd-bad" : ""}`}>{note ? note.text : reveal ? "" : "ONE ANSWER COUNTS"}</div>
          {reveal && canGo && (
            <button className="pd-btn pd-next-btn" onClick={goOn}>
              {at + 1 >= PER_DAY ? "SEE HOW DEEP ▶" : "DIVE ON ▶"}
              <span className="pd-next-hint">or just start typing</span>
            </button>
          )}
          {!reveal && sugg.length > 0 && (
            <div className="pd-sugg">
              {sugg.map((h) => (
                <button key={h.answer} className="pd-btn pd-sugg-btn" onClick={() => lock(h)}>
                  {h.answer}?
                </button>
              ))}
            </div>
          )}
          {!reveal && (
            <button className="pd-skip" onClick={() => lock(null)}>
              SKIP
            </button>
          )}
        </div>
      )}

      {screen === "results" && result && (
        <div className="pd-panel pd-results">
          <div className="pd-top">
            <span>
              {replay
                ? `REPLAY OF DIVE #${result.dive} (DOESN'T COUNT)`
                : testDive && practice
                  ? `TEST OF DIVE #${result.dive} (DOESN'T COUNT)`
                  : practice
                    ? "PRACTICE DIVE"
                    : `DIVE #${result.dive} COMPLETE`}
            </span>
            <span>{practice || !result.live ? "" : `${result.players} DIVER${result.players === 1 ? "" : "S"} TODAY`}</span>
          </div>
          <div className="pd-score">
            {result.total}
            <span className="pd-score-m">{metres(result.total)}</span>
          </div>
          <div className="pd-band" style={{ color: TIERS[band].color }}>
            {BANDS[band].name}. <span>{BANDS[band].line}</span>
          </div>
          <button className="pd-btn pd-rare-btn" onClick={() => setAnswersOn(true)}>
            ★ SEE THE ONE IN A MILLION ANSWERS
          </button>

          {!practice && result.live && result.players > 1 && (
            <>
              <Curve hist={result.hist} mine={result.total} />
              {result.better !== null && <div className="pd-better">DEEPER THAN {result.better}% OF TODAY&apos;S DIVERS</div>}
            </>
          )}
          {!practice && result.live && result.players <= 1 && <div className="pd-better">YOU&apos;RE THE FIRST DIVER TODAY</div>}
          {!practice && !result.live && <div className="pd-wait">{result.off ? "today's divers aren't reachable right now: these are your own depths" : "checking today's divers..."}</div>}

          {!practice && result.live && week && (
            <div className="pd-board pd-week">
              <div className="pd-board-title">
                THIS WEEK&apos;S DEEPEST · {week.daysLeft === 0 ? "LAST DAY" : `${week.daysLeft} ${week.daysLeft === 1 ? "DAY" : "DAYS"} LEFT`}
              </div>
              {week.top.length > 0 ? (
                week.top.map((e, i) => (
                  <div key={e.name} className={`pd-board-row ${named && e.name === named.name ? "pd-board-me" : ""}`}>
                    <span className="pd-board-rank" style={{ color: i < 3 ? ["#ffd84a", "#d8dce8", "#e0a060"][i] : undefined }}>
                      {i + 1}.
                    </span>
                    <span className="pd-board-name">{e.name}</span>
                    <span>{metres(e.score)}</span>
                  </div>
                ))
              ) : (
                <div className="pd-board-empty">NOBODY YET THIS WEEK - PUT YOUR NAME ON TODAY&apos;S BOARD</div>
              )}
              <div className="pd-week-how">every day you put your name on today&apos;s board, that dive is added to your week (monday to sunday)</div>
              {week.last && <div className="pd-board-you">♛ LAST WEEK&apos;S WINNER: {week.last.name} · {metres(week.last.score)}</div>}
              <div className="pd-week-wins">
                {customOpen ? (mine ? "CUSTOM MINER UNLOCKED: PAINT IT IN THE MINER SHOP" : "CUSTOM SUB UNLOCKED: PAINT IT IN THE SUB SHOP") : `YOUR WEEKLY WINS: ${Math.min(week.wins, week.need)}/${week.need} · ${week.need} WINS UNLOCK THE CUSTOM SUB`}
              </div>
            </div>
          )}
          {!practice && result.live && (
            <div className="pd-board">
              <div className="pd-board-title">TODAY&apos;S DEEPEST DIVERS</div>
              {board && board.top.length > 0 ? (
                board.top.map((e, i) => (
                  <div key={e.name} className={`pd-board-row ${named && e.name === named.name ? "pd-board-me" : ""}`}>
                    <span className="pd-board-rank" style={{ color: i < 3 ? ["#ffd84a", "#d8dce8", "#e0a060"][i] : undefined }}>
                      {i + 1}.
                    </span>
                    <span className="pd-board-name">
                      {e.name}
                      {e.note && <span className="pd-board-note">&ldquo;{e.note}&rdquo;</span>}
                    </span>
                    <span>{metres(e.score)}</span>
                  </div>
                ))
              ) : (
                <div className="pd-board-empty">{board ? "NO NAMES YET - BE THE FIRST" : "LOADING..."}</div>
              )}
              {named &&
                (() => {
                  // your place right now (from the board as it is now, not from when you put your name on it)
                  const i = board ? board.top.findIndex((e) => e.name === named.name) : -1;
                  const rank = i >= 0 ? i + 1 : board && board.top.length >= 10 ? null : named.rank;
                  return <div className="pd-board-you">{rank ? `YOU'RE #${rank} ON TODAY'S BOARD` : "YOU'RE ON TODAY'S BOARD (OUTSIDE THE TOP 10)"}</div>;
                })()}
              {!named && <div className="pd-callhead">▼ PUT YOUR NAME ON THE BOARD ▼</div>}
              <form
                className={`pd-form pd-board-form ${named ? "" : "pd-callout"}`}
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveName();
                }}
              >
                <input
                  className="pd-input"
                  value={myName}
                  onChange={(e) => {
                    setMyName(e.target.value.toUpperCase().slice(0, 12));
                    setNameMsg("");
                  }}
                  placeholder="YOUR NAME"
                  maxLength={12}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  aria-label="Your name for today's board"
                />
                <button className="pd-btn" type="submit" disabled={saving}>
                  {saving ? "..." : named ? "RENAME" : "POST SCORE"}
                </button>
              </form>
              {nameMsg && <div className="pd-note pd-bad">{nameMsg}</div>}
              {named && (
                <form
                  className="pd-form pd-board-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void saveNote();
                  }}
                >
                  <input
                    className="pd-input"
                    value={myNote}
                    onChange={(e) => {
                      setMyNote(e.target.value.slice(0, 40));
                      setNoteMsg("");
                    }}
                    placeholder="LEAVE A NOTE (HAHAHA...)"
                    maxLength={40}
                    autoComplete="off"
                    spellCheck={false}
                    aria-label="A short note next to your name on today's board"
                  />
                  <button className="pd-btn" type="submit" disabled={saving}>
                    {saving ? "..." : "POST"}
                  </button>
                </form>
              )}
              {noteMsg && <div className={`pd-note ${noteMsg === "POSTED!" || noteMsg === "NOTE REMOVED" ? "" : "pd-bad"}`}>{noteMsg}</div>}
              {board && board.ghosts.length > 0 && <div className="pd-board-ghosts">the little ghosts in the sea are today&apos;s other divers, on the line where their dive ended</div>}
            </div>
          )}

          <div className="pd-log">
            {result.slots.map((s, i) => (
              <div className="pd-row" key={i}>
                <span className="pd-row-q">{prompts[i]?.q ?? ""}</span>
                <span className="pd-row-a" style={{ color: s.tier >= 0 ? TIERS[s.tier].color : "rgba(255,255,255,0.4)" }}>
                  {s.answer ?? "-"}
                </span>
                <span className="pd-row-d">{s.depth}</span>
              </div>
            ))}
          </div>

          {replay && realTotal !== null && (
            <div className="pd-better">
              YOUR REAL DIVE TODAY: {realTotal} ({metres(realTotal)}) · {result.total > realTotal ? "DEEPER THIS TIME!" : result.total === realTotal ? "THE SAME DEPTH" : "NOT AS DEEP THIS TIME"}
            </div>
          )}

          {vsToday && challenge && (
            <div className={`pd-banner ${result.total > challenge.total ? "pd-banner-win" : "pd-banner-vs"}`}>
              {result.total > challenge.total
                ? `⚔ YOU BEAT ${challenge.name} BY ${metres(result.total - challenge.total).replace("-", "")}!`
                : result.total === challenge.total
                  ? `⚔ A DRAW WITH ${challenge.name}`
                  : `⚔ ${challenge.name} WINS BY ${metres(challenge.total - result.total).replace("-", "")}`}
            </div>
          )}

          {earned > 0 && (
            <div className="pd-earned">
              +{earned} <Leaf size={14} /> WEED LEAVES · YOU HAVE {leaves} ·{" "}
              <button className="pd-link" onClick={() => setShop(true)}>
                {shopName}
              </button>
              {earnNotes.length > 0 && <div className="pd-earn-notes">{earnNotes.join(" · ")}</div>}
            </div>
          )}
          {!practice && streak > 0 && <div className="pd-streak-line">🔥 {streak} DAY STREAK · COME BACK TOMORROW TO KEEP IT</div>}
          {newBadges.length > 0 && (
            <div className="pd-newbadges">
              {newBadges.map((id) => {
                const b = BADGES.find((x) => x.id === id)!;
                return (
                  <div key={id} className="pd-badge-new">
                    <span className="pd-badge-icon">{b.icon}</span> NEW BADGE: {b.name}
                  </div>
                );
              })}
            </div>
          )}

          <div className="pd-actions">
            {!testDive && (
              <button className="pd-btn pd-insta" onClick={() => void shareStory()}>
                SHARE TO INSTAGRAM
              </button>
            )}
            {!practice && !testDive && (
              <button className="pd-btn pd-vs-btn" onClick={() => void challengeFriend()}>
                ⚔ CHALLENGE A FRIEND
              </button>
            )}
            {!practice && (
              <>
                <button className="pd-btn pd-big" onClick={copy}>
                  {copied ? "COPIED!" : "COPY RESULT"}
                </button>
                <button className="pd-btn" onClick={share}>
                  SHARE
                </button>
              </>
            )}
            {realTotal !== null && !testDive && (
              <button className="pd-btn" onClick={() => !replayUsed && begin(false, true)} disabled={replayUsed} style={replayUsed ? { opacity: 0.45, cursor: "default" } : undefined}>
                {replayUsed ? "REPLAY USED" : "↻ REPLAY TODAY (1 LEFT)"}
              </button>
            )}
            <button className="pd-btn" onClick={() => begin(true)}>
              {practice && !replay ? "PRACTICE AGAIN" : "PRACTICE"}
            </button>
            <button className="pd-btn" onClick={() => setShop(true)}>
              {shopName}
            </button>
          </div>
          {shareMsg && <div className="pd-better" style={{ textAlign: "center" }}>{shareMsg}</div>}
          {challengeMsg && <div className="pd-better" style={{ textAlign: "center", wordBreak: "break-all" }}>{challengeMsg}</div>}
          {realTotal !== null && !testDive ? (
            <div className="pd-tomorrow">
              <div className="pd-tomorrow-big">✓ TODAY&apos;S DIVE IS DONE</div>
              <div>COME BACK TOMORROW FOR 7 NEW QUESTIONS</div>
              <div className="pd-tomorrow-clock">NEW DIVE IN {nextIn}</div>
              {practice && <div className="pd-tomorrow-small">{replay ? "the replay" : "practice"} doesn&apos;t count, your real dive stays on the board</div>}
            </div>
          ) : (
            <div className="pd-next">{practice ? "practice doesn't count for today" : `next dive in ${nextIn}`}</div>
          )}
        </div>
      )}

      <style>{`
        .pd-root {
          position: fixed; inset: 0; overflow-y: auto; overflow-x: hidden; background: ${INK}; color: #fff;
          display: flex; justify-content: center; align-items: flex-start;
          -webkit-text-stroke: 0.4px currentColor;
        }
        .pd-sea { position: fixed; inset: 0; width: 100%; height: 100%; image-rendering: pixelated; object-fit: cover; }
        .pd-back, .pd-sound {
          position: fixed; top: calc(env(safe-area-inset-top, 0px) + 12px); z-index: 5; font-family: inherit; font-size: 9px; color: #fff;
          padding: 7px 10px; background: rgba(11, 6, 20, 0.6); border: 2px solid rgba(255, 255, 255, 0.7); text-decoration: none;
          text-shadow: 1px 1px 0 #000; cursor: pointer;
        }
        /* ON A PHONE the two top buttons sit clearly BELOW the clock / the notch (they couldn't be tapped up there), and are
           bigger to hit. Opened from the home screen like an app, the phone may not say how tall its top bar is: 54px then. */
        @media (pointer: coarse) {
          .pd-back, .pd-sound { top: calc(env(safe-area-inset-top, 0px) + 14px); padding: 10px 12px; }
        }
        @media (pointer: coarse) and (display-mode: standalone) {
          .pd-back, .pd-sound { top: max(54px, calc(env(safe-area-inset-top, 0px) + 14px)); }
        }
        .pd-back { left: max(12px, env(safe-area-inset-left)); }
        .pd-back.pd-full { left: calc(max(12px, env(safe-area-inset-left)) + 106px); }
        @media (pointer: coarse) { .pd-back.pd-full { left: calc(max(12px, env(safe-area-inset-left)) + 112px); } }
        .pd-sound { right: max(12px, env(safe-area-inset-right)); font-size: 7px; }
        .pd-panel {
          position: relative; z-index: 2; width: min(520px, 94vw); margin: 0 auto; text-align: center;
          padding: 18px 16px 16px; text-shadow: 1px 1px 0 #000;
        }
        .pd-intro { margin-top: 20vh; }
        .pd-intro::before { content: ""; position: absolute; inset: -14% -18%; z-index: -1; background: radial-gradient(closest-side, rgba(20, 4, 34, 0.72), rgba(20, 4, 34, 0.45) 55%, rgba(20, 4, 34, 0)); }
        .pd-play { margin-top: max(64px, 14vh); background: rgba(11, 6, 20, 0.78); border: 3px solid ${PINK}; box-shadow: 6px 6px 0 #000; }
        .pd-results { margin: 58px auto 40px; background: rgba(11, 6, 20, 0.82); border: 3px solid ${PINK}; box-shadow: 6px 6px 0 #000; }
        .pd-title { margin: 0; font-size: clamp(30px, 9vw, 56px); color: ${PINK}; text-shadow: 4px 4px 0 #12041c; letter-spacing: 2px; }
        .pd-sub { margin-top: 14px; font-size: 10px; color: #9fe8ff; }
        .pd-how { margin: 22px 0; font-size: 9px; line-height: 2.1; }
        .pd-tiers { margin-top: 26px; display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 12px; font-size: 7px; }
        .pd-btn {
          font-family: inherit; font-size: 10px; color: #fff; cursor: pointer; padding: 10px 14px;
          background: #2a1438; border: 2px solid #fff; box-shadow: 3px 3px 0 #000; text-shadow: 1px 1px 0 #000;
        }
        .pd-btn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 #000; }
        .pd-big { background: #d63cc8; font-size: 13px; padding: 13px 26px; }
        .pd-top { display: flex; justify-content: space-between; gap: 10px; font-size: 8px; color: #9fe8ff; }
        .pd-depth { color: #fff; }
        .pd-clock { margin-top: 10px; font-size: 22px; color: #fff; text-shadow: 2px 2px 0 #000; letter-spacing: 2px; }
        .pd-clock-low { color: #ff4a6a; animation: pdTick 1s steps(2) infinite; }
        @keyframes pdTick { 50% { transform: scale(1.12); } }
        .pd-bar { height: 8px; margin: 8px 0 16px; background: #2a1438; border: 2px solid #fff; }
        .pd-bar-in { height: 100%; background: #56c8ff; transition: width 0.1s linear; }
        .pd-low { background: #ff4a6a; }
        .pd-q { margin: 0 0 16px; font-size: clamp(12px, 3.6vw, 17px); line-height: 1.6; color: #fff; }
        .pd-form { display: flex; gap: 8px; }
        .pd-input {
          flex: 1; min-width: 0; font-family: inherit; font-size: 16px; color: #12041c; background: #ffe6f7;
          border: 3px solid #fff; padding: 10px; text-transform: uppercase; outline: none; -webkit-text-stroke: 0;
        }
        .pd-input:focus { border-color: ${PINK}; }
        .pd-input::placeholder { color: rgba(18, 4, 28, 0.35); font-size: 10px; }
        .pd-note { min-height: 28px; margin-top: 12px; font-size: 7px; line-height: 1.7; color: rgba(255, 255, 255, 0.7); }
        .pd-bad { color: #ff8ea0; animation: pdShake 0.25s; }
        @keyframes pdShake { 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
        .pd-sugg { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: -4px 0 8px; }
        .pd-sugg-btn { font-size: 9px; padding: 8px 10px; background: #3a1850; border-color: ${PINK}; }
        .pd-next-btn { margin-top: 2px; background: #d63cc8; animation: pdPop 0.25s ease-out; }
        .pd-next-hint { display: block; margin-top: 6px; font-size: 6px; color: rgba(255, 255, 255, 0.75); }
        .pd-reveal { cursor: pointer; }
        .pd-skip { font-family: inherit; font-size: 7px; color: rgba(255, 255, 255, 0.6); background: none; border: none; cursor: pointer; padding: 6px; text-decoration: underline; }
        .pd-reveal { border: 3px solid; padding: 12px 8px; font-size: 9px; line-height: 2; background: rgba(0, 0, 0, 0.35); animation: pdPop 0.25s ease-out; }
        .pd-reveal-a { font-size: 14px; color: #fff; }
        .pd-miss { border-color: rgba(255, 255, 255, 0.4); color: rgba(255, 255, 255, 0.6); }
        @keyframes pdPop { from { transform: scale(0.8); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        .pd-score { margin-top: 12px; font-size: clamp(40px, 13vw, 64px); line-height: 1; text-align: left; }
        .pd-score-m { margin-left: 12px; font-size: 10px; color: #56c8ff; }
        .pd-band { margin: 10px 0 12px; font-size: 9px; line-height: 1.8; text-align: left; }
        .pd-band span { color: rgba(255, 255, 255, 0.75); }
        .pd-curve { width: 100%; height: auto; display: block; font-family: inherit; }
        .pd-better { margin: 8px 0 4px; font-size: 8px; color: #9fe8ff; text-align: left; }
        .pd-wait { margin: 8px 0; font-size: 7px; color: rgba(255, 255, 255, 0.5); text-align: left; }
        .pd-log { margin: 14px 0; border-top: 1px dashed rgba(255, 255, 255, 0.3); }
        .pd-row { display: flex; gap: 8px; align-items: baseline; padding: 7px 0; border-bottom: 1px dashed rgba(255, 255, 255, 0.18); font-size: 7px; line-height: 1.6; text-align: left; }
        .pd-row-q { flex: 1.3; color: rgba(255, 255, 255, 0.6); }
        .pd-row-a { flex: 1; text-align: right; font-size: 8px; }
        .pd-row-d { width: 34px; text-align: right; color: #fff; }
        .pd-actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
        .pd-actions .pd-big { font-size: 11px; padding: 11px 18px; }
        .pd-next { margin-top: 12px; font-size: 7px; color: rgba(255, 255, 255, 0.6); }
        .pd-shop-row { margin-top: 16px; display: flex; gap: 12px; justify-content: center; align-items: center; }
        .pd-leaves { font-size: 10px; color: #b4ff8c; }
        .pd-shop-btn { font-size: 9px; padding: 8px 12px; }
        .pd-earned { margin: 10px 0 2px; font-size: 8px; color: #b4ff8c; text-align: left; line-height: 2; }
        .pd-link { font-family: inherit; font-size: 8px; color: #ffd84a; background: none; border: none; text-decoration: underline; cursor: pointer; padding: 0; }
        .pd-rare-btn { display: block; width: 100%; margin: 4px 0 12px; padding: 12px 8px; background: #3a2a08; border-color: #ffd84a; color: #ffd84a; }
        .pd-insta { background: linear-gradient(45deg, #f9a43a, #e4405f 45%, #b02cc0); }
        .pd-shop { width: min(520px, 94vw); }
        .pd-shop-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; margin-top: 14px; }
        .pd-shop-item {
          display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 6px; font-family: inherit; color: #fff;
          background: #2a1438; border: 2px solid rgba(255, 255, 255, 0.35); cursor: pointer; text-shadow: 1px 1px 0 #000;
        }
        .pd-shop-item:disabled { opacity: 0.45; cursor: default; }
        .pd-shop-on { border-color: #ffd84a; background: #4a1c5e; box-shadow: 3px 3px 0 #000; }
        .pd-shop-name { font-size: 8px; }
        .pd-shop-price { font-size: 8px; color: #b4ff8c; }
        .pd-banner { margin: 10px 0 4px; padding: 8px; font-size: 7px; line-height: 1.8; border: 2px solid; }
        .pd-banner-friday { color: #9fe8ff; border-color: #9fe8ff; }
        .pd-banner-vs { color: #ffb07a; border-color: #ffb07a; }
        .pd-banner-win { color: #b4ff8c; border-color: #b4ff8c; font-size: 9px; }
        .pd-streak { font-size: 9px; color: #ffb07a; }
        .pd-streak-line { margin-top: 6px; font-size: 7px; color: #ffb07a; text-align: left; }
        .pd-earn-notes { font-size: 7px; color: rgba(255, 255, 255, 0.7); }
        .pd-newbadges { margin-top: 8px; display: flex; flex-direction: column; gap: 4px; }
        .pd-badge-new { font-size: 8px; color: #ffd84a; text-align: left; animation: pd-pop 0.5s ease-out; }
        @keyframes pd-pop { from { transform: scale(1.4); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        .pd-vs-btn { background: #7a2c14; }
        .pd-np { position: fixed; left: 10px; bottom: max(10px, env(safe-area-inset-bottom)); z-index: 6; font-size: 7px; color: #ffe6f7; background: rgba(11, 6, 20, 0.7); padding: 5px 8px; text-decoration: none; border: 1px solid rgba(255, 255, 255, 0.25); }
        .pd-shop-tabs { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 12px; }
        .pd-shop-tab { font-family: inherit; font-size: 7px; color: #fff; background: #2a1438; border: 2px solid rgba(255, 255, 255, 0.3); padding: 6px 8px; cursor: pointer; }
        .pd-shop-tab-on { background: ${PINK}; border-color: #fff; color: #12041c; }
        .pd-gear-icon { font-size: 22px; line-height: 32px; }
        .pd-badge-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; margin-top: 14px; }
        .pd-badge { display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 10px 6px; border: 2px dashed rgba(255, 255, 255, 0.25); opacity: 0.55; text-align: center; }
        .pd-badge-has { opacity: 1; border-style: solid; border-color: #ffd84a; }
        .pd-badge-icon { font-size: 18px; }
        .pd-badge-how { font-size: 6px; color: rgba(255, 255, 255, 0.65); line-height: 1.6; }
        .pd-tomorrow { margin-top: 14px; padding: 12px 10px; border: 2px dashed #ffd84a; font-size: 8px; line-height: 2; color: #fff; }
        .pd-tomorrow-big { font-size: 11px; color: #ffd84a; }
        .pd-tomorrow-clock { margin-top: 2px; font-size: 13px; color: #9fe8ff; letter-spacing: 1px; }
        .pd-tomorrow-small { font-size: 6px; color: rgba(255, 255, 255, 0.6); }
        .pd-board { margin: 14px 0 4px; padding: 10px; border: 2px solid rgba(255, 255, 255, 0.35); background: rgba(0, 0, 0, 0.25); text-align: left; }
        .pd-board-title { font-size: 9px; color: ${PINK}; margin-bottom: 8px; }
        .pd-board-row { display: flex; gap: 8px; font-size: 8px; padding: 4px 0; border-bottom: 1px dashed rgba(255, 255, 255, 0.15); }
        .pd-board-rank { width: 22px; color: rgba(255, 255, 255, 0.6); }
        .pd-board-name { flex: 1; }
        .pd-board-me { color: #ffd84a; }
        .pd-board-empty { font-size: 7px; color: rgba(255, 255, 255, 0.6); padding: 4px 0; }
        .pd-board-note { display: block; margin-top: 3px; font-size: 7px; color: #9fe8ff; text-transform: none; overflow-wrap: anywhere; }
        .pd-board-you { margin-top: 8px; font-size: 8px; color: #ffd84a; }
        .pd-week { border-color: rgba(255, 216, 74, 0.55); }
        .pd-duel-btn { margin-top: 10px; border-color: #ffd84a; color: #ffd84a; }
        .pd-duel { background: rgba(11, 6, 20, 0.78); border: 3px solid #ffd84a; box-shadow: 6px 6px 0 #000; }
        .pd-duel-name { display: block; width: min(240px, 100%); margin: 0 auto 12px; text-align: center; }
        .pd-duel-or { margin: 16px 0 8px; font-size: 8px; color: #9fe8ff; }
        .pd-duel-join { justify-content: center; }
        .pd-duel-join .pd-input { width: 110px; flex: none; text-align: center; letter-spacing: 4px; }
        .pd-duel-codelabel { margin-top: 16px; font-size: 10px; color: #9fe8ff; }
        .pd-duel-code { margin: 8px 0 4px; font-size: clamp(34px, 11vw, 56px); letter-spacing: 8px; color: #ffd84a; text-shadow: 3px 3px 0 #000; }
        .pd-duel-rival { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-top: 4px; padding-top: 10px; border-top: 2px dashed rgba(255, 255, 255, 0.25); font-size: 8px; color: #ffd84a; }
        .pd-duel-score { display: flex; justify-content: space-around; gap: 12px; margin: 14px 0; font-size: 9px; }
        .pd-duel-score span { display: flex; flex-direction: column; gap: 6px; }
        .pd-duel-score b { font-size: 14px; color: #fff; font-weight: normal; }
        .pd-duel-table { margin: 0 0 14px; text-align: left; font-size: 7px; }
        .pd-duel-row { padding: 6px 0; border-top: 1px dashed rgba(255, 255, 255, 0.2); }
        .pd-duel-q { color: rgba(255, 255, 255, 0.6); margin-bottom: 4px; }
        .pd-duel-as { display: flex; justify-content: space-between; gap: 10px; }
        .pd-week-how { margin-top: 8px; font-size: 7px; line-height: 1.5; opacity: 0.7; text-transform: uppercase; }
        .pd-week-wins { margin-top: 6px; font-size: 8px; color: #9fe8ff; }
        .pd-shop-custom { border-color: #ffd84a; }
        .pd-paint { margin-top: 14px; display: flex; flex-direction: column; gap: 12px; align-items: center; }
        .pd-paint-top { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; justify-content: center; }
        .pd-paint-parts { display: flex; gap: 6px; }
        .pd-paint-dot { display: inline-block; width: 9px; height: 9px; border: 1px solid #fff; vertical-align: middle; }
        .pd-paint-pick { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; justify-content: center; }
        .pd-paint-swatches { display: grid; grid-template-columns: repeat(4, 30px); gap: 6px; }
        .pd-paint-swatch { width: 30px; height: 30px; border: 3px solid rgba(18, 4, 28, 0.9); cursor: pointer; padding: 0; }
        .pd-paint-swatch-on { border-color: #ffffff; }
        .pd-wheel { display: flex; flex-direction: column; gap: 8px; align-items: center; }
        .pd-wheel-cv { width: 132px; height: 132px; border-radius: 50%; cursor: crosshair; touch-action: none; outline: 3px solid; outline-offset: 3px; }
        .pd-wheel-bright { display: flex; gap: 8px; align-items: center; font-size: 8px; }
        .pd-wheel-bright input { width: 96px; accent-color: ${PINK}; }
        .pd-board-form { margin-top: 10px; }
        /* POST SCORE: the name box blinks and shines until you've posted, so nobody misses it */
        .pd-callhead { font-size: 8px; color: #ffd84a; text-align: center; margin: 10px 0 0; animation: pd-callblink 0.9s steps(2, jump-none) infinite; }
        .pd-callout { padding: 6px; border: 2px solid #ffd84a; background: #2a1640; animation: pd-callglow 1.1s ease-in-out infinite; }
        .pd-callout .pd-input { border-color: #ffd84a; }
        .pd-callout .pd-btn { position: relative; overflow: hidden; background: #ffd84a; color: #0b0614; border-color: #fff; }
        .pd-callout .pd-btn::after { content: ""; position: absolute; top: -20%; bottom: -20%; width: 40%; left: -60%; background: linear-gradient(100deg, transparent, rgba(255,255,255,0.95), transparent); transform: skewX(-20deg); animation: pd-callshine 1.6s ease-in-out infinite; }
        @keyframes pd-callblink { 0% { opacity: 1; } 100% { opacity: 0.25; } }
        @keyframes pd-callglow { 0%, 100% { box-shadow: 0 0 0 0 rgba(255,216,74,0); border-color: #ffd84a; } 50% { box-shadow: 0 0 18px 4px rgba(255,216,74,0.85); border-color: #ffffff; } }
        @keyframes pd-callshine { 0% { left: -60%; } 60%, 100% { left: 130%; } }
        @media (prefers-reduced-motion: reduce) { .pd-callhead, .pd-callout, .pd-callout .pd-btn::after { animation: none; } .pd-callout { box-shadow: 0 0 12px 2px rgba(255,216,74,0.6); } }
        .pd-board-form .pd-input { font-size: 13px; padding: 8px; }
        .pd-board-form .pd-btn { font-size: 8px; padding: 8px 10px; }
        .pd-board-ghosts { margin-top: 8px; font-size: 6px; color: rgba(255, 255, 255, 0.5); }
        .pd-menu-wrap { position: fixed; inset: 0; z-index: 20; display: flex; align-items: flex-start; justify-content: center; background: rgba(5, 2, 12, 0.55); overflow-y: auto; }
        .pd-menu { margin: max(56px, 10vh) auto 30px; background: rgba(11, 6, 20, 0.92); border: 3px solid ${PINK}; box-shadow: 6px 6px 0 #000; width: min(400px, 92vw); }
        .pd-menu-title { margin: 0 0 6px; font-size: 20px; color: ${PINK}; text-shadow: 3px 3px 0 #12041c; letter-spacing: 2px; }
        .pd-menu-sub { font-size: 7px; color: #9fe8ff; margin-bottom: 4px; }
        .pd-menu-list { display: flex; flex-direction: column; gap: 6px; margin-top: 14px; }
        .pd-menu-row {
          display: flex; justify-content: space-between; align-items: center; gap: 10px; font-family: inherit; font-size: 9px; color: #fff;
          padding: 10px 12px; background: #2a1438; border: 2px solid rgba(255, 255, 255, 0.35); cursor: pointer; text-shadow: 1px 1px 0 #000; text-align: left;
        }
        .pd-menu-on { border-color: #fff; background: #4a1c5e; box-shadow: 3px 3px 0 #000; }
        .pd-menu-warn { background: #7a1430; border-color: #ff8ea0; }
        .pd-menu-val { color: #9fe8ff; white-space: nowrap; font-size: 8px; }
        .pd-menu-help { margin-top: 12px; padding: 10px; border: 2px dashed rgba(255, 255, 255, 0.35); font-size: 7px; line-height: 2; text-align: left; color: rgba(255, 255, 255, 0.85); }
        .pd-menu-keys { margin-top: 12px; font-size: 6px; color: rgba(255, 255, 255, 0.5); }
        .pd-bigtext .pd-panel { zoom: 1.25; }
        .pd-bigtext .pd-menu { width: min(400px, 74vw); }
        @media (hover: none) { .pd-menu-keys { display: none; } }
        @media (max-height: 520px) { .pd-intro { margin-top: 12vh; } .pd-play { margin-top: 52px; } }
        @media (prefers-reduced-motion: reduce) { .pd-bad, .pd-reveal, .pd-clock-low { animation: none; } }
      `}</style>
    </div>
  );
}
