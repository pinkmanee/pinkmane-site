// PINK LUDO: playing together (and alone).
//
// ONE PLAYER IS THE HOST (whoever made the lobby). Only the host runs the rules (game/ludo/rules.ts) and rolls the dice;
// everyone else sends "roll" / "pick this token" and shows whatever the host sends back. Ably stamps every message with who
// sent it, so nobody can roll for someone else or pretend to be the host.
//
// Channel on Ably: ludo:CODE (the site hands out a pass for just that one channel: app/api/ludo/token/route.ts).
// Messages:
//   hi   {name}           someone opens the lobby
//   hb   {}               "I'm still here" (every 6 s)
//   bye  {}               someone closes the page
//   roll {}  pick {t}     a player's turn
//   c    {text}           chat
//   e    {i}              an emoji reaction (which one of EMOJIS)
//   st   {...}            the host: the whole lobby / game (after every change, and every 5 s)
//
// Message use: a 4-player game is roughly 500 moves, so about 2,000-3,000 Ably messages. Fine for the free plan.
//
// OFFLINE: the same thing with no internet at all, against the computer or friends on the same screen.
// LOCAL TEST (pinkmane.site/games/pink-ludo?local): online between tabs of one browser, without Ably.

import { AblyWire, LocalWire, Pass, type Packet, type Wire } from "../kart/net";
import { cleanChat } from "../kart/online";
import { cleanMusicLink, cleanRacerName } from "../kart/links";
import { toWorld } from "../kart/toworld";
import { COLORS, cpuPick, move, newGame, roll, seatLeft, SEATS, type Game, type Seat } from "./rules";

export const TURN_SECONDS = 30; // online: after this the host plays your turn for you (so nobody can stall the game)
const CPU_ROLL_MS = 650;
const STEP_MS = 120; // one square of a token's walk (the page animates at this speed)

// the reactions you can throw while you play
export const EMOJIS = ["😂", "😡", "😭", "🔥", "💀", "👏", "🍃", "💗"];
export type Reaction = { id: number; seat: number; emoji: string; at: number };
export type ChatLine = { name: string; text: string; seat: number; at: number };
export type View = {
  mode: "offline" | "online";
  code: string;
  me: string;
  isHost: boolean;
  live: boolean;
  hostGone: boolean;
  phase: "lobby" | "game";
  seats: Seat[];
  per: number;
  game: Game | null;
  people: Record<string, string>; // id -> name, everyone in the lobby (players and watchers)
  turnEnds: number; // online: when the current turn runs out (Date.now() time), 0 = no timer
  chat: ChatLine[];
  reactions: Reaction[]; // the last few emoji reactions (the page floats them up from that player's corner)
  error: string;
};

const newId = () => {
  let s = "";
  const a = "abcdefghijklmnopqrstuvwxyz0123456789";
  for (let i = 0; i < 14; i++) s += a[Math.floor(Math.random() * a.length)];
  return s;
};
const off = (): Seat => ({ kind: "off", id: "", name: "" });
const dice = () => {
  // a fair dice roll (crypto when there is one)
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const b = new Uint8Array(1);
    do crypto.getRandomValues(b);
    while (b[0] >= 252);
    return (b[0] % 6) + 1;
  }
  return 1 + Math.floor(Math.random() * 6);
};
const stepsOf = (g: Game) => {
  const l = g.last;
  if (!l) return 0;
  return l.from < 0 ? 1 : l.to - l.from;
};

// link: your song (SoundCloud / YouTube / Spotify). Only used in PINKMANE's stage show: the winner's song gets played in PINKMANE WORLD.
export type OpenOptions = { mode: "create" | "join" | "offline"; name: string; code?: string; owner?: string; local?: boolean; link?: string };

export class LudoSession {
  view: View;
  private listeners = new Set<(v: View) => void>();
  private wire: Wire | null = null;
  private seen = new Map<string, number>(); // host: when each person last said something
  private hostId: string;
  private lastSt = 0;
  private timer = 0;
  private botTimer = 0;
  private closed = false;
  private ticks = 0;
  private links = new Map<string, string>(); // host: everyone's song link (for the stage show)
  private myLink = "";
  private lastEmoji = 0;
  private emojiN = 0;
  private toldWorld = 0; // host: the game (by its move count) whose results were sent to the world
  private onUnload = () => this.close();

  static async open(o: OpenOptions): Promise<LudoSession> {
    const id = newId();
    const name = cleanRacerName(o.name) || "PLAYER";
    const link = cleanMusicLink(o.link ?? "") ?? "";
    if (o.mode === "offline") return new LudoSession(id, name, "", true, id, null, false, true, "");
    if (o.local) {
      const code = o.mode === "create" ? Array.from({ length: 4 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random() * 24)]).join("") : (o.code ?? "").toUpperCase();
      return new LudoSession(id, name, code, o.mode === "create", o.mode === "create" ? id : "", null, true, false, link);
    }
    const ask = async (action: string, extra: Record<string, unknown>) => {
      const res = await fetch("/api/ludo/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id, name, owner: o.owner, ...extra }),
      });
      let j: any = {};
      try {
        j = await res.json();
      } catch {}
      if (!res.ok) throw new Error(j.error || `SOMETHING WENT WRONG (${res.status})`);
      return j as { code: string; token: string; expires: number; host: string; name: string };
    };
    const j = await ask(o.mode, { code: o.code });
    const pass = new Pass(j.token, j.expires, () => ask("renew", { code: j.code }));
    return new LudoSession(id, j.name || name, j.code, j.host === id, j.host, pass, false, false, link);
  }

  private constructor(me: string, name: string, code: string, isHost: boolean, hostId: string, pass: Pass | null, local: boolean, offline: boolean, link: string) {
    this.hostId = hostId;
    this.myLink = link;
    if (link) this.links.set(me, link);
    const seats = [0, 1, 2, 3].map(() => off());
    if (isHost) seats[0] = { kind: "human", id: me, name };
    if (offline) seats[2] = { kind: "cpu", id: "cpu2", name: "CPU" };
    this.view = {
      mode: offline ? "offline" : "online",
      code,
      me,
      isHost,
      live: offline,
      hostGone: false,
      phase: "lobby",
      seats,
      per: 4,
      game: null,
      people: { [me]: name },
      turnEnds: 0,
      chat: [],
      reactions: [],
      error: "",
    };
    if (!offline) {
      const ch = `ludo:${code}`;
      this.wire = local ? new LocalWire(ch, me) : new AblyWire(ch, me, pass!);
      this.wire.onPacket = (p) => this.packet(p);
      this.wire.onStatus = (live) => this.set({ live });
      if (!isHost) window.setTimeout(() => this.send("hi", { name, link }), 300);
      this.timer = window.setInterval(() => this.tick(), 1000);
      window.addEventListener("pagehide", this.onUnload);
    }
    this.seen.set(me, Date.now());
  }

  subscribe(f: (v: View) => void) {
    this.listeners.add(f);
    f(this.view);
    return () => {
      this.listeners.delete(f);
    };
  }
  private set(p: Partial<View>) {
    this.view = { ...this.view, ...p };
    this.listeners.forEach((f) => f(this.view));
  }
  private send(n: string, d: Record<string, unknown> = {}) {
    this.wire?.send(n, d, n === "st" ? { latest: true } : undefined);
  }

  // ---------------------------------------------------------------- what the page calls
  mySeats(): number[] {
    const g = this.view.game;
    const seats = g ? g.seats : this.view.seats;
    return seats.map((s, i) => (s.kind === "human" && s.id === this.view.me ? i : -1)).filter((i) => i >= 0);
  }
  myTurn(): boolean {
    const g = this.view.game;
    if (!g || g.phase === "over") return false;
    const s = g.seats[g.turn];
    return s.kind === "human" && s.id === this.view.me;
  }

  // host: click an empty seat. Online: OPEN -> CPU -> OPEN. Offline: CPU -> FRIEND (same screen) -> OFF -> CPU.
  toggleSeat(i: number) {
    if (!this.view.isHost || this.view.phase !== "lobby" || i === 0) return;
    const seats = this.view.seats.map((s) => ({ ...s }));
    const s = seats[i];
    if (this.view.mode === "offline") {
      if (s.kind === "cpu") seats[i] = { kind: "human", id: this.view.me, name: `${COLORS[i].name} PLAYER` };
      else if (s.kind === "human") seats[i] = off();
      else seats[i] = { kind: "cpu", id: `cpu${i}`, name: "CPU" };
    } else {
      if (s.kind === "human") return; // a real player sits there (the host can kick them instead)
      seats[i] = s.kind === "cpu" ? off() : { kind: "cpu", id: `cpu${i}`, name: "CPU" };
    }
    this.hostSet({ seats });
  }
  kick(i: number) {
    if (!this.view.isHost || this.view.phase !== "lobby" || i === 0) return;
    const s = this.view.seats[i];
    if (s.kind !== "human" || s.id === this.view.me) return;
    const seats = this.view.seats.map((x) => ({ ...x }));
    seats[i] = off();
    this.hostSet({ seats });
  }
  setPer(per: number) {
    if (!this.view.isHost || this.view.phase !== "lobby") return;
    this.hostSet({ per: per === 2 ? 2 : 4 });
  }
  canStart() {
    return this.view.seats.filter((s) => s.kind !== "off").length >= 2;
  }
  start() {
    if (!this.view.isHost || this.view.phase !== "lobby" || !this.canStart()) return;
    const g = newGame(this.view.seats, this.view.per);
    this.hostSet({ phase: "game", game: g });
    this.afterChange();
  }
  backToLobby() {
    if (!this.view.isHost) return;
    clearTimeout(this.botTimer);
    // people who left mid-game lose their seat; the computer players stay
    const seats = (this.view.game?.seats ?? this.view.seats).map((s) => (s.left ? off() : { ...s, left: undefined }));
    // people who were watching get the free seats
    for (const [id, name] of Object.entries(this.view.people)) {
      if (seats.some((s) => s.kind === "human" && s.id === id)) continue;
      const free = seats.findIndex((s) => s.kind === "off");
      if (free < 0) break;
      seats[free] = { kind: "human", id, name };
    }
    this.hostSet({ phase: "lobby", game: null, seats, turnEnds: 0 });
  }
  roll() {
    if (!this.myTurn() || this.view.game!.phase !== "roll") return;
    if (this.view.isHost) this.hostRoll();
    else this.send("roll");
  }
  pick(t: number) {
    if (!this.myTurn() || this.view.game!.phase !== "move") return;
    if (this.view.isHost) this.hostMove(t);
    else this.send("pick", { t });
  }
  say(text: string) {
    const t = cleanChat(text);
    if (!t || this.view.mode === "offline") return;
    this.addChat(this.view.me, t);
    this.send("c", { text: t });
  }
  // throw an emoji (everyone sees it float up from your corner). At most one every 0.6 s.
  react(i: number) {
    if (!EMOJIS[i] || Date.now() - this.lastEmoji < 600) return;
    this.lastEmoji = Date.now();
    this.addReaction(this.view.me, i);
    if (this.view.mode === "online") this.send("e", { i });
  }
  private addReaction(id: string, i: number) {
    const g = this.view.game;
    const seats = g ? g.seats : this.view.seats;
    let seat = seats.findIndex((s) => s.kind === "human" && s.id === id);
    // friends on one screen: it comes from whoever's turn it is
    if (this.view.mode === "offline" && g && g.seats[g.turn].kind === "human") seat = g.turn;
    const now = Date.now();
    this.set({ reactions: [...this.view.reactions.filter((r) => now - r.at < 2500), { id: ++this.emojiN, seat, emoji: EMOJIS[i], at: now }].slice(-12) });
  }
  close() {
    if (this.closed) return;
    this.closed = true;
    this.send(this.view.isHost ? "end" : "bye");
    clearInterval(this.timer);
    clearTimeout(this.botTimer);
    window.removeEventListener("pagehide", this.onUnload);
    window.setTimeout(() => this.wire?.close(), 400);
  }

  // ---------------------------------------------------------------- the host's side
  private hostSet(p: Partial<View>) {
    this.set(p);
    this.broadcast();
  }
  private broadcast() {
    if (!this.wire || !this.view.isHost) return;
    this.lastSt = Date.now();
    const v = this.view;
    this.send("st", { phase: v.phase, seats: v.seats, per: v.per, game: v.game, people: v.people, turnEnds: v.turnEnds ? v.turnEnds - Date.now() : 0 });
  }
  private hostRoll() {
    const g = this.view.game;
    if (!g || g.phase !== "roll") return;
    this.hostSet({ game: roll(g, dice()) });
    this.afterChange(700);
  }
  private hostMove(t: number) {
    const g = this.view.game;
    if (!g || g.phase !== "move") return;
    const g2 = move(g, t);
    if (g2 === g) return;
    this.hostSet({ game: g2 });
    this.afterChange(250 + stepsOf(g2) * STEP_MS);
  }
  // after every change: let a computer player go, and (online) start the turn timer
  private afterChange(wait = 0) {
    clearTimeout(this.botTimer);
    const g = this.view.game;
    if (!g || g.phase === "over") {
      if (this.view.turnEnds) this.hostSet({ turnEnds: 0 });
      // PINKMANE WORLD's stage show: tell the world who won (and their songs, which PINKMANE approves before they play)
      if (g && this.view.mode === "online" && this.toldWorld !== g.moves) {
        this.toldWorld = g.moves;
        const top = g.places
          .filter((s) => g.seats[s].kind === "human")
          .slice(0, 2)
          .map((s) => ({ name: g.seats[s].name, link: this.links.get(g.seats[s].id) ?? "" }));
        toWorld({ kind: "ludo-results", code: this.view.code, top });
      }
      return;
    }
    const seat = g.seats[g.turn];
    if (seat.kind === "cpu") {
      this.botTimer = window.setTimeout(() => {
        const now = this.view.game;
        if (!now || now !== g) return;
        if (now.phase === "roll") this.hostRoll();
        else this.hostMove(cpuPick(now));
      }, wait + CPU_ROLL_MS);
      return;
    }
    if (this.view.mode === "online") {
      const ends = Date.now() + wait + TURN_SECONDS * 1000;
      this.set({ turnEnds: ends });
      this.broadcast();
      this.botTimer = window.setTimeout(() => {
        const now = this.view.game;
        if (!now || now !== g) return;
        // too slow: the host plays this one turn for them
        if (now.phase === "roll") this.hostRoll();
        else this.hostMove(cpuPick(now));
      }, wait + TURN_SECONDS * 1000);
    }
  }
  private seatOf(id: string) {
    return this.view.seats.findIndex((s) => s.kind === "human" && s.id === id);
  }

  // ---------------------------------------------------------------- messages
  private packet(p: Packet) {
    const d = p.d ?? {};
    if (p.n === "c") {
      const t = cleanChat(d.text);
      if (t) this.addChat(p.from, t);
      if (this.view.isHost) this.seen.set(p.from, Date.now());
      return;
    }
    if (p.n === "e") {
      if (Number.isInteger(d.i) && p.from !== this.view.me) this.addReaction(p.from, d.i);
      if (this.view.isHost) this.seen.set(p.from, Date.now());
      return;
    }
    if (this.view.isHost) return this.hostPacket(p, d);
    // everyone else only listens to the host (local test mode: whoever sends the board first is the host)
    if (!this.hostId && p.n === "st") this.hostId = p.from;
    if (p.from !== this.hostId) return;
    if (p.n === "end") return this.set({ hostGone: true });
    if (p.n === "st") {
      this.lastSt = Date.now();
      this.set({
        phase: d.phase === "game" ? "game" : "lobby",
        seats: Array.isArray(d.seats) ? d.seats.slice(0, SEATS) : this.view.seats,
        per: d.per === 2 ? 2 : 4,
        game: d.game ?? null,
        people: d.people && typeof d.people === "object" ? d.people : this.view.people,
        turnEnds: typeof d.turnEnds === "number" && d.turnEnds > 0 ? Date.now() + d.turnEnds : 0,
        hostGone: false,
      });
    }
  }
  private hostPacket(p: Packet, d: any) {
    const from = p.from;
    this.seen.set(from, Date.now());
    if (p.n === "hi") {
      const name = cleanRacerName(d.name) || "PLAYER";
      const link = cleanMusicLink(typeof d.link === "string" ? d.link : "");
      if (link) this.links.set(from, link);
      else this.links.delete(from);
      const people = { ...this.view.people, [from]: name };
      let seats = this.view.seats;
      // a free seat (in the lobby), otherwise they watch
      if (this.view.phase === "lobby" && this.seatOf(from) < 0) {
        const free = seats.findIndex((s) => s.kind === "off");
        if (free >= 0) {
          seats = seats.map((s) => ({ ...s }));
          seats[free] = { kind: "human", id: from, name };
        }
      }
      this.hostSet({ people, seats });
      return;
    }
    if (p.n === "hb") return;
    if (p.n === "bye") return this.drop(from);
    const g = this.view.game;
    if (!g || g.phase === "over") return;
    const seat = g.seats[g.turn];
    if (seat.kind !== "human" || seat.id !== from) return; // not their turn
    if (p.n === "roll") this.hostRoll();
    else if (p.n === "pick" && Number.isInteger(d.t)) this.hostMove(d.t);
  }
  // someone left: free their lobby seat, or let a computer player finish their game
  private drop(id: string) {
    if (id === this.view.me) return;
    this.seen.delete(id);
    const people = { ...this.view.people };
    delete people[id];
    if (this.view.phase === "lobby") {
      const seats = this.view.seats.map((s) => (s.kind === "human" && s.id === id ? off() : s));
      this.hostSet({ people, seats });
      return;
    }
    let g = this.view.game;
    if (g) g.seats.forEach((s, i) => s.kind === "human" && s.id === id && (g = seatLeft(g!, i)));
    this.hostSet({ people, game: g });
    // if it was their turn, the computer goes now
    if (g && g.seats[g.turn].kind === "cpu") this.afterChange();
  }

  private addChat(id: string, text: string) {
    const name = this.view.people[id] ?? "?";
    const g = this.view.game;
    const seats = g ? g.seats : this.view.seats;
    const seat = seats.findIndex((s) => s.kind === "human" && s.id === id);
    this.set({ chat: [...this.view.chat, { name, text, seat, at: Date.now() }].slice(-40) });
  }

  private tick() {
    const now = Date.now();
    if (this.view.isHost) {
      // anyone silent for 20 s is gone
      for (const [id, t] of this.seen) if (id !== this.view.me && now - t > 20000) this.drop(id);
      if (now - this.lastSt > 5000) this.broadcast();
    } else {
      if (++this.ticks % 6 === 0) this.send("hb");
      // no word from the host for 16 s
      if (this.lastSt && now - this.lastSt > 16000 && !this.view.hostGone) this.set({ hostGone: true });
      if (!this.lastSt && now - (this.seen.get(this.view.me) ?? now) > 12000 && !this.view.error) this.set({ error: "NO ONE IS HOSTING THAT LOBBY" });
    }
  }
}
