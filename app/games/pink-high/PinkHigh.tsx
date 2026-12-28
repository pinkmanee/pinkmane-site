"use client";

// PINK HIGH: walk around, the ring that spins around you kills the monsters, smoke the joint to get HIGHER.
// How long can you survive?
//   WASD / arrows      = walk (it stops and turns at once, so a dodge is a real dodge)
//   SPACE / SHIFT      = the DODGE HOP: a quick jump + roll the way you're walking, nothing can hurt you in the air.
//                        Every hop also SHOOTS a spike at the closest monster. It hits as hard as one hit of your ring
//                        (so SHARPER and better tools make it stronger too), and MULTI SHOT adds more spikes per hop
//   1 2 3 / click      = pick an upgrade (every time a joint is full)
//   P / ESC            = the pause menu: RESUME / RESTART / SHOP / GAME MENU (the same one as in PINKMANE VOID)
//   S / DOWN           = the SHOP, on the start and the game over screen (skins only)        M = sound on / off
//   on a phone         = drag anywhere to walk, the DASH button (bottom right) to hop
//   start screen       = LEFT / RIGHT pick a skin, B buys it with the BUDS you collected
// THE JOINT at the top fills up green, one piece for every bud. Full = you get HIGHER and pick 1 of 3 upgrades.
// THE STAGES: every stage has the same shape, so you always know what's coming (the little joints under the clock count it):
//   a quiet start -> one more kind of monster with every joint -> a RUSH from all sides -> THE BOSS.
// Beat the boss and you float up into the next stage: all hearts back, a better TOOL in your ring, new monsters.
// After stage 5 it goes round again in other colours, meaner every time. It never ends.
// ELITES (big, glowing) drop a gift: a heart, a magnet (all buds fly to you) or the bong (clears the screen).
// THE DRAWINGS are in art.ts. The light, the glow and how fine the pixels are: game/dive/look.ts.
// THE BOARD: the Top 10 is how long you survived (board "high" in app/api/scores/shared.ts).
// THE SHOP: only skins, bought with buds. No upgrades to buy, everybody starts the same.
// HEAD TO HEAD: a room with a code, 2 to 8 players, everybody starts together, the last one alive wins (app/api/high).

import { useCallback, useEffect, useRef, useState } from "react";
import { ScorePanel, type ScoreApi } from "../../components/Scoreboard";
import { buzz } from "../../../game/buzz";
import { Finish, Watch, light } from "../../../game/dive/look";
import { BOSS_BOX, Floor, MOB_BOX, MOB_FRAMES, PLAYER_BOX, PROPS, TILE, TOOL_BOX, WALK_FRAMES, drawBoss, drawBudPic, drawGift, drawMob, drawPlayer, drawProp, drawTool, drawUpgrade, hash2, tinted, type Pic, type Rgb } from "./art";
import { FullscreenBlinkButton } from "../../components/Fullscreen";
// the pause menu and the shop every PINKMANE game shares (RESUME / RESTART / SHOP / GAME MENU)
import { PAUSE_ROWS, drawPauseMenu, drawPinkShop, makeShop, newShopUi, pauseKey, pauseTapRow, shopKey, shopTap, type ShopHooks, type ShopRow } from "../../components/PinkShop";

// ---------- EASY TUNING ----------
const PLAYER_SPEED = 72; // pixels per second
const START_HEARTS = 3;
const RING_RADIUS = 18; // how far the spikes are from you at the start
const RING_SPIN = 4.6; // how fast they go round
const START_SPIKES = 3;
const DASH_TIME = 0.16; // the dodge hop: how long it lasts (seconds)...
const DASH_SPEED = 250; // ...how fast you fly (pixels per second)...
const DASH_WAIT = 0.6; // ...and how long before you can hop again
const SHOT_RANGE = 170; // THE HOP SHOT: how far away a monster can be and still get shot when you hop
const SHOT_SPEED = 210; // how fast the shot flies
const TOUGHER_EVERY = 80; // monsters get one "starting health" tougher every this many seconds (it was 55: smaller = harder sooner)
const JOINTS = [3, 4]; // how many joints until the boss comes: in stage 1, and in every stage after it
const RUSH_AT = 2; // the RUSH comes after this many joints of a stage
const ELITE_EVERY = 24; // seconds between two elites
const HEAT_STEP = 34; // how much harder every next stage starts (bigger = harder)
const JOINT_TIME = 20; // seconds: if you fill no joint for this long, the stage moves on by itself (so nobody gets stuck in stage 1)
const BOSS_TIRED = 40; // seconds: a boss that is still there after this slowly runs out of breath
const BOSS_TOUGH = 18; // about how many hits a boss takes in stage 1 (every next one: 5 more)
const MUSIC_VOLUME = 0.45;

const PINK = "#ff5fd2";
const YELLOW = "#ffd400";
const RED = "#ff2a2a";
const GREEN = "#7dff6a";
const ICE = "#9fe8ff";
const GREY = "#8a7a9a";
let SHARP = 2; // the canvas has this many real pixels for every game pixel: 4 on a computer, 3 on a phone (a slow device steps down by itself)
let W = 320; // (wider on a sideways phone, so the game fills the whole screen: see fit())
// normally 320 pixels wide. // the game is always 320 pixels wide. Its height follows the screen (180 on a computer, taller on a phone held upright)

const BEST_KEY = "pinkhigh-best";
const SHOP_KEY = "pinkhigh-shop"; // your buds (the money for skins), the skins you own and the one you wear
const BUDS_KEY = "pinkhigh-buds"; // (old, from the first days: moved into the shop once)
const SKINS_KEY = "pinkhigh-skins"; // (old)
const SKIN_KEY = "pinkhigh-skin"; // (old)
const MUTE_KEY = "pinkhigh-mute";
const NAME_KEY = "pinkrun-name"; // the same name as on the scoreboards
const DEVICE_KEY = "pinkrun-device"; // the same "you" as the scoreboards
const OWNER_KEY = "pinkrun-owner";

// THE MUSIC: your beats, one after another. They KEEP PLAYING when you die and start again (no starting over every run):
// a beat changes when it's finished, or when you float up into a new zone. Every visit starts on a different one.
const BEATS = ["/music/beat-6.mp3", "/music/beat-16.mp3", "/music/beat-12.mp3", "/music/beat-9.mp3", "/music/beat-13.mp3", "/music/beat-17.mp3", "/music/beat-10.mp3", "/music/beat-11.mp3", "/music/beat-14.mp3", "/music/beat-15.mp3"];

// ---------- zones ----------
const ZONES = [
  { name: "THE BLOCK", a: "#2a2433", b: "#332c3e", deco: "#3e364a", mobs: ["slime", "rat"] },
  { name: "CLOUD 9", a: "#16384a", b: "#1b4256", deco: "#7fb0c4", mobs: ["bird", "cloud", "rat"] },
  { name: "THE STRATOSPHERE", a: "#1c2a5a", b: "#223066", deco: "#9fb6ff", mobs: ["eye", "bird", "cloud"] },
  { name: "OUTER SPACE", a: "#07060f", b: "#0b0916", deco: "#ffffff", mobs: ["alien", "ufo", "eye"] },
  { name: "THE PINK VOID", a: "#2a0730", b: "#360a3e", deco: "#ff5fd2", mobs: ["skull", "ufo", "alien", "eye"] },
];
const BOSSES = ["KING SLIME", "THUNDERHEAD", "THE ALL-SEER", "THE MOTHERSHIP", "THE BAD TRIP"];
const BOSS_COL = ["#46c84e", "#8cf4ff", "#ff3a4e", "#b4bcd4", "#ff5fd2"];
const GIFTS = ["HEART BACK!", "ALL BUDS TO YOU!", "SMOKED THEM OUT!"];
const TOOLS = ["SPIKES", "SAW BLADES", "FIRE BALLS", "LIGHTNING", "PINK SUNS"];

// ---------- skins (the shop: only looks, bought with buds) ----------
// B = hair, D = dark hair, F = skin, A = outline, T = tee, J = joint, E = the lit end
const SKINS: { id: string; name: string; price: number; pal: Record<string, string> }[] = [
  { id: "pink", name: "PINK", price: 0, pal: { B: "#d63cc8", D: "#8a1f86", F: "#ffc800", A: "#111111", T: "#3a3a3a", J: "#f2f2f2", E: "#ff7a1a" } },
  { id: "alien", name: "ALIEN", price: 200, pal: { B: "#5ce8ff", D: "#2a7a9a", F: "#7dff6a", A: "#111111", T: "#2a1640", J: "#f2f2f2", E: "#ff7a1a" } },
  { id: "ghost", name: "GHOST", price: 600, pal: { B: "#ffffff", D: "#c8c8d8", F: "#e8f4ff", A: "#4a4a5a", T: "#9a9aae", J: "#f2f2f2", E: "#9fe8ff" } },
];
// THE SHOP's rows (the shared PINK SHOP draws them): only skins, no upgrades
const HIGH_SHOP_ROWS: ShopRow[] = [{ kind: "head", label: "SKINS" }, ...SKINS.map((k): ShopRow => ({ kind: "item", id: `skin:${k.id}`, name: `${k.name} PINKMANE`, prices: [k.price], wear: true, info: [`THE ${k.name} LOOK`, "ONLY A NO EXTRA POWERS"] }))];
// ---------- monsters ----------
type Ai = "chase" | "dash" | "shoot" | "ring" | "aim" | "spiral" | "home";
type MobDef = { hp: number; sp: number; r: number; xp: number; ai: Ai; col: string };
const MOBS: Record<string, MobDef> = {
  //        hp  speed  size  buds  how it fights
  slime: { hp: 2, sp: 22, r: 4, xp: 1, ai: "chase", col: "#4ad04a" },
  rat: { hp: 2, sp: 48, r: 4, xp: 1, ai: "chase", col: "#8a8a96" },
  bird: { hp: 3, sp: 30, r: 4, xp: 2, ai: "dash", col: "#ffffff" },
  cloud: { hp: 6, sp: 18, r: 5, xp: 2, ai: "shoot", col: "#b4bccc" },
  eye: { hp: 9, sp: 16, r: 5, xp: 3, ai: "ring", col: "#f2f2f2" },
  alien: { hp: 8, sp: 40, r: 4, xp: 3, ai: "aim", col: "#7dff6a" },
  ufo: { hp: 14, sp: 14, r: 6, xp: 4, ai: "spiral", col: "#b0b6c8" },
  skull: { hp: 7, sp: 52, r: 4, xp: 3, ai: "home", col: "#ff9af0" },
};

// ---------- upgrades (you pick one every time a joint is full; they last for the run) ----------
const UPS: { id: string; name: [string, string]; info: string; max: number; color: string }[] = [
  { id: "spike", name: ["MORE", "SPIKES"], info: "ONE MORE SPINNING AROUND YOU", max: 10, color: "#ffffff" },
  { id: "spin", name: ["FASTER", "SPIN"], info: "THE RING SPINS 20% FASTER", max: 8, color: ICE },
  { id: "range", name: ["MORE", "RANGE"], info: "A BIGGER CIRCLE AROUND YOU", max: 8, color: GREEN },
  { id: "sharp", name: ["SHARPER", ""], info: "EVERY HIT DOES MORE DAMAGE", max: 10, color: RED },
  { id: "feet", name: ["QUICK", "FEET"], info: "YOU WALK 10% FASTER", max: 5, color: YELLOW },
  { id: "heart", name: ["EXTRA", "HEART"], info: "ONE MORE HEART, AND IT'S FULL", max: 4, color: "#ff4a6a" },
  { id: "magnet", name: ["BUD", "MAGNET"], info: "BUDS FLY TO YOU FROM FURTHER", max: 5, color: PINK },
  { id: "ring2", name: ["SECOND", "RING"], info: "A SMALL RING SPINS THE OTHER WAY", max: 1, color: "#b48cff" },
  { id: "multi", name: ["MULTI", "SHOT"], info: "YOUR HOP SHOOTS ONE MORE SPIKE", max: 3, color: "#ffd84a" },
  { id: "munch", name: ["THE", "MUNCHIES"], info: "ALL YOUR HEARTS BACK RIGHT NOW", max: 99, color: "#ff9a1a" },
];
const DMG_UPS = ["spike", "spin", "sharp", "ring2", "multi"]; // the cards that make you hit harder
const CARD_W = 92;
const CARD_H = 70;
const cardX = (i: number) => Math.round((W - 292) / 2) + i * 100;

// ---------- little helpers ----------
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
// a time in tenths of a second, written 3:35.2
const fmtTime = (tenths: number) => {
  const t = Math.max(0, Math.floor(tenths));
  const sec = Math.floor(t / 10);
  return `${Math.floor(sec / 60)}:${sec % 60 < 10 ? "0" : ""}${sec % 60}.${t % 10}`;
};
// ---------- types ----------
type Mob = { boss: number; elite: boolean; z: number; mode: number; mt: number; full: number; face: number; kind: string; x: number; y: number; hp: number; r: number; hit: number; flash: number; kx: number; ky: number; atk: number; wind: number; dx: number; dy: number; n: number; side: number; t: number };
type Shot = { x: number; y: number; vx: number; vy: number; life: number; col: string; r: number };
type Part = { x: number; y: number; vx: number; vy: number; life: number; col: string; size: number };
type Pop = { x: number; y: number; text: string; col: string; life: number };
type Orb = { x: number; y: number };
const RISE = 2; // seconds it takes to float up into the next stage
const BOSS_DEF: MobDef = { hp: 1, sp: 20, r: 11, xp: 0, ai: "chase", col: PINK };
type Zap = { x: number; y: number; r: number; warn: number; life: number }; // a lightning strike: a circle warns you first
type Gift = { x: number; y: number; k: number; t: number };
type Ghost = { x: number; y: number; face: number; roll: number; life: number }; // the trail of your hop
type Wave = { x: number; y: number; t: number; life: number; to: number; col: string }; // a ring of light running outward
type Dart = { x: number; y: number; vx: number; vy: number; life: number }; // a spike you shot with a hop
// HEAD TO HEAD: the room as the server tells it (app/api/high)
type Room = { code: string; round: number; start: number; now: number; win: number; seat: number; players: { name: string; t: number; dead: boolean }[] };
type Net = { room: Room | null; off: number }; // off = the server's clock minus this device's clock
type Report = { t: number; dead: boolean; round: number }; // what the game tells the room about your run
type Ui = "ready" | "play" | "dead" | "paused" | "shop";
const DUEL_WHY: Record<string, string> = {
  "pick another name": "PICK ANOTHER NAME",
  "no such room": "NO ROOM WITH THAT CODE",
  "room is full": "THAT ROOM IS FULL (8 PLAYERS)",
  "a round is on, wait for it to end": "A ROUND IS ON IN THAT ROOM, TRY AGAIN IN A MOMENT",
  "try again": "TRY AGAIN",
};

export default function PinkHigh({ pixelFont }: { pixelFont: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boardRef = useRef<ScoreApi | null>(null); // the online Top 10 box (Scoreboard.tsx)
  const netRef = useRef<Net>({ room: null, off: 0 });
  const reportRef = useRef<Report>({ t: 0, dead: false, round: 0 });
  const mutedRef = useRef(false);
  const lobbyRef = useRef(false);
  const vsDeadRef = useRef<() => void>(() => {});
  const toggleMuteRef = useRef<() => void>(() => {});
  const openShopRef = useRef<() => void>(() => {});
  const [ui, setUi] = useState<Ui>("ready");
  const [muted, setMuted] = useState(false);
  const [room, setRoom] = useState<Room | null>(null);
  const [lobby, setLobby] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  mutedRef.current = muted;
  lobbyRef.current = lobby;

  useEffect(() => {
    setMuted(read(MUTE_KEY) === "1");
    setName((read(NAME_KEY) || "").slice(0, 12));
    // a link from a friend: ?room=CODE opens HEAD TO HEAD with the code typed in
    const q = new URLSearchParams(window.location.search).get("room");
    if (q) {
      setCode(q.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4));
      setLobby(true);
    }
  }, []);

  // ---------- HEAD TO HEAD: talking to the room ----------
  const duelCall = useCallback(async (op: string, more: Record<string, unknown> = {}) => {
    try {
      const res = await fetch("/api/high", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op, device: deviceId(), owner: read(OWNER_KEY) || undefined, ...more }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg(DUEL_WHY[String(data.error)] || "HEAD TO HEAD IS OFFLINE RIGHT NOW");
        return null;
      }
      const r = data as Room;
      netRef.current = { room: r, off: r.now - Date.now() };
      setRoom(r);
      setMsg("");
      return r;
    } catch {
      setMsg("HEAD TO HEAD IS OFFLINE RIGHT NOW");
      return null;
    }
  }, []);
  const roomCode = room?.code;
  useEffect(() => {
    if (!roomCode) return;
    // every second and a half: tell the room how you're doing (while your round is on), or just ask how it stands
    const tick = () => {
      const r = netRef.current.room;
      const rep = reportRef.current;
      if (r && r.start > 0 && r.win < 0 && rep.round === r.round) void duelCall("state", { code: roomCode, t: rep.t, dead: rep.dead });
      else void duelCall("poll", { code: roomCode });
    };
    const a = window.setInterval(tick, 1500);
    return () => window.clearInterval(a);
  }, [roomCode, duelCall]);
  // you just went out: the room hears it straight away
  vsDeadRef.current = () => {
    const r = netRef.current.room;
    if (r) void duelCall("state", { code: r.code, t: reportRef.current.t, dead: true });
  };
  // a round was started: the room box closes and the game counts down
  const roundKey = room && room.start > 0 ? room.round : 0;
  useEffect(() => {
    if (roundKey) setLobby(false);
  }, [roundKey]);
  const makeRoom = () => {
    const n = name.trim();
    if (!n) return setMsg("TYPE YOUR NAME FIRST");
    write(NAME_KEY, n);
    void duelCall("make", { name: n });
  };
  const joinRoom = () => {
    const n = name.trim();
    if (!n) return setMsg("TYPE YOUR NAME FIRST");
    if (code.length !== 4) return setMsg("THE CODE HAS 4 LETTERS");
    write(NAME_KEY, n);
    void duelCall("join", { code, name: n });
  };
  const leaveRoom = () => {
    netRef.current = { room: null, off: 0 };
    setRoom(null);
    setLobby(false);
    setMsg("");
  };
  const invite = async () => {
    if (!room) return;
    const url = `${window.location.origin}/games/pink-high?room=${room.code}`;
    const line = `Outlive me at PINK HIGH. Room code ${room.code}:`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "PINK HIGH", text: line, url });
        return;
      }
    } catch {
      return; // (they closed the share sheet)
    }
    try {
      await navigator.clipboard.writeText(`${line} ${url}`);
      setMsg("LINK COPIED: PASTE IT TO YOUR FRIEND");
    } catch {
      setMsg(url);
    }
  };
  const toggleMute = () => {
    const on = !mutedRef.current;
    setMuted(on);
    write(MUTE_KEY, on ? "1" : "0");
  };

  toggleMuteRef.current = toggleMute;

  // ---------- THE GAME ----------
  useEffect(() => {
    const cv = canvasRef.current;
    const box = boxRef.current;
    if (!cv || !box) return;
    const c = cv.getContext("2d");
    if (!c) return;
    let H = 180;
    let hudK = 2; // how big the corner things are drawn: 2 = the game's own pixel size, 1 = half of that
    const slowPhone = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
    SHARP = slowPhone ? 3 : 4;
    let finish = new Finish();
    const watch = new Watch();
    const fit = () => {
      // 320 wide always; as tall as the screen's shape (a phone held upright gets a tall playfield)
      const r = box.getBoundingClientRect();
      // A screen WIDER than the game's normal shape (a phone held sideways): the game gets wider instead of leaving
      // empty strips left and right. You see a bit more of the world to the sides.
      const shape = r.width / Math.max(1, r.height);
      W = shape > 320 / 180 ? Math.min(480, Math.round((180 * shape) / 2) * 2) : 320;
      H = Math.max(180, Math.min(720, Math.round((W * r.height) / Math.max(1, r.width))));
      if (cv.width !== W * SHARP || cv.height !== H * SHARP) finish = new Finish();
      if (cv.width !== W * SHARP) cv.width = W * SHARP;
      if (cv.height !== H * SHARP) cv.height = H * SHARP;
      c.imageSmoothingEnabled = false;
      // THE CORNERS (hearts, the joint, the clock, the map, kills, your tool): half size on a big screen so the game gets
      // the attention. On a phone they stay as they were, or they'd be too small to read.
      hudK = r.width >= 900 ? SHARP / 2 : SHARP;
    };
    fit();
    // TURNING THE PHONE: a phone says "I turned" a moment BEFORE its screen has its new shape, so one measurement
    // right away got the old shape (the game then sat in a small box until you reloaded). It's measured again a few
    // times after the turn, and whenever the game's box itself changes size.
    const fitTimers: number[] = [];
    const fitSoon = () => {
      fit();
      for (const ms of [120, 350, 800]) fitTimers.push(window.setTimeout(fit, ms));
    };
    window.addEventListener("resize", fitSoon);
    window.addEventListener("orientationchange", fitSoon);
    document.addEventListener("fullscreenchange", fitSoon);
    const fitWatch = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => fit()) : null;
    fitWatch?.observe(box);
    const top0 = () => Math.floor((H - 180) / 2); // the menus are 180 tall: on a tall screen they sit in the middle

    // ---------- pictures ----------
    // every drawing is made the first time it's needed and kept
    const pics = new Map<string, Pic>();
    const pic = (key: string, make: () => Pic) => {
      let v = pics.get(key);
      if (!v) pics.set(key, (v = make()));
      return v;
    };
    const man = (skin: number, phase: number, moving: boolean, roll = false) => {
      const f = moving ? Math.floor((((phase % 1) + 1) % 1) * WALK_FRAMES) : 0;
      return pic(`man${skin}-${moving ? f : roll ? "roll" : "still"}`, () => drawPlayer(SKINS[skin].pal, f / WALK_FRAMES, moving, SHARP, roll));
    };
    const mobPic = (kind: string, boss: number, t: number) => {
      const f = Math.floor((((t % 1) + 1) % 1) * MOB_FRAMES);
      return boss >= 0 ? pic(`boss${boss}-${f}`, () => drawBoss(boss, f / MOB_FRAMES, SHARP)) : pic(`${kind}-${f}`, () => drawMob(kind, f / MOB_FRAMES, SHARP));
    };
    const whitePics = new WeakMap<Pic, Pic>();
    const whiteOf = (p: Pic) => {
      let v = whitePics.get(p);
      if (!v) whitePics.set(p, (v = tinted(p, "#ffffff")));
      return v;
    };
    // the floors: the one you're on, and the next one being painted while you play
    const floors = new Map<number, Floor>();
    const hueOf = (stage: number) => (Math.floor(stage / ZONES.length) * 100) % 360; // (the second time round: other colours)
    const floorFor = (stage: number) => {
      let f = floors.get(stage);
      if (!f) floors.set(stage, (f = new Floor(stage % ZONES.length, hueOf(stage), Math.min(4, SHARP))));
      return f;
    };

    // ---------- the shop: buds + skins (the same PINK SHOP as the other games) ----------
    const shop = makeShop(SHOP_KEY, HIGH_SHOP_ROWS);
    // (once: the buds and skins saved the old way move into the shop)
    const oldBuds = Number(read(BUDS_KEY)) || 0;
    if (oldBuds > 0 || read(SKINS_KEY)) {
      shop.add(oldBuds);
      (read(SKINS_KEY) || "").split(",").forEach((x) => {
        const k = SKINS[Number(x)];
        if (x !== "" && k && k.price > 0) shop.give(`skin:${k.id}`);
      });
      const worn = SKINS[Number(read(SKIN_KEY)) || 0];
      if (worn && shop.level(`skin:${worn.id}`) > 0) shop.wear(`skin:${worn.id}`);
      try {
        localStorage.removeItem(BUDS_KEY);
        localStorage.removeItem(SKINS_KEY);
        localStorage.removeItem(SKIN_KEY);
      } catch {}
    }
    const sid = (i: number) => `skin:${SKINS[i].id}`;
    const has = (i: number) => shop.level(sid(i)) > 0;
    const wornIx = () => Math.max(0, SKINS.findIndex((k) => `skin:${k.id}` === shop.wearing("skin")));
    let skinSel = wornIx(); // the one you're looking at on the start screen
    const lookAt = (i: number) => {
      skinSel = (i + SKINS.length) % SKINS.length;
      if (has(skinSel)) shop.wear(sid(skinSel));
      tone(700, 700, 0.03);
    };
    const buySkin = () => {
      const sk = SKINS[skinSel];
      if (has(skinSel)) return;
      if (shop.money() < sk.price) {
        tone(200, 120, 0.15, "sawtooth", 0.05);
        shopMsg = `YOU NEED ${sk.price - shop.money()} MORE BUDS`;
        shopMsgT = 2;
        return;
      }
      shop.buy(sid(skinSel), sk.price);
      shopMsg = `${sk.name} IS YOURS!`;
      shopMsgT = 2;
      tone(523, 523, 0.08);
      tone(784, 1046, 0.2, "square", 0.04, 0.08);
    };
    let shopMsg = "";
    let shopMsgT = 0;
    // THE SHOP SCREEN (from the pause menu, or S on the start / game over screen)
    const shopUi = { open: false, fromPause: false, ui: newShopUi(HIGH_SHOP_ROWS) };
    const openShop = (fromPause: boolean) => {
      shopUi.open = true;
      shopUi.fromPause = fromPause;
      shopUi.ui.msg = "";
      keys.clear();
      tone(700, 700, 0.03);
    };
    const closeShop = () => {
      shopUi.open = false;
      skinSel = wornIx();
      tone(700, 700, 0.03);
    };
    const shopHooks: ShopHooks = {
      money: shop.money,
      moneyName: "BUDS",
      icon: (g, x, y) => {
        g.fillStyle = "#1a5a1a";
        g.fillRect(x + 1, y + 2, 6, 5);
        g.fillStyle = GREEN;
        g.fillRect(x + 2, y + 1, 4, 5);
        g.fillRect(x + 1, y + 3, 1, 2);
        g.fillRect(x + 6, y + 3, 1, 2);
      },
      level: shop.level,
      worn: shop.worn,
      buy: shop.buy,
      wear: shop.wear,
      preview: (g, id, box, t) => {
        const i = Math.max(0, SKINS.findIndex((k) => `skin:${k.id}` === (id ?? shop.wearing("skin"))));
        const img = man(i, Math.max(0, t) * 1.3, true);
        const w = Math.min(84, Math.floor(box.w * 0.95));
        g.drawImage(img, Math.round(box.x + box.w / 2 - w / 2), Math.round(box.y + box.h / 2 - w / 2), w, w);
      },
      sound: (w) => {
        if (w === "buy") {
          tone(523, 523, 0.08);
          tone(784, 1046, 0.2, "square", 0.04, 0.08);
        } else if (w === "no") tone(200, 120, 0.15, "sawtooth", 0.05);
        else tone(700, 700, 0.03);
      },
    };
    // THE PAUSE MENU AND THE SHOP are made for a 320 x 150 screen. On a big screen they're drawn in the small corner
    // pixels (half size, see hudK), as a window in the middle, so their text isn't huge. On a phone they fill the width.
    const menuBox = () => {
      const k = SHARP / hudK; // menu pixels per game pixel
      return { k, ox: Math.floor((W * k - 320) / 2), oy: Math.floor((H * k - 150) / 2) };
    };
    // a click / tap, counted in the menu's own pixels
    const menuAt = (p: { x: number; y: number }) => {
      const m = menuBox();
      return { x: p.x * m.k - m.ox, y: p.y * m.k - m.oy };
    };
    const menuDraw = (draw: () => void) => {
      const m = menuBox();
      c.save();
      c.setTransform(hudK, 0, 0, hudK, 0, 0);
      c.translate(m.ox, m.oy);
      draw();
      c.restore();
    };
    let pauseRow = 0;

    // ---------- sound + music ----------
    let ac: AudioContext | null = null;
    const tone = (f0: number, f1: number, t: number, type: OscillatorType = "square", v = 0.04, at = 0) => {
      if (mutedRef.current) return;
      try {
        if (!ac) ac = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
        const o = ac.createOscillator();
        const g = ac.createGain();
        const st = ac.currentTime + at;
        o.type = type;
        o.frequency.setValueAtTime(f0, st);
        o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), st + t);
        g.gain.setValueAtTime(v, st);
        g.gain.exponentialRampToValueAtTime(0.0001, st + t);
        o.connect(g);
        g.connect(ac.destination);
        o.start(st);
        o.stop(st + t + 0.02);
      } catch {}
    };
    let song: HTMLAudioElement | null = null;
    let beatAt = Math.floor(Math.random() * BEATS.length);
    // the next beat in the list (when one ends, and when you reach a new zone)
    const nextSong = () => {
      beatAt = (beatAt + 1) % BEATS.length;
      try {
        song?.pause();
        const a = new Audio(BEATS[beatAt]);
        a.volume = mutedRef.current ? 0 : MUSIC_VOLUME;
        a.addEventListener("ended", () => {
          if (song === a) nextSong();
        });
        song = a;
        void a.play().catch(() => {});
      } catch {}
    };
    // a run starts: if a beat is already on, it just carries on
    const keepSong = () => {
      if (!song) nextSong();
      else if (song.paused) void song.play().catch(() => {});
    };
    const stopSong = () => {
      try {
        song?.pause();
      } catch {}
      song = null;
    };

    // ---------- state ----------
    let best = Number(read(BEST_KEY)) || 0; // tenths of a second
    const fresh = () => ({
      mode: "ready" as "ready" | "play" | "dead",
      t: 0,
      time: 0,
      px: 0,
      py: 0,
      face: 1,
      walk: 0,
      hp: START_HEARTS,
      maxHp: START_HEARTS,
      inv: 0,
      dash: 0,
      dashCd: 0,
      ddx: 1,
      ddy: 0,
      ang: 0,
      lvl: 1,
      xp: 0,
      got: 0, // buds picked up this run
      kills: 0,
      high: 0,
      stage: 0, // 0 = the first one, and on and on
      zone: 0, // which place that is (the five places repeat)
      tool: 0,
      joints: 0, // joints filled in this stage
      stageT: 0, // seconds in this stage
      stepT: 0, // seconds since the stage last moved on
      calm: 2, // seconds of quiet left (at the start of a stage)
      boss: null as Mob | null,
      bossT: 0, // the boss is on its way
      down: 0, // the boss just went down: a moment to breathe before you float up
      rise: 0, // floating up into the next stage
      rose: true, // (the new place has already come into view)
      rushT: 0,
      eliteT: 12,
      pull: 0, // every bud flies to you
      slow: 0,
      camX: 0,
      camY: 0,
      moving: false,
      zaps: [] as Zap[],
      gifts: [] as Gift[],
      ghosts: [] as Ghost[],
      waves: [] as Wave[],
      ups: {} as Record<string, number>,
      mobs: [] as Mob[],
      shots: [] as Shot[],
      buds: [] as { x: number; y: number; t: number }[],
      parts: [] as Part[],
      pops: [] as Pop[],
      comets: [] as { x: number; y: number; a: number; warn: number; life: number }[],
      orbs: [] as Orb[],
      darts: [] as Dart[],
      hx: 0, // which way you've been heading lately (a smoothed direction, 0 = standing or zigzagging)
      hy: 0,
      spawnT: 1,
      cometT: 6,
      shake: 0,
      flash: 0,
      banner: "",
      bannerT: 0,
      bannerC: PINK,
      pick: null as null | { opts: number[]; row: number; t: number; title: string },
      paused: false,
      newBest: false,
      versus: false, // this run is a HEAD TO HEAD round
      won: false,
    });
    let s = fresh();
    let vsRound = 0; // the room's round this device has started
    const up = (id: string) => s.ups[id] || 0;
    const need = () => 4 + s.lvl * 3; // buds to fill this joint
    const spikes = () => START_SPIKES + up("spike");
    const radius = () => RING_RADIUS + up("range") * 5;
    const spin = () => RING_SPIN * (1 + up("spin") * 0.2);
    const dmg = () => (1 + up("sharp")) * (1 + s.tool * 0.6 + Math.max(0, s.stage - 4) * 0.4);
    const jointsHere = () => JOINTS[Math.min(s.stage, JOINTS.length - 1)];
    const orbR = () => 2.5 + s.tool * 0.8;
    const edge = () => Math.hypot(W, H) / 2 + 24; // just off the screen: where monsters come from
    const maxShots = () => 45 + Math.min(5, s.stage) * 15; // never more shots in the air than this, so there is always a way through

    // ---------- input ----------
    const keys = new Set<string>();
    const stick = { on: false, id: -1, ox: 0, oy: 0, x: 0, y: 0 };
    // a phone or tablet: show the finger instructions straight away (before, the first screen talked about W A S D and SPACE until you touched it)
    let touchSeen = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    const toC = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const sc = Math.min(r.width / W, r.height / H); // (the canvas uses objectFit: contain)
      return { x: (e.clientX - r.left - (r.width - W * sc) / 2) / sc, y: (e.clientY - r.top - (r.height - H * sc) / 2) / sc };
    };
    const pushDir = () => {
      let ix = 0;
      let iy = 0;
      if (keys.has("a") || keys.has("arrowleft")) ix--;
      if (keys.has("d") || keys.has("arrowright")) ix++;
      if (keys.has("w") || keys.has("arrowup")) iy--;
      if (keys.has("s") || keys.has("arrowdown")) iy++;
      if (stick.on && Math.hypot(stick.x, stick.y) > 0.2) {
        ix = stick.x;
        iy = stick.y;
      }
      return { ix, iy, il: Math.hypot(ix, iy) };
    };
    // THE DODGE: a quick jump + roll the way you're walking. Nothing can hurt you while you're in the air
    const doDash = () => {
      if (s.mode !== "play" || s.pick || s.paused || s.dashCd > 0) return;
      const d = pushDir();
      s.ddx = d.il > 0 ? d.ix / d.il : s.face;
      s.ddy = d.il > 0 ? d.iy / d.il : 0;
      s.dash = DASH_TIME;
      s.dashCd = DASH_WAIT;
      tone(500, 1100, 0.1, "square", 0.03);
      s.waves.push({ x: s.px, y: s.py + 5, t: 0, life: 0.3, to: 13, col: "#ffffff" });
      // THE HOP SHOT: a spike at the closest monster (MULTI SHOT: one more for each of the next closest)
      const near = s.mobs
        .filter((m) => m.hp > 0)
        .map((m) => ({ m, d: Math.hypot(m.x - s.px, m.y - s.py) }))
        .filter((x) => x.d < SHOT_RANGE)
        .sort((a, b) => a.d - b.d)
        .slice(0, 1 + up("multi"));
      for (const { m, d: far } of near) s.darts.push({ x: s.px, y: s.py, vx: ((m.x - s.px) / (far || 1)) * SHOT_SPEED, vy: ((m.y - s.py) / (far || 1)) * SHOT_SPEED, life: 1.1 });
      if (near.length) tone(1100, 700, 0.06, "square", 0.025);
    };
    const banner = (text: string, col: string, t = 2.2) => {
      s.banner = text;
      s.bannerC = col;
      s.bannerT = t;
    };
    const start = (versus: boolean) => {
      boardRef.current?.hide();
      s = fresh();
      s.mode = "play";
      s.versus = versus;
      banner(versus ? "LAST ONE ALIVE WINS" : "STAGE 1: " + ZONES[0].name, versus ? YELLOW : PINK);
      tone(300, 900, 0.25);
      keepSong();
    };
    const canStart = () => !shopUi.open && !boardRef.current?.busy() && !lobbyRef.current && !netRef.current.room && (s.mode === "ready" || (s.mode === "dead" && s.t > 1.3));
    const choose = (i: number) => {
      if (!s.pick || s.pick.t < 0.35) return;
      const u = UPS[s.pick.opts[i]];
      if (!u) return;
      s.ups[u.id] = up(u.id) + 1;
      if (u.id === "heart") {
        s.maxHp++;
        s.hp = s.maxHp;
      }
      if (u.id === "munch") s.hp = s.maxHp;
      s.pick = null;
      s.inv = Math.max(s.inv, 1);
      pop(s.px, s.py - 14, `${u.name[0]} ${u.name[1]}`.trim(), u.color);
      tone(600, 1200, 0.15);
    };
    const cardAt = (x: number, y: number) => {
      const y0 = top0() + 44;
      for (let i = 0; i < 3; i++) if (x >= cardX(i) && x < cardX(i) + CARD_W && y >= y0 && y < y0 + CARD_H) return i;
      return -1;
    };
    // the pause menu's rows (the same four as in every PINKMANE game)
    const pauseChoose = () => {
      const pick = PAUSE_ROWS[pauseRow];
      if (pick === "NEXT SONG") return nextSong(); // (this game plays its own beats)
      if (pick === "RESUME") return setPause(false);
      if (pick === "SHOP") return openShop(true);
      shop.add(s.got); // leaving this run: keep its buds
      s.got = 0;
      s.paused = false;
      if (pick === "RESTART") start(false);
      else {
        // GAME MENU: back to the games list on the main page
        s = fresh();
        stopSong();
        try {
          sessionStorage.setItem("pinkmane-open-games", "1");
        } catch {}
        window.location.href = "/";
      }
    };
    const setPause = (on: boolean) => {
      if (s.mode !== "play" || s.pick || s.versus) return; // (a HEAD TO HEAD round can't be paused)
      s.paused = on;
      pauseRow = 0;
      keys.clear();
      stick.on = false;
      stick.x = stick.y = 0;
    };
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return; // typing your name / a room code
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      if (lobbyRef.current) return;
      if (shopUi.open) {
        // the shop: up / down / OK / ESC
        if (e.repeat && (e.key === "Enter" || e.key === " ")) return;
        if (shopKey(HIGH_SHOP_ROWS, shopUi.ui, shopHooks, e.key) === "close") closeShop();
        return;
      }
      if (k === "m" && !e.repeat) {
        toggleMuteRef.current();
        return;
      }
      if (s.paused) {
        // UP / DOWN / OK move and pick on the pause menu, ESC / P = back to the game
        const pm = { row: pauseRow };
        const did = pauseKey(pm, PAUSE_ROWS.length, e.key);
        pauseRow = pm.row;
        if (did === "move") tone(700, 700, 0.03);
        else if (!e.repeat && did === "choose") pauseChoose();
        else if (!e.repeat && did === "resume") setPause(false);
        return;
      }
      if (s.pick) {
        if (k === "1" || k === "2" || k === "3") choose(Number(k) - 1);
        else if (k === "arrowleft" || k === "a") s.pick.row = (s.pick.row + 2) % 3;
        else if (k === "arrowright" || k === "d") s.pick.row = (s.pick.row + 1) % 3;
        else if (k === "enter" || k === " ") choose(s.pick.row);
        return;
      }
      if (e.repeat) return;
      if ((k === "p" || k === "escape") && s.mode === "play") {
        setPause(true);
        return;
      }
      // the start + game over screen: S / DOWN = the shop
      if ((k === "s" || k === "arrowdown") && s.mode !== "play" && canStart()) {
        openShop(false);
        return;
      }
      if (s.mode === "ready" && canStart()) {
        // the start screen: LEFT / RIGHT = the other skin, B = buy it
        if (k === "arrowleft" || k === "a") return lookAt(skinSel - 1);
        if (k === "arrowright" || k === "d") return lookAt(skinSel + 1);
        if (k === "b") return buySkin();
      }
      if (s.mode !== "play") {
        if ((k === " " || k === "enter") && canStart()) start(false);
        return;
      }
      if (k === " " || k === "shift") {
        doDash();
        return;
      }
      keys.add(k);
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const onBlur = () => {
      keys.clear();
      setPause(true);
    };
    const onHidden = () => {
      if (document.hidden) setPause(true);
    };
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement | null)?.closest("button, a, input, .ph-lobby")) return; // (the buttons on top of the game)
      if (lobbyRef.current || boardRef.current?.busy()) return;
      e.preventDefault();
      const p = toC(e);
      const touch = e.pointerType !== "mouse";
      if (touch) touchSeen = true;
      if (s.pick) {
        const i = cardAt(p.x, p.y);
        if (i >= 0) choose(i);
        return;
      }
      if (shopUi.open) {
        const q = menuAt(p);
        if (shopTap(HIGH_SHOP_ROWS, shopUi.ui, shopHooks, q.x, q.y, 320, 150) === "close") closeShop();
        return;
      }
      if (s.paused) {
        // a click / tap on a pause menu row picks it
        const q = menuAt(p);
        const r = pauseTapRow(q.x, q.y, 320, PAUSE_ROWS.length);
        if (r >= 0) {
          pauseRow = r;
          pauseChoose();
        }
        return;
      }
      if (s.mode === "ready" && canStart()) {
        // the skin picker on the start screen
        const y0 = top0();
        if (p.y >= y0 + 46 && p.y < y0 + 94 && Math.abs(p.x - W / 2) < 70) {
          if (p.x < W / 2 - 24) return lookAt(skinSel - 1);
          if (p.x > W / 2 + 24) return lookAt(skinSel + 1);
        }
        if (!has(skinSel) && p.y >= y0 + 92 && p.y < y0 + 118) return buySkin();
      }
      if (s.mode !== "play") {
        if (canStart()) start(false);
        return;
      }
      if (touch && p.x > W - 26 && p.y < 16) return setPause(true); // the little pause sign next to the clock
      if (touch && p.x > W - 58 && p.y > H - 58) return doDash(); // the DASH button
      if (touch && !stick.on) {
        stick.on = true;
        stick.id = e.pointerId;
        stick.ox = p.x;
        stick.oy = p.y;
        stick.x = stick.y = 0;
      }
    };
    const onMove = (e: PointerEvent) => {
      const p = toC(e);
      if (s.pick && e.pointerType === "mouse") {
        const i = cardAt(p.x, p.y);
        if (i >= 0) s.pick.row = i;
      }
      if (!stick.on || e.pointerId !== stick.id) return;
      let dx = p.x - stick.ox;
      let dy = p.y - stick.oy;
      const l = Math.hypot(dx, dy);
      if (l > 16) {
        // (the stick follows your thumb)
        stick.ox += dx - (dx / l) * 16;
        stick.oy += dy - (dy / l) * 16;
        dx = (dx / l) * 16;
        dy = (dy / l) * 16;
      }
      stick.x = dx / 16;
      stick.y = dy / 16;
    };
    const stickOff = (e: PointerEvent) => {
      if (e.pointerId === stick.id) {
        stick.on = false;
        stick.x = stick.y = 0;
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onHidden);
    box.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", stickOff);
    window.addEventListener("pointercancel", stickOff);

    // ---------- helpers ----------
    const burst = (x: number, y: number, n: number, cols: string[], sp: number, size = 1) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283;
        const v = sp * (0.3 + Math.random());
        s.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.25 + Math.random() * 0.4, col: cols[(Math.random() * cols.length) | 0], size });
      }
    };
    const pop = (x: number, y: number, text: string, col: string) => s.pops.push({ x, y, text, col, life: 1 });
    const shot = (x: number, y: number, a: number, v: number, col: string, r = 2) => {
      if (s.shots.length < maxShots()) s.shots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 4.5, col, r });
    };
    const spawn = (elite = false) => {
      // ONE MORE KIND OF MONSTER WITH EVERY JOINT of a stage
      const all = ZONES[s.zone].mobs;
      const mobs = all.slice(0, Math.min(all.length, 1 + s.joints + (s.stage > 4 ? 2 : 0)));
      const kind = mobs[mobs.length < 2 || Math.random() < 0.55 ? 0 : (1 + Math.random() * (mobs.length - 1)) | 0];
      // when you keep running one way, most of them come from where you're HEADING (so you can't just outrun everything)
      const going = Math.hypot(s.hx, s.hy);
      const a = going > 0.5 && Math.random() < 0.75 ? Math.atan2(s.hy, s.hx) + (Math.random() - 0.5) * 2.2 : Math.random() * 6.283;
      const R = edge() + Math.random() * 30;
      addMob(kind, s.px + Math.cos(a) * R, s.py + Math.sin(a) * R, elite);
    };
    // HOW HOT IT IS: rises inside a stage, and every new stage starts a step higher. (It used to be only the clock, so
    // anybody who was a bit behind got run over.) It counts in "seconds": stage 1 goes 0 to 75, stage 2 goes 34 to 109...
    const heat = () => s.stage * HEAT_STEP + Math.min(75, s.stageT);
    const tough = () => 1 + heat() / TOUGHER_EVERY + s.stage * 0.2; // they get tougher the longer you last
    const addMob = (kind: string, x: number, y: number, elite = false, hpK = 1) => {
      const d = MOBS[kind];
      const hp = d.hp * tough() * hpK * (elite ? 4 : 1);
      const m: Mob = { boss: -1, elite, z: 0, mode: 0, mt: 0, full: hp, face: 1, kind, x, y, hp, r: d.r * (elite ? 1.5 : 1), hit: 0, flash: 0, kx: 0, ky: 0, atk: 1 + Math.random() * 2, wind: 0, dx: 0, dy: 0, n: 0, side: Math.random() < 0.5 ? 1 : -1, t: Math.random() * 9 };
      s.mobs.push(m);
      return m;
    };

    // ---------- THE STAGES ----------
    // THE RUSH: a circle of them closes in from all sides, with one way out
    const rush = () => {
      s.rushT = 2.5;
      banner("RUSH!", RED, 1.8);
      tone(220, 440, 0.18, "sawtooth", 0.05);
      tone(220, 440, 0.18, "sawtooth", 0.05, 0.22);
      const kind = ["slime", "rat", "bird", "alien", "skull"][s.zone], n = s.zone === 3 ? 9 + Math.min(8, s.stage) : 12 + Math.min(8, s.stage), out = Math.random() * 6.283, R = Math.min(edge(), 190);
      for (let i = 0; i < n; i++) {
        const a = out + 0.8 + (i / (n - 1)) * 4.68;
        addMob(kind, s.px + Math.cos(a) * R, s.py + Math.sin(a) * R, false, 0.6);
      }
    };
    const callBoss = () => {
      const b = s.stage % BOSSES.length;
      const a = Math.random() * 6.283, R = Math.min(edge() - 10, 150);
      const m = addMob("slime", s.px + Math.cos(a) * R, s.py + Math.sin(a) * R);
      m.kind = `boss${b}`;
      m.boss = b;
      m.r = 11;
      // (somewhere between "a fixed amount of health" and "a fixed number of hits": hitting hard helps, but he's never gone in a blink)
      m.hp = m.full = (BOSS_TOUGH + s.stage * 9) * Math.sqrt(dmg() * (1 + s.stage * 1.1));
      m.atk = 1.4;
      m.mt = 1;
      s.boss = m;
      s.stepT = 0;
    };
    const bossDown = (m: Mob) => {
      s.boss = null;
      s.down = 1.5;
      s.slow = s.versus ? 0 : 0.7;
      s.shake = 0.6;
      s.pull = 3;
      s.shots = [];
      s.zaps = [];
      s.comets = [];
      for (let i = 0; i < 3; i++) s.waves.push({ x: m.x, y: m.y, t: -i * 0.12, life: 0.7, to: 150 - i * 30, col: i % 2 ? "#ffffff" : BOSS_COL[m.boss] });
      burst(m.x, m.y, 90, [BOSS_COL[m.boss], "#fff", PINK], 150, 2);
      const n = 10 + s.stage * 2;
      for (let i = 0; i < n; i++) s.buds.push({ x: m.x + (Math.random() - 0.5) * 40, y: m.y + (Math.random() - 0.5) * 40, t: Math.random() * 6 });
      // everybody else runs out of steam with him
      for (const o of s.mobs)
        if (o !== m && o.hp > 0) {
          o.hp = 0;
          burst(o.x, o.y, 8, [MOBS[o.kind]?.col ?? PINK, "#fff"], 60);
          s.buds.push({ x: o.x, y: o.y, t: 0 });
        }
      banner(`${BOSSES[m.boss]} IS DOWN!`, GREEN, 1.6);
      tone(300, 60, 0.7, "sawtooth", 0.08);
      [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.12, "square", 0.045, 0.3 + i * 0.1));
      buzz();
    };
    // the new place comes into view
    const arrive = () => {
      s.stage++;
      s.zone = s.stage % ZONES.length;
      s.joints = 0;
      s.stepT = 0;
      s.stageT = 0;
      s.calm = 7;
      s.eliteT = ELITE_EVERY;
      const tool = Math.min(TOOLS.length - 1, s.stage);
      if (s.hp < s.maxHp) pop(s.px, s.py - 24, "HEARTS FULL!", "#ff4a6a");
      s.hp = s.maxHp; // a new stage is a jump in how hard it is, so you arrive with ALL YOUR HEARTS FULL
      const lap = Math.floor(s.stage / ZONES.length);
      banner(`STAGE ${s.stage + 1}: ${ZONES[s.zone].name}${lap ? " " + "+".repeat(Math.min(3, lap)) : ""}`, YELLOW, 3);
      if (tool !== s.tool) {
        s.tool = tool;
        pop(s.px, s.py - 36, `NEW: ${TOOLS[tool]}`, ICE);
      }
      nextSong();
      floors.forEach((_, k) => {
        if (k !== 0 && k < s.stage) floors.delete(k);
      });
      pics.forEach((_, k) => {
        if (k.startsWith("prop") || k.startsWith("boss")) pics.delete(k);
      });
    };
    const zap = (x: number, y: number, warn: number, r = 13) => s.zaps.push({ x, y, r, warn, life: 0.28 });

    // THE BOSSES. Every attack shows itself first (a flash, a circle on the floor), then it comes. Gives back which way he wants to go.
    const bossStep = (m: Mob, dt: number, dist: number, ux: number, uy: number): { wx: number; wy: number; sp: number } => {
      const lap = Math.floor(s.stage / BOSSES.length), mad = m.hp < m.full * 0.4 ? 0.7 : 1, fast = 1 + lap * 0.12, aim = Math.atan2(uy, ux);
      let wx = ux, wy = uy, sp = 0;
      m.mt -= dt;
      const ring = (n: number, v: number, col: string, gap = -1, turnBy = 0) => {
        for (let i = 0; i < n; i++) if (gap < 0 || (i - gap + n) % n > 2) shot(m.x, m.y, turnBy + (i / n) * 6.283, v * fast, col);
      };
      if (m.boss === 0) {
        // KING SLIME: squats, then jumps to where you stand. The circle shows where he lands
        if (m.mode === 0) {
          if (m.mt <= 0) {
            m.mode = 1;
            m.mt = 0.8;
            const l = Math.min(1, 120 / dist);
            m.dx = (s.px - m.x) * l;
            m.dy = (s.py - m.y) * l;
            tone(180, 520, 0.3, "square", 0.03);
          }
        } else {
          m.z = Math.sin(Math.max(0, Math.min(1, 1 - m.mt / 0.8)) * Math.PI) * 34;
          m.x += (m.dx / 0.8) * dt;
          m.y += (m.dy / 0.8) * dt;
          if (m.mt <= 0) {
            m.mode = 0;
            m.mt = 1.1 * mad;
            m.z = 0;
            m.n++;
            s.shake = Math.max(s.shake, 0.25);
            s.waves.push({ x: m.x, y: m.y + 8, t: 0, life: 0.4, to: 38, col: GREEN });
            ring(8 + lap * 3, 46, GREEN, -1, m.n * 0.4);
            tone(120, 40, 0.25, "sawtooth", 0.06);
            if (m.n % 3 === 0 && s.mobs.length < 30) for (const k of [-1, 1]) addMob("slime", m.x + k * 16, m.y + 6);
          }
        }
      } else if (m.boss === 1) {
        // THUNDERHEAD: keeps away, lightning on the floor where you are and where you're going, then rain
        sp = 26 * fast;
        if (dist < 78) wx = -ux - uy * 0.8 * m.side, (wy = -uy + ux * 0.8 * m.side);
        if (m.mt <= 0) {
          m.n++;
          if (m.n % 3) {
            zap(s.px, s.py, 0.85);
            zap(s.px + s.hx * 46, s.py + s.hy * 46, 1.05);
            for (let i = 0; i < 1 + lap + (mad < 1 ? 2 : 0); i++) zap(s.px + (Math.random() - 0.5) * 110, s.py + (Math.random() - 0.5) * 90, 0.9 + i * 0.12);
            m.mt = 1.7 * mad;
          } else {
            for (let i = -3; i <= 3; i++) shot(m.x, m.y + 6, aim + i * 0.24, 62 * fast, ICE);
            m.mt = 1.5 * mad;
            m.side *= -1;
          }
        }
      } else if (m.boss === 2) {
        // THE ALL-SEER: rings with a hole to slip through, then he throws himself at you
        sp = 15 * fast;
        if (m.wind > 0) {
          m.wind -= dt;
          sp = 0;
          if (m.wind <= 0) m.mode = 1, (m.mt = 0.9);
        } else if (m.mode === 1) {
          wx = m.dx;
          wy = m.dy;
          sp = 165 * fast;
          if (m.mt <= 0) m.mode = 0, (m.mt = 1);
        } else if (m.mt <= 0) {
          m.n++;
          if (m.n % 4) {
            ring(18 + lap * 2, 50, RED, Math.floor(Math.random() * 18), m.t);
            tone(160, 90, 0.2, "sawtooth", 0.035);
            m.mt = 1.25 * mad;
          } else {
            m.wind = 0.65;
            m.dx = ux;
            m.dy = uy;
            tone(300, 900, 0.5, "sawtooth", 0.03);
          }
        }
      } else if (m.boss === 3) {
        // THE MOTHERSHIP: circles you, sprays two arms, sends down aliens and calls comets
        sp = 34 * fast;
        const k = dist < 85 ? -0.5 : dist > 125 ? 0.7 : 0;
        wx = -uy * m.side + ux * k;
        wy = ux * m.side + uy * k;
        m.atk -= dt; // (counts down twice as fast as for the others)
        if (m.mode === 0 && m.atk <= 0) {
          for (let i = 0; i < 2 + (mad < 1 ? 1 : 0); i++) shot(m.x, m.y + 6, m.t * 2.1 * m.side + (i / (mad < 1 ? 3 : 2)) * 6.283, 46 * fast, YELLOW);
          m.atk = 0.26;
        }
        if (m.mt <= 0) {
          m.mode = m.mode ? 0 : 1;
          m.mt = m.mode ? 1.7 : 2.6;
          if (m.mode) {
            m.n++;
            if (m.n % 2) for (const q of [-1, 1]) addMob("alien", m.x + q * 12, m.y + 10);
            else s.cometT = 0;
            m.side *= -1;
          }
        }
      } else {
        // THE BAD TRIP: three charges in a row, then a flower of shots and strikes all around you
        sp = 20 * fast;
        if (m.wind > 0) {
          m.wind -= dt;
          sp = 0;
          if (m.wind <= 0) m.mode = 1, (m.mt = 0.55);
        } else if (m.mode === 1) {
          wx = m.dx;
          wy = m.dy;
          sp = 210 * fast;
          if (m.mt <= 0) {
            m.mode = 0;
            m.n++;
            m.mt = m.n % 3 ? 0.15 : 0.8;
            if (m.n % 3 === 0) m.mode = 2;
          }
        } else if (m.mt <= 0) {
          if (m.mode === 2) {
            ring(16 + lap * 2, 40, PINK, -1, m.t);
            ring(8, 62, "#5cf6ff", -1, m.t + 0.2);
            const o = Math.random() * 6.283;
            for (let i = 0; i < 4 + lap; i++) zap(s.px + Math.cos(o + i * 1.57) * 30, s.py + Math.sin(o + i * 1.57) * 30, 1);
            if (s.mobs.length < 30) addMob("skull", m.x, m.y + 14);
            m.mode = 0;
            m.mt = 1.6 * mad;
          } else {
            m.wind = 0.45 * (mad < 1 ? 0.85 : 1);
            m.dx = ux;
            m.dy = uy;
            tone(500, 1200, 0.25, "square", 0.025);
          }
        }
      }
      return { wx, wy, sp };
    };
    // the run is over (you ran out of hearts, or you won the HEAD TO HEAD round)
    const endRun = (won: boolean) => {
      s.mode = "dead";
      s.t = 0;
      s.won = won;
      s.pick = null;
      const score = Math.floor(s.time * 10);
      if (score > best) {
        best = score;
        s.newBest = true;
        write(BEST_KEY, String(best));
      }
      shop.add(s.got); // the buds you picked up go in your pocket (for skins)
      if (s.versus) {
        reportRef.current = { t: score, dead: true, round: vsRound };
        vsDeadRef.current();
      } else {
        const runT = s.time;
        const deadRun = s;
        // after the YOU CAME DOWN moment (and only if you haven't started a new run meanwhile)
        window.setTimeout(() => {
          if (s === deadRun) boardRef.current?.gameOver(score, runT);
        }, 1200);
      }
    };
    const hurt = () => {
      if (s.inv > 0 || s.dash > 0 || s.down > 0 || s.rise > 0 || s.mode !== "play") return;
      s.hp--;
      s.inv = 1.1;
      s.shake = 0.35;
      s.flash = 0.25;
      s.waves.push({ x: s.px, y: s.py, t: 0, life: 0.4, to: 40, col: RED });
      burst(s.px, s.py, 14, [RED, PINK, "#fff"], 70);
      tone(200, 60, 0.3, "sawtooth", 0.07);
      buzz();
      if (s.hp <= 0) {
        burst(s.px, s.py, 50, [PINK, "#d63cc8", "#fff", YELLOW], 110, 2);
        tone(400, 40, 0.8, "sawtooth", 0.08);
        endRun(false);
      }
    };
    const kill = (m: Mob) => {
      s.kills++;
      if (m.boss >= 0) return bossDown(m);
      const d = MOBS[m.kind];
      burst(m.x, m.y, m.elite ? 40 : 12, [d.col, d.col, "#fff"], m.elite ? 110 : 70, m.elite ? 2 : 1.4);
      s.waves.push({ x: m.x, y: m.y, t: 0, life: 0.25, to: m.elite ? 40 : 11, col: "#ffffff" });
      if (m.elite) {
        // a heart if you need one, otherwise the magnet or the bong
        const k = s.hp < s.maxHp && Math.random() < 0.65 ? 0 : Math.random() < 0.5 ? 1 : 2;
        s.gifts.push({ x: m.x, y: m.y, k, t: 0 });
        tone(660, 1320, 0.2, "square", 0.04);
      }
      for (let i = 0; i < d.xp; i++) s.buds.push({ x: m.x + (Math.random() - 0.5) * 8, y: m.y + (Math.random() - 0.5) * 8, t: Math.random() * 6 });
      if (m.kind === "skull") for (let i = 0; i < 6; i++) shot(m.x, m.y, i * 1.047, 45, PINK);
      tone(500 + Math.random() * 300, 150, 0.08, "square", 0.025);
    };
    // the stage goes one step further: with every joint you fill, or when JOINT_TIME has passed
    const stageOn = () => {
      if (s.boss || s.bossT > 0 || s.down > 0 || s.rise > 0) return;
      s.stepT = 0;
      s.joints++;
      if (s.joints >= jointsHere()) {
        s.bossT = 2.2;
        banner(`BOSS: ${BOSSES[s.stage % BOSSES.length]}`, RED, 2.4);
        tone(110, 82, 0.9, "sawtooth", 0.07);
        tone(110, 65, 1.1, "sawtooth", 0.07, 0.7);
      } else if (s.joints === RUSH_AT) rush();
    };
    const levelUp = () => {
      s.xp -= need();
      s.lvl++;
      tone(523, 523, 0.08);
      tone(659, 659, 0.08, "square", 0.04, 0.08);
      tone(784, 1046, 0.2, "square", 0.04, 0.16);
      // the stage goes on: joint by joint to the RUSH, then to the boss
      stageOn();
      offer("YOU GOT HIGHER!");
    };
    const offer = (title: string) => {
      // three upgrades to pick from
      const free = UPS.map((u, i) => i).filter((i) => up(UPS[i].id) < UPS[i].max && !(UPS[i].id === "munch" && s.hp >= s.maxHp));
      const opts: number[] = [];
      // ALWAYS ONE DAMAGE CARD among the three (as long as one is left to take), so you can always choose to hit harder
      const dmgCards = free.filter((i) => DMG_UPS.includes(UPS[i].id));
      if (dmgCards.length) {
        const d = dmgCards[(Math.random() * dmgCards.length) | 0];
        opts.push(d);
        free.splice(free.indexOf(d), 1);
      }
      while (opts.length < 3 && free.length) opts.push(free.splice((Math.random() * free.length) | 0, 1)[0]);
      // (shuffled, so the damage card isn't always the left one)
      for (let i = opts.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [opts[i], opts[j]] = [opts[j], opts[i]];
      }
      if (opts.length === 3) {
        s.pick = { opts, row: 1, t: 0, title };
        keys.clear();
        stick.on = false;
        stick.x = stick.y = 0;
      }
    };

    // ---------- update ----------
    const step = (dt: number) => {
      s.t += dt;
      if (s.slow > 0 && !s.pick && !s.paused) {
        // (the boss goes down in slow motion)
        s.slow -= dt;
        dt *= 0.35;
      }
      shopMsgT = Math.max(0, shopMsgT - dt);
      // HEAD TO HEAD: the room started a round -> everybody's run begins at the same moment
      const net = netRef.current;
      const room = net.room;
      if (room && room.start > 0 && room.round !== vsRound && room.win < 0 && Date.now() + net.off >= room.start) {
        vsRound = room.round;
        start(true);
        reportRef.current = { t: 0, dead: false, round: vsRound };
      }
      if (s.versus && !room && s.mode === "play") s.versus = false; // (you left the room: it's a normal run now)
      if (s.versus && s.mode === "play" && room && room.round === vsRound && room.win === room.seat) {
        // everybody else is out and you've passed their time: you win
        tone(523, 523, 0.1);
        tone(784, 1046, 0.4, "square", 0.05, 0.1);
        endRun(true);
      }
      if (s.paused) return;
      if (s.pick) {
        s.pick.t += dt;
        // (in HEAD TO HEAD the clock doesn't wait for you: an unpicked card picks itself after 6 seconds)
        if (s.versus && s.pick.t > 6) choose(s.pick.row);
        return;
      }
      s.shake = Math.max(0, s.shake - dt);
      s.flash = Math.max(0, s.flash - dt);
      s.bannerT = Math.max(0, s.bannerT - dt);
      for (const p of s.parts) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const drag = Math.pow(0.92, dt * 60); // (the same on a 60 and a 144 picture screen)
        p.vx *= drag;
        p.vy *= drag;
        p.life -= dt;
      }
      s.parts = s.parts.filter((p) => p.life > 0);
      for (const p of s.pops) {
        p.y -= 12 * dt;
        p.life -= dt;
      }
      s.pops = s.pops.filter((p) => p.life > 0);
      for (const w of s.waves) w.t += dt;
      s.waves = s.waves.filter((w) => w.t < w.life);
      for (const g of s.ghosts) g.life -= dt;
      s.ghosts = s.ghosts.filter((g) => g.life > 0);
      // THE CAMERA glides after you and looks a little ahead
      {
        const k = 1 - Math.exp(-dt * 9);
        s.camX += (s.px + s.hx * 14 - s.camX) * k;
        s.camY += (s.py + s.hy * 10 - s.camY) * k;
      }
      if (s.mode !== "play") return;
      s.time += dt;
      if (s.versus) reportRef.current = { t: Math.floor(s.time * 10), dead: false, round: vsRound };
      s.inv = Math.max(0, s.inv - dt);
      s.high += dt * (8 + s.lvl * 2); // metres up in the air

      // --- walk ---
      const { ix, iy, il } = pushDir();
      s.dashCd = Math.max(0, s.dashCd - dt);
      if (s.dash > 0) {
        // in the air: a fast hop with a pink trail
        s.dash -= dt;
        s.px += s.ddx * DASH_SPEED * dt;
        s.py += s.ddy * DASH_SPEED * dt;
        if (Math.abs(s.ddx) > 0.1) s.face = s.ddx > 0 ? 1 : -1;
        s.ghosts.push({ x: s.px, y: s.py - Math.sin((1 - s.dash / DASH_TIME) * Math.PI) * 9, face: s.face, roll: (1 - s.dash / DASH_TIME) * 6.283 * s.face, life: 0.22 });
        if (s.dash <= 0) s.inv = Math.max(s.inv, 0.08); // (a blink of safety when you land)
      } else if (il > 0) {
        const v = PLAYER_SPEED * (1 + up("feet") * 0.1) * Math.min(1, il) * dt;
        s.px += (ix / il) * v;
        s.py += (iy / il) * v;
        s.walk += dt * 2.3 * (1 + up("feet") * 0.1);
        if (Math.abs(ix) > 0.1) s.face = ix > 0 ? 1 : -1;
      }
      s.moving = il > 0;
      // (where you're heading: follows the way you actually moved this frame, slowly)
      {
        const mvx = s.dash > 0 ? s.ddx : il > 0 ? ix / il : 0;
        const mvy = s.dash > 0 ? s.ddy : il > 0 ? iy / il : 0;
        const k = Math.min(1, dt * 1.2);
        s.hx += (mvx - s.hx) * k;
        s.hy += (mvy - s.hy) * k;
      }
      // smoke from the joint
      if (Math.random() < dt * 9) s.parts.push({ x: s.px + s.face * 7, y: s.py - 1, vx: (Math.random() - 0.5) * 8, vy: -14 - Math.random() * 8, life: 0.8, col: Math.random() < 0.5 ? "#d8d0e0" : "#a89ab8", size: 1 });

      // --- the ring ---
      s.ang += spin() * dt;
      const orbs: Orb[] = [];
      const n = spikes();
      const R = radius();
      for (let i = 0; i < n; i++) {
        const a = s.ang + (i * 6.283) / n;
        orbs.push({ x: s.px + Math.cos(a) * R, y: s.py + Math.sin(a) * R });
      }
      if (up("ring2")) {
        const n2 = Math.max(2, Math.ceil(n / 2));
        for (let i = 0; i < n2; i++) {
          const a = -s.ang * 1.3 + (i * 6.283) / n2;
          orbs.push({ x: s.px + Math.cos(a) * R * 0.5, y: s.py + Math.sin(a) * R * 0.5 });
        }
      }
      s.orbs = orbs;

      // --- monsters ---
      const far = edge() + 140;
      for (const m of s.mobs) {
        if (m.hp <= 0) continue;
        const isBoss = m.boss >= 0;
        const d = isBoss ? BOSS_DEF : MOBS[m.kind];
        const dx = s.px - m.x;
        const dy = s.py - m.y;
        const dist = Math.hypot(dx, dy) || 1;
        m.hit -= dt;
        m.flash -= dt;
        m.atk -= dt;
        m.t += dt;
        let wx = dx / dist;
        let wy = dy / dist;
        let sp = d.sp * (1 + Math.min(0.5, heat() / 300));
        if (isBoss) {
          const b = bossStep(m, dt, dist, wx, wy);
          wx = b.wx;
          wy = b.wy;
          sp = b.sp;
        } else if (d.ai === "dash") {
          // flashes, then dashes in a straight line
          if (m.wind > 0) {
            m.wind -= dt;
            sp = 0;
            if (m.wind <= 0) m.n = 0.55;
          } else if (m.n > 0) {
            m.n -= dt;
            wx = m.dx;
            wy = m.dy;
            sp = 190;
          } else if (dist < 90 && m.atk <= 0) {
            m.wind = 0.5;
            m.dx = wx;
            m.dy = wy;
            m.atk = 2 + Math.random();
            tone(900, 1300, 0.15, "square", 0.02);
          }
        } else if (d.ai === "shoot") {
          // keeps its distance and shoots three drops
          if (dist < 70) {
            wx = -wx;
            wy = -wy;
          }
          if (m.atk <= 0 && dist < 150) {
            const a = Math.atan2(dy, dx);
            for (let i = -1; i <= 1; i++) shot(m.x, m.y + 3, a + i * 0.3, 55, ICE);
            m.atk = 2.4;
          }
        } else if (d.ai === "ring") {
          // a ring of bullets
          if (m.atk <= 0 && dist < 170) {
            for (let i = 0; i < 10; i++) shot(m.x, m.y, m.t + (i * 6.283) / 10, 48, RED);
            m.atk = 3;
            tone(160, 90, 0.2, "sawtooth", 0.03);
          }
        } else if (d.ai === "aim") {
          // circles you and fires little bursts
          if (dist < 95) {
            const tx = -wy * m.side;
            const ty = wx * m.side;
            wx = tx * 0.9 - wx * 0.2;
            wy = ty * 0.9 - wy * 0.2;
          }
          if (m.atk <= 0 && dist < 160) {
            shot(m.x, m.y, Math.atan2(dy, dx), 80, GREEN);
            m.n++;
            m.atk = m.n % 3 === 0 ? 2.2 : 0.18;
          }
        } else if (d.ai === "spiral") {
          // sprays a spiral
          if (m.atk <= 0) {
            shot(m.x, m.y, m.t * 2.6, 42, YELLOW);
            shot(m.x, m.y, m.t * 2.6 + 3.14, 42, YELLOW);
            m.n++;
            m.atk = m.n % 14 === 0 ? 2.5 : 0.16;
          }
        } else if (d.ai === "home") {
          wx += Math.cos(m.t * 4) * 0.6;
          wy += Math.sin(m.t * 4) * 0.6;
        }
        m.x += (wx * sp + m.kx) * dt;
        m.y += (wy * sp + m.ky) * dt;
        const slip = Math.pow(0.86, dt * 60);
        m.kx *= slip;
        m.ky *= slip;
        if (Math.abs(wx) > 0.15) m.face = wx > 0 ? 1 : -1;
        // the ring hits it
        if (m.hit <= 0 && m.z < 12)
          for (const o of orbs) {
            if (Math.hypot(o.x - m.x, o.y - m.y) < orbR() + m.r) {
              m.hp -= dmg();
              m.hit = 0.22;
              m.flash = 0.08;
              const l = Math.hypot(m.x - s.px, m.y - s.py) || 1;
              m.kx = ((m.x - s.px) / l) * (isBoss ? 14 : m.elite ? 45 : 90);
              m.ky = ((m.y - s.py) / l) * (isBoss ? 14 : m.elite ? 45 : 90);
              burst(o.x, o.y, 3, ["#fff", YELLOW], 40);
              if (m.hp <= 0) kill(m);
              break;
            }
          }
        if (m.hp > 0 && m.z < 9 && dist < m.r + 3) hurt();
        if (dist > far) {
          // left too far behind: it doesn't disappear, it comes back in from the edge you're heading for
          const a2 = Math.hypot(s.hx, s.hy) > 0.3 ? Math.atan2(s.hy, s.hx) + (Math.random() - 0.5) * 1.8 : Math.random() * 6.283;
          m.x = s.px + Math.cos(a2) * (edge() + 10);
          m.y = s.py + Math.sin(a2) * (edge() + 10);
          m.kx = m.ky = 0;
        }
      }
      // they push each other apart a bit
      for (let i = 0; i < s.mobs.length; i++)
        for (let j = i + 1; j < s.mobs.length; j++) {
          const a = s.mobs[i];
          const b = s.mobs[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          const min = a.r + b.r;
          if (d > 0 && d < min && a.boss < 0 && b.boss < 0) {
            const k = ((min - d) / d) * 0.5;
            a.x -= dx * k;
            a.y -= dy * k;
            b.x += dx * k;
            b.y += dy * k;
          }
        }
      // --- your hop shots: each one hits as hard as one hit of the ring ---
      for (const b of s.darts) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        for (const m of s.mobs) {
          if (m.hp <= 0 || Math.hypot(m.x - b.x, m.y - b.y) > m.r + 2) continue;
          b.life = 0;
          m.hp -= dmg();
          m.flash = 0.08;
          m.kx += b.vx * (m.boss >= 0 ? 0.04 : 0.3);
          m.ky += b.vy * (m.boss >= 0 ? 0.04 : 0.3);
          burst(b.x, b.y, 4, ["#fff", PINK], 45);
          if (m.hp <= 0) kill(m);
          break;
        }
      }
      s.darts = s.darts.filter((b) => b.life > 0);
      s.mobs = s.mobs.filter((m) => m.hp > 0);
      if (s.mode !== "play") return;

      // --- their shots: these are what you dodge ---
      for (const b of s.shots) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        if (Math.hypot(b.x - s.px, b.y - s.py) < b.r + 2) {
          b.life = 0;
          hurt();
        }
        // (fire balls and better burn shots out of the air)
        if (s.tool >= 2)
          for (const o of orbs)
            if (Math.hypot(o.x - b.x, o.y - b.y) < orbR() + b.r) {
              b.life = 0;
              burst(b.x, b.y, 3, [b.col], 30);
              break;
            }
      }
      s.shots = s.shots.filter((b) => b.life > 0);

      // --- comets (from the stratosphere up): a line warns you, then it tears across ---
      // --- lightning strikes: the circle fills up, then it hits ---
      for (const z of s.zaps) {
        if (z.warn > 0) {
          z.warn -= dt;
          if (z.warn <= 0) {
            tone(1400, 90, 0.22, "sawtooth", 0.04);
            burst(z.x, z.y, 10, ["#fff", ICE], 80);
            if (Math.hypot(z.x - s.px, z.y - s.py) < z.r + 1) hurt();
          }
        } else z.life -= dt;
      }
      s.zaps = s.zaps.filter((z) => z.life > 0);
      if (s.mode !== "play") return;
      if (s.stage >= 2 && s.down <= 0 && s.rise <= 0) {
        s.cometT -= dt;
        if (s.cometT <= 0) {
          s.cometT = Math.max(1.2, 5 - heat() / 80);
          const a = Math.random() * 6.283;
          const R2 = edge() + 30;
          s.comets.push({ x: s.px - Math.cos(a) * R2, y: s.py - Math.sin(a) * R2, a: a + (Math.random() - 0.5) * 0.3, warn: 0.9, life: (R2 * 2 + 60) / 260 });
        }
      }
      for (const k of s.comets) {
        if (k.warn > 0) {
          k.warn -= dt;
          if (k.warn <= 0) tone(1200, 200, 0.5, "sawtooth", 0.03);
          continue;
        }
        k.x += Math.cos(k.a) * 260 * dt;
        k.y += Math.sin(k.a) * 260 * dt;
        k.life -= dt;
        s.parts.push({ x: k.x, y: k.y, vx: 0, vy: 0, life: 0.3, col: Math.random() < 0.5 ? "#ff7a1a" : YELLOW, size: 2 });
        if (Math.hypot(k.x - s.px, k.y - s.py) < 7) hurt();
      }
      s.comets = s.comets.filter((k) => k.life > 0);
      if (s.mode !== "play") return;

      // --- buds: every bud fills the joint a bit more ---
      s.pull = Math.max(0, s.pull - dt);
      for (const g of s.gifts) {
        g.t += dt;
        if (Math.hypot(g.x - s.px, g.y - s.py) > 11) continue;
        g.t = 99;
        pop(s.px, s.py - 18, GIFTS[g.k], g.k ? PINK : "#ff4a6a");
        tone(784, 1568, 0.25, "square", 0.045);
        if (g.k === 0) s.hp = Math.min(s.maxHp, s.hp + 1);
        else if (g.k === 1) s.pull = 2.5;
        else {
          s.shots = [];
          s.zaps = s.zaps.filter((z) => z.warn <= 0);
          for (let i = 0; i < 3; i++) s.waves.push({ x: s.px, y: s.py, t: -i * 0.1, life: 0.7, to: 170 - i * 34, col: i % 2 ? GREEN : "#e8e0f0" });
          for (const m of [...s.mobs]) {
            const far2 = Math.hypot(m.x - s.px, m.y - s.py) || 1;
            if (far2 > 190 || m.hp <= 0) continue;
            m.hp -= dmg() * (m.boss >= 0 ? 4 : 7);
            m.flash = 0.15;
            m.kx += ((m.x - s.px) / far2) * 160;
            m.ky += ((m.y - s.py) / far2) * 160;
            if (m.hp <= 0) kill(m);
          }
          s.mobs = s.mobs.filter((m) => m.hp > 0);
        }
      }
      s.gifts = s.gifts.filter((g) => g.t < 16);
      const reach = s.pull > 0 ? 9999 : 16 + up("magnet") * 10;
      for (const b of s.buds) {
        b.t += dt;
        const d = Math.hypot(s.px - b.x, s.py - b.y) || 1;
        if (d < reach) {
          const v = Math.min(d, (s.pull > 0 ? 260 : 150) * dt);
          b.x += ((s.px - b.x) / d) * v;
          b.y += ((s.py - b.y) / d) * v;
        }
        if (d < 5) {
          b.t = -1;
          s.xp++;
          s.got++;
          tone(900, 1300, 0.04, "square", 0.02);
        }
      }
      s.buds = s.buds.filter((b) => b.t >= 0 && b.t < 30);
      if (s.xp >= need()) levelUp();

      // --- more and more of them come ---
      // THE BOSS is on his way / is down / you're floating up
      if (s.bossT > 0) {
        s.bossT -= dt;
        if (s.bossT <= 0) callBoss();
      }
      if (s.down > 0) {
        s.down -= dt;
        if (s.down <= 0) {
          s.rise = RISE;
          s.rose = false;
          tone(200, 900, 1.4, "triangle", 0.06);
        }
        return;
      }
      if (s.rise > 0) {
        s.rise -= dt;
        s.inv = Math.max(s.inv, 0.6);
        if (s.rise <= 0) offer("BOSS DOWN! ONE FOR FREE"); // (beating a boss = an extra upgrade)
        if (!s.rose && s.rise < RISE / 2) {
          s.rose = true;
          arrive();
        }
        return;
      }
      s.calm = Math.max(0, s.calm - dt);
      s.stageT += dt;
      if (!s.boss && s.bossT <= 0) {
        s.stepT += dt;
        if (s.stepT > JOINT_TIME) stageOn();
      } else if (s.boss) {
        s.stepT += dt;
        if (s.stepT > BOSS_TIRED) s.boss.hp = Math.max(0.5, s.boss.hp - s.boss.full * 0.03 * dt);
      }
      s.rushT = Math.max(0, s.rushT - dt);
      // an ELITE now and then (not in the first minute's first two joints, and never together with a boss)
      if (!s.boss && s.bossT <= 0 && (s.stage > 0 || s.joints > 0)) {
        s.eliteT -= dt;
        if (s.eliteT <= 0) {
          s.eliteT = ELITE_EVERY;
          spawn(true);
        }
      }
      s.spawnT -= dt;
      const room2 = s.boss ? 12 + s.stage * 3 : 40 + Math.min(5, s.stage) * 10;
      if (s.spawnT <= 0 && s.bossT <= 0 && s.mobs.length < room2) {
        s.spawnT = Math.max(0.14, 0.95 * Math.pow(0.988, heat())) * (s.boss ? 3 : s.calm > 0 ? 2.2 : 1.18);
        const group = 1 + Math.floor(heat() / 45);
        for (let i = 0; i < group && s.mobs.length < room2; i++) spawn();
      }
    };

    // ---------- drawing ----------
    const text = (str: string, x: number, y: number, col: string, align: CanvasTextAlign = "center", size = 8) => {
      c.font = `${size}px ${pixelFont}`;
      c.textAlign = align;
      c.textBaseline = "top";
      c.fillStyle = "#000";
      c.fillText(str, Math.round(x) + (size > 8 ? 2 : 1), Math.round(y) + (size > 8 ? 2 : 1));
      c.fillStyle = col;
      c.fillText(str, Math.round(x), Math.round(y));
    };
    const px = (v: number) => Math.round(v * SHARP) / SHARP; // to a real pixel (not a whole game pixel: that's what made it jump)
    const rgb = (h: string): Rgb => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    // a picture with its middle at x, y
    const put = (im: Pic, x: number, y: number, size: number, o?: { flip?: number; kx?: number; ky?: number; rot?: number; a?: number }) => {
      const h = (size * im.height) / im.width;
      if (o?.a !== undefined) c.globalAlpha = o.a;
      if (o && (o.flip === -1 || o.rot || o.kx || o.ky)) {
        c.save();
        c.translate(px(x), px(y));
        if (o.rot) c.rotate(o.rot);
        c.scale((o.flip ?? 1) * (o.kx ?? 1), o.ky ?? 1);
        c.drawImage(im, -size / 2, -h / 2, size, h);
        c.restore();
      } else c.drawImage(im, px(x - size / 2), px(y - h / 2), size, h);
      if (o?.a !== undefined) c.globalAlpha = 1;
    };
    const shade = (x: number, y: number, w: number, a = 0.38) => {
      c.fillStyle = `rgba(6,2,14,${a})`;
      c.beginPath();
      c.ellipse(px(x), px(y), w, w * 0.36, 0, 0, 6.283);
      c.fill();
    };
    const drawFloor = (stage: number, cx: number, cy: number, zoom = 1, a = 1) => {
      const f = floorFor(stage);
      if (!f.done) f.build(1e9);
      const w = W / zoom, h = H / zoom, x0 = cx + W / 2 - w / 2, y0 = cy + H / 2 - h / 2;
      c.save();
      c.globalAlpha = a;
      c.imageSmoothingEnabled = zoom !== 1;
      c.scale(zoom, zoom);
      for (let ty = Math.floor(y0 / TILE); ty * TILE < y0 + h; ty++) for (let tx = Math.floor(x0 / TILE); tx * TILE < x0 + w; tx++) c.drawImage(f.pic, px(tx * TILE - x0), px(ty * TILE - y0), TILE, TILE);
      c.restore();
    };
    // what moves over the floor in every zone: rain, mist, northern lights, stars, slow pink light
    const drawAir = (zone: number, cx: number, cy: number, clock: number, a: number) => {
      if (zone === 0) {
        c.strokeStyle = `rgba(170,190,255,${0.2 * a})`;
        c.lineWidth = 0.5;
        c.beginPath();
        for (let i = 0; i < 46; i++) {
          const v = 190 + hash2(i, 3) * 90, x = (((hash2(i, 1) * 700 - clock * 40 - cx) % (W + 40)) + W + 40) % (W + 40), y = (((hash2(i, 2) * 900 + clock * v - cy) % (H + 30)) + H + 30) % (H + 30);
          c.moveTo(x, y - 14);
          c.lineTo(x - 2.4, y - 5);
        }
        c.stroke();
      } else if (zone === 1) {
        for (let i = 0; i < 7; i++) {
          const x = ((((hash2(i, 5) * 900 + clock * (6 + i * 2) - cx * 1.15) % (W + 200)) + W + 200) % (W + 200)) - 100, y = ((((hash2(i, 6) * 700 - cy * 1.15) % (H + 120)) + H + 120) % (H + 120)) - 60;
          light(c, x, y, 62 + hash2(i, 7) * 40, [150, 215, 235], 0.13 * a, 0.42);
        }
      } else if (zone === 2) {
        c.save();
        c.globalCompositeOperation = "lighter";
        for (let b = 0; b < 3; b++) {
          const y0 = ((((b * 130 - cy * 0.5) % (H + 160)) + H + 160) % (H + 160)) - 70;
          c.fillStyle = b === 1 ? "#8a5cff" : "#3cff9a";
          for (let x = 0; x < W; x += 4) {
            const u = (x + cx * 0.5) * 0.02, y = y0 + Math.sin(u + clock * 0.4 + b) * 22 + Math.sin(u * 2.3 - clock * 0.3) * 9, h = 30 + Math.sin(u * 3 + clock * 0.9 + b * 2) * 14;
            c.globalAlpha = (0.05 + 0.045 * Math.sin(u * 5 + clock * 1.3 + b)) * a;
            c.fillRect(x, y, 4, h);
            c.globalAlpha *= 0.9;
            c.fillRect(x, y + h * 0.55, 4, h * 0.45);
          }
        }
        c.restore();
      } else if (zone === 3) {
        for (let l = 0; l < 3; l++) {
          const k = 0.25 + l * 0.3, n = 60 - l * 14;
          for (let i = 0; i < n; i++) {
            const x = (((hash2(i, 11 + l) * 1000 - cx * k) % W) + W) % W, y = (((hash2(i, 21 + l) * 1000 - cy * k) % H) + H) % H, tw = 0.45 + 0.55 * Math.abs(Math.sin(clock * (0.6 + hash2(i, 31)) + i)), z = 0.4 + l * 0.35;
            c.globalAlpha = tw * a * (0.5 + l * 0.22);
            c.fillStyle = i % 7 === 0 ? "#ff9ae0" : i % 5 === 0 ? "#9fe8ff" : "#ffffff";
            c.fillRect(px(x), px(y), z, z);
            if (l === 2 && i % 6 === 0) {
              c.fillRect(px(x - 1.3), px(y + z / 3), 3.6, z / 3);
              c.fillRect(px(x + z / 3), px(y - 1.3), z / 3, 3.6);
            }
          }
        }
        c.globalAlpha = 1;
      } else {
        for (let i = 0; i < 6; i++) {
          const x = ((((hash2(i, 41) * 800 + Math.sin(clock * 0.3 + i) * 40 - cx) % (W + 200)) + W + 200) % (W + 200)) - 100, y = ((((hash2(i, 42) * 700 + Math.cos(clock * 0.25 + i * 2) * 30 - cy) % (H + 200)) + H + 200) % (H + 200)) - 100;
          light(c, x, y, 70, i % 2 ? [255, 60, 200] : [110, 60, 255], (0.14 + 0.05 * Math.sin(clock * 0.8 + i)) * a);
        }
      }
    };
    // the things lying around: always the same ones in the same spots
    const PROP_CELL = 78;
    const propsAt = (cx: number, cy: number) => {
      const out: { i: number; x: number; y: number }[] = [], list = PROPS[s.zone];
      for (let gy = Math.floor((cy - 40) / PROP_CELL); gy * PROP_CELL < cy + H + 40; gy++)
        for (let gx = Math.floor((cx - 40) / PROP_CELL); gx * PROP_CELL < cx + W + 40; gx++) {
          const h = hash2(gx * 3 + s.stage * 91, gy * 5 + 17);
          if (h > 0.5) continue;
          out.push({ i: Math.floor(h * 2 * list.length) % list.length, x: gx * PROP_CELL + 12 + hash2(gx, gy + 71) * 54, y: gy * PROP_CELL + 12 + hash2(gx + 33, gy) * 54 });
        }
      return out;
    };
    const drawProp1 = (q: { i: number; x: number; y: number }, cx: number, cy: number, clock: number, a: number) => {
      const P = PROPS[s.zone][q.i], im = pic(`prop${s.stage}-${q.i}`, () => drawProp(P, SHARP, hueOf(s.stage)));
      const bob = P.float ? Math.sin(clock * 1.1 + q.x) * 2.4 : 0, x = q.x - cx, y = q.y - cy;
      if (!P.flat) shade(x, y + P.foot, P.w * 0.3, 0.3 * a);
      put(im, x, y + bob, P.w, { a });
      if (P.glow) light(c, x + (q.i === 0 && s.zone === 0 ? 5 : 0), y + (P.gy ?? 0) + bob, P.gr ?? 20, P.glow, (0.34 + 0.05 * Math.sin(clock * 3 + q.x)) * a);
      if (P.glow && s.zone === 0) light(c, x + 5, y + P.foot, 30, P.glow, 0.24 * a, 0.45); // (the lamp's pool of light)
    };
    const TOOL_LIGHT: Rgb[] = [[190, 190, 255], [200, 220, 255], [255, 120, 30], [90, 210, 255], [255, 80, 210]];
    const drawOrbs = (cx: number, cy: number, clock: number) => {
      const t = s.tool, col = TOOL_LIGHT[t], n = spikes(), R = radius(), ox = s.px - cx, oy = s.py - cy, back = 0.24 + spin() * 0.035;
      // every one drags a tail of light behind it
      c.save();
      c.globalCompositeOperation = "lighter";
      c.lineCap = "round";
      s.orbs.forEach((_, i) => {
        const inner = i >= n, k = inner ? i - n : i, m = inner ? s.orbs.length - n : n, a = inner ? -s.ang * 1.3 + (k * 6.283) / m : s.ang + (k * 6.283) / m, r = inner ? R * 0.5 : R, dir = inner ? 1 : -1;
        for (let q = 0; q < 5; q++) {
          c.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${(t < 2 ? 0.2 : 0.3) * (1 - q / 5)})`;
          c.lineWidth = (t < 2 ? 1.6 : 2.6 + t * 0.4) * (1 - q / 6);
          c.beginPath();
          const a0 = a + dir * back * (q / 5), a1 = a + dir * back * ((q + 1) / 5);
          c.arc(ox, oy, r, Math.min(a0, a1), Math.max(a0, a1));
          c.stroke();
        }
      });
      c.restore();
      const f = Math.floor(clock * 16);
      s.orbs.forEach((o, i) => {
        const x = o.x - cx, y = o.y - cy;
        if (t >= 2) light(c, x, y, 9 + t * 2.2, col, 0.5);
        put(pic(`tool${t}-${(f + i * 3) % 8}`, () => drawTool(t, ((f + i * 3) % 8) / 8, SHARP)), x, y, TOOL_BOX);
        if (t === 2 && Math.random() < 0.3) s.parts.push({ x: o.x, y: o.y, vx: 0, vy: -12, life: 0.35, col: Math.random() < 0.5 ? "#ff7a1a" : "#ffd050", size: 1 });
      });
    };
    // a shot: a bright ball with a glow in its colour and a dark edge, so you see it on every floor
    const shotPic = (col: string, r: number) =>
      pic(`shot${col}${r}`, () => {
        const cv2 = document.createElement("canvas"), n = 16 * SHARP;
        cv2.width = cv2.height = n;
        const g = cv2.getContext("2d")!, [R1, G1, B1] = rgb(col), gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
        gr.addColorStop(0, `rgba(${R1},${G1},${B1},0.75)`);
        gr.addColorStop(0.45, `rgba(${R1},${G1},${B1},0.28)`);
        gr.addColorStop(1, `rgba(${R1},${G1},${B1},0)`);
        g.fillStyle = gr;
        g.fillRect(0, 0, n, n);
        for (const [q, k] of [["#14061c", r + 0.9], [col, r + 0.35], ["#ffffff", r * 0.55]] as [string, number][]) {
          g.fillStyle = q;
          const e = k * SHARP;
          for (let y = -Math.ceil(e); y <= e; y++) {
            const w = Math.sqrt(Math.max(0, e * e - y * y));
            if (w > 0.5) g.fillRect(Math.round(n / 2 - w), Math.round(n / 2 + y), Math.round(w * 2), 1);
          }
        }
        return cv2;
      });
    const drawBud = (X: number, Y: number) => put(pic("bud", () => drawBudPic(SHARP)), X, Y, 9);
    const drawJoint = (x: number, y: number, w: number, clock: number) => {
      // the joint at the top fills up GREEN, the same green as the buds: one piece for every bud. Full = you get HIGHER
      const n = need();
      const have = Math.min(n, s.xp);
      const room = w - 10;
      c.fillStyle = "#111";
      c.fillRect(x - 1, y - 1, w + 2, 9);
      c.fillStyle = "#d8a860";
      c.fillRect(x, y, 8, 7); // the filter
      c.fillStyle = "#f2f2f2";
      c.fillRect(x + 8, y, w - 8, 7); // the paper
      c.fillStyle = "#2a2430";
      c.fillRect(x + 9, y + 1, room, 5); // (empty inside)
      for (let i = 0; i < n; i++) {
        const x0 = x + 9 + Math.round((i * room) / n);
        const x1 = x + 9 + Math.round(((i + 1) * room) / n);
        if (i < have) {
          c.fillStyle = i % 2 ? "#4ad04a" : GREEN;
          c.fillRect(x0, y + 1, x1 - x0, 5);
          c.fillStyle = "#1a5a1a";
          c.fillRect(x1 - 1, y + 1, 1, 5);
        } else if (i === have && Math.floor(clock * 4) % 2) {
          c.fillStyle = "#1a5a1a";
          c.fillRect(x0, y + 1, x1 - x0 - 1, 5); // (the next piece blinks)
        }
      }
      const hot = have / n; // the tip glows hotter the closer you are
      c.fillStyle = hot > 0.8 && Math.floor(clock * 10) % 2 ? YELLOW : hot > 0.5 ? "#ff7a1a" : "#6a6470";
      c.fillRect(x + w, y + 1, 2, 5);
      drawBud(x - 7, y + 4);
      text(`${have}/${n}`, x + w + 6, y, GREEN, "left");
    };
    // THE MAP in the corner: you in the middle, monsters red, buds green, comets orange
    const drawMap = (x: number, y: number, S: number) => {
      const k = (0.11 * S) / 40; // map pixels per world pixel
      const fat = S > 40 ? 1 : 0; // (on the small corner map the dots are a pixel fatter)
      c.fillStyle = "rgba(10,2,16,0.7)";
      c.fillRect(x, y, S, S);
      c.strokeStyle = "#6a4c8c";
      c.lineWidth = 1;
      c.strokeRect(x + 0.5, y + 0.5, S - 1, S - 1);
      // (the part of the world you can see on the screen)
      c.strokeStyle = "rgba(255,255,255,0.25)";
      c.strokeRect(Math.round(x + S / 2 - (W * k) / 2) + 0.5, Math.round(y + S / 2 - (H * k) / 2) + 0.5, Math.round(W * k), Math.round(H * k));
      const dot = (wx: number, wy: number, col: string, big = false) => {
        const mx = Math.round(x + S / 2 + (wx - s.px) * k);
        const my = Math.round(y + S / 2 + (wy - s.py) * k);
        if (mx < x + 1 || my < y + 1 || mx > x + S - 2 || my > y + S - 2) return;
        c.fillStyle = col;
        c.fillRect(mx, my, (big ? 2 : 1) + fat, (big ? 2 : 1) + fat);
      };
      for (const b of s.buds) dot(b.x, b.y, GREEN);
      for (const m of s.mobs) dot(m.x, m.y, m.boss >= 0 ? (Math.floor(s.t * 6) % 2 ? "#fff" : RED) : m.elite ? YELLOW : RED, m.r > 4);
      for (const g of s.gifts) dot(g.x, g.y, "#fff", true);
      for (const kk of s.comets) dot(kk.x, kk.y, "#ff9a1a", true);
      c.fillStyle = PINK;
      c.fillRect(x + S / 2 - 1 - fat, y + S / 2 - 1 - fat, 3 + fat * 2, 3 + fat * 2);
    };

    const render = (clock: number) => {
      c.setTransform(SHARP, 0, 0, SHARP, 0, 0);
      const net = netRef.current;
      const room = net.room;
      c.imageSmoothingEnabled = false;
      const k0 = Math.min(1, s.shake * 3) * 2.6; // (a soft shake that dies away)
      const cx = px(s.camX - W / 2 + Math.sin(clock * 61) * k0);
      const cy = px(s.camY - H / 2 + Math.cos(clock * 53) * k0);
      // THE FLOOR. Floating up: the old place gets smaller below you, the new one comes down around you
      const lift = s.rise > 0 ? 1 - s.rise / RISE : 0; // 0 .. 1
      const seen = lift === 0 ? 1 : lift < 0.5 ? Math.max(0, 1 - lift * 3.4) : Math.min(1, (lift - 0.62) * 3); // (how much of the things on the floor you see)
      if (lift === 0) drawFloor(s.stage, cx, cy);
      else if (lift < 0.5) {
        const e = lift * 2;
        c.fillStyle = "#0a0418";
        c.fillRect(0, 0, W, H);
        drawFloor(s.stage, cx, cy, 1 - 0.62 * e * e, 1 - e * e);
      } else {
        const e = 1 - (lift - 0.5) * 2;
        c.fillStyle = "#0a0418";
        c.fillRect(0, 0, W, H);
        drawFloor(s.stage, cx, cy, 1 + 1.6 * e * e, 1 - e * e);
      }
      drawAir(s.zone, cx, cy, clock, seen);
      const props = propsAt(cx, cy);
      for (const q of props) if (PROPS[s.zone][q.i].flat) drawProp1(q, cx, cy, clock, seen);
      // light around you, so you always stand out
      if (s.mode === "play") light(c, s.px - cx, s.py - cy, 74, [255, 190, 235], 0.15);

      // buds. Until you've picked up your first few, they blink in a white ring and the nearest one says GRAB IT
      const teach = s.mode === "play" && s.got < 3 && s.lvl === 1;
      let near = -1;
      let nearD = 1e9;
      s.buds.forEach((b, i) => {
        const X = b.x - cx;
        const Y = b.y - cy + Math.sin(b.t * 5);
        if (X < -8 || Y < -8 || X > W + 8 || Y > H + 8) return;
        shade(X, Y + 4, 2.6, 0.3);
        if (teach) {
          const d = Math.hypot(b.x - s.px, b.y - s.py);
          if (d < nearD) {
            nearD = d;
            near = i;
          }
          if (Math.floor(clock * 6) % 2) {
            c.strokeStyle = "#ffffff";
            c.lineWidth = 1;
            c.strokeRect(X - 6.5, Y - 6.5, 13, 13);
          } else {
            c.strokeStyle = GREEN;
            c.lineWidth = 1;
            c.strokeRect(X - 5.5, Y - 5.5, 11, 11);
          }
        }
        drawBud(X, Y);
      });
      if (teach && near >= 0) {
        const b = s.buds[near];
        const X = b.x - cx;
        const Y = b.y - cy;
        if (X > 8 && X < W - 8 && Y > 30 && Y < H - 14) {
          const bob = Math.round(Math.abs(Math.sin(clock * 6)) * 3);
          text("GRAB IT!", Math.max(34, Math.min(W - 34, X)), Y - 22 - bob, Math.floor(clock * 6) % 2 ? "#ffffff" : GREEN);
          c.fillStyle = "#ffffff";
          c.fillRect(Math.round(X) - 2, Math.round(Y) - 12 - bob, 5, 1);
          c.fillRect(Math.round(X) - 1, Math.round(Y) - 11 - bob, 3, 1);
          c.fillRect(Math.round(X), Math.round(Y) - 10 - bob, 1, 1);
        }
      }

      // comets: the warning line
      for (const k of s.comets)
        if (k.warn > 0) {
          c.strokeStyle = `rgba(255,70,40,${0.2 + 0.35 * (1 - k.warn / 0.9)})`;
          c.lineWidth = 1 + 5 * (1 - k.warn / 0.9);
          c.beginPath();
          c.moveTo(k.x - cx, k.y - cy);
          c.lineTo(k.x - cx + Math.cos(k.a) * 900, k.y - cy + Math.sin(k.a) * 900);
          c.stroke();
        }
      // strikes: the circle on the floor fills up, then the lightning is there
      for (const z of s.zaps) {
        const x = z.x - cx, y = z.y - cy;
        if (z.warn > 0) {
          const f = Math.max(0, 1 - z.warn);
          c.fillStyle = `rgba(140,244,255,${0.12 + f * 0.2})`;
          c.beginPath();
          c.arc(x, y, z.r * Math.min(1, f + 0.1), 0, 6.283);
          c.fill();
          c.strokeStyle = "#8cf4ff";
          c.lineWidth = 0.75;
          c.beginPath();
          c.arc(x, y, z.r, 0, 6.283);
          c.stroke();
        }
      }
      // where King Slime lands
      if (s.boss && s.boss.boss === 0 && s.boss.mode === 1) {
        const m = s.boss, k = Math.max(0, m.mt / 0.8), x = m.x + m.dx * k - cx, y = m.y + m.dy * k - cy + 8;
        c.fillStyle = `rgba(255,50,70,${0.15 + 0.25 * (1 - k)})`;
        c.strokeStyle = "#ff4a6a";
        c.lineWidth = 0.75;
        c.beginPath();
        c.ellipse(x, y, 15, 7, 0, 0, 6.283);
        c.fill();
        c.stroke();
      }
      for (const w of s.waves) {
        if (w.t < 0) continue;
        const f = w.t / w.life;
        c.globalAlpha = (1 - f) * 0.85;
        c.strokeStyle = w.col;
        c.lineWidth = 0.6 + (1 - f) * Math.min(5, w.to / 14);
        c.beginPath();
        c.arc(w.x - cx, w.y - cy, w.to * (1 - (1 - f) * (1 - f)), 0, 6.283);
        c.stroke();
        c.globalAlpha = 1;
      }
      // the ring's circle + lightning between the stars
      if (s.mode === "play") {
        c.strokeStyle = "rgba(255,95,210,0.18)";
        c.lineWidth = 1;
        c.beginPath();
        c.arc(s.px - cx, s.py - cy, radius(), 0, 6.283);
        c.stroke();
        const n = spikes();
        if (s.tool === 3 && s.orbs.length >= n) {
          c.strokeStyle = ICE;
          c.lineWidth = 0.8;
          c.beginPath();
          for (let i = 0; i <= n; i++) {
            const o = s.orbs[i % n];
            const j = (Math.random() - 0.5) * 3;
            if (i) c.lineTo(o.x - cx + j, o.y - cy + j);
            else c.moveTo(o.x - cx, o.y - cy);
          }
          c.stroke();
        }
      }
      // gifts
      for (const g of s.gifts) {
        if (g.t > 12 && Math.floor(clock * 5) % 2) continue;
        const x = g.x - cx, y = g.y - cy + Math.sin(g.t * 4) * 1.6;
        light(c, x, y, 20, g.k === 0 ? [255, 70, 100] : g.k === 1 ? [255, 95, 210] : [110, 255, 170], 0.55 + 0.12 * Math.sin(clock * 5));
        shade(x, g.y - cy + 9, 4.5, 0.3);
        put(pic(`gift${g.k}`, () => drawGift(g.k, SHARP)), x, y, 16);
      }
      // EVERYBODY AND EVERYTHING that stands: the lower on the screen, the closer
      const stand: { y: number; f: () => void }[] = [];
      for (const q of props) {
        const P = PROPS[s.zone][q.i];
        if (!P.flat) stand.push({ y: q.y + P.foot, f: () => drawProp1(q, cx, cy, clock, seen) });
      }
      for (const m of s.mobs) {
        const x = m.x - cx, y = m.y - cy, big = m.boss >= 0, size = big ? BOSS_BOX : MOB_BOX * (m.elite ? 1.6 : 1);
        if (x < -size || y < -size || x > W + size || y > H + size) continue;
        stand.push({
          y: m.y + (big ? 10 : m.r),
          f: () => {
            let im = mobPic(m.kind, m.boss, m.t * (big ? 0.9 : 1.5));
            const winding = m.wind > 0 && Math.floor(clock * 9) % 2 === 1;
            const flies = big ? m.boss > 0 : m.kind !== "slime" && m.kind !== "rat" && m.kind !== "alien";
            const bob = flies ? Math.sin(m.t * 3) * 1.4 - 2 : 0;
            shade(x, y + (big ? 15 : m.r + 2.4), (big ? 12 : m.r * 0.95) * (1 - Math.min(0.5, m.z / 80)), 0.4);
            if (m.elite) light(c, x, y, 22, [255, 220, 90], 0.42 + 0.1 * Math.sin(clock * 6));
            if (big) light(c, x, y - m.z, 44, rgb(BOSS_COL[m.boss]), 0.3);
            // (King Slime gets ready to jump: he squats)
            const squat = m.boss === 0 && m.mode === 0 ? Math.max(0, 0.35 - m.mt) * 0.9 : 0;
            const hop = m.boss === 0 && m.z > 0 ? 0.12 : 0;
            const hitK = m.flash > 0 ? 0.12 : 0;
            if (winding) im = whiteOf(im);
            put(im, x, y - m.z + bob + squat * 16, size, { flip: m.face < 0 && (m.kind === "rat" || m.kind === "alien") ? -1 : 1, kx: 1 + squat - hop + hitK, ky: 1 - squat + hop - hitK });
            if (m.flash > 0 && !winding) put(whiteOf(im), x, y - m.z + bob + squat * 16, size, { flip: m.face < 0 && (m.kind === "rat" || m.kind === "alien") ? -1 : 1, kx: 1 + squat - hop + hitK, ky: 1 - squat + hop - hitK, a: big ? 0.45 : 0.9 });
            // (a big one shows how much it has left)
            if (m.elite && m.hp < m.full) {
              c.fillStyle = "#14061c";
              c.fillRect(px(x - 8), px(y - 14), 16, 2.5);
              c.fillStyle = YELLOW;
              c.fillRect(px(x - 7.5), px(y - 13.5), 15 * Math.max(0, m.hp / m.full), 1.5);
            }
          },
        });
      }
      const skin = wornIx();
      if (s.mode === "play") {
        for (const g of s.ghosts) put(pic(`trail${skin}`, () => tinted(man(skin, 0, false, true), PINK)), g.x - cx, g.y - cy, PLAYER_BOX, { flip: g.face, rot: g.roll, a: g.life * 2.2 });
        stand.push({
          y: s.py + 6,
          f: () => {
            const x = s.px - cx, y = s.py - cy;
            const hover = lift > 0 ? Math.sin(lift * Math.PI) * 16 : 0;
            shade(x, y + 7, 5 * (1 - hover / 40), 0.42);
            if (s.dash > 0) {
              // the hop: up in the air and rolling once round
              const k = 1 - s.dash / DASH_TIME;
              put(man(skin, 0, false, true), x, y - Math.sin(k * Math.PI) * 9, PLAYER_BOX, { flip: s.face, rot: k * 6.283 * s.face });
            } else {
              const hurtBlink = s.inv > 0.1 && lift === 0 && s.down <= 0 && Math.floor(clock * 9) % 2;
              const breathe = s.moving ? 0 : Math.sin(clock * 2.6) * 0.02;
              put(man(skin, s.walk, s.moving && hover === 0), x, y - hover, PLAYER_BOX, { flip: s.face, ky: 1 + breathe, kx: 1 - breathe, a: hurtBlink ? 0.35 : 1 });
              light(c, x + s.face * 7, y - 1 - hover, 5 + Math.sin(clock * 7) * 0.8, [255, 130, 40], 0.7);
            }
            // the little bar under you: when it's full you can hop again
            if (s.dashCd > 0 && s.dash <= 0) {
              c.fillStyle = "#14061c";
              c.fillRect(px(x - 6), px(y + 11), 12, 2.5);
              c.fillStyle = PINK;
              c.fillRect(px(x - 5.5), px(y + 11.5), 11 * (1 - s.dashCd / DASH_WAIT), 1.5);
            }
          },
        });
      }
      stand.sort((a, b) => a.y - b.y);
      for (const q of stand) q.f();
      if (s.mode === "play" && lift === 0) drawOrbs(cx, cy, clock);
      // the lightning itself
      for (const z of s.zaps)
        if (z.warn <= 0) {
          const x = z.x - cx, y = z.y - cy, a = Math.max(0, z.life / 0.28);
          light(c, x, y, z.r * 2.4, [120, 220, 255], a * 0.8);
          for (const [w, col] of [[3.4, "#5cc8ff"], [1.3, "#ffffff"]] as [number, string][]) {
            c.strokeStyle = col;
            c.globalAlpha = a;
            c.lineWidth = w * a + 0.3;
            c.beginPath();
            c.moveTo(x + 14, y - 150);
            for (let i = 1; i < 9; i++) c.lineTo(x + (1 - i / 9) * 14 + (hash2(i, Math.floor(z.x * 7)) - 0.5) * 18, y - 150 * (1 - i / 9));
            c.lineTo(x, y);
            c.stroke();
          }
          c.globalAlpha = 1;
        }
      for (const k of s.comets)
        if (k.warn <= 0) {
          const x = k.x - cx, y = k.y - cy;
          light(c, x, y, 22, [255, 140, 40], 0.9);
          c.save();
          c.globalCompositeOperation = "lighter";
          for (let i = 0; i < 7; i++) {
            c.fillStyle = `rgba(255,${190 - i * 22},${70 - i * 8},${0.34 - i * 0.045})`;
            c.beginPath();
            c.arc(x - Math.cos(k.a) * i * 5, y - Math.sin(k.a) * i * 5, 4.6 - i * 0.5, 0, 6.283);
            c.fill();
          }
          c.restore();
          put(shotPic("#ff9a28", 4), x, y, 16);
        }
      for (const b of s.shots) put(shotPic(b.col, b.r), b.x - cx, b.y - cy, 16);
      // your hop shots: a white spike with a pink tail
      for (const b of s.darts) {
        const x = b.x - cx, y = b.y - cy, l = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / l, uy = b.vy / l;
        light(c, x, y, 9, [255, 95, 210], 0.6);
        for (const [k, w, col] of [[11, 1.6, "rgba(255,95,210,0.7)"], [6, 3, "#14061c"], [5, 1.8, "#ffffff"]] as [number, number, string][]) {
          c.strokeStyle = col;
          c.lineWidth = w;
          c.beginPath();
          c.moveTo(x - ux * k, y - uy * k);
          c.lineTo(x + ux * 2, y + uy * 2);
          c.stroke();
        }
      }
      for (const p of s.parts) {
        const z = Math.max(1 / SHARP, p.size * Math.min(1, p.life * 3));
        c.fillStyle = p.col;
        c.fillRect(px(p.x - cx - z / 2), px(p.y - cy - z / 2), px(z), px(z));
      }
      // floating up: streaks of air rush down past you
      if (lift > 0) {
        c.strokeStyle = "#ffffff";
        c.lineWidth = 0.8;
        c.globalAlpha = Math.sin(lift * Math.PI) * 0.5;
        c.beginPath();
        for (let i = 0; i < 44; i++) {
          const x = hash2(i, 61) * W, y = ((hash2(i, 62) * 400 + clock * (420 + hash2(i, 63) * 260)) % (H + 60)) - 30;
          c.moveTo(x, y);
          c.lineTo(x, y - 16 - hash2(i, 64) * 18);
        }
        c.stroke();
        c.globalAlpha = 1;
      }
      finish.draw(c, cv, W, H, 0, W, 0.8);
      c.setTransform(SHARP, 0, 0, SHARP, 0, 0);
      c.imageSmoothingEnabled = false;
      for (const p of s.pops) text(p.text, p.x - cx, p.y - cy, p.col);
      // the phone joystick
      if (stick.on) {
        c.strokeStyle = "rgba(255,95,210,0.5)";
        c.lineWidth = 1;
        c.beginPath();
        c.arc(stick.ox, stick.oy, 16, 0, 6.283);
        c.stroke();
        c.fillStyle = "rgba(255,95,210,0.6)";
        c.fillRect(Math.round(stick.ox + stick.x * 16) - 3, Math.round(stick.oy + stick.y * 16) - 3, 7, 7);
      }
      if (s.flash > 0) {
        c.fillStyle = s.hp > 0 && s.flash > 0.3 ? `rgba(255,255,255,${s.flash * 0.6})` : `rgba(255,0,40,${s.flash * 0.9})`;
        c.fillRect(0, 0, W, H);
      }

      // ---------- the corners (drawn in their own, smaller pixels on a big screen: see hudK) ----------
      if (s.mode === "play") {
        c.setTransform(hudK, 0, 0, hudK, 0, 0);
        const HW = (W * SHARP) / hudK; // the screen's size counted in corner pixels
        const HH = (H * SHARP) / hudK;
        const small = hudK < SHARP;
        for (let i = 0; i < s.maxHp; i++) {
          const x = 4 + i * 10;
          c.fillStyle = i < s.hp ? "#ff4a6a" : "#3a2030";
          c.fillRect(x + 1, 4, 2, 1);
          c.fillRect(x + 4, 4, 2, 1);
          c.fillRect(x, 5, 7, 2);
          c.fillRect(x + 1, 7, 5, 1);
          c.fillRect(x + 2, 8, 3, 1);
          c.fillRect(x + 3, 9, 1, 1);
        }
        drawJoint(HW / 2 - 56, 3, 96, clock);
        text(fmtTime(s.time * 10), HW - (touchSeen && !s.versus ? 14 : 4), 4, "#fff", "right");
        if (touchSeen && !s.versus) {
          // (a little pause sign for your thumb)
          c.fillStyle = "#fff";
          c.fillRect(HW - 10, 4, 2, 7);
          c.fillRect(HW - 6, 4, 2, 7);
        }
        // THE STAGE: a leaf for every joint of this stage, then the boss
        {
          const n = jointsHere(), w = n * 11 + 14, x0 = Math.round(HW / 2 - w / 2);
          for (let i = 0; i < n; i++) {
            const on = i < s.joints;
            c.fillStyle = "#14061c";
            c.fillRect(x0 + i * 11 - 1, 14, 11, 6);
            c.fillStyle = on ? PINK : i === RUSH_AT - 1 ? "#7a2430" : "#3a2a48"; // (the red one brings the RUSH)
            c.fillRect(x0 + i * 11, 15, 9, 4);
          }
          const bx = x0 + n * 11 + 2, hot = !!s.boss || s.bossT > 0;
          c.fillStyle = hot && Math.floor(clock * 4) % 2 ? "#fff" : hot ? RED : "#8a7a9a"; // (a little skull)
          c.fillRect(bx, 13, 9, 6);
          c.fillRect(bx + 2, 19, 5, 2);
          c.fillStyle = "#14061c";
          c.fillRect(bx + 2, 15, 2, 2);
          c.fillRect(bx + 5, 15, 2, 2);
        }
        if (s.boss) {
          const bw = Math.min(170, HW * 0.5), f = Math.max(0, s.boss.hp / s.boss.full), x = Math.round(HW / 2 - bw / 2);
          text(BOSSES[s.boss.boss], HW / 2, 24, "#fff");
          c.fillStyle = "#14061c";
          c.fillRect(x - 1, 34, bw + 2, 7);
          c.fillStyle = "#3a1626";
          c.fillRect(x, 35, bw, 5);
          c.fillStyle = f < 0.4 ? RED : PINK;
          c.fillRect(x, 35, Math.round(bw * f), 5);
          c.fillStyle = "rgba(255,255,255,0.4)";
          c.fillRect(x, 35, Math.round(bw * f), 1);
        } else text(`STAGE ${s.stage + 1}   ${Math.floor(s.high)}M HIGH`, HW / 2, 24, YELLOW);
        const mapS = small ? 56 : 40;
        drawMap(HW - mapS - 4, 16, mapS);
        text(`${s.kills} KILLS`, touchSeen && !small ? HW - 62 : HW - 4, HH - 11, "#c8b8d8", "right");
        text(TOOLS[s.tool], 4, HH - 11, ICE, "left");
        // HEAD TO HEAD: the others, down the left side (name + their time, greyed out when they're out)
        if (s.versus && room) {
          let row = 0;
          room.players.forEach((pl, i) => {
            if (i === room.seat || row >= 7) return;
            text(`${pl.name.slice(0, 8)} ${pl.dead ? "OUT " + fmtTime(pl.t) : "ALIVE"}`, 4, 16 + row * 10, pl.dead ? GREY : GREEN, "left");
            row++;
          });
        }
        c.setTransform(SHARP, 0, 0, SHARP, 0, 0);
        if (touchSeen) {
          // the DASH button for your other thumb (it fills up pink while it gets ready)
          const bx = W - 30;
          const by = H - 30;
          const ready = s.dashCd <= 0;
          c.fillStyle = "rgba(10,2,16,0.6)";
          c.fillRect(bx - 22, by - 22, 44, 44);
          c.fillStyle = "rgba(255,95,210,0.45)";
          const hgt = Math.round(40 * (1 - s.dashCd / DASH_WAIT));
          c.fillRect(bx - 20, by + 20 - hgt, 40, hgt);
          c.strokeStyle = ready ? "#fff" : PINK;
          c.lineWidth = 1;
          c.strokeRect(bx - 21.5, by - 21.5, 43, 43);
          text("DASH", bx, by - 4, ready ? "#fff" : "#c8b8d8");
        }
      }
      if (s.bannerT > 0 && s.mode === "play" && !s.pick) {
        c.globalAlpha = Math.min(1, s.bannerT * 2);
        text(s.banner, W / 2, Math.round(H * 0.27), s.bannerC, "center", s.banner.length * 16 > W - 20 ? (s.banner.length * 12 > W - 20 ? 8 : 12) : 16);
        c.globalAlpha = 1;
      }

      const y0 = top0();
      // ---------- pick an upgrade ----------
      if (s.pick) {
        c.fillStyle = "rgba(10,2,16,0.8)";
        c.fillRect(0, 0, W, H);
        text(s.pick.title, W / 2, y0 + 14, Math.floor(clock * 4) % 2 ? YELLOW : PINK);
        text("PICK ONE", W / 2, y0 + 28, "#fff");
        for (let i = 0; i < 3; i++) {
          const u = UPS[s.pick.opts[i]];
          const on = s.pick.row === i;
          const x = cardX(i);
          const y = y0 + 44 + Math.round(Math.max(0, 1 - (s.pick.t - i * 0.07) / 0.2) ** 2 * 50) - (on ? 2 : 0);
          c.fillStyle = on ? (Math.floor(clock * 6) % 2 ? "#fff" : u.color) : u.color;
          c.fillRect(x, y, CARD_W, CARD_H);
          c.fillStyle = on ? "#3a1a48" : "#1e0e28";
          c.fillRect(x + 1, y + 1, CARD_W - 2, CARD_H - 2);
          if (on) light(c, x + CARD_W / 2, y + 15, 26, rgb(u.color), 0.4);
          put(pic(`up-${u.id}`, () => drawUpgrade(u.id, u.color, SHARP)), x + CARD_W / 2, y + 14 + (on ? Math.sin(clock * 5) * 0.8 : 0), 26);
          text(u.name[0], x + CARD_W / 2, y + 30, "#fff");
          text(u.name[1], x + CARD_W / 2, y + 40, "#fff");
          if (u.max < 99) text(`${up(u.id) + 1} OF ${u.max}`, x + CARD_W / 2, y + 56, GREY);
        }
        text(UPS[s.pick.opts[s.pick.row]].info, W / 2, y0 + 124, "#fff");
        text(touchSeen ? "TAP A CARD" : "CLICK A CARD   OR   1  2  3", W / 2, y0 + 142, GREY);
        if (s.versus) text(`${Math.max(0, Math.ceil(6 - s.pick.t))}`, W / 2, y0 + 156, YELLOW);
      }
      if (s.paused && !shopUi.open) {
        c.fillStyle = "rgba(10,2,16,0.6)";
        c.fillRect(0, 0, W, H);
        menuDraw(() => drawPauseMenu(c, pixelFont, { W: 320, H: 150, row: pauseRow, t: clock, touch: touchSeen, stats: `${fmtTime(s.time * 10)}  ${s.kills} KILLS  +${s.got}` }));
      }
      if (shopUi.open) {
        // THE SHOP (only skins), the same screen as in the other games
        shopUi.ui.t = clock;
        c.fillStyle = "#160a22";
        c.fillRect(0, 0, W, H);
        menuDraw(() => {
          drawPinkShop(c, pixelFont, HIGH_SHOP_ROWS, shopUi.ui, shopHooks, { W: 320, H: 150, touch: touchSeen, backLine: shopUi.fromPause ? "BACK TO YOUR GAME" : "BACK TO THE START SCREEN" });
          // (a pink frame round the window)
          c.strokeStyle = "#d63cc8";
          c.lineWidth = 2;
          c.strokeRect(-1, -1, 322, 152);
        });
        return;
      }

      // HEAD TO HEAD: counting down to GO
      const wait = room && room.start > 0 && room.round !== vsRound && room.win < 0 ? room.start - (Date.now() + net.off) : 0;
      if (wait > 0) {
        c.fillStyle = "rgba(10,2,16,0.85)";
        c.fillRect(0, 0, W, H);
        text("HEAD TO HEAD", W / 2, y0 + 40, PINK, "center", 16);
        text("THE LAST ONE ALIVE WINS", W / 2, y0 + 66, "#fff");
        text(`${Math.ceil(wait / 1000)}`, W / 2, y0 + 88, YELLOW, "center", 32);
        return;
      }

      if (s.mode === "ready") {
        c.fillStyle = "rgba(10,2,16,0.55)";
        c.fillRect(0, 0, W, H);
        text("PINK HIGH", W / 2, y0 + 8, PINK, "center", 24);
        text("HOW HIGH CAN YOU GET?", W / 2, y0 + 36, YELLOW);
        // the skin picker: the skin itself, big, floating with its spikes going round (no box behind it)
        const sk = SKINS[skinSel];
        const img = man(skinSel, clock * 1.2, true);
        const mx = W / 2;
        const my = y0 + 70;
        const bob = Math.round(Math.sin(clock * 3) * 2);
        c.fillStyle = "rgba(0,0,0,0.45)";
        c.fillRect(mx - 12, my + 22, 24, 2);
        c.fillRect(mx - 9, my + 24, 18, 1);
        // (the spikes behind him first, then him, then the ones in front)
        const spike = (i: number, front: boolean) => {
          const a = clock * 2.4 + (i * 6.283) / 3;
          if (Math.sin(a) > 0 !== front) return;
          put(pic(`tool0-${(Math.floor(clock * 16) + i * 3) % 8}`, () => drawTool(0, ((Math.floor(clock * 16) + i * 3) % 8) / 8, SHARP)), mx + Math.cos(a) * 27, my + 4 + Math.sin(a) * 7, 24);
        };
        for (let i = 0; i < 3; i++) spike(i, false);
        light(c, mx, my, 48, [255, 95, 210], 0.35);
        put(img, mx, my + 2 + bob, 46);
        for (let i = 0; i < 3; i++) spike(i, true);
        if (!has(skinSel)) {
          // not yours yet: a little lock next to him
          c.fillStyle = YELLOW;
          c.fillRect(mx + 20, my - 12, 7, 6);
          c.fillRect(mx + 21, my - 16, 1, 4);
          c.fillRect(mx + 25, my - 16, 1, 4);
          c.fillRect(mx + 22, my - 17, 3, 1);
          c.fillStyle = "#111";
          c.fillRect(mx + 23, my - 10, 1, 2);
        }
        text("\u2190", W / 2 - 48, y0 + 66, "#fff");
        text("\u2192", W / 2 + 48, y0 + 66, "#fff");
        if (shopMsgT > 0) text(shopMsg, W / 2, y0 + 96, YELLOW);
        else if (has(skinSel)) text(sk.name, W / 2, y0 + 96, "#fff");
        else text(`${sk.name}: ${sk.price} BUDS  ${touchSeen ? "TAP = BUY" : "B = BUY"}`, W / 2, y0 + 96, shop.money() >= sk.price ? GREEN : "#ff8a8a");
        drawBud(W / 2 - 54, y0 + 111);
        text(`YOU HAVE ${shop.money()} BUDS`, W / 2 + 4, y0 + 107, GREEN);
        text(touchSeen ? "DRAG = WALK  DASH = HOP + SHOOT" : "WASD=WALK SPACE=HOP+SHOOT S=SHOP", W / 2, y0 + 124, "#c8b8d8");
        if (!room && Math.floor(clock * 2) % 2) text(touchSeen ? "TAP TO START" : "CLICK / SPACE TO START", W / 2, y0 + 142, "#fff");
        const top = boardRef.current?.top();
        text(top ? `#1 ${top.name} ${fmtTime(top.score)}` : best ? `BEST ${fmtTime(best)}` : "", W / 2, y0 + 160, GREY);
      }
      if (s.mode === "dead") {
        c.fillStyle = `rgba(10,2,16,${Math.min(0.8, s.t)})`;
        c.fillRect(0, 0, W, H);
        if (s.versus && room) {
          // HEAD TO HEAD: how the round stands
          const over = room.win >= 0 && room.round === vsRound;
          const title = !over ? "YOU'RE OUT" : room.win === room.seat ? "YOU WON!" : `${(room.players[room.win]?.name ?? "THEY").slice(0, 10)} WON`;
          text(title, W / 2, y0 + 14, !over ? RED : room.win === room.seat ? GREEN : YELLOW, "center", 16);
          text(over ? `ROOM ${room.code}  ROUND ${room.round}` : "WAITING FOR THE OTHERS...", W / 2, y0 + 38, GREY);
          const order = room.players.map((pl, i) => ({ pl, i })).sort((a, b) => b.pl.t - a.pl.t);
          order.slice(0, 8).forEach(({ pl, i }, row) => {
            const me = i === room.seat;
            const y = y0 + 54 + row * 11;
            text(`${row + 1}. ${pl.name.slice(0, 12)}`, 70, y, me ? PINK : "#fff", "left");
            text(pl.dead || over ? fmtTime(pl.t) : "ALIVE", W - 70, y, pl.dead || over ? "#fff" : GREEN, "right");
          });
        } else {
          text("YOU CAME DOWN", W / 2, y0 + 22, RED, "center", 16);
          text(`YOU LASTED ${fmtTime(s.time * 10)}`, W / 2, y0 + 52, "#fff");
          text(`${Math.floor(s.high)}M HIGH   ${s.kills} KILLS`, W / 2, y0 + 66, YELLOW);
          text(`STAGE ${s.stage + 1}: ${ZONES[s.zone].name}`, W / 2, y0 + 80, "#c8b8d8");
          text(`+${s.got} BUDS FOR SKINS`, W / 2, y0 + 94, GREEN);
          text(s.newBest ? "NEW BEST!" : `BEST ${fmtTime(best)}`, W / 2, y0 + 110, s.newBest ? GREEN : GREY);
          if (s.t > 1.3 && !room && Math.floor(clock * 2) % 2) text(touchSeen ? "TAP = AGAIN" : "CLICK / SPACE = AGAIN", W / 2, y0 + 136, "#fff");
        }
      }
    };

    openShopRef.current = () => {
      if (s.mode === "play" && !s.paused) return;
      openShop(s.paused);
    };
    let raf = 0;
    let last = performance.now();
    let lastUi = "";
    let lastMute = mutedRef.current;
    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      step(dt);
      // the start screen: the block slides by behind the menu
      if (s.mode === "ready") {
        s.camX += dt * 14;
        s.camY += dt * 5;
      }
      // the next stage's floor is painted while you play, a little every picture
      if (s.mode === "play") {
        const f = floorFor(s.rise > 0 && !s.rose ? s.stage : s.stage + 1);
        if (!f.done) f.build(1.5);
        // (too slow for this device: one step less fine)
        if (!s.pick && !s.paused && watch.tick(dt) && SHARP > 2) {
          SHARP--;
          pics.clear();
          fit();
        }
      }
      render(now / 1000);
      // the music follows the sound button
      if (lastMute !== mutedRef.current) {
        lastMute = mutedRef.current;
        if (song) song.volume = lastMute ? 0 : MUSIC_VOLUME;
      }
      if (song) {
        if (s.paused && !song.paused) song.pause();
        else if (!s.paused && song.paused && s.mode === "play" && !song.ended) void song.play().catch(() => {});
      }
      // the buttons on top of the game (GAMES, HEAD TO HEAD, SOUND) only show when you're not playing
      const st: Ui = shopUi.open ? "shop" : s.paused ? "paused" : s.mode;
      if (st !== lastUi) {
        lastUi = st;
        setUi(st);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      if (s.mode === "play") shop.add(s.got); // leaving mid-run: keep the buds
      stopSong();
      window.removeEventListener("resize", fitSoon);
      window.removeEventListener("orientationchange", fitSoon);
      document.removeEventListener("fullscreenchange", fitSoon);
      fitWatch?.disconnect();
      fitTimers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onHidden);
      box.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", stickOff);
      window.removeEventListener("pointercancel", stickOff);
      try {
        void ac?.close();
      } catch {}
    };
  }, [pixelFont]);

  const roundOn = !!room && room.start > 0 && room.win < 0;
  const roundOver = !!room && room.start > 0 && room.win >= 0;
  const showBar = ui !== "play" && ui !== "shop";
  return (
    <div className="ph-root" style={{ fontFamily: pixelFont }}>
      <div className="ph-box" ref={boxRef}>
        <canvas ref={canvasRef} width={640} height={360} className="ph-canvas" />
        <ScorePanel game="high" title="PINK HIGH" apiRef={boardRef} fontFamily={pixelFont} width={W} height={180} format={fmtTime} minScore={50} />
        {showBar && !lobby && (
          <div className="ph-bar">
            <a
              href="/"
              onClick={() => {
                try {
                  sessionStorage.setItem("pinkmane-open-games", "1");
                } catch {}
              }}
            >
              ← GAMES
            </a>
            {!roundOn && ui !== "paused" && (
              <button type="button" className="ph-h2h" onClick={() => setLobby(true)}>
                {room ? `ROOM ${room.code}` : "HEAD TO HEAD"}
              </button>
            )}
            <span className="ph-right">
              {!roundOn && (
                <button type="button" onClick={() => openShopRef.current()}>
                  SHOP
                </button>
              )}
              <FullscreenBlinkButton />
              <button type="button" onClick={toggleMute}>
                {muted ? "SOUND OFF" : "SOUND ON"}
              </button>
            </span>
          </div>
        )}
        {roundOver && ui === "dead" && !lobby && (
          <div className="ph-after">
            <button type="button" className="ph-go" onClick={() => void duelCall("again", { code: room!.code })}>
              REMATCH
            </button>
            <button type="button" onClick={leaveRoom}>
              LEAVE THE ROOM
            </button>
          </div>
        )}
        {lobby && (
          <div className="ph-lobbywrap" onPointerDown={(e) => e.stopPropagation()}>
            <div className="ph-lobby">
              <h2>HEAD TO HEAD</h2>
              <p>2 to 8 players. Everybody starts together. The last one alive wins.</p>
              {!room ? (
                <>
                  <label>
                    YOUR NAME
                    <input value={name} onChange={(e) => setName(e.target.value.slice(0, 12))} maxLength={12} placeholder="name" autoComplete="off" spellCheck={false} />
                  </label>
                  <button type="button" className="ph-go" onClick={makeRoom}>
                    MAKE A ROOM
                  </button>
                  <div className="ph-or">OR JOIN ONE</div>
                  <div className="ph-join">
                    <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4))} maxLength={4} placeholder="code" aria-label="Room code" autoComplete="off" spellCheck={false} />
                    <button type="button" onClick={joinRoom}>
                      JOIN
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="ph-code">{room.code}</div>
                  <div className="ph-small">IN THE ROOM ({room.players.length}):</div>
                  {room.players.map((pl, i) => (
                    <div key={i} className={`ph-line ${i === room.seat ? "ph-me" : ""}`}>
                      {i + 1}. {pl.name}
                      {i === 0 ? " (HOST)" : ""}
                    </div>
                  ))}
                  {room.start === 0 && room.seat === 0 && (
                    <button type="button" className="ph-go" disabled={room.players.length < 2} onClick={() => void duelCall("start", { code: room.code })}>
                      START
                    </button>
                  )}
                  <button type="button" onClick={() => void invite()}>
                    INVITE A FRIEND
                  </button>
                  <div className="ph-small ph-wait">
                    {room.start > 0 ? (room.win >= 0 ? "THE ROUND IS OVER: CLOSE THIS AND PRESS REMATCH" : "A ROUND IS ON") : room.seat === 0 ? (room.players.length < 2 ? "WAITING FOR SOMEONE TO JOIN..." : "PRESS START WHEN EVERYONE IS IN") : `WAITING FOR ${room.players[0].name} TO START...`}
                  </div>
                  <button type="button" onClick={leaveRoom}>
                    LEAVE THE ROOM
                  </button>
                </>
              )}
              {msg && <div className="ph-msg">{msg}</div>}
              <button type="button" className="ph-close" onClick={() => setLobby(false)}>
                CLOSE
              </button>
            </div>
          </div>
        )}
      </div>
      <style>{`
        .ph-root { position: fixed; inset: 0; background: #0a0410; color: #fff; overflow: hidden; touch-action: none; -webkit-user-select: none; user-select: none;
          padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px); box-sizing: border-box; }
        /* opened from the home screen like an app: stay clear of the clock */
        @media (pointer: coarse) and (display-mode: standalone) and (orientation: portrait) { .ph-root { padding-top: max(44px, env(safe-area-inset-top, 0px)); } }
        .ph-box { position: relative; width: 100%; height: 100%; }
        .ph-canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; image-rendering: pixelated; touch-action: none; cursor: crosshair; }
        .ph-bar { position: absolute; top: 8px; left: 8px; right: 8px; z-index: 6; display: flex; justify-content: space-between; align-items: flex-start; gap: 6px; pointer-events: none; }
        .ph-bar > * { pointer-events: auto; }
        .ph-h2h { margin-right: auto; } /* sits next to ← GAMES: in the middle it covered the PINK HIGH title on a sideways phone */
        .ph-right { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
        .ph-root button, .ph-bar a { font-family: inherit; font-size: 9px; color: #fff; background: #2a1640; border: 2px solid #6a4c8c; padding: 8px 9px; text-decoration: none; cursor: pointer; touch-action: manipulation; line-height: 1.2; }
        .ph-root button:hover, .ph-bar a:hover, .ph-root button:focus-visible, .ph-bar a:focus-visible { border-color: #fff; outline: none; }
        .ph-root button:disabled { opacity: 0.45; cursor: default; }
        .ph-root .ph-h2h { border-color: #ff5fd2; color: #ffd400; }
        .ph-root .ph-go { background: #ff5fd2; border-color: #fff; color: #1a0822; }
        .ph-after { position: absolute; left: 0; right: 0; bottom: 14%; z-index: 6; display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; }
        .ph-lobbywrap { position: absolute; inset: 0; z-index: 8; background: rgba(10,2,16,0.86); display: flex; align-items: center; justify-content: center; padding: 12px; overflow: auto; touch-action: auto; }
        .ph-lobby { width: min(340px, 100%); background: #1a0e28; border: 2px solid #ff5fd2; padding: 14px; display: flex; flex-direction: column; gap: 9px; font-size: 9px; line-height: 1.7; -webkit-user-select: text; user-select: text; }
        .ph-lobby h2 { margin: 0; font-size: 13px; color: #ff5fd2; }
        .ph-lobby p { margin: 0; color: #c8b8d8; font-size: 8px; }
        .ph-lobby label { display: flex; flex-direction: column; gap: 5px; color: #c8b8d8; font-size: 8px; }
        .ph-lobby input { font-family: inherit; font-size: 16px; background: #0a0410; color: #fff; border: 2px solid #6a4c8c; padding: 8px; text-transform: uppercase; width: 100%; box-sizing: border-box; min-width: 0; }
        .ph-lobby input:focus { border-color: #fff; outline: none; }
        .ph-join { display: flex; gap: 6px; }
        .ph-or { text-align: center; color: #8a7a9a; font-size: 8px; }
        .ph-code { font-size: 26px; letter-spacing: 6px; text-align: center; color: #ffd400; }
        .ph-small { font-size: 8px; color: #c8b8d8; }
        .ph-wait { color: #ffd400; }
        .ph-line { font-size: 9px; overflow-wrap: anywhere; }
        .ph-me { color: #ff5fd2; }
        .ph-msg { color: #ffd400; font-size: 8px; overflow-wrap: anywhere; }
        .ph-root .ph-close { align-self: center; }
      `}</style>
    </div>
  );
}
