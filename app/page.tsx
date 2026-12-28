"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { Press_Start_2P, Silkscreen } from "next/font/google";
// The games only download when someone actually opens one, so the iPod shows up much faster on the first visit
const JumpGame = dynamic(() => import("./components/JumpGame"), { ssr: false });
const VortexGame = dynamic(() => import("./components/VortexGame"), { ssr: false });
const SnakeGame = dynamic(() => import("./components/SnakeGame"), { ssr: false });
const BirdGame = dynamic(() => import("./components/BirdGame"), { ssr: false });
const HexGame = dynamic(() => import("./components/HexGame"), { ssr: false });
const MazeGame = dynamic(() => import("./components/MazeGame"), { ssr: false });
const SuperGame = dynamic(() => import("./components/SuperGame"), { ssr: false });
const JungleGame = dynamic(() => import("./components/JungleGame"), { ssr: false });
const JetGame = dynamic(() => import("./components/JetGame"), { ssr: false });
const NinjaGame = dynamic(() => import("./components/NinjaGame"), { ssr: false });
const KongGame = dynamic(() => import("./components/KongGame"), { ssr: false });
const BomberGame = dynamic(() => import("./components/BomberGame"), { ssr: false });
const HellGame = dynamic(() => import("./components/HellGame"), { ssr: false });
const HellPad = dynamic(() => import("./components/HellPad"), { ssr: false });
const BomberPad = dynamic(() => import("./components/HellPad").then((m) => m.BomberPad), { ssr: false });
const PinkRushGame = dynamic(() => import("./components/PinkRushGame"), { ssr: false });
import { useFullscreen, FullscreenCornerButton, InstallHelp, FS_HINT_CSS, FS_HINT_SECONDS } from "./components/Fullscreen";
import { trace, traceActive, writePageBeat, useTraceSetup, TraceOverlay } from "./components/Trace";
import GunCursor from "./components/GunCursor";
import AsciiIntro from "./components/AsciiIntro";
import TrackVideo from "./components/TrackVideo";
import { useHasMouse } from "./components/useHasMouse";
import VisitCounter from "./components/VisitCounter";
import DailyReward, { readDaily } from "./components/DailyReward";
import SnippetToast from "./components/SnippetToast"; // "SNIPPET UNLOCKED!" (the rules + target scores: components/Snippets.ts)
import { SNIPPETS, unlockedSnippets } from "./components/Snippets";
import LiveDot from "./components/LiveDot"; // the red LIVE on the iPod while you're streaming on Twitch
import GamepadBridge from "./components/GamepadBridge"; // game controllers: they press the same keys as the keyboard
import DropAlert from "./components/DropAlert";
import WorldRadio from "./components/WorldRadio"; // PINKMANE WORLD's music in the games (when you came from the world)
import BackToWorld from "./components/BackToWorld"; // "◀ PINKMANE WORLD" when you came in through a portal // the NOTIFY ME card (iPod: Socials > Drop Alerts)

const pixelFont = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
});

// Small blocky font for the "CONTROL VOLUME HERE!" tip (pixel letters with a hard shadow, Minecraft style)
const tipFont = Silkscreen({
  weight: "400",
  subsets: ["latin"],
});

// VOLUME TIP: after the iPod boots up, a little "CONTROL VOLUME HERE!" with an arrow points at the
// volume controls for this many seconds, then fades away. It also goes away as soon as you touch the slider or mute.
const VOLUME_TIP_SECONDS = 4;

// The tip's little pixel arrow, pointing right at the volume controls (pink with a dark shadow, like the logo)
const TIP_ARROW = ["1....", "11...", "111..", "1111.", "111..", "11...", "1...."];
const TipArrow = () => {
  const px: { x: number; y: number }[] = [];
  TIP_ARROW.forEach((row, y) => row.split("").forEach((c, x) => c === "1" && px.push({ x, y })));
  return (
    <svg viewBox="0 0 6 8" className="vol-tip-arrow" shapeRendering="crispEdges" aria-hidden="true">
      {px.map((p, i) => (
        <rect key={`s${i}`} x={p.x + 1} y={p.y + 1} width={1.02} height={1.02} fill="#4a1447" />
      ))}
      {px.map((p, i) => (
        <rect key={`p${i}`} x={p.x} y={p.y} width={1.02} height={1.02} fill="#d63cc8" />
      ))}
    </svg>
  );
};

const GLYPH_IMAGES = ["/glyphs/heart.webp", "/glyphs/sparkle.webp"];

// PINKMANE flying with a jetpack: made from the same pixels as the game character (pinkdude.png),
// with a jetpack on his back. O / Y are the flame.
// These fly across the background behind the handheld (Pinkmane Void / Pink Maze).
const JET_DUDE = [
  ".............A.....A..........",
  ".......A.....AB...AB..........",
  "........AB...ABB.ABB..A.......",
  "...A.....ABB.ABBABBB.AB.......",
  "....AAB...ABBABBBBBBABA.......",
  "......AABBBABBBBBBBBBA........",
  "....ABBBBBBBBBBBBBBBAA........",
  "......AAAABBBBBBAAAA..........",
  "..........ABBAAAAAAA..........",
  "...........AAFFFFFFFA.........",
  "...........AFFCCCFCCCA........",
  "...........AFCCCACCCACA.......",
  "...........AFCCCACCCACA.......",
  "...........AFFCCCFCCCFA.......",
  "..........AFFFFFFFFFAFFA......",
  "..........AFGFGFFFFAAAA.......",
  "...........AGFGFFAAFHHHHH.H...",
  "........AAA.AAAAAA............",
  ".......ABBBA.AIA..............",
  ".......ABCBAAAAAAA............",
  ".......AAAAAAAAAAAAA..........",
  ".......AABBAAACCAAA.AA........",
  "......AABBBAAAJCJAA..AA.......",
  ".....AAADDDAAAACAAA...AA......",
  ".....A.AEEEAAAAAAAA....A......",
  "........AEA.AAAAAAA...........",
  ".........O.IIKKKKKII..........",
  "........OYIKKLKKKKKKI.........",
  ".........OIKKKKI.IKKKI........",
  ".........IKKLKI...IKKKI.......",
  ".........IKKKKI...IKLKKI......",
  "........IKKKKI.....IKKKKI.....",
  "........IKKKKI.....IKKKKI.....",
  "........AAAAAA.....AAAAAAA....",
  ".......AAAAAAA.....AAAAAAA....",
];
const JET_DUDE_COLORS: Record<string, string> = {
  A: "#111111",
  B: "#d63cc8",
  C: "#ffffff",
  D: "#8a1f86",
  E: "#787882",
  F: "#ffc800",
  G: "#c88c00",
  H: "#c8c8c8",
  I: "#3c3c3c",
  J: "#d21e1e",
  K: "#787878",
  L: "#a5a5a5",
  O: "#ff7a00",
  Y: "#ffc800",
};

// Turns the pixel rows into a small animated SVG picture: the flame flickers and smoke rises from the joint
function makeJetDudeImage() {
  const body: string[] = [];
  const flame: string[] = [];
  JET_DUDE.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      const color = JET_DUDE_COLORS[ch];
      if (color) {
        const rect = `<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${color}"/>`;
        if (ch === "O" || ch === "Y") flame.push(rect);
        else body.push(rect);
      }
      x = end;
    }
  });
  const puffs = [0, 0.7, 1.4]
    .map(
      (delay) =>
        `<rect x="26" y="14" width="2" height="2" fill="#e8e0ee" opacity="0">` +
        `<animate attributeName="y" values="14;4" dur="2.1s" begin="${delay}s" repeatCount="indefinite"/>` +
        `<animate attributeName="x" values="26;27;29" dur="2.1s" begin="${delay}s" repeatCount="indefinite"/>` +
        `<animate attributeName="opacity" values="0.9;0" dur="2.1s" begin="${delay}s" repeatCount="indefinite"/>` +
        `</rect>`
    )
    .join("");
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -2 32 37" width="32" height="37" shape-rendering="crispEdges">` +
    body.join("") +
    `<g>${flame.join("")}<animate attributeName="opacity" values="1;0.35;1" dur="0.2s" repeatCount="indefinite"/></g>` +
    puffs +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
const JET_DUDE_IMAGE = makeJetDudeImage();

const ITEM_ICONS: Record<string, string> = {
  Music: "/icons/music.webp",
  "Pinkmane World": "/icons/world.webp", // PINKMANE WORLD (opens /games/pink-world)
  "Pink Ludo": "/icons/pinkludo.webp", // PINK LUDO (opens /games/pink-ludo)
  Socials: "/icons/socials.webp",
  Merch: "/icons/merch.webp",
  Releases: "/icons/releases.webp",
  SoundCloud: "/icons/soundcloud.webp",
  Spotify: "/icons/spotify.webp",
  YouTube: "/icons/youtube.webp",
  "Apple Music": "/icons/apple-music.webp",
  Bandcamp: "/icons/bandcamp.webp",
  Instagram: "/icons/instagram.webp",
  Twitch: "/icons/twitch.webp",
  "Drop Alerts": "/icons/bell.webp",
  TOPSHELF: "/icons/topshelf.webp", // a small copy of the TOPSHELF cover
  Extras: "/icons/extras.webp",
  Games: "/icons/games.webp",
  "Mini Games": "/icons/games.webp",
  "Pink Run": "/icons/pinkrun.webp",
  "Pinkmane Void": "/icons/superpinkmane.webp",
  "Pink Hexagon": "/icons/pinkhex.webp",
  "Pink Maze": "/icons/pinkmaze.webp",
  "Pink Vortex": "/icons/pinkvortex.webp",
  "Pink Bird": "/icons/pinkbird.webp",
  "Pink Snake": "/icons/pinksnake.webp",
  "Pink Jungle": "/icons/pinkjungle.webp",
  "Pink Jetpack": "/icons/pinkjet.webp",
  "Weed Ninja": "/icons/pinkninja.webp",
  "Kong Bong": "/icons/kongbong.webp",
  "Pink Bomber": "/icons/pinkbomber.webp",
  "Pink Hell": "/icons/pinkhell.webp",
  "Pink Rush": "/icons/pinkrush.webp",
  "Pink High": "/icons/pinkhigh.webp",
  "Pink Kart": "/icons/pinkkart.webp",
  "Pink Radar": "/icons/pinkradar.webp", // PINK BARK, wagging
  "Pink Dive / Mine": "/icons/pinkdive.webp",
  "Pink Treasure": "/icons/pinktreasure.webp",
  Back: "/icons/arrow.webp",
};

// BEAT SYNC: everything that wiggles on the site moves to the song that's playing.
// For each song, fill in:
//   bpm    = the tempo from your project (use half, e.g. 70 instead of 140, if you want half-time bounce)
//   offset = seconds from the start of the file to the first beat (0 if the song starts right on the beat)
// Songs without a bpm use DEFAULT_BPM.
const DEFAULT_BPM = 140;
// If everything feels a tiny bit early or late on your speakers, change this (in seconds).
// Bigger number = the visuals hit later. Try steps of 0.02. Bluetooth headphones often need about 0.15.
const SYNC_NUDGE = 0;
// BASS QUAKE slider: 0 = off, 10 = max. Visitors can change it, but it always starts here
// every time the website is opened.
const QUAKE_DEFAULT = 3;
// The shaking border around the screen: how thick it is (in screen pixels, ~57 = about 1.5 cm)
const EDGE_BAND_PX = 57;
// How far the border shakes on an 808 at level 10 (in screen pixels)
const EDGE_MAX_SHAKE_PX = 24;

// ---------- THE MUSIC ----------
// YOUR SONGS. Files are in public/music/.
// link: the SoundCloud page of that song. Clicking the "NOW PLAYING" text on the iPod opens it.
//   If a link is left empty (""), clicking searches SoundCloud for that song instead.
type Track = { title: string; file: string; bpm?: number; offset?: number; link?: string };
const SONGS: Track[] = [
  { title: "ender pearls", file: "/music/ender-pearls.mp3", bpm: 142, offset: 0, link: "https://soundcloud.com/pinkmanee" },
  { title: "wet socks (w/ o1m4de)", file: "/music/06.mp3", bpm: 82, offset: 0, link: "https://soundcloud.com/pinkmanee/wet-socks" },
  { title: "hurricane of blades", file: "/music/07.mp3", bpm: 77, offset: 0, link: "https://soundcloud.com/pinkmanee/hurricane-of-blades" },
  { title: "cat piss kenny", file: "/music/10.mp3", bpm: 142, offset: 0, link: "https://soundcloud.com/pinkmanee/cat-piss-kenny" },
  { title: "gaf (ft. TOMBFELL)", file: "/music/05.mp3", bpm: 138, offset: 0, link: "https://soundcloud.com/pinkmanee/gaf" },
  { title: "gods psp (ft. TOMBFELL)", file: "/music/09.mp3", bpm: 140, offset: 0, link: "https://soundcloud.com/pinkmanee/gods-psp" },
];

// YOUR BEATS. They show as "pinkmane random beat [the beat's name]". The order here is the order they play in.
// (The file names are just numbers and don't follow this order: beat-16.mp3 is jellycrystal, and so on.
// The five oldest ones have no name here yet, so they show a number; the oldest one is public/sounds/song.mp3.)
// The FIRST one in this list is the first thing the website plays.
// ADD A BEAT: put beat-18.mp3 in public/music and add a line. bpm = the beat's tempo (how fast the backgrounds bounce).
const VOID_BEATS: Track[] = [
  { title: "pinkmane random beat [cartman playing cart off a cart]", file: "/music/beat-6.mp3", bpm: 126, offset: 0, link: "https://soundcloud.com/pinkmanee" },
  { title: "pinkmane random beat [jellycrystal]", file: "/music/beat-16.mp3", bpm: 118, offset: 0, link: "https://soundcloud.com/pinkmanee" },
  { title: "pinkmane random beat [nightshade]", file: "/music/beat-12.mp3", bpm: 116, offset: 0, link: "https://soundcloud.com/pinkmanee" },
  { title: "pinkmane random beat [skeleton trip]", file: "/music/beat-9.mp3", bpm: 132, offset: 0, link: "https://soundcloud.com/pinkmanee" },
  { title: "pinkmane random beat [wicked kid]", file: "/music/beat-13.mp3", bpm: 125, offset: 0, link: "https://soundcloud.com/pinkmanee" },
  { title: "pinkmane random beat [oggy spacesip]", file: "/music/beat-17.mp3", bpm: 132, offset: 0, link: "https://soundcloud.com/pinkmanee" },
  { title: "pinkmane random beat [gotta dip]", file: "/music/beat-10.mp3", bpm: 136, offset: 0, link: "https://soundcloud.com/pinkmanee" },
  { title: "pinkmane random beat [bumbu]", file: "/music/beat-11.mp3", bpm: 86, offset: 0, link: "https://soundcloud.com/pinkmanee" },
  { title: "pinkmane random beat [bee attack]", file: "/music/beat-14.mp3", bpm: 126, offset: 0, link: "https://soundcloud.com/pinkmanee" },
  { title: "pinkmane random beat [skate n create]", file: "/music/beat-15.mp3", bpm: 130, offset: 0, link: "https://soundcloud.com/pinkmanee" },
  { title: "pinkmane random beat [ice cave]", file: "/sounds/song.mp3", bpm: 140, offset: 0, link: "https://soundcloud.com/pinkmanee" },
  { title: "pinkmane random beat [bright colors]", file: "/music/beat-2.mp3", bpm: 140, offset: 0, link: "https://soundcloud.com/pinkmanee" },
  { title: "pinkmane random beat [arcade decay]", file: "/music/beat-3.mp3", bpm: 140, offset: 0, link: "https://soundcloud.com/pinkmanee" },
  { title: "pinkmane random beat [signature pickles]", file: "/music/beat-4.mp3", bpm: 140, offset: 0, link: "https://soundcloud.com/pinkmanee" },
  { title: "pinkmane random beat [gabby chewing tobacco]", file: "/music/beat-5.mp3", bpm: 140, offset: 0, link: "https://soundcloud.com/pinkmanee" },
  { title: "pinkmane random beat [lost keys]", file: "/music/beat-7.mp3", bpm: 86, offset: 0, link: "https://soundcloud.com/pinkmanee" },
];

// The site remembers the song you were on and carries on from there next time. When you CHANGE THE ORDER of the
// music, change this word (anything new works, e.g. the date): everybody then starts from the first beat again, once.
const PLAYLIST_VERSION = "2026-12-12";

// THE iPOD ON THE MAIN PAGE: a beat, a song, a beat, a song ... and when the songs run out, the rest of the beats.
const TRACKS: Track[] = [];
for (let i = 0; i < Math.max(SONGS.length, VOID_BEATS.length); i++) {
  if (VOID_BEATS[i]) TRACKS.push(VOID_BEATS[i]);
  if (SONGS[i]) TRACKS.push(SONGS[i]);
}

// MUSIC WHILE A GAME IS OPEN: ONLY THE BEATS, in every game on the iPod and the PSP. (PINK KART has its own list: game/kart/kart.ts)
// !! If another chat gives you a new page.tsx and the songs are back in the games, this block and the places
// !! that use GAME_TRACKS / GAME_KEEP further down are what went missing.
const GAME_KEEP = 1; // the first one of both lists is the same beat, so it just keeps playing when a game opens
const GAME_TRACKS: Track[] = [...VOID_BEATS];

// RELEASES (iPod: Socials > Releases). Newest first. The highlighted one shows its cover on the iPod screen,
// and clicking the cover (or pressing OK / Enter) opens its link.
//   name  = the row in the menu   cover = the picture in public/   link = where it goes
const RELEASES: { name: string; cover: string; link: string }[] = [
  { name: "ENDER PEARLS", cover: "/ender-pearls.jpg", link: "https://youtu.be/4bEcW1DbpPI?si=IeLJc2SR1EGG5woh" },
  { name: "TOPSHELF", cover: "/topshelf.png", link: "https://soundcloud.com/pinkmanee/top-shelf" },
];

// Where clicking the now-playing text goes: the song's own link, or a SoundCloud search for it
function trackLink(track: { title: string; link?: string }) {
  if (track.link) return track.link;
  const name = track.title.replace(/\(.*?\)/g, "").trim(); // drop "(ft. ...)" bits for a cleaner search
  return `https://soundcloud.com/search/sounds?q=${encodeURIComponent(`pinkmane ${name}`)}`;
}

// PHONES: the round pad under your left thumb, and which key each of its arrows holds down
const TP_KEYS = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" } as const;

// How many menu rows fit on the iPod screen at once (on a computer)
const VISIBLE_ROWS = 5;
// ...and on a phone, where the iPod screen is much smaller: fewer rows, so each one is big enough to read
const PHONE_ROWS = 4;

// SEO: official profile links, readable by search engines
const ARTIST_LINKS = [
  { label: "PINKMANE on Spotify", url: "https://open.spotify.com/artist/1fH0OQSGa851zXYDKeWvnb" },
  { label: "PINKMANE on YouTube", url: "https://www.youtube.com/@PINKMANEEE" },
  { label: "PINKMANE on Apple Music", url: "https://music.apple.com/us/artist/pinkmane/1879203655" },
  { label: "PINKMANE on SoundCloud", url: "https://soundcloud.com/pinkmanee" },
  { label: "PINKMANE on Bandcamp", url: "https://pinkmane.bandcamp.com/" },
  { label: "PINKMANE on Instagram", url: "https://www.instagram.com/pinkmanee/" },
  { label: "PINKMANE on Twitch", url: "https://www.twitch.tv/pinkmanee" },
];

// SEO: tells Google this site belongs to the music artist PINKMANE
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "MusicGroup",
  name: "PINKMANE",
  url: "https://pinkmane.site",
  genre: ["Cloud rap", "Trap"],
  description:
    "PINKMANE is an independent artist, producer and coder who makes his own games. His main game is PINKMANE VOID, playable on pinkmane.site. The music is cloud rap and trap, made mostly with Serum 2, on Spotify, YouTube, Apple Music, SoundCloud and Bandcamp.",
  sameAs: ARTIST_LINKS.map((link) => link.url),
};

// SEO: tells Google about the main game too (made by PINKMANE, free to play in the browser)
const GAME_DATA = {
  "@context": "https://schema.org",
  "@type": "VideoGame",
  name: "PINKMANE VOID",
  url: "https://pinkmane.site",
  description: "PINKMANE VOID, the main game by PINKMANE: run, jump and shoot through the Void and beat the bosses. Free to play in the browser.",
  author: { "@type": "MusicGroup", name: "PINKMANE", url: "https://pinkmane.site" },
  gamePlatform: "Web browser",
  applicationCategory: "Game",
  operatingSystem: "Any",
  offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
};

// ---------- GAMES on the PSP ----------
// Clicking "Games" on the iPod turns on the PSP with this list. The highlighted game shows a little moving preview
// (public/previews/<file>.gif, a few seconds recorded from the real game) with what it is and how to play.
// The order here = the order on the PSP. Rename / reorder freely; "name" must match ITEM_ICONS for the icon.
// link = the game has its own page: picking it opens that page (PINK KART: pinkmane.site/games/pink-kart)
type GameId = "high" | "world" | "ludo" | "abyss" | "pinkrun" | "vortex" | "snake" | "bird" | "hex" | "maze" | "super" | "jungle" | "hell" | "jet" | "ninja" | "kong" | "bomber" | "rush" | "kart" | "radar" | "dive" | "treasure";
// mini: true = the game lives one step deeper, in MINI GAMES (the last row of the game list)
const PICKER_GAMES: { name: string; id: GameId; preview: string; blurb: string; how: string; psp: boolean; link?: string; mini?: boolean }[] = [
  {
    name: "Pinkmane World",
    id: "world",
    preview: "/previews/pinkworld.webp",
    blurb: "NEW · ONLINE. PINKMANE's own 3D world. Make your character, walk or fly around the pink island, chat with whoever is there, and take the portals into every game.",
    how: "W A S D = move · mouse = look · enter = chat · on a phone: the stick and buttons",
    psp: true,
    link: "/games/pink-world",
  },
  {
    name: "Pinkmane Void",
    id: "super",
    preview: "/previews/void-zones.webp", // a trip through every zone + your best plays
    blurb: "The main game. Run, jump and shoot through the Void, beat the bosses, stack your gold.",
    how: "left/right = walk · up = jump · down = shoot",
    psp: true,
  },
  {
    name: "Pink High",
    id: "high",
    preview: "/previews/pinkhigh.webp",
    blurb: "NEW · HEAD TO HEAD. Spikes spin around you and kill whatever they touch, so all you do is dodge. Smoke the joint to get higher. How long can you survive?",
    how: "WASD = walk · space = dodge hop · 1 2 3 = pick an upgrade · phone: drag to walk + the DASH button",
    psp: true,
    link: "/games/pink-high",
  },
  {
    name: "Pink Kart",
    id: "kart",
    preview: "/previews/pinkkart.webp",
    blurb: "NEW · ONLINE. PINKMANE's own racing game: 9 psychedelic tracks, 4 drivers, and a garage to paint your ride. Race solo or online with friends.",
    how: "arrows = drive · space = use your item · hold gas when 2 shows = rocket start · on a phone: the GAS and BRAKE pedals, tap the ITEM box",
    psp: true,
    link: "/games/pink-kart",
  },
  {
    name: "Pink Hell",
    id: "hell",
    preview: "/previews/hell-maps.webp",
    blurb: "Demons pour out of the portals in waves. Blast them, pick a card after every wave, and watch out: BEARMANPIG waits every 5th wave!",
    how: "WASD = move · mouse = aim · click = shoot · phone: joystick + FIRE",
    psp: true,
  },
  {
    name: "Pink Radar",
    id: "radar",
    preview: "/previews/pinkradar.webp",
    blurb: "NEW · DAILY. A new secret word every day, the same for everyone. Ping any word and the radar tells you how close it is. Fewer guesses = more points.",
    how: "type a word · enter = ping · lower number = closer",
    psp: true,
    link: "/games/pink-radar",
  },
  {
    name: "Pink Dive / Mine",
    id: "dive",
    preview: "/previews/pinkdive.webp",
    blurb: "DAILY. 7 new questions every day, the same for everyone: PINK DIVE one day, PINK MINE the next. The RARER your answer, the DEEPER your sub sinks or your miner digs.",
    how: "type an answer · enter = send · rare answers sink deeper",
    psp: true,
    link: "/games/pink-dive",
  },
  {
    name: "Pink Rush",
    id: "rush",
    preview: "/previews/pinkrush.webp",
    blurb: "26 LEVELS. A fast platformer drawn in glowing text characters: run loops upside down, stomp bugs and ride the wind.",
    how: "left/right = run · space = jump · down = slide (stomp in the air) · V = paper look",
    psp: true,
  },
  {
    name: "Pink Jungle",
    id: "jungle",
    preview: "/previews/jungle-worlds.webp",
    blurb: "Run down the old jungle path. Dodge rocks, roots and branches, BEARMANPIG is right behind you!",
    how: "left/right = lane · up = jump · down = duck",
    psp: true,
  },
  {
    name: "Weed Ninja",
    id: "ninja",
    preview: "/previews/ninja-pixel.webp",
    blurb: "Weed nugs fly up and you chop them in half. 3 in one swipe = combo. Shred the GIANT NUG while time stands still. Don't cut the bombs!",
    how: "drag the mouse / swipe with 2 fingers = slice",
    psp: true,
  },
  {
    name: "Kong Bong",
    id: "kong",
    preview: "/previews/kong-levels.webp",
    blurb: "BEARMANPIG throws speakers down the girders and hits his bong after every throw. Climb up, jump the speakers, grab THE STASH.",
    how: "left/right = walk · up/down = ladders · space = jump",
    psp: true,
  },
  {
    name: "Pink Bomber",
    id: "bomber",
    preview: "/previews/bomber.webp",
    blurb: "Drop bombs, blow up the speakers and the piglets, and THE STASH opens. Don't stand in your own blast!",
    how: "arrows = walk · space = drop a bomb",
    psp: true,
  },
  {
    name: "Pink Hexagon",
    id: "hex",
    preview: "/previews/hex-colours.webp",
    blurb: "The walls close in. Spin around the middle and slip through the gaps as long as you can.",
    how: "left/right = spin",
    psp: false,
  },
  {
    name: "Pink Ludo",
    id: "ludo",
    preview: "/previews/pinkludo.webp",
    blurb: "NEW · ONLINE. The classic board game, PINKMANE style. Play the computer, friends on one screen, or online with up to 4.",
    how: "space or tap the dice = roll · tap a glowing leaf = move it · 1 2 3 4 = move that leaf",
    psp: true,
    link: "/games/pink-ludo",
  },
  // ---------- MINI GAMES ----------
  {
    name: "Pink Jetpack",
    id: "jet",
    preview: "/previews/jet.webp",
    blurb: "Fly through an endless city on a jetpack that shoots weed leaves. Every 400 meters a new district. Dodge the zappers and the rockets!",
    how: "hold space / hold the screen = fly up · let go = fall",
    mini: true,
    psp: true,
  },
  {
    name: "Pink Maze",
    id: "maze",
    preview: "/previews/maze.webp",
    blurb: "Eat every dot in the maze and don't let the skulls catch you.",
    how: "arrows steer",
    mini: true,
    psp: true,
  },
  {
    name: "Pink Vortex",
    id: "vortex",
    preview: "/previews/vortex.webp",
    blurb: "Spin the paddle around the vortex, keep the ball in and break the rings.",
    how: "mouse wheel / up / down = spin",
    mini: true,
    psp: true,
  },
  {
    name: "Pink Snake",
    id: "snake",
    preview: "/previews/snake.webp",
    blurb: "Eat, grow longer, don't bite yourself.",
    how: "arrows steer",
    mini: true,
    psp: true,
  },
  {
    name: "Pink Bird",
    id: "bird",
    preview: "/previews/bird.webp",
    blurb: "Flap through the gaps between the pipes. One touch and you're out.",
    how: "space / tap = flap",
    mini: true,
    psp: true,
  },
  {
    name: "Pink Run",
    id: "pinkrun",
    preview: "/previews/pinkrun.webp",
    blurb: "Jump over everything in your way. How far can you get?",
    how: "space / tap = jump",
    mini: true,
    psp: false,
  },
];
// The big games (the first list you see) and the mini games (behind the MINI GAMES row)
// PINK DIVE is public (in the games list). To hide it again: change true to false on the next line
// (then it only shows when you run the site on your own computer).
const DIVE_PUBLIC = true;
const DIVE_SHOWN = DIVE_PUBLIC || process.env.NODE_ENV === "development";
// THE LITTLE TAGS at the right end of a row in the games list: "new" = a flashing NEW, "daily" = a green DAILY box.
// The name must be written exactly like the game's name above. Take a game's "new" off when it isn't new any more.
const ROW_BADGES: Record<string, ("new" | "daily")[]> = {
  "Pink High": ["new"],
  "Pink Radar": ["new", "daily"],
  "Pink Dive / Mine": ["daily"],
};
// PSP games that go FULL SCREEN by themselves when you start them on a computer (ESC leaves it)
const AUTO_FULLSCREEN: GameId[] = ["rush"];
// (PINKMANE WORLD is in this list, but the page only shows it while the world is open: see worldOpen in Home)
const ALL_MAIN_GAMES = PICKER_GAMES.filter((g) => !g.mini && (g.id !== "dive" || DIVE_SHOWN));
const MINI_GAMES = PICKER_GAMES.filter((g) => g.mini);
const MINI_ROW = "Mini Games";

// The pictures are .webp files (a lot smaller than the old .gifs). A browser that can't show one gets the old .gif instead;
// if that's missing too, the space stays empty.
function webpFallback(img: HTMLImageElement) {
  if (img.src.endsWith(".webp")) img.src = img.src.replace(/\.webp$/, ".gif");
  else img.style.visibility = "hidden";
}

// The game list on the PSP screen: rows on the left, the highlighted game's preview on the right.
// Keys / D-pad / wheel move the highlight (the page does that), OK / A plays.
// Mouse + touch: tap a row = highlight it (see its preview), tap it again or tap the preview = play. Swipe up / down = scroll.
function GamePicker({
  games,
  miniRow,
  selected,
  onHighlight,
  onOpen,
  onStep,
}: {
  games: typeof PICKER_GAMES; // the games in this list
  miniRow: boolean; // add the MINI GAMES row at the end (the first list has it)
  selected: number;
  onHighlight: (i: number) => void;
  onOpen: (i: number) => void;
  onStep: (dir: 1 | -1) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ y: 0, acc: 0, moved: false, on: false });
  const rows = [...games.map((g) => g.name), ...(miniRow ? [MINI_ROW] : []), "Back"];
  const game = games[selected];
  const onMini = miniRow && selected === games.length; // the MINI GAMES row is highlighted
  // the MINI GAMES row shows the mini games' previews one after another
  const [miniTick, setMiniTick] = useState(0);
  useEffect(() => {
    if (!onMini) return;
    const t = setInterval(() => setMiniTick((n) => n + 1), 2200);
    return () => clearInterval(t);
  }, [onMini]);
  const miniShow = MINI_GAMES[miniTick % Math.max(1, MINI_GAMES.length)];

  // keep the highlighted row in view.
  // Keys, the D-pad and swiping keep it in the middle of the list. A row you TAPPED stays exactly where it is (the list only
  // moves if that row was cut off at the edge): before, the list slid the tapped row to the middle, so your next tap landed on
  // a different game than the one you meant.
  const tappedRef = useRef(false);
  useEffect(() => {
    const list = listRef.current;
    const row = list?.children[selected] as HTMLElement | undefined;
    if (!list || !row) return;
    if (tappedRef.current) {
      tappedRef.current = false;
      const top = row.offsetTop - list.offsetTop, bottom = top + row.offsetHeight; // (measured from the top of the list itself)
      if (top < list.scrollTop) list.scrollTo({ top, behavior: "smooth" });
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTo({ top: bottom - list.clientHeight, behavior: "smooth" });
      return;
    }
    const top = row.offsetTop - list.offsetTop - list.clientHeight / 2 + row.offsetHeight / 2;
    list.scrollTo({ top, behavior: "smooth" });
  }, [selected]);

  const STEP = 28; // how far a finger slides for one row
  return (
    <div className="gp">
      <div
        className="gp-list"
        ref={listRef}
        onPointerDown={(e) => {
          drag.current = { y: e.clientY, acc: 0, moved: false, on: true };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d.on || e.pointerType === "mouse") return;
          d.acc += e.clientY - d.y;
          d.y = e.clientY;
          while (d.acc <= -STEP) {
            onStep(1);
            d.acc += STEP;
            d.moved = true;
          }
          while (d.acc >= STEP) {
            onStep(-1);
            d.acc -= STEP;
            d.moved = true;
          }
        }}
        onPointerUp={() => {
          drag.current.on = false;
        }}
        onPointerCancel={() => {
          drag.current.on = false;
        }}
      >
        {rows.map((name, i) => (
          <button
            key={name}
            className={`gp-row ${i === selected ? "gp-on" : ""} ${name === "Pinkmane World" ? "gp-world" : ""}`}
            onClick={() => {
              if (drag.current.moved) return; // that was a swipe, not a tap
              if (i === selected) onOpen(i);
              else {
                tappedRef.current = true;
                onHighlight(i);
              }
            }}
            onMouseDown={(e) => e.preventDefault()}
          >
            {ITEM_ICONS[name] && (
              <img
                src={ITEM_ICONS[name]}
                alt=""
                className="gp-icon"
                draggable={false}
                onError={(e) => webpFallback(e.currentTarget)} // a missing icon file: leave the space empty
              />
            )}
            <span className="gp-name">{name}</span>
            {ROW_BADGES[name] && (
              <span className="gp-badges">
                {ROW_BADGES[name].map((b) => (
                  <span key={b} className={`gp-badge gp-badge-${b}`}>
                    {b === "new" ? "NEW" : "DAILY"}
                  </span>
                ))}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="gp-side">
        {game ? (
          <>
            <button className="gp-preview" onClick={() => onOpen(selected)} onMouseDown={(e) => e.preventDefault()} aria-label={`Play ${game.name}`}>
              {/* key = the game, so the GIF starts from its first frame when you move to it */}
              <img
                key={game.id}
                src={game.preview}
                alt={`${game.name} preview`}
                draggable={false}
                onError={(e) => webpFallback(e.currentTarget)} // a missing preview file: leave the space empty
              />
            </button>
            <div className="gp-title">
              {game.name.toUpperCase()}
              <span className="gp-tag">{game.link || AUTO_FULLSCREEN.includes(game.id) ? "FULL SCREEN" : game.psp ? "PSP" : "IPOD"}</span>
            </div>
            <div className="gp-blurb">{game.blurb}</div>
            <div className="gp-how">{game.how}</div>
            <div className="gp-play">▶ A / ENTER / TAP = PLAY</div>
          </>
        ) : onMini && miniShow ? (
          <>
            <button className="gp-preview" onClick={() => onOpen(selected)} onMouseDown={(e) => e.preventDefault()} aria-label="Open Mini Games">
              <img
                key={miniShow.id}
                src={miniShow.preview}
                alt="Mini Games preview"
                draggable={false}
                onError={(e) => webpFallback(e.currentTarget)}
              />
            </button>
            <div className="gp-title">
              MINI GAMES
              <span className="gp-tag">{MINI_GAMES.length} GAMES</span>
            </div>
            <div className="gp-blurb">The small arcade ones: {MINI_GAMES.map((g) => g.name).join(", ")}.</div>
            <div className="gp-how">now showing: {miniShow.name}</div>
            <div className="gp-play">▶ A / ENTER / TAP = OPEN</div>
          </>
        ) : (
          <div className="gp-back">
            <div className="gp-title">BACK</div>
            <div className="gp-blurb">{miniRow ? "Turn off the PSP and go back to the iPod menu." : "Back to the big games."}</div>
          </div>
        )}
      </div>
    </div>
  );
}

type Glyph = {
  id: number;
  src: string;
  left: number;
  duration: number;
  delay: number;
  size: number;
  wobble: number;
};

const PauseIcon = () => (
  <svg width="16" height="18" viewBox="0 0 18 20" fill="currentColor">
    <rect x="0" y="0" width="6" height="20" />
    <rect x="12" y="0" width="6" height="20" />
  </svg>
);

const PlayIcon = () => (
  <svg width="16" height="18" viewBox="0 0 18 20" fill="currentColor">
    <path d="M2 0 L18 10 L2 20 Z" />
  </svg>
);

const PrevTrackIcon = () => (
  <svg width="24" height="16" viewBox="0 0 24 16" fill="currentColor">
    <rect x="0" y="0" width="3" height="16" />
    <path d="M13 0 L3 8 L13 16 Z" />
    <path d="M24 0 L14 8 L24 16 Z" />
  </svg>
);

const NextTrackIcon = () => (
  <svg width="24" height="16" viewBox="0 0 24 16" fill="currentColor">
    <path d="M0 0 L10 8 L0 16 Z" />
    <path d="M11 0 L21 8 L11 16 Z" />
    <rect x="21" y="0" width="3" height="16" />
  </svg>
);

const SpeakerIcon = ({ muted }: { muted: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M4 9v6h4l5 5V4L8 9H4z" fill="currentColor" />
    {muted ? (
      <path
        d="M16 9l5 6M21 9l-5 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    ) : (
      <path
        d="M16.5 8.5a5 5 0 010 7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    )}
  </svg>
);

const BatteryIcon = () => (
  <svg width="20" height="12" viewBox="0 0 22 12" fill="none">
    <rect
      x="0.5"
      y="0.5"
      width="18"
      height="11"
      rx="1.5"
      stroke="currentColor"
      strokeWidth="1"
    />
    <rect x="19.5" y="3.5" width="2" height="5" rx="0.5" fill="currentColor" />
    <rect x="2" y="2" width="15" height="8" fill="currentColor" />
  </svg>
);

// PINKMANE written with little pixel bricks (5x7 letters)
const BRICK_FONT: Record<string, string[]> = {
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
};

const BrickWord = ({ text }: { text: string }) => {
  // Solid chunky pixels with a dark shadow one pixel down-right, like classic blocky game text
  const pixels: { x: number; y: number }[] = [];
  let col = 0;
  for (const ch of text) {
    const rows = BRICK_FONT[ch];
    if (rows) {
      rows.forEach((row, y) =>
        row.split("").forEach((bit, x) => {
          if (bit === "1") pixels.push({ x: col + x, y });
        })
      );
    }
    col += 7;
  }
  const cols = col - 2;
  return (
    <svg
      viewBox={`0 0 ${cols + 1} 8`}
      className="hh-bricks"
      role="img"
      aria-label={text}
      shapeRendering="crispEdges"
    >
      {pixels.map((p, i) => (
        <rect key={`s${i}`} x={p.x + 1} y={p.y + 1} width={1.02} height={1.02} fill="#4a1447" />
      ))}
      {pixels.map((p, i) => (
        <rect key={`p${i}`} x={p.x} y={p.y} width={1.02} height={1.02} fill="#d63cc8" />
      ))}
    </svg>
  );
};

// The handheld is your own pixel drawing: /public/game/handheld.png (94 x 39 pixels).
// Everything below is placed on top of it, measured in the drawing's pixels.
const HH = { w: 94, h: 39 };
const hhBox = (x1: number, y1: number, x2: number, y2: number): React.CSSProperties => ({
  left: `${(x1 / HH.w) * 100}%`,
  top: `${(y1 / HH.h) * 100}%`,
  width: `${((x2 - x1 + 1) / HH.w) * 100}%`,
  height: `${((y2 - y1 + 1) / HH.h) * 100}%`,
});

// Little pixel icons for the handheld's bottom buttons (pink with a dark shadow, like the logo)
const PIXEL_ICONS: Record<string, string[]> = {
  home: ["..1..", ".111.", "11111", ".111.", ".1.1."],
  minus: [".....", ".....", "11111", ".....", "....."],
  plus: ["..1..", "..1..", "11111", "..1..", "..1.."],
  prev: ["1..11", "1.111", "11111", "1.111", "1..11"],
  next: ["11..1", "111.1", "11111", "111.1", "11..1"],
  play: ["1....", "111..", "11111", "111..", "1...."],
  pause: ["11.11", "11.11", "11.11", "11.11", "11.11"],
  sound: ["..1....", ".11..1.", "111...1", ".11..1.", "..1...."],
  muted: ["..1....", ".11.1.1", "111..1.", ".11.1.1", "..1...."],
};

const PixelIcon = ({ name }: { name: string }) => {
  const rows = PIXEL_ICONS[name];
  const w = rows[0].length;
  const px: { x: number; y: number }[] = [];
  rows.forEach((row, y) => row.split("").forEach((c, x) => c === "1" && px.push({ x, y })));
  return (
    <svg viewBox={`0 0 ${w + 1} 6`} className="hh-icon" shapeRendering="crispEdges" aria-hidden="true">
      {px.map((p, i) => (
        <rect key={`s${i}`} x={p.x + 1} y={p.y + 1} width={1.02} height={1.02} fill="#4a1447" />
      ))}
      {px.map((p, i) => (
        <rect key={`p${i}`} x={p.x} y={p.y} width={1.02} height={1.02} fill="#d63cc8" />
      ))}
    </svg>
  );
};

// Equal-size triangles for the handheld's D-pad
const DpadArrow = ({ dir }: { dir: "up" | "down" | "left" | "right" }) => {
  const rot = { up: 0, right: 90, down: 180, left: 270 }[dir];
  return (
    <svg viewBox="0 0 10 10" className="hh-arrow" style={{ transform: `rotate(${rot}deg)` }}>
      <path d="M5 1.5 L9 8 L1 8 Z" fill="currentColor" />
    </svg>
  );
};

// Small dancing bars next to the mute button, pulsing on the beat
// WIGGLY BACKGROUND: the background picture gently wiggles like heat haze / water
// (the same wiggle as the covers in Pinkmane Void), and a ~1.5 cm border around the
// edge of the screen shakes when an 808 hits. The middle never shakes.
// If a browser can't do it, the normal still picture just shows instead.
// WIGGLE_PX: how far the wiggle moves the picture sideways (0 = no wiggle)
const WIGGLE_PX = 5;
// BACKGROUND MODES: the 3 pixel buttons above the iPod swap the page background.
// Put your pictures in /public/bg/ named mode1.png, mode2.png, mode3.png.
// If one is missing, the normal topshelf.png shows instead.
// focus: which part of the picture stays on screen when it doesn't fit
//   0 = keep the top, 0.5 = keep the middle, 1 = keep the bottom
// screen: the iPod screen colour that goes with that background
//   (mode 1 light pink, mode 2 light green, mode 3 light red)
const BG_MODES = [
  { label: "MODE 1", sources: ["/bg/mode1.png", "/topshelf.png"], focus: 0.15, screen: "#f6d3ee", screenRgb: "246, 211, 238" },
  { label: "MODE 2", sources: ["/bg/mode2.png", "/topshelf.png"], focus: 0.15, screen: "#d7efbc", screenRgb: "215, 239, 188" },
  { label: "MODE 3", sources: ["/bg/mode3.png", "/topshelf.png"], focus: 0.15, screen: "#f8d0ca", screenRgb: "248, 208, 202" },
];
// HANDHELD (PSP) BACKGROUND MODES: 4 pixel buttons above the handheld.
// MODE 1 is the one you had before (handheld-bg.png, or .jpg, or the normal one, whichever exists first).
// MODE 2-4 are the same 3 pictures as the iPod modes (/public/bg/mode1.png, mode2.png, mode3.png).
// focus works the same as the iPod ones: 0 = keep the top, 0.5 = keep the middle.
// glow: the colour of the glow around the handheld (and its beat light) in that mode, as "red, green, blue".
//   MODE 1 keeps the pink it always had. MODE 2-4 use the same colours as the iPod screen in that
//   background (light pink, light green, light red).
const HH_BG_MODES = [
  { label: "MODE 1", sources: ["/handheld-bg.png", "/handheld-bg.jpg", "/topshelf.png"], focus: 0.5, glow: "214, 60, 200" },
  { label: "MODE 2", sources: ["/bg/mode1.png", "/topshelf.png"], focus: 0.15, glow: "246, 211, 238", glowA: 0 },
  { label: "MODE 3", sources: ["/bg/mode2.png", "/topshelf.png"], focus: 0.15, glow: "215, 239, 188", glowA: 0 },
  { label: "MODE 4", sources: ["/bg/mode3.png", "/topshelf.png"], focus: 0.15, glow: "248, 208, 202", glowA: 0 }, // (MODE 2, 3 and 4: no glow at all, it looked like a white halo. Only MODE 1 keeps its pink glow)
];
// how strong the glow around the PSP is in every mode (0 = none, 0.55 = how it always was). A mode without glowA uses this
const HH_GLOW_STRENGTH = 0.55;

// live = the music is really playing right now (not paused or muted): the game's painted background only wiggles then
type BeatState = { kick: number; sway: number; bass: number; quake: number; live: boolean };

const LIQUID_VERT = `
attribute vec2 pos;
varying vec2 uv;
void main() {
  uv = pos * 0.5 + 0.5;
  uv.y = 1.0 - uv.y;
  gl_Position = vec4(pos, 0.0, 1.0);
}`;

const LIQUID_FRAG = `
precision mediump float;
varying vec2 uv;
uniform sampler2D img;
uniform vec2 res;
uniform vec2 imgSize;
uniform float t;
uniform float pxScale;
uniform float wiggle;
uniform float band;
uniform vec2 shake;
uniform float focusY;
void main() {
  // work in screen pixels
  vec2 px = uv * res / pxScale;
  vec2 size = res / pxScale;

  // wiggle: every row slides left/right a little on a slow wave (like the game covers)
  vec2 off = vec2(sin(t * 1.6 + px.y * 0.023) * wiggle, 0.0);

  // 808 border: only a band around the edge of the screen shakes, fading out towards the middle
  float edgeDist = min(min(px.x, size.x - px.x), min(px.y, size.y - px.y));
  float mask = 1.0 - smoothstep(band * 0.6, band, edgeDist);
  off += shake * mask;

  vec2 p = uv + off / size;
  // zoom in a hair so the wiggle never shows the picture's edge
  float pad = 1.0 - 2.0 * (wiggle + 12.0) / size.x;
  p = (p - 0.5) * pad + 0.5;

  // fit the picture to fill the screen (like background-size: cover)
  float rs = res.x / res.y;
  float ri = imgSize.x / imgSize.y;
  vec2 sc = rs > ri ? vec2(1.0, ri / rs) : vec2(rs / ri, 1.0);
  vec2 tc = (p - 0.5) * sc + 0.5;
  // when the top/bottom gets cut off, slide towards the part we want to keep (focusY: 0 = top)
  tc.y += (focusY - 0.5) * (1.0 - sc.y);
  gl_FragColor = vec4(texture2D(img, tc).rgb, 1.0);
}`;

function LiquidBg({
  sources,
  beat,
  active,
  focus = 0.5,
  shake = true,
}: {
  sources: string[];
  beat: { current: BeatState };
  active: boolean;
  focus?: number;
  shake?: boolean; // false = it only wiggles, no BASS QUAKE shake on the 808s
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const shakeRef = useRef(shake);
  shakeRef.current = shake;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A brand new canvas every time, so a closed one is never reused
    // (this is why it didn't show up while testing locally before)
    const canvas = document.createElement("canvas");
    canvas.className = "liquid-canvas";
    wrap.appendChild(canvas);
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
    if (!gl) {
      canvas.remove();
      return;
    }

    const compile = (type: number, code: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, code);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };
    const vs = compile(gl.VERTEX_SHADER, LIQUID_VERT);
    const fs = compile(gl.FRAGMENT_SHADER, LIQUID_FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(prog, "pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    const u = (name: string) => gl.getUniformLocation(prog, name);
    const uRes = u("res");
    const uImg = u("imgSize");
    const uT = u("t");
    const uScale = u("pxScale");
    const uWiggle = u("wiggle");
    const uBand = u("band");
    const uShake = u("shake");
    gl.uniform1f(u("focusY"), focus);

    let cancelled = false;
    let frame = 0;

    const start = (image: HTMLImageElement) => {
      // Picture too big for this device's graphics chip: keep the normal still picture
      const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
      if (image.naturalWidth > maxSize || image.naturalHeight > maxSize) return;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      if (gl.getError() !== gl.NO_ERROR) return;
      gl.uniform2f(uImg, image.naturalWidth, image.naturalHeight);

      let clock = 0;
      let prev = performance.now();
      let shown = false;
      const draw = (now: number) => {
        frame = requestAnimationFrame(draw);
        const dt = Math.min(0.1, (now - prev) / 1000);
        prev = now;
        if (!activeRef.current) return; // hidden behind something else: don't waste battery
        const b = beat.current;
        clock += dt;
        // keep it sharp but light: never draw more pixels than the screen shows
        const w = Math.min(1600, Math.round(canvas.clientWidth * Math.min(1, window.devicePixelRatio || 1)));
        const h = Math.round((w * canvas.clientHeight) / Math.max(1, canvas.clientWidth));
        if (w > 0 && h > 0 && (canvas.width !== w || canvas.height !== h)) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uT, clock);
        gl.uniform1f(uScale, canvas.width / Math.max(1, canvas.clientWidth));
        gl.uniform1f(uWiggle, WIGGLE_PX);
        gl.uniform1f(uBand, EDGE_BAND_PX);
        // 808 shake: a new random nudge every frame while the hit lasts
        const amount = shakeRef.current ? b.bass * b.quake * EDGE_MAX_SHAKE_PX : 0;
        gl.uniform2f(uShake, (Math.random() * 2 - 1) * amount, (Math.random() * 2 - 1) * amount);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        if (!shown) {
          shown = true;
          setReady(true);
        }
      };
      frame = requestAnimationFrame(draw);
    };

    // Try each picture in order until one loads
    const load = (i: number) => {
      if (cancelled || i >= sources.length) return;
      // window.Image = the browser picture loader (plain "Image" here means the Next.js <Image> component)
      const image = new window.Image();
      image.onload = () => {
        if (!cancelled) start(image);
      };
      image.onerror = () => load(i + 1);
      image.src = sources[i];
    };
    load(0);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
      setReady(false);
    };
  }, [sources, beat, focus]);

  return <div ref={wrapRef} className={`liquid-bg ${ready ? "liquid-on" : ""}`} aria-hidden="true" />;
}

const VuBars = ({ active }: { active: boolean }) => (
  <div className="vu-bars">
    {[0, 1, 2, 3].map((i) => (
      <span
        key={i}
        className={`vu-bar vu-bar-${i} ${active ? "vu-active" : ""}`}
      />
    ))}
  </div>
);

const SegmentedBar = ({
  duration,
  active,
}: {
  duration: number;
  active: boolean;
}) => {
  const segmentCount = 10;
  const [filled, setFilled] = useState(0);

  useEffect(() => {
    if (!active) return;
    setFilled(0);
    const stepTime = (duration * 1000) / segmentCount;
    let count = 0;
    const interval = setInterval(() => {
      count += 1;
      setFilled(count);
      if (count >= segmentCount) clearInterval(interval);
    }, stepTime);
    return () => clearInterval(interval);
  }, [duration, active]);

  return (
    <div className="segmented-bar">
      {Array.from({ length: segmentCount }).map((_, i) => (
        <span
          key={i}
          className={`segment ${i < filled ? "segment-filled" : ""}`}
        />
      ))}
    </div>
  );
};

function getAngleFromCenter(clientX: number, clientY: number, rect: DOMRect) {
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const dx = clientX - centerX;
  const dy = clientY - centerY;
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

function normalizeAngleDelta(delta: number) {
  let d = delta;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

export default function Home() {
  const router = useRouter();
  const [menu, setMenu] = useState("main");
  const [selected, setSelected] = useState(0);
  const [glyphs, setGlyphs] = useState<Glyph[]>([]);
  const [isMuted, setIsMuted] = useState(false);

  // Music player
  const [volume, setVolume] = useState(0.5);
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(true);
  // A song from a game level (Pinkmane Void Level 3) is playing: the music buttons control that instead
  type GameSong = { title: string; artist: string; paused: boolean };
  const [gameSong, setGameSong] = useState<GameSong | null>(null);
  const gameSongRef = useRef<GameSong | null>(null);
  const gameSongShownRef = useRef<string | null>(null); // last level song shown in the purple box
  const trackRef = useRef(0);
  const errorCountRef = useRef(0);

  const [showBoot, setShowBoot] = useState(true);
  // The "CONTROL VOLUME HERE!" tip: showing, and fading out
  const [volTip, setVolTip] = useState(false);
  const [volTipFade, setVolTipFade] = useState(false);
  const [bootFadeOut, setBootFadeOut] = useState(false);
  const [exiting, setExiting] = useState(false);

  // Game: whether PINK RUN is open, and a counter that tells the game to jump
  const [playing, setPlaying] = useState(false);
  const [jumpSignal, setJumpSignal] = useState(0);
  // Which game is open, and how far the click wheel was turned (for Pink Vortex)
  const [activeGame, setActiveGame] = useState<GameId>("pinkrun");
  const spinRef = useRef(0);
  // PHONES + TABLETS (see below): the full-screen layout instead of the drawn handheld
  const [isTouch, setIsTouch] = useState(false);
  // PINKMANE WORLD is only on the page while it's open: while you're live on Twitch (or you opened the door by hand).
  // The site is asked when the page opens and then every 2 minutes (app/api/world/open). Closed = no row, no menu line.
  const [worldOpen, setWorldOpen] = useState(false);
  useEffect(() => {
    let gone = false;
    const check = () => {
      if (document.hidden) return;
      fetch("/api/world/open")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!gone && d) setWorldOpen(d.open === true || d.owner === true);
        })
        .catch(() => {});
    };
    check();
    const t = window.setInterval(check, 120000);
    return () => {
      gone = true;
      window.clearInterval(t);
    };
  }, []);
  const MAIN_GAMES = useMemo(() => (worldOpen ? ALL_MAIN_GAMES : ALL_MAIN_GAMES.filter((g) => g.id !== "world")), [worldOpen]);
  // Every game plays on the wide handheld (PSP), except Pink Hexagon and Pink Run, which stay on the iPod on a computer.
  // On a phone / tablet those two go full screen like every other game.
  const hhGame = playing && (isTouch || (activeGame !== "hex" && activeGame !== "pinkrun"));
  // Games menu: the PSP turns on and shows the game list with previews
  const gamePicker = !playing && (menu === "games" || menu === "minigames");
  // The PSP is on: playing one of its games, or picking a game
  const handheld = hhGame || gamePicker;
  // The song list. In PINKMANE VOID on the handheld the VOID_BEATS are added after your songs (your songs keep their places in the list).
  // (now in EVERY game, on the PSP and on the iPod: the beats join the player while any game is open)
  const inVoid = playing;
  // beats unlocked with the daily rewards join your songs on the iPod (outside the games too)
  const [unlockedBeats, setUnlockedBeats] = useState<string[]>(() => (typeof window === "undefined" ? [] : readDaily().beats));
  // UNRELEASED SNIPPETS: beat a game's target score and one joins the songs, in the menus AND in the games
  // (the rules, the target scores and the snippet list are in components/Snippets.ts)
  const [unlockedSnips, setUnlockedSnips] = useState<string[]>([]);
  useEffect(() => {
    unlockedSnippets().then(setUnlockedSnips);
  }, []);
  const snipTracks = useMemo(() => SNIPPETS.filter((t) => unlockedSnips.includes(t.file)), [unlockedSnips]);
  // (every beat is on the iPod from the start now, so the daily rewards have no beats left to unlock)
  const menuTracks = useMemo(() => [...TRACKS, ...snipTracks], [snipTracks]);
  const gameTracks = useMemo(() => [...GAME_TRACKS, ...snipTracks], [snipTracks]);
  const tracks = inVoid ? gameTracks : menuTracks;
  // DROP ALERTS: the NOTIFY ME card is open (iPod: Socials > Drop Alerts)
  const [dropOpen, setDropOpen] = useState(false);
  const tracksRef = useRef(tracks);
  tracksRef.current = tracks;
  // PHONES + TABLETS: on a phone or tablet, Pink Maze and Pinkmane Void get their own full-screen
  // layout with big thumb buttons instead of the drawn handheld.
  // Computers never get it, even laptops with a touch screen (they keep the drawn handheld + keyboard).
  // To look at it on your computer, open the site with ?touch=1 at the end: http://localhost:3000/?touch=1
  // (isTouch itself is set up further up, next to hhGame)
  const [padDir, setPadDir] = useState<string | null>(null); // which way the round pad is pushed (lights up its arrow)
  const [tpAOn, setTpAOn] = useState(false);
  const [tpBOn, setTpBOn] = useState(false);
  const fsc = useFullscreen(); // FULL SCREEN (see components/Fullscreen.tsx)
  // Played inside the arcade cabinet in PINKMANE WORLD (?arcade=1): just the game, filling the cabinet's screen
  const [arcadeMode, setArcadeMode] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("arcade") === null) return;
    setArcadeMode(true);
    document.documentElement.classList.add("pm-arcade");
  }, []);
  // in the arcade, leaving the game (its menu, or GAME MENU in pause) goes back to the cabinet's own game list
  const arcadeWasPlaying = useRef(false);
  useEffect(() => {
    if (!arcadeMode) return;
    if (playing) { arcadeWasPlaying.current = true; return; }
    if (arcadeWasPlaying.current) { arcadeWasPlaying.current = false; window.parent.postMessage({ pwArcade: "back" }, "*"); }
  }, [arcadeMode, playing]);
  useHasMouse(); // puts "has-mouse" on the page when there's a mouse / touchpad (the CSS uses it)
  // True while the phone game covers the screen. The iPod behind it can't be seen then, so its beat-driven visuals aren't redrawn
  // (that was wasted work on a phone, every frame).
  const phoneGameRef = useRef(false);
  phoneGameRef.current = handheld && isTouch;
  // The phone flight recorder (components/Trace.tsx): on for phones and tablets only. Add ?trace=1 to the address to see its report on screen.
  const showTrace = useTraceSetup(isTouch);
  useEffect(() => {
    trace(playing ? "playing" : "stopped", activeGame);
  }, [playing, activeGame]);
  useEffect(() => {
    trace("layout", `touch=${isTouch} handheld=${handheld}`);
  }, [isTouch, handheld]);
  // The page's own heartbeat for the flight recorder: how long it's been open and what the music is doing
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!traceActive()) return;
      const a = songRef.current;
      writePageBeat({
        up: Math.round(performance.now() / 1000),
        song: trackRef.current,
        pos: a ? Math.round(a.currentTime) : -1,
        dur: a && Number.isFinite(a.duration) ? Math.round(a.duration) : -1,
        paused: a ? a.paused : true,
        muted: a ? a.muted : false,
        where: playing ? `playing ${activeGame}` : "menu",
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [playing, activeGame]);
  // opened from a PINKMANE WORLD portal: pinkmane.site/?play=rush starts that game straight away
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("play");
    const g = PICKER_GAMES.find((x) => x.id === id && !x.link);
    if (!g) return;
    setMenu(g.mini ? "minigames" : "games");
    setSelected(0);
    setActiveGame(g.id);
    setPlaying(true);
  }, []);
  useEffect(() => {
    const forced = new URLSearchParams(window.location.search).get("touch") !== null;
    const mq = window.matchMedia("(pointer: coarse)");
    // Is this really a phone or tablet? (iPads call themselves a Mac, but a Mac with a touch screen is an iPad)
    const ua = navigator.userAgent;
    const phoneOrTablet =
      /Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    const update = () => setIsTouch(forced || (mq.matches && phoneOrTablet));
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);
  const [handheldBoot, setHandheldBoot] = useState(false);
  // TURN YOUR PHONE: a one-time card the first time you start a game with the phone upright. It goes away when you turn the
  // phone, or tap PLAY UPRIGHT, and never comes back (remembered on the phone). After that only the small text hint shows.
  const [turnSeen, setTurnSeen] = useState(true);
  useEffect(() => {
    try {
      if (!localStorage.getItem("pinkmane-turn-seen")) setTurnSeen(false);
    } catch {}
  }, []);
  const seeTurn = () => {
    setTurnSeen(true);
    try {
      localStorage.setItem("pinkmane-turn-seen", "1");
    } catch {}
  };
  useEffect(() => {
    if (turnSeen) return;
    const mq = window.matchMedia("(orientation: landscape)");
    const on = () => {
      if (mq.matches && playing) seeTurn(); // they turned it: lesson learned
    };
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, [turnSeen, playing]);
  // "CONTROL W THESE!" arrows pointing at the key legend, for 5 seconds after Pinkmane Void starts
  const [keyTip, setKeyTip] = useState(false);
  // START SCREEN: the iPod shows LOADING..., then the trippy PINKMANE picture with CLICK TO START.
  // "entered" turns true when you click (or shoot) that picture, or press ENTER / SPACE / OK / play.
  // Only then does the music start and the music video show up.
  const [entered, setEntered] = useState(false);
  const enteredRef = useRef(false);
  // true once LOADING... is done and the picture shows
  const [bootArt, setBootArt] = useState(false);
  const bootArtRef = useRef(false);
  useEffect(() => {
    const t = setTimeout(() => {
      bootArtRef.current = true;
      setBootArt(true);
    }, 1600);
    return () => clearTimeout(t);
  }, []);
  const startSongRef = useRef<() => void>(() => {}); // starts your music (set up further down, where the music player is made)
  const enter = () => {
    if (enteredRef.current || !bootArtRef.current) return; // (still LOADING...: wait for the picture)
    enteredRef.current = true;
    setEntered(true);
    startSongRef.current();
    // came back from a full-screen game (like PINK RUSH) with its GAME MENU: open the game list straight away
    try {
      if (sessionStorage.getItem("pinkmane-open-games") === "1") {
        sessionStorage.removeItem("pinkmane-open-games");
        setMenu("games");
        setSelected(0);
      }
    } catch {}
  };
  // Which background mode is picked (0, 1 or 2), remembered for next visit
  const [bgMode, setBgMode] = useState(0);
  // The background that's actually SHOWING. When you pick a new MODE, the old background stays until the new picture has
  // finished loading, so the backup picture (the TOPSHELF cover) never flashes up in between.
  const [shownBg, setShownBg] = useState(0);
  // Same thing for the handheld (PSP) view (0-3), remembered separately
  const [hhBgMode, setHhBgMode] = useState(0);
  const [shownHhBg, setShownHhBg] = useState(0); // (the same, for the handheld's MODE buttons)

  // Load every MODE picture right when the page opens, so switching modes is instant even the first time
  useEffect(() => {
    for (const m of [...BG_MODES, ...HH_BG_MODES]) {
      const im = new window.Image();
      im.src = m.sources[0];
    }
  }, []);
  // A new MODE was picked: show it once its picture is ready (or straight away if it doesn't exist, then the backup is right)
  useEffect(() => {
    let gone = false;
    const im = new window.Image();
    const done = () => {
      if (!gone) setShownBg(bgMode);
    };
    im.onload = done;
    im.onerror = done;
    im.src = BG_MODES[bgMode].sources[0];
    if (im.complete) done();
    return () => {
      gone = true;
    };
  }, [bgMode]);
  useEffect(() => {
    let gone = false;
    const im = new window.Image();
    const done = () => {
      if (!gone) setShownHhBg(hhBgMode);
    };
    im.onload = done;
    im.onerror = done;
    im.src = HH_BG_MODES[hhBgMode].sources[0];
    if (im.complete) done();
    return () => {
      gone = true;
    };
  }, [hhBgMode]);

  // TWITCH MODE: only shows on your own computer (localhost), never on the real site.
  // Rate the songs people send you while you play: MIX and OVERALL VIBE from 0 to 100, and a replay-able tick.
  const [twitchMode, setTwitchMode] = useState(false);
  const [twMix, setTwMix] = useState(0);
  const [twVibe, setTwVibe] = useState(0);
  const [twReplay, setTwReplay] = useState(false);
  useEffect(() => {
    const h = window.location.hostname;
    setTwitchMode(h === "localhost" || h === "127.0.0.1" || h === "[::1]" || /^(192\.168\.|10\.)/.test(h));
  }, []);

  // Glitch flicker on menu change
  const [glitch, setGlitch] = useState(false);
  const isFirstRender = useRef(true);

  const songRef = useRef<HTMLAudioElement | null>(null);
  const pendingBeatRef = useRef<string | null>(null); // a beat that was just unlocked: play it
  // VOLUME ON iPHONES: an iPhone ignores a song's own volume setting (it's always full), so the slider did nothing there.
  // Once the music runs through the sound engine (see hookUpBass), the slider turns this volume knob instead.
  const volGainRef = useRef<GainNode | null>(null);
  const volumeRef = useRef(0.5);
  const volumeLockedRef = useRef(false); // true = this browser ignores the song's own volume (iPhone / iPad)
  const mutedRef = useRef(false); // the mute button (kept here too, so the sound engine and the games always know it)
  // THE ONE PLACE THE MUSIC'S LOUDNESS IS SET (the slider and the mute button both come here).
  // Once the music runs through the sound engine, its volume knob does it (the only thing an iPhone listens to) and the
  // song itself stays at full; before that, the song's own volume does it. Muting also mutes the song itself, and a
  // game's level song (PINKMANE VOID) is told too.
  // PINKMANE'S RADIO (you came from PINKMANE WORLD): the world's song plays instead, so the iPod's own music stays quiet
  const worldRadioRef = useRef(false);
  const applyLoudness = () => {
    const audio = songRef.current, knob = volGainRef.current;
    const vol = volumeRef.current, muted = mutedRef.current || worldRadioRef.current;
    if (audio) {
      audio.muted = muted;
      audio.volume = knob ? 1 : vol;
    }
    if (knob) knob.gain.value = muted ? 0 : vol;
    window.dispatchEvent(new CustomEvent("pinkmane-level-control", { detail: { volume: muted ? 0 : vol, muted } }));
  };
  // The whole page; the beat clock writes the beat values onto it
  const mainRef = useRef<HTMLElement>(null);
  // The beat numbers, shared with the liquid background
  const beatRef = useRef<BeatState>({ kick: 0, sway: 0, bass: 0, quake: QUAKE_DEFAULT / 10, live: false });
  // BASS QUAKE level (0-10) from the slider, and when it was last moved (for a test shake)
  const [quake, setQuake] = useState(QUAKE_DEFAULT);
  const quakeRef = useRef(QUAKE_DEFAULT);
  const quakeTestRef = useRef(-10000);
  const scrollSoundRef = useRef<HTMLAudioElement | null>(null);
  const selectSoundRef = useRef<HTMLAudioElement | null>(null);
  const hasStartedSong = useRef(false);

  const wheelRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const lastAngle = useRef<number | null>(null);
  const rotationAccum = useRef(0);

  const menus = {
    // (phones: PINKMANE WORLD isn't on the main menu, the small screen only fits 4 rows; it's the first game under Games)
    // (and it's only there at all while the world is open: worldOpen)
    main: isTouch || !worldOpen ? ["Music", "Socials", "Merch", "Games"] : ["Music", "Pinkmane World", "Socials", "Merch", "Games"],
    music: ["SoundCloud", "Spotify", "YouTube", "Apple Music", "Bandcamp", "Back"],
    socials: ["Instagram", "Twitch", "Drop Alerts", "Releases", "Back"],
    releases: [...RELEASES.map((r) => r.name), "Back"],
    // Games: the main game first, the rest live one step deeper in Mini Games
    // Games: shown on the PSP as a list with previews (see PICKER_GAMES)
    games: [...MAIN_GAMES.map((g) => g.name), MINI_ROW, "Back"],
    // Mini Games: the same kind of list, one step deeper
    minigames: [...MINI_GAMES.map((g) => g.name), "Back"],
  };

  const items = menus[menu as keyof typeof menus];

  // Which part of a long menu is visible (keeps the selected row on screen)
  // (phones show PHONE_ROWS rows at a time, computers VISIBLE_ROWS)
  const [visibleRows, setVisibleRows] = useState(VISIBLE_ROWS);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 480px)");
    const update = () => setVisibleRows(mq.matches ? PHONE_ROWS : VISIBLE_ROWS);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);
  const listStart = Math.max(0, Math.min(selected - 2, items.length - visibleRows));
  const visibleItems = items.slice(listStart, listStart + visibleRows);

  // The small label next to a menu row (null = no label)
  const rowTag = (item: string) => {
    if (item === "Pinkmane Void") return "[ MAIN GAME ]";
    if (menu === "games" && item !== "Back") return "[mini game]";
    return null;
  };

  const loadAndPlay = (i: number) => {
    const audio = songRef.current;
    if (!audio) return;
    const list = tracksRef.current;
    const idx = (i + list.length) % list.length;
    trace("song", `#${idx} ${list[idx].file}`);
    trackRef.current = idx;
    setTrackIndex(idx);
    audio.src = list[idx].file;
    if (!enteredRef.current) return; // (start screen still showing: load it, don't play yet)
    audio
      .play()
      .then(() => {
        hasStartedSong.current = true;
      })
      .catch(() => {});
  };

  // A beat was just unlocked with the daily reward: it's in the song list now, so play it
  useEffect(() => {
    const file = pendingBeatRef.current;
    if (!file || inVoid) return;
    pendingBeatRef.current = null;
    const i = tracksRef.current.findIndex((t) => t.file === file);
    if (i >= 0) loadAndPlay(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlockedBeats]);

  // A snippet was just unlocked by beating a target score: it's in the song list now (also inside the games), so play it
  const pendingSnipRef = useRef<string | null>(null);
  useEffect(() => {
    const file = pendingSnipRef.current;
    if (!file) return;
    pendingSnipRef.current = null;
    if (gameSongRef.current) return; // a level's own song is playing: leave it, the snippet is in the list for later
    const i = tracksRef.current.findIndex((t) => t.file === file);
    if (i >= 0) loadAndPlay(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlockedSnips]);

  // Opening or leaving a game swaps the song list (menus: your songs and beats taking turns, games: only the beats).
  // The first GAME_KEEP songs are in both lists, so they just keep playing. Anything else that's on isn't in the new list:
  // go to the first song of the new list (and keep it paused if the music was paused).
  useEffect(() => {
    if (trackRef.current < GAME_KEEP) return;
    const audio = songRef.current;
    // the song that's on is in the new list too (an unlocked snippet or beat): keep it playing, just at its new place
    const at = audio ? tracksRef.current.findIndex((t) => audio.src.endsWith(t.file)) : -1;
    if (at >= 0) {
      trackRef.current = at;
      setTrackIndex(at);
      return;
    }
    if (audio && !audio.paused) {
      loadAndPlay(0);
    } else {
      trackRef.current = 0;
      setTrackIndex(0);
      if (audio) audio.src = TRACKS[0].file;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inVoid]);

  // Sends a music button press to the game (when a level song is playing)
  const gameMusic = (cmd: "next" | "prev" | "toggle") => {
    if (!gameSongRef.current) return false;
    window.dispatchEvent(new CustomEvent("pinkmane-level-control", { detail: cmd }));
    return true;
  };

  const nextTrack = () => {
    if (!enteredRef.current) return enter(); // start screen: skipping a song = go in
    if (gameMusic("next")) return;
    loadAndPlay(trackRef.current + 1);
  };

  const prevTrack = () => {
    if (!enteredRef.current) return enter(); // start screen: skipping a song = go in
    if (gameMusic("prev")) return;
    const audio = songRef.current;
    // Like a real iPod: restart the song if it's been playing a few seconds
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    loadAndPlay(trackRef.current - 1);
  };

  const togglePlay = () => {
    if (!enteredRef.current) return enter(); // start screen: play = go in (that starts the music)
    if (gameMusic("toggle")) return;
    const audio = songRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio
        .play()
        .then(() => {
          hasStartedSong.current = true;
        })
        .catch(() => {});
    } else {
      audio.pause();
    }
  };

  // Pinkmane Void asks the page to pause your music while the secret Stutters track plays, then resume it
  const pausedForGameRef = useRef(false);
  // true from the game's "pause" until its "resume" (a level with its own songs, the secret track...):
  // your music must not start by itself during that time
  const gameHoldRef = useRef(false);
  useEffect(() => {
    const onGameMusic = (e: Event) => {
      const audio = songRef.current;
      const what = (e as CustomEvent<string>).detail;
      if (what === "pause") {
        gameHoldRef.current = true;
        if (audio && !audio.paused) {
          audio.pause();
          pausedForGameRef.current = true;
        }
      } else if (what === "resume") {
        gameHoldRef.current = false;
        if (audio && pausedForGameRef.current) {
          audio
            .play()
            .then(() => {
              hasStartedSong.current = true;
            })
            .catch(() => {});
        }
        pausedForGameRef.current = false;
      }
    };
    window.addEventListener("pinkmane-music", onGameMusic);
    return () => window.removeEventListener("pinkmane-music", onGameMusic);
  }, []);

  // The game tells us which level song is on (or null when none): shown on the ticker + handheld
  useEffect(() => {
    const onLevelSong = (e: Event) => {
      const song = (e as CustomEvent<GameSong | null>).detail;
      const wasOff = !gameSongRef.current;
      gameSongRef.current = song;
      setGameSong(song);
      // a new level song started (or the level just began): show its name in the purple box for 3.5s
      if (!song) gameSongShownRef.current = null;
      else if (!song.paused && song.title !== gameSongShownRef.current) {
        gameSongShownRef.current = song.title;
        showOsd({ kind: "text", value: 0, text: `♪ ${song.title}` }, 3500);
      }
      // first time a level song shows up: give it your volume
      if (song && wasOff) {
        window.dispatchEvent(new CustomEvent("pinkmane-level-control", { detail: { volume: mutedRef.current ? 0 : volumeRef.current, muted: mutedRef.current } }));
      }
    };
    window.addEventListener("pinkmane-level-song", onLevelSong);
    return () => window.removeEventListener("pinkmane-level-song", onLevelSong);
  }, []);

  const playScrollSound = () => {
    if (scrollSoundRef.current) {
      scrollSoundRef.current.currentTime = 0;
      scrollSoundRef.current.play().catch(() => {});
    }
  };

  const playSelectSound = () => {
    if (selectSoundRef.current) {
      selectSoundRef.current.currentTime = 0;
      selectSoundRef.current.play().catch(() => {});
    }
  };

  const goUp = () => {
    if (playing || exiting) return;
    playScrollSound();
    setSelected((prev) => (prev === 0 ? items.length - 1 : prev - 1));
  };

  const goDown = () => {
    if (playing || exiting) return;
    playScrollSound();
    setSelected((prev) => (prev + 1) % items.length);
  };

  // After a game: back to the list it came from (the big games or MINI GAMES), on the game you just played
  const backToGameList = () => {
    const mini = MINI_GAMES.findIndex((g) => g.id === activeGame);
    if (mini >= 0) {
      setMenu("minigames");
      setSelected(mini);
    } else {
      setMenu("games");
      setSelected(Math.max(0, MAIN_GAMES.findIndex((g) => g.id === activeGame)));
    }
  };

  const goBack = () => {
    if (exiting) return; // already powering off
    playSelectSound();
    trace("goBack", `playing=${playing} menu=${menu}`);
    if (playing) {
      setPlaying(false);
      // back to the PSP game list, on the game you just played
      backToGameList();
      return;
    }
    // Games lives on the main menu; Releases lives inside Socials
    if (menu === "games") {
      setMenu("main");
      setSelected(menus.main.indexOf("Games"));
      return;
    }
    // Mini Games lives inside Games, on its own row
    if (menu === "minigames") {
      setMenu("games");
      setSelected(MAIN_GAMES.length);
      return;
    }
    if (menu === "releases") {
      setMenu("socials");
      setSelected(2);
      return;
    }
    setMenu("main");
    setSelected(0);
  };

  const navigateToShop = () => {
    if (exiting) return; // already on the way, don't start a second trip
    playSelectSound();
    setExiting(true);
    setTimeout(() => {
      router.push("/shop");
    }, 3000);
  };

  // pick = which row to open (when a row is tapped on a phone). Without it: the highlighted row.
  const selectItem = (pick?: unknown) => {
    if (exiting) return; // powering off: ignore presses
    if (!enteredRef.current) return enter(); // start screen: OK / ENTER = go in
    // Inside the game, OK means jump
    if (playing) {
      setJumpSignal((n) => n + 1);
      return;
    }

    const item = items[typeof pick === "number" ? pick : selected];

    if (menu === "main" && item === "Merch") {
      navigateToShop();
      return;
    }
    if (menu === "main" && item === "Pinkmane World") {
      playSelectSound();
      router.push("/games/pink-world");
      return;
    }

    playSelectSound();

    if (menu === "main") {
      if (item === "Music") {
        setMenu("music");
        setSelected(0);
      }
      if (item === "Socials") {
        setMenu("socials");
        setSelected(0);
      }
      if (item === "Games") {
        setMenu("games");
        setSelected(0);
      }
    }

    if (menu === "music") {
      if (item === "Spotify") {
        window.open(
          "https://open.spotify.com/artist/1fH0OQSGa851zXYDKeWvnb?si=Q4FugsHUSbup63vp4j0XEA",
          "_blank"
        );
      }
      if (item === "YouTube") {
        window.open("https://www.youtube.com/@PINKMANEEE", "_blank");
      }
      if (item === "SoundCloud") {
        window.open("https://soundcloud.com/pinkmanee", "_blank");
      }
      if (item === "Apple Music") {
        window.open(
          "https://music.apple.com/us/artist/pinkmane/1879203655",
          "_blank"
        );
      }
      if (item === "Bandcamp") {
        window.open("https://pinkmane.bandcamp.com/", "_blank");
      }
      if (item === "Back") goBack();
    }

    if (menu === "socials") {
      if (item === "Instagram") {
        window.open("https://www.instagram.com/pinkmanee/", "_blank");
      }
      if (item === "Twitch") {
        window.open("https://www.twitch.tv/pinkmanee", "_blank");
      }
      if (item === "Drop Alerts") setDropOpen(true);
      if (item === "Releases") {
        setMenu("releases");
        setSelected(0);
      }
      if (item === "Back") goBack();
    }

    if (menu === "releases") {
      const release = RELEASES.find((r) => r.name === item);
      if (release) window.open(release.link, "_blank");
      if (item === "Back") goBack();
    }

    if (menu === "games" || menu === "minigames") {
      if (item === MINI_ROW) {
        setMenu("minigames");
        setSelected(0);
        return;
      }
      const game = PICKER_GAMES.find((g) => g.name === item);
      // a game with its own page (PINK KART): go there
      if (game?.link) {
        window.location.href = game.link;
        return;
      }
      if (game) {
        spinRef.current = 0;
        setActiveGame(game.id);
        setPlaying(true);
      }
      if (item === "Back") goBack();
    }
  };

  // ---------- PHONES: the iPod screen itself works by touch ----------
  // Tap a menu row = open it (the same as highlighting it and pressing OK).
  // Swipe up / down on the screen = move through the menu (the same as turning the wheel).
  // Only on touch screens; on a computer the screen doesn't react to clicks, like before.
  const SWIPE_STEP = 24; // how far your finger has to slide to move one row (bigger = slower)
  const swipeRef = useRef({ y: 0, acc: 0, moved: false, on: false });
  const swipeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    swipeRef.current = { y: e.clientY, acc: 0, moved: false, on: true };
  };
  const swipeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const sw = swipeRef.current;
    if (!sw.on) return;
    sw.acc += e.clientY - sw.y;
    sw.y = e.clientY;
    while (sw.acc <= -SWIPE_STEP) {
      goDown(); // finger slides up = further down the menu
      sw.acc += SWIPE_STEP;
      sw.moved = true;
    }
    while (sw.acc >= SWIPE_STEP) {
      goUp();
      sw.acc -= SWIPE_STEP;
      sw.moved = true;
    }
  };
  const swipeEnd = () => {
    swipeRef.current.on = false;
  };
  const tapRow = (index: number) => {
    if (swipeRef.current.moved) return; // that was a swipe, not a tap
    setSelected(index);
    selectItem(index);
  };

  const toggleMute = () => {
    setVolTipFade(true); // they found it: hide the volume tip
    mutedRef.current = !mutedRef.current;
    setIsMuted(mutedRef.current);
    applyLoudness();
  };

  // The iPod screen: LOADING..., then the trippy picture (CLICK TO START), then the menu after the first click
  useEffect(() => {
    if (!entered || !bootArt) return;
    const fadeTimer = setTimeout(() => setBootFadeOut(true), 60);
    const removeTimer = setTimeout(() => setShowBoot(false), 500);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, [entered, bootArt]);

  // Show the volume tip once the boot screen is gone, then fade it out after VOLUME_TIP_SECONDS
  useEffect(() => {
    if (showBoot) return;
    setVolTip(true);
    const fade = setTimeout(() => setVolTipFade(true), VOLUME_TIP_SECONDS * 1000);
    return () => clearTimeout(fade);
  }, [showBoot]);

  // Fully remove it once it has faded
  useEffect(() => {
    if (!volTipFade) return;
    const t = setTimeout(() => setVolTip(false), 500);
    return () => clearTimeout(t);
  }, [volTipFade]);

  // Glitch flicker whenever the menu screen changes
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setGlitch(true);
    const t = setTimeout(() => setGlitch(false), 120);
    return () => clearTimeout(t);
  }, [menu, playing]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore keys while someone is typing their name for the scoreboard
      const target = e.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.tagName === "TEXTAREA" ||
          (target.tagName === "INPUT" && (target as HTMLInputElement).type !== "range"));
      if (typing) return;

      // Enter / Space / arrows always control the iPod, never a focused button or the slider
      if (["Enter", " ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        if (target && target !== document.body) target.blur();
      }

      // start screen: SPACE goes in too (ENTER does it through selectItem)
      if (!enteredRef.current && e.key === " ") {
        enter();
        return;
      }
      // In the game, Space and Arrow Up also jump
      if (playing && (e.key === " " || (e.key === "ArrowUp" && (activeGame === "pinkrun" || activeGame === "bird")))) {
        e.preventDefault();
        setJumpSignal((n) => n + 1);
        return;
      }
      // In Pink Snake the arrow keys steer (the game handles them itself)
      if (
        playing &&
        (activeGame === "rush" || activeGame === "snake" || activeGame === "hex" || activeGame === "maze" || activeGame === "super" || activeGame === "jungle" || activeGame === "hell" || activeGame === "jet" || activeGame === "ninja" || activeGame === "kong" || activeGame === "bomber" || activeGame === "vortex") &&
        e.key.startsWith("Arrow")
      )
        return;

      // Left / right arrows skip songs
      if (e.key === "ArrowLeft") {
        prevTrack();
        return;
      }
      if (e.key === "ArrowRight") {
        nextTrack();
        return;
      }
      if (e.key === "ArrowUp") goUp();
      if (e.key === "ArrowDown") goDown();
      // W / S move up and down in the menus too (in the games they do their own thing)
      if (!playing && (e.key === "w" || e.key === "W")) goUp();
      if (!playing && (e.key === "s" || e.key === "S")) goDown();
      if (e.key === "Enter") selectItem();
      if (e.key === "Backspace") {
        trace("key", `Backspace trusted=${e.isTrusted}`); // trusted=false means the game sent it (its HOME choice), not a real key
        goBack();
      }
    };

    const handleWheel = (e: WheelEvent) => {
      // In Pink Hell the game uses the mouse wheel itself (switch weapon)
      if (playing && activeGame === "hell") return;
      // (Pink Jetpack and Weed Ninja have nothing to spin)
      if (playing && (activeGame === "jet" || activeGame === "ninja" || activeGame === "kong" || activeGame === "bomber")) return;
      // In Pink Vortex the mouse wheel spins the paddle, in Pink Snake it turns the snake
      if (playing && activeGame === "vortex") {
        spinRef.current += e.deltaY > 0 ? 14 : -14;
        return;
      }
      if (playing && (activeGame === "snake" || activeGame === "maze" || activeGame === "jungle")) {
        spinRef.current += e.deltaY > 0 ? 45 : -45;
        return;
      }
      if (playing && activeGame === "super") {
        spinRef.current += e.deltaY > 0 ? 14 : -14;
        return;
      }
      if (playing && activeGame === "hex") {
        spinRef.current += e.deltaY > 0 ? 12 : -12;
        return;
      }
      if (e.deltaY > 0) goDown();
      if (e.deltaY < 0) goUp();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("wheel", handleWheel);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("wheel", handleWheel);
    };
  });

  useEffect(() => {
    const generated: Glyph[] = Array.from({ length: 14 }).map((_, i) => ({
      id: i,
      src: GLYPH_IMAGES[Math.floor(Math.random() * GLYPH_IMAGES.length)],
      left: Math.random() * 100,
      duration: 10 + Math.random() * 12,
      delay: Math.random() * 12,
      size: 26 + Math.random() * 28,
      wobble: 15 + Math.random() * 35,
    }));
    setGlyphs(generated);
  }, []);

  // BEAT CLOCK: about 60 times a second, reads exactly where the song is and turns that into
  // numbers the CSS uses to move things:
  //   --kick  jumps to 1 on every beat, then drops back to 0
  //   --hat   same, but twice per beat (8th notes)
  //   --sway  swings from 1 to -1 and back, landing on the beats (for side-to-side / up-down wiggles)
  //   bass    jumps up when the bass actually hits in the song (the browser listens to the low end),
  //           which makes the border around the screen shake
  // When the music is paused or muted, things breathe slowly instead.
  // BASS QUAKE always starts at QUAKE_DEFAULT (3) when the website opens, so nothing is loaded here

  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let prev = performance.now();
    let lastAudioTime = -1;
    let lastAudioAt = 0;
    let kick = 0;
    let hat = 0;
    let sway = 0;
    // Smoke puffs: --phase goes 0 -> 1 during each beat (0 = right on the beat)
    let smoke = 0;
    const shown: Record<string, string> = {};

    // Bass listener. It only switches on once the browser allows sound, so the music never goes quiet.
    // If anything about it fails, the background just trembles on the beat instead.
    let ctx: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let hookedTo: HTMLAudioElement | null = null;
    let hooking = false;
    let giveUp = false;
    let lastTry = -10000;
    let bass = 0;
    // The 808 detector. It watches the low end (25-400 Hz) and reacts when it CHANGES: a new note, a new attack,
    // a different pitch - so it catches every 808 on the piano roll, even when they run straight into each other
    // (the old way only reacted when the bass got louder, so it only caught the first 808 after a break).
    let spec = new Float32Array(0); // the low end right now (from the browser, in dB)
    let lastSpec = new Float32Array(0); // ... and a frame ago
    let fluxAvg = 0; // how much it usually changes (the last ~0.4 s)
    // A second, finer listener that checks there's really an 808 there: the deep sub (25-60 Hz) has to be louder than
    // the melody range (100-400 Hz). Parts with only melodies, piano, pads etc. have almost no deep sub, so no shake.
    let subAnalyser: AnalyserNode | null = null;
    let subSpec = new Float32Array(0);
    let lastFlux = 0;
    let lastHitAt = -1000;
    let hitsSeen = 0;
    let lastReport = 0;
    // Hits wait here until the moment you actually hear them (speakers lag behind a bit)
    const waiting: { at: number; strength: number }[] = [];
    const hookUpBass = async (audio: HTMLAudioElement) => {
      hooking = true;
      try {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) {
          giveUp = true;
          return;
        }
        // The browser only lets the sound engine start after the visitor clicked or pressed a key somewhere.
        // Before that, don't even try (trying too early could leave it stuck waiting forever).
        const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
        if (ua && !ua.hasBeenActive) {
          trace("bass-hook", "waiting for a click");
          return;
        }
        if (!ctx) ctx = new AC();
        // (never wait more than a second for it: if it doesn't start, it tries again in 2 seconds)
        if (ctx.state !== "running") await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 1000))]);
        if (ctx.state !== "running") trace("bass-hook", `sound engine ${ctx.state}`);
        // Browser isn't allowing sound yet: don't touch the song, try again in a bit
        if (ctx.state !== "running" || hookedTo) return;
        const source = ctx.createMediaElementSource(audio);
        // what you hear goes out through a volume knob (only turned on iPhones, where the song's own volume does nothing)
        const vol = ctx.createGain();
        source.connect(vol);
        vol.connect(ctx.destination);
        volGainRef.current = vol;
        // from now on this knob sets the loudness (and the song itself plays at full)
        vol.gain.value = mutedRef.current ? 0 : volumeRef.current;
        audio.volume = 1;
        // a side copy goes to the listener (it's never heard)
        const node = ctx.createAnalyser();
        node.fftSize = 2048;
        node.smoothingTimeConstant = 0;
        const silent = ctx.createGain();
        silent.gain.value = 0; // (the listener has to be plugged in to work, but this copy is silent)
        source.connect(node);
        node.connect(silent);
        const subNode = ctx.createAnalyser();
        subNode.fftSize = 4096;
        subNode.smoothingTimeConstant = 0;
        source.connect(subNode);
        subNode.connect(silent);
        silent.connect(ctx.destination);
        analyser = node;
        subAnalyser = subNode;
        subSpec = new Float32Array(subNode.frequencyBinCount);
        spec = new Float32Array(node.frequencyBinCount);
        lastSpec = new Float32Array(node.frequencyBinCount);
        hookedTo = audio;
        trace("bass-hook", "ok");
      } catch {
        trace("bass-hook", "failed");
        giveUp = true;
      } finally {
        hooking = false;
      }
    };

    // Is there an 808 right now? (deep sub louder than the melody range)
    const sub808 = () => {
      if (!subAnalyser || !ctx || !subSpec.length) return false;
      subAnalyser.getFloatFrequencyData(subSpec);
      const hz = ctx.sampleRate / subAnalyser.fftSize;
      const avg = (fromHz: number, toHz: number) => {
        const a = Math.max(1, Math.floor(fromHz / hz));
        const b = Math.min(subSpec.length - 1, Math.floor(toHz / hz));
        let s = 0;
        for (let i = a; i <= b; i++) s += Math.pow(10, subSpec[i] / 20);
        return s / Math.max(1, b - a + 1);
      };
      return avg(25, 60) > avg(100, 400);
    };

    // How much the low end (25-400 Hz: the 808's note + its distortion) changed since the last frame
    const bassChange = () => {
      if (!analyser || !ctx || !spec.length) return 0;
      analyser.getFloatFrequencyData(spec);
      const hz = ctx.sampleRate / analyser.fftSize;
      const lo = Math.max(1, Math.floor(25 / hz));
      const hi = Math.min(spec.length - 1, Math.floor(400 / hz));
      let change = 0;
      for (let i = lo; i <= hi; i++) {
        const v = Math.log1p(100 * Math.pow(10, spec[i] / 20)); // dB -> a squashed loudness
        const d = v - lastSpec[i];
        if (d > 0) change += d; // only what got louder counts (a note starting, not one fading out)
        lastSpec[i] = v;
      }
      return change;
    };
    const put = (name: string, value: string) => {
      if (phoneGameRef.current) return; // (the phone game is covering the iPod: nothing to redraw behind it)
      if (shown[name] !== value) {
        shown[name] = value;
        el.style.setProperty(name, value);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      const audio = songRef.current;
      const track = tracksRef.current[trackRef.current] ?? TRACKS[0];
      const secondsPerBeat = 60 / (track.bpm && track.bpm > 0 ? track.bpm : DEFAULT_BPM);
      put("--beat", `${secondsPerBeat.toFixed(4)}s`);

      const live = !!audio && !audio.paused && !audio.ended && !audio.muted && audio.readyState >= 2 && !calm.matches;

      // Switch the bass listener on (tries again every 2 seconds until the browser allows it)
      if (audio && !audio.paused && !giveUp && !hooking && hookedTo !== audio && now - lastTry > 2000) {
        lastTry = now;
        if (hookedTo) {
          giveUp = true; // the song player was swapped out; stick with the beat
        } else {
          void hookUpBass(audio);
        }
      }
      // Phones can pause the sound engine (e.g. after a call); wake it back up so the music keeps playing
      if (ctx && hookedTo && audio && !audio.paused && ctx.state !== "running" && now - lastTry > 1000) {
        lastTry = now;
        ctx.resume().catch(() => {});
      }
      if (live && audio) {
        // The browser only updates the song position every few milliseconds, so fill in the gaps smoothly
        if (audio.currentTime !== lastAudioTime) {
          lastAudioTime = audio.currentTime;
          lastAudioAt = now;
        }
        const t = lastAudioTime + ((now - lastAudioAt) / 1000) * audio.playbackRate - (track.offset ?? 0) - SYNC_NUDGE;
        const beats = t / secondsPerBeat;
        if (beats >= 0) {
          const phase = beats - Math.floor(beats); // 0 = right on the beat
          smoke = phase;
          const phase8 = beats * 2 - Math.floor(beats * 2);
          kick = Math.pow(1 - phase, 3);
          hat = Math.pow(1 - phase8, 4);
          sway = Math.cos(beats * Math.PI);
        } else {
          // Before the first beat (intro silence): hold still
          kick += (0 - kick) * Math.min(1, dt * 10);
          hat += (0 - hat) * Math.min(1, dt * 10);
          sway += (0 - sway) * Math.min(1, dt * 4);
        }
      } else if (calm.matches) {
        // Visitor asked their device for less motion: keep everything still
        kick = 0;
        hat = 0;
        sway = 0;
      } else {
        // Paused or muted: slow, gentle breathing
        const s = now / 1000;
        const breathe = (0.5 + 0.5 * Math.sin(s * 4.5)) * 0.35;
        kick += (breathe - kick) * Math.min(1, dt * 6);
        hat += (0 - hat) * Math.min(1, dt * 6);
        sway += (Math.sin(s * 2.2) * 0.6 - sway) * Math.min(1, dt * 4);
      }

      // 808 hits: the low end jumps way up compared to the last ~70 milliseconds = an 808 just hit
      const level10 = calm.matches ? 0 : quakeRef.current;
      if (calm.matches && now - lastReport > 8000) {
        lastReport = now;
        trace("bass", "OFF: this computer asks websites for less motion (animations are turned off in its settings)");
      }
      let hit = 0;
      if (live && level10 > 0) {
        if (analyser && ctx && hookedTo === audio) {
          // an 808 hit = the low end suddenly changes a lot more than it usually does
          const change = bassChange();
          fluxAvg += (change - fluxAvg) * Math.min(1, dt * 2.5);
          const ratio = change / Math.max(0.0001, fluxAvg);
          let strength = 0;
          if (change > 0.02 && ratio > 1.7 && change >= lastFlux && now - lastHitAt > 100 && sub808()) {
            strength = Math.min(1, Math.max(0.45, (ratio - 1.5) * 0.5));
            lastHitAt = now;
            hitsSeen++;
          }
          lastFlux = change;
          if (now - lastReport > 8000) {
            lastReport = now;
            trace("bass", `808s caught ${hitsSeen} in 8s · quake ${level10}`);
            hitsSeen = 0;
          }
          // Show it when it reaches your ears, not when the browser first sees it
          const lag = ((ctx.baseLatency || 0) + ((ctx as AudioContext & { outputLatency?: number }).outputLatency || 0) + SYNC_NUDGE) * 1000;
          if (strength > 0) waiting.push({ at: now + Math.min(400, Math.max(0, lag)), strength });
        } else {
          hit = kick * 0.6; // no bass listener: shake on the beat instead
        }
      } else {
        fluxAvg = 0;
        lastFlux = 0;
        waiting.length = 0;
      }
      while (waiting.length && waiting[0].at <= now) hit = Math.max(hit, waiting.shift()!.strength);
      // Moving the slider gives one test shake, even with the music paused
      if (now - quakeTestRef.current < 60) hit = 1;
      // kicks in on the hit, then settles quickly
      bass = Math.max(hit, bass * Math.exp(-dt * 8));
      if (bass < 0.01) bass = 0;

      put("--kick", kick.toFixed(3));
      put("--hat", hat.toFixed(3));
      put("--sway", sway.toFixed(3));
      // No music (or before the first beat): the smoke keeps drifting up slowly on its own
      if (!live || !audio || audio.currentTime - (track.offset ?? 0) - SYNC_NUDGE < 0) {
        smoke = calm.matches ? 0.4 : (smoke + dt * 0.5) % 1;
      }
      put("--phase", smoke.toFixed(3));
      put("--phase2", ((smoke + 0.5) % 1).toFixed(3));
      beatRef.current.kick = kick;
      beatRef.current.sway = sway;
      beatRef.current.bass = bass;
      beatRef.current.quake = level10 / 10;
      beatRef.current.live = live;
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    // iPHONES: the music runs through the phone's "sound engine", and the phone switches that engine off when you leave the
    // page for a moment (another app, the Control Centre, a screen recording, a call). It may only be switched back on from
    // a TOUCH. Before, the song then "played" without any sound: you saw the beat names and heard nothing. Now every touch
    // (and coming back to the page) wakes it up again.
    const wake = () => {
      if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});
    };
    const wakeEvents = ["pointerdown", "touchend", "click", "keydown"] as const;
    wakeEvents.forEach((ev) => window.addEventListener(ev, wake, true));
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("pageshow", wake);
    return () => {
      wakeEvents.forEach((ev) => window.removeEventListener(ev, wake, true));
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("pageshow", wake);
      cancelAnimationFrame(frame);
      ctx?.close().catch(() => {});
    };
  }, []);

  useEffect(() => {
    const audio = new Audio(TRACKS[0].file);
    let startVolume = 0.5;
    try {
      const saved = Number(localStorage.getItem("pinkmane-volume"));
      if (!Number.isNaN(saved) && saved >= 0 && saved <= 1 && localStorage.getItem("pinkmane-volume") !== null) {
        startVolume = saved;
      }
    } catch {}
    audio.volume = startVolume;
    setVolume(startVolume);
    volumeRef.current = startVolume;
    try {
      const probe = new Audio();
      probe.volume = 0.5;
      volumeLockedRef.current = probe.volume !== 0.5; // an iPhone keeps it at 1
    } catch {}
    const onEnded = () => {
      trace("song-ended", `#${trackRef.current}`);
      loadAndPlay(trackRef.current + 1);
    };
    const onPlay = () => setIsPaused(false);
    const onPause = () => setIsPaused(true);
    const onPlaying = () => {
      errorCountRef.current = 0;
    };
    // If a song file is missing, skip it (but don't loop forever)
    const onError = () => {
      if (errorCountRef.current < tracksRef.current.length) {
        trace("song-error", `#${trackRef.current}`);
        errorCountRef.current += 1;
        loadAndPlay(trackRef.current + 1);
      }
    };
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("error", onError);
    songRef.current = audio;

    // REMEMBER WHERE YOU WERE: the song you were on and how far in. Coming back continues from there (after CLICK TO START).
    try {
      const saved = JSON.parse(localStorage.getItem("pinkmane-song") || "null") as { file?: string; time?: number; v?: string } | null;
      const list = tracksRef.current; // your songs (plus any beats you unlocked)
      // (a song remembered from before the order last changed is forgotten: the site starts from the first beat)
      const i = saved?.file && saved.v === PLAYLIST_VERSION ? list.findIndex((t) => t.file === saved.file) : -1;
      const at = Math.max(0, Number(saved?.time) || 0);
      if (i > 0 || (i === 0 && at > 5)) {
        trackRef.current = i;
        setTrackIndex(i);
        audio.src = list[i].file;
        if (at > 3) {
          // jump to where you were once the song file knows its length (not if that was right at the end)
          const seek = () => {
            if (audio.duration && at < audio.duration - 5) audio.currentTime = at;
          };
          audio.addEventListener("loadedmetadata", seek, { once: true });
        }
      }
    } catch {}
    const saveSong = () => {
      try {
        const t = tracksRef.current[trackRef.current];
        if (!t || !songRef.current || !hasStartedSong.current) return;
        localStorage.setItem("pinkmane-song", JSON.stringify({ file: t.file, time: Math.floor(songRef.current.currentTime), v: PLAYLIST_VERSION }));
      } catch {}
    };
    const saveTimer = window.setInterval(saveSong, 5000);
    window.addEventListener("pagehide", saveSong);

    scrollSoundRef.current = new Audio("/sounds/scroll.mp3");
    selectSoundRef.current = new Audio("/sounds/select.mp3");

    const tryStartSong = () => {
      // (not while the game is holding your music off, e.g. in a level with its own songs)
      if (hasStartedSong.current || gameHoldRef.current || !songRef.current) return;
      songRef.current
        .play()
        .then(() => {
          hasStartedSong.current = true;
        })
        .catch(() => {});
    };

    startSongRef.current = tryStartSong; // the start screen calls this (see "enter")

    // (just in case the browser said no when you clicked the start screen: the next click / key starts it)
    const handleFirstInteraction = () => {
      if (!enteredRef.current) return;
      tryStartSong();
      if (hasStartedSong.current) {
        window.removeEventListener("click", handleFirstInteraction);
        window.removeEventListener("keydown", handleFirstInteraction);
        window.removeEventListener("touchstart", handleFirstInteraction);
      }
    };

    window.addEventListener("click", handleFirstInteraction);
    window.addEventListener("keydown", handleFirstInteraction);
    window.addEventListener("touchstart", handleFirstInteraction);

    return () => {
      window.removeEventListener("click", handleFirstInteraction);
      window.removeEventListener("keydown", handleFirstInteraction);
      window.removeEventListener("touchstart", handleFirstInteraction);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("error", onError);
      window.clearInterval(saveTimer);
      window.removeEventListener("pagehide", saveSong);
      saveSong();
      audio.pause();
    };
  }, []);

  const handleWheelPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!wheelRef.current) return;
    isDragging.current = true;
    rotationAccum.current = 0;
    const rect = wheelRef.current.getBoundingClientRect();
    lastAngle.current = getAngleFromCenter(e.clientX, e.clientY, rect);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleWheelPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current || !wheelRef.current || lastAngle.current === null)
      return;

    const rect = wheelRef.current.getBoundingClientRect();
    const angle = getAngleFromCenter(e.clientX, e.clientY, rect);
    const delta = normalizeAngleDelta(angle - lastAngle.current);
    lastAngle.current = angle;

    // In Pink Vortex / Pink Snake, turning the click wheel steers
    if (
      playing &&
      (activeGame === "vortex" ||
        activeGame === "snake" ||
        activeGame === "hex" ||
        activeGame === "maze" ||
        activeGame === "super" ||
        activeGame === "jungle" ||
        activeGame === "hell")
    ) {
      spinRef.current += delta;
      return;
    }
    rotationAccum.current += delta;

    const STEP = 26;

    while (rotationAccum.current > STEP) {
      goDown();
      rotationAccum.current -= STEP;
    }
    while (rotationAccum.current < -STEP) {
      goUp();
      rotationAccum.current += STEP;
    }
  };

  const handleWheelPointerUp = () => {
    isDragging.current = false;
    lastAngle.current = null;
    rotationAccum.current = 0;
  };

  const stopWheelDrag = (e: React.PointerEvent) => {
    e.stopPropagation();
  };

  // Clicking a button with the mouse shouldn't "focus" it,
  // otherwise pressing Enter later would press that button again
  const noFocus = (e: React.MouseEvent) => {
    e.preventDefault();
  };

  // FULL SCREEN for the PSP on computers: the PSP's screen (the game) fills your whole monitor. ESC or the button leaves it.
  const hhScreenRef = useRef<HTMLDivElement>(null);
  const toggleHhFull = async () => {
    const d = document as Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> | void };
    const el = hhScreenRef.current as (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void }) | null;
    try {
      if (d.fullscreenElement || d.webkitFullscreenElement) {
        if (d.exitFullscreen) await d.exitFullscreen();
        else await d.webkitExitFullscreen?.();
        return;
      }
      if (!el) return;
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: "hide" });
      else await el.webkitRequestFullscreen?.();
    } catch {}
  };

  // THE PAUSE BUTTON ON PHONES: these four games don't draw their own II button, so the page gives them one (it presses ESC).
  const phoneNeedsPause = !gamePicker && (activeGame === "super" || activeGame === "jungle" || activeGame === "hell" || activeGame === "jet");
  // NEXT SONG in a game's pause menu (PinkShop.ts askNextSong): skip to the next beat
  const nextSongRef = useRef<() => void>(() => {});
  useEffect(() => {
    const on = () => nextSongRef.current();
    window.addEventListener("pinkmane-next-song", on);
    return () => window.removeEventListener("pinkmane-next-song", on);
  }, []);
  // SIDEWAYS ONLY. Android phones can be told to stay sideways while a game is on (it needs full screen, which phones get
  // by themselves here). iPhones don't allow a website to do that: there the TURN YOUR PHONE card covers the game instead.
  // Turning the phone upright in the middle of a game pauses it under the card.
  useEffect(() => {
    if (!isTouch || !playing || gamePicker) return;
    const so = screen.orientation as (ScreenOrientation & { lock?: (o: string) => Promise<void>; unlock?: () => void }) | undefined;
    const lock = () => {
      try {
        so?.lock?.("landscape").catch(() => {});
      } catch {}
    };
    lock();
    document.addEventListener("fullscreenchange", lock);
    const mq = window.matchMedia("(orientation: portrait)");
    const onTurn = () => {
      if (mq.matches) tapKey("Escape"); // (ESC = pause, in every game: its pause menu is waiting when you turn back)
    };
    mq.addEventListener?.("change", onTurn);
    return () => {
      document.removeEventListener("fullscreenchange", lock);
      mq.removeEventListener?.("change", onTurn);
      try {
        so?.unlock?.();
      } catch {}
    };
  }, [isTouch, playing, gamePicker, activeGame]);

  // A PHONE HELD SIDEWAYS (also when the site is opened from the Home Screen, where it can't be locked upright):
  // the iPod is taller than the screen then and got cut in half. It's shrunk so the whole iPod always fits.
  useEffect(() => {
    if (!isTouch) return;
    const fit = () => {
      const el = document.querySelector<HTMLElement>(".ipod-col");
      if (!el) return;
      el.style.setProperty("zoom", "");
      const h = el.getBoundingClientRect().height;
      const room = window.innerHeight - 48; // (the page keeps 20 pixels free above and below)
      if (h > room && h > 0) el.style.setProperty("zoom", String(Math.max(0.3, room / h)));
    };
    fit();
    const timers: number[] = [window.setTimeout(fit, 600), window.setTimeout(fit, 2500)]; // (again once the pictures are in)
    const later = () => {
      fit();
      timers.push(window.setTimeout(fit, 250), window.setTimeout(fit, 700)); // (a phone takes a moment to finish turning)
    };
    window.addEventListener("resize", later);
    window.addEventListener("orientationchange", later);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("resize", later);
      window.removeEventListener("orientationchange", later);
    };
  }, [isTouch, handheld, playing]);

  // ENTERING A GAME ON THE PSP: the FULLSCREEN cube shines and blinks for a few seconds, so your eye lands on it.
  // PINK RUSH goes full screen by itself (it's drawn for a big screen). If the browser says no, the blinking button is right there.
  const [fsHint, setFsHint] = useState(false);
  useEffect(() => {
    if (!playing || arcadeMode) {
      setFsHint(false);
      return;
    }
    if (isTouch) {
      // PHONES + TABLETS: every game goes really full screen by itself, where the browser allows it (Android, iPad).
      // An iPhone's Safari never allows it: there the game still fills the page edge to edge.
      if (!document.fullscreenElement) {
        try {
          void document.documentElement.requestFullscreen?.({ navigationUI: "hide" })?.catch(() => {});
        } catch {}
      }
      return;
    }
    setFsHint(true);
    const t = window.setTimeout(() => setFsHint(false), FS_HINT_SECONDS * 1000);
    if (AUTO_FULLSCREEN.includes(activeGame) && !document.fullscreenElement) {
      const el = hhScreenRef.current;
      try {
        void el?.requestFullscreen?.({ navigationUI: "hide" })?.catch(() => {});
      } catch {}
    }
    return () => window.clearTimeout(t);
  }, [playing, activeGame, isTouch, arcadeMode]);

  const changeQuake = (value: number) => {
    const v = Math.max(0, Math.min(10, Math.round(value)));
    setQuake(v);
    quakeRef.current = v;
    quakeTestRef.current = performance.now(); // shake once so you can feel the new level
    try {
      localStorage.removeItem("pinkmane-quake"); // old saved level from before, not used any more
    } catch {}
  };

  const changeVolume = (value: number) => {
    setVolTipFade(true); // they found it: hide the volume tip
    setVolume(value);
    volumeRef.current = value;
    applyLoudness();
    try {
      localStorage.setItem("pinkmane-volume", String(value));
    } catch {}
  };

  // The game that's open right now (shown on the iPod, or on the handheld for Maze / Super)
  const gameElement = !playing ? null : (
activeGame === "rush" ? (
                <PinkRushGame fontFamily={pixelFont.style.fontFamily} />
              ) : activeGame === "bomber" ? (
                <BomberGame
                  actionSignal={jumpSignal}
                  fontFamily={pixelFont.style.fontFamily}
                  muted={isMuted}
                  touch={isTouch}
                />
              ) : activeGame === "kong" ? (
                <KongGame
                  actionSignal={jumpSignal}
                  fontFamily={pixelFont.style.fontFamily}
                  muted={isMuted}
                  touch={isTouch}
                />
              ) : activeGame === "ninja" ? (
                <NinjaGame
                  actionSignal={jumpSignal}
                  fontFamily={pixelFont.style.fontFamily}
                  muted={isMuted}
                  touch={isTouch}
                  beatRef={beatRef}
                />
              ) : activeGame === "hell" ? (
                <HellGame
                  actionSignal={jumpSignal}
                  spinRef={spinRef}
                  fontFamily={pixelFont.style.fontFamily}
                  muted={isMuted}
                />
              ) : activeGame === "jet" ? (
                <JetGame
                  actionSignal={jumpSignal}
                  fontFamily={pixelFont.style.fontFamily}
                  muted={isMuted}
                  touch={isTouch}
                  beatRef={beatRef}
                />
              ) : activeGame === "jungle" ? (
                <JungleGame
                  actionSignal={jumpSignal}
                  spinRef={spinRef}
                  fontFamily={pixelFont.style.fontFamily}
                  muted={isMuted}
                  touch={isTouch}
                  beatRef={beatRef}
                />
              ) : activeGame === "maze" ? (
                <MazeGame
                  actionSignal={jumpSignal}
                  spinRef={spinRef}
                  fontFamily={pixelFont.style.fontFamily}
                  muted={isMuted}
                />
              ) : activeGame === "super" ? (
                <SuperGame
                  actionSignal={jumpSignal}
                  spinRef={spinRef}
                  fontFamily={pixelFont.style.fontFamily}
                  muted={isMuted}
                  touchPad={isTouch}
                  beatRef={beatRef}
                />
              ) : activeGame === "hex" ? (
                <HexGame
                  actionSignal={jumpSignal}
                  spinRef={spinRef}
                  fontFamily={pixelFont.style.fontFamily}
                  muted={isMuted}
                  touch={isTouch}
                  beatRef={beatRef}
                />
              ) : activeGame === "bird" ? (
                <BirdGame
                  actionSignal={jumpSignal}
                  fontFamily={pixelFont.style.fontFamily}
                  muted={isMuted}
                  touch={isTouch}
                />
              ) : activeGame === "snake" ? (
                <SnakeGame
                  actionSignal={jumpSignal}
                  spinRef={spinRef}
                  fontFamily={pixelFont.style.fontFamily}
                  muted={isMuted}
                  touch={isTouch}
                />
              ) : activeGame === "vortex" ? (
                <VortexGame
                  actionSignal={jumpSignal}
                  spinRef={spinRef}
                  fontFamily={pixelFont.style.fontFamily}
                  muted={isMuted}
                  touch={isTouch}
                />
              ) : (
                <JumpGame
                  jumpSignal={jumpSignal}
                  fontFamily={pixelFont.style.fontFamily}
                  muted={isMuted}
                  theme="light"
                  touch={isTouch}
                />
              )
  );

  // What the PSP screen shows: the game list, or the game
  const screenElement = gamePicker ? (
    <GamePicker
      games={menu === "minigames" ? MINI_GAMES : MAIN_GAMES}
      miniRow={menu !== "minigames"}
      selected={selected}
      onHighlight={(i) => {
        playSelectSound();
        setSelected(i);
      }}
      onOpen={(i) => selectItem(i)}
      onStep={(dir) => (dir > 0 ? goDown() : goUp())}
    />
  ) : (
    gameElement
  );

  // Turning the handheld on: show the PINKMANE boot screen for a moment
  useEffect(() => {
    if (!handheld) return;
    setHandheldBoot(true);
    const t = setTimeout(() => setHandheldBoot(false), 1700);
    return () => clearTimeout(t);
  }, [handheld]);

  // Pinkmane Void: once the boot screen is gone, point at the keys for 5 seconds
  useEffect(() => {
    if (!hhGame || activeGame !== "super" || handheldBoot) {
      setKeyTip(false);
      return;
    }
    setKeyTip(true);
    const t = setTimeout(() => setKeyTip(false), 5000);
    return () => clearTimeout(t);
  }, [hhGame, activeGame, handheldBoot]);

  // Load the background mode picked last time
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem("pinkmane-bgmode"));
      // (straight to the saved one when the page opens, so it doesn't show MODE 1 first)
      if (saved >= 0 && saved < BG_MODES.length) {
        setBgMode(saved);
        setShownBg(saved);
      }
      const savedHh = Number(localStorage.getItem("pinkmane-hh-bgmode"));
      if (savedHh >= 0 && savedHh < HH_BG_MODES.length) {
        setHhBgMode(savedHh);
        setShownHhBg(savedHh);
      }
    } catch {}
  }, []);

  const pickBgMode = (i: number) => {
    playSelectSound();
    setBgMode(i);
    try {
      localStorage.setItem("pinkmane-bgmode", String(i));
    } catch {}
  };

  const pickHhBgMode = (i: number) => {
    playSelectSound();
    setHhBgMode(i);
    try {
      localStorage.setItem("pinkmane-hh-bgmode", String(i));
    } catch {}
  };

  // HOME on the handheld: leave the game and go all the way back to the main menu
  // HOME on the PSP: in a game = back to the game list (the previews), on the game you were playing.
  // Not in a game = the main menu.
  const goHome = () => {
    playSelectSound();
    trace("goHome", `playing=${playing}`);
    if (playing) {
      setPlaying(false);
      backToGameList();
      return;
    }
    setMenu("main");
    setSelected(0);
  };

  const stepVolume = (delta: number) => {
    changeVolume(Math.round(Math.max(0, Math.min(1, volume + delta)) * 20) / 20);
  };

  // The handheld's D-pad presses the same keys as a keyboard would
  const padKey = (key: string, type: "keydown" | "keyup") => {
    document.body.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true }));
  };
  // A quick press + release of one key (for the fire button)
  const tapKey = (key: string) => {
    padKey(key, "keydown");
    padKey(key, "keyup");
  };
  const padProps = (key: string) => ({
    // (the gun on computers lets these react straight away, because they hold a key down)
    "data-instant": "",
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      padKey(key, "keydown");
    },
    onPointerUp: () => padKey(key, "keyup"),
    onPointerCancel: () => padKey(key, "keyup"),
    onLostPointerCapture: () => padKey(key, "keyup"),
    onMouseDown: noFocus,
  });

  // Popup on the handheld screen when you change volume, mute or skip
  const [osd, setOsd] = useState<{ kind: "vol" | "text"; value: number; text: string } | null>(null);
  const osdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showOsd = (next: { kind: "vol" | "text"; value: number; text: string }, ms = 1300) => {
    setOsd(next);
    if (osdTimer.current) clearTimeout(osdTimer.current);
    osdTimer.current = setTimeout(() => setOsd(null), ms);
  };
  const hhVolume = (delta: number) => {
    const v = Math.round(Math.max(0, Math.min(1, volume + delta)) * 20) / 20;
    changeVolume(v);
    showOsd({ kind: "vol", value: v, text: "VOL" });
  };
  const hhMute = () => {
    showOsd({ kind: "text", value: 0, text: isMuted ? "SOUND ON" : "MUTED" });
    toggleMute();
  };
  const hhSong = (dir: 1 | -1) => {
    if (gameSongRef.current) {
      // a level song is on: skip that one (the new song's name pops up in the purple box by itself)
      gameMusic(dir > 0 ? "next" : "prev");
      return;
    }
    const list = tracksRef.current;
    const idx = (((trackRef.current + dir) % list.length) + list.length) % list.length;
    if (dir > 0) nextTrack();
    else prevTrack();
    showOsd({ kind: "text", value: 0, text: `♪ ${(list[dir > 0 ? idx : trackRef.current] ?? TRACKS[0]).title.toUpperCase()}` });
  };
  nextSongRef.current = () => hhSong(1);
  const hhPlay = () => {
    const paused = gameSongRef.current ? gameSongRef.current.paused : isPaused;
    showOsd({ kind: "text", value: 0, text: paused ? "PLAY" : "PAUSE" });
    togglePlay();
  };

  // The drawn analog stick: press and drag, it holds the arrow key in that direction
  const stickKey = useRef<string | null>(null);
  const stickMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    let key: string | null = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > r.width * 0.15) {
      key = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "ArrowRight" : "ArrowLeft") : dy > 0 ? "ArrowDown" : "ArrowUp";
    }
    if (key !== stickKey.current) {
      if (stickKey.current) padKey(stickKey.current, "keyup");
      if (key) padKey(key, "keydown");
      stickKey.current = key;
    }
  };
  const stickRelease = () => {
    if (stickKey.current) padKey(stickKey.current, "keyup");
    stickKey.current = null;
  };

  // ---------- PHONES + TABLETS: the big thumb buttons ----------
  // A tiny buzz when a button is pressed (Android phones; iPhones don't allow it)
  const buzz = () => {
    try {
      navigator.vibrate?.(8);
    } catch {}
  };
  // Left thumb. Pinkmane Void: two squares, left and right. Pink Maze: a round pad with all four directions.
  // Either way it holds the arrow key for the side your thumb is on, and you can slide across without lifting.
  const tpKey = useRef<string | null>(null);
  const tpSet = (key: string | null) => {
    if (key === tpKey.current) return;
    if (tpKey.current) padKey(tpKey.current, "keyup");
    if (key) {
      padKey(key, "keydown");
      buzz();
    }
    tpKey.current = key;
    setPadDir(key);
  };
  const tpMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    let key = tpKey.current; // in the little dead spot in the middle: keep going the way you were
    if (Math.max(Math.abs(dx), Math.abs(dy)) > r.width * 0.1) {
      const sideways = Math.abs(dx) >= Math.abs(dy);
      key = sideways ? (dx > 0 ? "ArrowRight" : "ArrowLeft") : dy > 0 ? "ArrowDown" : "ArrowUp";
    }
    tpSet(key);
  };
  // Leaving the game lets go of everything
  useEffect(() => {
    if (handheld) return;
    tpKey.current = null;
    setPadDir(null);
    setTpAOn(false);
    setTpBOn(false);
  }, [handheld]);
  // The two squares (Pinkmane Void): left half = walk left, right half = walk right
  const tpWalk = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    tpSet(e.clientX < r.left + r.width / 2 ? "ArrowLeft" : "ArrowRight");
  };
  // A: Pinkmane Void gets it straight away (jump the moment you touch, hold = fly). Pink Maze: start.
  const tpA = (down: boolean) => {
    setTpAOn(down);
    if (activeGame === "super") {
      window.dispatchEvent(new CustomEvent("pinkmane-pad", { detail: { btn: "a", down } }));
    } else if (down) {
      selectItem();
    }
    if (down) buzz();
  };
  // S (FIRE/DOWN): the same as the S / down arrow key (shoot, or go down into the Void when you're standing on a well)
  const tpB = (down: boolean) => {
    setTpBOn(down);
    padKey("ArrowDown", down ? "keydown" : "keyup");
    if (down) buzz();
  };

  // PINK RUSH + KONG BONG on phones: buttons that hold a key while your thumb is on it
  // (each one is its own button, so you can hold ▶ and tap JUMP at the same time: wall jumps)
  const [holdOn, setHoldOn] = useState<Record<string, boolean>>({});
  const holdProps = (key: string) => ({
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      padKey(key, "keydown");
      setHoldOn((h) => ({ ...h, [key]: true }));
      buzz();
    },
    onPointerUp: () => {
      padKey(key, "keyup");
      setHoldOn((h) => ({ ...h, [key]: false }));
    },
    onPointerCancel: () => {
      padKey(key, "keyup");
      setHoldOn((h) => ({ ...h, [key]: false }));
    },
    onLostPointerCapture: () => {
      padKey(key, "keyup");
      setHoldOn((h) => ({ ...h, [key]: false }));
    },
  });
  // Kong Bong jumps with OK (the same as tapping the screen)
  const [kongJumpOn, setKongJumpOn] = useState(false);
  useEffect(() => {
    if (!handheld) setHoldOn({});
  }, [handheld]);

  // While a game level plays its own song, the ticker and the play/pause buttons show that song
  const musicPaused = gameSong ? gameSong.paused : isPaused;
  const tickerSong = gameSong ? `${gameSong.artist} - ${gameSong.title}` : (tracks[trackIndex] ?? TRACKS[0]).title.toUpperCase();
  const tickerText = `${musicPaused ? "PAUSED" : "NOW PLAYING"}: ${tickerSong} ✦   `;

  return (
    <main
      ref={mainRef}
      style={{
        minHeight: "100dvh",
        width: "100%",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        position: "relative",
        overflow: "hidden",
        padding: "20px",
        boxSizing: "border-box",
        isolation: "isolate",
        // iPod screen colour for the picked background mode (used by the screen, loading bar and lights)
        "--screen": BG_MODES[bgMode].screen,
        "--screen-rgb": BG_MODES[bgMode].screenRgb,
        // glow colour of the handheld (PSP) for its picked background mode
        "--hh-glow": HH_BG_MODES[hhBgMode].glow,
        "--hh-glow-a": (HH_BG_MODES[hhBgMode] as { glowA?: number }).glowA ?? HH_GLOW_STRENGTH,
      } as React.CSSProperties}
    >
      <BackToWorld />
      <WorldRadio
        muted={isMuted}
        fontFamily={pixelFont.style.fontFamily}
        onActive={(live) => {
          if (worldRadioRef.current === live) return;
          worldRadioRef.current = live;
          applyLoudness();
        }}
      />
      {/* THE INTRO: code rain prints PINKMANE in glowing characters, then a vortex opens the site (once per visit) */}
      <AsciiIntro />
      {/* The background picture, on its own layer so it can wiggle and shake */}
      <div
        className="bg-shake"
        aria-hidden="true"
        style={{
          backgroundImage: BG_MODES[shownBg].sources.map((src) => `url('${src}')`).join(", "),
          backgroundPosition: `center ${BG_MODES[shownBg].focus * 100}%`,
        }}
      >
        <LiquidBg sources={BG_MODES[shownBg].sources} beat={beatRef} active={!handheld} focus={BG_MODES[shownBg].focus} />
      </div>

      {/* BASS QUAKE slider on the iPod view too (bottom left) */}
      {!handheld && (
        <div className={`quake quake-page ${pixelFont.className}`}>
          <span className="quake-dude quake-dude-trippy" aria-hidden="true" />
          <div className="quake-main">
            <label className="quake-title" htmlFor="quake-ipod">
              BASS QUAKE <span className="quake-num">{quake === 0 ? "OFF" : quake}</span>
            </label>
            <input
              id="quake-ipod"
              type="range"
              min={0}
              max={10}
              step={1}
              value={quake}
              aria-label="How hard the screen border shakes on the 808s"
              className="quake-slider"
              style={{ "--fill": `${quake * 10}%` } as React.CSSProperties}
              onChange={(e) => changeQuake(Number(e.target.value))}
              onPointerUp={(e) => e.currentTarget.blur()}
              onTouchEnd={(e) => e.currentTarget.blur()}
            />
          </div>
          <span className="quake-dude quake-dude-chill" aria-hidden="true" />
        </div>
      )}

      {/* SEO: "I'm a musician" label for Google (invisible) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(GAME_DATA) }}
      />

      {/* SEO: text and links for search engines and screen readers (visually hidden) */}
      <div className="sr-only">
        <h1>PINKMANE</h1>
        <p>
          PINKMANE is an independent artist, producer and coder who makes his own games. His main game is PINKMANE VOID,
          free to play right here, next to Pink Kart, Pink Rush, Pink Jungle, Pink Hell, Weed Ninja, Kong Bong, Pink Bomber
          and the mini games. The music is cloud rap and trap, made mostly with Serum 2. Releases include ENDER PEARLS and TOPSHELF.
          Stream PINKMANE on Spotify, YouTube, Apple Music and SoundCloud, get the music
          on Bandcamp, follow on Instagram and Twitch, and shop official merch.
        </p>
        <nav aria-label="PINKMANE links">
          <ul>
            {ARTIST_LINKS.map((link) => (
              <li key={link.url}>
                <a href={link.url} rel="me">
                  {link.label}
                </a>
              </li>
            ))}
            {RELEASES.map((r) => (
              <li key={r.name}>
                <a href={r.link}>{r.name} by PINKMANE</a>
              </li>
            ))}
            <li>
              <a href="/shop">PINKMANE merch shop</a>
            </li>
          </ul>
        </nav>
      </div>

      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          overflow: "hidden",
          zIndex: 0,
        }}
      >
        {glyphs.map((g) => (
          <img
            key={g.id}
            src={g.src}
            alt=""
            data-target
            data-points={g.size < 35 ? 20 : g.size < 45 ? 15 : 10}
            className="floating-glyph"
            style={
              {
                left: `${g.left}%`,
                width: `${g.size}px`,
                height: `${g.size}px`,
                animationDuration: `${g.duration}s`,
                animationDelay: `${g.delay}s`,
                "--wobble": `${g.wobble}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* iPod column: background mode buttons on top, the iPod, then the keys you can use */}
      <div className="ipod-col">
      <div className={`bg-modes ${pixelFont.className}`} role="group" aria-label="Background mode">
        {BG_MODES.map((m, i) => (
          <button
            key={m.label}
            className={`bg-mode-btn ${bgMode === i ? "bg-mode-on" : ""}`}
            onClick={() => pickBgMode(i)}
            onMouseDown={noFocus}
            aria-pressed={bgMode === i}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div
        className={`ipod-shell ${!playing && !musicPaused && !isMuted && !showBoot ? "beat-thump" : ""}`}
        style={{
          background: "#cfcfcf",
          width: "min(540px, 100%)",
          borderRadius: "40px",
          padding: "clamp(18px, 5vw, 40px)",
          position: "relative",
          zIndex: 1,
          boxSizing: "border-box",
        }}
      >
        <div className="top-controls">
          {volTip && (
            <div
              className={`${tipFont.className} vol-tip ${volTipFade ? "vol-tip-fade" : ""}`}
              aria-hidden="true"
            >
              {/* the long text on bigger screens, the short one on small phones */}
              <span className="vol-tip-text vol-tip-long">CONTROL VOLUME HERE!</span>
              <span className="vol-tip-text vol-tip-short">VOLUME HERE!</span>
              <TipArrow />
            </div>
          )}
          <BatteryIcon />
          <VuBars active={!isMuted && !musicPaused} />
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            aria-label="Music volume"
            className="volume-slider"
            onChange={(e) => changeVolume(Number(e.target.value))}
            // FINGERS: touch anywhere on the slider and drag (a phone's own slider only moves if you hit its tiny knob)
            onPointerDown={(e) => {
              if (e.pointerType === "mouse") return;
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              const r = e.currentTarget.getBoundingClientRect();
              changeVolume(Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 20) / 20);
            }}
            onPointerMove={(e) => {
              if (e.pointerType === "mouse" || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const r = e.currentTarget.getBoundingClientRect();
              changeVolume(Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 20) / 20);
            }}
            onPointerUp={(e) => e.currentTarget.blur()}
            onTouchEnd={(e) => e.currentTarget.blur()}
          />
          <button
            onClick={toggleMute}
            onMouseDown={noFocus}
            aria-label={isMuted ? "Unmute music" : "Mute music"}
            className="mute-btn"
          >
            <SpeakerIcon muted={isMuted} />
          </button>
        </div>

        <div
          className={pixelFont.className}
          data-gun-screen
          style={{
            background: "var(--screen, #d7efbc)",
            transition: "background 0.4s ease",
            aspectRatio: "540 / 420",
            borderRadius: "8px",
            overflow: "hidden",
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "column",
            position: "relative",
          }}
        >
          {/* CRT scanline + vignette overlay */}
          <div className="crt-overlay" />

          {/* Glitch flicker on menu change */}
          {glitch && <div className="glitch-flash" />}

          {(showBoot || exiting) && (
            <div
              className={`screen-overlay ${!exiting && bootArt ? "screen-overlay-art" : ""} ${
                bootFadeOut && !exiting ? "screen-overlay-fade" : ""
              }`}
              {...(!exiting && bootArt && !entered
                ? {
                    role: "button",
                    "aria-label": "Click to start",
                    onClick: (e: React.MouseEvent) => {
                      e.stopPropagation(); // (only go in, don't also press what's under it)
                      enter();
                    },
                  }
                : {})}
            >
              {exiting || !bootArt ? (
                <>
                  <div className="screen-overlay-label">{exiting ? "POWERING OFF" : "PINKMANE"}</div>
                  <div className="screen-overlay-loading">LOADING...</div>
                  <SegmentedBar duration={exiting ? 3 : 1.4} active />
                </>
              ) : (
                // START SCREEN: your trippy PINKMANE picture (/public/bg/mode4.jpg), wiggling like the background
                <>
                  <LiquidBg sources={["/bg/mode4.jpg"]} beat={beatRef} active={!handheld} focus={0.28} shake={false} />
                  <div className="screen-art-click">
                    <span className="screen-art-mouse">CLICK TO START</span>
                    <span className="screen-art-touch">TAP TO START</span>
                  </div>
                  <div className="screen-art-sound">SOUND ON</div>
                </>
              )}
            </div>
          )}

          <div
            style={{
              backgroundImage: "url('/banner.png')",
              backgroundSize: "cover",
              backgroundPosition: "center",
              padding: "clamp(14px, 4vw, 20px) 0",
              flexShrink: 0,
              position: "relative",
            }}
          >
            {/* the red LIVE while you're streaming on Twitch (a tap opens the stream) */}
            <LiveDot font={pixelFont.style.fontFamily} />
            <h2
              style={{
                textAlign: "center",
                margin: 0,
                fontSize: "clamp(13px, 4vw, 18px)",
                color: "#fff",
                textShadow: "2px 2px 0 rgba(0,0,0,0.6)",
              }}
            >
              {playing
                ? activeGame === "vortex"
                  ? "PINK VORTEX"
                  : activeGame === "snake"
                  ? "PINK SNAKE"
                  : activeGame === "bird"
                  ? "PINK BIRD"
                  : activeGame === "hex"
                  ? "PINK HEXAGON"
                  : activeGame === "maze"
                  ? "PINK MAZE"
                  : activeGame === "super"
                  ? "PINKMANE VOID"
                  : activeGame === "jungle"
                  ? "PINK JUNGLE"
                  : activeGame === "hell"
                  ? "PINK HELL"
                  : activeGame === "jet"
                  ? "PINK JETPACK"
                  : activeGame === "ninja"
                  ? "WEED NINJA"
                  : activeGame === "kong"
                  ? "KONG BONG"
                  : activeGame === "bomber"
                  ? "PINK BOMBER"
                  : "PINK RUN"
                : menu === "main"
                ? "PINKMANE"
                : menu.toUpperCase()}
            </h2>
          </div>

          {playing ? (
            <div
              style={{
                position: "relative",
                flex: 1,
                width: "100%",
                overflow: "hidden",
              }}
            >
              {handheld ? (
                <div className="hh-note">PLAYING ON THE PINKMANE HANDHELD</div>
              ) : (
                gameElement
              )}
            </div>
          ) : menu === "releases" && selected < RELEASES.length ? (
            <div
              onClick={() => window.open(RELEASES[selected].link, "_blank")}
              style={{
                position: "relative",
                flex: 1,
                width: "100%",
                cursor: "pointer",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backgroundImage: `url('${RELEASES[selected].cover}')`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  filter: "blur(20px) saturate(1.4) brightness(0.9)",
                  transform: "scale(1.2)",
                }}
              />
              <Image
                key={RELEASES[selected].cover}
                src={RELEASES[selected].cover}
                alt={RELEASES[selected].name}
                fill
                style={{ objectFit: "contain", zIndex: 1 }}
              />
            </div>
          ) : (
            <div
              // for screen readers: this is a list to pick from, and they hear which row is highlighted
              role="listbox"
              aria-label={`${menu === "main" ? "PINKMANE" : menu} menu`}
              aria-activedescendant={`ipod-row-${selected}`}
              onPointerDown={isTouch ? swipeStart : undefined}
              onPointerMove={isTouch ? swipeMove : undefined}
              onPointerUp={isTouch ? swipeEnd : undefined}
              onPointerCancel={isTouch ? swipeEnd : undefined}
              style={{
                padding: "clamp(14px, 4vw, 20px)",
                overflow: "hidden",
                flex: 1,
                position: "relative",
                // phones: a finger sliding on the menu moves through it instead of scrolling the page
                touchAction: isTouch ? "none" : undefined,
                // the rows share whatever height the screen has, so the last one can never fall off the bottom
                display: "flex",
                flexDirection: "column",
              }}
            >
              {visibleItems.map((item, i) => {
                const index = listStart + i;
                const isMane = item === "Pinkmane Void";
                return (
                <div
                  key={`${menu}-${index}`}
                  id={`ipod-row-${index}`}
                  role="option"
                  aria-selected={selected === index}
                  className={isMane ? "mane-highlight" : undefined}
                  data-shoot
                  onClick={() => tapRow(index)}
                  style={{
                    position: "relative",
                    // as tall as it used to be on a computer (44px); on a phone the rows shrink together to fit
                    flex: "1 1 0",
                    minHeight: 0,
                    maxHeight: "44px",
                    boxSizing: "border-box",
                    display: "flex",
                    alignItems: "center",
                    padding: "0 44px 0 10px",
                    fontSize: "clamp(10px, 3vw, 14px)",
                    lineHeight: "1.3",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    background: selected === index ? "black" : isMane ? "#d63cc8" : "transparent",
                    color: selected === index ? "white" : isMane ? "white" : "black",
                    fontWeight: isMane ? "bold" : "normal",
                    borderBottom:
                      i !== visibleItems.length - 1
                        ? selected === index || selected === index + 1
                          ? "1px solid transparent"
                          : "1px solid rgba(0,0,0,0.15)"
                        : "none",
                  }}
                >
                  {rowTag(item) ? (
                    <span style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: "10px", rowGap: "1px", minWidth: 0 }}>
                      <span style={{ whiteSpace: "nowrap" }}>
                        {selected === index ? "> " : ""}
                        {isMane ? "✦ " : ""}
                        {item}
                        {isMane ? " ✦" : ""}
                      </span>
                      {/* [ MAIN GAME ] for Pinkmane Void, [mini game] for all the others */}
                      <span style={{ fontSize: "0.55em", opacity: 0.85, whiteSpace: "nowrap" }}>
                        {rowTag(item)}
                      </span>
                    </span>
                  ) : (
                    <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>
                      {selected === index ? "> " : ""}
                      {isMane ? "✦ " : ""}
                      {item}
                      {isMane ? " ✦" : ""}
                    </span>
                  )}

                  {selected === index && ITEM_ICONS[item] && (
                    <img
                      key={ITEM_ICONS[item]}
                      src={ITEM_ICONS[item]}
                      alt=""
                      onError={(e) => {
                        const img = e.currentTarget;
                        // a browser that can't show .webp gets the old .gif, then a .png, then nothing
                        if (img.src.endsWith(".webp")) img.src = img.src.replace(/\.webp$/, ".gif");
                        else if (img.src.endsWith(".gif")) img.src = img.src.replace(/\.gif$/, ".png");
                        else img.style.display = "none";
                      }}
                      style={{
                        position: "absolute",
                        right: "10px",
                        top: "50%",
                        transform: "translateY(-50%)",
                        height: "70%",
                        maxHeight: "28px",
                        width: "auto",
                      }}
                    />
                  )}
                </div>
                );
              })}

              {/* Little scrollbar on the right when the menu is longer than the screen */}
              {items.length > visibleRows && (
                <div className="list-scroll">
                  <div
                    className="list-thumb"
                    style={{
                      height: `${(visibleRows / items.length) * 100}%`,
                      top: `${(listStart / items.length) * 100}%`,
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Now-playing ticker: click it to open that song on SoundCloud */}
          <a
            className="ticker-wrap"
            href={trackLink(tracks[trackIndex] ?? TRACKS[0])}
            target="_blank"
            rel="noopener noreferrer"
            onMouseDown={noFocus}
            onClick={(e) => e.currentTarget.blur()}
            aria-label={`Listen to ${(tracks[trackIndex] ?? TRACKS[0]).title} on SoundCloud`}
            title="Listen on SoundCloud"
          >
            <div
              className="ticker-track"
              style={{ animationDuration: `${Math.max(8, tickerText.length * 0.28)}s` }}
            >
              <span>{tickerText}</span>
              <span>{tickerText}</span>
            </div>
          </a>
        </div>

        <div
          style={{
            marginTop: "25px",
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            ref={wheelRef}
            className={`click-wheel ${!isMuted && !musicPaused ? "wheel-led-pulse" : ""}`}
            onPointerDown={handleWheelPointerDown}
            onPointerMove={handleWheelPointerMove}
            onPointerUp={handleWheelPointerUp}
            onPointerCancel={handleWheelPointerUp}
            style={{
              borderRadius: "50%",
              background: "#efefef",
              border: "8px solid gray",
              position: "relative",
              touchAction: "none",
            }}
          >
            <button
              onClick={goBack}
              onPointerDown={stopWheelDrag}
              onMouseDown={noFocus}
              style={{
                position: "absolute",
                top: "18px",
                left: "50%",
                transform: "translateX(-50%)",
                border: "none",
                background: "transparent",
                fontWeight: "bold",
                fontSize: "clamp(12px, 3.5vw, 16px)",
                color: "#333",
                cursor: "pointer",
              }}
            >
              MENU
            </button>

            <button
              onClick={prevTrack}
              onPointerDown={stopWheelDrag}
              onMouseDown={noFocus}
              aria-label="Previous song"
              style={{
                position: "absolute",
                left: "22px",
                top: "50%",
                transform: "translateY(-50%)",
                border: "none",
                background: "transparent",
                color: "#333",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
              }}
            >
              <PrevTrackIcon />
            </button>

            <button
              onClick={nextTrack}
              onPointerDown={stopWheelDrag}
              onMouseDown={noFocus}
              aria-label="Next song"
              style={{
                position: "absolute",
                right: "22px",
                top: "50%",
                transform: "translateY(-50%)",
                border: "none",
                background: "transparent",
                color: "#333",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
              }}
            >
              <NextTrackIcon />
            </button>

            <button
              onClick={togglePlay}
              onPointerDown={stopWheelDrag}
              onMouseDown={noFocus}
              aria-label={musicPaused ? "Play music" : "Pause music"}
              style={{
                position: "absolute",
                bottom: "15px",
                left: "50%",
                transform: "translateX(-50%)",
                border: "none",
                background: "transparent",
                color: "#333",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
              }}
            >
              {musicPaused ? <PlayIcon /> : <PauseIcon />}
            </button>

            <button
              onClick={selectItem}
              onPointerDown={stopWheelDrag}
              onMouseDown={noFocus}
              style={{
                width: "41%",
                height: "41%",
                borderRadius: "50%",
                border: "none",
                background: "#d8d8d8",
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                cursor: "pointer",
                fontWeight: "bold",
                fontSize: "clamp(11px, 3vw, 14px)",
              }}
            >
              OK
            </button>
          </div>
        </div>

        {/* Grey hint text on the iPod: only on phones/tablets now (computers get the white key legend instead) */}
        <div className={`${pixelFont.className} controls-hint`}>
          <span className="hint-touch">
            {playing
              ? activeGame === "maze"
                ? "swipe screen or turn wheel to steer · OK start"
                : activeGame === "super"
                ? "hold left/right side to walk · tap middle or OK to jump"
                : activeGame === "hex"
                ? "turn wheel or hold left/right side · OK start"
                : activeGame === "bird"
                ? "tap screen or OK to flap · tap speaker to mute"
                : activeGame === "snake"
                ? "swipe screen or turn wheel to steer · OK start"
                : activeGame === "vortex"
                ? "turn wheel or drag screen · OK launch · ◀▶ songs"
                : activeGame === "jungle"
                ? "swipe to change lane / jump / duck · tap to jump · PAUSE top left"
                : activeGame === "hell"
                ? "joystick = move · hold FIRE = shoot (auto aim) · PAUSE top left"
                : activeGame === "jet"
                ? "hold the screen to fly up · let go to fall · PAUSE top left"
                : activeGame === "ninja"
                ? "swipe through the nugs to chop them · don't cut the bombs · PAUSE top left"
                : activeGame === "kong"
                ? "pad = walk + climb · A = jump · PAUSE top left"
                : activeGame === "bomber"
                ? "pad = walk · A / tap = drop a bomb · PAUSE top left"
                : "tap screen or OK to jump · ◀▶ songs"
              : "swipe wheel to scroll · ◀▶ songs"}
          </span>
        </div>
      </div>

      {/* Keys you can use, drawn as white key outlines like under the handheld (only on computers: never on a phone or tablet) */}
      {!isTouch && (
      <div className={`hh-keys ipod-keys ${pixelFont.className}`}>
        {(!playing
          ? [
              [["↑", "↓", "W", "S"], "move"],
              [["ENTER"], "ok"],
              [["MOUSE WHEEL"], "scroll"],
              [["BACKSPACE"], "back"],
              [["←", "→"], "songs"],
            ]
          : activeGame === "hex"
          ? [
              [["←", "→", "A", "D"], "move"],
              [["SPACE"], "start"],
              [["M"], "mute"],
              [["BACKSPACE"], "exit"],
            ]
          : activeGame === "bird"
          ? [
              [["SPACE", "↑"], "flap"],
              [["M"], "mute"],
              [["BACKSPACE"], "exit"],
            ]
          : activeGame === "snake"
          ? [
              [["↑", "↓", "←", "→"], "steer"],
              [["SPACE"], "start"],
              [["BACKSPACE"], "exit"],
            ]
          : activeGame === "vortex"
          ? [
              [["MOUSE WHEEL", "↑", "↓"], "spin"],
              [["SPACE"], "launch"],
              [["BACKSPACE"], "exit"],
            ]
          : activeGame === "jungle"
          ? [
              [["←", "→"], "lane"],
              [["↑", "SPACE"], "jump"],
              [["↓"], "slide"],
              [["ESC"], "pause"],
              [["BACKSPACE"], "exit"],
            ]
          : [
              [["SPACE"], "jump"],
              [["←", "→"], "songs"],
              [["BACKSPACE"], "exit"],
            ]
        ).map(([keys, label]) => (
          <span className="hh-keygroup" key={label as string}>
            {(keys as string[]).map((k) => (
              <span className="hh-key" key={k}>
                {k}
              </span>
            ))}
            <span className="hh-keylabel">{label as string}</span>
          </span>
        ))}
      </div>
      )}
      </div>

      {/* PHONES + TABLETS: the game fills the screen, with big see-through thumb buttons on top */}
      {handheld && isTouch && (
        <div
          className={`tp-overlay ${pixelFont.className} tp-full ${gamePicker ? "tp-picking" : activeGame === "kong" ? "tp-kongbar" : ""}`} /* ON A PHONE EVERY GAME FILLS THE WHOLE SCREEN, always (it used to need the FULL button first) */
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* Background picture (still, to save battery) */}
          <div
            className="hh-bg"
            aria-hidden="true"
            style={{
              backgroundImage: HH_BG_MODES[hhBgMode].sources.map((src) => `url('${src}')`).join(", "),
              backgroundPosition: `center ${HH_BG_MODES[hhBgMode].focus * 100}%`,
            }}
          />

          {/* The game */}
          <div className="tp-screen">
            {screenElement}
            {handheldBoot && (
              <div className="screen-overlay">
                <div className="hh-boot-dude" />
                <div className="screen-overlay-label">PINKMANE</div>
                <div className="screen-overlay-loading">LOADING...</div>
                <SegmentedBar duration={1.4} active={handheldBoot} />
              </div>
            )}
            {osd && (
              <div className="hh-osd">
                <span>{osd.kind === "vol" ? `VOL ${Math.round(osd.value * 10)}` : osd.text}</span>
              </div>
            )}
            <div className="crt-overlay" />
          </div>

          {/* PHONES: ONE pause button (II), top right. It opens the game's own pause menu, the same one in every game:
              RESUME / RESTART / SHOP / NEXT SONG / GAME MENU. Most games draw that button themselves; the four that don't
              (Void, Jungle, Hell, Jetpack) get it from here. The game list has a small EXIT instead (back to the iPod). */}
          <div className="tp-corner tp-corner-r">
            {gamePicker ? (
              <button className="tp-small" onClick={goBack} aria-label="Back to the iPod">
                EXIT
              </button>
            ) : phoneNeedsPause ? (
              <button className="tp-small tp-menu-btn" onClick={() => tapKey("Escape")} aria-label="Pause">
                <span className="tp-pause-ico" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {/* Left thumb. Pink Jungle: nothing (you swipe). Pinkmane Void: two squares, walk left and walk right (slide between them without lifting).
              Pink Maze needs all four directions, so it keeps the round pad. */}
          {!gamePicker && (activeGame === "rush" || activeGame === "kong") ? (
            // Pink Rush + Kong Bong: two big arrows, walk left / walk right.
            // It's one pad that follows your thumb: slide from ◀ to ▶ without lifting and you turn round (for wall jumps).
            <div
              className="tp-walk tp-walk-big"
              role="group"
              aria-label="Walk left or right"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                tpWalk(e);
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) tpWalk(e);
              }}
              onPointerUp={() => tpSet(null)}
              onPointerCancel={() => tpSet(null)}
              onLostPointerCapture={() => tpSet(null)}
            >
              <span className={`tp-sq tp-sq-big ${padDir === "ArrowLeft" ? "tp-on" : ""}`} aria-label="Left">
                <DpadArrow dir="left" />
              </span>
              <span className={`tp-sq tp-sq-big ${padDir === "ArrowRight" ? "tp-on" : ""}`} aria-label="Right">
                <DpadArrow dir="right" />
              </span>
            </div>
          ) : gamePicker || activeGame === "jungle" || activeGame === "jet" || activeGame === "ninja" ? null : activeGame === "hell" ? (
            // Pink Hell: a pink joystick on the left, a big FIRE button + GUN on the right (components/HellPad.tsx)
            <HellPad onWeapon={() => tapKey("q")} />
          ) : activeGame === "bomber" ? (
            // Pink Bomber: the same pink joystick (walk) and a big BOMB button (components/HellPad.tsx)
            <BomberPad onDir={tpSet} onBomb={tpA} />
          ) : activeGame === "super" ? (
            <div
              className="tp-walk"
              role="group"
              aria-label="Walk left or right"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                tpWalk(e);
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) tpWalk(e);
              }}
              onPointerUp={() => tpSet(null)}
              onPointerCancel={() => tpSet(null)}
              onLostPointerCapture={() => tpSet(null)}
            >
              <span className={`tp-sq ${padDir === "ArrowLeft" ? "tp-on" : ""}`}>
                <DpadArrow dir="left" />
              </span>
              <span className={`tp-sq ${padDir === "ArrowRight" ? "tp-on" : ""}`}>
                <DpadArrow dir="right" />
              </span>
            </div>
          ) : (
            <div
              className="tp-dpad"
              role="group"
              aria-label="Direction pad"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                tpMove(e);
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) tpMove(e);
              }}
              onPointerUp={() => tpSet(null)}
              onPointerCancel={() => tpSet(null)}
              onLostPointerCapture={() => tpSet(null)}
            >
              {(["up", "down", "left", "right"] as const).map((d) => (
                <span key={d} className={`tp-arrow tp-arrow-${d} ${padDir === TP_KEYS[d] ? "tp-on" : ""}`}>
                  <DpadArrow dir={d} />
                </span>
              ))}
            </div>
          )}

          {/* Right thumb: A = jump (hold it to fly with the jetpack) / OK in the menus,
              S = shoot, or go down into the Void (the game's hints say PRESS S TO SHOOT, so the button says S) */}
          {!gamePicker && activeGame === "super" && (
            <button
              className={`tp-btn tp-b ${tpBOn ? "tp-on" : ""}`}
              aria-label="Shoot, or go down into the Void"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                tpB(true);
              }}
              onPointerUp={() => tpB(false)}
              onPointerCancel={() => tpB(false)}
              onLostPointerCapture={() => tpB(false)}
            >
              <span>S</span>
              <small>FIRE/DOWN</small>
            </button>
          )}
          {/* Pink Rush: JUMP (hold = higher) and DUCK (slide; in the air = stomp) */}
          {!gamePicker && activeGame === "rush" && (
            <>
              <button className={`tp-btn tp-b ${holdOn.ArrowDown ? "tp-on" : ""}`} aria-label="Duck" {...holdProps("ArrowDown")}>
                <span>▼</span>
                <small>DUCK</small>
              </button>
              {/* (JUMP = Space: it's also OK on the level map, the done card and the pause menu) */}
              <button className={`tp-btn tp-a ${holdOn[" "] ? "tp-on" : ""}`} aria-label="Jump" {...holdProps(" ")}>
                <span>▲</span>
                <small>JUMP</small>
              </button>
            </>
          )}
          {/* Kong Bong: JUMP, and ▲ ▼ for the ladders */}
          {!gamePicker && activeGame === "kong" && (
            <>
              <button className={`tp-btn tp-up ${holdOn.ArrowUp ? "tp-on" : ""}`} aria-label="Climb up" {...holdProps("ArrowUp")}>
                <span>▲</span>
              </button>
              <button className={`tp-btn tp-down ${holdOn.ArrowDown ? "tp-on" : ""}`} aria-label="Climb down" {...holdProps("ArrowDown")}>
                <span>▼</span>
              </button>
              <button
                className={`tp-btn tp-a ${kongJumpOn ? "tp-on" : ""}`}
                aria-label="Jump"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setKongJumpOn(true);
                  selectItem();
                  buzz();
                }}
                onPointerUp={() => setKongJumpOn(false)}
                onPointerCancel={() => setKongJumpOn(false)}
                onLostPointerCapture={() => setKongJumpOn(false)}
              >
                <span>A</span>
                <small>JUMP</small>
              </button>
            </>
          )}
          {/* Pink Jungle on phones has no thumb buttons: you swipe on the screen instead */}
          {!gamePicker && activeGame !== "jungle" && activeGame !== "hell" && activeGame !== "jet" && activeGame !== "ninja" && activeGame !== "rush" && activeGame !== "kong" && activeGame !== "bomber" && (
          <button
            className={`tp-btn tp-a ${tpAOn ? "tp-on" : ""}`}
            aria-label={activeGame === "super" ? "Jump" : "Start"}
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              tpA(true);
            }}
            onPointerUp={() => tpA(false)}
            onPointerCancel={() => tpA(false)}
            onLostPointerCapture={() => tpA(false)}
          >
            <span>A</span>
            <small>{activeGame === "super" ? "JUMP" : activeGame === "bird" ? "FLAP" : activeGame === "vortex" ? "LAUNCH" : "START"}</small>
          </button>
          )}

          <div className="tp-rotate">TURN YOUR PHONE SIDEWAYS FOR A BIGGER SCREEN</div>
          {/* THE GAMES ONLY PLAY SIDEWAYS. While the phone is upright in a game this card covers it (and the game is paused,
              if it can pause). Turn the phone and it's gone. A website can't turn an iPhone's screen by itself, so the card
              also says what to do if nothing happens (the rotation lock). */}
          {!gamePicker && (
            <div className="tp-turn" role="dialog" aria-label="Turn your phone sideways">
              <div className="tp-turn-phone" aria-hidden="true">
                <span />
              </div>
              <div className="tp-turn-title">TURN YOUR PHONE</div>
              <div className="tp-turn-sub">this game plays sideways</div>
              <div className="tp-turn-lock">
                NOTHING HAPPENS? YOUR ROTATION LOCK IS ON.
                <br />
                SWIPE DOWN FROM THE TOP RIGHT CORNER AND TAP THE PADLOCK
              </div>
              <button className="tp-small tp-turn-btn" onClick={goBack}>
                BACK TO THE GAMES
              </button>
            </div>
          )}
        </div>
      )}

      {/* The PINKMANE handheld: a wide screen for Pink Maze and Pinkmane Void */}
      {handheld && !isTouch && (
        <div className={`hh-overlay ${twitchMode ? "hh-twitch-on" : ""}`}>
          {/* Background picture: wiggles, and its border shakes on the 808s */}
          <div
            className="hh-bg"
            aria-hidden="true"
            style={{
              backgroundImage: HH_BG_MODES[shownHhBg].sources.map((src) => `url('${src}')`).join(", "),
              backgroundPosition: `center ${HH_BG_MODES[shownHhBg].focus * 100}%`,
            }}
          >
            <LiquidBg sources={HH_BG_MODES[shownHhBg].sources} beat={beatRef} active focus={HH_BG_MODES[shownHhBg].focus} />
          </div>

          {/* Flying PINKMANEs with jetpacks in the background, some going right, some going left */}
          <div className="hh-glyphs">
            {glyphs.slice(0, 8).map((g) => (
              <div
                key={`hh-${g.id}`}
                data-target
                data-points={g.size < 35 ? 20 : g.size < 45 ? 15 : 10}
                className={`hh-jet ${g.id % 2 === 1 ? "hh-jet-left" : ""}`}
                style={{
                  top: `${5 + g.left * 0.8}%`,
                  animationDuration: `${g.duration}s`,
                  animationDelay: `-${g.delay}s`,
                }}
              >
                <img
                  src={JET_DUDE_IMAGE}
                  alt=""
                  className="hh-jet-img"
                  draggable={false}
                  style={{ width: `${Math.round(g.size * 1.4)}px`, animationDuration: `${1.4 + (g.wobble % 10) / 10}s` }}
                />
              </div>
            ))}
          </div>

          {/* Background mode buttons for the handheld view */}
          <div className={`bg-modes hh-bg-modes ${pixelFont.className}`} role="group" aria-label="Background mode">
            {HH_BG_MODES.map((m, i) => (
              <button
                key={m.label}
                className={`bg-mode-btn ${hhBgMode === i ? "bg-mode-on" : ""}`}
                onClick={() => pickHhBgMode(i)}
                onMouseDown={noFocus}
                aria-pressed={hhBgMode === i}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* BASS QUAKE: how hard the screen border shakes on the 808s (above the handheld) */}
          <div className={`quake quake-top ${!playing && !isTouch && !fsc.isFullscreen ? "quake-fx" : ""} ${pixelFont.className}`}>
            <span className="quake-dude quake-dude-trippy" aria-hidden="true" />
            <div className="quake-main">
              <label className="quake-title" htmlFor="quake-hh">
                BASS QUAKE <span className="quake-num">{quake === 0 ? "OFF" : quake}</span>
              </label>
              <input
                id="quake-hh"
                type="range"
                min={0}
                max={10}
                step={1}
                value={quake}
                aria-label="How hard the screen border shakes on the 808s"
                className="quake-slider"
                style={{ "--fill": `${quake * 10}%` } as React.CSSProperties}
                onChange={(e) => changeQuake(Number(e.target.value))}
                onPointerUp={(e) => e.currentTarget.blur()}
                onTouchEnd={(e) => e.currentTarget.blur()}
              />
            </div>
            <span className="quake-dude quake-dude-chill" aria-hidden="true" />
          </div>

          <div className={`hh-device ${pixelFont.className}`}>
            {/* Your drawing */}
            <img src="/game/handheld.png" alt="" className="hh-art" draggable={false} />

            {/* The game, inside the screen you drew */}
            <div className="hh-screen" data-gun-screen style={hhBox(15, 4, 78, 33)} ref={hhScreenRef}>
              {/* (the game sits in its own box so it keeps its shape in FULL SCREEN) */}
              <div className="hh-game">{screenElement}</div>
              {fsc.isFullscreen && (
                <button className="hh-fs-exit" onClick={toggleHhFull} onMouseDown={noFocus} data-instant="">
                  EXIT FULL SCREEN (ESC)
                </button>
              )}
              {handheldBoot && (
                <div className="screen-overlay">
                  <div className="hh-boot-dude" />
                  <div className="screen-overlay-label">PINKMANE</div>
                  <div className="screen-overlay-loading">LOADING...</div>
                  <SegmentedBar duration={1.4} active={handheldBoot} />
                </div>
              )}
              {osd && (
                <div className="hh-osd">
                  {osd.kind === "vol" ? (
                    <>
                      <span>VOL</span>
                      <span className="hh-osd-bar">
                        {Array.from({ length: 10 }).map((_, i) => (
                          <span key={i} className={i < Math.round(osd.value * 10) ? "on" : ""} />
                        ))}
                      </span>
                    </>
                  ) : (
                    <span>{osd.text}</span>
                  )}
                </div>
              )}
              <div className="crt-overlay" />
            </div>

            {/* PINKMANE on the bottom edge */}
            <div className="hh-logo" style={hhBox(41.7, 35.82, 50.3, 36.38)}>
              <BrickWord text="PINKMANE" />
            </div>

            {/* Light that pulses to the beat while music plays */}
            <div className={`hh-led2 ${!musicPaused && !isMuted ? "hh-led-on" : ""}`} style={hhBox(2, 24, 2, 24)} />

            {/* Invisible buttons on top of the drawn ones */}
            <button className="hh-hit" style={hhBox(5, 9, 10, 13)} aria-label="Up" {...padProps("ArrowUp")} />
            <button className="hh-hit" style={hhBox(5, 16, 10, 21)} aria-label="Down" {...padProps("ArrowDown")} />
            <button className="hh-hit" style={hhBox(1, 12, 6, 17)} aria-label="Left" {...padProps("ArrowLeft")} />
            <button className="hh-hit" style={hhBox(9, 12, 14, 17)} aria-label="Right" {...padProps("ArrowRight")} />
            <button
              className="hh-hit hh-hit-round"
              style={hhBox(2, 23, 11, 31)}
              aria-label="Stick"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                stickMove(e);
              }}
              onPointerMove={(e) => {
                if (e.buttons || e.pointerType === "touch") stickMove(e);
              }}
              onPointerUp={stickRelease}
              onPointerCancel={stickRelease}
              onLostPointerCapture={stickRelease}
              onMouseDown={noFocus}
            />

            <button className="hh-hit hh-hit-round" style={hhBox(83, 8, 89, 13)} onClick={hhPlay} onMouseDown={noFocus} aria-label="Play or pause music" />
            <button
              className="hh-hit hh-hit-round"
              style={hhBox(79, 13, 85, 18)}
              onClick={() => (activeGame === "super" ? tapKey("f") : hhSong(1))}
              onMouseDown={noFocus}
              aria-label={activeGame === "super" ? "Fire" : "Next song"}
            />
            <button className="hh-hit hh-hit-round" style={hhBox(87, 13, 93, 18)} onClick={goBack} onMouseDown={noFocus} aria-label="Back" />
            <button className="hh-hit hh-hit-round" style={hhBox(83, 17, 89, 23)} onClick={selectItem} onMouseDown={noFocus} aria-label="A" />

            <button className="hh-hit" style={hhBox(4, 0, 13, 3)} onClick={() => hhSong(-1)} onMouseDown={noFocus} aria-label="Previous song" />
            <button className="hh-hit" style={hhBox(80, 0, 89, 3)} onClick={() => hhSong(1)} onMouseDown={noFocus} aria-label="Next song" />

            {/* bottom bar, left: little cube buttons HOME, FULLSCREEN, then the music volume - / +
                (they start just right of where the screen starts) */}
            <div className="hh-cubes" style={hhBox(15.6, 34, 41, 38)}>
              <button className="hh-cube" onClick={goHome} onMouseDown={noFocus} aria-label="Home">
                HOME
              </button>
              <button className={`hh-cube ${fsHint ? "pm-fs-hint" : ""}`} onClick={toggleHhFull} onMouseDown={noFocus} data-instant="" aria-label="Full screen">
                FULLSCREEN
              </button>
              <button className="hh-cube hh-cube-sq" onClick={() => hhVolume(-0.1)} onMouseDown={noFocus} aria-label="Volume down">
                -
              </button>
              <button className="hh-cube hh-cube-sq" onClick={() => hhVolume(0.1)} onMouseDown={noFocus} aria-label="Volume up">
                +
              </button>
            </div>
            <button className="hh-hit hh-bar" style={hhBox(60, 34, 63, 38)} onClick={() => hhSong(-1)} onMouseDown={noFocus} aria-label="Previous song">
              <PixelIcon name="prev" />
            </button>
            <button className="hh-hit hh-bar" style={hhBox(64, 34, 67, 38)} onClick={hhPlay} onMouseDown={noFocus} aria-label="Play or pause music">
              <PixelIcon name={musicPaused ? "play" : "pause"} />
            </button>
            <button className="hh-hit hh-bar" style={hhBox(68, 34, 72, 38)} onClick={() => hhSong(1)} onMouseDown={noFocus} aria-label="Next song">
              <PixelIcon name="next" />
            </button>
            <button className="hh-hit hh-bar" style={hhBox(73, 34, 78, 38)} onClick={hhMute} onMouseDown={noFocus} aria-label={isMuted ? "Unmute music" : "Mute music"}>
              <PixelIcon name={isMuted ? "muted" : "sound"} />
            </button>
          </div>

          {/* Phones held upright: big thumb controls under the device */}
          <div className="hh-portrait-pad">
            <div className="hh-dpad">
              <button className="hh-d hh-up" aria-label="Up" {...padProps("ArrowUp")}>
                <DpadArrow dir="up" />
              </button>
              <button className="hh-d hh-l" aria-label="Left" {...padProps("ArrowLeft")}>
                <DpadArrow dir="left" />
              </button>
              <div className="hh-d-center" />
              <button className="hh-d hh-r" aria-label="Right" {...padProps("ArrowRight")}>
                <DpadArrow dir="right" />
              </button>
              <button className="hh-d hh-down" aria-label="Down" {...padProps("ArrowDown")}>
                <DpadArrow dir="down" />
              </button>
            </div>
            <div className="hh-face">
              <button className="hh-btn hh-top" onClick={togglePlay} onMouseDown={noFocus} aria-label="Play or pause music">
                <span className="hh-btn-in">♪</span>
              </button>
              <button
                className="hh-btn hh-left-b"
                onClick={() => (activeGame === "super" ? tapKey("f") : nextTrack())}
                onMouseDown={noFocus}
                aria-label={activeGame === "super" ? "Fire" : "Next song"}
              >
                <span className="hh-btn-in">{activeGame === "super" ? "F" : "✦"}</span>
              </button>
              <button className="hh-btn hh-right-b hh-back" onClick={goBack} onMouseDown={noFocus} aria-label="Back">
                <span className="hh-btn-in">B</span>
              </button>
              <button className="hh-btn hh-bottom-b hh-ok" onClick={selectItem} onMouseDown={noFocus} aria-label="A">
                <span className="hh-btn-in">A</span>
              </button>
            </div>
          </div>

          {/* TWITCH MODE (localhost only): rate the song you're listening to */}
          {twitchMode && (
            <div className={`twitch-panel ${pixelFont.className}`}>
              <div className="twitch-slider">
                <label className="quake-title" htmlFor="tw-mix">
                  MIX <span className="quake-num">{twMix}%</span>
                </label>
                <input
                  id="tw-mix"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={twMix}
                  aria-label="Mix rating"
                  className="quake-slider"
                  style={{ "--fill": `${twMix}%` } as React.CSSProperties}
                  onChange={(e) => setTwMix(Number(e.target.value))}
                  onPointerUp={(e) => e.currentTarget.blur()}
                  onTouchEnd={(e) => e.currentTarget.blur()}
                />
              </div>
              <div className="twitch-slider">
                <label className="quake-title" htmlFor="tw-vibe">
                  OVERALL VIBE <span className="quake-num">{twVibe}%</span>
                </label>
                <input
                  id="tw-vibe"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={twVibe}
                  aria-label="Overall vibe rating"
                  className="quake-slider"
                  style={{ "--fill": `${twVibe}%` } as React.CSSProperties}
                  onChange={(e) => setTwVibe(Number(e.target.value))}
                  onPointerUp={(e) => e.currentTarget.blur()}
                  onTouchEnd={(e) => e.currentTarget.blur()}
                />
              </div>
              <div className="twitch-replay">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={twReplay}
                  className={`twitch-box ${twReplay ? "twitch-box-on" : ""}`}
                  onClick={() => setTwReplay((v) => !v)}
                  onMouseDown={noFocus}
                >
                  {twReplay ? "✔" : ""}
                </button>
                <span className="twitch-replay-text">REPLAY-ABLE?</span>
                {twReplay && <span className="twitch-verified">VERIFIED</span>}
              </div>
              <button
                type="button"
                className="twitch-reset"
                onClick={() => {
                  setTwMix(0);
                  setTwVibe(0);
                  setTwReplay(false);
                }}
                onMouseDown={noFocus}
              >
                NEXT SONG
              </button>
            </div>
          )}

          {/* Volume slider + what the buttons do */}
          {/* Keys you use, drawn as white key outlines (only on computers) */}
          <div className="hh-keys-wrap">
          {keyTip && (
            <div className={`key-tip ${pixelFont.className}`} aria-hidden="true">
              <span className="key-tip-text">CONTROL W THESE!</span>
              <span className="key-tip-arrows">
                <span>▼</span>
                <span>▼</span>
                <span>▼</span>
              </span>
            </div>
          )}
          <div className={`hh-keys ${pixelFont.className}`}>
            {(gamePicker
              ? [
                  [["↑", "↓", "W", "S"], "choose"],
                  [["ENTER"], "play"],
                  [["MOUSE"], "click"],
                  [["BACKSPACE"], "back"],
                ]
              : activeGame === "super"
              ? [
                  [["A", "D", "←", "→"], "walk"],
                  [["W", "↑", "SPACE"], "jump"],
                  [["S", "↓"], "shoot / enter"],
                  [["M"], "sounds"],
                  [["ESC"], "pause"],
                  [["BACKSPACE"], "menu"],
                ]
              : activeGame === "jungle"
              ? [
                  [["A", "D", "←", "→"], "lane"],
                  [["W", "↑", "SPACE"], "jump"],
                  [["S", "↓"], "slide"],
                  [["ESC"], "pause"],
                  [["BACKSPACE"], "menu"],
                ]
              : activeGame === "kong"
              ? [
                  [["←", "→"], "walk"],
                  [["↑", "↓"], "ladders"],
                  [["SPACE"], "jump"],
                  [["ESC", "P"], "pause"],
                  [["BACKSPACE"], "menu"],
                ]
              : activeGame === "bomber"
              ? [
                  [["←", "→", "↑", "↓"], "walk"],
                  [["SPACE"], "bomb"],
                  [["ESC", "P"], "pause"],
                  [["BACKSPACE"], "menu"],
                ]
              : activeGame === "ninja"
              ? [
                  [["MOUSE"], "hold + drag = slice"],
                  [["SPACE"], "start"],
                  [["←", "→"], "classic / zen"],
                  [["M", "-", "="], "sounds"],
                  [["ESC", "P"], "pause"],
                  [["BACKSPACE"], "menu"],
                ]
              : activeGame === "jet"
              ? [
                  [["SPACE", "W", "↑", "MOUSE"], "hold = fly"],
                  [["ESC"], "pause"],
                  [["BACKSPACE"], "menu"],
                ]
              : activeGame === "vortex"
              ? [
                  [["MOUSE WHEEL", "↑", "↓"], "spin"],
                  [["SPACE"], "launch"],
                  [["BACKSPACE"], "menu"],
                ]
              : activeGame === "snake"
              ? [
                  [["↑", "↓", "←", "→"], "steer"],
                  [["SPACE"], "start"],
                  [["BACKSPACE"], "menu"],
                ]
              : activeGame === "bird"
              ? [
                  [["SPACE", "↑"], "flap"],
                  [["M"], "mute"],
                  [["BACKSPACE"], "menu"],
                ]
              : activeGame === "hell"
              ? [
                  [["W", "A", "S", "D"], "move"],
                  [["MOUSE"], "aim"],
                  [["CLICK"], "shoot"],
                  [["1", "2", "Q"], "weapon"],
                  [["ESC"], "pause"],
                  [["BACKSPACE"], "menu"],
                ]
              : [
                  [["↑", "↓", "←", "→"], "move"],
                  [["SPACE"], "start"],
                  [["M"], "sounds"],
                  [["BACKSPACE"], "menu"],
                ]
            ).map(([keys, label]) => (
              <span className="hh-keygroup" key={label as string}>
                {(keys as string[]).map((k) => (
                  <span className="hh-key" key={k}>
                    {k}
                  </span>
                ))}
                <span className="hh-keylabel">{label as string}</span>
              </span>
            ))}
          </div>
          </div>

          <div className={`hh-hint ${pixelFont.className}`}>
            best played on a laptop with a keyboard ·{" "}
            {gamePicker
              ? "d-pad up/down = choose a game · bottom button = play · right button = back"
              : activeGame === "super"
              ? "d-pad / stick = walk · bottom button = jump · left button = fire · d-pad down = go into the Void · right button = back"
              : activeGame === "jungle"
              ? "d-pad left/right = change lane · up = jump · down = slide · bottom button = start / jump · right button = back"
              : activeGame === "ninja"
              ? "swipe through the nugs on the screen to chop them · don't cut the bombs · right button = back"
              : activeGame === "kong"
              ? "d-pad = walk + climb ladders · bottom button = jump · right button = back"
              : activeGame === "bomber"
              ? "d-pad = walk · bottom button = drop a bomb · right button = back"
              : activeGame === "jet"
              ? "hold d-pad up or hold the screen = fly up · let go = fall · bottom button = start · right button = back"
              : activeGame === "vortex"
              ? "d-pad up/down or drag the screen = spin · bottom button = launch · right button = back"
              : activeGame === "snake"
              ? "d-pad or swipe the screen = steer · bottom button = start · right button = back"
              : activeGame === "bird"
              ? "bottom button or tap the screen = flap · right button = back"
              : activeGame === "hell"
              ? "pink joystick = move · hold FIRE = shoot (it aims for you) · GUN = switch weapon · PAUSE + EXIT at the top"
              : "d-pad / stick = move · bottom button = start · right button = back · top button = play/pause"}
            <span className="hh-rotate"> · turn your phone sideways for a bigger screen</span>
          </div>
        </div>
      )}

      {showTrace && <TraceOverlay />}
      {/* (computers) a tiny hint: F11 makes the whole browser full screen */}
      {!isTouch && !arcadeMode && !fsc.isFullscreen && <div className={`fs-tip ${pixelFont.className}`}>F11 = FULL SCREEN (LAPTOP: FN + F11)</div>}
      {/* FULL SCREEN: a small corner button on the menus (phones + tablets), and the "how to" popup where the browser can't do it itself */}
      {isTouch && !handheld && fsc.show && (
        <FullscreenCornerButton onClick={fsc.toggle} isFullscreen={fsc.isFullscreen} className={pixelFont.className} />
      )}
      {fsc.helpOpen && <InstallHelp onClose={fsc.closeHelp} isIOS={fsc.isIOS} className={pixelFont.className} />}
      {/* ENDER PEARLS music video in a little TV left of the iPod, locked to the song (computers only) */}
      <TrackVideo
        videoId="4bEcW1DbpPI"
        link="https://youtu.be/4bEcW1DbpPI"
        title="ENDER PEARLS"
        songRef={songRef}
        show={entered && !playing && !handheld && !gameSong && tracks[trackIndex]?.title === "ender pearls"}
        fontFamily={pixelFont.style.fontFamily}
      />
      {/* THE GUN (computers only): the mouse is an aim, clicks are shots. Off inside the games and on phones. */}
      <GunCursor active={!playing && !isTouch && !fsc.isFullscreen && !dropOpen && !arcadeMode} muted={isMuted} font={pixelFont.style.fontFamily} />
      {/* DAILY REWARD: a card once a day, the first time you open the GAMES menu (never over the iPod itself) (components/DailyReward.tsx) */}
      <DailyReward
        show={entered && gamePicker}
        font={pixelFont.style.fontFamily}
        beats={[]}
        onBeat={(file) => {
          pendingBeatRef.current = file;
          setUnlockedBeats((b) => (b.includes(file) ? b : [...b, file]));
        }}
      />
      {/* UNRELEASED SNIPPETS: the message when a target score is beaten (or how close the run was) */}
      <SnippetToast
        font={pixelFont.style.fontFamily}
        onUnlock={(file) => {
          pendingSnipRef.current = file;
          setUnlockedSnips((s) => (s.includes(file) ? s : [...s, file]));
        }}
      />
      {/* GAME CONTROLLERS: in the menus and in every game (the buttons per game are in components/GamepadBridge.tsx) */}
      <GamepadBridge mode={playing ? activeGame : "menu"} ready={entered && !exiting} font={pixelFont.style.fontFamily} />
      {/* DROP ALERTS: the NOTIFY ME card */}
      <DropAlert open={dropOpen} onClose={() => setDropOpen(false)} font={pixelFont.style.fontFamily} />
      {/* the visit counter, bottom right (hidden while the handheld covers the screen) */}
      <VisitCounter font={pixelFont.style.fontFamily} hidden={handheld} />

      <style jsx global>{`
        html,
        body {
          overflow-x: hidden;
          margin: 0;
        }

        /* PHONES: holding a finger on a button used to pop up "Copy" and select its text.
           Nothing on the site can be selected any more (boxes you type in still work),
           no grey flash when you tap, and no zooming in by double-tapping. */
        main {
          -webkit-user-select: none;
          user-select: none;
          -webkit-touch-callout: none;
          -webkit-tap-highlight-color: transparent;
          touch-action: manipulation;
        }
        main input,
        main textarea {
          -webkit-user-select: text;
          user-select: text;
        }

        /* ---------- THE GAME LIST ON THE PSP (GamePicker) ----------
           Sizes use cqh / cqw = % of the PSP screen, so it looks the same on the drawn PSP and on phones */
        .gp {
          position: absolute;
          inset: 0;
          container-type: size;
          display: grid;
          grid-template-columns: 42% 1fr;
          gap: 3cqh;
          padding: 4cqh;
          box-sizing: border-box;
          background: radial-gradient(circle at 70% 30%, #3a1240 0%, #170a1e 60%, #0c0610 100%);
          color: #f3d7f0;
          font-family: inherit;
          touch-action: none;
          user-select: none;
          -webkit-user-select: none;
        }
        .gp-list {
          display: flex;
          flex-direction: column;
          gap: 1.6cqh;
          overflow: hidden;
          padding: 1cqh 0.5cqw;
        }
        .gp-row {
          flex: 0 0 auto;
          display: flex;
          align-items: center;
          gap: 2.4cqh;
          height: 13cqh;
          padding: 0 2.4cqh;
          border: 0.6cqh solid #4a1447;
          background: rgba(20, 8, 26, 0.85);
          color: #e6b8e0;
          font-family: inherit;
          font-size: 4.6cqh;
          text-align: left;
          cursor: pointer;
          box-shadow: 0.8cqh 0.8cqh 0 #000;
          transition: transform 0.08s;
        }
        .gp-row.gp-on {
          background: #d63cc8;
          border-color: #fff;
          color: #fff;
          text-shadow: 0.5cqh 0.5cqh 0 #4a1447;
          transform: translateX(1.5cqh);
        }
        /* PINKMANE WORLD row: a blue dotted line running around it */
        .gp-row.gp-world {
          --ants: #4fd8ff;
          border-color: transparent;
          background-color: rgba(10, 16, 40, 0.9);
          background-image: linear-gradient(90deg, var(--ants) 50%, transparent 50%), linear-gradient(90deg, var(--ants) 50%, transparent 50%),
            linear-gradient(0deg, var(--ants) 50%, transparent 50%), linear-gradient(0deg, var(--ants) 50%, transparent 50%);
          background-repeat: repeat-x, repeat-x, repeat-y, repeat-y;
          background-size: 3cqh 0.7cqh, 3cqh 0.7cqh, 0.7cqh 3cqh, 0.7cqh 3cqh;
          background-position: 0 0, 0 100%, 0 0, 100% 0;
          background-origin: border-box;
          color: #bdf0ff;
          animation: gpAnts 0.7s linear infinite;
        }
        .gp-row.gp-world.gp-on {
          --ants: #fff;
          background-color: #2a7fd6;
          color: #fff;
          text-shadow: 0.5cqh 0.5cqh 0 #0a2a55;
        }
        @keyframes gpAnts {
          to {
            background-position: 3cqh 0, -3cqh 100%, 0 -3cqh, 100% 3cqh;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .gp-row.gp-world {
            animation: none;
          }
        }
        .gp-icon {
          height: 8.5cqh;
          width: 8.5cqh;
          object-fit: contain;
          image-rendering: pixelated;
          flex: 0 0 auto;
        }
        .gp-name {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          min-width: 0;
        }
        /* the tags at the right end of a row: a flashing NEW, a green DAILY */
        .gp-badges {
          margin-left: auto;
          display: flex;
          gap: 1.2cqh;
          flex: 0 0 auto;
        }
        .gp-badge {
          font-size: 2.7cqh;
          line-height: 1;
          padding: 1.1cqh 1.3cqh;
          border: 0.5cqh solid #000;
          text-shadow: none;
          white-space: nowrap;
        }
        .gp-badge-daily {
          background: #7dff6a;
          color: #0b2a08;
        }
        .gp-badge-new {
          background: #ffd84a;
          color: #1a0822;
          animation: gpNewFlash 0.5s steps(2, jump-none) 10; /* flashes for the first 5 seconds after the list opens, then stays yellow */
        }
        @keyframes gpNewFlash {
          0%,
          100% {
            background: #ffd84a;
            color: #1a0822;
            box-shadow: 0 0 0 0 rgba(255, 216, 74, 0);
          }
          50% {
            background: #ffffff;
            color: #d63cc8;
            box-shadow: 0 0 1.6cqh 0.6cqh rgba(255, 216, 74, 0.85);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .gp-badge-new {
            animation: none;
          }
        }
        .gp-side {
          display: flex;
          flex-direction: column;
          gap: 2cqh;
          min-width: 0;
        }
        .gp-preview {
          flex: 0 0 auto;
          height: 56cqh;
          padding: 0;
          border: 0.8cqh solid #fff;
          background: #000;
          box-shadow: 0 0 0 0.6cqh #d63cc8, 1.2cqh 1.2cqh 0 #000;
          cursor: pointer;
          overflow: hidden;
        }
        .gp-preview img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          image-rendering: pixelated;
          display: block;
        }
        .gp-title {
          font-size: 5.4cqh;
          color: #fff;
          text-shadow: 0.6cqh 0.6cqh 0 #d63cc8;
          display: flex;
          align-items: center;
          gap: 2cqh;
        }
        .gp-tag {
          font-size: 3cqh;
          padding: 0.6cqh 1.2cqh;
          background: #4a1447;
          color: #ffb3f4;
          text-shadow: none;
        }
        .gp-blurb {
          font-size: 3.3cqh;
          line-height: 1.45;
          color: #e6b8e0;
        }
        .gp-how {
          font-size: 3.3cqh;
          color: #9df59a;
        }
        .gp-play {
          margin-top: auto;
          font-size: 3.4cqh;
          color: #fff;
          animation: gpBlink 1s steps(2, start) infinite;
        }
        .gp-back {
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 3cqh;
          height: 100%;
        }
        /* THE GAME LIST ON AN UPRIGHT PHONE: it used to sit in the small strip at the top (rows too thin to tap).
           Now it fills the whole screen: preview on top, the list under it with rows a thumb can hit. */
        @media (orientation: portrait) {
          .tp-picking .tp-screen {
            height: calc(100vh - max(6px, env(safe-area-inset-top)) - 40px);
            height: calc(100dvh - max(6px, env(safe-area-inset-top)) - 40px);
          }
          .tp-picking .gp {
            grid-template-columns: 1fr;
            grid-template-rows: auto minmax(0, 1fr);
            gap: 2.4vw;
            padding: 3vw 5vw max(3vw, env(safe-area-inset-bottom));
          }
          .tp-picking .gp-side {
            order: -1;
            gap: 1.2vw;
          }
          .tp-picking .gp-preview {
            height: 36vw;
            width: 76.8vw; /* (the same shape as the games) */
            margin: 0 auto;
            border-width: 0.5vw;
            box-shadow: 0 0 0 0.4vw #d63cc8, 0.8vw 0.8vw 0 #000;
          }
          .tp-picking .gp-title {
            font-size: 3.6vw;
            text-shadow: 0.4vw 0.4vw 0 #d63cc8;
            padding: 0;
            gap: 1.6vw;
          }
          .tp-picking .gp-tag {
            font-size: 2vw;
            padding: 0.5vw 1vw;
          }
          /* the words about a game always get the same room (3 lines + 2 lines), however long they are:
             the list under them never jumps, and a long text is cut instead of pushing things around */
          .tp-picking .gp-blurb {
            font-size: 2.3vw;
            line-height: 1.5;
            height: 10.4vw;
            min-height: 0;
            overflow: hidden;
          }
          .tp-picking .gp-how {
            font-size: 2.1vw;
            line-height: 1.5;
            height: 6.3vw;
            min-height: 0;
            overflow: hidden;
          }
          .tp-picking .gp-play {
            display: none;
          }
          .tp-picking .gp-list {
            gap: 1.4vw;
            padding: 0.8vw 1.2vw 0.8vw 0.4vw;
            min-height: 0;
          }
          .tp-picking .gp-row {
            height: 9.6vw;
            gap: 2.4vw;
            padding: 0 2.4vw;
            border-width: 0.5vw;
            font-size: 3.1vw;
            box-shadow: 0.6vw 0.6vw 0 #000;
          }
          .tp-picking .gp-row.gp-on {
            text-shadow: 0.3vw 0.3vw 0 #4a1447;
            transform: translateX(1vw);
          }
          .tp-picking .gp-row.gp-world {
            background-size: 2.4vw 0.5vw, 2.4vw 0.5vw, 0.5vw 2.4vw, 0.5vw 2.4vw;
          }
          .tp-picking .gp-icon {
            height: 6.6vw;
            width: 6.6vw;
          }
          .tp-picking .gp-badges {
            gap: 1vw;
          }
          .tp-picking .gp-badge {
            font-size: 1.9vw;
            padding: 0.8vw 1vw;
            border-width: 0.4vw;
          }
          .tp-picking .gp-back {
            gap: 2.4vw;
            height: auto;
          }
          .tp-picking .tp-rotate {
            display: none; /* (it sat on top of the game's name) */
          }
        }
        @keyframes gpBlink {
          to {
            visibility: hidden;
          }
        }

        /* ---------- PHONES + TABLETS: full-screen game with thumb buttons ----------
           Sideways: the game fills the screen, buttons sit see-through on top of its corners.
           Upright: the game is across the top, buttons underneath.
           Sizes you might want to change are marked SIZE. */
        .tp-overlay {
          position: fixed;
          inset: 0;
          z-index: 50;
          overflow: hidden;
          background: #000;
          touch-action: none;
          overscroll-behavior: none;
          animation: hhFadeIn 0.25s ease-out;
        }
        .tp-screen {
          position: absolute;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          /* as big as fits, leaving a thin strip each side for the small buttons */
          height: min(100vh, calc((100vw - 116px) * 30 / 64));
          height: min(100dvh, calc((100vw - 116px) * 30 / 64));
          width: min(calc(100vh * 64 / 30), calc(100vw - 116px));
          width: min(calc(100dvh * 64 / 30), calc(100vw - 116px));
          background: #242842;
          overflow: hidden;
        }
        /* FULL SCREEN on a sideways phone (or when it's opened from the Home Screen): the game fills the whole screen.
           Only ONE small button sits on it (top right): the menu with everything inside. */
        @media (orientation: landscape) {
          .tp-full .tp-screen {
            width: min(100vw, calc(100vh * 64 / 30));
            width: min(100vw, calc(100dvh * 64 / 30));
            height: min(100vh, calc(100vw * 30 / 64));
            height: min(100dvh, calc(100vw * 30 / 64));
          }
          /* KONG BONG: its thumb buttons used to lie on top of the little dude at the start. The game now ends a bit
             higher and the buttons live in their own bar underneath it. */
          /* (the bar is as tall as the buttons + the phone's home-bar space + a clear gap, so the buttons never touch the floor) */
          .tp-full.tp-kongbar {
            --kong-bar: calc(48px + max(5px, env(safe-area-inset-bottom)) + 10px);
          }
          .tp-full.tp-kongbar .tp-screen {
            top: 0;
            transform: translateX(-50%);
            height: calc(100vh - var(--kong-bar));
            height: calc(100dvh - var(--kong-bar));
            width: min(100vw, calc((100vh - var(--kong-bar)) * 64 / 30));
            width: min(100vw, calc((100dvh - var(--kong-bar)) * 64 / 30));
          }
          /* the strips left and right of the game: the level's own sky colours, edge to edge (not the page's trippy picture) */
          .tp-full.tp-kongbar::before {
            content: "";
            position: absolute;
            left: 0;
            right: 0;
            top: 0;
            height: calc(100vh - var(--kong-bar));
            height: calc(100dvh - var(--kong-bar));
            background: linear-gradient(to bottom, var(--kong-sky-top, #120818), var(--kong-sky-mid, #241030) 65%, var(--kong-sky-low, #3a1848));
          }
          .tp-kongbar .tp-walk {
            bottom: max(5px, env(safe-area-inset-bottom));
            gap: 8px;
          }
          .tp-kongbar .tp-sq-big {
            aspect-ratio: auto;
            width: 84px;
            height: 48px;
          }
          .tp-kongbar .tp-sq-big .hh-arrow {
            width: 26px;
            height: 26px;
          }
          .tp-kongbar .tp-a,
          .tp-kongbar .tp-up,
          .tp-kongbar .tp-down {
            aspect-ratio: auto;
            height: 48px;
            bottom: max(5px, env(safe-area-inset-bottom));
            border-radius: 10px;
          }
          .tp-kongbar .tp-a {
            width: 104px;
            flex-direction: row;
            gap: 8px;
          }
          .tp-kongbar .tp-down {
            width: 58px;
            right: calc(max(10px, env(safe-area-inset-right)) + 112px);
          }
          .tp-kongbar .tp-up {
            width: 58px;
            right: calc(max(10px, env(safe-area-inset-right)) + 178px);
          }
        }
        /* a phone-shaped screen (about twice as wide as tall): stretch the last few pixels so there are no bars at all */
        @media (orientation: landscape) and (min-aspect-ratio: 19/10) and (max-aspect-ratio: 23/10) {
          .tp-full:not(.tp-kongbar) .tp-screen {
            width: 100vw;
            height: 100vh;
            height: 100dvh;
          }
        }
        .tp-corner {
          position: absolute;
          top: max(6px, env(safe-area-inset-top));
          z-index: 3;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .tp-corner-l {
          left: max(6px, env(safe-area-inset-left));
        }
        .tp-corner-r {
          right: max(6px, env(safe-area-inset-right));
          align-items: flex-end;
        }
        .tp-small {
          min-width: 46px;
          height: 32px;
          padding: 0 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: inherit;
          font-size: 7px;
          color: #fff;
          background: rgba(17, 17, 17, 0.6);
          border: 2px solid rgba(255, 255, 255, 0.75);
          border-radius: 0;
          touch-action: manipulation;
        }
        .tp-small:active {
          background: #d63cc8;
        }
        /* THE TOP 10 BOX IS UP: no joystick / round pad / arrows lying on top of the names (the OK button stays: it closes the box) */
        .tp-overlay:has([data-scoreboard-open]) .hp-joy,
        .tp-overlay:has([data-scoreboard-open]) .tp-dpad,
        .tp-overlay:has([data-scoreboard-open]) .tp-walk,
        .tp-overlay:has([data-scoreboard-open]) .tp-up,
        .tp-overlay:has([data-scoreboard-open]) .tp-down,
        .tp-overlay:has([data-scoreboard-open]) .tp-b,
        .tp-overlay:has([data-scoreboard-open]) .hp-gun {
          display: none;
        }
        /* the one menu button (three little lines) */
        .tp-menu-btn {
          min-width: 34px;
          width: 34px;
          height: 26px;
          padding: 0;
          background: rgba(17, 17, 17, 0.5);
          border: 1px solid rgba(255, 255, 255, 0.7);
        }
        .tp-pause-ico {
          display: block;
          width: 4px;
          height: 12px;
          margin-left: -7px;
          background: #fff;
          box-shadow: 7px 0 0 #fff;
        }
        /* the menu itself */
        .tp-menu {
          position: absolute;
          inset: 0;
          z-index: 20;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(10, 4, 16, 0.95);
          touch-action: manipulation;
        }
        .tp-menu-box {
          display: grid;
          grid-template-columns: 1fr;
          gap: 6px;
          width: min(86vw, 250px);
          max-height: 96vh;
          max-height: 96dvh;
          overflow-y: auto;
        }
        .tp-menu-title {
          text-align: center;
          font-size: 12px;
          color: #ff8ff0;
          text-shadow: 2px 2px 0 #4a1447;
          margin-bottom: 4px;
        }
        .tp-menu-row {
          height: 34px;
          padding: 0 8px;
          font-family: inherit;
          font-size: 8px;
          color: #fff;
          background: #1c1030;
          border: 2px solid #6a4c8c;
          border-radius: 0;
          touch-action: manipulation;
        }
        .tp-menu-row:active {
          background: #d63cc8;
        }
        .tp-menu-main {
          background: #d63cc8;
          border-color: #fff;
        }
        .tp-menu-exit {
          border-color: #ff8a8a;
          color: #ffb0b0;
        }
        /* sideways there is little height: the rows go in two columns */
        @media (orientation: landscape) and (max-height: 520px) {
          .tp-menu-box {
            grid-template-columns: 1fr 1fr;
            width: min(90vw, 420px);
          }
          .tp-menu-title,
          .tp-menu-main {
            grid-column: 1 / -1;
          }
          .tp-menu-row {
            height: 32px;
          }
        }
        /* The round pad, bottom left */
        .tp-dpad {
          position: absolute;
          left: max(10px, env(safe-area-inset-left));
          bottom: max(12px, env(safe-area-inset-bottom));
          width: min(38vh, 144px); /* SIZE of the round pad (sideways) */
          aspect-ratio: 1;
          z-index: 3;
          border-radius: 50%;
          background: rgba(17, 17, 17, 0.32);
          border: 2px solid rgba(255, 255, 255, 0.55);
          touch-action: none;
        }
        .tp-arrow {
          position: absolute;
          width: 34%;
          height: 34%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: rgba(255, 255, 255, 0.85);
          pointer-events: none;
        }
        .tp-arrow-up {
          left: 33%;
          top: 3%;
        }
        .tp-arrow-down {
          left: 33%;
          bottom: 3%;
        }
        .tp-arrow-left {
          left: 3%;
          top: 33%;
        }
        .tp-arrow-right {
          right: 3%;
          top: 33%;
        }
        .tp-arrow .hh-arrow {
          width: 80%;
          height: 80%;
        }
        /* Pinkmane Void: two squares, bottom left */
        .tp-walk {
          position: absolute;
          left: max(10px, env(safe-area-inset-left));
          bottom: max(12px, env(safe-area-inset-bottom));
          z-index: 3;
          display: flex;
          gap: 8px;
          touch-action: none;
        }
        .tp-sq {
          width: min(22vh, 78px); /* SIZE of each square (sideways) */
          aspect-ratio: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          color: rgba(255, 255, 255, 0.9);
          background: rgba(17, 17, 17, 0.32);
          border: 2px solid rgba(255, 255, 255, 0.6);
          pointer-events: none;
        }
        .tp-sq .hh-arrow {
          width: 50%;
          height: 50%;
        }
        .tp-sq.tp-on {
          color: #fff;
          background: rgba(255, 143, 240, 0.9);
        }
        .tp-arrow.tp-on {
          color: #ff8ff0;
          opacity: 1;
        }
        /* A and B, bottom right */
        .tp-btn {
          position: absolute;
          z-index: 3;
          aspect-ratio: 1;
          padding: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          font-family: inherit;
          font-size: 16px;
          color: #fff;
          text-shadow: 2px 2px 0 rgba(0, 0, 0, 0.6);
          border: 2px solid rgba(255, 255, 255, 0.65);
          border-radius: 50%;
          touch-action: none;
        }
        .tp-btn small {
          font-size: 7px;
        }
        .tp-b small {
          font-size: 6px; /* FIRE/DOWN is a long word for a round button */
        }
        .tp-a {
          right: max(10px, env(safe-area-inset-right));
          bottom: max(12px, env(safe-area-inset-bottom));
          width: min(26vh, 96px); /* SIZE of the A button (sideways) */
          background: rgba(214, 60, 200, 0.45);
        }
        .tp-b {
          right: calc(max(10px, env(safe-area-inset-right)) + min(15vh, 56px));
          bottom: calc(max(12px, env(safe-area-inset-bottom)) + min(27vh, 100px));
          width: min(23vh, 84px); /* SIZE of the S (fire / down) button (sideways) */
          font-size: 13px;
          background: rgba(138, 31, 134, 0.45);
        }
        /* Pink Rush + Kong Bong: bigger arrow buttons, a gap between them */
        .tp-walk-big {
          gap: 14px;
        }
        .tp-sq-big {
          width: min(27vh, 96px); /* SIZE of each arrow (sideways) */
          border-radius: 10px;
        }
        /* Pink Rush: DUCK sits left of JUMP, a little lower than the Void's FIRE button */
        .tp-b {
          font-size: 16px;
        }
        /* Kong Bong: small ▲ ▼ for the ladders, left of JUMP */
        .tp-up,
        .tp-down {
          right: calc(max(10px, env(safe-area-inset-right)) + min(30vh, 110px));
          width: min(18vh, 64px);
          font-size: 18px;
          border-radius: 12px;
          background: rgba(138, 31, 134, 0.45);
        }
        .tp-up {
          bottom: calc(max(12px, env(safe-area-inset-bottom)) + min(20vh, 72px));
        }
        .tp-down {
          bottom: max(12px, env(safe-area-inset-bottom));
        }
        .tp-btn.tp-on {
          background: rgba(255, 143, 240, 0.9);
          scale: 0.94;
        }
        .tp-rotate {
          display: none;
        }
        /* the one-time TURN YOUR PHONE card (only while the phone is upright) */
        .tp-turn {
          display: none;
        }
        @media (orientation: portrait) {
          .tp-turn {
            display: flex;
            position: fixed;
            inset: 0;
            z-index: 40;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 16px;
            padding: 24px;
            text-align: center;
            color: #fff;
            background: rgba(14, 4, 20, 0.92);
          }
        }
        .tp-turn-phone {
          width: 54px;
          height: 92px;
          border: 4px solid #ff5fd2;
          border-radius: 10px;
          box-shadow: 4px 4px 0 #000;
          position: relative;
          animation: tpTurn 2.2s ease-in-out infinite;
        }
        .tp-turn-phone span {
          position: absolute;
          left: 50%;
          bottom: 6px;
          width: 12px;
          height: 4px;
          margin-left: -6px;
          background: #ff5fd2;
        }
        @keyframes tpTurn {
          0%, 20% { rotate: 0deg; }
          55%, 80% { rotate: -90deg; }
          100% { rotate: 0deg; }
        }
        .tp-turn-title {
          font-size: 14px;
          color: #ff8ff0;
          text-shadow: 2px 2px 0 #000;
        }
        .tp-turn-sub {
          font-size: 8px;
          line-height: 1.7;
          opacity: 0.85;
        }
        .tp-turn-lock {
          font-size: 6px;
          line-height: 2;
          color: #b9a6d6;
          max-width: 300px;
        }
        .tp-turn-btn {
          margin-top: 8px;
          width: auto !important;
          padding: 0 14px;
        }
        @media (prefers-reduced-motion: reduce) {
          .tp-turn-phone { animation: none; rotate: -90deg; }
        }
        /* Upright phones: game across the top, small buttons in a row above it, thumb buttons at the bottom */
        @media (orientation: portrait) {
          .tp-screen {
            top: calc(max(6px, env(safe-area-inset-top)) + 40px);
            transform: translateX(-50%);
            width: 100vw;
            height: calc(100vw * 30 / 64);
          }
          .tp-corner {
            flex-direction: row;
          }
          .tp-dpad {
            left: 14px;
            bottom: max(30px, env(safe-area-inset-bottom));
            width: min(44vw, 180px); /* SIZE of the round pad (upright) */
          }
          .tp-walk {
            left: 14px;
            bottom: max(30px, env(safe-area-inset-bottom));
          }
          .tp-sq {
            width: min(22vw, 90px); /* SIZE of each square (upright) */
          }
          .tp-a {
            right: 14px;
            bottom: max(30px, env(safe-area-inset-bottom));
            width: min(27vw, 108px); /* SIZE of the A button (upright) */
          }
          .tp-b {
            right: calc(14px + min(21vw, 84px));
            bottom: calc(max(30px, env(safe-area-inset-bottom)) + min(24vw, 96px));
            width: min(23vw, 90px); /* SIZE of the S (fire / down) button (upright) */
          }
          /* Kong Bong upright: ▲ ▼ side by side above JUMP (there's no room next to it) */
          .tp-up,
          .tp-down {
            width: min(15vw, 60px);
            bottom: calc(max(30px, env(safe-area-inset-bottom)) + min(27vw, 108px) + 14px);
          }
          .tp-up {
            right: calc(14px + min(15vw, 60px) + 10px);
          }
          .tp-down {
            right: 14px;
          }
          .tp-rotate {
            display: block;
            position: absolute;
            left: 10px;
            right: 10px;
            top: calc(max(6px, env(safe-area-inset-top)) + 40px + 100vw * 30 / 64 + 14px);
            text-align: center;
            font-size: 7px;
            line-height: 1.7;
            color: #fff;
            text-shadow: 1px 1px 0 #000;
          }
        }

        /* SEO: hides content visually but keeps it readable for Google and screen readers */
        .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }

        .click-wheel {
          width: clamp(160px, 42vw, 220px);
          height: clamp(160px, 42vw, 220px);
        }

        .floating-glyph {
          position: absolute;
          bottom: -10%;
          filter: drop-shadow(0 0 4px rgba(0, 0, 0, 0.4));
          animation-name: floatWobble;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
        }

        @keyframes floatWobble {
          0% {
            transform: translate(0, 0) rotate(0deg);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          25% {
            transform: translate(var(--wobble), -25vh) rotate(8deg);
          }
          50% {
            transform: translate(calc(var(--wobble) * -1), -55vh) rotate(-8deg);
          }
          75% {
            transform: translate(var(--wobble), -85vh) rotate(8deg);
          }
          90% {
            opacity: 1;
          }
          100% {
            transform: translate(0, -115vh) rotate(0deg);
            opacity: 0;
          }
        }

        .screen-overlay {
          position: absolute;
          inset: 0;
          z-index: 20;
          background: #000;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 14px;
          padding: 16px;
          box-sizing: border-box;
          transition: opacity 0.4s ease;
          opacity: 1;
        }

        .screen-overlay-fade {
          opacity: 0;
          pointer-events: none;
        }

        /* the start screen: your trippy picture filling the iPod screen (fades in after LOADING...) */
        .screen-overlay-art {
          justify-content: flex-end;
          gap: 6px;
          padding-bottom: 9%;
          cursor: pointer;
        }
        .screen-overlay-art::before {
          content: "";
          position: absolute;
          inset: 0;
          background: url("/bg/mode4.jpg") center 28% / cover no-repeat;
          animation: screenArtIn 0.45s ease-out;
        }
        .screen-art-click,
        .screen-art-sound {
          position: relative;
        }
        @keyframes screenArtIn {
          from {
            opacity: 0;
          }
        }
        .screen-art-click {
          color: #ffffff;
          font-size: clamp(9px, 2.6vw, 13px);
          letter-spacing: 1px;
          text-align: center;
          text-shadow: 2px 2px 0 #d63cc8, 3px 3px 0 #000, 0 0 8px #000;
          animation: screenArtBlink 1.1s steps(1) infinite;
        }
        .screen-art-sound {
          color: rgba(255, 255, 255, 0.85);
          font-size: 7px;
          letter-spacing: 1px;
          text-shadow: 1px 1px 0 #000, 0 0 6px #000;
        }
        .screen-art-touch {
          display: none;
        }
        @media (any-hover: none) {
          html:not(.has-mouse) .screen-art-touch {
            display: inline;
          }
          html:not(.has-mouse) .screen-art-mouse {
            display: none;
          }
        }
        @keyframes screenArtBlink {
          0%,
          70% {
            opacity: 1;
          }
          71%,
          100% {
            opacity: 0.3;
          }
        }

        .screen-overlay-label {
          color: #fff;
          font-size: clamp(10px, 3.2vw, 15px);
          letter-spacing: 1.5px;
          text-align: center;
          animation: bootPulse 1s ease-in-out infinite;
        }

        .screen-overlay-loading {
          color: var(--screen, #d7efbc);
          font-size: clamp(8px, 2.6vw, 12px);
          letter-spacing: 1px;
        }

        @keyframes bootPulse {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.4;
          }
        }

        .segmented-bar {
          display: flex;
          gap: 3px;
          padding: 4px;
          border: 2px solid #fff;
          border-radius: 2px;
        }

        .segment {
          width: clamp(10px, 2.6vw, 16px);
          height: clamp(14px, 3.6vw, 20px);
          background: #222;
        }

        .segment-filled {
          background: var(--screen, #d7efbc);
        }

        .controls-hint {
          margin-top: 14px;
          text-align: center;
          font-size: 8px;
          line-height: 1.6;
          color: rgba(0, 0, 0, 0.28);
        }

        .hint-touch {
          display: inline;
        }

        /* Computers: the white key legend under the iPod explains the controls, so hide the grey text */
        @media (hover: hover) and (pointer: fine) {
          .controls-hint {
            display: none;
          }
        }

        /* Top controls row: battery, VU bars, mute */
        /* phones: the iPod gets a strip at the top for the battery + volume, so they don't sit on the screen's edge */
        @media (max-width: 600px) {
          .ipod-shell {
            padding-top: 46px !important;
          }
          .top-controls {
            top: 13px !important;
            right: 20px !important;
          }
          /* a longer slider: easier to hit with a thumb */
          .volume-slider {
            width: 96px !important;
            height: 20px !important;
          }
        }
        .top-controls {
          position: absolute;
          top: 14px;
          right: 18px;
          display: flex;
          align-items: center;
          gap: 8px;
          color: rgba(0, 0, 0, 0.28);
          z-index: 2;
        }

        /* "CONTROL VOLUME HERE!" tip, to the left of the volume controls, with an arrow pointing at them */
        .vol-tip {
          position: absolute;
          right: 100%;
          top: 50%;
          margin-right: 6px;
          display: flex;
          align-items: center;
          gap: 5px;
          white-space: nowrap;
          pointer-events: none;
          transform: translateY(-50%);
          animation: volTipIn 0.3s ease-out;
          transition: opacity 0.4s ease;
        }

        .vol-tip-fade {
          opacity: 0;
        }

        .vol-tip-text {
          color: #d63cc8;
          font-size: 10px;
          line-height: 1;
          letter-spacing: 0.5px;
          /* the Minecraft look: a hard dark shadow one pixel down-right */
          text-shadow: 1px 1px 0 #4a1447;
        }

        .vol-tip-short {
          display: none;
        }

        .vol-tip-arrow {
          width: 8px;
          height: 10px;
          animation: volTipNudge 0.6s ease-in-out infinite;
        }

        @keyframes volTipIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        /* the arrow pokes towards the volume controls */
        @keyframes volTipNudge {
          0%,
          100% {
            transform: translateX(0);
          }
          50% {
            transform: translateX(3px);
          }
        }

        /* Small phones: the short text, so it fits next to the controls */
        @media (max-width: 420px) {
          .vol-tip-long {
            display: none;
          }
          .vol-tip-short {
            display: inline;
          }
        }

        /* Visitors who asked their device for less motion: no poking arrow */
        @media (prefers-reduced-motion: reduce) {
          .vol-tip,
          .vol-tip-arrow {
            animation: none;
          }
        }

        /* ---------- PINKMANE handheld ---------- */
        .hh-overlay {
          position: fixed;
          inset: 0;
          z-index: 50;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 14px;
          padding: 12px;
          box-sizing: border-box;
          overflow: hidden;
          animation: hhFadeIn 0.25s ease-out;
        }

        /* Your handheld background: public/handheld-bg.png (or .jpg). Until it's there, the normal one shows.
           It sits on its own layer so it can wiggle and shake. */
        .hh-bg {
          position: absolute;
          inset: 0;
          z-index: -1;
          pointer-events: none;
          background-image: url("/handheld-bg.png"), url("/handheld-bg.jpg"), url("/topshelf.png");
          background-size: cover;
          background-position: center;
        }

        /* The wiggling background drawn on top of the still picture (fades in once it's ready) */
        .liquid-bg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          display: block;
          opacity: 0;
          transition: opacity 0.6s ease;
        }
        .liquid-bg.liquid-on {
          opacity: 1;
        }
        .liquid-canvas {
          display: block;
          width: 100%;
          height: 100%;
        }

        /* BASS QUAKE slider, bottom left, with a PINKMANE on each side */
        .quake {
          position: absolute;
          left: clamp(12px, 2.5vw, 32px);
          bottom: clamp(12px, 2.5vh, 28px);
          z-index: 3;
          display: flex;
          align-items: flex-end;
          gap: 10px;
          color: #fff;
          text-shadow: 2px 2px 0 #000;
        }
        .quake-main {
          display: flex;
          flex-direction: column;
          gap: 8px;
          width: clamp(150px, 16vw, 230px);
        }
        /* The little PINKMANEs: as tall as the BASS QUAKE title + slider.
           The sprite sheets have 3 frames side by side; the 3rd one is standing with the joint. */
        .quake-dude {
          flex: none;
          height: 40px;
          width: 27px;
          background-image: url("/game/pinkdude.png");
          background-size: 300% 100%;
          background-position: right;
          background-repeat: no-repeat;
          image-rendering: pixelated;
          filter: drop-shadow(2px 2px 0 #000);
        }
        /* Left one: TRIPPY PINKMANE (the outfit from Pinkmane Void) */
        .quake-dude-trippy {
          background-image: url("/game/pinkdude-pinkfit.png");
        }
        /* Smoke from the joint: a new puff on every beat, rising until the next one.
           If the smoke doesn't start at the joint, move it with --smoke-x / --smoke-y
           (how far across / down the little PINKMANE it starts). */
        .quake-dude {
          position: relative;
          --smoke-x: 78%;
          --smoke-y: 36%;
        }
        .quake-dude::before,
        .quake-dude::after {
          content: "";
          position: absolute;
          left: var(--smoke-x);
          top: var(--smoke-y);
          width: 3px;
          height: 3px;
          background: #e8e0ee;
          pointer-events: none;
        }
        .quake-dude::before {
          translate: calc(var(--phase, 0) * 3px) calc(var(--phase, 0) * -18px);
          scale: calc(1 + var(--phase, 0) * 0.8);
          opacity: calc(0.9 - var(--phase, 0) * 0.9);
        }
        .quake-dude::after {
          translate: calc(var(--phase2, 0) * -2px) calc(var(--phase2, 0) * -18px);
          scale: calc(0.7 + var(--phase2, 0) * 0.8);
          opacity: calc(0.6 - var(--phase2, 0) * 0.6);
        }
        /* Right one: chilling, turned to face the slider */
        .quake-dude-chill {
          scale: -1 1;
        }
        .quake-title {
          display: flex;
          justify-content: space-between;
          font-size: 9px;
          letter-spacing: 1px;
        }
        .quake-num {
          color: #ff8ff0;
        }
        .quake-slider {
          -webkit-appearance: none;
          appearance: none;
          width: 100%;
          height: 14px;
          margin: 0;
          cursor: pointer;
          border: 2px solid #111;
          background: linear-gradient(90deg, #d63cc8 var(--fill, 50%), rgba(0, 0, 0, 0.45) var(--fill, 50%));
          box-shadow: 0 3px 0 #111;
        }
        .quake-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 16px;
          height: 24px;
          background: #fff;
          border: 2px solid #111;
          box-shadow: inset -3px -3px 0 #c7bdd1;
        }
        .quake-slider::-moz-range-thumb {
          width: 14px;
          height: 22px;
          border-radius: 0;
          background: #fff;
          border: 2px solid #111;
          box-shadow: inset -3px -3px 0 #c7bdd1;
        }
        .quake-slider:focus-visible {
          outline: 2px solid #ff8ff0;
          outline-offset: 3px;
        }
        /* On the handheld: centred above the device */
        .quake-top {
          position: relative;
          left: auto;
          bottom: auto;
        }
        .quake-top .quake-main {
          width: clamp(180px, 22vw, 280px);
        }
        /* ...and half size on the PSP view too, like on the iPod view (zoom also shrinks the room it takes) */
        .quake-top {
          zoom: 0.5;
        }
        /* The FX buttons are drawn right next to it (GunCursor.tsx). This keeps their place free, so BASS QUAKE + FX
           together stand exactly in the middle under the MODE buttons */
        .quake-top.quake-fx {
          margin-right: 134px;
        }
        /* a tiny hint at the top of the page (computers only): how to make the whole browser full screen */
        .fs-tip {
          position: fixed;
          top: 5px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 3;
          font-size: 6px;
          color: #fff;
          opacity: 0.45;
          text-shadow: 1px 1px 0 #000;
          pointer-events: none;
          white-space: nowrap;
        }
        @media (display-mode: fullscreen) {
          .fs-tip {
            display: none;
          }
        }
        /* ON THE iPOD VIEW the slider is half size, tucked into its corner (the FX buttons next to it shrink with it: GunCursor.tsx) */
        .quake-page {
          transform: scale(0.5);
          transform-origin: left bottom;
        }
        /* a bit bigger on a computer (the FX buttons follow: fxSmall in GunCursor.tsx) */
        @media (min-width: 900px) and (min-height: 600px) {
          .quake-top {
            zoom: 0.72;
          }
          .quake-page {
            transform: scale(0.72);
          }
        }
        /* Upright phones: sit in the page flow instead of in the corner */
        @media (orientation: portrait) {
          .quake {
            position: relative;
            left: auto;
            bottom: auto;
          }
          .quake .quake-main,
          .quake-top .quake-main {
            width: min(58vw, 240px);
          }
          .quake-page {
            display: none;
          }
        }

        /* iPod column: mode buttons, iPod, key legend stacked */
        .ipod-col {
          position: relative;
          z-index: 1;
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 14px;
        }
        /* The 3 pixel BACKGROUND MODE buttons above the iPod */
        .bg-modes {
          display: flex;
          gap: 7px;
          justify-content: center;
          flex-wrap: wrap;
        }
        .bg-mode-btn {
          font-family: inherit;
          font-size: 7px;
          padding: 5px 7px;
          color: #fff;
          background: rgba(0, 0, 0, 0.45);
          border: 2px solid #fff;
          border-radius: 0;
          box-shadow: 0 2px 0 #fff;
          text-shadow: 1px 1px 0 #000;
          cursor: pointer;
          image-rendering: pixelated;
        }
        .bg-mode-btn:hover {
          background: rgba(214, 60, 200, 0.5);
        }
        .bg-mode-btn:active {
          transform: translateY(2px);
          box-shadow: 0 1px 0 #fff;
        }
        .bg-mode-on {
          background: #d63cc8;
          border-color: #fff;
        }
        .bg-mode-btn:focus-visible {
          outline: 2px solid #ff8ff0;
          outline-offset: 3px;
        }
        /* Mode buttons on the handheld view sit above everything else in the overlay */
        .hh-bg-modes {
          position: relative;
          z-index: 1;
        }
        /* The key legend: a small list on the right side (computers only), above the gun in the corner */
        .hh-keys.ipod-keys {
          position: fixed;
          right: 14px;
          bottom: 210px;
          z-index: 3;
          flex-direction: column;
          flex-wrap: nowrap;
          align-items: flex-end;
          justify-content: flex-end;
          gap: 5px;
          max-width: none;
          transform: none;
          transform-origin: right bottom;
          pointer-events: none;
        }

        /* CONTROL W THESE! arrows pointing at the keys (Pinkmane Void, first 5 seconds) */
        .hh-keys-wrap {
          position: relative;
          z-index: 2;
          display: flex;
          justify-content: center;
        }
        .key-tip {
          position: absolute;
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%);
          margin-bottom: 4px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          pointer-events: none;
          white-space: nowrap;
          animation: keyTipIn 0.3s ease-out;
        }
        .key-tip-text {
          font-size: 11px;
          padding: 4px 8px;
          border: 2px solid #000;
          animation: keyTipBlink 0.25s steps(1) infinite;
        }
        .key-tip-arrows {
          display: flex;
          gap: 60px;
          font-size: 18px;
          color: #fff;
          text-shadow: 2px 2px 0 #000;
          animation: keyTipBounce 0.5s ease-in-out infinite alternate;
        }
        @keyframes keyTipBlink {
          0% {
            background: #d63cc8;
            color: #fff;
          }
          50% {
            background: #fff;
            color: #d63cc8;
          }
        }
        @keyframes keyTipBounce {
          from {
            transform: translateY(0);
          }
          to {
            transform: translateY(6px);
          }
        }
        @keyframes keyTipIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        /* Touch screens have no key legend, so no arrows either */
        @media (any-hover: none) {
          html:not(.has-mouse) .key-tip {
            display: none;
          }
        }

        /* The main background picture (wiggles, border shakes on the 808s) */
        .bg-shake {
          position: absolute;
          inset: 0;
          z-index: -1;
          pointer-events: none;
          background-size: cover;
          background-position: center;
          background-repeat: no-repeat;
        }

        .hh-glyphs {
          position: absolute;
          inset: 0;
          pointer-events: none;
          overflow: hidden;
          z-index: 0;
        }

        .hh-jet {
          position: absolute;
          left: 0;
          animation-name: hhJetRight;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
          will-change: transform;
        }

        .hh-jet-left {
          animation-name: hhJetLeft;
        }

        .hh-jet-img {
          display: block;
          height: auto;
          image-rendering: pixelated;
          filter: drop-shadow(0 0 4px rgba(0, 0, 0, 0.4));
          animation: hhJetBob ease-in-out infinite alternate;
        }

        /* the ones flying left are mirrored so they face the way they fly */
        .hh-jet-left .hh-jet-img {
          scale: -1 1;
        }

        @keyframes hhJetRight {
          from {
            transform: translateX(-20vw);
          }
          to {
            transform: translateX(110vw);
          }
        }

        @keyframes hhJetBob {
          from {
            translate: 0 -10px;
          }
          to {
            translate: 0 10px;
          }
        }

        @keyframes hhJetLeft {
          from {
            transform: translateX(110vw);
          }
          to {
            transform: translateX(-20vw);
          }
        }


        @keyframes hhFadeIn {
          from {
            opacity: 0;
            transform: scale(0.97);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        /* Your drawing, scaled up with sharp pixels */
        .hh-device {
          position: relative;
          z-index: 1;
          width: min(96vw, 1300px, calc((100dvh - 170px) * 2.41));
          aspect-ratio: 94 / 39;
          filter: drop-shadow(0 12px 0 rgba(0, 0, 0, 0.3)) drop-shadow(0 0 24px rgba(var(--hh-glow, 214, 60, 200), var(--hh-glow-a, 0.55)));
        }
        .hh-art {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          image-rendering: pixelated;
          user-select: none;
          pointer-events: none;
        }
        .hh-device > .hh-screen {
          position: absolute;
          aspect-ratio: auto;
          border: none;
          border-radius: 0;
          box-shadow: none;
          background: #242842;
          z-index: 1;
        }
        .hh-logo {
          position: absolute;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1;
          pointer-events: none;
        }
        .hh-logo .hh-bricks {
          width: 100%;
          height: 100%;
        }
        .hh-led2 {
          position: absolute;
          z-index: 1;
          background: transparent;
        }
        .hh-led2.hh-led-on {
          background: #d63cc8;
          box-shadow: 0 0 calc(var(--kick, 0) * 14px) calc(var(--kick, 0) * 4px) rgba(var(--hh-glow, 215, 239, 188), calc(var(--kick, 0) * 0.55));
        }
        /* Invisible buttons over the drawn ones; they flash pink when pressed */
        /* WITH A MOUSE the drawn buttons are only a drawing: you can't click them and they don't light up (you play with the
           keyboard or the mouse). The small music buttons at the bottom of the screen still work. */
        @media (hover: hover) and (pointer: fine) {
          .hh-hit:not(.hh-bar) {
            visibility: hidden;
          }
        }
        .hh-hit {
          position: absolute;
          z-index: 2;
          border: none;
          padding: 0;
          background: transparent;
          cursor: pointer;
          touch-action: none;
        }
        .hh-hit:hover {
          background: rgba(214, 60, 200, 0.18);
        }
        .hh-hit:active {
          background: rgba(214, 60, 200, 0.5);
        }
        .hh-hit-round {
          border-radius: 30%;
        }
        .hh-portrait-pad {
          display: none;
        }
        /* Icons on the drawn bottom bars */
        .hh-bar {
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .hh-icon {
          height: 50%;
          width: auto;
          display: block;
          pointer-events: none;
          filter: drop-shadow(0.5px 0 0 #fff) drop-shadow(-0.5px 0 0 #fff) drop-shadow(0 0.5px 0 #fff) drop-shadow(0 -0.5px 0 #fff);
        }
        /* the music icons on the right of the PSP's bottom bar (previous, play, next, mute): small, like the cubes */
        .hh-bar .hh-icon {
          height: 30%;
        }
        /* the little cube buttons on the PSP's bottom bar (they grow and shrink with the PSP) */
        .hh-device {
          container-type: inline-size;
        }
        .hh-cubes {
          position: absolute;
          z-index: 2;
          display: flex;
          align-items: center;
          gap: 0.55cqw;
        }
        .hh-cube {
          font: inherit;
          font-size: 0.58cqw;
          line-height: 1;
          padding: 0.42cqw 0.55cqw;
          color: #ffffff;
          background: rgba(0, 0, 0, 0.55);
          border: max(1px, 0.14cqw) solid #ffffff;
          box-shadow: max(2px, 0.22cqw) max(2px, 0.22cqw) 0 #d63cc8;
          cursor: pointer;
          white-space: nowrap;
        }
        ${FS_HINT_CSS}
        .hh-cube-sq {
          min-width: 2.2cqw;
          font-size: 0.75cqw;
          padding: 0.32cqw 0.4cqw;
        }
        .hh-cube:hover {
          background: #d63cc8;
          box-shadow: max(2px, 0.22cqw) max(2px, 0.22cqw) 0 #000000;
        }
        .hh-cube:active {
          transform: translate(max(1px, 0.12cqw), max(1px, 0.12cqw));
          box-shadow: max(1px, 0.1cqw) max(1px, 0.1cqw) 0 #000000;
        }
        /* Popup on the screen for volume / mute / songs */
        .hh-osd {
          position: absolute;
          left: 50%;
          bottom: 8%;
          transform: translateX(-50%);
          z-index: 25;
          display: flex;
          align-items: center;
          gap: 8px;
          max-width: 90%;
          padding: 6px 10px;
          background: rgba(17, 17, 17, 0.85);
          color: #fff;
          font-size: clamp(7px, 1vw, 12px);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          border: 2px solid #d63cc8;
        }
        .hh-osd-bar {
          display: flex;
          gap: 2px;
        }
        .hh-osd-bar span {
          width: clamp(4px, 0.6vw, 8px);
          height: clamp(8px, 1.1vw, 14px);
          background: #444;
        }
        .hh-osd-bar span.on {
          background: #d63cc8;
        }
        /* TWITCH MODE panel under the handheld (localhost only). The handheld gets a bit smaller to make room. */
        .hh-twitch-on .hh-device {
          width: min(96vw, 1300px, calc((100dvh - 250px) * 2.41));
        }
        .twitch-panel {
          position: relative;
          z-index: 1;
          display: flex;
          flex-wrap: wrap;
          align-items: flex-end;
          justify-content: center;
          gap: 12px 26px;
          padding: 10px 16px 12px;
          color: #fff;
          text-shadow: 2px 2px 0 #000;
          background: rgba(0, 0, 0, 0.45);
          border: 2px solid #fff;
          box-shadow: 0 3px 0 #fff;
        }
        .twitch-slider {
          display: flex;
          flex-direction: column;
          gap: 6px;
          width: clamp(160px, 22vw, 260px);
        }
        .twitch-replay {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 9px;
          padding-bottom: 2px;
        }
        .twitch-box {
          width: 22px;
          height: 22px;
          padding: 0;
          font-family: inherit;
          font-size: 14px;
          line-height: 1;
          color: #fff;
          background: rgba(0, 0, 0, 0.45);
          border: 2px solid #fff;
          box-shadow: 0 2px 0 #fff;
          cursor: pointer;
        }
        .twitch-box-on {
          background: #1fae4b;
        }
        .twitch-verified {
          color: #5dff8a;
          text-shadow: 1px 1px 0 #000, 0 0 8px rgba(93, 255, 138, 0.8);
        }
        .twitch-reset {
          font-family: inherit;
          font-size: 8px;
          padding: 6px 8px;
          color: #fff;
          background: rgba(214, 60, 200, 0.5);
          border: 2px solid #fff;
          box-shadow: 0 3px 0 #fff;
          cursor: pointer;
        }
        .twitch-reset:active {
          transform: translateY(2px);
          box-shadow: 0 1px 0 #fff;
        }

        .hh-under {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          gap: 8px;
          color: #fff;
          font-size: 8px;
          text-shadow: 1px 1px 0 #000;
        }

        /* PSP FULL SCREEN */
        .hh-game {
          position: absolute;
          inset: 0;
        }
        .hh-screen:fullscreen {
          background: #000 !important;
        }
        .hh-screen:fullscreen > .hh-game {
          inset: auto;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          /* as big as fits, keeping the game's shape (64 x 30) */
          width: min(100vw, calc(100vh * 64 / 30));
          height: min(100vh, calc(100vw * 30 / 64));
        }
        /* in the arcade cabinet: no handheld, the game fills the whole screen by itself */
        html.pm-arcade .hh-device,
        html.pm-arcade .hh-overlay {
          filter: none !important;
          transform: none !important;
          animation: none !important;
        }
        /* only the game: no bass quake bar, no buttons, no menus, no background around it */
        html.pm-arcade .hh-overlay > *:not(.hh-device),
        html.pm-arcade .hh-device > *:not(.hh-screen),
        html.pm-arcade .quake {
          display: none !important;
        }
        html.pm-arcade .hh-screen {
          position: fixed !important;
          inset: 0 !important;
          left: 0 !important;
          top: 0 !important;
          width: 100vw !important;
          height: 100vh !important;
          z-index: 9999 !important;
          background: #000 !important;
        }
        html.pm-arcade .hh-screen > .hh-game {
          inset: auto;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          width: min(100vw, calc(100vh * 64 / 30));
          height: min(100vh, calc(100vw * 30 / 64));
        }
        .hh-fs-exit {
          position: absolute;
          top: 10px;
          right: 10px;
          z-index: 30;
          padding: 6px 9px;
          font: inherit;
          font-size: 9px;
          color: #fff;
          background: rgba(0, 0, 0, 0.6);
          border: 2px solid rgba(255, 255, 255, 0.8);
          cursor: pointer;
          opacity: 0.55;
        }
        .hh-fs-exit:hover {
          opacity: 1;
        }
        .hh-screen:not(:fullscreen) .hh-fs-exit {
          display: none;
        }

        /* Shoulder buttons on top */
        .hh-shoulder {
          position: absolute !important;
          z-index: 0 !important;
          top: -8px;
          width: 20%;
          height: 12px;
          border: 3px solid #111;
          border-bottom: none;
          background: #efe9f3;
          clip-path: polygon(0 4px, 4px 4px, 4px 0, calc(100% - 4px) 0, calc(100% - 4px) 4px, 100% 4px, 100% 100%, 0 100%);
          color: #8a1f86;
          font-family: inherit;
          font-size: 8px;
          cursor: pointer;
        }
        .hh-shoulder:active {
          background: #d63cc8;
          color: #fff;
        }
        .hh-shoulder-l {
          left: 16%;
        }
        .hh-shoulder-r {
          right: 16%;
        }

        .hh-body {
          display: grid;
          grid-template-columns: 15% 1fr 15%;
          grid-template-areas: "left screen right";
          align-items: center;
          gap: 2.5%;
        }
        .hh-left {
          grid-area: left;
        }
        .hh-right {
          grid-area: right;
        }
        .hh-side {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: clamp(10px, 2vw, 26px);
        }

        .hh-screen {
          grid-area: screen;
          position: relative;
          width: 100%;
          aspect-ratio: 256 / 160;
          background: #000;
          border: clamp(5px, 1vw, 12px) solid #111;
          border-radius: 0;
          overflow: hidden;
          box-sizing: border-box;
          box-shadow: 0 0 0 2px #6c6474;
        }

        .hh-note {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 100%;
          font-size: 9px;
          text-align: center;
          padding: 10px;
        }

        .hh-boot-dude {
          width: 48px;
          height: 70px;
          background-image: url("/game/pinkdude.png");
          background-size: 300% 100%;
          background-position: left;
          image-rendering: pixelated;
          animation: bootPulse 1s ease-in-out infinite;
        }

        /* D-pad: four separate arrow buttons in a round dish */
        .hh-dpad {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          grid-template-rows: repeat(3, 1fr);
          gap: 3px;
          width: clamp(70px, 11vw, 150px);
          aspect-ratio: 1;
          padding: 8%;
          box-sizing: border-box;
          background: #b3a9bf;
          clip-path: polygon(30% 0, 70% 0, 70% 8%, 86% 8%, 86% 14%, 92% 14%, 92% 30%, 100% 30%, 100% 70%, 92% 70%, 92% 86%, 86% 86%, 86% 92%, 70% 92%, 70% 100%, 30% 100%, 30% 92%, 14% 92%, 14% 86%, 8% 86%, 8% 70%, 0 70%, 0 30%, 8% 30%, 8% 14%, 14% 14%, 14% 8%, 30% 8%);
        }
        .hh-d {
          border: 3px solid #111;
          background: #efeaf2;
          color: #8a1f86;
          font-size: clamp(8px, 1.2vw, 14px);
          cursor: pointer;
          touch-action: none;
          padding: 0;
          border-radius: 0;
          box-shadow: inset -3px -3px 0 #c7bdd1;
        }
        .hh-d:active {
          background: #d63cc8;
          color: #fff;
        }
        .hh-d {
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .hh-arrow {
          width: 55%;
          height: 55%;
          display: block;
        }
        .hh-up {
          grid-column: 2;
          grid-row: 1;
        }
        .hh-l {
          grid-column: 1;
          grid-row: 2;
        }
        .hh-d-center {
          grid-column: 2;
          grid-row: 2;
        }
        .hh-r {
          grid-column: 3;
          grid-row: 2;
        }
        .hh-down {
          grid-column: 2;
          grid-row: 3;
        }

        /* Four face buttons in a diamond */
        .hh-face {
          position: relative;
          width: clamp(70px, 11vw, 150px);
          aspect-ratio: 1;
          margin-top: clamp(20px, 5vw, 80px);
        }
        .hh-btn {
          position: absolute;
          width: 32%;
          aspect-ratio: 1;
          border: none;
          padding: 3px;
          background: #111;
          cursor: pointer;
          touch-action: manipulation;
          clip-path: polygon(30% 0, 70% 0, 70% 10%, 90% 10%, 90% 30%, 100% 30%, 100% 70%, 90% 70%, 90% 90%, 70% 90%, 70% 100%, 30% 100%, 30% 90%, 10% 90%, 10% 70%, 0 70%, 0 30%, 10% 30%, 10% 10%, 30% 10%);
        }
        .hh-btn-in {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 100%;
          background: #efeaf2;
          color: #8a1f86;
          font-family: inherit;
          font-size: clamp(8px, 1.2vw, 14px);
          box-shadow: inset -4px -4px 0 rgba(0, 0, 0, 0.18);
          clip-path: polygon(30% 0, 70% 0, 70% 10%, 90% 10%, 90% 30%, 100% 30%, 100% 70%, 90% 70%, 90% 90%, 70% 90%, 70% 100%, 30% 100%, 30% 90%, 10% 90%, 10% 70%, 0 70%, 0 30%, 10% 30%, 10% 10%, 30% 10%);
        }
        .hh-btn:active .hh-btn-in {
          box-shadow: inset 4px 4px 0 rgba(0, 0, 0, 0.25);
        }
        .hh-top {
          left: 34%;
          top: 0;
        }
        .hh-left-b {
          left: 0;
          top: 34%;
        }
        .hh-right-b {
          right: 0;
          top: 34%;
        }
        .hh-bottom-b {
          left: 34%;
          bottom: 0;
        }
        .hh-ok .hh-btn-in {
          background: #d63cc8;
          color: #fff;
        }
        .hh-back .hh-btn-in {
          background: #8a1f86;
          color: #fff;
        }

        .hh-led {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #555;
          box-shadow: 0 0 0 2px #111;
        }
        .hh-led-on {
          background: #d63cc8;
          box-shadow: 0 0 calc(var(--kick, 0) * 14px) calc(var(--kick, 0) * 4px) rgba(var(--hh-glow, 215, 239, 188), calc(var(--kick, 0) * 0.55));
        }

        .hh-grill {
          width: clamp(26px, 4vw, 52px);
          aspect-ratio: 1;
          background-color: #c7bdd1;
          background-image: linear-gradient(90deg, transparent 50%, #c7bdd1 50%),
            linear-gradient(#3d3644 50%, transparent 50%);
          background-size: 6px 6px, 6px 6px;
          clip-path: polygon(25% 0, 75% 0, 75% 12%, 88% 12%, 88% 25%, 100% 25%, 100% 75%, 88% 75%, 88% 88%, 75% 88%, 75% 100%, 25% 100%, 25% 88%, 12% 88%, 12% 75%, 0 75%, 0 25%, 12% 25%, 12% 12%, 25% 12%);
        }

        /* Bottom row */
        .hh-bottom {
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: center;
          gap: clamp(6px, 1.2vw, 18px);
          margin-top: clamp(6px, 1vw, 12px);
        }
        .hh-bottom-group {
          display: flex;
          align-items: center;
          gap: clamp(4px, 0.7vw, 10px);
          justify-content: center;
          flex-wrap: wrap;
        }
        .hh-small {
          display: flex;
          align-items: center;
          justify-content: center;
          height: clamp(16px, 2vw, 24px);
          min-width: clamp(22px, 2.8vw, 36px);
          padding: 0 6px;
          border: 2px solid #111;
          border-radius: 0;
          background: #efeaf2;
          box-shadow: inset -2px -2px 0 #c7bdd1;
          clip-path: polygon(0 3px, 3px 3px, 3px 0, calc(100% - 3px) 0, calc(100% - 3px) 3px, 100% 3px, 100% calc(100% - 3px), calc(100% - 3px) calc(100% - 3px), calc(100% - 3px) 100%, 3px 100%, 3px calc(100% - 3px), 0 calc(100% - 3px));
          color: #8a1f86;
          font-family: inherit;
          font-size: clamp(8px, 1vw, 12px);
          cursor: pointer;
        }
        .hh-small:active {
          background: #d63cc8;
          color: #fff;
        }
        .hh-home {
          font-size: clamp(6px, 0.8vw, 9px);
          letter-spacing: 0.5px;
          text-transform: lowercase;
        }
        .hh-label {
          color: #5a4f63;
          font-size: clamp(6px, 0.7vw, 8px);
        }
        .hh-volume {
          width: clamp(40px, 6vw, 80px);
        }

        /* PINKMANE wordmark, sleek and wide */
        .hh-wordmark {
          display: flex;
          justify-content: center;
        }
        .hh-bricks {
          width: clamp(110px, 19vw, 280px);
          height: auto;
          display: block;
        }

        .hh-hint {
          position: relative;
          z-index: 1;
          color: rgba(255, 255, 255, 0.85);
          text-shadow: 1px 1px 0 #000;
          font-size: 8px;
          text-align: center;
          line-height: 1.6;
        }
        .hh-rotate {
          display: none;
        }
        /* White key outlines under the handheld */
        .hh-keys {
          position: relative;
          z-index: 1;
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 8px 18px;
          max-width: 96vw;
        }
        .hh-keygroup {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        /* SUBTLE: small and see-through, so they're there when you look for them but don't shout */
        .hh-keys {
          opacity: 0.55;
          gap: 5px 12px;
        }
        .hh-key {
          min-width: 13px;
          padding: 3px 4px;
          border: 1px solid #fff;
          border-radius: 3px;
          box-shadow: 0 1px 0 #fff;
          color: #fff;
          font-size: 6px;
          text-align: center;
          background: rgba(0, 0, 0, 0.35);
        }
        .hh-keygroup {
          gap: 3px;
        }
        .hh-keylabel {
          color: #fff;
          font-size: 6px;
          margin-left: 3px;
          text-shadow: 1px 1px 0 #000;
        }
        .hh-hint {
          display: none;
        }
        /* Touch screens: no keyboard, so show the text hint instead of keys */
        @media (any-hover: none) {
          html:not(.has-mouse) .hh-keys {
            display: none;
          }
          html:not(.has-mouse) .hh-hint {
            display: block;
          }
        }

        /* Phones held upright: screen on top, controls underneath */
        @media (orientation: portrait) {
          .hh-device {
            width: 96vw;
          }
          .hh-portrait-pad {
            position: relative;
            z-index: 1;
            display: flex;
            width: min(92vw, 420px);
            justify-content: space-between;
            align-items: center;
            padding: 10px 6px;
          }
          .hh-body {
            grid-template-columns: 1fr 1fr;
            grid-template-areas:
              "screen screen"
              "left right";
            row-gap: 14px;
          }
          .hh-bottom {
            grid-template-columns: 1fr;
            justify-items: center;
          }
          /* Bigger D-pad and buttons for thumbs */
          .hh-dpad,
          .hh-face {
            width: min(34vw, 150px);
          }
          .hh-face {
            margin-top: 0;
          }
          .hh-d,
          .hh-btn {
            font-size: 12px;
          }
          .hh-rotate {
            display: inline;
          }
        }

        .list-scroll {
          position: absolute;
          top: clamp(14px, 4vw, 20px);
          bottom: clamp(14px, 4vw, 20px);
          right: 5px;
          width: 4px;
          background: rgba(0, 0, 0, 0.1);
        }

        .list-thumb {
          position: absolute;
          left: 0;
          width: 100%;
          background: rgba(0, 0, 0, 0.45);
        }

        .volume-slider {
          width: 56px;
          height: 12px;
          margin: 0;
          cursor: pointer;
          accent-color: #d63cc8;
          touch-action: none; /* (the finger drags the slider, not the page) */
        }

        .mute-btn {
          border: none;
          background: transparent;
          color: inherit;
          cursor: pointer;
          padding: 2px;
          display: flex;
          align-items: center;
        }

        /* VU meter bars, pulsing on the beat */
        .vu-bars {
          display: flex;
          align-items: flex-end;
          gap: 2px;
          height: 12px;
        }

        .vu-bar {
          width: 2.5px;
          height: 3px;
          background: currentColor;
          border-radius: 1px;
        }

        /* the little bars jump with the kick and the hi-hats */
        .vu-active.vu-bar-0 {
          height: calc(3px + var(--kick, 0) * 9px);
        }
        .vu-active.vu-bar-1 {
          height: calc(3px + var(--hat, 0) * 7px);
        }
        .vu-active.vu-bar-2 {
          height: calc(3px + var(--kick, 0) * 5px + var(--hat, 0) * 4px);
        }
        .vu-active.vu-bar-3 {
          height: calc(3px + var(--kick, 0) * 7px + var(--hat, 0) * 2px);
        }

        /* CRT scanlines + vignette */
        .crt-overlay {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 5;
          background-image: repeating-linear-gradient(
            to bottom,
            rgba(0, 0, 0, 0.06) 0px,
            rgba(0, 0, 0, 0.06) 1px,
            transparent 1px,
            transparent 3px
          );
          box-shadow: inset 0 0 40px rgba(0, 0, 0, 0.25);
        }

        /* Glitch flicker on menu transition */
        .glitch-flash {
          position: absolute;
          inset: 0;
          z-index: 15;
          pointer-events: none;
          background: rgba(255, 255, 255, 0.5);
          mix-blend-mode: overlay;
          animation: glitchFlicker 0.12s steps(2) forwards;
        }

        @keyframes glitchFlicker {
          0% {
            opacity: 1;
            transform: translateX(0);
          }
          40% {
            opacity: 0.6;
            transform: translateX(-2px);
          }
          70% {
            opacity: 0.3;
            transform: translateX(2px);
          }
          100% {
            opacity: 0;
            transform: translateX(0);
          }
        }

        /* Now-playing ticker */
        .ticker-wrap {
          display: block;
          overflow: hidden;
          white-space: nowrap;
          background: rgba(0, 0, 0, 0.06);
          border-top: 1px solid rgba(0, 0, 0, 0.15);
          padding: 4px 0;
          flex-shrink: 0;
          text-decoration: none;
          cursor: pointer;
          position: relative;
          z-index: 3; /* above the scanline overlay so it can be clicked */
          transition: background 0.15s ease;
        }
        .ticker-wrap:hover {
          background: rgba(214, 60, 200, 0.18);
        }
        .ticker-wrap:hover .ticker-track span {
          text-decoration: underline;
        }

        .ticker-track {
          display: inline-flex;
          animation: tickerScroll 10s linear infinite;
        }

        .ticker-track span {
          color: #d63cc8;
          font-size: 7.5px;
          letter-spacing: 0.5px;
          padding-right: 20px;
        }

        @keyframes tickerScroll {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(-50%);
          }
        }

        /* The mane game (Pinkmane Void) in the Games menu: pink, glowing, unmissable */
        .mane-highlight::after {
          content: "";
          position: absolute;
          inset: 0;
          pointer-events: none;
          box-shadow: inset 0 0 0 2px #ff8ff0, 0 0 10px 2px rgba(214, 60, 200, 0.65);
          opacity: calc(0.55 + var(--kick, 0) * 0.45);
        }

        /* Click wheel LED pulse, synced to the beat */
        .wheel-led-pulse {
          box-shadow: 0 0 calc(var(--kick, 0) * 14px) calc(var(--kick, 0) * 4px) rgba(var(--screen-rgb, 215, 239, 188), calc(var(--kick, 0) * 0.55));
        }

        /* The iPod gives a tiny speaker-thump on every beat (only in the menus, not during games)
           Bigger number = bigger pulse (was 0.008) */
        .beat-thump {
          scale: calc(1 + var(--kick, 0) * 0.004);
        }
        /* phones and tablets: no thump, so the menu rows stay perfectly still under your finger */
        @media (any-hover: none) {
          .beat-thump {
            scale: none;
          }
        }
        /* a narrow window on a computer: the key legend would sit on top of the iPod, so it hides */
        @media (max-width: 760px) {
          .hh-keys.ipod-keys {
            display: none;
          }
        }
      `}</style>
    </main>
  );
}
