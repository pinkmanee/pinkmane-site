// GHOST RACES: everybody runs the SAME track at the same time and sees the others as ghosts. Last one alive / the one
// who got the farthest wins. Used by PINK JUNGLE and PINK JETPACK (app/components/GhostRace.tsx puts it in a game).
//
// ONE PLAYER IS THE HOST (whoever made the lobby). The host presses START, picks the track (a seed number everybody
// builds the same path from) and counts the results. Everyone just tells the others where they are, about 1.5 times
// a second; between two updates a ghost keeps running at the speed it had.
//
// Channel on Ably: race:CODE (the pass comes from app/api/race/token/route.ts).
// Messages:
//   hi  {name, link}        someone opens the lobby            bye {}   someone leaves        hb {}  still here
//   st  {...}               the host: who's here, the phase, the seed
//   go  {seed, n}           the host: race number n starts (3 2 1 on everyone's screen)
//   p   {n, d, x, y, a}     a racer: how far (d), where across (x), how high (y), alive (a = 1 / 0)
//   res {n, rows}           the host: the final order
//   c   {text}              chat
//
// Message use: 15 racers x 1.5 a second for a 90 second race is about 30,000 Ably messages (sent + received).

import { AblyWire, LocalWire, Pass, type Packet, type Wire } from "../kart/net";
import { cleanChat } from "../kart/online";
import { cleanMusicLink, cleanRacerName } from "../kart/links";
import { toWorld } from "../kart/toworld";

export const COUNT_MS = 3500; // 3 2 1 GO
const SEND_MS = 650; // how often you tell the others where you are
const MAX_RACE_MS = 6 * 60 * 1000; // a race is counted after this long at the latest

export type Ghost = { id: string; name: string; d: number; x: number; y: number; alive: boolean; hue: number };
export type Row = { id: string; name: string; d: number };
export type ChatLine = { name: string; text: string; at: number };
export type RaceView = {
  code: string;
  me: string;
  isHost: boolean;
  live: boolean;
  hostGone: boolean;
  phase: "lobby" | "count" | "race" | "results";
  people: Record<string, string>; // id -> name
  seed: number;
  n: number; // which race this is (1, 2, 3...)
  goAt: number; // when the run starts (this device's clock)
  out: boolean; // you're out of this race (or joined in the middle of one)
  rows: Row[]; // the results (results phase), or the live order (race phase)
  chat: ChatLine[];
  error: string;
};
type Track = { d: number; x: number; y: number; alive: boolean; v: number; at: number };

const newId = () => {
  let s = "";
  const a = "abcdefghijklmnopqrstuvwxyz0123456789";
  for (let i = 0; i < 14; i++) s += a[Math.floor(Math.random() * a.length)];
  return s;
};
const hueOf = (id: string) => {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360;
  return h;
};

export type RaceOpen = { mode: "create" | "join"; name: string; code?: string; owner?: string; local?: boolean; link?: string };

export class RaceSession {
  view: RaceView;
  onGo: (() => void) | null = null; // the game: start a fresh run NOW
  private listeners = new Set<(v: RaceView) => void>();
  private wire: Wire;
  private hostId: string;
  private name: string;
  private link: string;
  private seen = new Map<string, number>();
  private links = new Map<string, string>();
  private tracks = new Map<string, Track>(); // where everybody is in this race
  private racers = new Set<string>(); // host: who started this race
  private lastSt = 0;
  private lastSend = 0;
  private sentOut = false;
  private inRace = false; // you started this race (false: you came in while it was running, you watch)
  private raceStart = 0;
  private timer = 0;
  private goTimer = 0;
  private ticks = 0;
  private closed = false;
  private mine: Track = { d: 0, x: 0, y: 0, alive: false, v: 0, at: 0 };
  private onUnload = () => this.close();

  static async open(o: RaceOpen): Promise<RaceSession> {
    const id = newId();
    const name = cleanRacerName(o.name) || "PLAYER";
    const link = cleanMusicLink(o.link ?? "") ?? "";
    if (o.local) {
      const code = o.mode === "create" ? Array.from({ length: 4 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random() * 24)]).join("") : (o.code ?? "").toUpperCase();
      return new RaceSession(id, name, code, o.mode === "create", o.mode === "create" ? id : "", new LocalWire(`race:${code}`, id), link);
    }
    const ask = async (action: string, extra: Record<string, unknown>) => {
      const res = await fetch("/api/race/token", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, id, name, owner: o.owner, ...extra }) });
      let j: any = {};
      try {
        j = await res.json();
      } catch {}
      if (!res.ok) throw new Error(j.error || `SOMETHING WENT WRONG (${res.status})`);
      return j as { code: string; token: string; expires: number; host: string; name: string };
    };
    const j = await ask(o.mode, { code: o.code });
    const pass = new Pass(j.token, j.expires, () => ask("renew", { code: j.code }));
    return new RaceSession(id, j.name || name, j.code, j.host === id, j.host, new AblyWire(`race:${j.code}`, id, pass), link);
  }

  private constructor(me: string, name: string, code: string, isHost: boolean, hostId: string, wire: Wire, link: string) {
    this.hostId = hostId;
    this.name = name;
    this.link = link;
    this.wire = wire;
    if (link) this.links.set(me, link);
    this.view = { code, me, isHost, live: false, hostGone: false, phase: "lobby", people: { [me]: name }, seed: 1, n: 0, goAt: 0, out: false, rows: [], chat: [], error: "" };
    wire.onPacket = (p) => this.packet(p);
    wire.onStatus = (live) => this.set({ live });
    if (!isHost) window.setTimeout(() => this.send("hi", { name, link }), 300);
    this.timer = window.setInterval(() => this.tick(), 1000);
    window.addEventListener("pagehide", this.onUnload);
    this.seen.set(me, Date.now());
  }

  subscribe(f: (v: RaceView) => void) {
    this.listeners.add(f);
    f(this.view);
    return () => {
      this.listeners.delete(f);
    };
  }
  private set(p: Partial<RaceView>) {
    this.view = { ...this.view, ...p };
    this.listeners.forEach((f) => f(this.view));
  }
  private send(n: string, d: Record<string, unknown> = {}) {
    this.wire.send(n, d, n === "st" ? { latest: true } : undefined);
  }

  // ---------------------------------------------------------------- what the game and the lobby call
  // host: START (also "again" from the results)
  start() {
    if (!this.view.isHost || this.view.phase === "count" || this.view.phase === "race") return;
    const seed = 1 + Math.floor(Math.random() * 2000000000);
    const n = this.view.n + 1;
    this.racers = new Set(Object.keys(this.view.people));
    this.send("go", { seed, n });
    this.begin(seed, n);
    this.broadcast();
  }
  backToLobby() {
    if (!this.view.isHost) return;
    this.set({ phase: "lobby", rows: [] });
    this.broadcast();
  }
  private begin(seed: number, n: number) {
    clearTimeout(this.goTimer);
    this.tracks.clear();
    this.sentOut = false;
    this.inRace = true;
    this.mine = { d: 0, x: 0, y: 0, alive: true, v: 0, at: 0 };
    this.raceStart = Date.now() + COUNT_MS;
    this.set({ phase: "count", seed, n, goAt: this.raceStart, out: false, rows: [] });
    this.goTimer = window.setTimeout(() => {
      if (this.view.n !== n || this.view.phase !== "count") return;
      this.set({ phase: "race" });
      this.onGo?.();
    }, COUNT_MS);
  }
  // the game, every frame of a run: how far, where across, how high, still alive
  report(d: number, x: number, y: number, alive: boolean) {
    if (this.view.phase !== "race" || this.view.out) return;
    const now = performance.now();
    this.mine = { d, x, y, alive, v: 0, at: now };
    if (!alive) {
      if (this.sentOut) return;
      this.sentOut = true;
      this.send("p", { n: this.view.n, d: Math.round(d * 10) / 10, x: 0, y: 0, a: 0 });
      this.track(this.view.me, d, 0, 0, false);
      this.set({ out: true });
      this.hostCheck();
      return;
    }
    if (now - this.lastSend < SEND_MS) return;
    this.lastSend = now;
    this.send("p", { n: this.view.n, d: Math.round(d * 10) / 10, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, a: 1 });
    this.track(this.view.me, d, x, y, true);
  }
  // the other racers, where they are right now (between two updates they keep the speed they had)
  ghosts(): Ghost[] {
    const now = performance.now();
    const out: Ghost[] = [];
    for (const [id, t] of this.tracks) {
      if (id === this.view.me) continue;
      const dt = Math.min(1.5, (now - t.at) / 1000);
      out.push({ id, name: this.view.people[id] ?? "?", d: t.alive ? t.d + t.v * dt : t.d, x: t.x, y: t.y, alive: t.alive, hue: hueOf(id) });
    }
    return out;
  }
  // the order right now: you and the ghosts, the farthest first
  order(): Row[] {
    const rows: (Row & { alive: boolean })[] = this.ghosts().map((g) => ({ id: g.id, name: g.name, d: g.d, alive: g.alive }));
    if (this.inRace) rows.push({ id: this.view.me, name: this.name, d: this.mine.d, alive: this.mine.alive });
    return rows.sort((a, b) => b.d - a.d);
  }
  isOut(id: string) {
    const t = this.tracks.get(id);
    return !!t && !t.alive;
  }
  say(text: string) {
    const t = cleanChat(text);
    if (!t) return;
    this.addChat(this.view.me, t);
    this.send("c", { text: t });
  }
  close() {
    if (this.closed) return;
    this.closed = true;
    this.send(this.view.isHost ? "end" : "bye");
    clearInterval(this.timer);
    clearTimeout(this.goTimer);
    window.removeEventListener("pagehide", this.onUnload);
    window.setTimeout(() => this.wire.close(), 400);
  }

  // ---------------------------------------------------------------- inside
  private track(id: string, d: number, x: number, y: number, alive: boolean) {
    const now = performance.now();
    const old = this.tracks.get(id);
    let v = old?.v ?? 0;
    if (old && alive && now - old.at > 100) v = Math.max(0, Math.min(40, (d - old.d) / ((now - old.at) / 1000)));
    this.tracks.set(id, { d, x, y, alive, v: alive ? v : 0, at: now });
  }
  private broadcast() {
    if (!this.view.isHost) return;
    this.lastSt = Date.now();
    const v = this.view;
    this.send("st", { phase: v.phase, people: v.people, seed: v.seed, n: v.n, rows: v.phase === "results" ? v.rows : [], left: v.phase === "count" ? Math.max(0, v.goAt - Date.now()) : 0 });
  }
  // host: is the race over? (everybody who started is out or gone, or it took too long)
  private hostCheck() {
    if (!this.view.isHost || this.view.phase !== "race") return;
    const waiting = [...this.racers].filter((id) => this.view.people[id] && !this.isOut(id));
    if (waiting.length && Date.now() - this.raceStart < MAX_RACE_MS) return;
    const rows: Row[] = [...this.racers]
      .map((id) => ({ id, name: this.view.people[id] ?? this.gone.get(id) ?? "?", d: Math.round((this.tracks.get(id)?.d ?? 0) * 10) / 10 }))
      .sort((a, b) => b.d - a.d);
    this.send("res", { n: this.view.n, rows });
    this.set({ phase: "results", rows });
    this.broadcast();
    // PINKMANE WORLD's stage show: the top 2 and their songs (PINKMANE approves them before they play)
    toWorld({ kind: "ludo-results", code: this.view.code, top: rows.slice(0, 2).map((r) => ({ name: r.name, link: this.links.get(r.id) ?? "" })) });
  }
  private gone = new Map<string, string>(); // host: names of people who left during a race

  private packet(p: Packet) {
    const d = p.d ?? {};
    const from = p.from;
    if (this.view.isHost) this.seen.set(from, Date.now());
    if (p.n === "c") {
      const t = cleanChat(d.text);
      if (t) this.addChat(from, t);
      return;
    }
    if (p.n === "p") {
      if (d.n !== this.view.n || typeof d.d !== "number") return;
      this.track(from, Math.max(0, Math.min(1e6, d.d)), Number(d.x) || 0, Number(d.y) || 0, d.a === 1);
      if (d.a !== 1) this.hostCheck();
      return;
    }
    if (this.view.isHost) {
      if (p.n === "hi") {
        const name = cleanRacerName(d.name) || "PLAYER";
        const link = cleanMusicLink(typeof d.link === "string" ? d.link : "");
        if (link) this.links.set(from, link);
        this.set({ people: { ...this.view.people, [from]: name } });
        this.broadcast();
      } else if (p.n === "bye") this.drop(from);
      return;
    }
    if (from !== this.hostId) {
      if (!this.hostId && p.n === "st") this.hostId = from; // (local test: whoever sends the lobby first is the host)
      else return;
    }
    if (p.n === "end") return this.set({ hostGone: true });
    if (p.n === "go" && typeof d.seed === "number" && typeof d.n === "number") return this.begin(d.seed, d.n);
    if (p.n === "res" && Array.isArray(d.rows)) return this.set({ phase: "results", rows: d.rows.slice(0, 20).map((r: any) => ({ id: String(r.id), name: cleanRacerName(r.name) || "?", d: Number(r.d) || 0 })) });
    if (p.n === "st") {
      this.lastSt = Date.now();
      const people = d.people && typeof d.people === "object" ? (d.people as Record<string, string>) : this.view.people;
      const phase = ["lobby", "count", "race", "results"].includes(d.phase) ? (d.phase as RaceView["phase"]) : "lobby";
      const patch: Partial<RaceView> = { people, hostGone: false };
      // joined in the middle of a race: you watch this one and you're in the next
      if ((phase === "race" || phase === "count") && this.view.phase === "lobby" && this.view.n !== d.n) {
        this.inRace = false;
        this.tracks.clear();
        Object.assign(patch, { phase: "race", n: d.n, seed: d.seed, out: true });
      }
      if (phase === "lobby" && this.view.phase !== "lobby" && this.view.phase !== "count") Object.assign(patch, { phase: "lobby", rows: [] });
      if (phase === "results" && this.view.phase !== "results" && Array.isArray(d.rows)) Object.assign(patch, { phase: "results", rows: d.rows });
      this.set(patch);
    }
  }
  private drop(id: string) {
    if (id === this.view.me || !this.view.people[id]) return;
    this.seen.delete(id);
    this.gone.set(id, this.view.people[id]);
    const people = { ...this.view.people };
    delete people[id];
    const t = this.tracks.get(id);
    if (t) t.alive = false;
    else if (this.racers.has(id)) this.tracks.set(id, { d: 0, x: 0, y: 0, alive: false, v: 0, at: performance.now() });
    this.set({ people });
    this.broadcast();
    this.hostCheck();
  }
  private addChat(id: string, text: string) {
    this.set({ chat: [...this.view.chat, { name: this.view.people[id] ?? "?", text, at: Date.now() }].slice(-40) });
  }
  private tick() {
    const now = Date.now();
    if (this.view.isHost) {
      for (const [id, t] of this.seen) if (id !== this.view.me && now - t > 20000) this.drop(id);
      if (now - this.lastSt > 5000) this.broadcast();
      this.hostCheck();
    } else {
      if (++this.ticks % 6 === 0) this.send("hb");
      if (this.lastSt && now - this.lastSt > 16000 && !this.view.hostGone) this.set({ hostGone: true });
      if (!this.lastSt && this.ticks > 12 && !this.view.error) this.set({ error: "NO ONE IS HOSTING THAT LOBBY" });
    }
  }
}
