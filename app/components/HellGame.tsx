"use client";

import { useEffect, useRef } from "react";
import { ScorePanel, type ScoreApi } from "./Scoreboard";
import { attackOn } from "./ScoreAttack"; // a SCORE ATTACK round: no shop upgrades (the same chances for everyone)

import { isPhoneOrTablet } from "./device";
import {
  KIT,
  PAUSE_ROWS,
  askNextSong,
  SKIN_COLORS,
  drawFxIcon,
  drawFxSlider,
  drawOverScreen,
  drawPauseMenu,
  drawPinkShop,
  drawSidePanels,
  drawStartScreen,
  fxDrag,
  fxGain,
  fxKey,
  fxTap,
  leaveToGameMenu,
  loadFx,
  makeShop,
  newShopUi,
  panelShopHit,
  pauseKey,
  pauseTapRow,
  shopKey,
  shopTap,
  type ShopHooks,
  type ShopRow,
} from "./PinkShop";
import { buzz } from "../../game/buzz"; // the phone buzz on a hit (game/buzz.ts)

// PINK HELL: a top-down 2D shooter, a bit like the old 90s demon shooters.
// Pinkmane is stuck in a hell dungeon and the demons come out of the glowing portals in waves.
//   W A S D / arrows   = move
//   MOUSE              = aim (the red crosshair), Pinkmane always looks where you aim
//   CLICK (hold)       = shoot
//   1 / 2 / 3, Q, wheel = switch weapon (PISTOL never runs out, SHOTGUN needs shells, the SMG is a card you can get after a wave)
//   ESC / P            = pause menu: RESUME / RESTART / SHOP / GAME MENU (it also pauses by itself if you switch to another tab or window)
//   ← → on the start screen = pick the map: THE DUNGEON or THE LAVA PIT
//   S / DOWN on the start + game over screen = PINK SHOP (only skins: the upgrades are the cards after every wave). M = sounds, - / + = FX volume
// MONEY: SOULS. 1 for every demon you kill, 25 for BEARMANPIG.
// On phones + tablets (see HellPad.tsx): pink joystick = walk (Pinkmane looks the way he walks),
// FIRE button = shoot (hold it, it aims at the nearest demon by itself), GUN = switch weapon, PAUSE button at the top.
// You can also touch the game screen where you want to shoot.
// Demons:
//   IMP        = throws fireballs from far away (its eyes light up just before it throws)
//   PIG DEMON  = pink, fat, fast. Runs at you and bites
//   FIRE SKULL = small flying skull, dashes at you
//   HELL BAT   = small and quick, flies over the walls in a wobbly line (from wave 3)
//   THE BRUTE  = slow, tough, bites hard and stomps a ring of fire (from wave 6)
//   BEARMANPIG = the boss every 5 waves, a giant floating head that flies through walls
//   THE SKULL KING = the other boss (waves 10, 20, ...): charges, calls fire skulls, spits fire when he's hurt
// Dead demons sometimes drop SHELLS (yellow) or a MEDKIT (white with a red cross).
// THE GUN GETS HOT: hold fire too long and it OVERHEATS (the bar under the gun in the status bar). Then it can't shoot until it has cooled down.
// THE SHADOW: stand on one spot too long while demons are around and a black monster comes for you. One touch = dead. Keep moving!
// ONLINE TOP 10: when you die, a good score lets you type your name (see Scoreboard.tsx). Board id: "hell".

type Props = {
  // Goes up by 1 every time the player presses OK / Enter / Space (= start)
  actionSignal: number;
  // Degrees the click wheel was turned since the last frame (here: switches weapon)
  spinRef: React.MutableRefObject<number>;
  // The pixel font from the page, so the game text matches
  fontFamily: string;
  muted: boolean;
};

const GAME_TITLE = "PINK HELL";
const BEST_KEY = "pinkmane-hell-best";
const MAP_KEY = "pinkmane-hell-map"; // which map you picked last
const FX_KEY = "pinkmane-hell-fx";
const SHOP_KEY = "pinkmane-hell-shop";
const SMG_COOLDOWN = 0.09; // the SMG from the shop: fast, a bit wild, never runs out

// ---------- EASY TUNING (change these to make it easier / harder) ----------
const PLAYER_SPEED = 70; // pixels per second
const PLAYER_HP = 100;
const START_SHELLS = 16;
const PISTOL_COOLDOWN = 0.26; // seconds between pistol shots (smaller = faster)
const SHOTGUN_COOLDOWN = 0.75;
const SHOTGUN_PELLETS = 7;
const BULLET_SPEED = 380;
const LAVA_DAMAGE = 30; // per second while standing in lava
const DROP_CHANCE = 0.35; // chance a dead demon drops something
const SHELLS_PICKUP = 8;
const MEDKIT_HP = 20;
const DEMON_GAP = 14; // pigs + imps stay this far from you (they don't sit right on top of you any more)
const BITE_BOUNCE = 110; // how hard a pig bounces back after a bite (so you get a moment to run)
const BOSS_EVERY = 5; // the boss comes every this many waves
const DARKNESS = 0.62; // 0 = no darkness, 1 = pitch black outside your light
const LIGHT_RADIUS = 95; // how far your light reaches
const AUTO_AIM_RANGE = 200; // phones: while you hold FIRE, Pinkmane aims at the nearest demon he can see this close (pixels)
// THE GUN GETS HOT. Every shot heats it (0 = cold, 1 = full), and it cools by itself all the time.
// Full = OVERHEAT: no shooting at all until it is cold again. Holding fire overheats any gun in about 4 seconds.
const HEAT_PER_SHOT = [0.115, 0.3, 0.04]; // how much one shot heats the gun: pistol, shotgun, SMG (bigger = overheats sooner)
const HEAT_COOL = 0.2; // how fast it cools, per second (bigger = you can hold fire longer)
const OVERHEAT_COOL = 0.5; // how fast it cools once it has overheated (1 / this = seconds you can't shoot: 2)
// THE SHADOW: the black monster that comes when you stand still.
const STILL_SPACE = 14; // you count as "standing still" until you get this many pixels away from your spot
const STILL_WARN = 3.5; // seconds on one spot before the MOVE! warning
const STILL_TIME = 5; // seconds on one spot before THE SHADOW comes
const SHADE_SPEED = 115; // how fast it flies at you (you walk 70, so you can't outrun it for long)
const SHADE_LIFE = 6; // seconds it hunts you before it gives up
const SLOW_CURSE = 0.5; // the HEAVY CHAINS curse: your speed times this (0.5 = 35, slower than a pig demon)

// ---------- Screen ----------
const W = 320;
const H = 150; // same 64:30 shape as the handheld screen
const BAR = 14; // the status bar at the bottom
const VW = W;
const VH = H - BAR; // the part of the screen that shows the game world
const T = 10; // size of one map tile in pixels

// ---------- The map ----------
// # = wall   . = floor   ~ = lava (hurts!)   S = demon portal   P = where you start
const MAP = [
  "########################################",
  "#S..........#..............#..........S#",
  "#...........#..............#...........#",
  "#..##.......#....~~~~~~....#.......##..#",
  "#..##............~~~~~~............##..#",
  "#...........#....~~~~~~....#...........#",
  "#...........#..............#...........#",
  "####....##########....##########....####",
  "#......................................#",
  "#....##......##..........##......##....#",
  "#....##......##..........##......##....#",
  "#......................................#",
  "#.........~~~~............~~~~.........#",
  "#S..................P.................S#",
  "#.........~~~~............~~~~.........#",
  "#......................................#",
  "#....##......##..........##......##....#",
  "#....##......##..........##......##....#",
  "#......................................#",
  "####....##########....##########....####",
  "#...........#..............#...........#",
  "#..##..............................##..#",
  "#..##.......#....######....#.......##..#",
  "#...........#..............#...........#",
  "#S..........#..............#..........S#",
  "########################################",
];
// THE LAVA PIT: the second map (pick it on the start screen). The same size as the first one.
const MAP2 = [
"########################################",
"#S.......~~~~..........~~~~..........S.#",
"#........~~~~..........~~~~............#",
"#...##...~~~~...####...~~~~...##.......#",
"#...##..........####..........##.......#",
"#......................................#",
"#..~~~~~~~...............~~~~~~~~......#",
"#..~~~~~~~...####...##...~~~~~~~~......#",
"#............####...##.................#",
"#.....##...............##....###.......#",
"#.....##.....~~~~~~....##....###.......#",
"#............~~~~~~....................#",
"#S......#....~~~~~~.....P......#......S#",
"#.......#....~~~~~~............#.......#",
"#............~~~~~~....................#",
"#....###...............###.....~~~~....#",
"#....###.......##......###.....~~~~....#",
"#..............##..............~~~~....#",
"#..~~~~...................~~~~.........#",
"#..~~~~.....###.....###...~~~~...##....#",
"#...........###.....###..........##....#",
"#......................................#",
"#...##.....~~~~~~.......~~~~~~...##....#",
"#...##.....~~~~~~.......~~~~~~...##....#",
"#S...................................S.#",
"########################################",
];
// THE CROSSROADS: four rooms around a middle square, joined by gates. Lava pools in the rooms, pillars in the middle.
const MAP3 = [
  "########################################",
  "#S................#..#................S#",
  "#.................#..#.................#",
  "#....~~~~.........#..#.........~~~~....#",
  "#....~~~~......................~~~~....#",
  "#....~~~~......................~~~~....#",
  "#.................#..#.................#",
  "#.......##........#..#........##.......#",
  "#.......##........#..#........##.......#",
  "#.................#..#.................#",
  "#######...#########..#########...#######",
  "#......................................#",
  "#S.........##......P.......##.........S#",
  "#..........##..............##..........#",
  "#......................................#",
  "#######...#########..#########...#######",
  "#.................#..#.................#",
  "#.......##........#..#........##.......#",
  "#.......##........#..#........##.......#",
  "#.................#..#.................#",
  "#....~~~~......................~~~~....#",
  "#....~~~~......................~~~~....#",
  "#....~~~~.........#..#.........~~~~....#",
  "#.................#..#.................#",
  "#S................#..#................S#",
  "########################################",
];
const MAPS = [
  { name: "THE DUNGEON", rows: MAP },
  { name: "THE LAVA PIT", rows: MAP2 },
  { name: "THE CROSSROADS", rows: MAP3 },
];
const MW = MAP[0].length;
const MH = MAP.length;
const WW = MW * T; // world size in pixels
const WH = MH * T;

// ---------- Colours ----------
const RED = "#ff2a2a";
const PINK = "#ff5fd2";
const YELLOW = "#ffd400";

// ---------- Pixel sprites ----------
// Pinkmane from ABOVE, facing right (it gets turned towards the crosshair automatically)
// B = pink hair, D = dark pink, T = tee (shoulders), F = skin (arms), G = gun, A = black outline
const PLAYER_MAP = [
  "................",
  "...AAAA.........",
  "..ATTTTA........",
  "..ATTTTTAA......",
  ".ATTAAAATFFA....",
  ".ATABBDBAAFFA...",
  ".ATABDBBBBAFAAAA",
  ".ATABBBDBBAFGGGA",
  ".ATABDBBBBAFAAAA",
  ".ATABBDBAAFFA...",
  ".ATTAAAATFFA....",
  "..ATTTTTAA......",
  "..ATTTTA........",
  "...AAAA.........",
];
const PLAYER_COLORS: Record<string, string> = {
  A: "#111111",
  T: "#3a3a3a",
  B: "#d63cc8",
  D: "#8a1f86",
  F: "#ffc800",
  G: "#a0a0a0",
};
// Pinkmane's face for the status bar (front, eyes are drawn live so they can look left / right)
const FACE_HALF = [
  "..B.B.",
  ".BBBBB",
  "BBBDBB",
  "BBBBBB",
  "BBFFFF",
  "BFFFFF",
  "BFFFFF",
  "BFFFFF",
  ".FFFFF",
  ".FFFAA",
  ".AFFFF",
  "..AAAA",
];
const FACE_COLORS: Record<string, string> = { A: "#111111", B: "#d63cc8", D: "#8a1f86", F: "#ffc800" };

// ---------- the PINK SHOP ----------
type Weapon = 0 | 1 | 2; // 0 = pistol, 1 = shotgun, 2 = SMG (from the shop)
const HELL_SKINS = [
  { id: "pink", name: "PINK", price: 0 },
  { id: "toxic", name: "TOXIC", price: 150 },
  { id: "ice", name: "ICE", price: 250 },
  { id: "fire", name: "FIRE", price: 400 },
  { id: "shadow", name: "SHADOW", price: 600 },
  { id: "gold", name: "SILVER", price: 800 },
];
const HELL_SHOP_ROWS: ShopRow[] = [
  { kind: "head", label: "SKINS" },
  ...HELL_SKINS.map((k): ShopRow => ({ kind: "item", id: `skin:${k.id}`, name: `${k.name} PINKMANE`, prices: [k.price], wear: true, info: [`${k.name} HAIR`, ""] })),
];
// the money icon: a little white soul
const soulIcon = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
  ctx.fillStyle = "#111111";
  ctx.fillRect(x + 1, y, 6, 7);
  ctx.fillRect(x, y + 1, 8, 5);
  ctx.fillStyle = "#e8f4ff";
  ctx.fillRect(x + 2, y + 1, 4, 5);
  ctx.fillRect(x + 1, y + 2, 6, 3);
  ctx.fillRect(x + 2, y + 6, 1, 1);
  ctx.fillRect(x + 5, y + 6, 1, 1);
  ctx.fillStyle = "#111111";
  ctx.fillRect(x + 3, y + 3, 1, 1);
  ctx.fillRect(x + 5, y + 3, 1, 1);
};

// The demons (front view, only the LEFT half, the right half is mirrored)
const IMP_HALF = [
  "..W...",
  "..WA..",
  "..ANAA",
  "..ANNN",
  "..ANRN",
  "..ANNN",
  "..ANMM",
  "WAANNN",
  "ANNANN",
  "ANnANN",
  "WAAnNN",
  "..ANA.",
  "..ANA.",
  "..AA..",
];
const IMP_COLORS: Record<string, string> = {
  A: "#111111",
  N: "#9a5230",
  n: "#5e2e18",
  W: "#e8dcc0",
  R: "#ff3030",
  M: "#3a0000",
};
const PIG_HALF = [
  "..AA....",
  ".APPAAAA",
  ".APPPPPP",
  "APPPRPPP",
  "APPPPPPP",
  "APAAAAAA",
  "APMWMWMW",
  "APMMMMMM",
  "APMWMWMW",
  "APAAAAAA",
  "APpPPPPP",
  ".AppA...",
  ".AppA...",
  ".AAAA...",
];
const PIG_COLORS: Record<string, string> = {
  A: "#111111",
  P: "#e86a9a",
  p: "#a83a6a",
  W: "#f2f2f2",
  R: "#ffea00",
  M: "#4a0010",
};
const SKULL_HALF = [".AAAA", "AWWWW", "AWWWW", "AWAAW", "AWARW", "AWWWA", ".AwWW", ".AWAW", "..AAA"];
const SKULL_COLORS: Record<string, string> = { A: "#111111", W: "#ece6d2", w: "#a8a090", R: "#ff3030" };
const BAT_HALF = ["AA....", "APA..A", "APPAAP", ".APPPP", "..APRP", "...APP", "....AA"];
const BAT_COLORS: Record<string, string> = { A: "#111111", P: "#7a3cc8", R: "#ff3030" };
const BRUTE_HALF = [
  "A.....AAA",
  "AA..AANNN",
  "AHAANNNNN",
  ".AANNNNNN",
  ".ANNRRNNN",
  ".ANNRANNN",
  ".ANNNNNNN",
  "AANNWAWAW",
  "ANNNAAAAA",
  "ANNNNNNNN",
  "ANNANNNNN",
  "ANNANNNNN",
  ".AA.ANNNN",
  "....ANNAA",
  "....ANNA.",
  "....AAAA.",
];
const BRUTE_COLORS: Record<string, string> = { A: "#111111", N: "#8a1a1a", H: "#e8dcc0", R: "#ffea00", W: "#f2f2f2" };
// BEARMANPIG's face (the same one as in PINK JUNGLE), used for the boss
const BOSS_HALF = [
  "AA......",
  "APA.....",
  "ANNAAAAA",
  "ANNNNNNN",
  ".ANNNNNN",
  ".ANNNNNN",
  ".ANRRNNN",
  ".ANRANNN",
  ".ANNNPPP",
  ".ANNPPAP",
  ".ANNPPAP",
  ".ANNNPPP",
  "..ANNNNN",
  "..ANWAAA",
  "...ANNNN",
  "....AAAA",
];
const BOSS_COLORS: Record<string, string> = { A: "#111111", N: "#6b3d1f", P: "#ff8fb8", R: "#ff2a2a", W: "#f2f2f2" };

type Kind = "imp" | "pig" | "skull" | "bat" | "brute" | "boss" | "boss2";
const isBoss = (k: Kind) => k === "boss" || k === "boss2";
// hp, speed, body radius, score, contact damage
const DEMONS: Record<Kind, { hp: number; speed: number; r: number; score: number; bite: number }> = {
  imp: { hp: 3, speed: 26, r: 5, score: 100, bite: 8 },
  pig: { hp: 7, speed: 40, r: 7, score: 150, bite: 15 },
  skull: { hp: 1, speed: 32, r: 4, score: 50, bite: 8 },
  // HELL BAT (from wave 3): weak and quick, flies straight over walls and lava in a wobbly line
  bat: { hp: 2, speed: 62, r: 4, score: 80, bite: 6 },
  // THE BRUTE (from wave 6): slow, a lot of health, bites hard, and stomps a ring of fire around itself
  brute: { hp: 24, speed: 17, r: 9, score: 300, bite: 28 },
  boss: { hp: 60, speed: 15, r: 14, score: 2000, bite: 25 },
  // THE SKULL KING (every second boss wave: 10, 20, ...): a giant crowned skull. It charges at you,
  // calls fire skulls to help, and under half health it also spits a ring of fire
  boss2: { hp: 85, speed: 20, r: 13, score: 3000, bite: 22 },
};

// THE SHOP IS SKINS ONLY NOW (the cards after every wave are the upgrades). Whoever bought the SMG or an upgrade
// before gets every soul they paid for them back, once.
const HELL_REFUND_KEY = "pinkmane-hell-refund-1";
const OLD_PRICES: Record<string, number[]> = { "gun:smg": [500], "up:hp": [100, 250, 500], "up:shells": [80, 200], "up:fast": [120, 300], "up:med": [100, 250] };
function refundOldShop() {
  try {
    if (localStorage.getItem(HELL_REFUND_KEY)) return 0;
    localStorage.setItem(HELL_REFUND_KEY, "1");
    const d = JSON.parse(localStorage.getItem(SHOP_KEY) || "null");
    if (!d || typeof d !== "object" || !d.lv || typeof d.lv !== "object") return 0;
    let back = 0;
    for (const id of Object.keys(OLD_PRICES)) {
      const lvl = Math.min(OLD_PRICES[id].length, Math.max(0, Math.floor(Number(d.lv[id]) || 0)));
      for (let i = 0; i < lvl; i++) back += OLD_PRICES[id][i];
      delete d.lv[id];
    }
    if (back > 0) {
      d.bank = Math.max(0, Math.floor(Number(d.bank) || 0)) + back;
      localStorage.setItem(SHOP_KEY, JSON.stringify(d));
    }
    return back;
  } catch {
    return 0;
  }
}

// ---------- POWER-UPS: they drop from dead demons and work for a few seconds ----------
//   RAGE   = double damage, the screen goes red
//   FREEZE = every demon (and every fireball) turns to ice and stands still
//   MAGNET = everything on the floor flies to you, and every kill gives an extra soul that flies to you
type Power = "rage" | "freeze" | "magnet";
const POWER_CHANCE = 0.07; // chance a dead demon drops a power-up (the boss always drops one)
const POWER_TIME: Record<Power, number> = { rage: 8, freeze: 5, magnet: 10 }; // seconds each one lasts
const POWER_STAY = 12; // seconds a power-up waits on the floor before it's gone
const POWERS: Record<Power, { name: string; color: string; map: string[]; colors: Record<string, string> }> = {
  rage: {
    name: "RAGE!",
    color: "#ff2a2a",
    map: ["...R...", "..RR...", "..RYR..", ".RRYRR.", ".RYYYR.", ".RYWYR.", "..RRR.."],
    colors: { R: "#ff2a2a", Y: "#ffd400", W: "#ffffff" },
  },
  freeze: {
    name: "FREEZE!",
    color: "#9fe8ff",
    map: ["B..B..B", ".B.B.B.", "..BWB..", "BBWWWBB", "..BWB..", ".B.B.B.", "B..B..B"],
    colors: { B: "#5ce8ff", W: "#ffffff" },
  },
  magnet: {
    name: "MAGNET!",
    color: "#ff5fd2",
    map: ["WW...WW", "RR...RR", "RR...RR", "RR...RR", "RRR.RRR", ".RRRRR.", "..RRR.."],
    colors: { R: "#ff5fd2", W: "#ffffff" },
  },
};
const POWER_LIST: Power[] = ["rage", "freeze", "magnet"];

// ---------- CARDS: after every wave three cards pop up and you pick one. It stays for the whole run ----------
// A BLESSING just helps. A CURSE gives you something good AND something bad.
// max = how many times you can take the same card. To change what a card does, search for cardLvl("its id") below.
type CardDef = { id: string; name: [string, string]; info: [string, string]; curse: boolean; max: number; color: string; icon: string[] };
const CARDS: CardDef[] = [
  { id: "bounce", name: ["BOUNCY", "BULLETS"], info: ["BULLETS BOUNCE OFF WALLS", "+1 BOUNCE EVERY TIME YOU TAKE IT"], curse: false, max: 3, color: "#7dff6a",
    icon: ["X........", "X.....W..", "X....W...", "X...W....", "X..W.....", "X.W......", "XW.......", "X.W......", "X..W....."] },
  { id: "boom", name: ["BOOM", "DEMONS"], info: ["DEMONS EXPLODE WHEN THEY DIE", "AND HURT THE DEMONS NEXT TO THEM"], curse: false, max: 3, color: "#ff9a1a",
    icon: ["....X....", ".X..X..X.", "..X.W.X..", "...WWW...", "XXWWWWWXX", "...WWW...", "..X.W.X..", ".X..X..X.", "....X...."] },
  { id: "vamp", name: ["BLOOD", "THIRST"], info: ["EVERY KILL HEALS YOU A LITTLE", "+1 HEALTH PER KILL"], curse: false, max: 3, color: "#ff4a6a",
    icon: [".........", ".XX...XX.", "XXXX.XXXX", "XWXXXXXXX", "XXXXXXXXX", ".XXXXXXX.", "..XXXXX..", "...XXX...", "....X...."] },
  { id: "pierce", name: ["DRILL", "SHOTS"], info: ["BULLETS GO THROUGH A DEMON", "AND HIT THE ONE BEHIND IT"], curse: false, max: 2, color: "#ffd400",
    icon: [".........", ".........", ".....X...", "......X..", "WWWWWWWX.", "......X..", ".....X...", ".........", "........."] },
  { id: "speed", name: ["QUICK", "FEET"], info: ["YOU RUN FASTER", "+15% SPEED"], curse: false, max: 2, color: "#5ce8ff",
    icon: [".........", "X...X....", ".X...X...", "..X...X..", "...X...X.", "..X...X..", ".X...X...", "X...X....", "........."] },
  { id: "dmg", name: ["HOT", "LEAD"], info: ["EVERY BULLET HITS HARDER", "+50% DAMAGE"], curse: false, max: 2, color: "#ffd400",
    icon: [".........", "...XX....", "..XXXX...", "..XWXX...", "..XWXX...", "..XXXX...", "..WWWW...", "..XXXX...", "........."] },
  { id: "boots", name: ["LAVA", "BOOTS"], info: ["LAVA CAN'T HURT YOU ANY MORE", "WALK RIGHT THROUGH IT"], curse: false, max: 1, color: "#ff7a1a",
    icon: [".........", "..XXX....", "..XXX....", "..XXX....", "..XXX....", "..XXXXX..", "..XXXXXX.", "..WWWWWW.", "........."] },
  { id: "heal", name: ["HELL", "FEAST"], info: ["BACK TO FULL HEALTH RIGHT NOW", "AND +15 SHELLS"], curse: false, max: 99, color: "#7dff6a",
    icon: [".........", "...XXX...", "...XXX...", ".XXXXXXX.", ".XXXXXXX.", ".XXXXXXX.", "...XXX...", "...XXX...", "........."] },
  { id: "shells", name: ["SHELL", "RAIN"], info: ["+24 SHELLS RIGHT NOW", "THE SHOTGUN SHOOTS 2 MORE PELLETS"], curse: false, max: 3, color: "#ffd400",
    icon: [".........", ".XX.XX.XX", ".XX.XX.XX", ".XX.XX.XX", ".XX.XX.XX", ".XX.XX.XX", ".WW.WW.WW", ".WW.WW.WW", "........."] },
  { id: "long", name: ["LONG", "HIGH"], info: ["POWER-UPS LAST LONGER", "AND DROP MORE OFTEN"], curse: false, max: 2, color: "#d63cc8",
    icon: ["..XXXXX..", ".X.....X.", "X...W...X", "X...W...X", "X...WWW.X", "X.......X", "X.......X", ".X.....X.", "..XXXXX.."] },
  { id: "smg", name: ["THE", "SMG"], info: ["A MACHINE GUN: KEY 3 / Q / THE GUN BUTTON", "SUPER FAST, NEVER RUNS OUT"], curse: false, max: 1, color: "#b0b6c8",
    icon: [".........", ".........", "XXXXXXXW.", "XXXXXXX..", ".XX.X....", ".XX.X....", ".XX......", ".........", "........."] },
  { id: "pact", name: ["SOUL", "PACT"], info: ["DOUBLE SOULS FOR THE REST OF THE RUN", "BUT YOUR HEALTH IS CUT IN HALF"], curse: true, max: 1, color: "#9fe8ff",
    icon: ["..XXXXX..", ".XXXXXXX.", ".XWXXXWX.", ".XXXXXXX.", ".XXXXXXX.", ".XXXXXXX.", ".XXXXXXX.", ".X.XX.XX.", "........."] },
  { id: "glass", name: ["GLASS", "CANNON"], info: ["YOU HIT TWICE AS HARD", "BUT DEMONS HURT YOU TWICE AS MUCH"], curse: true, max: 1, color: "#ffffff",
    icon: ["....X....", "...XWX...", "..XW.XX..", ".XW..X.X.", "X...X...X", ".X.X...X.", "..XX..X..", "...X.X...", "....X...."] },
  { id: "horde", name: ["THE", "HORDE"], info: ["DEMONS DROP TWICE AS MUCH STUFF", "BUT WAY MORE OF THEM COME EVERY WAVE"], curse: true, max: 1, color: "#ff2a2a",
    icon: [".........", ".X.X.....", ".XXX.X.X.", ".XWX.XXX.", ".XXX.XWX.", ".....XXX.", "..X.X....", "..XXX....", "..XWX...."] },
  { id: "dark", name: ["LIGHTS", "OUT"], info: ["+2 SOULS FOR EVERY KILL", "BUT YOUR LIGHT GETS MUCH SMALLER"], curse: true, max: 1, color: "#b48cff",
    icon: ["...XXX...", "..XX.....", ".XX......", ".XX......", ".XX......", ".XX......", ".XX....X.", "..XX..XX.", "...XXXX.."] },
  { id: "slow", name: ["HEAVY", "CHAINS"], info: ["YOUR BULLETS PUSH DEMONS BACK TWICE AS HARD", "BUT YOU WALK SLOWER THAN THE DEMONS"], curse: true, max: 1, color: "#b0b6c8",
    icon: ["XX.......", "XWX......", ".XX......", "..XX.....", "...XX....", "....XXXX.", "...XXXXXX", "...XXWXXX", "....XXXX."] },
];
// where the three cards sit on the screen
const CARD_W = 92;
const CARD_H = 72;
const CARD_Y = 20;
const cardX = (i: number) => 14 + i * 100;
// a tiny picture from rows of letters (every letter = one colour, a dot = nothing)
function drawPixelMap(c: CanvasRenderingContext2D, rows: string[], x: number, y: number, colors: Record<string, string>, scale = 1) {
  for (let r = 0; r < rows.length; r++)
    for (let i = 0; i < rows[r].length; i++) {
      const col = colors[rows[r][i]];
      if (!col) continue;
      c.fillStyle = col;
      c.fillRect(x + i * scale, y + r * scale, scale, scale);
    }
}

// ---------- helpers ----------
function buildMap(rows: string[], colors: Record<string, string>) {
  const cv = document.createElement("canvas");
  cv.width = rows[0].length;
  cv.height = rows.length;
  const g = cv.getContext("2d")!;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = colors[row[x]];
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    }
  });
  return cv;
}
// legShift: 0 = standing, 1 = left leg up, 2 = right leg up
function buildSprite(half: string[], colors: Record<string, string>, legStart: number, legShift: 0 | 1 | 2) {
  const w = half[0].length * 2;
  const h = half.length;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const g = cv.getContext("2d")!;
  const put = (x: number, y: number, ch: string) => {
    const col = colors[ch];
    if (!col) return;
    let yy = y;
    if (y >= legStart) {
      if (legShift === 1 && x < w / 2) yy -= 1;
      if (legShift === 2 && x >= w / 2) yy -= 1;
    }
    g.fillStyle = col;
    g.fillRect(x, yy, 1, 1);
  };
  half.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      put(x, y, row[x]);
      put(w - 1 - x, y, row[x]);
    }
  });
  return cv;
}
// a pure white copy of a sprite (the "you hit it" flash)
function whiteCopy(src: HTMLCanvasElement) {
  const cv = document.createElement("canvas");
  cv.width = src.width;
  cv.height = src.height;
  const g = cv.getContext("2d")!;
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, cv.width, cv.height);
  return cv;
}
// an icy copy of a sprite (FREEZE)
function iceCopy(src: HTMLCanvasElement) {
  const cv = document.createElement("canvas");
  cv.width = src.width;
  cv.height = src.height;
  const g = cv.getContext("2d")!;
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = "rgba(120,225,255,0.72)";
  g.fillRect(0, 0, cv.width, cv.height);
  return cv;
}
// Turns a sprite into n rotated copies, pixel by pixel, so it stays crisp (no blur)
function bakeRotations(src: HTMLCanvasElement, n: number, cx: number, cy: number, size: number) {
  const sd = src.getContext("2d")!.getImageData(0, 0, src.width, src.height).data;
  const out: HTMLCanvasElement[] = [];
  const h = size / 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const cv = document.createElement("canvas");
    cv.width = size;
    cv.height = size;
    const g = cv.getContext("2d")!;
    const img = g.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x + 0.5 - h;
        const dy = y + 0.5 - h;
        const sx = Math.floor(cx + dx * cos + dy * sin);
        const sy = Math.floor(cy - dx * sin + dy * cos);
        if (sx < 0 || sy < 0 || sx >= src.width || sy >= src.height) continue;
        const si = (sy * src.width + sx) * 4;
        if (sd[si + 3] === 0) continue;
        const di = (y * size + x) * 4;
        img.data[di] = sd[si];
        img.data[di + 1] = sd[si + 1];
        img.data[di + 2] = sd[si + 2];
        img.data[di + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    out.push(cv);
  }
  return out;
}
function hash(a: number, b: number) {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const rgb = (c: number[], k = 0) =>
  `rgb(${Math.max(0, Math.min(255, Math.round(c[0] + k)))},${Math.max(0, Math.min(255, Math.round(c[1] + k)))},${Math.max(0, Math.min(255, Math.round(c[2] + k)))})`;

type Enemy = {
  kind: Kind;
  n?: number; // (THE SKULL KING counts his attacks with this)
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  r: number;
  kx: number; // knockback
  ky: number;
  flash: number;
  atk: number; // attack timer
  wind: number; // imp: winding up a fireball / skull: dashing
  dx: number;
  dy: number;
  biteCd: number;
  walk: number;
  face: number; // 1 = looking right, -1 = left
  los: boolean;
  losT: number;
  spawnT: number; // fades in out of the portal
};
type Bullet = { x: number; y: number; vx: number; vy: number; life: number; dmg: number; push: number; bounce: number; pierce: number; last: Enemy | null };
type Fireball = { x: number; y: number; vx: number; vy: number; life: number; dmg: number; big: boolean };
type Part = { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number; stain: boolean };
type Pickup = { x: number; y: number; kind: "shells" | "medkit" | Power; t: number; life?: number }; // (life = a power-up: seconds before it's gone)
type Pop = { x: number; y: number; text: string; color: string; life: number };

export default function HellGame({ actionSignal, spinRef, fontFamily, muted }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const goRef = useRef<(() => void) | null>(null);
  const boardRef = useRef<ScoreApi | null>(null); // the online Top 10 box (Scoreboard.tsx)
  const lastSignal = useRef(actionSignal);

  useEffect(() => {
    if (actionSignal === lastSignal.current) return;
    lastSignal.current = actionSignal;
    goRef.current?.();
  }, [actionSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingEnabled = false;

    // ---------- sprites ----------
    // Pinkmane in every skin (made the first time a skin is needed)
    const skinCols = (skin: string) => {
      const c = SKIN_COLORS[skin] ?? SKIN_COLORS.pink;
      return { B: c[1], D: c[0] };
    };
    const playerFramesBySkin: Record<string, HTMLCanvasElement[]> = {};
    const faceBySkin: Record<string, HTMLCanvasElement> = {};
    const playerFramesFor = (skin: string) =>
      (playerFramesBySkin[skin] ??= bakeRotations(buildMap(PLAYER_MAP, { ...PLAYER_COLORS, ...skinCols(skin) }), 32, 6.5, 7, 20));
    const faceFor = (skin: string) => (faceBySkin[skin] ??= buildSprite(FACE_HALF, { ...FACE_COLORS, ...skinCols(skin) }, 99, 0));

    // ---------- saved money + the PINK SHOP + FX (the same as every game, see PinkShop.ts) ----------
    const refund = refundOldShop(); // (once: the souls for the SMG / upgrades bought in the old shop)
    const shop = makeShop(SHOP_KEY, HELL_SHOP_ROWS);
    const fx = loadFx(FX_KEY);
    const shopUi = { open: false, fromPause: false, ui: newShopUi(HELL_SHOP_ROWS) };
    const skin = () => shop.wearingName("skin");
    const hasSmg = () => (s.cards.smg || 0) > 0; // (the SMG is a card now, not something you buy)
    let halfHp = false; // the SOUL PACT card: half health
    const maxHp = () => Math.round((PLAYER_HP + shop.lvl("hp") * 25) * (halfHp ? 0.5 : 1));
    const mk = (half: string[], colors: Record<string, string>, legs: number) => {
      const frames = [buildSprite(half, colors, legs, 1), buildSprite(half, colors, legs, 2)];
      return { frames, white: frames.map(whiteCopy), ice: frames.map(iceCopy) };
    };
    const sprites: Record<Kind, { frames: HTMLCanvasElement[]; white: HTMLCanvasElement[]; ice: HTMLCanvasElement[] }> = {
      imp: mk(IMP_HALF, IMP_COLORS, 11),
      pig: mk(PIG_HALF, PIG_COLORS, 11),
      skull: mk(SKULL_HALF, SKULL_COLORS, 99),
      bat: mk(BAT_HALF, BAT_COLORS, 99),
      brute: mk(BRUTE_HALF, BRUTE_COLORS, 13),
      boss: mk(BOSS_HALF, BOSS_COLORS, 99),
      boss2: mk(SKULL_HALF, SKULL_COLORS, 99),
    };

    // ---------- the map, drawn once onto its own canvas (blood stains get painted onto it too) ----------
    let mapIdx = 0;
    try {
      mapIdx = Math.max(0, Math.min(MAPS.length - 1, Number(localStorage.getItem(MAP_KEY)) || 0));
    } catch {}
    const grid: string[][] = MAPS[mapIdx].rows.map((r) => r.split(""));
    const tileAt = (tx: number, ty: number) => (tx < 0 || ty < 0 || tx >= MW || ty >= MH ? "#" : grid[ty][tx]);
    const wallAt = (tx: number, ty: number) => tileAt(tx, ty) === "#";
    const solid = (x: number, y: number) => wallAt(Math.floor(x / T), Math.floor(y / T));
    const lavaAt = (x: number, y: number) => tileAt(Math.floor(x / T), Math.floor(y / T)) === "~";
    const portals: { x: number; y: number }[] = [];
    const lava: { tx: number; ty: number }[] = [];
    let startX = WW / 2;
    let startY = WH / 2;
    // find the portals, the lava and the start on the map
    const scanMap = () => {
      portals.length = 0;
      lava.length = 0;
      grid.forEach((row, ty) =>
        row.forEach((c, tx) => {
          if (c === "S") portals.push({ x: tx * T + T / 2, y: ty * T + T / 2 });
          if (c === "~") lava.push({ tx, ty });
          if (c === "P") {
            startX = tx * T + T / 2;
            startY = ty * T + T / 2;
          }
        })
      );
    };
    scanMap();

    const mapCv = document.createElement("canvas");
    mapCv.width = WW;
    mapCv.height = WH;
    const mctx = mapCv.getContext("2d")!;
    const bakeMap = () => {
      const img = mctx.createImageData(WW, WH);
      const d = img.data;
      const put = (x: number, y: number, c: number[]) => {
        const i = (y * WW + x) * 4;
        d[i] = Math.max(0, Math.min(255, c[0]));
        d[i + 1] = Math.max(0, Math.min(255, c[1]));
        d[i + 2] = Math.max(0, Math.min(255, c[2]));
        d[i + 3] = 255;
      };
      for (let ty = 0; ty < MH; ty++) {
        for (let tx = 0; tx < MW; tx++) {
          const wall = wallAt(tx, ty);
          const faceBelow = wall && !wallAt(tx, ty + 1);
          const tv = (hash(tx, ty) - 0.5) * 14;
          const cracked = hash(tx + 99, ty) < 0.18;
          for (let py = 0; py < T; py++) {
            for (let px = 0; px < T; px++) {
              const x = tx * T + px;
              const y = ty * T + py;
              const n = (hash(x, y) - 0.5) * 8;
              if (!wall) {
                // dark stone floor slabs
                let c = [48 + tv + n, 34 + tv * 0.7 + n, 34 + tv * 0.7 + n];
                if (px === T - 1 || py === T - 1) c = [26, 18, 18];
                else if (px === 0 || py === 0) c = [c[0] + 10, c[1] + 8, c[2] + 8];
                if (cracked && Math.abs(px - py - 1) < 1 && px > 2 && px < 8) c = [24, 16, 16];
                // shadow right under a wall
                if (wallAt(tx, ty - 1) && py < 3) c = c.map((v) => v * (0.45 + py * 0.15));
                put(x, y, c);
              } else if (faceBelow && py >= 5) {
                // the front of the wall: red bricks
                const row = py - 5;
                const off = row % 2 === 0 ? 0 : 3;
                const mortar = row === 0 || (px + off) % 5 === 0;
                let c = mortar ? [44, 14, 12] : [128 + tv + n, 38 + n, 30 + n];
                if (row === 4) c = [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6];
                put(x, y, c);
              } else {
                // the top of the wall: grey-brown stone
                let c = [88 + tv + n, 74 + tv + n, 70 + tv + n];
                const edgeUp = !wallAt(tx, ty - 1) && py === 0;
                const edgeL = !wallAt(tx - 1, ty) && px === 0;
                const edgeR = !wallAt(tx + 1, ty) && px === T - 1;
                if (edgeUp) c = [130, 116, 110];
                if (edgeL || edgeR) c = [40, 30, 28];
                if ((px + Math.floor(py / 4) * 3) % 7 === 0 && py % 4 !== 0) c = [c[0] - 14, c[1] - 14, c[2] - 14];
                put(x, y, c);
              }
            }
          }
        }
      }
      mctx.putImageData(img, 0, 0);
      // some old dried blood + bones lying around
      for (let i = 0; i < 60; i++) {
        const x = hash(i, 7) * WW;
        const y = hash(i, 13) * WH;
        if (solid(x, y)) continue;
        const r = 1 + hash(i, 3) * 3;
        mctx.fillStyle = "rgba(90,0,0,0.5)";
        for (let k = 0; k < 8; k++) mctx.fillRect(Math.round(x + (hash(i, k) - 0.5) * r * 2), Math.round(y + (hash(k, i) - 0.5) * r * 2), 2, 1);
        if (hash(i, 21) < 0.3) {
          mctx.fillStyle = "#cfc6b0";
          mctx.fillRect(Math.round(x), Math.round(y), 3, 1);
          mctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 1, 1);
          mctx.fillRect(Math.round(x) + 3, Math.round(y) + 1, 1, 1);
        }
      }
    };
    bakeMap();
    // the other map (on the start screen)
    const switchMap = (dir: 1 | -1) => {
      mapIdx = (mapIdx + dir + MAPS.length) % MAPS.length;
      grid.length = 0;
      grid.push(...MAPS[mapIdx].rows.map((r) => r.split("")));
      scanMap();
      bakeMap();
      s.px = startX;
      s.py = startY;
      s.camX = startX - VW / 2;
      s.camY = startY - VH / 2;
      tone(500, 750, 0.06, "square", 0.05);
      try {
        localStorage.setItem(MAP_KEY, String(mapIdx));
      } catch {}
    };
    // paints a blood drop onto the floor for good
    const stain = (x: number, y: number, color: string, size: number) => {
      if (solid(x, y)) return;
      mctx.fillStyle = color;
      mctx.fillRect(Math.round(x), Math.round(y), size, size);
    };

    // darkness layer
    const darkCv = document.createElement("canvas");
    darkCv.width = VW;
    darkCv.height = VH;
    const dctx = darkCv.getContext("2d")!;

    // ---------- sound ----------
    let ac: AudioContext | null = null;
    let noiseBuf: AudioBuffer | null = null;
    const audio = () => {
      if (fxGain(fx, mutedRef.current) <= 0) return null;
      try {
        if (!ac) ac = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
        if (ac.state === "suspended") ac.resume();
        return ac;
      } catch {
        return null;
      }
    };
    const tone = (f1: number, f2: number, dur: number, type: OscillatorType, vol = 0.08, delay = 0) => {
      const a = audio();
      if (!a) return;
      const t0 = a.currentTime + delay;
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f1, t0);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
      g.gain.setValueAtTime(vol * fx.vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(a.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    };
    // a burst of static (gunshots, explosions)
    const noise = (dur: number, vol: number, f1: number, f2: number, delay = 0) => {
      const a = audio();
      if (!a) return;
      if (!noiseBuf) {
        noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
        const ch = noiseBuf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      }
      const t0 = a.currentTime + delay;
      const src = a.createBufferSource();
      src.buffer = noiseBuf;
      const f = a.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.setValueAtTime(f1, t0);
      f.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t0 + dur);
      const g = a.createGain();
      g.gain.setValueAtTime(vol * fx.vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f).connect(g).connect(a.destination);
      src.start(t0, Math.random() * 0.5);
      src.stop(t0 + dur + 0.02);
    };
    const sfx = {
      pistol: () => {
        noise(0.08, 0.12, 4000, 600);
        tone(700, 120, 0.07, "square", 0.04);
      },
      shotgun: () => {
        noise(0.35, 0.3, 2500, 100);
        tone(140, 40, 0.25, "sawtooth", 0.1);
        tone(900, 700, 0.03, "square", 0.03, 0.4); // the pump
        tone(600, 500, 0.03, "square", 0.03, 0.5);
      },
      empty: () => tone(1500, 1400, 0.03, "square", 0.03),
      hit: () => tone(260, 140, 0.05, "square", 0.03),
      die: (k: Kind) => {
        if (k === "skull") {
          noise(0.2, 0.12, 3000, 200);
          tone(900, 200, 0.15, "square", 0.04);
        } else if (isBoss(k)) {
          noise(1.2, 0.3, 1500, 60);
          tone(200, 30, 1.2, "sawtooth", 0.14);
        } else {
          tone(k === "pig" ? 260 : 420, 50, 0.4, "sawtooth", 0.09);
          noise(0.18, 0.1, 1200, 200);
        }
      },
      fireball: () => {
        tone(180, 420, 0.2, "triangle", 0.05);
        noise(0.25, 0.05, 1800, 400);
      },
      boom: () => noise(0.25, 0.1, 1500, 100),
      hurt: () => {
        tone(240, 120, 0.18, "square", 0.08);
        tone(180, 90, 0.18, "sawtooth", 0.05, 0.03);
      },
      pickup: () => {
        tone(660, 1320, 0.08, "square", 0.05);
        tone(990, 1760, 0.08, "square", 0.04, 0.07);
      },
      spawn: () => tone(70, 320, 0.4, "sawtooth", 0.035),
      switch: () => tone(500, 700, 0.04, "square", 0.03),
      wave: () => {
        tone(220, 220, 0.15, "square", 0.05);
        tone(330, 330, 0.15, "square", 0.05, 0.15);
        tone(440, 440, 0.3, "square", 0.05, 0.3);
      },
      dead: () => {
        tone(300, 40, 1.2, "sawtooth", 0.12);
        noise(0.6, 0.15, 1000, 80);
      },
      start: () => {
        tone(110, 110, 0.12, "square", 0.06);
        tone(165, 165, 0.12, "square", 0.06, 0.12);
        tone(220, 330, 0.25, "square", 0.06, 0.24);
      },
    };

    // ---------- best score ----------
    let best = 0;
    try {
      best = Number(localStorage.getItem(BEST_KEY)) || 0;
    } catch {}

    // ---------- game state ----------
    const fresh = () => ({
      mode: "ready" as "ready" | "play" | "dead",
      t: 0, // time in this mode
      px: startX,
      py: startY,
      angle: -Math.PI / 2,
      hp: maxHp(),
      weapon: 1 as Weapon, // 0 = pistol, 1 = shotgun, 2 = SMG
      shells: START_SHELLS + shop.lvl("shells") * 12,
      souls: 0, // money from this run
      cd: 0,
      recoil: 0,
      muzzle: 0,
      hurt: 0,
      lavaT: 0,
      runT: 0, // seconds this run has lasted (the scoreboard checks the score is possible for that time)
      walk: 0,
      enemies: [] as Enemy[],
      bullets: [] as Bullet[],
      fballs: [] as Fireball[],
      parts: [] as Part[],
      pickups: [] as Pickup[],
      pops: [] as Pop[],
      wave: 0,
      toSpawn: [] as Kind[],
      spawnT: 0,
      clearT: 0, // counts down between waves
      banner: "",
      bannerT: 0,
      bannerColor: RED,
      score: 0,
      kills: 0,
      shake: 0,
      camX: startX - VW / 2,
      camY: startY - VH / 2,
      newBest: false,
      needRelease: false,
      paused: false,
      cards: {} as Record<string, number>, // the cards you took this run: id -> how many times
      taken: [] as number[], // (the same cards in the order you took them, for the little row of pictures)
      // the three cards to pick from after a wave (null = not picking). row = the lit one, armed = the one a finger tapped once
      pick: null as null | { opts: number[]; row: number; t: number; armed: number; held: boolean; mx: number; my: number },
      power: { rage: 0, freeze: 0, magnet: 0 } as Record<Power, number>, // seconds left of every power-up
      orbs: [] as { x: number; y: number; v: number }[], // souls flying to you (MAGNET)
      heat: 0, // how hot the gun is: 0 = cold, 1 = full
      overheat: false, // true = it overheated: no shooting until heat is back at 0
      stillX: startX, // the spot you are "standing on" (see STILL_SPACE)
      stillY: startY,
      stillT: 0, // seconds on that spot while demons are around
      beat: 0, // (the heartbeat of the MOVE! warning)
      shade: null as null | { x: number; y: number; life: number }, // THE SHADOW, while it hunts you
    });
    let s = fresh();

    // ---------- input ----------
    const keys = new Set<string>();
    const mouse = { x: W / 2, y: VH / 2 - 30, down: false };
    // phones: the joystick (x / y from -1 to 1) and the FIRE button from HellPad.tsx
    const stick = { mx: 0, my: 0, fire: false, pad: false };
    let canvasTouch = -1; // the finger that touched the game screen itself (other fingers are on the joystick / buttons)
    // a phone / tablet: the start screen says TAP. A laptop with a touch screen can say it's "touch" too,
    // so as soon as a real mouse / touchpad moves, it's a computer again (the crosshair shows on the menus as your pointer)
    let touchy = isPhoneOrTablet() && !document.documentElement.classList.contains("has-mouse");
    const onMouseSeen = (e: PointerEvent) => {
      if (e.pointerType === "mouse") touchy = false;
    };
    window.addEventListener("pointermove", onMouseSeen, { passive: true });
    const setPause = (on: boolean) => {
      if (s.mode !== "play" || s.paused === on) return;
      s.paused = on;
      keys.clear();
      mouse.down = false;
      stick.mx = stick.my = 0;
      stick.fire = false;
      s.needRelease = false;
      pauseRow = 0;
      tone(on ? 600 : 400, on ? 300 : 800, 0.12, "square", 0.04);
    };
    // the pause menu (the same one in every game, see PinkShop.ts)
    let pauseRow = 0;
    // the shop (from the start / game over screen, or from the pause menu)
    const openShop = (fromPause: boolean) => {
      shopUi.open = true;
      shopUi.fromPause = fromPause;
      shopUi.ui.msg = "";
      keys.clear();
      mouse.down = false;
      tone(700, 700, 0.03, "square", 0.03);
    };
    const closeShop = () => {
      shopUi.open = false;
      mouse.down = false;
      s.needRelease = true;
      tone(700, 700, 0.03, "square", 0.03);
    };
    const shopHooks: ShopHooks = {
      money: shop.money,
      moneyName: "SOULS",
      icon: soulIcon,
      level: shop.level,
      worn: shop.worn,
      buy: shop.buy,
      wear: shop.wear,
      preview: (c, id, box, t) => drawShopPreview(c, id, box.x + box.w / 2, box.y + box.h / 2, t),
      sound: (w) => (w === "buy" ? sfx.pickup() : w === "no" ? sfx.empty() : w === "wear" ? sfx.switch() : tone(700, 700, 0.03, "square", 0.03)),
    };
    const canShop = () => !boardRef.current?.busy() && (s.mode === "ready" || (s.mode === "dead" && s.t > 1.3));
    const pauseChoose = () => {
      const pick = PAUSE_ROWS[pauseRow];
      if (pick === "NEXT SONG") return askNextSong();
      if (pick === "SHOP") {
        openShop(true);
        return;
      }
      if (pick !== "RESUME" && s.mode === "play") shop.add(s.souls); // leaving the run: keep its souls
      if (pick === "RESUME") setPause(false);
      else if (pick === "RESTART") {
        // a brand new run, blood washed away
        s.paused = false;
        s.mode = "ready";
        bakeMap();
        go();
      } else {
        s.paused = false;
        leaveToGameMenu();
      }
    };
    const toCanvas = (cx: number, cy: number) => {
      const r = canvas.getBoundingClientRect();
      const sc = Math.min(r.width / W, r.height / H); // the canvas uses objectFit: contain
      const ox = (r.width - W * sc) / 2;
      const oy = (r.height - H * sc) / 2;
      return { x: (cx - r.left - ox) / sc, y: (cy - r.top - oy) / sc };
    };
    const onMove = (e: PointerEvent) => {
      // a finger on the joystick or a button must not move the crosshair
      if (e.pointerType !== "mouse" && e.pointerId !== canvasTouch) return;
      if (e.pointerType === "mouse") stick.pad = false;
      const p = toCanvas(e.clientX, e.clientY);
      mouse.x = Math.max(0, Math.min(W - 1, p.x));
      mouse.y = Math.max(0, Math.min(H - 1, p.y));
      if (fx.drag) fxDrag(fx, p.y);
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerId !== canvasTouch) return;
      canvasTouch = -1;
      mouse.down = false;
      s.needRelease = false;
      fxDrag(fx, -1);
    };
    const switchWeapon = (w?: Weapon) => {
      const guns: Weapon[] = hasSmg() ? [0, 1, 2] : [0, 1];
      const next = w ?? guns[(guns.indexOf(s.weapon) + 1) % guns.length];
      if (next === s.weapon || !guns.includes(next)) return;
      s.weapon = next;
      s.cd = Math.max(s.cd, 0.15);
      sfx.switch();
    };
    const go = () => {
      if (boardRef.current?.busy()) return; // the Top 10 / name box is still open
      if (shopUi.open || s.paused) return;
      if (s.pick) {
        // OK on the handheld = take the lit card
        if (s.pick.t > 0.4) pickCard(s.pick.row);
        return;
      }
      if (s.mode === "ready" || (s.mode === "dead" && s.t > 1.3)) {
        boardRef.current?.hide();
        const wasDead = s.mode === "dead";
        shop.setFair(!!attackOn("hell")); // SCORE ATTACK: everyone starts with the same health, shells and gun
        halfHp = false;
        s = fresh();
        if (wasDead) bakeMap(); // wash the blood away
        s.mode = "play";
        s.needRelease = mouse.down;
        sfx.start();
        nextWave();
      }
    };
    goRef.current = go;
    const onDown = (e: PointerEvent) => {
      e.stopPropagation();
      if (e.button !== 0) return;
      if (e.pointerType !== "mouse") {
        canvasTouch = e.pointerId;
        stick.pad = false; // aim at the finger
      }
      onMove(e);
      // the FX speaker + slider (top left)
      if (fxTap(fx, mouse.x, mouse.y, s.mode !== "play" || s.paused)) return;
      if (shopUi.open) {
        if (shopTap(HELL_SHOP_ROWS, shopUi.ui, shopHooks, mouse.x, mouse.y) === "close") closeShop();
        return;
      }
      if (canShop() && panelShopHit(mouse.x, mouse.y, W)) {
        openShop(false);
        return;
      }
      // the map's name on the start screen = the other map
      if (s.mode === "ready" && mouse.y >= 32 && mouse.y < 48 && Math.abs(mouse.x - W / 2) < 80) {
        switchMap(1);
        return;
      }
      if (s.paused) {
        // a click / tap on a pause menu row picks it
        const r = pauseTapRow(mouse.x, mouse.y, W, PAUSE_ROWS.length);
        if (r >= 0) {
          pauseRow = r;
          pauseChoose();
        }
        return;
      }
      if (s.pick) {
        // the cards: a click takes the card. A finger lights it up first (so you can read it), the second tap takes it
        const i = cardAt(mouse.x, mouse.y);
        if (i >= 0 && s.pick.t > 0.4) {
          if (e.pointerType === "mouse" || s.pick.armed === i) pickCard(i);
          else {
            s.pick.row = i;
            s.pick.armed = i;
            sfx.switch();
          }
        }
        return;
      }
      mouse.down = true;
      if (s.mode !== "play") go();
    };
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return; // typing your name for the Top 10
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      // the shop: up / down / OK / ESC
      if (shopUi.open) {
        if (fxKey(fx, e.key)) return;
        if (e.repeat && (e.key === "Enter" || e.key === " ")) return;
        if (shopKey(HELL_SHOP_ROWS, shopUi.ui, shopHooks, e.key) === "close") closeShop();
        return;
      }
      // M = sounds on / off, - and + = FX volume
      if (fxKey(fx, e.key)) return;
      if (s.paused) {
        // UP / DOWN / OK / SPACE move and pick on the pause menu, ESC / P = back to the game
        const pm = { row: pauseRow };
        const did = pauseKey(pm, PAUSE_ROWS.length, e.key);
        pauseRow = pm.row;
        if (did === "move") sfx.switch();
        else if (!e.repeat && did === "choose") pauseChoose();
        else if (!e.repeat && did === "resume") setPause(false);
        return;
      }
      if (e.repeat) return;
      if (k === "escape" || k === "p") {
        setPause(true);
        return;
      }
      // the start / game over screen: S / DOWN = the shop, ← → = the other map
      if (canShop() && (k === "s" || k === "arrowdown")) {
        openShop(false);
        return;
      }
      if (s.mode === "ready" && (k === "arrowleft" || k === "a" || k === "arrowright" || k === "d")) {
        switchMap(k === "arrowleft" || k === "a" ? -1 : 1);
        return;
      }
      if (s.pick) {
        // the cards: LEFT / RIGHT = the other card, OK / SPACE = take it, 1 2 3 = take that card straight away
        const pk = s.pick;
        if (k === "arrowleft" || k === "a" || k === "arrowright" || k === "d") {
          pk.row = (pk.row + (k === "arrowleft" || k === "a" ? 2 : 1)) % 3;
          sfx.switch();
        } else if (pk.t > 0.4 && (k === "enter" || k === " ")) pickCard(pk.row);
        else if (pk.t > 0.4 && (k === "1" || k === "2" || k === "3")) pickCard(Number(k) - 1);
        return;
      }
      keys.add(k);
      if (k === "1") switchWeapon(0);
      if (k === "2") switchWeapon(1);
      if (k === "3") switchWeapon(2);
      if (k === "q" && s.mode === "play") switchWeapon();
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const onBlur = () => {
      keys.clear();
      mouse.down = false;
      setPause(true);
    };
    const onHidden = () => {
      if (document.hidden) setPause(true);
    };
    const onStick = (e: Event) => {
      const d = (e as CustomEvent<{ stick: "move" | "fire"; x: number; y: number; on: boolean }>).detail;
      if (!d) return;
      stick.pad = true;
      if (d.stick === "move") {
        stick.mx = d.on ? d.x : 0;
        stick.my = d.on ? d.y : 0;
        return;
      }
      if (shopUi.open) return;
      const wasOn = stick.fire;
      stick.fire = d.on;
      if (!d.on) s.needRelease = false;
      if (d.on && !wasOn) {
        if (s.paused) setPause(false);
        else if (s.pick) {
          if (s.pick.t > 0.4) pickCard(s.pick.row); // FIRE = take the lit card
        } else if (s.mode !== "play") {
          go();
          s.needRelease = true; // the touch that starts the game doesn't shoot yet
        }
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (s.mode === "play" && !s.paused) switchWeapon();
    };
    const onMenu = (e: Event) => e.preventDefault();
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    window.addEventListener("pinkmane-hell-stick", onStick);
    document.addEventListener("visibilitychange", onHidden);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("contextmenu", onMenu);

    // ---------- world helpers ----------
    // does a box of radius r at (x, y) touch a wall?
    const hitsWall = (x: number, y: number, r: number) => {
      const x0 = Math.floor((x - r) / T);
      const x1 = Math.floor((x + r - 0.001) / T);
      const y0 = Math.floor((y - r) / T);
      const y1 = Math.floor((y + r - 0.001) / T);
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (wallAt(tx, ty)) return true;
      return false;
    };
    // moves something but stops it at walls (slides along them)
    const move = (o: { x: number; y: number }, dx: number, dy: number, r: number) => {
      if (!hitsWall(o.x + dx, o.y, r)) o.x += dx;
      if (!hitsWall(o.x, o.y + dy, r)) o.y += dy;
    };
    const movePlayer = (dx: number, dy: number) => {
      const o = { x: s.px, y: s.py };
      move(o, dx, dy, 4);
      s.px = o.x;
      s.py = o.y;
    };
    // can (x1,y1) see (x2,y2)?
    const sees = (x1: number, y1: number, x2: number, y2: number) => {
      const d = Math.hypot(x2 - x1, y2 - y1);
      const n = Math.ceil(d / 4);
      for (let i = 1; i < n; i++) if (solid(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n)) return false;
      return true;
    };

    // the "path to Pinkmane" map: every tile knows how many steps away the player is
    const flow = new Int16Array(MW * MH);
    let flowTile = -1;
    const updateFlow = () => {
      const ptx = Math.floor(s.px / T);
      const pty = Math.floor(s.py / T);
      const id = pty * MW + ptx;
      if (id === flowTile) return;
      flowTile = id;
      flow.fill(-1);
      const q = new Int16Array(MW * MH);
      let qh = 0;
      let qt = 0;
      flow[id] = 0;
      q[qt++] = id;
      while (qh < qt) {
        const c = q[qh++];
        const cx = c % MW;
        const cy = (c / MW) | 0;
        const nb = [
          [cx + 1, cy],
          [cx - 1, cy],
          [cx, cy + 1],
          [cx, cy - 1],
        ];
        for (const [nx, ny] of nb) {
          if (wallAt(nx, ny)) continue;
          const ni = ny * MW + nx;
          if (flow[ni] !== -1) continue;
          flow[ni] = flow[c] + 1;
          q[qt++] = ni;
        }
      }
    };
    // which way should a demon at (x, y) walk to reach Pinkmane?
    const pathDir = (x: number, y: number) => {
      const tx = Math.floor(x / T);
      const ty = Math.floor(y / T);
      const here = flow[ty * MW + tx];
      let bx = 0;
      let by = 0;
      let bd = here < 0 ? 9999 : here;
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          if (!ox && !oy) continue;
          const nx = tx + ox;
          const ny = ty + oy;
          if (wallAt(nx, ny)) continue;
          if (ox && oy && (wallAt(tx + ox, ty) || wallAt(tx, ty + oy))) continue; // no cutting corners
          const v = flow[ny * MW + nx];
          if (v >= 0 && v < bd) {
            bd = v;
            bx = nx * T + T / 2 - x;
            by = ny * T + T / 2 - y;
          }
        }
      }
      const l = Math.hypot(bx, by) || 1;
      return { x: bx / l, y: by / l };
    };

    const burst = (x: number, y: number, n: number, colors: string[], speed: number, stainChance = 0, size = 1) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = speed * (0.3 + Math.random());
        s.parts.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 0.3 + Math.random() * 0.5,
          color: colors[(Math.random() * colors.length) | 0],
          size: size + (Math.random() < 0.3 ? 1 : 0),
          stain: Math.random() < stainChance,
        });
      }
    };
    const pop = (x: number, y: number, text: string, color: string) => s.pops.push({ x, y, text, color, life: 0.9 });
    const banner = (text: string, color: string, t = 2) => {
      s.banner = text;
      s.bannerColor = color;
      s.bannerT = t;
    };

    // ---------- waves ----------
    const nextWave = () => {
      s.wave++;
      const n = s.wave;
      const list: Kind[] = [];
      const boss = n % BOSS_EVERY === 0;
      const count = Math.round((boss ? 2 + n : 3 + n * 2) * (cardLvl("horde") ? 1.4 : 1));
      for (let i = 0; i < count; i++) {
        const r = Math.random();
        if (n >= 6 && r > 0.93) list.push("brute");
        else if (n >= 3 && r > 0.8) list.push("bat");
        else if (n >= 2 && r < 0.25) list.push("skull");
        else if (n >= 2 && r < 0.5) list.push("pig");
        else if (n >= 4 && r < 0.6) list.push("pig");
        else list.push("imp");
      }
      if (boss) list.splice(1, 0, (n / BOSS_EVERY) % 2 === 0 ? "boss2" : "boss"); // (BEARMANPIG on 5, 15, ... THE SKULL KING on 10, 20, ...)
      s.toSpawn = list;
      s.spawnT = 1;
      banner(boss ? "BOSS WAVE!" : `WAVE ${n}`, boss ? PINK : RED);
      sfx.wave();
      // a few goodies on the floor every wave
      for (let i = 0; i < 2; i++) dropRandom(i === 0 ? "medkit" : "shells");
    };
    // ---------- the cards ----------
    const cardLvl = (id: string) => s.cards[id] || 0;
    const cardAt = (x: number, y: number) => {
      for (let i = 0; i < 3; i++) if (x >= cardX(i) && x < cardX(i) + CARD_W && y >= CARD_Y && y < CARD_Y + CARD_H) return i;
      return -1;
    };
    // after a wave: two blessings + one curse to pick from (only cards you can still take)
    const openCards = () => {
      const free = CARDS.map((c, i) => i).filter((i) => cardLvl(CARDS[i].id) < CARDS[i].max && !(CARDS[i].id === "boots" && !lava.length));
      const take = (curse: boolean) => {
        const pool = free.filter((i) => CARDS[i].curse === curse && !opts.includes(i));
        const all = pool.length ? pool : free.filter((i) => !opts.includes(i));
        if (all.length) opts.push(all[(Math.random() * all.length) | 0]);
      };
      const opts: number[] = [];
      take(false);
      take(false);
      take(true);
      if (opts.length < 3) {
        nextWave();
        return;
      }
      // (the curse isn't always in the same place)
      const at = (Math.random() * 3) | 0;
      opts.splice(at, 0, opts.pop()!);
      s.pick = { opts, row: 1, t: 0, armed: -1, held: false, mx: mouse.x, my: mouse.y };
      keys.clear();
      mouse.down = false;
      stick.fire = false;
      tone(392, 392, 0.08, "square", 0.04);
      tone(523, 784, 0.18, "square", 0.04, 0.08);
    };
    const pickCard = (i: number) => {
      if (!s.pick) return;
      const idx = s.pick.opts[i];
      const card = CARDS[idx];
      if (!card) return;
      s.pick = null;
      s.cards[card.id] = cardLvl(card.id) + 1;
      if (!s.taken.includes(idx)) s.taken.push(idx);
      // the cards that do something right away
      if (card.id === "heal") {
        s.hp = maxHp();
        s.shells += 15;
      }
      if (card.id === "shells") s.shells += 24;
      if (card.id === "smg") s.weapon = 2;
      if (card.id === "pact") {
        halfHp = true;
        s.hp = Math.min(s.hp, maxHp());
      }
      s.needRelease = true; // (the click that took the card doesn't shoot)
      mouse.down = false;
      pop(s.px, s.py - 14, `${card.name[0]} ${card.name[1]}`, card.color);
      burst(s.px, s.py, 16, [card.color, "#ffffff"], 60);
      sfx.pickup();
      nextWave();
    };
    // how hard a bullet hits right now (HOT LEAD, GLASS CANNON, RAGE)
    const dmgNow = () => (1 + cardLvl("dmg") * 0.5) * (cardLvl("glass") ? 2 : 1) * (s.power.rage > 0 ? 2 : 1);
    const powerLong = () => 1 + cardLvl("long") * 0.5;
    const dropPower = (x: number, y: number) => {
      if (solid(x, y)) return;
      s.pickups.push({ x, y, kind: POWER_LIST[(Math.random() * POWER_LIST.length) | 0], t: 0, life: POWER_STAY });
    };
    // BOOM DEMONS: a dead demon blows up and hurts the ones next to it (they can blow up too)
    const explode = (e: Enemy) => {
      const lvl = cardLvl("boom");
      const R = 18 + lvl * 8;
      burst(e.x, e.y, 22, ["#ff7a1a", YELLOW, "#ffffff"], 60 + lvl * 20, 0, 2);
      sfx.boom();
      s.shake = Math.max(s.shake, 0.12);
      for (const o of s.enemies) {
        if (o === e || o.hp <= 0 || o.spawnT > 0.25) continue;
        const d = Math.hypot(o.x - e.x, o.y - e.y);
        if (d > R + o.r) continue;
        o.hp -= 2;
        o.flash = 0.08;
        if (!isBoss(o.kind) && d > 0) {
          o.kx += ((o.x - e.x) / d) * 60;
          o.ky += ((o.y - e.y) / d) * 60;
        }
        if (o.hp <= 0) killEnemy(o);
      }
    };

    const dropRandom = (kind: Pickup["kind"]) => {
      for (let tries = 0; tries < 50; tries++) {
        const tx = 1 + Math.floor(Math.random() * (MW - 2));
        const ty = 1 + Math.floor(Math.random() * (MH - 2));
        if (tileAt(tx, ty) !== "." || wallAt(tx + 1, ty) || wallAt(tx - 1, ty) || wallAt(tx, ty + 1) || wallAt(tx, ty - 1)) continue;
        s.pickups.push({ x: tx * T + T / 2, y: ty * T + T / 2, kind, t: Math.random() * 6 });
        return;
      }
    };
    const spawn = (kind: Kind) => {
      const far = portals.filter((p) => Math.hypot(p.x - s.px, p.y - s.py) > 90);
      const p = (far.length ? far : portals)[(Math.random() * (far.length || portals.length)) | 0];
      const def = DEMONS[kind];
      const hp = isBoss(kind) ? def.hp + s.wave * 8 : def.hp;
      s.enemies.push({
        kind,
        x: p.x,
        y: p.y,
        hp,
        maxHp: hp,
        r: def.r,
        kx: 0,
        ky: 0,
        flash: 0,
        atk: 1.5 + Math.random() * 2,
        wind: 0,
        dx: 0,
        dy: 0,
        biteCd: 0,
        walk: Math.random() * 10,
        face: 1,
        los: false,
        losT: 0,
        spawnT: 0.5,
      });
      burst(p.x, p.y, 16, ["#ff2a2a", "#ff7a1a", "#ffd400"], 50);
      sfx.spawn();
      if (isBoss(kind)) {
        banner(kind === "boss2" ? "THE SKULL KING!" : "BEARMANPIG!", kind === "boss2" ? YELLOW : PINK, 2.5);
        s.shake = 0.6;
      }
    };

    // ---------- shooting ----------
    // one bullet (the cards decide how hard it hits, if it bounces and if it goes through demons)
    const fire = (x: number, y: number, a: number, v: number, life: number, push: number) => {
      const bounce = cardLvl("bounce");
      s.bullets.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life + (bounce ? 0.25 : 0), dmg: dmgNow(), push: push * (cardLvl("slow") ? 2 : 1), bounce, pierce: cardLvl("pierce"), last: null });
    };
    const shoot = () => {
      const tipX = s.px + Math.cos(s.angle) * 9;
      const tipY = s.py + Math.sin(s.angle) * 9;
      // don't shoot through a wall you're standing right against
      const ox = solid(tipX, tipY) ? s.px : tipX;
      const oy = solid(tipX, tipY) ? s.py : tipY;
      if (s.weapon === 1 && s.shells <= 0) {
        sfx.empty();
        pop(s.px, s.py - 12, "NO SHELLS", YELLOW);
        s.weapon = 0;
        s.cd = 0.3;
        return;
      }
      if (s.weapon === 2) {
        // the SMG: fast and a bit wild
        const a = s.angle + (Math.random() - 0.5) * 0.18;
        fire(ox, oy, a, BULLET_SPEED, 0.6, 12);
        s.cd = SMG_COOLDOWN;
        s.recoil = 0.04;
        s.muzzle = 0.04;
        sfx.pistol();
      } else if (s.weapon === 0) {
        const a = s.angle + (Math.random() - 0.5) * 0.06;
        fire(ox, oy, a, BULLET_SPEED, 0.8, 25);
        s.cd = PISTOL_COOLDOWN * (1 - shop.lvl("fast") * 0.18);
        s.recoil = 0.06;
        s.muzzle = 0.05;
        sfx.pistol();
      } else {
        s.shells--;
        for (let i = 0; i < SHOTGUN_PELLETS + cardLvl("shells") * 2; i++) {
          const a = s.angle + (Math.random() - 0.5) * 0.42;
          const v = BULLET_SPEED * (0.85 + Math.random() * 0.3);
          fire(ox, oy, a, v, 0.35, 40);
        }
        s.cd = SHOTGUN_COOLDOWN;
        s.recoil = 0.12;
        s.muzzle = 0.08;
        s.shake = Math.max(s.shake, 0.15);
        sfx.shotgun();
        // a little push back
        movePlayer(-Math.cos(s.angle) * 2, -Math.sin(s.angle) * 2);
      }
      burst(tipX, tipY, 3, ["#fff6a0", YELLOW], 40);
      // the shot heats the gun. Full = OVERHEAT
      s.heat = Math.min(1, s.heat + HEAT_PER_SHOT[s.weapon]);
      if (s.heat >= 1) {
        s.overheat = true;
        pop(s.px, s.py - 14, "OVERHEAT!", "#ff7a1a");
        noise(0.5, 0.12, 5000, 800); // hiss
        tone(900, 200, 0.3, "sawtooth", 0.04);
      }
    };

    const hurtPlayer = (dmg: number, fromX: number, fromY: number) => {
      if (s.mode !== "play") return;
      s.hp -= dmg * (cardLvl("glass") ? 2 : 1);
      buzz();
      s.hurt = 0.35;
      s.shake = Math.max(s.shake, 0.2);
      const a = Math.atan2(s.py - fromY, s.px - fromX);
      movePlayer(Math.cos(a) * 4, Math.sin(a) * 4);
      burst(s.px, s.py, 6, ["#c00000", "#ff2a2a"], 40, 0.4);
      sfx.hurt();
      if (s.hp <= 0) {
        s.hp = 0;
        s.mode = "dead";
        s.t = 0;
        shop.add(s.souls); // the souls from this run are saved
        burst(s.px, s.py, 40, ["#c00000", "#ff2a2a", "#7a0000", "#d63cc8"], 70, 0.6, 2);
        sfx.dead();
        const score = s.score;
        const runT = s.runT;
        const deadRun = s;
        // after the YOU DIED moment (and only if you haven't started a new run meanwhile)
        setTimeout(() => {
          if (s === deadRun) boardRef.current?.gameOver(score, runT);
        }, 1200);
        if (s.score > best) {
          best = s.score;
          s.newBest = true;
          try {
            localStorage.setItem(BEST_KEY, String(best));
          } catch {}
        }
      }
    };

    const killEnemy = (e: Enemy) => {
      s.kills++;
      s.souls += ((isBoss(e.kind) ? 25 : 1) + cardLvl("dark") * 2) * (cardLvl("pact") ? 2 : 1);
      if (s.power.magnet > 0) s.orbs.push({ x: e.x, y: e.y, v: 20 }); // MAGNET: an extra soul flies to you
      if (cardLvl("vamp") && s.mode === "play") s.hp = Math.min(maxHp(), s.hp + cardLvl("vamp"));
      const def = DEMONS[e.kind];
      s.score += def.score;
      pop(e.x, e.y - e.r - 6, `+${def.score}`, YELLOW);
      sfx.die(e.kind);
      if (e.kind === "skull") burst(e.x, e.y, 18, ["#ece6d2", "#ff7a1a", "#ffd400"], 70, 0, 1);
      else burst(e.x, e.y, isBoss(e.kind) ? 120 : 26, ["#c00000", "#ff2a2a", "#7a0000", "#5a0000"], isBoss(e.kind) ? 120 : 75, 0.7, 2);
      if (isBoss(e.kind)) {
        s.shake = 1;
        banner("BOSS DOWN!", YELLOW, 2.5);
        for (let i = 0; i < 4; i++) s.pickups.push({ x: e.x + (i - 1.5) * 8, y: e.y, kind: i % 2 ? "medkit" : "shells", t: i });
      } else if (Math.random() < DROP_CHANCE * (cardLvl("horde") ? 2 : 1)) {
        const kind = s.hp < 50 && Math.random() < 0.6 ? "medkit" : Math.random() < 0.65 ? "shells" : "medkit";
        if (!solid(e.x, e.y)) s.pickups.push({ x: e.x, y: e.y, kind, t: 0 });
      }
      // a power-up (the boss always leaves one)
      if (isBoss(e.kind)) dropPower(e.x, e.y + 12);
      else if (Math.random() < POWER_CHANCE * powerLong()) dropPower(e.x + 6, e.y);
      if (cardLvl("boom")) explode(e);
    };

    // ---------- update ----------
    const step = (dt: number) => {
      if (s.paused) return; // everything stands still
      if (s.pick) {
        // picking a card: the game waits. The mouse lights the card it's on, the joystick / the wheel move left + right
        const pk = s.pick;
        pk.t += dt;
        if (mouse.x !== pk.mx || mouse.y !== pk.my) {
          pk.mx = mouse.x;
          pk.my = mouse.y;
          const i = cardAt(mouse.x, mouse.y);
          if (i >= 0 && !touchy) pk.row = i;
        }
        if (Math.abs(stick.mx) > 0.6 && !pk.held) {
          pk.held = true;
          pk.row = (pk.row + (stick.mx < 0 ? 2 : 1)) % 3;
          sfx.switch();
        } else if (Math.abs(stick.mx) < 0.3) pk.held = false;
        if (Math.abs(spinRef.current) > 40) {
          pk.row = (pk.row + (spinRef.current < 0 ? 2 : 1)) % 3;
          spinRef.current = 0;
          sfx.switch();
        }
        return;
      }
      s.t += dt;
      s.shake = Math.max(0, s.shake - dt);
      s.bannerT = Math.max(0, s.bannerT - dt);

      // particles (blood that lands stains the floor for good)
      for (const p of s.parts) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const f = Math.exp(-5 * dt);
        p.vx *= f;
        p.vy *= f;
        p.life -= dt;
        if (p.life <= 0 && p.stain) stain(p.x, p.y, p.color, p.size);
      }
      s.parts = s.parts.filter((p) => p.life > 0);
      for (const p of s.pops) {
        p.y -= 14 * dt;
        p.life -= dt;
      }
      s.pops = s.pops.filter((p) => p.life > 0);

      if (s.mode !== "play") return;
      s.runT += dt;
      boardRef.current?.live(s.score, s.runT); // (a SCORE ATTACK round counts your score even while you're still alive)

      // weapon wheel on the handheld
      if (Math.abs(spinRef.current) > 40) {
        switchWeapon();
        spinRef.current = 0;
      }

      // --- move Pinkmane ---
      let ix = 0;
      let iy = 0;
      if (keys.has("a") || keys.has("arrowleft")) ix--;
      if (keys.has("d") || keys.has("arrowright")) ix++;
      if (keys.has("w") || keys.has("arrowup")) iy--;
      if (keys.has("s") || keys.has("arrowdown")) iy++;
      let power = 1; // the stick can walk slower if you only push it a little
      const sl = Math.hypot(stick.mx, stick.my);
      if (sl > 0.15) {
        ix = stick.mx;
        iy = stick.my;
        power = Math.min(1, (sl - 0.15) / 0.6 + 0.35);
      }
      // the power-ups run out
      for (const k of POWER_LIST) {
        const was = s.power[k];
        s.power[k] = Math.max(0, was - dt);
        if (was > 0 && s.power[k] === 0) tone(500, 200, 0.15, "square", 0.03);
      }
      const frozen = s.power.freeze > 0;
      const inLava = lavaAt(s.px, s.py) && !cardLvl("boots"); // (LAVA BOOTS)
      if (ix || iy) {
        const l = Math.hypot(ix, iy);
        const sp = PLAYER_SPEED * (1 + cardLvl("speed") * 0.15) * (cardLvl("slow") ? SLOW_CURSE : 1) * power * (inLava ? 0.6 : 1) * dt;
        movePlayer((ix / l) * sp, (iy / l) * sp);
        s.walk += dt * 10;
      }
      if (inLava) {
        s.lavaT -= dt;
        if (s.lavaT <= 0) {
          s.lavaT = 0.3;
          hurtPlayer(LAVA_DAMAGE * 0.3, s.px, s.py);
          burst(s.px, s.py, 4, ["#ff7a1a", YELLOW], 30);
        }
      } else s.lavaT = 0;
      if (s.mode !== "play") return;

      // --- standing still: THE SHADOW comes for you (only while there are demons around, not between waves) ---
      if (Math.hypot(s.px - s.stillX, s.py - s.stillY) > STILL_SPACE) {
        s.stillX = s.px;
        s.stillY = s.py;
        s.stillT = 0;
      } else if (s.enemies.length > 0 || s.toSpawn.length > 0) s.stillT += dt;
      if (!s.shade && s.stillT >= STILL_WARN) {
        // the warning: a heartbeat (the screen shows MOVE!)
        s.beat -= dt;
        if (s.beat <= 0) {
          s.beat = 0.42;
          tone(75, 45, 0.14, "sine", 0.14);
          tone(60, 40, 0.12, "sine", 0.1, 0.14);
        }
      }
      if (!s.shade && s.stillT >= STILL_TIME) {
        const a = Math.random() * Math.PI * 2;
        s.shade = { x: s.px + Math.cos(a) * 90, y: s.py + Math.sin(a) * 90, life: SHADE_LIFE };
        s.stillT = 0;
        banner("THE SHADOW!", "#b48cff", 1.6);
        s.shake = Math.max(s.shake, 0.3);
        tone(160, 30, 0.9, "sawtooth", 0.1);
        noise(0.7, 0.12, 600, 60);
      }
      if (s.shade && !frozen) {
        // it flies straight at you, through walls. You can't shoot it. One touch = dead
        const sh = s.shade;
        const d = Math.hypot(s.px - sh.x, s.py - sh.y) || 1;
        sh.x += ((s.px - sh.x) / d) * SHADE_SPEED * dt;
        sh.y += ((s.py - sh.y) / d) * SHADE_SPEED * dt;
        sh.life -= dt;
        if (d < 8) {
          s.shade = null;
          hurtPlayer(99999, sh.x, sh.y);
          if (s.mode !== "play") return;
        } else if (sh.life <= 0) {
          burst(sh.x, sh.y, 14, ["#000000", "#3a2a5a", "#b48cff"], 50);
          s.shade = null;
        }
      }

      // --- aim: Pinkmane looks at the crosshair ---
      if (stick.pad) {
        // phones: look the way you walk...
        let a = s.angle;
        if (Math.hypot(stick.mx, stick.my) > 0.15) a = Math.atan2(stick.my, stick.mx);
        // ...and while FIRE is held, aim at the nearest demon you can see
        let target: Enemy | null = null;
        if (stick.fire) {
          let bd = AUTO_AIM_RANGE;
          for (const e of s.enemies) {
            if (e.spawnT > 0 || !e.los) continue;
            const d = Math.hypot(e.x - s.px, e.y - s.py);
            if (d < bd) {
              bd = d;
              target = e;
            }
          }
          if (target) a = Math.atan2(target.y + (isBoss(target.kind) ? 0 : 2) - s.py, target.x - s.px);
        }
        s.angle = a;
        // the crosshair sits on the demon you're shooting, or in front of Pinkmane
        const cx = target ? target.x : s.px + Math.cos(a) * 45;
        const cy = target ? target.y : s.py + Math.sin(a) * 45;
        mouse.x = Math.max(0, Math.min(VW - 1, cx - s.camX));
        mouse.y = Math.max(0, Math.min(VH - 1, cy - s.camY));
      } else {
        const mx = mouse.x + s.camX;
        const my = mouse.y + s.camY;
        s.angle = Math.atan2(my - s.py, mx - s.px);
      }

      // --- shoot ---
      s.cd -= dt;
      s.recoil = Math.max(0, s.recoil - dt);
      s.muzzle = Math.max(0, s.muzzle - dt);
      s.hurt = Math.max(0, s.hurt - dt);
      // the gun cools down (an overheated gun cools all the way before it shoots again)
      if (s.overheat) {
        s.heat = Math.max(0, s.heat - OVERHEAT_COOL * dt);
        if (s.heat === 0) {
          s.overheat = false;
          tone(500, 900, 0.08, "square", 0.04); // ready again
        }
      } else s.heat = Math.max(0, s.heat - HEAT_COOL * dt);
      if ((mouse.down || stick.fire) && !s.needRelease && s.cd <= 0) {
        if (s.overheat) {
          s.cd = 0.3;
          sfx.empty(); // click: too hot
        } else shoot();
      }

      // --- bullets ---
      for (const b of s.bullets) {
        const sub = 3;
        for (let i = 0; i < sub && b.life > 0; i++) {
          b.x += (b.vx * dt) / sub;
          b.y += (b.vy * dt) / sub;
          if (solid(b.x, b.y)) {
            const bx = b.x - (b.vx * dt) / sub;
            const by = b.y - (b.vy * dt) / sub;
            burst(bx, by, 3, ["#ffd400", "#ffffff", "#8a7a70"], 40);
            if (b.bounce > 0) {
              // BOUNCY BULLETS: turn round on the wall it hit
              b.bounce--;
              const hx = solid(b.x, by);
              const hy = solid(bx, b.y);
              if (hx || !hy) b.vx = -b.vx;
              if (hy || !hx) b.vy = -b.vy;
              b.x = bx;
              b.y = by;
              b.last = null;
              continue;
            }
            b.life = 0;
            break;
          }
          for (const e of s.enemies) {
            if (e.hp <= 0 || e.spawnT > 0.25 || e === b.last) continue;
            if (Math.hypot(e.x - b.x, e.y - (b.y + (isBoss(e.kind) ? 0 : 3))) < e.r + 2) {
              // DRILL SHOTS: the bullet goes on through this demon
              if (b.pierce > 0) {
                b.pierce--;
                b.last = e;
              } else b.life = 0;
              e.hp -= b.dmg;
              e.flash = 0.08;
              const l = Math.hypot(b.vx, b.vy);
              const push = isBoss(e.kind) ? b.push * 0.15 : e.kind === "brute" ? b.push * 0.35 : b.push;
              e.kx += (b.vx / l) * push;
              e.ky += (b.vy / l) * push;
              burst(b.x, b.y, 4, e.kind === "skull" ? ["#ece6d2", "#ff7a1a"] : ["#c00000", "#ff2a2a"], 50, 0.5);
              sfx.hit();
              if (e.hp <= 0) killEnemy(e);
              break;
            }
          }
        }
        b.life -= dt;
      }
      s.bullets = s.bullets.filter((b) => b.life > 0);

      // --- demons ---
      updateFlow();
      for (const e of s.enemies) {
        if (e.hp <= 0) continue;
        if (e.spawnT > 0) {
          e.spawnT -= dt;
          continue;
        }
        if (frozen) {
          // FREEZE: a block of ice, it can't walk, bite or shoot
          e.flash = Math.max(0, e.flash - dt);
          e.kx = e.ky = 0;
          continue;
        }
        const def = DEMONS[e.kind];
        const dx = s.px - e.x;
        const dy = s.py - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        e.losT -= dt;
        if (e.losT <= 0) {
          e.losT = 0.2 + Math.random() * 0.1;
          e.los = isBoss(e.kind) || e.kind === "bat" || sees(e.x, e.y, s.px, s.py);
        }
        e.flash = Math.max(0, e.flash - dt);
        e.biteCd = Math.max(0, e.biteCd - dt);
        e.atk -= dt;

        // which way to walk
        let wx = 0;
        let wy = 0;
        if (isBoss(e.kind) || e.kind === "bat" || (e.los && dist < 140)) {
          wx = dx / dist;
          wy = dy / dist;
        } else {
          const p = pathDir(e.x, e.y);
          wx = p.x;
          wy = p.y;
        }
        let speed = def.speed;
        if (e.kind === "bat") {
          // straight at you over everything, swinging left and right as it comes
          const sw = Math.sin(e.walk * 0.9) * 0.9;
          wx = dx / dist - (dy / dist) * sw;
          wy = dy / dist + (dx / dist) * sw;
        }

        if (e.kind === "brute") {
          if (e.wind > 0) {
            speed = 0; // it lifts its foot...
            e.wind -= dt;
            if (e.wind <= 0) {
              // ...STOMP: a ring of fire
              for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                s.fballs.push({ x: e.x, y: e.y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, life: 2.2, dmg: 12, big: false });
              }
              s.shake = Math.max(s.shake, 0.25);
              sfx.fireball();
              tone(90, 40, 0.3, "sawtooth", 0.08);
            }
          } else if (e.atk <= 0 && e.los && dist < 130) {
            e.wind = 0.7;
            e.atk = 3.5 + Math.random() * 1.5;
          }
        } else if (e.kind === "boss2") {
          const rage = e.hp < e.maxHp / 2;
          if (e.wind > 0) {
            // THE CHARGE: flies in a straight line, fast
            e.wind -= dt;
            wx = e.dx;
            wy = e.dy;
            speed = 165;
          } else if (e.atk <= 0) {
            e.n = (e.n || 0) + 1;
            if (e.n % 3 === 0) {
              // calls fire skulls (not more than 12 demons around at once)
              if (s.enemies.length < 12) {
                for (let i = 0; i < (rage ? 3 : 2); i++) {
                  const sd = DEMONS.skull;
                  // (never inside a wall: the king flies over walls, and a skull stuck in one could not move or be shot, so the wave never ended)
                  const roomAt = (x: number, y: number) => !solid(x - 4, y - 4) && !solid(x + 4, y - 4) && !solid(x - 4, y + 4) && !solid(x + 4, y + 4);
                  let sx = e.x;
                  let sy = e.y;
                  let found = false;
                  const a0 = Math.random() * Math.PI * 2;
                  for (let k = 0; k < 24 && !found; k++) {
                    const a = a0 + (k % 8) * (Math.PI / 4);
                    const far = 14 + Math.floor(k / 8) * 12;
                    sx = e.x + Math.cos(a) * far;
                    sy = e.y + Math.sin(a) * far;
                    found = roomAt(sx, sy);
                  }
                  if (!found) {
                    if (!portals.length) continue;
                    const pt = portals[Math.floor(Math.random() * portals.length)];
                    sx = pt.x;
                    sy = pt.y;
                  }
                  s.enemies.push({ kind: "skull", x: sx, y: sy, hp: sd.hp, maxHp: sd.hp, r: sd.r, kx: 0, ky: 0, flash: 0, atk: 1 + Math.random(), wind: 0, dx: 0, dy: 0, biteCd: 0, walk: Math.random() * 10, face: 1, los: false, losT: 0, spawnT: 0.4 });
                }
                burst(e.x, e.y, 20, ["#ece6d2", "#ff7a1a", YELLOW], 60);
                sfx.spawn();
              }
              e.atk = 1.4;
            } else {
              e.wind = 0.7;
              e.dx = dx / dist;
              e.dy = dy / dist;
              e.atk = rage ? 1.7 : 2.5;
              tone(300, 900, 0.3, "square", 0.05);
            }
            if (rage) {
              const a0 = Math.random() * Math.PI * 2;
              for (let i = 0; i < 10; i++) {
                const a = a0 + (i / 10) * Math.PI * 2;
                s.fballs.push({ x: e.x, y: e.y, vx: Math.cos(a) * 62, vy: Math.sin(a) * 62, life: 3, dmg: 12, big: true });
              }
              sfx.fireball();
            }
          }
        } else if (e.kind === "imp") {
          if (e.los && dist < 60) speed *= 0.25; // likes to keep its distance
          if (e.wind > 0) {
            speed = 0;
            e.wind -= dt;
            if (e.wind <= 0) {
              const a = Math.atan2(dy, dx);
              s.fballs.push({ x: e.x, y: e.y - 4, vx: Math.cos(a) * 85, vy: Math.sin(a) * 85, life: 3, dmg: 10, big: false });
              sfx.fireball();
            }
          } else if (e.atk <= 0 && e.los && dist < 180) {
            e.wind = 0.45;
            e.atk = 2 + Math.random() * 1.8;
          }
        } else if (e.kind === "pig") {
          if (e.los && dist < 80) speed *= 1.9; // CHARGE
        } else if (e.kind === "skull") {
          if (e.wind > 0) {
            e.wind -= dt;
            wx = e.dx;
            wy = e.dy;
            speed = 150;
          } else if (e.atk <= 0 && e.los && dist < 110) {
            e.wind = 0.45;
            e.dx = dx / dist;
            e.dy = dy / dist;
            e.atk = 1.6 + Math.random();
            tone(500, 1100, 0.2, "square", 0.025);
          }
        } else if (e.kind === "boss") {
          if (e.atk <= 0) {
            const a0 = Math.atan2(dy, dx);
            const rage = e.hp < e.maxHp / 2;
            const n = rage ? 9 : 5;
            const spread = rage ? 1.6 : 0.7;
            for (let i = 0; i < n; i++) {
              const a = a0 + (i / (n - 1) - 0.5) * spread;
              s.fballs.push({ x: e.x, y: e.y + 4, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, life: 4, dmg: 14, big: true });
            }
            e.atk = rage ? 1.6 : 2.4;
            sfx.fireball();
            tone(120, 60, 0.4, "sawtooth", 0.08); // OINK
          }
        }

        // keep a gap: a pig / imp that's right next to you backs off a little instead of sitting on top of you
        if ((e.kind === "pig" || e.kind === "imp") && dist < e.r + DEMON_GAP) {
          const push = 1 - dist / (e.r + DEMON_GAP);
          wx = (-dx / dist) * (0.4 + push);
          wy = (-dy / dist) * (0.4 + push);
          speed = Math.max(speed, def.speed);
        }

        // keep away from the other demons a bit
        for (const o of s.enemies) {
          if (o === e || o.hp <= 0 || isBoss(o.kind) || isBoss(e.kind)) continue;
          const ox = e.x - o.x;
          const oy = e.y - o.y;
          const od = Math.hypot(ox, oy);
          const min = e.r + o.r - 2;
          if (od > 0 && od < min) {
            wx += (ox / od) * 0.8;
            wy += (oy / od) * 0.8;
          }
        }

        const mvx = wx * speed * dt + e.kx * dt;
        const mvy = wy * speed * dt + e.ky * dt;
        if (isBoss(e.kind) || e.kind === "bat") {
          e.x = Math.max(e.r, Math.min(WW - e.r, e.x + mvx));
          e.y = Math.max(e.r, Math.min(WH - e.r, e.y + mvy));
        } else move(e, mvx, mvy, 4);
        const kf = Math.exp(-9 * dt);
        e.kx *= kf;
        e.ky *= kf;
        if (Math.abs(wx) > 0.1) e.face = wx > 0 ? 1 : -1;
        e.walk += dt * (speed / 6);

        // bite (pigs + imps bite from their gap, then bounce back)
        const reach = e.kind === "pig" || e.kind === "imp" ? e.r + DEMON_GAP + 3 : e.r + 5;
        if (dist < reach && e.biteCd <= 0) {
          e.biteCd = e.kind === "pig" ? 1.1 : 0.9;
          hurtPlayer(def.bite, e.x, e.y);
          if (e.kind === "pig" || e.kind === "imp") {
            e.kx = (-dx / dist) * BITE_BOUNCE;
            e.ky = (-dy / dist) * BITE_BOUNCE;
          }
          if (e.kind === "skull" || e.kind === "bat") {
            e.wind = 0;
            e.kx = (-dx / dist) * 80;
            e.ky = (-dy / dist) * 80;
          }
        }
      }
      s.enemies = s.enemies.filter((e) => e.hp > 0);

      // --- fireballs ---
      for (const f of s.fballs) {
        if (frozen) continue; // (frozen in the air)
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.life -= dt;
        if (Math.random() < 0.5) s.parts.push({ x: f.x, y: f.y, vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 10, life: 0.25, color: Math.random() < 0.5 ? "#ff7a1a" : "#ff2a2a", size: 1, stain: false });
        if (solid(f.x, f.y)) {
          f.life = 0;
          burst(f.x, f.y, 10, ["#ff7a1a", YELLOW, "#ff2a2a"], 50);
          sfx.boom();
        } else if (Math.hypot(f.x - s.px, f.y - s.py) < (f.big ? 7 : 5)) {
          f.life = 0;
          burst(f.x, f.y, 12, ["#ff7a1a", YELLOW, "#ff2a2a"], 60);
          hurtPlayer(f.dmg, f.x - f.vx, f.y - f.vy);
        }
      }
      s.fballs = s.fballs.filter((f) => f.life > 0);

      // --- pickups ---
      for (const p of s.pickups) {
        p.t += dt;
        if (p.life !== undefined) {
          // a power-up doesn't wait for ever
          p.life -= dt;
          if (p.life <= 0) {
            p.t = -1;
            continue;
          }
        }
        // MAGNET: everything flies to you (a medkit only if you need it)
        if (s.power.magnet > 0 && !(p.kind === "medkit" && s.hp >= maxHp())) {
          const d = Math.hypot(s.px - p.x, s.py - p.y) || 1;
          const v = Math.min(d, 170 * dt);
          p.x += ((s.px - p.x) / d) * v;
          p.y += ((s.py - p.y) / d) * v;
        }
        if (Math.hypot(p.x - s.px, p.y - s.py) < 9) {
          if (p.kind === "rage" || p.kind === "freeze" || p.kind === "magnet") {
            const def = POWERS[p.kind];
            s.power[p.kind] = POWER_TIME[p.kind] * powerLong();
            banner(def.name, def.color, 1.4);
            burst(p.x, p.y, 20, [def.color, "#ffffff"], 80);
            s.shake = Math.max(s.shake, 0.15);
            tone(300, 900, 0.25, "sawtooth", 0.05);
            tone(600, 1200, 0.2, "square", 0.04, 0.1);
          } else if (p.kind === "shells") {
            const got = SHELLS_PICKUP + shop.lvl("shells") * 4;
            s.shells += got;
            pop(p.x, p.y - 8, `+${got} SHELLS`, YELLOW);
          } else {
            if (s.hp >= maxHp()) continue; // leave it for later
            const got = MEDKIT_HP + shop.lvl("med") * 10;
            s.hp = Math.min(maxHp(), s.hp + got);
            pop(p.x, p.y - 8, `+${got} HP`, "#7dff6a");
          }
          p.t = -1;
          sfx.pickup();
        }
      }
      s.pickups = s.pickups.filter((p) => p.t >= 0);

      // --- souls flying to you (MAGNET) ---
      for (const o of s.orbs) {
        o.v += 500 * dt;
        const d = Math.hypot(s.px - o.x, s.py - o.y) || 1;
        const v = Math.min(d, o.v * dt);
        o.x += ((s.px - o.x) / d) * v;
        o.y += ((s.py - o.y) / d) * v;
        if (d < 5) {
          o.v = -1;
          s.souls++;
          tone(1200, 1600, 0.05, "square", 0.02);
        }
      }
      s.orbs = s.orbs.filter((o) => o.v >= 0);

      // --- waves ---
      if (s.toSpawn.length) {
        if (!frozen) s.spawnT -= dt; // (the portals freeze too)
        if (s.spawnT <= 0) {
          spawn(s.toSpawn.shift()!);
          s.spawnT = Math.max(0.35, 1.1 - s.wave * 0.06);
        }
      } else if (s.enemies.length === 0) {
        if (s.clearT === 0) {
          s.clearT = 2.5;
          const bonus = 250 * s.wave;
          s.score += bonus;
          banner("WAVE CLEAR!", "#7dff6a");
          pop(s.px, s.py - 14, `+${bonus}`, "#7dff6a");
          tone(523, 523, 0.1, "square", 0.05);
          tone(659, 659, 0.1, "square", 0.05, 0.1);
          tone(784, 1046, 0.25, "square", 0.05, 0.2);
        } else {
          s.clearT -= dt;
          if (s.clearT <= 0) {
            s.clearT = 0;
            openCards(); // pick a card, then the next wave comes
          }
        }
      }

      // --- camera: follows you, and leans a bit towards where you aim ---
      const tx = s.px - VW / 2 + (mouse.x - VW / 2) * 0.3;
      const ty = s.py - VH / 2 + (mouse.y - VH / 2) * 0.3;
      const k = 1 - Math.exp(-8 * dt);
      s.camX += (Math.max(0, Math.min(WW - VW, tx)) - s.camX) * k;
      s.camY += (Math.max(0, Math.min(WH - VH, ty)) - s.camY) * k;
    };

    // ---------- drawing ----------
    const text = (str: string, x: number, y: number, color: string, size = 8, align: CanvasTextAlign = "center") => {
      ctx.font = `${size}px ${fontFamily}`;
      ctx.textAlign = align;
      ctx.textBaseline = "top";
      ctx.fillStyle = "#000";
      ctx.fillText(str, Math.round(x) + 1, Math.round(y) + 1);
      ctx.fillStyle = color;
      ctx.fillText(str, Math.round(x), Math.round(y));
    };
    const shadow = (x: number, y: number, w: number) => {
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(Math.round(x - w / 2), Math.round(y), Math.round(w), 2);
      ctx.fillRect(Math.round(x - w / 2 + 1), Math.round(y - 1), Math.round(w - 2), 4);
    };

    const eyes: { x: number; y: number; c: string }[] = []; // glowing eyes, drawn on top of the darkness

    const drawLava = (clock: number) => {
      for (const l of lava) {
        const x0 = l.tx * T;
        const y0 = l.ty * T;
        if (x0 + T < s.camX || x0 > s.camX + VW || y0 + T < s.camY || y0 > s.camY + VH) continue;
        for (let y = 0; y < T; y += 2) {
          for (let x = 0; x < T; x += 2) {
            const v = Math.sin((x0 + x) * 0.35 + clock * 2.2) + Math.sin((y0 + y) * 0.42 - clock * 1.7) + Math.sin((x0 + y0 + x + y) * 0.2 + clock);
            ctx.fillStyle = v > 1.6 ? "#ffe066" : v > 0.6 ? "#ff9a1a" : v > -0.6 ? "#e8420a" : "#a81a06";
            ctx.fillRect(x0 + x, y0 + y, 2, 2);
          }
        }
      }
    };

    const drawPortal = (x: number, y: number, clock: number) => {
      const p = 0.5 + 0.5 * Math.sin(clock * 3 + x);
      ctx.strokeStyle = `rgba(255,${Math.round(40 + p * 40)},30,${0.5 + p * 0.5})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.stroke();
      // the star
      ctx.beginPath();
      for (let i = 0; i <= 5; i++) {
        const a = -Math.PI / 2 + ((i * 2) % 5) * ((Math.PI * 2) / 5) + clock * 0.3;
        const px = x + Math.cos(a) * 7;
        const py = y + Math.sin(a) * 7;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };

    const drawPickup = (p: Pickup) => {
      const bob = Math.round(Math.sin(p.t * 4) * 1);
      const x = Math.round(p.x);
      const y = Math.round(p.y) + bob;
      shadow(p.x, p.y + 4, 6);
      if (p.kind === "rage" || p.kind === "freeze" || p.kind === "magnet") {
        // a power-up: a dark plate with its picture, it blinks when it's about to go
        if ((p.life ?? 9) < 3 && Math.floor(p.t * 8) % 2) return;
        ctx.fillStyle = "#111";
        ctx.fillRect(x - 5, y - 6, 11, 11);
        ctx.fillRect(x - 6, y - 5, 13, 9);
        ctx.fillStyle = POWERS[p.kind].color;
        ctx.fillRect(x - 5, y + 4, 11, 1);
        drawPixelMap(ctx, POWERS[p.kind].map, x - 3, y - 4, POWERS[p.kind].colors);
        return;
      }
      ctx.fillStyle = "#111";
      if (p.kind === "shells") {
        ctx.fillRect(x - 4, y - 3, 8, 6);
        ctx.fillStyle = "#c2241a";
        ctx.fillRect(x - 3, y - 2, 2, 4);
        ctx.fillRect(x + 1, y - 2, 2, 4);
        ctx.fillStyle = YELLOW;
        ctx.fillRect(x - 3, y + 1, 2, 1);
        ctx.fillRect(x + 1, y + 1, 2, 1);
      } else {
        ctx.fillRect(x - 4, y - 4, 8, 7);
        ctx.fillStyle = "#f2f2f2";
        ctx.fillRect(x - 3, y - 3, 6, 5);
        ctx.fillStyle = "#e01010";
        ctx.fillRect(x - 1, y - 3, 2, 5);
        ctx.fillRect(x - 3, y - 1, 6, 1);
      }
    };

    const drawEnemy = (e: Enemy, clock: number) => {
      const spr = sprites[e.kind];
      const fi = Math.floor(e.walk) % 2;
      // FREEZE: icy (it flickers back just before it thaws)
      const icy = s.power.freeze > 0 && (s.power.freeze > 1 || Math.floor(clock * 10) % 2 === 0);
      const img = e.flash > 0 ? spr.white[fi] : icy ? spr.ice[fi] : spr.frames[fi];
      if (e.spawnT > 0) ctx.globalAlpha = 1 - e.spawnT / 0.5;
      if (e.kind === "boss2") {
        // THE SKULL KING: a giant skull with a gold crown, flames behind it, a pink health bar
        const bob = Math.sin(clock * 2.4) * 2;
        const w2 = 30, h2 = 27;
        shadow(e.x, e.y + 16, 18);
        const x = Math.round(e.x - w2 / 2);
        const y = Math.round(e.y - h2 / 2 + bob);
        for (let i = 0; i < 12; i++) {
          const fh = 5 + (((Math.sin(clock * 13 + i * 2) + 1) * 4) | 0);
          ctx.fillStyle = i % 2 ? "#ff7a1a" : YELLOW;
          ctx.fillRect(x + 3 + i * 2, y - fh + 3, 2, fh);
        }
        ctx.drawImage(img, x, y, w2, h2);
        ctx.fillStyle = "#111";
        ctx.fillRect(x + 6, y - 6, 18, 6);
        ctx.fillStyle = YELLOW;
        ctx.fillRect(x + 7, y - 2, 16, 2);
        for (let i = 0; i < 4; i++) ctx.fillRect(x + 7 + i * 5, y - 5, 1 + (i % 3 === 0 ? 0 : 1), 3);
        ctx.fillStyle = RED;
        ctx.fillRect(x + 14, y - 2, 2, 2);
        eyes.push({ x: x + 10, y: y + 12, c: e.wind > 0 ? YELLOW : RED }, { x: x + 19, y: y + 12, c: e.wind > 0 ? YELLOW : RED });
        ctx.fillStyle = "#111";
        ctx.fillRect(x - 1, y - 11, 32, 3);
        ctx.fillStyle = YELLOW;
        ctx.fillRect(x, y - 10, Math.round(30 * (e.hp / e.maxHp)), 1);
      } else if (e.kind === "bat") {
        // a bat: its wings flap (the picture is squeezed and stretched), no legs on the ground
        const flap = Math.floor(clock * 12 + e.walk) % 2;
        shadow(e.x, e.y + 8, 5);
        const hgt = flap ? img.height : img.height - 2;
        ctx.drawImage(img, Math.round(e.x - img.width / 2), Math.round(e.y - 4 + (flap ? 0 : 1) + Math.sin(clock * 9 + e.walk) * 1.5), img.width, hgt);
      } else if (isBoss(e.kind)) {
        const bob = Math.sin(clock * 2) * 2;
        const sz = 32;
        shadow(e.x, e.y + 16, 20);
        const x = Math.round(e.x - sz / 2);
        const y = Math.round(e.y - sz / 2 + bob);
        ctx.drawImage(img, x, y, sz, sz);
        eyes.push({ x: x + 6, y: y + 12, c: RED }, { x: x + 24, y: y + 12, c: RED });
        // health bar
        ctx.fillStyle = "#111";
        ctx.fillRect(x, y - 5, sz, 3);
        ctx.fillStyle = PINK;
        ctx.fillRect(x + 1, y - 4, Math.round((sz - 2) * (e.hp / e.maxHp)), 1);
      } else if (e.kind === "skull") {
        const bob = Math.round(Math.sin(clock * 6 + e.walk) * 1.5);
        shadow(e.x, e.y + 6, 6);
        // flames behind the skull
        for (let i = 0; i < 6; i++) {
          const fx = e.x - 4 + i * 1.6 + Math.sin(clock * 20 + i) * 1;
          const fh = 3 + ((Math.sin(clock * 15 + i * 2) + 1) * 2) | 0;
          ctx.fillStyle = i % 2 ? "#ff7a1a" : YELLOW;
          ctx.fillRect(Math.round(fx), Math.round(e.y - 6 + bob - fh), 1, fh);
        }
        const x = Math.round(e.x - img.width / 2);
        const y = Math.round(e.y - img.height / 2 - 2 + bob);
        if (e.face < 0) {
          ctx.save();
          ctx.scale(-1, 1);
          ctx.drawImage(img, -x - img.width, y);
          ctx.restore();
        } else ctx.drawImage(img, x, y);
        eyes.push({ x: x + 3, y: y + 4, c: RED }, { x: x + 6, y: y + 4, c: RED });
      } else {
        shadow(e.x, e.y + e.r - 1, e.r * 1.6);
        const x = Math.round(e.x - img.width / 2);
        const y = Math.round(e.y + e.r - img.height);
        ctx.drawImage(img, x, y);
        if (e.kind === "imp") {
          const c = e.wind > 0 ? YELLOW : RED;
          eyes.push({ x: x + 4, y: y + 4, c }, { x: x + 7, y: y + 4, c });
          if (e.wind > 0) {
            // a fireball growing in its hands
            const g = 1 + Math.round((0.45 - e.wind) * 6);
            ctx.fillStyle = "#ff7a1a";
            ctx.fillRect(x + 6 - g, y - 2 - g, g * 2, g * 2);
            ctx.fillStyle = YELLOW;
            ctx.fillRect(x + 6 - Math.ceil(g / 2), y - 2 - Math.ceil(g / 2), Math.ceil(g / 2) * 2, Math.ceil(g / 2) * 2);
          }
        } else if (e.kind === "brute") {
          const cB = e.wind > 0 ? "#ffffff" : YELLOW;
          eyes.push({ x: x + 5, y: y + 4, c: cB }, { x: x + 12, y: y + 4, c: cB });
          if (e.wind > 0) {
            // the ground glows under it just before the stomp
            ctx.fillStyle = "rgba(255,122,26,0.5)";
            ctx.fillRect(Math.round(e.x - 12), Math.round(e.y + e.r - 1), 24, 2);
          }
        } else eyes.push({ x: x + 4, y: y + 3, c: YELLOW }, { x: x + 11, y: y + 3, c: YELLOW });
      }
      ctx.globalAlpha = 1;
    };

    const drawPlayer = () => {
      if (s.mode === "dead") {
        // what's left of Pinkmane
        const x = Math.round(s.px);
        const y = Math.round(s.py);
        ctx.fillStyle = "#7a0000";
        ctx.fillRect(x - 6, y - 3, 12, 7);
        ctx.fillStyle = "#c00000";
        ctx.fillRect(x - 4, y - 2, 8, 5);
        ctx.fillStyle = "#d63cc8";
        ctx.fillRect(x - 2, y - 2, 4, 3);
        ctx.fillStyle = "#3a3a3a";
        ctx.fillRect(x + 2, y + 1, 4, 2);
        return;
      }
      const playerFrames = playerFramesFor(skin());
      const n = playerFrames.length;
      let idx = Math.round((s.angle / (Math.PI * 2)) * n) % n;
      if (idx < 0) idx += n;
      const rx = s.recoil > 0 ? -Math.cos(s.angle) * 1.5 : 0;
      const ry = s.recoil > 0 ? -Math.sin(s.angle) * 1.5 : 0;
      shadow(s.px, s.py + 5, 10);
      const img = playerFrames[idx];
      if (s.hurt > 0.2) ctx.globalAlpha = 0.6;
      ctx.drawImage(img, Math.round(s.px - 10 + rx), Math.round(s.py - 10 + ry));
      ctx.globalAlpha = 1;
      if (s.muzzle > 0) {
        const mx = s.px + Math.cos(s.angle) * 11;
        const my = s.py + Math.sin(s.angle) * 11;
        const big = s.weapon === 1 ? 3 : 2;
        ctx.fillStyle = YELLOW;
        ctx.fillRect(Math.round(mx - big), Math.round(my - big), big * 2, big * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(Math.round(mx - 1), Math.round(my - 1), 2, 2);
      }
    };

    const light = (x: number, y: number, r: number, a = 1) => {
      const g = dctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(0,0,0,${a})`);
      g.addColorStop(0.55, `rgba(0,0,0,${a * 0.6})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      dctx.fillStyle = g;
      dctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    const glow = (x: number, y: number, r: number, color: string) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };

    const drawDarkness = (clock: number) => {
      const cx = Math.round(s.camX);
      const cy = Math.round(s.camY);
      dctx.globalCompositeOperation = "source-over";
      dctx.clearRect(0, 0, VW, VH);
      dctx.fillStyle = `rgba(6,0,2,${DARKNESS})`;
      dctx.fillRect(0, 0, VW, VH);
      dctx.globalCompositeOperation = "destination-out";
      const flick = 1 + Math.sin(clock * 13) * 0.02 + Math.sin(clock * 7.3) * 0.03;
      light(s.px - cx, s.py - cy, LIGHT_RADIUS * (cardLvl("dark") ? 0.6 : 1) * flick);
      for (const p of s.pickups) if (p.life !== undefined) light(p.x - cx, p.y - cy, 22, 0.9); // power-ups shine in the dark
      if (s.muzzle > 0) light(s.px - cx + Math.cos(s.angle) * 12, s.py - cy + Math.sin(s.angle) * 12, s.weapon === 1 ? 170 : 120);
      for (const f of s.fballs) light(f.x - cx, f.y - cy, f.big ? 34 : 26);
      for (const l of lava) light(l.tx * T + T / 2 - cx, l.ty * T + T / 2 - cy, 18, 0.7);
      for (const p of portals) light(p.x - cx, p.y - cy, 24 + Math.sin(clock * 3 + p.x) * 4, 0.8);
      ctx.drawImage(darkCv, 0, 0);
      // coloured glows on top
      ctx.globalCompositeOperation = "lighter";
      for (const f of s.fballs) glow(f.x - cx, f.y - cy, f.big ? 16 : 12, "rgba(255,110,20,0.55)");
      for (const p of portals) glow(p.x - cx, p.y - cy, 16, "rgba(255,20,20,0.25)");
      for (const p of s.pickups) {
        if (p.kind === "rage") glow(p.x - cx, p.y - cy, 14, "rgba(255,40,40,0.5)");
        else if (p.kind === "freeze") glow(p.x - cx, p.y - cy, 14, "rgba(90,220,255,0.5)");
        else if (p.kind === "magnet") glow(p.x - cx, p.y - cy, 14, "rgba(255,95,210,0.5)");
      }
      if (s.muzzle > 0) glow(s.px - cx + Math.cos(s.angle) * 12, s.py - cy + Math.sin(s.angle) * 12, 30, "rgba(255,210,80,0.45)");
      ctx.globalCompositeOperation = "source-over";
      for (const e of eyes) {
        ctx.fillStyle = e.c;
        ctx.fillRect(e.x - cx, e.y - cy, 1, 1);
      }
    };

    const drawCrosshair = () => {
      const x = Math.round(mouse.x);
      const y = Math.round(mouse.y);
      const gap = 2 + (s.recoil > 0 ? (s.weapon === 1 ? 3 : 1) : 0); // (the SMG: like the pistol)
      const len = 3;
      const segs: [number, number, number, number][] = [
        [x - gap - len, y, len, 1],
        [x + gap + 1, y, len, 1],
        [x, y - gap - len, 1, len],
        [x, y + gap + 1, 1, len],
        [x, y, 1, 1],
      ];
      ctx.fillStyle = "#000";
      for (const [a, b, w, h] of segs) ctx.fillRect(a - 1, b - 1, w + 2, h + 2);
      ctx.fillStyle = RED;
      for (const [a, b, w, h] of segs) ctx.fillRect(a, b, w, h);
    };

    const drawFace = (x: number, y: number) => {
      ctx.drawImage(faceFor(skin()), x, y);
      // eyes look towards the crosshair
      const look = mouse.x < W / 2 - 40 ? -1 : mouse.x > W / 2 + 40 ? 1 : 0;
      ctx.fillStyle = "#111";
      if (s.mode === "dead") {
        ctx.fillRect(x + 3, y + 6, 2, 1);
        ctx.fillRect(x + 7, y + 6, 2, 1);
      } else {
        ctx.fillRect(x + 3 + look, y + 5, 1, 2);
        ctx.fillRect(x + 8 + look, y + 5, 1, 2);
      }
      // the more hurt, the more blood
      const blood = s.mode === "dead" ? 6 : Math.floor((1 - s.hp / maxHp()) * 6);
      ctx.fillStyle = "#c00000";
      const spots = [
        [2, 8],
        [9, 4],
        [4, 10],
        [10, 7],
        [6, 3],
        [1, 6],
      ];
      for (let i = 0; i < blood; i++) ctx.fillRect(x + spots[i][0], y + spots[i][1], 1, 2);
      if (s.hurt > 0) {
        ctx.fillStyle = "rgba(255,0,0,0.4)";
        ctx.fillRect(x, y, 12, 12);
      }
    };

    const drawHud = () => {
      const y = VH;
      ctx.fillStyle = "#1a1414";
      ctx.fillRect(0, y, W, BAR);
      ctx.fillStyle = "#3a3030";
      ctx.fillRect(0, y, W, 1);
      ctx.fillStyle = "#0a0808";
      ctx.fillRect(0, y + 1, W, 1);
      // weapon + ammo
      ctx.fillStyle = s.weapon === 1 ? "#c2241a" : s.weapon === 2 ? "#6e6e6e" : "#a0a0a0";
      ctx.fillRect(6, y + 5, s.weapon === 1 ? 12 : s.weapon === 2 ? 10 : 7, 3);
      ctx.fillRect(6, y + 8, 3, 3);
      text(s.weapon === 1 ? `${s.shells}` : "--", 22, y + 4, s.weapon === 1 && s.shells < 4 ? RED : YELLOW, 8, "left");
      // how hot the gun is (it blinks when it has overheated)
      ctx.fillStyle = "#0a0808";
      ctx.fillRect(5, y + 11, 36, 3);
      ctx.fillStyle = s.overheat ? (Math.floor(clockNow * 8) % 2 ? RED : "#ffffff") : s.heat > 0.7 ? "#ff7a1a" : YELLOW;
      ctx.fillRect(6, y + 12, Math.round(34 * s.heat), 1);
      // health
      const hx = 70;
      ctx.fillStyle = "#e01010";
      ctx.fillRect(hx + 1, y + 4, 2, 1);
      ctx.fillRect(hx + 4, y + 4, 2, 1);
      ctx.fillRect(hx, y + 5, 7, 2);
      ctx.fillRect(hx + 1, y + 7, 5, 1);
      ctx.fillRect(hx + 2, y + 8, 3, 1);
      ctx.fillRect(hx + 3, y + 9, 1, 1);
      text(`${Math.ceil(s.hp)}`, hx + 11, y + 4, s.hp < 30 ? (Math.floor(clockNow * 4) % 2 ? RED : "#ffffff") : RED, 8, "left");
      // face in the middle
      ctx.fillStyle = "#0a0808";
      ctx.fillRect(W / 2 - 8, y + 1, 16, BAR - 1);
      drawFace(W / 2 - 6, y + 2);
      text(`WAVE ${s.wave}`, 190, y + 4, "#ff8a8a", 8, "left");
      text(`${s.score}`, W - 4, y + 4, "#ffffff", 8, "right");
    };

    // the three cards after a wave
    const drawCards = (clock: number) => {
      const pk = s.pick!;
      ctx.fillStyle = "rgba(6,0,2,0.82)";
      ctx.fillRect(0, 0, VW, VH);
      text("PICK A CARD", W / 2, 6, Math.floor(clock * 3) % 2 ? "#ffffff" : PINK, 8);
      for (let i = 0; i < 3; i++) {
        const c = CARDS[pk.opts[i]];
        const on = pk.row === i;
        // (the cards slide up one after another)
        const rise = Math.max(0, 1 - (pk.t - i * 0.08) / 0.25);
        const x = cardX(i);
        const y = CARD_Y + Math.round(rise * rise * 60) - (on ? 2 : 0);
        const edge = c.curse ? RED : "#7dff6a";
        ctx.fillStyle = "#000";
        ctx.fillRect(x + 2, y + 2, CARD_W, CARD_H);
        ctx.fillStyle = on ? (Math.floor(clock * 6) % 2 ? "#ffffff" : edge) : edge;
        ctx.fillRect(x, y, CARD_W, CARD_H);
        ctx.fillStyle = c.curse ? "#2a0a0c" : "#0c1f12";
        ctx.fillRect(x + 1, y + 1, CARD_W - 2, CARD_H - 2);
        if (on) {
          ctx.fillStyle = c.curse ? "#4a1216" : "#16381f";
          ctx.fillRect(x + 2, y + 2, CARD_W - 4, CARD_H - 4);
        }
        text(c.curse ? "CURSE" : "BLESSING", x + CARD_W / 2, y + 4, edge, 8);
        drawPixelMap(ctx, c.icon, x + CARD_W / 2 - 9, y + 16, { X: c.color, W: "#ffffff" }, 2);
        text(c.name[0], x + CARD_W / 2, y + 40, "#ffffff", 8);
        text(c.name[1], x + CARD_W / 2, y + 50, "#ffffff", 8);
        const lvl = cardLvl(c.id);
        if (lvl > 0 && c.max < 99) text(`${lvl + 1} OF ${c.max}`, x + CARD_W / 2, y + 61, KIT.lilac, 8);
        else if (!touchy) text(`${i + 1}`, x + CARD_W / 2, y + 61, "#6a5a6a", 8);
      }
      // what the lit card does
      const c = CARDS[pk.opts[pk.row]];
      text(c.info[0], W / 2, 98, c.curse ? "#7dff6a" : "#ffffff", 8);
      text(c.info[1], W / 2, 108, c.curse ? "#ff8a8a" : KIT.lilac, 8);
      if (pk.t > 0.4) text(touchy ? (pk.armed === pk.row ? "TAP IT AGAIN = TAKE IT" : "TAP A CARD") : "CLICK A CARD   OR  \u2190 \u2192 + OK", W / 2, 123, "#8a7a8a", 8);
    };

    let clockNow = 0;
    let bootClock = -1;
    const render = (clock: number) => {
      if (bootClock < 0) bootClock = clock;
      eyes.length = 0;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VW, VH);
      ctx.clip();
      let sx = 0;
      let sy = 0;
      if (s.shake > 0) {
        const m = Math.min(4, s.shake * 10);
        sx = Math.round((Math.random() - 0.5) * m);
        sy = Math.round((Math.random() - 0.5) * m);
      }
      ctx.translate(-Math.round(s.camX) + sx, -Math.round(s.camY) + sy);
      ctx.drawImage(mapCv, 0, 0);
      drawLava(clock);
      for (const p of portals) drawPortal(p.x, p.y, clock);
      for (const p of s.pickups) drawPickup(p);
      // demons + Pinkmane, sorted so the lower ones are drawn in front
      const things: { y: number; draw: () => void }[] = s.enemies.map((e) => ({ y: e.y + (isBoss(e.kind) ? 100 : 0), draw: () => drawEnemy(e, clock) }));
      things.push({ y: s.py, draw: drawPlayer });
      things.sort((a, b) => a.y - b.y);
      for (const th of things) th.draw();
      // bullets
      for (const b of s.bullets) {
        const l = Math.hypot(b.vx, b.vy);
        const hot = s.power.rage > 0; // RAGE: red bullets
        ctx.fillStyle = hot ? "#ffffff" : "#fff6a0";
        ctx.fillRect(Math.round(b.x), Math.round(b.y), 1, 1);
        ctx.fillStyle = hot ? RED : YELLOW;
        ctx.fillRect(Math.round(b.x - (b.vx / l) * 2), Math.round(b.y - (b.vy / l) * 2), 1, 1);
      }
      for (const f of s.fballs) {
        const r = f.big ? 3 : 2;
        ctx.fillStyle = "#ff2a2a";
        ctx.fillRect(Math.round(f.x - r - 1), Math.round(f.y - r), r * 2 + 2, r * 2);
        ctx.fillRect(Math.round(f.x - r), Math.round(f.y - r - 1), r * 2, r * 2 + 2);
        ctx.fillStyle = "#ff9a1a";
        ctx.fillRect(Math.round(f.x - r), Math.round(f.y - r), r * 2, r * 2);
        ctx.fillStyle = "#fff6a0";
        ctx.fillRect(Math.round(f.x - 1), Math.round(f.y - 1), 2, 2);
      }
      for (const p of s.parts) {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VW, VH);
      ctx.clip();
      drawDarkness(clock);
      // souls flying to you
      for (const o of s.orbs) {
        const ox = Math.round(o.x - s.camX);
        const oy = Math.round(o.y - s.camY);
        ctx.fillStyle = "#9fe8ff";
        ctx.fillRect(ox - 1, oy - 1, 3, 3);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(ox, oy, 1, 1);
      }
      // RAGE: the screen goes red. FREEZE: a cold blue. MAGNET: pink sparks circle Pinkmane
      if (s.power.rage > 0) {
        const a = Math.min(1, s.power.rage) * (0.16 + Math.sin(clock * 9) * 0.05);
        ctx.fillStyle = `rgba(255,0,30,${a})`;
        ctx.fillRect(0, 0, VW, VH);
        ctx.fillStyle = `rgba(255,0,30,${a * 1.6})`;
        ctx.fillRect(0, 0, VW, 3);
        ctx.fillRect(0, VH - 3, VW, 3);
        ctx.fillRect(0, 0, 3, VH);
        ctx.fillRect(VW - 3, 0, 3, VH);
      }
      if (s.power.freeze > 0) {
        ctx.fillStyle = `rgba(90,210,255,${Math.min(1, s.power.freeze) * 0.12})`;
        ctx.fillRect(0, 0, VW, VH);
      }
      if (s.power.magnet > 0 && s.mode === "play") {
        for (let i = 0; i < 4; i++) {
          const a = clock * 5 + (i * Math.PI) / 2;
          ctx.fillStyle = i % 2 ? "#ffffff" : PINK;
          ctx.fillRect(Math.round(s.px - s.camX + Math.cos(a) * 11), Math.round(s.py - s.camY + Math.sin(a) * 11), 1, 1);
        }
      }
      if (s.mode === "play") {
        // the gun is getting hot: a little bar over Pinkmane (so you see it without looking down)
        if (s.heat > 0.5 || s.overheat) {
          const hx2 = Math.round(s.px - s.camX) - 7;
          const hy2 = Math.round(s.py - s.camY) - 15;
          ctx.fillStyle = "#000";
          ctx.fillRect(hx2 - 1, hy2 - 1, 16, 3);
          ctx.fillStyle = s.overheat ? (Math.floor(clock * 8) % 2 ? RED : "#ffffff") : "#ff7a1a";
          ctx.fillRect(hx2, hy2, Math.round(14 * s.heat), 1);
        }
        // standing still too long: the dark closes in and it says MOVE!
        if (!s.shade && s.stillT >= STILL_WARN) {
          const k = (s.stillT - STILL_WARN) / (STILL_TIME - STILL_WARN);
          const a = 0.25 + k * 0.4 + Math.sin(clock * 14) * 0.06;
          ctx.fillStyle = `rgba(0,0,0,${a})`;
          const m = Math.round(6 + k * 22);
          ctx.fillRect(0, 0, VW, m);
          ctx.fillRect(0, VH - m, VW, m);
          ctx.fillRect(0, m, m, VH - m * 2);
          ctx.fillRect(VW - m, m, m, VH - m * 2);
          if (Math.floor(clock * 6) % 2) text("MOVE!", W / 2, 46, "#b48cff", 16);
        }
        // THE SHADOW: a black shape with white eyes (drawn on top of the darkness, so you always see it coming)
        if (s.shade) {
          const x = Math.round(s.shade.x - s.camX);
          const y = Math.round(s.shade.y - s.camY + Math.sin(clock * 9) * 1.5);
          ctx.fillStyle = "rgba(180,140,255,0.3)";
          ctx.fillRect(x - 9, y - 10, 18, 20);
          ctx.fillStyle = "#000";
          ctx.fillRect(x - 6, y - 9, 12, 15);
          ctx.fillRect(x - 8, y - 6, 16, 10);
          for (let i = 0; i < 6; i++) ctx.fillRect(x - 6 + i * 2, y + 6, 2, 2 + (((Math.sin(clock * 12 + i * 1.7) + 1) * 2) | 0));
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(x - 4, y - 5, 2, 3);
          ctx.fillRect(x + 2, y - 5, 2, 3);
        }
      }
      for (const p of s.pops) text(p.text, p.x - s.camX, p.y - s.camY, p.color);
      // red flash when you get hurt
      if (s.hurt > 0) {
        ctx.fillStyle = `rgba(255,0,0,${(s.hurt / 0.35) * 0.3})`;
        ctx.fillRect(0, 0, VW, VH);
      }
      if (s.mode === "play" && s.hp < 30) {
        ctx.fillStyle = `rgba(160,0,0,${0.12 + Math.sin(clock * 6) * 0.06})`;
        ctx.fillRect(0, 0, VW, VH);
      }
      ctx.restore();

      if (s.mode !== "ready") drawHud(); // (the start screen has its own text down there)
      if (s.mode === "play") {
        // the power-ups that are on: a picture + a bar that runs out (bottom left)
        let row = 0;
        for (const k of POWER_LIST) {
          if (s.power[k] <= 0) continue;
          const y = VH - 11 - row * 10;
          ctx.fillStyle = "rgba(0,0,0,0.6)";
          ctx.fillRect(3, y - 1, 40, 9);
          drawPixelMap(ctx, POWERS[k].map, 4, y, POWERS[k].colors);
          ctx.fillStyle = "#111";
          ctx.fillRect(14, y + 2, 27, 3);
          ctx.fillStyle = POWERS[k].color;
          ctx.fillRect(14, y + 2, Math.ceil(27 * Math.min(1, s.power[k] / (POWER_TIME[k] * powerLong()))), 3);
          row++;
        }
        // the cards you took (bottom right)
        s.taken.forEach((idx, i) => {
          const c = CARDS[idx];
          const x = W - 13 - i * 12;
          ctx.fillStyle = "rgba(0,0,0,0.6)";
          ctx.fillRect(x - 1, VH - 12, 11, 11);
          drawPixelMap(ctx, c.icon, x, VH - 11, { X: c.color, W: "#ffffff" });
          if (cardLvl(c.id) > 1) {
            // (a dot for every extra time you took it)
            ctx.fillStyle = "#ffffff";
            for (let n = 1; n < Math.min(4, cardLvl(c.id)); n++) ctx.fillRect(x + (n - 1) * 2, VH - 13, 1, 1);
          }
        });
      }
      if (s.pick) drawCards(clock);

      if (s.bannerT > 0 && s.mode === "play") {
        const a = Math.min(1, s.bannerT * 2);
        ctx.globalAlpha = a;
        text(s.banner, W / 2, 30, s.bannerColor, 16);
        ctx.globalAlpha = 1;
      }

      // the side panels on the start + game over screens: your souls, and the SHOP
      const drawPanels = () =>
        drawSidePanels(ctx, fontFamily, {
          W,
          money: shop.money(),
          moneyName: "SOULS",
          icon: soulIcon,
          touch: touchy,
          t: clock,
          preview: (c, cx, cy) => drawShopPreview(c, shop.wearing("skin"), cx, cy, clock),
        });
      if (s.mode === "ready") {
        // the start screen every game shares
        const top = boardRef.current?.top();
        drawStartScreen(ctx, fontFamily, {
          W,
          H,
          t: clock,
          title: GAME_TITLE,
          sub: `< ${MAPS[mapIdx].name} >`,
          lines: touchy
            ? [
                ["JOYSTICK = MOVE", "#ffffff"],
                ["HOLD FIRE = SHOOT", KIT.lilac],
                ["GUN = SWITCH WEAPON", KIT.lilac],
              ]
            : [
                ["WSAD = MOVE  MOUSE = AIM", "#ffffff"],
                ["CLICK = SHOOT", KIT.lilac],
                ["1 2 3 / Q = WEAPON", KIT.lilac],
              ],
          start: touchy ? "PRESS START" : "CLICK TO START",
          best: top ? `#1 ${top.name} ${top.score}` : best > 0 ? `BEST ${best}` : undefined,
          hint: touchy ? "TAP THE MAP NAME = OTHER MAP" : "\u2190 \u2192 = MAP   M = SOUNDS   - / + = FX",
          dim: 0.62,
        });
        drawPanels();
        if (refund > 0 && clock - bootClock < 12) text(`THE SHOP IS SKINS ONLY NOW: +${refund} SOULS BACK`, W / 2, 2, YELLOW);
      }
      if (s.mode === "dead") {
        // the game over screen every game shares
        drawOverScreen(ctx, fontFamily, {
          W,
          H,
          t: clock,
          age: s.t,
          title: "YOU DIED",
          score: `SCORE ${s.score}`,
          best: `BEST ${best}`,
          newBest: s.newBest,
          stats: `WAVE ${s.wave}   ${s.kills} KILLS`,
          again: touchy ? "PRESS AGAIN" : "CLICK = AGAIN",
          saved: `+${s.souls} SOULS SAVED`,
        });
        if (s.t > 0.4) drawPanels();
      }
      if (s.paused && !shopUi.open) {
        drawPauseMenu(ctx, fontFamily, { W, H, row: pauseRow, t: clock, touch: touchy, stats: `WAVE ${s.wave}  SCORE ${s.score}  +${s.souls}` });
      }
      if (shopUi.open) {
        shopUi.ui.t = clock;
        drawPinkShop(ctx, fontFamily, HELL_SHOP_ROWS, shopUi.ui, shopHooks, {
          W,
          H,
          touch: touchy,
          backLine: shopUi.fromPause ? "BACK TO YOUR GAME" : "BACK TO THE START SCREEN",
        });
      } else {
        // the FX speaker (+ the slider when you're not playing)
        drawFxIcon(ctx, fx, "#ffffff");
        if (s.mode !== "play" || s.paused || fx.drag) drawFxSlider(ctx, fontFamily, fx);
      }
      // (the crosshair stays on the menus too: it's your mouse pointer)
      if (!touchy || (s.mode === "play" && !s.paused && !shopUi.open)) drawCrosshair();
    };

    // the shop's preview box + the SHOP panel: Pinkmane in a skin (turning round), the SMG, or an upgrade's picture
    const drawShopPreview = (c: CanvasRenderingContext2D, id: string | null, cx: number, cy: number, t: number) => {
      c.fillStyle = "#1a0e0e";
      c.fillRect(cx - 50, cy - 50, 100, 100);
      const sk = id && id.startsWith("skin:") ? id.split(":")[1] : skin();
      const frames = playerFramesFor(sk);
      const spin = frames[Math.floor(Math.max(0, t) * 6) % frames.length];
      if (id === "gun:smg") {
        c.fillStyle = "#6e6e6e";
        c.fillRect(cx - 14, cy - 3, 26, 5);
        c.fillRect(cx - 14, cy + 2, 6, 8);
        c.fillRect(cx - 2, cy + 2, 4, 9);
        c.fillStyle = "#3a3a3a";
        c.fillRect(cx + 12, cy - 2, 6, 3);
        if (Math.floor(t * 12) % 2 === 0) {
          c.fillStyle = YELLOW;
          c.fillRect(cx + 19, cy - 3, 3, 5);
        }
        return;
      }
      if (id === "up:hp" || id === "up:med") {
        c.fillStyle = id === "up:med" ? "#ffffff" : "#e01010";
        c.fillRect(cx - 9, cy - 9, 18, 18);
        c.fillStyle = id === "up:med" ? "#e01010" : "#ffffff";
        c.fillRect(cx - 2, cy - 7, 4, 14);
        c.fillRect(cx - 7, cy - 2, 14, 4);
        return;
      }
      if (id === "up:shells") {
        for (let i = 0; i < 4; i++) {
          c.fillStyle = "#c2241a";
          c.fillRect(cx - 12 + i * 7, cy - 6, 5, 10);
          c.fillStyle = YELLOW;
          c.fillRect(cx - 12 + i * 7, cy + 4, 5, 3);
        }
        return;
      }
      c.drawImage(spin, Math.round(cx - spin.width), Math.round(cy - spin.height), spin.width * 2, spin.height * 2);
    };

    let raf = 0;
    let last = performance.now();
    let lastState = "";
    const loop = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      clockNow = now / 1000;
      step(dt);
      render(clockNow);
      // tell the phone buttons (HellPad) when the game starts / ends / pauses, so START turns into FIRE
      const held = s.paused || shopUi.open; // (the shop counts as paused for the phone buttons)
      const st = `${s.mode}|${held}|${s.mode === "dead" && s.t > 1}`;
      if (st !== lastState) {
        lastState = st;
        window.dispatchEvent(new CustomEvent("pinkmane-hell-state", { detail: { mode: s.mode === "dead" && s.t <= 1 ? "play" : s.mode, paused: held } }));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      if (s.mode === "play") shop.add(s.souls); // leaving with EXIT / BACKSPACE: keep the souls from this run
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pinkmane-hell-stick", onStick);
      document.removeEventListener("visibilitychange", onHidden);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("contextmenu", onMenu);
      window.removeEventListener("pointermove", onMouseSeen);
      goRef.current = null;
      try {
        ac?.close();
      } catch {}
    };
  }, [fontFamily, spinRef]);

  return (
    <>
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "contain",
        imageRendering: "pixelated",
        background: "#0a0204",
        touchAction: "none",
        cursor: "none",
      }}
    />
    <ScorePanel game="hell" title="PINK HELL" apiRef={boardRef} fontFamily={fontFamily} accent="#ff2a2a" />
    </>
  );
}
