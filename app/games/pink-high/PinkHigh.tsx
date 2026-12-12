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
// Every 4 joints you float up into the next ZONE (new look, new monsters). Every 5 joints the ring turns into a better TOOL.
// THE BOARD: the Top 10 is how long you survived (board "high" in app/api/scores/shared.ts).
// THE SHOP: only skins, bought with buds. No upgrades to buy, everybody starts the same.
// HEAD TO HEAD: a room with a code, 2 to 8 players, everybody starts together, the last one alive wins (app/api/high).

import { useCallback, useEffect, useRef, useState } from "react";
import { ScorePanel, type ScoreApi } from "../../components/Scoreboard";
import { buzz } from "../../../game/buzz";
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
const LEVELS_PER_ZONE = 4; // every this many joints you float up into the next zone
const MUSIC_VOLUME = 0.45;

const PINK = "#ff5fd2";
const YELLOW = "#ffd400";
const RED = "#ff2a2a";
const GREEN = "#7dff6a";
const ICE = "#9fe8ff";
const GREY = "#8a7a9a";
const SHARP = 2; // the canvas has this many real pixels for every game pixel, so the corner texts can be drawn smaller than the game's pixels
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
const TOOLS = ["SPIKES", "SAW BLADES", "FIRE BALLS", "LIGHTNING", "PINK SUNS"];

// ---------- skins (the shop: only looks, bought with buds) ----------
// B = hair, D = dark hair, F = skin, A = outline, T = tee, J = joint, E = the lit end
const SKINS: { id: string; name: string; price: number; pal: Record<string, string> }[] = [
  { id: "pink", name: "PINK", price: 0, pal: { B: "#d63cc8", D: "#8a1f86", F: "#ffc800", A: "#111111", T: "#3a3a3a", J: "#f2f2f2", E: "#ff7a1a" } },
  { id: "alien", name: "ALIEN", price: 200, pal: { B: "#5ce8ff", D: "#2a7a9a", F: "#7dff6a", A: "#111111", T: "#2a1640", J: "#f2f2f2", E: "#ff7a1a" } },
  { id: "ghost", name: "GHOST", price: 600, pal: { B: "#ffffff", D: "#c8c8d8", F: "#e8f4ff", A: "#4a4a5a", T: "#9a9aae", J: "#f2f2f2", E: "#9fe8ff" } },
];
// THE SHOP's rows (the shared PINK SHOP draws them): only skins, no upgrades
const HIGH_SHOP_ROWS: ShopRow[] = [{ kind: "head", label: "SKINS" }, ...SKINS.map((k): ShopRow => ({ kind: "item", id: `skin:${k.id}`, name: `${k.name} PINKMANE`, prices: [k.price], wear: true, info: [`THE ${k.name} LOOK`, "ONLY A LOOK, NO EXTRA POWERS"] }))];
const P_BODY = [".BBBBB...", "BBBDBBB..", "BBBBBBB..", "BFFFFFB..", "BFAFAFB..", ".FFFFFJJE", ".TTTTT...", "FTTTTTF..", ".TTTTT..."];
const P_FRAMES = [
  [...P_BODY, ".A...A...", ".A...A..."],
  [...P_BODY, ".A..A....", "..A..A..."],
];

// ---------- monsters ----------
type Ai = "chase" | "dash" | "shoot" | "ring" | "aim" | "spiral" | "home";
type MobDef = { hp: number; sp: number; r: number; xp: number; ai: Ai; rows: string[]; pal: Record<string, string> };
const MOBS: Record<string, MobDef> = {
  //        hp  speed  size  buds  how it fights
  slime: { hp: 2, sp: 22, r: 4, xp: 1, ai: "chase", rows: ["........", "..GGGG..", ".GGGGGG.", "GGWGGWGG", "GGAGGAGG", "GGGGGGGG", "GGGGGGGG", ".G.GG.G."], pal: { G: "#4ad04a", W: "#fff", A: "#111" } },
  rat: { hp: 2, sp: 48, r: 4, xp: 1, ai: "chase", rows: ["........", "R.....R.", "RR...RR.", ".RRRRRR.", ".RARRAR.", ".RRRRRRP", "..RRRR.P", "..R..R.."], pal: { R: "#8a8a96", A: "#ff2a2a", P: "#ff9ac8" } },
  bird: { hp: 3, sp: 30, r: 4, xp: 2, ai: "dash", rows: ["........", "W......W", "WW....WW", ".WWBBWW.", "..BABA..", "..BYYB..", "...BB...", "........"], pal: { W: "#ffffff", B: "#ff9a1a", A: "#111", Y: "#ffd400" } },
  cloud: { hp: 6, sp: 18, r: 5, xp: 2, ai: "shoot", rows: ["..CCCC..", ".CCCCCC.", "CCACCACC", "CCCCCCCC", ".CCCCCC.", "..L..L..", ".L..L...", "........"], pal: { C: "#b4bccc", A: "#ff2a2a", L: "#9fe8ff" } },
  eye: { hp: 9, sp: 16, r: 5, xp: 3, ai: "ring", rows: ["..WWWW..", ".WWWWWW.", "WWRRRRWW", "WWRAARWW", "WWRAARWW", "WWRRRRWW", ".WWWWWW.", "..WWWW.."], pal: { W: "#f2f2f2", R: "#ff2a2a", A: "#111" } },
  alien: { hp: 8, sp: 40, r: 4, xp: 3, ai: "aim", rows: ["..NNNN..", ".NNNNNN.", "NAANNAAN", "NAANNAAN", ".NNNNNN.", "..NNNN..", "...NN...", "..N..N.."], pal: { N: "#7dff6a", A: "#111" } },
  ufo: { hp: 14, sp: 14, r: 6, xp: 4, ai: "spiral", rows: ["........", "...UU...", "..UWWU..", ".UUUUUU.", "UUYUUYUU", ".UUUUUU.", "........", "........"], pal: { U: "#b0b6c8", W: "#9fe8ff", Y: "#ffd400" } },
  skull: { hp: 7, sp: 52, r: 4, xp: 3, ai: "home", rows: [".VVVVVV.", "VVVVVVVV", "VAAVVAAV", "VAAVVAAV", "VVVAAVVV", ".VVVVVV.", ".VAVAVV.", "........"], pal: { V: "#ff9af0", A: "#2a0730" } },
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
const cardX = (i: number) => 14 + i * 100;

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
const hash = (a: number, b: number) => {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// a time in tenths of a second, written 3:35.2
const fmtTime = (tenths: number) => {
  const t = Math.max(0, Math.floor(tenths));
  const sec = Math.floor(t / 10);
  return `${Math.floor(sec / 60)}:${sec % 60 < 10 ? "0" : ""}${sec % 60}.${t % 10}`;
};
function sprite(rows: string[], pal: Record<string, string>) {
  const cv = document.createElement("canvas");
  cv.width = rows[0].length;
  cv.height = rows.length;
  const g = cv.getContext("2d")!;
  rows.forEach((r, y) =>
    r.split("").forEach((ch, x) => {
      if (pal[ch]) {
        g.fillStyle = pal[ch];
        g.fillRect(x, y, 1, 1);
      }
    })
  );
  return cv;
}
function whiteCopy(src: HTMLCanvasElement) {
  const cv = document.createElement("canvas");
  cv.width = src.width;
  cv.height = src.height;
  const g = cv.getContext("2d")!;
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = "#fff";
  g.fillRect(0, 0, cv.width, cv.height);
  return cv;
}

// ---------- types ----------
type Mob = { kind: string; x: number; y: number; hp: number; r: number; hit: number; flash: number; kx: number; ky: number; atk: number; wind: number; dx: number; dy: number; n: number; side: number; t: number };
type Shot = { x: number; y: number; vx: number; vy: number; life: number; col: string; r: number };
type Part = { x: number; y: number; vx: number; vy: number; life: number; col: string; size: number };
type Pop = { x: number; y: number; text: string; col: string; life: number };
type Orb = { x: number; y: number };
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
    const fit = () => {
      // 320 wide always; as tall as the screen's shape (a phone held upright gets a tall playfield)
      const r = box.getBoundingClientRect();
      // A screen WIDER than the game's normal shape (a phone held sideways): the game gets wider instead of leaving
      // empty strips left and right. You see a bit more of the world to the sides.
      const shape = r.width / Math.max(1, r.height);
      W = shape > 320 / 180 ? Math.min(480, Math.round((180 * shape) / 2) * 2) : 320;
      H = Math.max(180, Math.min(640, Math.round((W * r.height) / Math.max(1, r.width))));
      if (cv.width !== W * SHARP) cv.width = W * SHARP;
      if (cv.height !== H * SHARP) cv.height = H * SHARP;
      c.imageSmoothingEnabled = false;
      // THE CORNERS (hearts, the joint, the clock, the map, kills, your tool): half size on a big screen so the game gets
      // the attention. On a phone they stay as they were, or they'd be too small to read.
      hudK = r.width >= 900 ? 1 : 2;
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
    const players = SKINS.map((sk) => P_FRAMES.map((rows) => sprite(rows, sk.pal)));
    const mobImg: Record<string, { img: HTMLCanvasElement; white: HTMLCanvasElement }> = {};
    for (const k of Object.keys(MOBS)) {
      const img = sprite(MOBS[k].rows, MOBS[k].pal);
      mobImg[k] = { img, white: whiteCopy(img) };
    }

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
        const img = players[i][Math.floor(Math.max(0, t) * 4) % 2];
        const w = Math.min(54, Math.floor(box.w * 0.6));
        g.drawImage(img, Math.round(box.x + box.w / 2 - w / 2), Math.round(box.y + box.h / 2 - (w * 11) / 18), w, Math.round((w * 11) / 9));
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
      zone: 0,
      tool: 0,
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
      pick: null as null | { opts: number[]; row: number; t: number },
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
    const dmg = () => (1 + up("sharp")) * (1 + s.tool * 0.6);
    const orbR = () => 2.5 + s.tool * 0.8;
    const edge = () => Math.hypot(W, H) / 2 + 24; // just off the screen: where monsters come from
    const maxShots = () => 45 + s.zone * 15; // never more shots in the air than this, so there is always a way through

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
      banner(versus ? "LAST ONE ALIVE WINS" : ZONES[0].name, versus ? YELLOW : PINK);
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
    const spawn = () => {
      const z = ZONES[s.zone];
      const kind = z.mobs[Math.random() < 0.55 ? 0 : (1 + Math.random() * (z.mobs.length - 1)) | 0];
      const d = MOBS[kind];
      // when you keep running one way, most of them come from where you're HEADING (so you can't just outrun everything)
      const going = Math.hypot(s.hx, s.hy);
      const a = going > 0.5 && Math.random() < 0.75 ? Math.atan2(s.hy, s.hx) + (Math.random() - 0.5) * 2.2 : Math.random() * 6.283;
      const R = edge() + Math.random() * 30;
      const tough = 1 + s.time / TOUGHER_EVERY + s.zone * 0.5; // they get tougher the longer you last
      s.mobs.push({ kind, x: s.px + Math.cos(a) * R, y: s.py + Math.sin(a) * R, hp: d.hp * tough, r: d.r, hit: 0, flash: 0, kx: 0, ky: 0, atk: 1 + Math.random() * 2, wind: 0, dx: 0, dy: 0, n: 0, side: Math.random() < 0.5 ? 1 : -1, t: Math.random() * 9 });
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
      if (s.inv > 0 || s.dash > 0 || s.mode !== "play") return;
      s.hp--;
      s.inv = 1.1;
      s.shake = 0.3;
      s.flash = 0.25;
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
      const d = MOBS[m.kind];
      s.kills++;
      burst(m.x, m.y, 10, [Object.values(d.pal)[0], "#fff"], 60);
      for (let i = 0; i < d.xp; i++) s.buds.push({ x: m.x + (Math.random() - 0.5) * 8, y: m.y + (Math.random() - 0.5) * 8, t: Math.random() * 6 });
      if (m.kind === "skull") for (let i = 0; i < 6; i++) shot(m.x, m.y, i * 1.047, 45, PINK);
      tone(500 + Math.random() * 300, 150, 0.08, "square", 0.025);
    };
    const levelUp = () => {
      s.xp -= need();
      s.lvl++;
      tone(523, 523, 0.08);
      tone(659, 659, 0.08, "square", 0.04, 0.08);
      tone(784, 1046, 0.2, "square", 0.04, 0.16);
      const zone = Math.min(ZONES.length - 1, Math.floor((s.lvl - 1) / LEVELS_PER_ZONE));
      if (zone !== s.zone) {
        s.zone = zone;
        s.flash = 0.8;
        banner(ZONES[zone].name, YELLOW, 3);
        // a new zone is a jump in how hard it is, so you arrive with ALL YOUR HEARTS FULL
        if (s.hp < s.maxHp) {
          s.hp = s.maxHp;
          pop(s.px, s.py - 24, "HEARTS FULL!", "#ff4a6a");
        }
        s.shots = [];
        nextSong();
      }
      // A NEW TOOL WITH EVERY ZONE (it used to change every 5 joints, on its own clock): new place, new weapon
      const tool = Math.min(TOOLS.length - 1, s.zone);
      if (tool !== s.tool) {
        s.tool = tool;
        banner(`NEW: ${TOOLS[tool]}`, ICE, 3);
      }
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
        s.pick = { opts, row: 1, t: 0 };
        keys.clear();
        stick.on = false;
        stick.x = stick.y = 0;
      }
    };

    // ---------- update ----------
    const step = (dt: number) => {
      s.t += dt;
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
        p.vx *= 0.92;
        p.vy *= 0.92;
        p.life -= dt;
      }
      s.parts = s.parts.filter((p) => p.life > 0);
      for (const p of s.pops) {
        p.y -= 12 * dt;
        p.life -= dt;
      }
      s.pops = s.pops.filter((p) => p.life > 0);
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
        s.parts.push({ x: s.px, y: s.py, vx: 0, vy: 0, life: 0.25, col: Math.random() < 0.5 ? PINK : "#fff", size: 2 });
        if (s.dash <= 0) s.inv = Math.max(s.inv, 0.08); // (a blink of safety when you land)
      } else if (il > 0) {
        const v = PLAYER_SPEED * (1 + up("feet") * 0.1) * Math.min(1, il) * dt;
        s.px += (ix / il) * v;
        s.py += (iy / il) * v;
        s.walk += dt * 9;
        if (Math.abs(ix) > 0.1) s.face = ix > 0 ? 1 : -1;
      }
      // (where you're heading: follows the way you actually moved this frame, slowly)
      {
        const mvx = s.dash > 0 ? s.ddx : il > 0 ? ix / il : 0;
        const mvy = s.dash > 0 ? s.ddy : il > 0 ? iy / il : 0;
        const k = Math.min(1, dt * 1.2);
        s.hx += (mvx - s.hx) * k;
        s.hy += (mvy - s.hy) * k;
      }
      // smoke from the joint
      if (Math.random() < dt * 9) s.parts.push({ x: s.px + s.face * 5, y: s.py - 1, vx: (Math.random() - 0.5) * 8, vy: -14 - Math.random() * 8, life: 0.8, col: Math.random() < 0.5 ? "#d8d0e0" : "#a89ab8", size: 1 });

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
        const d = MOBS[m.kind];
        const dx = s.px - m.x;
        const dy = s.py - m.y;
        const dist = Math.hypot(dx, dy) || 1;
        m.hit -= dt;
        m.flash -= dt;
        m.atk -= dt;
        m.t += dt;
        let wx = dx / dist;
        let wy = dy / dist;
        let sp = d.sp * (1 + Math.min(0.5, s.time / 300));
        if (d.ai === "dash") {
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
        m.kx *= 0.86;
        m.ky *= 0.86;
        // the ring hits it
        if (m.hit <= 0)
          for (const o of orbs) {
            if (Math.hypot(o.x - m.x, o.y - m.y) < orbR() + m.r) {
              m.hp -= dmg();
              m.hit = 0.22;
              m.flash = 0.08;
              const l = Math.hypot(m.x - s.px, m.y - s.py) || 1;
              m.kx = ((m.x - s.px) / l) * 90;
              m.ky = ((m.y - s.py) / l) * 90;
              burst(o.x, o.y, 3, ["#fff", YELLOW], 40);
              if (m.hp <= 0) kill(m);
              break;
            }
          }
        if (m.hp > 0 && dist < m.r + 3) hurt();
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
          if (d > 0 && d < min) {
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
          m.kx += b.vx * 0.3;
          m.ky += b.vy * 0.3;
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
      if (s.zone >= 2) {
        s.cometT -= dt;
        if (s.cometT <= 0) {
          s.cometT = Math.max(1.2, 5 - s.time / 80);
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
      const reach = 16 + up("magnet") * 10;
      for (const b of s.buds) {
        b.t += dt;
        const d = Math.hypot(s.px - b.x, s.py - b.y) || 1;
        if (d < reach) {
          const v = Math.min(d, 150 * dt);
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
      s.spawnT -= dt;
      if (s.spawnT <= 0 && s.mobs.length < 40 + s.zone * 10) {
        s.spawnT = Math.max(0.14, 0.95 * Math.pow(0.988, s.time));
        const group = 1 + Math.floor(s.time / 45);
        for (let i = 0; i < group; i++) spawn();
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
    const drawGround = (cx: number, cy: number, clock: number) => {
      const z = ZONES[s.zone];
      const T = 16;
      const x0 = Math.floor(cx / T);
      const y0 = Math.floor(cy / T);
      for (let ty = y0; ty <= y0 + Math.ceil(H / T); ty++)
        for (let tx = x0; tx <= x0 + Math.ceil(W / T); tx++) {
          const h = hash(tx, ty);
          const X = tx * T - cx;
          const Y = ty * T - cy;
          c.fillStyle = (tx + ty) & 1 ? z.a : z.b;
          c.fillRect(X, Y, T, T);
          c.fillStyle = z.deco;
          if (s.zone === 0) {
            // cracks + drain covers
            if (h < 0.12) {
              c.fillRect(X + 3, Y + 5, 6, 1);
              c.fillRect(X + 8, Y + 6, 3, 1);
            } else if (h > 0.95) c.fillRect(X + 6, Y + 6, 4, 4);
          } else if (s.zone === 1) {
            // little clouds drifting
            if (h < 0.1) {
              const d = Math.round(Math.sin(clock * 0.6 + h * 60) * 3);
              c.globalAlpha = 0.35;
              c.fillRect(X + 2 + d, Y + 6, 12, 4);
              c.fillRect(X + 5 + d, Y + 3, 6, 3);
              c.globalAlpha = 1;
            }
          } else if (s.zone === 2) {
            // THE STRATOSPHERE: northern lights wave across the floor in green and violet bands, thin streaks of wind,
            // and now and then a pale moon (before, this zone looked like Cloud 9 in another blue)
            const wave = Math.sin(tx * 0.35 + clock * 0.7 + Math.sin(ty * 0.22 + clock * 0.4) * 2.2);
            if (wave > 0.55) {
              c.globalAlpha = 0.1 + (wave - 0.55) * 0.5;
              c.fillStyle = (ty + ((tx / 3) | 0)) % 5 < 3 ? "#5cff8a" : "#b48cff";
              c.fillRect(X, Y, T, T);
              c.globalAlpha = 1;
              c.fillStyle = z.deco;
            }
            if (h < 0.2) {
              const d = ((clock * 22 + h * 400) | 0) % T;
              c.globalAlpha = 0.5;
              c.fillRect(X + d, Y + (((h * 53) | 0) % T), 4, 1);
              c.globalAlpha = 1;
            }
            if (h > 0.988) {
              c.fillStyle = "#e8f0ff";
              c.fillRect(X + 4, Y + 3, 8, 10);
              c.fillRect(X + 3, Y + 5, 10, 6);
              c.fillStyle = "#b6c4e6";
              c.fillRect(X + 6, Y + 5, 2, 2);
              c.fillRect(X + 9, Y + 9, 2, 2);
            }
          } else if (s.zone === 3) {
            // stars that twinkle + a planet now and then
            if (h < 0.3) {
              c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(clock * 2 + h * 50));
              c.fillRect(X + (((h * 97) | 0) % T), Y + (((h * 53) | 0) % T), 1, 1);
              c.globalAlpha = 1;
            }
            if (h > 0.985) {
              c.fillStyle = "#b48cff";
              c.fillRect(X + 4, Y + 4, 8, 8);
              c.fillStyle = "#7a52c8";
              c.fillRect(X + 6, Y + 8, 6, 4);
            }
          } else {
            const v = Math.sin(tx * 0.7 + clock * 1.5) + Math.sin(ty * 0.8 - clock * 1.2);
            if (v > 1.1) {
              c.globalAlpha = 0.25;
              c.fillRect(X, Y, T, T);
              c.globalAlpha = 1;
            }
            if (h < 0.08) c.fillRect(X + 7, Y + 7, 2, 2);
          }
        }
    };
    const drawOrb = (x: number, y: number, i: number, clock: number, o: Orb) => {
      const X = Math.round(x);
      const Y = Math.round(y);
      const t = s.tool;
      if (t === 0) {
        c.fillStyle = "#111";
        c.fillRect(X - 2, Y - 2, 5, 5);
        c.fillStyle = "#e8e8f0";
        c.fillRect(X - 1, Y - 2, 3, 5);
        c.fillRect(X - 2, Y - 1, 5, 3);
        c.fillStyle = "#8a8a96";
        c.fillRect(X, Y, 1, 1);
      } else if (t === 1) {
        const f = Math.floor(clock * 20 + i) % 2;
        c.fillStyle = "#c8ccd8";
        c.fillRect(X - 3, Y - 2, 7, 5);
        c.fillRect(X - 2, Y - 3, 5, 7);
        c.fillStyle = "#fff";
        if (f) {
          c.fillRect(X - 4, Y, 1, 1);
          c.fillRect(X + 4, Y, 1, 1);
          c.fillRect(X, Y - 4, 1, 1);
          c.fillRect(X, Y + 4, 1, 1);
        } else {
          c.fillRect(X - 3, Y - 3, 1, 1);
          c.fillRect(X + 3, Y - 3, 1, 1);
          c.fillRect(X - 3, Y + 3, 1, 1);
          c.fillRect(X + 3, Y + 3, 1, 1);
        }
        c.fillStyle = "#5a5a66";
        c.fillRect(X - 1, Y - 1, 3, 3);
      } else if (t === 2) {
        c.fillStyle = RED;
        c.fillRect(X - 4, Y - 3, 9, 7);
        c.fillRect(X - 3, Y - 4, 7, 9);
        c.fillStyle = "#ff9a1a";
        c.fillRect(X - 3, Y - 3, 7, 7);
        c.fillStyle = "#fff6a0";
        c.fillRect(X - 1, Y - 1, 3, 3);
        if (Math.random() < 0.5) s.parts.push({ x: o.x, y: o.y, vx: 0, vy: -10, life: 0.25, col: "#ff7a1a", size: 1 });
      } else if (t === 3) {
        c.fillStyle = ICE;
        c.fillRect(X - 4, Y - 1, 9, 3);
        c.fillRect(X - 1, Y - 4, 3, 9);
        c.fillRect(X - 3, Y - 3, 7, 7);
        c.fillStyle = "#fff";
        c.fillRect(X - 2, Y - 2, 5, 5);
      } else {
        c.globalAlpha = 0.35;
        c.fillStyle = PINK;
        c.fillRect(X - 7, Y - 5, 15, 11);
        c.fillRect(X - 5, Y - 7, 11, 15);
        c.globalAlpha = 1;
        c.fillRect(X - 5, Y - 4, 11, 9);
        c.fillRect(X - 4, Y - 5, 9, 11);
        c.fillStyle = "#fff";
        c.fillRect(X - 2, Y - 2, 5, 5);
      }
    };
    const drawBud = (X: number, Y: number) => {
      c.fillStyle = "#1a5a1a";
      c.fillRect(X - 2, Y - 1, 4, 3);
      c.fillStyle = GREEN;
      c.fillRect(X - 1, Y - 2, 2, 3);
      c.fillRect(X - 2, Y - 1, 1, 1);
      c.fillRect(X + 1, Y - 1, 1, 1);
    };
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
      for (const m of s.mobs) dot(m.x, m.y, RED, m.r > 4);
      for (const kk of s.comets) dot(kk.x, kk.y, "#ff9a1a", true);
      c.fillStyle = PINK;
      c.fillRect(x + S / 2 - 1 - fat, y + S / 2 - 1 - fat, 3 + fat * 2, 3 + fat * 2);
    };

    const render = (clock: number) => {
      c.setTransform(SHARP, 0, 0, SHARP, 0, 0);
      const net = netRef.current;
      const room = net.room;
      let sx = 0;
      let sy = 0;
      if (s.shake > 0) {
        sx = Math.round((Math.random() - 0.5) * 5);
        sy = Math.round((Math.random() - 0.5) * 5);
      }
      const cx = Math.round(s.px - W / 2) + sx;
      const cy = Math.round(s.py - H / 2) + sy;
      drawGround(cx, cy, clock);

      // buds. Until you've picked up your first few, they blink in a white ring and the nearest one says GRAB IT
      const teach = s.mode === "play" && s.got < 3 && s.lvl === 1;
      let near = -1;
      let nearD = 1e9;
      s.buds.forEach((b, i) => {
        const X = Math.round(b.x - cx);
        const Y = Math.round(b.y - cy + Math.sin(b.t * 5));
        if (teach) {
          const d = Math.hypot(b.x - s.px, b.y - s.py);
          if (d < nearD) {
            nearD = d;
            near = i;
          }
          if (Math.floor(clock * 6) % 2) {
            c.strokeStyle = "#ffffff";
            c.lineWidth = 1;
            c.strokeRect(X - 5.5, Y - 5.5, 11, 11);
          } else {
            c.strokeStyle = GREEN;
            c.lineWidth = 1;
            c.strokeRect(X - 4.5, Y - 4.5, 9, 9);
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
          text("GRAB IT!", Math.max(34, Math.min(W - 34, X)), Y - 20 - bob, Math.floor(clock * 6) % 2 ? "#ffffff" : GREEN);
          c.fillStyle = "#ffffff";
          c.fillRect(Math.round(X) - 2, Math.round(Y) - 10 - bob, 5, 1);
          c.fillRect(Math.round(X) - 1, Math.round(Y) - 9 - bob, 3, 1);
          c.fillRect(Math.round(X), Math.round(Y) - 8 - bob, 1, 1);
        }
      }

      // comets: the warning line
      for (const k of s.comets)
        if (k.warn > 0) {
          c.strokeStyle = `rgba(255,60,40,${0.25 + 0.4 * (Math.floor(clock * 12) % 2)})`;
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(k.x - cx, k.y - cy);
          c.lineTo(k.x - cx + Math.cos(k.a) * 900, k.y - cy + Math.sin(k.a) * 900);
          c.stroke();
        }
      // the ring's circle + lightning between the stars
      if (s.mode === "play") {
        c.strokeStyle = "rgba(255,95,210,0.18)";
        c.lineWidth = 1;
        c.beginPath();
        c.arc(Math.round(s.px - cx), Math.round(s.py - cy), radius(), 0, 6.283);
        c.stroke();
        const n = spikes();
        if (s.tool === 3 && s.orbs.length >= n) {
          c.strokeStyle = Math.floor(clock * 20) % 2 ? "#fff" : ICE;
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
      // monsters
      for (const m of s.mobs) {
        const im = mobImg[m.kind];
        const img = m.flash > 0 || (m.wind > 0 && Math.floor(clock * 16) % 2) ? im.white : im.img;
        const X = Math.round(m.x - cx - img.width / 2);
        const Y = Math.round(m.y - cy - img.height / 2 + Math.sin(m.t * 6));
        c.fillStyle = "rgba(0,0,0,0.35)";
        c.fillRect(X + 1, Y + img.height, img.width - 2, 2);
        c.drawImage(img, X, Y);
      }
      // Pinkmane
      if (s.mode === "play") {
        const img = players[wornIx()][Math.floor(s.walk) % 2];
        const X = Math.round(s.px - cx);
        const Y = Math.round(s.py - cy);
        c.fillStyle = "rgba(0,0,0,0.4)";
        c.fillRect(X - 4, Y + 6, 8, 2);
        if (s.dash > 0) {
          // the hop: up in the air and rolling once round
          const k = 1 - s.dash / DASH_TIME;
          c.save();
          c.translate(X, Y - Math.round(Math.sin(k * Math.PI) * 7));
          c.rotate(k * 6.283 * s.face);
          c.scale(s.face, 1);
          c.drawImage(img, -4, -5);
          c.restore();
        } else if (!(s.inv > 0.1 && Math.floor(clock * 14) % 2)) {
          c.save();
          c.translate(X, Y - 5);
          c.scale(s.face, 1);
          c.drawImage(img, -4, 0);
          c.restore();
        }
        // the little bar under you: when it's full you can hop again
        if (s.dashCd > 0 && s.dash <= 0) {
          c.fillStyle = "#111";
          c.fillRect(X - 5, Y + 9, 10, 2);
          c.fillStyle = PINK;
          c.fillRect(X - 5, Y + 9, Math.round(10 * (1 - s.dashCd / DASH_WAIT)), 2);
        }
        s.orbs.forEach((o, i) => drawOrb(o.x - cx, o.y - cy, i, clock, o));
      }
      for (const k of s.comets)
        if (k.warn <= 0) {
          c.fillStyle = "#fff6a0";
          c.fillRect(Math.round(k.x - cx) - 3, Math.round(k.y - cy) - 3, 7, 7);
        }
      for (const b of s.shots) {
        const X = Math.round(b.x - cx);
        const Y = Math.round(b.y - cy);
        c.fillStyle = b.col;
        c.fillRect(X - b.r, Y - b.r + 1, b.r * 2 + 1, b.r * 2 - 1);
        c.fillRect(X - b.r + 1, Y - b.r, b.r * 2 - 1, b.r * 2 + 1);
        c.fillStyle = "#fff";
        c.fillRect(X, Y, 1, 1);
      }
      // your hop shots: a white spike with a pink tail
      for (const b of s.darts) {
        const X = Math.round(b.x - cx);
        const Y = Math.round(b.y - cy);
        const l = Math.hypot(b.vx, b.vy) || 1;
        c.fillStyle = PINK;
        c.fillRect(Math.round(X - (b.vx / l) * 4), Math.round(Y - (b.vy / l) * 4), 2, 2);
        c.fillRect(Math.round(X - (b.vx / l) * 2), Math.round(Y - (b.vy / l) * 2), 2, 2);
        c.fillStyle = "#111";
        c.fillRect(X - 1, Y - 1, 4, 4);
        c.fillStyle = "#fff";
        c.fillRect(X, Y, 2, 2);
      }
      for (const p of s.parts) {
        c.fillStyle = p.col;
        c.fillRect(Math.round(p.x - cx), Math.round(p.y - cy), p.size, p.size);
      }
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
        c.fillStyle = s.hp > 0 && s.flash > 0.3 ? `rgba(255,255,255,${s.flash})` : `rgba(255,0,40,${s.flash})`;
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
        text(`${Math.floor(s.high)}M HIGH`, HW / 2, 14, YELLOW);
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
        text(s.banner, W / 2, Math.round(H * 0.25), s.bannerC, "center", s.banner.length > 18 ? 8 : 16);
        c.globalAlpha = 1;
      }

      const y0 = top0();
      // ---------- pick an upgrade ----------
      if (s.pick) {
        c.fillStyle = "rgba(10,2,16,0.8)";
        c.fillRect(0, 0, W, H);
        text("YOU GOT HIGHER!", W / 2, y0 + 14, Math.floor(clock * 4) % 2 ? YELLOW : PINK);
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
          c.fillStyle = u.color;
          c.fillRect(x + CARD_W / 2 - 6, y + 9, 12, 12);
          c.fillStyle = "#1e0e28";
          c.fillRect(x + CARD_W / 2 - 3, y + 12, 6, 6);
          c.fillStyle = "#fff";
          c.fillRect(x + CARD_W / 2 - 1, y + 14, 2, 2);
          text(u.name[0], x + CARD_W / 2, y + 28, "#fff");
          text(u.name[1], x + CARD_W / 2, y + 38, "#fff");
          if (u.max < 99) text(`${up(u.id) + 1} OF ${u.max}`, x + CARD_W / 2, y + 54, GREY);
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
        c.fillStyle = "rgba(10,2,16,0.72)";
        c.fillRect(0, 0, W, H);
        text("PINK HIGH", W / 2, y0 + 8, PINK, "center", 24);
        text("HOW HIGH CAN YOU GET?", W / 2, y0 + 36, YELLOW);
        // the skin picker: the skin itself, big, floating with its spikes going round (no box behind it)
        const sk = SKINS[skinSel];
        const img = players[skinSel][Math.floor(clock * 4) % 2];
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
          const X = Math.round(mx + Math.cos(a) * 26);
          const Y = Math.round(my + 2 + Math.sin(a) * 7);
          c.fillStyle = "#111";
          c.fillRect(X - 2, Y - 2, 5, 5);
          c.fillStyle = "#e8e8f0";
          c.fillRect(X - 1, Y - 2, 3, 5);
          c.fillRect(X - 2, Y - 1, 5, 3);
        };
        for (let i = 0; i < 3; i++) spike(i, false);
        c.drawImage(img, mx - 18, my - 22 + bob, 36, 44);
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
          text(`ZONE: ${ZONES[s.zone].name}`, W / 2, y0 + 80, "#c8b8d8");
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
        <canvas ref={canvasRef} width={W * SHARP} height={180 * SHARP} className="ph-canvas" />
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
