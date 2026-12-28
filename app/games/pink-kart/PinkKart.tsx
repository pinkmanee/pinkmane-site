"use client";

// PINK KART on a web page: the race runs on a canvas that fills the screen (game/kart/kart.ts),
// and the menus are drawn on top of it here: SOLO, CREATE LOBBY, JOIN LOBBY, the lobby itself,
// and in STREAM MODE the winner's song.
//
// Online goes through the site (app/api/kart/token) and Ably (game/kart/net.ts + online.ts).
// To try online on one computer without Ably: pinkmane.site/games/pink-kart?local (then open a second tab).

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { DRIVERS, KartGame, TRACKS, isDriver, type Difficulty } from "../../../game/kart/kart";
import GamepadBridge from "../../components/GamepadBridge"; // game controllers: A = gas, B = brake, X = item, START = pause
import { Session, MAX_RACERS, type View } from "../../../game/kart/online";
import { cleanCode, cleanMusicLink, cleanRacerName, musicSite, songPlayer } from "../../../game/kart/links";
import { CAR_MODELS, FLAME_SWATCHES, PAINT_PARTS, SWATCHES, lookOf, saveCar, savePaint, savedCar, savedPaint, type Paint, type PaintKey } from "../../../game/kart/garage";
import CarSpin from "./CarSpin";
import BackToWorld from "../../components/BackToWorld";
import { setWorldWire, toWorld } from "../../../game/kart/toworld";
import { worldNet } from "../../../game/world/online";

// menu = choose the map; racer = choose your driver + car (+ difficulty, then race); garage = paint your car
type Screen = "menu" | "racer" | "garage" | "create" | "join" | "online" | "none";

const PINK = "#ff46c8";
const INK = "#12041c";
const PALE = "#ece6ff";

export default function PinkKart({ pixelFont }: { pixelFont: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<KartGame | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const [screen, setScreen] = useState<Screen>("menu");
  const [view, setView] = useState<View | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const navRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<Screen>("menu");
  screenRef.current = screen;

  // THE MENUS WORK FROM THE KEYBOARD, like the iPod: W A S D or the arrows move the highlight, ENTER presses it,
  // BACKSPACE goes back a page (from the first page: back to the site's game list).
  // While you're typing in a box, the letters type as normal: use the UP / DOWN arrows or ENTER to leave the box.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const box = navRef.current;
      if (!box || e.ctrlKey || e.metaKey || e.altKey) return;
      const all: HTMLElement[] = [];
      box.querySelectorAll<HTMLElement>("button:not(:disabled), input, a[href]").forEach((el) => {
        if (el.offsetParent !== null) all.push(el);
      });
      if (!all.length) return;
      const here = document.activeElement as HTMLElement | null;
      const cur = here && all.includes(here) ? here : null;
      const typing = cur?.tagName === "INPUT" && (cur as HTMLInputElement).type !== "checkbox";
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      let dir = "";
      if (k === "ArrowUp" || (!typing && k === "w")) dir = "up";
      else if (k === "ArrowDown" || (!typing && k === "s") || (typing && k === "Enter")) dir = "down";
      else if (!typing && (k === "ArrowLeft" || k === "a")) dir = "left";
      else if (!typing && (k === "ArrowRight" || k === "d")) dir = "right";
      if (k === "Backspace" && (!typing || !(cur as HTMLInputElement).value)) {
        e.preventDefault();
        const sc = screenRef.current;
        if (sc === "create" || sc === "join" || sc === "garage") {
          setError("");
          setScreen("racer");
        } else if (sc === "racer") setScreen("menu");
        else if (sc === "menu") document.querySelector<HTMLElement>("[data-kart-back]")?.click();
        return;
      }
      if (!dir) return;
      e.preventDefault();
      if (!cur) {
        // nothing is highlighted yet: start on the first box to fill in, or else the first big button (SOLO RACE on the first page)
        (all.find((el) => el.tagName === "INPUT") ?? all.find((el) => el.tagName === "BUTTON" && !el.hasAttribute("data-map")) ?? all[0]).focus();
        return;
      }
      const mid = (el: HTMLElement) => {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      };
      const c = mid(cur);
      let best: HTMLElement | null = null, score = Infinity;
      for (const el of all) {
        if (el === cur) continue;
        const m = mid(el), dx = m.x - c.x, dy = m.y - c.y;
        let sc2 = Infinity;
        if (dir === "up" && dy < -6) sc2 = -dy * 4 + Math.abs(dx);
        if (dir === "down" && dy > 6) sc2 = dy * 4 + Math.abs(dx);
        if (dir === "left" && dx < -6 && Math.abs(dy) < 14) sc2 = -dx;
        if (dir === "right" && dx > 6 && Math.abs(dy) < 14) sc2 = dx;
        if (sc2 < score) {
          score = sc2;
          best = el;
        }
      }
      if (best) {
        best.focus();
        best.scrollIntoView({ block: "nearest" });
      }
    };
    // "true": hear the key before the text boxes do (they keep their keys away from the game)
    window.addEventListener("keydown", down, true);
    return () => window.removeEventListener("keydown", down, true);
  }, []);
  const [copied, setCopied] = useState("");
  const [local, setLocal] = useState(false);
  // the forms (the name and link are remembered for next time)
  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const [code, setCode] = useState("");
  const [owner, setOwner] = useState("");
  const [stream, setStream] = useState(false);
  const [bots, setBots] = useState(true);
  const [track, setTrack] = useState(0); // which track: solo, and the lobby you host
  // Until the game has loaded all its maps the canvas is black: a picture of the picked map is shown instead.
  const [gameReady, setGameReady] = useState(false);
  const [loadGone, setLoadGone] = useState(false); // (the loading picture has faded out)
  useEffect(() => {
    if (!gameReady) return;
    const id = window.setTimeout(() => setLoadGone(true), 700);
    return () => window.clearTimeout(id);
  }, [gameReady]);
  const trackNow = useRef(0);
  trackNow.current = track;
  useEffect(() => {
    if (gameReady) return;
    const id = window.setInterval(() => {
      const g = gameRef.current;
      if (g && g.isReady) {
        g.setTrack(trackNow.current); // (a map picked while it was still loading)
        setGameReady(true);
      }
    }, 150);
    return () => window.clearInterval(id);
  }, [gameReady]);
  const [needLink, setNeedLink] = useState(false); // the song box only shows after a stream lobby asked for it

  // ---- start the game, read ?join=CODE and ?local
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = new KartGame(canvas, pixelFont);
    game.overlay = true;
    // the rows of the game's pause menu (Esc): KART MENU, LEAVE / CLOSE LOBBY, GAME MENU
    const leaveLobby = () => {
      sessionRef.current?.leave();
      sessionRef.current = null;
      setView(null);
    };
    game.onMenu = () => {
      game.toLobby();
      setScreen("menu");
    };
    game.onLeave = () => {
      leaveLobby();
      game.toLobby();
      setScreen("menu");
    };
    game.onGameMenu = () => {
      leaveLobby();
      try {
        sessionStorage.setItem("pinkmane-open-games", "1");
      } catch {}
      window.location.href = "/";
    };
    gameRef.current = game;
    game.start();
    const q = new URLSearchParams(window.location.search);
    setLocal(q.has("local"));
    // local test mode only: lets a test script reach the game
    if (q.has("local")) (window as unknown as { pinkKart: unknown }).pinkKart = { game, session: () => sessionRef.current };
    try {
      setName(localStorage.getItem("pinkkart-name") ?? "");
      setLink(localStorage.getItem("pinkkart-link") ?? "");
    } catch {}
    const j = cleanCode(q.get("join") ?? "");
    if (j) {
      setCode(j);
      setScreen("join");
      try {
        if (localStorage.getItem("pinkkart-link")) setNeedLink(true);
      } catch {}
      if (q.has("auto")) setAuto("join"); // (PINKMANE WORLD's wheel sent you: straight into the lobby)
    }
    // PINKMANE WORLD's wheel landed on PINK KART: PINKMANE's stream lobby is made right away, on a map picked at random
    if (q.has("hoststream")) {
      try {
        setName("PINKMANE");
        setOwner(localStorage.getItem("pinkrun-owner") ?? "");
      } catch {}
      setStream(true);
      setBots(false);
      const t = Math.floor(Math.random() * TRACKS.length);
      setTrack(t);
      game.setTrack(t);
      setScreen("create");
      setAuto("create");
    }
    return () => {
      sessionRef.current?.leave();
      game.destroy();
    };
  }, [pixelFont]);

  // PHONES: shrink the menu box until all of it fits on the screen (measured again after every change and every turn)
  useEffect(() => {
    if (!window.matchMedia("(hover: none) and (pointer: coarse)").matches) return;
    const fit = () => {
      const el = document.querySelector<HTMLElement>(".pk-panel");
      if (!el) return;
      el.style.setProperty("zoom", "1");
      const r = el.getBoundingClientRect();
      const k = Math.min(1, (window.innerHeight - 12) / Math.max(1, r.height), (window.innerWidth - 12) / Math.max(1, r.width));
      el.style.setProperty("zoom", String(Math.max(0.4, k)));
    };
    fit();
    const timers = [window.setTimeout(fit, 150), window.setTimeout(fit, 600)];
    window.addEventListener("resize", fit);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("resize", fit);
    };
  });

  // the map picker (and the game shows the picked map behind the menu)
  const pickTrack = (t: number) => {
    setTrack(t);
    gameRef.current?.setTrack(t);
    sessionRef.current?.setTrack(t);
  };
  // in somebody else's lobby: show the track the host picked
  const hostTrack = view && !view.isHost && view.phase === "lobby" ? view.track : -1;
  useEffect(() => {
    if (hostTrack >= 0) gameRef.current?.setTrack(hostTrack);
  }, [hostTrack]);

  // a short SoundCloud link (the app's share button, also for PRIVATE songs): the site opens it and swaps in the full link
  useEffect(() => {
    const v = link.trim();
    if (!/on\.soundcloud\.com\//i.test(v)) return;
    const t = window.setTimeout(() => {
      fetch("/api/link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ link: v }) })
        .then((r) => r.json())
        .then((j: { link?: string }) => {
          if (typeof j.link === "string") setLink((cur) => (cur.trim() === v ? j.link! : cur));
        })
        .catch(() => {});
    }, 500);
    return () => clearTimeout(t);
  }, [link]);

  const remember = () => {
    try {
      localStorage.setItem("pinkkart-name", cleanRacerName(name));
      if (link) localStorage.setItem("pinkkart-link", link);
    } catch {}
  };

  const openSession = async (mode: "create" | "join") => {
    const game = gameRef.current;
    if (!game || busy) return;
    setError("");
    const n = cleanRacerName(name);
    if (!n) return setError("TYPE A NAME");
    if (mode === "join" && cleanCode(code).length !== 4) return setError("THE CODE IS 4 LETTERS");
    // the song link is only sent when the song box is showing (a stream lobby asked for it)
    const song = mode === "join" && (needLink || local) ? link : "";
    if (song && !cleanMusicLink(song)) return setError("THAT LINK ISN'T SOUNDCLOUD, YOUTUBE OR SPOTIFY");
    setBusy(true);
    try {
      const s = await Session.open({ mode, name: n, link: song || undefined, code: cleanCode(code), stream, bots, owner: owner || undefined, local });
      remember();
      s.attach(game);
      if (mode === "create") s.setTrack(track);
      sessionRef.current = s;
      s.subscribe((v) => setView(v));
      setScreen("online");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "SOMETHING WENT WRONG";
      if (mode === "join" && msg.includes("LINK") && !needLink) {
        // a stream lobby: now the song box appears
        setNeedLink(true);
        setError("THIS IS A STREAM LOBBY: PASTE YOUR SONG LINK");
      } else setError(msg);
    } finally {
      setBusy(false);
    }
  };

  // sent here by PINKMANE WORLD: the lobby is made / joined by itself, once the form above is filled in
  const [auto, setAuto] = useState<"" | "create" | "join">("");
  useEffect(() => {
    if (!auto || busy || !name) return;
    if (auto === "join" && (cleanCode(code).length !== 4 || !link || !(needLink || local))) return;
    if (auto === "create" && !stream) return;
    setAuto("");
    void openSession(auto);
  }, [auto, name, code, link, stream, owner, needLink, busy]);

  const leave = () => {
    sessionRef.current?.leave();
    sessionRef.current = null;
    setView(null);
    gameRef.current?.toLobby();
    setScreen("menu");
  };

  const copy = (what: string, label: string) => {
    navigator.clipboard?.writeText(what).then(
      () => {
        setCopied(label);
        window.setTimeout(() => setCopied(""), 1500);
      },
      () => {},
    );
  };

  // ---- the solo race hides the menu; the pause menu's KART MENU row brings it back (game.onMenu)
  // SOLO DIFFICULTY: remembered on this device
  const [diff, setDiff] = useState<Difficulty>("MEDIUM");
  useEffect(() => {
    try {
      const d = localStorage.getItem("pinkkart-difficulty");
      if (d === "EASY" || d === "MEDIUM" || d === "HARD") setDiff(d);
    } catch {}
  }, []);
  const pickDiff = (d: Difficulty) => {
    setDiff(d);
    try {
      localStorage.setItem("pinkkart-difficulty", d);
    } catch {}
  };
  // WHO YOU DRIVE AS: remembered on this device (online, the lobby tells everyone else too)
  const [driver, setDriver] = useState("mane");
  useEffect(() => {
    try {
      const d = localStorage.getItem("pinkkart-driver");
      if (isDriver(d)) setDriver(d);
    } catch {}
  }, []);
  useEffect(() => {
    if (gameRef.current) gameRef.current.driver = driver;
  }, [driver]);
  const pickDriver = (d: string) => {
    setDriver(d);
    try {
      localStorage.setItem("pinkkart-driver", d);
    } catch {}
  };
  // YOUR CAR AND ITS PAINT (the garage): remembered on this device, the paint separately for each car
  const [car, setCar] = useState("kart");
  const [paint, setPaint] = useState<Paint>({});
  const [part, setPart] = useState<PaintKey>("body");
  useEffect(() => {
    const c = savedCar();
    setCar(c);
    setPaint(savedPaint(c));
  }, []);
  const pickCar = (c: string) => {
    setCar(c);
    saveCar(c);
    setPaint(savedPaint(c));
  };
  const paintPart = (k: PaintKey, hex: string | null) => {
    const next = { ...paint };
    if (hex) next[k] = hex;
    else delete next[k];
    setPaint(next);
    savePaint(car, next);
  };
  const look = lookOf(driver, car, paint);
  useEffect(() => {
    if (gameRef.current) gameRef.current.look = look;
  }, [look]);
  // each driver's little portrait: the front view of their kart, cut out of its 3D sheet (16 views x 9 pictures)
  const PORTRAIT: Record<string, { file: string; w: number; h: number }> = {
    mane: { file: "/kart/kart3d-mane.png", w: 864, h: 1344 },
    tomb: { file: "/kart/kart3d-tomb.png", w: 864, h: 1600 },
    bmp: { file: "/kart/kart3d-bmp.png", w: 864, h: 1600 },
    bobo: { file: "/kart/kart3d-bobo.png", w: 864, h: 1600 },
  };
  const portrait = (id: string) => {
    const p = PORTRAIT[id];
    const fw = p.w / 9, fh = p.h / 16, k = 0.44;
    return (
      <span
        aria-hidden="true"
        style={{
          display: "block",
          width: fw * k,
          height: fh * k,
          margin: "0 auto 4px",
          backgroundImage: `url(${p.file})`,
          backgroundSize: `${p.w * k}px ${p.h * k}px`,
          backgroundPosition: `${-fw * 3 * k}px ${-fh * 8 * k}px`,
          imageRendering: "pixelated",
        }}
      />
    );
  };
  const solo = () => {
    if (gameRef.current) {
      gameRef.current.driver = driver;
      gameRef.current.look = look;
    }
    gameRef.current?.startSolo(track, diff);
    setScreen("none");
  };

  // PINKMANE WORLD's stage show (open in another tab of this browser) asks which STREAM lobby you're hosting,
  // so its banner can show the code and a JOIN button to everyone in the world
  // (and when you host it as PINKMANE, it also goes over the internet, so the world can be on another device: laptop, iPad...)
  const lobbyCode = view && view.isHost && view.stream ? view.code : "";
  const asOwner = view?.isHost && view.stream && owner && cleanRacerName(name).replace(/[^A-Z]/g, "") === "PINKMANE" ? owner : "";
  useEffect(() => {
    if (!lobbyCode) return;
    let bc: BroadcastChannel | null = null, stop = false;
    const tell = () => toWorld({ kind: "kart-lobby", code: lobbyCode });
    try {
      bc = new BroadcastChannel("pinkmane-show");
      bc.onmessage = (e) => e.data?.kind === "ask" && tell();
    } catch {}
    tell();
    if (asOwner) {
      let room = "PUBLIC";
      try {
        room = localStorage.getItem("pw-show-room") || "PUBLIC";
      } catch {}
      worldNet(local)
        .connect({ name: "PINKMANE", room, owner: asOwner, sendOnly: true })
        .then((l) => {
          if (stop) return l.wire.close();
          setWorldWire(l.wire);
          tell();
        })
        .catch(() => {});
    }
    // say it again every 10 s, for a world that opens later
    const again = window.setInterval(tell, 10000);
    return () => {
      stop = true;
      clearInterval(again);
      bc?.close();
      setWorldWire(null);
    };
  }, [lobbyCode, asOwner, local]);

  // the lobby chat (a small box bottom left: open on a wide screen, a 💬 button on a phone)
  const [chatOpen, setChatOpen] = useState(false);
  const [chatText, setChatText] = useState("");
  const [chatNote, setChatNote] = useState("");
  const [chatRead, setChatRead] = useState(0);
  const chatLogRef = useRef<HTMLDivElement>(null);
  const lastChatN = view && view.chat.length ? view.chat[view.chat.length - 1].n : 0;
  const chatUnread = view ? view.chat.filter((c) => c.n > chatRead && !c.me).length : 0;
  useEffect(() => {
    setChatOpen(window.innerWidth >= 1180);
  }, []);
  useEffect(() => {
    if (chatOpen) setChatRead(lastChatN);
    if (chatLogRef.current) chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
  }, [lastChatN, chatOpen]);
  const sendChat = () => {
    const ses = sessionRef.current;
    if (!ses || !chatText.trim()) return;
    const why = ses.say(chatText);
    setChatNote(why);
    if (!why) setChatText("");
  };

  // came here from PINKMANE WORLD's JOIN THE RACE button
  const [fromWorld, setFromWorld] = useState(false);
  useEffect(() => {
    try {
      // (only when you really just came from there: the note is a few hours old at most. An old one is thrown away.)
      // the surest sign: PINKMANE WORLD's links say so in the address (?auto=1 from the wheel, ?w=1 from JOIN THE RACE),
      // and this tab remembers it for every heat after that
      const q = new URLSearchParams(window.location.search);
      if (q.has("auto") || q.has("w")) sessionStorage.setItem("pw-kart-tab", "1");
      const tab = sessionStorage.getItem("pw-kart-tab") === "1";
      const fresh = localStorage.getItem("pw-kart-from") === "1" && Date.now() - Number(localStorage.getItem("pw-kart-from-t") || 0) < 4 * 3600 * 1000;
      if (!fresh) localStorage.removeItem("pw-kart-from");
      setFromWorld(fresh || tab);
    } catch {}
  }, []);

  // ...or this is the lobby PINKMANE WORLD's show is running right now (the world tells this browser its code), even if
  // the note above got lost: its racers still get "back to the world"
  const [showKart, setShowKart] = useState("");
  useEffect(() => {
    try {
      const o = JSON.parse(localStorage.getItem("pw-show-kart") || "null");
      if (o && typeof o.code === "string" && Date.now() - Number(o.at || 0) < 4 * 3600 * 1000) setShowKart(o.code);
    } catch {}
  }, []);
  const worldRace = fromWorld || (!!view && view.stream && !!showKart && view.code === showKart);

  // ...and when the race is over, you're taken back to the world's stage by yourself after a few seconds
  const backToWorld = (where?: unknown) => {
    try {
      localStorage.setItem("pw-spawn", where === "chill" ? "chill" : "stage");
      localStorage.removeItem("pw-kart-from");
    } catch {}
    window.location.href = "/games/pink-world";
  };
  const [backIn, setBackIn] = useState(-1); // seconds left (-1 = not counting, -2 = you chose to stay)
  // YOU WON (top 2, with a song link): pick where your song plays in the world, the chill room or the stage
  const iWon = !!view && view.phase === "results" && worldRace && !view.isHost && (view.results || []).filter((r) => !r.bot && r.time !== null).slice(0, 2).some((r) => r.id === view.me);
  const pickVenue = (v: "chill" | "stage") => {
    try {
      localStorage.setItem("pw-venue", JSON.stringify({ v, at: Date.now() }));
    } catch {}
    backToWorld(v);
  };
  const resultsUp = !!view && view.phase === "results" && !view.isHost && worldRace && !iWon;
  useEffect(() => {
    if (!resultsUp) {
      setBackIn(-1);
      return;
    }
    setBackIn(7);
    const t = window.setInterval(() => setBackIn((n) => (n > 0 ? n - 1 : n)), 1000);
    return () => clearInterval(t);
  }, [resultsUp]);
  useEffect(() => {
    if (backIn === 0) backToWorld();
  }, [backIn]);

  // STREAM LOBBY: after a race the winner's song plays right here, for everybody in the lobby (the game's own music
  // waits). Not when this lobby belongs to PINKMANE WORLD's show: there the song plays on the world's stage.
  const winSong = view && view.phase === "results" && view.stream && view.winner?.link ? view.winner.link : "";
  const [playHere, setPlayHere] = useState(false); // (PINKMANE with the world open presses PLAY HERE himself, so it never plays twice)
  const [songOff, setSongOff] = useState(false);
  useEffect(() => {
    setPlayHere(false);
    setSongOff(false);
  }, [winSong]);
  const songBox = winSong && !worldRace && !songOff && (!asOwner || playHere) ? songPlayer(winSong) : null;
  const songOn = !!songBox;
  useEffect(() => {
    gameRef.current?.songPlaying(songOn);
    return () => gameRef.current?.songPlaying(false);
  }, [songOn]);

  const s = sessionRef.current;
  const isHost = !!view?.isHost;
  const inRace = !!view && view.phase === "race" && view.racing.includes(view.me);
  const myLine = view ? view.players.findIndex((p) => p.id === view.me) : -1;

  // ---------------------------------------------------------------- pieces of the menus
  const font = `${pixelFont}, ui-monospace, monospace`;
  // THE LITTLE PICTURES ON THE MENU BUTTONS, drawn dot by dot. "#" = a dark dot, "o" = a white dot, "e" = the joint's glowing tip,
  // "." = nothing. SOLO = one racer, CREATE = three racers and a plus, JOIN = an arrow into three racers.
  // Every racer has a joint, and a little smoke rises off its tip and wiggles (the moves are in the <style> further down).
  const RACER = [".o.o.o..", ".ooooo..", ".#####..", "#######.", "#..#..#.", "#######.", ".#####oe", "..###...", ".#####..", "#######."];
  const PLUS = ["", "", "", "..#..", "..#..", "#####", "..#..", "..#..", "", ""];
  const ARROW = ["", "", "", "..#..", "...#.", "#####", "...#.", "..#..", "", ""];
  const ICONS: Record<string, string[][]> = { solo: [RACER], create: [RACER, RACER, RACER, PLUS], join: [ARROW, RACER, RACER, RACER] };
  const icon = (kind: string) => {
    const parts = ICONS[kind] ?? [];
    const D = 2; // how big one dot is (in screen pixels)
    const dots: ReactNode[] = [];
    let x0 = 0, racer = 0;
    parts.forEach((g, n) => {
      const w = Math.max(...g.map((r) => r.length));
      g.forEach((row, y) =>
        row.split("").forEach((ch, x) => {
          if (ch === ".") return;
          dots.push(<rect key={`${n}-${y}-${x}`} className={ch === "e" ? "pk-ember" : undefined} x={x0 + x} y={y} width={1} height={1} fill={ch === "o" ? "#ffffff" : ch === "e" ? "#ff8a3c" : INK} />);
        }),
      );
      if (g === RACER) {
        // three puffs of smoke, one after the other, from the joint's tip; every racer starts at a different moment
        for (let k = 0; k < 3; k++)
          dots.push(<rect key={`${n}-smoke-${k}`} className="pk-smoke" x={x0 + 7} y={5} width={1} height={1} fill="#ffffff" style={{ animationDelay: `${-(racer * 0.55 + k * 0.6)}s` }} />);
        racer++;
      }
      x0 += w + 1;
    });
    const w = x0 - 1;
    return (
      <svg className="pk-ico" width={w * D} height={10 * D} viewBox={`0 0 ${w} 10`} shapeRendering="crispEdges" aria-hidden="true" style={{ display: "block", overflow: "visible" }}>
        {dots}
      </svg>
    );
  };
  const btn = (label: string, onClick: () => void, opts: { big?: boolean; off?: boolean; dim?: boolean; icon?: string } = {}) => (
    <button
      onClick={onClick}
      disabled={opts.off}
      style={{
        fontFamily: font,
        fontSize: opts.big ? 14 : 10,
        padding: opts.big ? "12px 16px" : "8px 10px",
        color: opts.dim ? PALE : INK,
        background: opts.off ? "#5a4a66" : opts.dim ? "transparent" : PINK,
        border: `2px solid ${opts.dim ? PALE : PINK}`,
        boxShadow: opts.dim ? "none" : `0 3px 0 ${PALE}`,
        cursor: opts.off ? "default" : "pointer",
        width: opts.big ? "100%" : undefined,
        letterSpacing: 1,
      }}
    >
      {opts.icon ? (
        // the words stay in the middle of the button; the picture hangs just to the right of them
        <span style={{ position: "relative", display: "inline-block" }}>
          {label}
          <span style={{ position: "absolute", left: "100%", top: "50%", transform: "translateY(-50%)", marginLeft: 10 }}>{icon(opts.icon)}</span>
        </span>
      ) : (
        label
      )}
    </button>
  );
  const field = (label: string, value: string, set: (v: string) => void, opts: { place?: string; max?: number; upper?: boolean; type?: string } = {}) => (
    <label style={{ display: "block", marginTop: 12 }}>
      <div style={{ fontSize: 8, color: PALE, marginBottom: 6, opacity: 0.85 }}>{label}</div>
      <input
        value={value}
        type={opts.type ?? "text"}
        maxLength={opts.max ?? 300}
        placeholder={opts.place}
        onChange={(e) => set(opts.upper ? e.target.value.toUpperCase() : e.target.value)}
        onKeyDown={(e) => e.stopPropagation()}
        autoCapitalize={opts.upper ? "characters" : "off"}
        autoComplete="off"
        spellCheck={false}
        style={{
          width: "100%",
          boxSizing: "border-box",
          fontFamily: font,
          fontSize: 12,
          padding: "9px 10px",
          color: PALE,
          background: "rgba(0,0,0,0.5)",
          border: `2px solid ${PALE}`,
          outline: "none",
        }}
      />
    </label>
  );
  const toggle = (label: string, note: string, on: boolean, set: (v: boolean) => void) => (
    <button
      onClick={() => set(!on)}
      style={{ display: "flex", gap: 10, alignItems: "flex-start", marginTop: 12, background: "none", border: "none", padding: 0, cursor: "pointer", textAlign: "left", fontFamily: font, color: PALE }}
    >
      <span style={{ flex: "none", width: 16, height: 16, border: `2px solid ${PALE}`, background: on ? PINK : "transparent", marginTop: 1 }} />
      <span>
        <span style={{ fontSize: 10 }}>{label}</span>
        <span style={{ display: "block", fontSize: 7, opacity: 0.7, marginTop: 4, lineHeight: 1.6 }}>{note}</span>
      </span>
    </button>
  );
  const panel = (children: ReactNode, wide = false) => (
    <div
      className="pk-panel"
      data-wide={wide ? "1" : undefined}
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
        width: wide ? "min(600px, 94vw)" : "min(380px, 92vw)",
        maxHeight: "90vh",
        overflowY: "auto",
        padding: 18,
        boxSizing: "border-box",
        background: "rgba(14,4,26,0.95)",
        border: `2px solid ${PINK}`,
        boxShadow: `0 0 0 2px ${INK}, 0 6px 0 ${INK}`,
        fontFamily: font,
        color: PALE,
      }}
    >
      {children}
    </div>
  );
  // CHOOSE THE MAP: one little screen per map with a moving preview (public/kart/preview-trackN.webp)
  const maps = (picked: number, onPick?: (i: number) => void, onGo?: (i: number) => void) => (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 9, textAlign: "center", marginBottom: 8, color: PALE }}>{onPick ? "CHOOSE THE MAP" : "THE MAP"}</div>
      <div className="pk-maps" style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(3, TRACKS.length)}, 1fr)`, gap: 8 }}>
        {TRACKS.map((t, i) => (
          <button
            key={t.id}
            data-map
            onClick={onPick ? () => (onGo ?? onPick)(i) : undefined}
            // moving the keyboard highlight onto a map picks it straight away (no need to press Enter)
            onFocus={onPick ? () => i !== picked && onPick(i) : undefined}
            disabled={!onPick}
            style={{
              padding: 0,
              background: INK,
              border: `3px solid ${i === picked ? PINK : "rgba(236,230,255,0.35)"}`,
              boxShadow: i === picked ? `0 3px 0 ${PALE}` : "none",
              cursor: onPick ? "pointer" : "default",
              opacity: i === picked || onPick ? 1 : 0.45,
              fontFamily: font,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/kart/preview-${t.id}.webp`} alt={t.name} draggable={false} style={{ display: "block", width: "100%", aspectRatio: "16 / 9", imageRendering: "pixelated", filter: i === picked ? "none" : "brightness(0.6)" }} />
            <div style={{ fontSize: 7, padding: "6px 2px", color: i === picked ? INK : PALE, background: i === picked ? PINK : "transparent" }}>{t.name}</div>
          </button>
        ))}
      </div>
    </div>
  );
  const title = (t: string, sub?: string) => (
    <div style={{ textAlign: "center", marginBottom: 14 }}>
      <div style={{ fontSize: 18, color: PINK, textShadow: `2px 2px 0 ${INK}` }}>{t}</div>
      {sub && <div style={{ fontSize: 7, marginTop: 8, opacity: 0.75, lineHeight: 1.7 }}>{sub}</div>}
    </div>
  );
  const errorLine = error && <div style={{ marginTop: 12, fontSize: 8, color: "#ff7a7a", lineHeight: 1.6 }}>{error}</div>;
  const needsOwner = cleanRacerName(name).replace(/[^A-Z]/g, "").includes("PINKMANE");

  // ---------------------------------------------------------------- what's on screen
  let overlay: ReactNode = null;

  if (screen === "menu")
    overlay = panel(
      <>
        {title("PINK KART", local ? "LOCAL TEST MODE" : undefined)}
        {maps(track, pickTrack, (i) => {
          pickTrack(i);
          setScreen("racer");
        })}
        {btn("NEXT: YOUR RACER →", () => setScreen("racer"), { big: true })}
      </>,
      true,
    );

  // YOUR RACER. On top: what you drive (left the car, right the choices). Under the line: how you play.
  // Only ONE button is solid pink here, the one that starts the race. What you picked has a pink edge.
  if (screen === "racer") {
    const label = (t: string) => <div style={{ fontSize: 7, letterSpacing: 1, color: "#3ce8f0", marginBottom: 6 }}>{t}</div>;
    const pick = (on: boolean): CSSProperties => ({
      fontFamily: font,
      fontSize: 8,
      minWidth: 0,
      padding: "9px 2px",
      whiteSpace: "nowrap",
      color: on ? "#ffffff" : "rgba(236,230,255,0.7)",
      background: on ? "rgba(255,70,200,0.28)" : "rgba(255,255,255,0.05)",
      border: `2px solid ${on ? PINK : "rgba(236,230,255,0.22)"}`,
      boxShadow: on ? `inset 0 -3px 0 ${PINK}` : "none",
      cursor: "pointer",
    });
    const row = (n: number): CSSProperties => ({ display: "grid", gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, gap: 6 });
    const lobby = (t: string, go: () => void) => (
      <button
        onClick={go}
        style={{ fontFamily: font, fontSize: 10, minWidth: 0, padding: "12px 8px", color: "#3ce8f0", background: "rgba(60,232,240,0.08)", border: "2px solid #3ce8f0", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, whiteSpace: "nowrap" }}
      >
        {t}
      </button>
    );
    overlay = panel(
      <>
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <button onClick={() => setScreen("menu")} style={{ justifySelf: "start", fontFamily: font, fontSize: 8, padding: "7px 8px", color: PALE, background: "none", border: "2px solid rgba(236,230,255,0.35)", cursor: "pointer", whiteSpace: "nowrap" }}>
            ← MAPS
          </button>
          <div style={{ fontSize: 16, color: PINK, textShadow: `2px 2px 0 ${INK}`, whiteSpace: "nowrap" }}>YOUR RACER</div>
          <div style={{ justifySelf: "end", fontSize: 7, lineHeight: 1.6, textAlign: "right", opacity: 0.8 }}>{TRACKS[track]?.name ?? ""}</div>
        </div>
        <div className="pk-racer">
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", background: "rgba(0,0,0,0.35)", border: "2px solid rgba(236,230,255,0.14)", padding: "8px 6px 10px" }}>
            <CarSpin look={look} scale={2.1} />
            <button onClick={() => setScreen("garage")} style={{ ...pick(false), color: PALE, padding: "9px 14px", marginTop: 12 }}>
              PAINT YOUR CAR
            </button>
          </div>
          <div style={{ display: "grid", gap: 12, alignContent: "space-between", minWidth: 0 }}>
            <div>
              {label("DRIVER")}
              <div style={row(DRIVERS.length)} aria-label="Driver">
                {DRIVERS.map((d) => (
                  <button key={d.id} onClick={() => pickDriver(d.id)} aria-pressed={driver === d.id} style={{ ...pick(driver === d.id), fontSize: 6, letterSpacing: 0, padding: "4px 0 8px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", overflow: "hidden" }}>
                    {portrait(d.id)}
                    {d.name}
                  </button>
                ))}
              </div>
            </div>
            <div>
              {label("CAR")}
              <div style={row(CAR_MODELS.length)} aria-label="Car">
                {CAR_MODELS.map((m) => (
                  <button key={m.id} onClick={() => pickCar(m.id)} aria-pressed={car === m.id} style={pick(car === m.id)}>
                    {m.name}
                  </button>
                ))}
              </div>
            </div>
            <div>
              {/* how good the computer racers are (solo races) */}
              {label("COMPUTER RACERS")}
              <div style={row(3)} aria-label="Difficulty">
                {(["EASY", "MEDIUM", "HARD"] as Difficulty[]).map((d) => (
                  <button key={d} onClick={() => pickDiff(d)} aria-pressed={diff === d} style={pick(diff === d)}>
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div style={{ height: 2, background: "rgba(236,230,255,0.16)", margin: "16px 0" }} />
        {btn("SOLO RACE", solo, { big: true, icon: "solo" })}
        <div className="pk-friends">
          {lobby("CREATE LOBBY", () => (setError(""), setScreen("create")))}
          {lobby("JOIN LOBBY", () => (setError(""), setScreen("join")))}
        </div>
      </>,
      true,
    );
  }

  // THE GARAGE: pick a part, pick a colour; the car turns on the turntable (drag it to look round)
  if (screen === "garage") {
    const own = !paint[part];
    const list = part === "flame" ? FLAME_SWATCHES : SWATCHES;
    overlay = panel(
      <>
        {title("GARAGE", `${CAR_MODELS.find((m) => m.id === car)?.name ?? ""} · ${DRIVERS.find((d) => d.id === driver)?.name ?? ""}`)}
        <CarSpin look={look} scale={2.4} flames={part === "flame"} />
        <div style={{ fontSize: 6, textAlign: "center", opacity: 0.6, margin: "4px 0 10px" }}>DRAG TO SPIN</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginBottom: 10 }} aria-label="Part">
          {PAINT_PARTS.map((pp) => (
            <span key={pp.key} style={{ display: "grid" }}>
              {btn(pp.label, () => setPart(pp.key), { dim: part !== pp.key })}
            </span>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(30px, 1fr))", gap: 6 }} aria-label="Colour">
          <button
            onClick={() => paintPart(part, null)}
            title="THE DRIVER'S OWN COLOUR"
            style={{ height: 30, fontFamily: font, fontSize: 6, color: PALE, background: "repeating-linear-gradient(45deg, #2a1838, #2a1838 4px, #3a2850 4px, #3a2850 8px)", border: `3px solid ${own ? "#ffffff" : "rgba(236,230,255,0.3)"}`, cursor: "pointer" }}
          >
            OWN
          </button>
          {list.map((h) => (
            <button
              key={h}
              onClick={() => paintPart(part, h)}
              aria-label={`#${h}`}
              style={{ height: 30, background: `#${h}`, border: `3px solid ${paint[part] === h ? "#ffffff" : "rgba(18,4,28,0.9)"}`, boxShadow: paint[part] === h ? `0 0 0 2px ${PINK}` : "none", cursor: "pointer" }}
            />
          ))}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
          {btn("DONE", () => setScreen("racer"), { big: true })}
          {btn("RESET ALL", () => (setPaint({}), savePaint(car, {})), { dim: true })}
        </div>
      </>,
    );
  }

  if (screen === "create")
    overlay = panel(
      <>
        {title("CREATE LOBBY", "YOU GET A 4-LETTER CODE. SEND IT TO YOUR FRIENDS.")}
        {field("YOUR NAME", name, setName, { max: 12, upper: true, place: "NAME" })}
        {needsOwner && field("OWNER CODE (TO RACE AS PINKMANE)", owner, setOwner, { type: "password" })}
        {toggle("STREAM MODE", "VIEWERS MUST GIVE A NAME + A SOUNDCLOUD, YOUTUBE OR SPOTIFY LINK. 8 RACE AT A TIME, THE REST WAIT IN LINE. THE WINNER'S SONG PLAYS FOR EVERYONE IN THE LOBBY AFTER EACH RACE.", stream, (v) => {
          setStream(v);
          if (v) setBots(false);
        })}
        {toggle("FILL WITH BOTS", `EMPTY SEATS GET A BOT, UP TO 6 KARTS.`, bots, setBots)}
        {errorLine}
        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          {btn(busy ? "..." : "CREATE", () => openSession("create"), { big: true, off: busy })}
          {btn("BACK", () => setScreen("racer"), { dim: true })}
        </div>
      </>,
    );

  if (screen === "join")
    overlay = panel(
      <>
        {title("JOIN LOBBY")}
        {field("LOBBY CODE", code, (v) => setCode(cleanCode(v)), { max: 4, upper: true, place: "ABCD" })}
        {field("YOUR NAME", name, setName, { max: 12, upper: true, place: "NAME" })}
        {(needLink || local) && field("YOUR SONG", link, setLink, { place: "SOUNDCLOUD / YOUTUBE / SPOTIFY LINK" })}
        {needsOwner && field("OWNER CODE (TO RACE AS PINKMANE)", owner, setOwner, { type: "password" })}
        {errorLine}
        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          {btn(busy ? "..." : "JOIN", () => openSession("join"), { big: true, off: busy })}
          {btn("BACK", () => setScreen("racer"), { dim: true })}
        </div>
      </>,
    );

  if (screen === "online" && view && s) {
    const ended = view.phase === "kicked" || view.phase === "full" || view.phase === "gone";
    if (ended)
      overlay = panel(
        <>
          {title(view.phase === "kicked" ? "YOU GOT KICKED" : view.phase === "full" ? "LOBBY FULL" : "THE LOBBY CLOSED", view.phase === "gone" ? "THE HOST LEFT OR LOST THE CONNECTION." : undefined)}
          {btn("BACK TO MENU", leave, { big: true })}
        </>,
      );
    else if (view.phase === "lobby")
      overlay = panel(
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: 8, opacity: 0.75 }}>{view.stream ? "STREAM LOBBY" : "LOBBY"} CODE</div>
              <div style={{ fontSize: 34, color: PINK, letterSpacing: 6, textShadow: `3px 3px 0 ${INK}`, marginTop: 6 }}>{view.code}</div>
              <div style={{ fontSize: 7, opacity: 0.7, marginTop: 6 }}>PINKMANE.SITE/GAMES/PINK-KART</div>
            </div>
            <div style={{ display: "grid", gap: 8 }}>
              {btn(copied === "join" ? "COPIED!" : "COPY JOIN LINK", () => copy(s.joinLink, "join"), { dim: true })}
              <div style={{ fontSize: 7, opacity: 0.7, textAlign: "right" }}>{view.live ? "● CONNECTED" : "○ CONNECTING..."}</div>
            </div>
          </div>

          <div style={{ marginTop: 16, fontSize: 8, opacity: 0.75 }}>
            {view.players.length} IN THE LOBBY{view.players.length > MAX_RACERS ? ` · ${MAX_RACERS} RACE NEXT, THE REST WAIT` : ""}
          </div>
          <div style={{ marginTop: 8, maxHeight: "34vh", overflowY: "auto", border: `2px solid rgba(236,230,255,0.25)` }}>
            {view.players.map((p, i) => (
              <div key={p.id}>
                {i === MAX_RACERS && <div style={{ fontSize: 7, padding: "6px 8px", background: "rgba(255,70,200,0.18)" }}>── IN LINE FOR THE NEXT RACE ──</div>}
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 8px", fontSize: 10, background: p.id === view.me ? "rgba(255,70,200,0.15)" : "transparent" }}>
                  <span style={{ width: 22, opacity: 0.6, fontSize: 8 }}>{i + 1}</span>
                  <span style={{ flex: 1, color: p.host ? PINK : PALE }}>
                    {p.name}
                    {p.host ? " ★" : ""}
                    {p.id === view.me ? " (YOU)" : ""}
                  </span>
                  {isHost && p.link && (
                    <a href={p.link} target="_blank" rel="noopener noreferrer" style={{ fontSize: 7, color: PALE, opacity: 0.8 }}>
                      {musicSite(p.link)}
                    </a>
                  )}
                  {isHost && !p.host && btn("KICK", () => s.kick(p.id), { dim: true })}
                </div>
              </div>
            ))}
          </div>

          {isHost ? (
            <>
              <div style={{ marginTop: 14 }}>{maps(view.track, pickTrack)}</div>
              {!view.stream && toggle("FILL WITH BOTS", "EMPTY SEATS GET A BOT, UP TO 6 KARTS.", view.bots, (v) => s.setBots(v))}
              <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                {btn("START RACE", () => s.start(), { big: true, off: view.players.length < 2 && !view.bots })}
                {btn("CLOSE LOBBY", leave, { dim: true })}
              </div>
              {view.players.length < 2 && !view.bots && <div style={{ fontSize: 7, marginTop: 10, opacity: 0.7 }}>WAITING FOR SOMEONE TO JOIN (OR TURN ON BOTS)</div>}
            </>
          ) : (
            <div style={{ display: "flex", gap: 10, marginTop: 16, alignItems: "center" }}>
              <div style={{ flex: 1, fontSize: 8, lineHeight: 1.7 }}>
                WAITING FOR THE HOST TO START
                <div style={{ opacity: 0.75 }}>TRACK: {TRACKS[view.track]?.name ?? "?"}</div>
                {myLine >= MAX_RACERS && <div style={{ color: PINK }}>YOU'RE #{myLine + 1} IN LINE</div>}
              </div>
              {btn("LEAVE", leave, { dim: true })}
            </div>
          )}
        </>,
        true,
      );
    else if (view.phase === "race" && !inRace)
      overlay = panel(
        <>
          {title("RACE ON NOW", "YOU'RE IN LINE FOR THE NEXT ONE. STAY ON THIS PAGE.")}
          <div style={{ fontSize: 8, textAlign: "center", opacity: 0.8 }}>{myLine >= 0 ? `YOU'RE #${myLine + 1} IN LINE` : ""}</div>
          <div style={{ marginTop: 14 }}>{btn("LEAVE", leave, { dim: true })}</div>
        </>,
      );
    else if (view.phase === "results") {
      // one strip along the bottom, so the results list above stays readable
      const w = view.stream ? view.winner : null;
      overlay = (
        <>
        {songBox && (
          <div style={{ position: "absolute", left: "50%", bottom: 118, transform: "translateX(-50%)", width: "min(620px, 96vw)", boxSizing: "border-box", background: "rgba(14,4,26,0.94)", border: "2px solid #ff46c8", boxShadow: `0 4px 0 ${INK}`, padding: 6, fontFamily: font, color: PALE }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 8, padding: "2px 2px 6px" }}>
              <span>♪ THE WINNER'S SONG · {view.winner?.name}</span>
              <button onClick={() => setSongOff(true)} style={{ font: "inherit", fontSize: 8, color: PALE, background: "transparent", border: `1px solid ${PALE}`, padding: "3px 6px", cursor: "pointer" }}>✕ STOP</button>
            </div>
            <iframe key={songBox.src} src={songBox.src} title="The winner's song" allow="autoplay; encrypted-media" style={{ display: "block", width: "100%", height: songBox.height, border: 0 }} />
          </div>
        )}
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: 10,
            transform: "translateX(-50%)",
            width: "min(620px, 96vw)",
            display: "flex",
            gap: 12,
            alignItems: "center",
            padding: w ? 10 : 0,
            boxSizing: "border-box",
            background: w ? "rgba(14,4,26,0.94)" : "transparent",
            border: w ? "2px solid #ffe23c" : "none",
            boxShadow: w ? `0 4px 0 ${INK}` : "none",
            fontFamily: font,
            color: PALE,
          }}
        >
          {w && (
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 7, opacity: 0.8 }}>{songBox ? "NOW PLAYING · THE WINNER" : "THE WINNER'S SONG"}</div>
              <div style={{ fontSize: 16, color: "#ffe23c", marginTop: 5, textShadow: `2px 2px 0 ${INK}`, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{w.name}</div>
              <div style={{ fontSize: 7, marginTop: 5, opacity: 0.75, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{w.link ?? "NO LINK"}</div>
            </div>
          )}
          {w?.link && (
            <div style={{ display: "grid", gap: 6 }}>
              {asOwner && !playHere && !worldRace && songPlayer(w.link) && btn("▶ PLAY HERE", () => setPlayHere(true))}
              {btn(`OPEN ON ${musicSite(w.link)}`, () => window.open(w.link, "_blank", "noopener,noreferrer"), { dim: !!songBox })}
              {!songBox && btn(copied === "song" ? "COPIED!" : "COPY LINK", () => copy(w.link!, "song"), { dim: true })}
            </div>
          )}
          <div style={{ flex: w ? "none" : 1, display: "flex", justifyContent: "center" }}>
            {isHost ? (
              <div style={{ display: "grid", gap: 6, justifyItems: "center" }}>
                {btn(view.stream ? "NEXT HEAT · NEXT MAP" : "BACK TO LOBBY", () => { if (view.stream) s.setTrack((view.track + 1) % TRACKS.length); s.next(); }, { big: !w })}
                {view.stream && showKart === view.code && <div style={{ fontSize: 7, opacity: 0.85 }}>🏆 THE TOP 2 ARE PICKING · CHILL ROOM OR STAGE</div>}
              </div>
            ) : (
              <div style={{ display: "grid", gap: 6, justifyItems: "center" }}>
                {iWon && (
                  <div style={{ display: "grid", gap: 8, justifyItems: "center", padding: 10, background: "rgba(14,4,26,0.92)", border: "2px solid #ffe23c" }}>
                    <div style={{ fontSize: 14, color: "#ffe23c", textShadow: `2px 2px 0 ${INK}` }}>🏆 YOU WIN!</div>
                    <div style={{ fontSize: 8 }}>WHERE DO YOU WANT YOUR SONG PLAYED?</div>
                    <div style={{ display: "flex", gap: 8 }}>
                      {(["chill", "stage"] as const).map((v) => (
                        <button key={v} onClick={() => pickVenue(v)} style={{ fontFamily: font, color: PALE, background: "rgba(255,255,255,0.06)", border: "2px solid #3ce8f0", padding: 6, cursor: "pointer", display: "grid", gap: 4, width: 150 }}>
                          <img alt="" src={v === "chill" ? "/previews/world-chill.webp" : "/previews/world-stage.webp"} style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover" }} />
                          <span style={{ fontSize: 10 }}>{v === "chill" ? "🛋 CHILL ROOM" : "🎤 STAGE"}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {worldRace && !iWon && btn(backIn > 0 ? `◀ BACK TO THE STAGE IN ${backIn}` : "◀ BACK TO PINKMANE WORLD", backToWorld, { big: true })}
                {backIn > 0 && btn("STAY HERE", () => setBackIn(-2), { dim: true })}
                <div style={{ fontSize: 8, padding: 10, background: "rgba(14,4,26,0.85)" }}>{worldRace ? "THE TOP 2 GET PLAYED IN PINKMANE WORLD" : view.stream ? "THE HOST STARTS THE NEXT HEAT ON A NEW MAP" : "WAITING FOR THE HOST..."}</div>
              </div>
            )}
          </div>
        </div>
        </>
      );
    }
  }

  // a small MENU button at the bottom while racing (phones have no Esc key)
  const racing = screen === "none" || (screen === "online" && inRace);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#07060c", overflow: "hidden", touchAction: "none", userSelect: "none", fontFamily: font }} className="pk-root">
      <canvas ref={canvasRef} style={{ display: "block", width: "100%", height: "100%", imageRendering: "pixelated" }} aria-label="PINK KART" />
      {/* WHILE THE MAPS ARE LOADING: a soft, dark version of the picked map with a small bar at the bottom. It fades out
          when the game is there. (The little preview picture used to be blown up to the whole screen: giant pixels.) */}
      {!loadGone && (
        <div className="pk-load" aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#12041c", pointerEvents: "none", opacity: gameReady ? 0 : 1 }}>
          <img
            src={`/kart/preview-${TRACKS[track]?.id ?? "track1"}.webp`}
            alt=""
            draggable={false}
            style={{ position: "absolute", left: "-6%", top: "-6%", width: "112%", height: "112%", objectFit: "cover", filter: "blur(26px) brightness(0.55) saturate(1.15)" }}
          />
          <div style={{ position: "absolute", left: "50%", bottom: 22, width: 130, marginLeft: -65, textAlign: "center", fontSize: 7, color: PALE }}>
            <div style={{ marginBottom: 7 }}>WARMING UP</div>
            <div style={{ height: 5, background: "rgba(0,0,0,0.5)", border: `1px solid ${PALE}`, overflow: "hidden" }}>
              <div className="pk-load-bar" style={{ width: "40%", height: "100%", background: PINK }} />
            </div>
          </div>
        </div>
      )}
      <GamepadBridge mode={() => gameRef.current?.padMode() ?? "menu"} font={font} />
      <BackToWorld font={font} />
      {/* the highlight for keyboard play, and slightly fatter letters everywhere */}
      <style>{`.pk-nav button:focus, .pk-nav input:focus, .pk-nav a:focus { outline: 3px solid #ffffff !important; outline-offset: 2px; }
.pk-root, .pk-root button, .pk-root input { -webkit-text-stroke: 0.5px currentColor; }
.pk-smoke { animation: pk-smoke 1.8s steps(2, end) infinite; }
@keyframes pk-smoke {
  0% { transform: translate(0px, 0px); opacity: 0.95; }
  25% { transform: translate(1px, -2px); opacity: 0.85; }
  50% { transform: translate(0px, -4px); opacity: 0.65; }
  75% { transform: translate(1px, -6px); opacity: 0.4; }
  100% { transform: translate(0px, -8px); opacity: 0; }
}
.pk-ember { animation: pk-ember 1.4s ease-in-out infinite; }
@keyframes pk-ember { 0%, 100% { fill: #ff8a3c; } 50% { fill: #ffe23c; } }
@media (max-width: 420px) { .pk-ico { display: none !important; } }
.pk-thumbs { display: none; }
@media (hover: none) and (pointer: coarse) { .pk-keys { display: none; } .pk-thumbs { display: block; }  .pk-menu-btn { display: none !important; } }
/* PHONES: every menu box is shrunk until ALL of it fits on the screen (see the "fit" effect), so nothing needs scrolling.
   Sideways the wide boxes may use more of the screen's width. And no moving map behind the menus: a plain dark backdrop. */
.pk-racer { display: grid; grid-template-columns: 226px minmax(0, 1fr); gap: 14px; }
.pk-friends { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 14px; }
@media (max-width: 540px) { .pk-racer, .pk-friends { grid-template-columns: minmax(0, 1fr); } }
.pk-load { transition: opacity 0.6s ease; }
.pk-load-bar { animation: pk-load 1.1s steps(8, end) infinite; }
@keyframes pk-load { from { transform: translateX(-100%); } to { transform: translateX(250%); } }
.pk-backdrop { display: none; }
@media (hover: none) and (pointer: coarse) {
  .pk-panel { max-height: none !important; overflow: visible !important; padding: 12px !important; }
  .pk-backdrop { display: block; position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 40%, #3a0f48 0%, #1a0626 55%, #0a0312 100%); }
}
@media (hover: none) and (pointer: coarse) and (orientation: landscape) {
  .pk-panel[data-wide] { width: min(800px, 90vw) !important; }
}
/* a sideways phone: the maps in 5 columns, so NEXT is on the screen without scrolling */
@media (orientation: landscape) and (max-height: 520px) { .pk-maps { grid-template-columns: repeat(5, 1fr) !important; gap: 5px !important; } }
@media (prefers-reduced-motion: reduce) { .pk-smoke, .pk-ember, .pk-load-bar { animation: none; } }`}</style>
      {/* phones: a plain backdrop behind the menus instead of the moving map (the maps show in the little pictures) */}
      {overlay && screen !== "none" && !inRace && <div className="pk-backdrop" />}
      <div ref={navRef} className="pk-nav" style={{ touchAction: "auto", userSelect: "text" }}>{overlay}</div>
      {/* the lobby chat: in the lobby, on the results, and while you wait in line (not while you race) */}
      {view && s && (view.phase === "lobby" || view.phase === "results" || (view.phase === "race" && !inRace)) && (
        <div style={{ position: "fixed", left: 10, bottom: view.phase === "results" ? 92 : 10, zIndex: 30, fontFamily: font, color: PALE, touchAction: "auto", userSelect: "text" }}>
          {chatOpen ? (
            <div style={{ width: "min(280px, 78vw)", background: "rgba(14,4,26,0.94)", border: `2px solid ${PINK}`, boxShadow: `0 4px 0 ${INK}`, padding: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 8, marginBottom: 6 }}>
                <span style={{ color: PINK }}>LOBBY CHAT</span>
                <button onClick={() => setChatOpen(false)} style={{ fontFamily: font, fontSize: 8, background: "none", border: "none", color: PALE, cursor: "pointer", padding: 4 }}>
                  HIDE ✕
                </button>
              </div>
              <div ref={chatLogRef} style={{ height: 120, overflowY: "auto", display: "grid", alignContent: "end", gap: 5, fontSize: 8, lineHeight: 1.5, overflowWrap: "anywhere" }}>
                {view.chat.length === 0 && <div style={{ opacity: 0.5 }}>SAY HI...</div>}
                {view.chat.map((c) => (
                  <div key={c.n}>
                    <span style={{ color: c.host ? PINK : c.me ? "#ffe23c" : "#3ce8f0" }}>
                      {c.name}
                      {c.host ? " ★" : ""}:
                    </span>{" "}
                    {c.text}
                  </div>
                ))}
              </div>
              {chatNote && <div style={{ fontSize: 7, color: "#ffe23c", marginTop: 4 }}>{chatNote}</div>}
              <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
                <input
                  value={chatText}
                  maxLength={80}
                  placeholder="TYPE + ENTER"
                  onChange={(e) => setChatText(e.target.value)}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === "Enter") sendChat();
                  }}
                  onKeyUp={(e) => e.stopPropagation()}
                  style={{ flex: 1, minWidth: 0, fontFamily: font, fontSize: 8, padding: 8, background: "rgba(0,0,0,0.5)", color: PALE, border: `2px solid rgba(236,230,255,0.4)`, outline: "none" }}
                />
                <button onClick={sendChat} style={{ fontFamily: font, fontSize: 9, background: PINK, color: INK, border: "none", padding: "0 10px", cursor: "pointer" }}>
                  ▶
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => {
                setChatOpen(true);
                setChatRead(view.chat.length ? view.chat[view.chat.length - 1].n : 0);
              }}
              style={{ fontFamily: font, fontSize: 9, padding: "9px 11px", background: "rgba(14,4,26,0.94)", color: PALE, border: `2px solid ${chatUnread ? "#ffe23c" : PINK}`, boxShadow: `0 4px 0 ${INK}`, cursor: "pointer" }}
            >
              💬 CHAT{chatUnread ? ` (${chatUnread})` : ""}
            </button>
          )}
        </div>
      )}
      {/* back to the main site, straight into its game list (hidden while racing: it would cover the lap counter) */}
      {!racing && (
      <Link
        href="/"
        data-kart-back
        onClick={() => {
          try {
            sessionStorage.setItem("pinkmane-open-games", "1");
          } catch {}
        }}
        style={{
          // (below the phone's status bar and notch, and on top of the menu, so a thumb can always reach it)
          position: "absolute",
          left: "max(12px, env(safe-area-inset-left))",
          top: "max(10px, env(safe-area-inset-top))",
          zIndex: 30,
          padding: "10px 12px",
          touchAction: "manipulation",
          fontFamily: font,
          fontSize: 9,
          textShadow: `1px 1px 0 ${INK}`,
          color: PALE,
          background: "rgba(10,8,18,0.6)",
          border: `2px solid ${PALE}`,
          textDecoration: "none",
          opacity: 0.7,
        }}
      >
        ← GAMES
      </Link>
      )}
      {racing && (
        <button
          className="pk-menu-btn" // (hidden on phones: they have the PAUSE button, top left)
          onClick={() => gameRef.current?.openMenu()}
          style={{
            position: "absolute",
            left: "50%",
            bottom: "max(8px, env(safe-area-inset-bottom))",
            zIndex: 30,
            transform: "translateX(-50%)",
            padding: "6px 10px",
            fontFamily: font,
            fontSize: 9,
            textShadow: `1px 1px 0 ${INK}`,
            color: PALE,
            background: "rgba(10,8,18,0.6)",
            border: `2px solid ${PALE}`,
            opacity: 0.7,
            cursor: "pointer",
          }}
        >
          MENU
        </button>
      )}
    </div>
  );
}
