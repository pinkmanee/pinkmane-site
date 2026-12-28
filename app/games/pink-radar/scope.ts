// PINK RADAR: THE RADAR SCREEN itself (28 December 2026). Drawn as sharp as the screen it's on.
//   - the coloured zones are real: a dot in the green circle IS "very close" (1 to 100), and so on
//   - the beam sweeps round, and every dot lights up when the beam passes over it
//   - a new ping sends a ring out from the middle to where your word landed, with the word next to it
//   - every group has its own little picture: leaf, flame, blossom, snowflake
// The numbers to play with are right here.
import { groupOf } from "../../../game/radar/words";

const BEAM_TURN = 4.2; // seconds for one turn of the beam
const PING_TIME = 0.75; // seconds until the ring reaches your word
const LABEL_TIME = 3.2; // how long the word stays next to its dot

export type ScopeGuess = { w: string; r: number; hint: boolean; a: number };
export type ScopeState = { guesses: ScopeGuess[]; last: ScopeGuess | null; over: boolean; won: boolean; sel: number; total: number; font: string; foes: { best: number }[]; foeColors: string[]; picked: string; still: boolean };

const COL: Record<number, [number, number, number]> = { 1: [92, 255, 138], 2: [255, 204, 74], 3: [255, 95, 210], 4: [130, 214, 255] };
const rgba = (c: [number, number, number], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const ICON: Record<number, string[]> = {
  1: ["...#...", ".#.#.#.", ".##.##.", "#.###.#", "#######", "..###..", "...#..."],
  2: ["...#...", "..##...", "..###..", ".####..", ".#####.", ".##.##.", "..###.."],
  3: ["..#.#..", ".#####.", "###.###", ".#...#.", "###.###", ".#####.", "..#.#.."],
  4: ["#..#..#", ".#.#.#.", "..###..", "#######", "..###..", ".#.#.#.", "#..#..#"],
};
const LEAF = ["......#......", "......#......", ".#....#....#.", ".##...#...##.", "..##.###.##..", "...#######...", "#...#####...#", "###.#####.###", "..#########..", "....#####....", "...#..#..#...", "......#......", "......#......"];

/** always the same direction for the same word (so a reload doesn't shuffle your radar) */
export function angleOf(w: string): number {
  let h = 2166136261;
  for (let i = 0; i < w.length; i++) h = Math.imul(h ^ w.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 1274126177);
  return (((h ^ (h >>> 16)) >>> 0) / 4294967296) * Math.PI * 2;
}

export class Scope {
  private back: HTMLCanvasElement | null = null;
  private key = "";
  private lastWord = "";
  private lastAt = -99;
  private first = true;

  /** how far from the middle a word sits: 0 = the secret, 1 = the edge */
  static far = (r: number, total: number) => (r <= 1 ? 0 : 0.1 + 0.86 * (Math.log(r) / Math.log(total + 1)));

  /** which word is under your finger (x, y from 0 to 1 across the picture) */
  hit(x: number, y: number, S: ScopeState): string {
    let best = "", bd = 0.09;
    for (const g of S.guesses) {
      if (g.r === 1) continue;
      const f = Scope.far(g.r, S.total) * 0.46, d = Math.hypot(0.5 + Math.cos(g.a) * f - x, 0.5 + Math.sin(g.a) * f - y);
      if (d < bd) {
        bd = d;
        best = g.w;
      }
    }
    return best;
  }

  // a soft spot of light in one colour, made once
  private glows = new Map<string, HTMLCanvasElement>();
  private glow(col: [number, number, number]) {
    const k = col.join();
    let cv = this.glows.get(k);
    if (!cv) {
      cv = document.createElement("canvas");
      cv.width = cv.height = 64;
      const c = cv.getContext("2d")!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, rgba(col, 1));
      g.addColorStop(0.4, rgba(col, 0.4));
      g.addColorStop(1, rgba(col, 0));
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
      this.glows.set(k, cv);
    }
    return cv;
  }
  // the fading tail of the beam, made once and then only turned
  private tailPic: HTMLCanvasElement | null = null;
  private tail() {
    if (this.tailPic) return this.tailPic;
    const cv = (this.tailPic = document.createElement("canvas")), c = cv.getContext("2d")!, N = 40, long = 1.25;
    cv.width = cv.height = 400;
    for (let i = 0; i < N; i++) {
      c.fillStyle = `rgba(255,95,210,${0.36 * (1 - i / N) ** 2})`;
      c.beginPath();
      c.moveTo(200, 200);
      c.arc(200, 200, 200, -(long * (i + 1)) / N, -(long * i) / N + 0.004);
      c.closePath();
      c.fill();
    }
    return cv;
  }

  private screen(Z: number, S: ScopeState) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = Z;
    const c = cv.getContext("2d")!, m = Z / 2, R = Z * 0.46, u = Z / 252;
    // the frame: a dark metal ring with little marks
    c.fillStyle = "#05020a";
    c.beginPath();
    c.arc(m, m, Z * 0.499, 0, 7);
    c.fill();
    const rim = c.createLinearGradient(0, 0, Z, Z);
    rim.addColorStop(0, "#8a5cb8");
    rim.addColorStop(0.5, "#3a2258");
    rim.addColorStop(1, "#1c1030");
    c.strokeStyle = rim;
    c.lineWidth = Z * 0.03;
    c.beginPath();
    c.arc(m, m, Z * 0.482, 0, 7);
    c.stroke();
    // the glass, one colour for each group
    c.fillStyle = "#0c0618";
    c.beginPath();
    c.arc(m, m, R, 0, 7);
    c.fill();
    const edge = [0, 100, 500, 1500, S.total].map((r) => (r ? Scope.far(r, S.total) * R : 0));
    edge[4] = R;
    for (let g = 4; g >= 1; g--) {
      const gr = c.createRadialGradient(m, m, edge[g - 1] * 0.9, m, m, edge[g]);
      gr.addColorStop(0, rgba(COL[g], g === 1 ? 0.3 : 0.05));
      gr.addColorStop(1, rgba(COL[g], g === 1 ? 0.1 : 0.17));
      c.fillStyle = "#0c0618";
      c.beginPath();
      c.arc(m, m, edge[g], 0, 7);
      c.fill();
      c.fillStyle = gr;
      c.fill();
      if (g < 4) {
        c.strokeStyle = rgba(COL[g], 0.55);
        c.lineWidth = Math.max(1, u);
        c.stroke();
      }
    }
    // thin lines and marks
    c.strokeStyle = "rgba(200,170,255,0.13)";
    c.lineWidth = Math.max(1, u * 0.7);
    c.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      c.moveTo(m + Math.cos(a) * R * 0.13, m + Math.sin(a) * R * 0.13);
      c.lineTo(m + Math.cos(a) * R, m + Math.sin(a) * R);
    }
    for (const f of [0.3, 0.42]) {
      c.moveTo(m + R * f, m);
      c.arc(m, m, R * f, 0, 7);
    }
    c.stroke();
    c.strokeStyle = "rgba(255,190,240,0.6)";
    c.beginPath();
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2, l = i % 6 === 0 ? 0.055 : 0.028;
      c.moveTo(m + Math.cos(a) * R, m + Math.sin(a) * R);
      c.lineTo(m + Math.cos(a) * R * (1 - l), m + Math.sin(a) * R * (1 - l));
    }
    c.stroke();
    // fine screen lines
    c.save();
    c.beginPath();
    c.arc(m, m, R, 0, 7);
    c.clip();
    c.fillStyle = "rgba(0,0,0,0.16)";
    const st = Math.max(2, Math.round(u * 3));
    for (let y = 0; y < Z; y += st) c.fillRect(0, y, Z, Math.max(1, Math.round(st / 3)));
    c.restore();
    // a soft shine on the glass
    const sh = c.createRadialGradient(m - R * 0.45, m - R * 0.6, 0, m - R * 0.45, m - R * 0.6, R * 0.95);
    sh.addColorStop(0, "rgba(255,255,255,0.13)");
    sh.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = sh;
    c.beginPath();
    c.arc(m, m, R, 0, 7);
    c.fill();
    return cv;
  }

  draw(c: CanvasRenderingContext2D, Z: number, t: number, S: ScopeState) {
    const key = `${Z}-${S.total}`;
    if (!this.back || this.key !== key) {
      this.back = this.screen(Z, S);
      this.key = key;
    }
    const m = Z / 2, R = Z * 0.46, u = Z / 252;
    const word = S.last?.w ?? "";
    if (word !== this.lastWord) {
      this.lastWord = word;
      this.lastAt = this.first ? -99 : t; // (not for the ones that were already there when you opened the page)
    }
    this.first = false;
    const age = t - this.lastAt;
    c.clearRect(0, 0, Z, Z);
    c.drawImage(this.back, 0, 0);
    c.save();
    c.beginPath();
    c.arc(m, m, R, 0, 7);
    c.clip();
    // ---- the beam, with its fading tail
    const beam = S.still ? -0.8 : ((t / BEAM_TURN) % 1) * Math.PI * 2;
    c.globalCompositeOperation = "lighter";
    c.save();
    c.translate(m, m);
    c.rotate(beam);
    c.drawImage(this.tail(), -R, -R, R * 2, R * 2);
    c.restore();
    c.strokeStyle = "rgba(255,210,245,0.95)";
    c.lineWidth = Math.max(1.5, 1.4 * u);
    c.beginPath();
    c.moveTo(m, m);
    c.lineTo(m + Math.cos(beam) * R, m + Math.sin(beam) * R);
    c.stroke();
    c.globalCompositeOperation = "source-over";
    // ---- the ring of your newest ping
    const L = S.last;
    if (L && age < PING_TIME + 0.5 && L.r > 1) {
      const rad = Scope.far(L.r, S.total) * R, f = Math.min(1, age / PING_TIME), e = 1 - (1 - f) ** 3, col = COL[groupOf(L.r)];
      for (let i = 0; i < 3; i++) {
        c.strokeStyle = rgba(col, (0.8 - i * 0.24) * (1 - Math.max(0, age - PING_TIME) / 0.5));
        c.lineWidth = (3 - i) * u;
        c.beginPath();
        c.arc(m, m, Math.max(0, rad * e - i * 6 * u), 0, 7);
        c.stroke();
      }
    }
    c.restore();
    // ---- every word
    const icon = (g: number, x: number, y: number, px: number, col: string) => {
      c.fillStyle = col;
      const p = Math.max(1, Math.round(px)), x0 = Math.round(x - p * 3.5), y0 = Math.round(y - p * 3.5);
      ICON[g].forEach((row, j) => {
        for (let i = 0; i < 7; i++) if (row[i] === "#") c.fillRect(x0 + i * p, y0 + j * p, p, p);
      });
    };
    const halo = (x: number, y: number, r: number, col: [number, number, number], a: number) => {
      c.globalCompositeOperation = "lighter";
      const was = c.globalAlpha;
      c.globalAlpha = was * Math.min(1, a);
      c.drawImage(this.glow(col), x - r, y - r, r * 2, r * 2);
      c.globalAlpha = was;
      c.globalCompositeOperation = "source-over";
    };
    const many = S.guesses.length > 40 ? 0.8 : 1;
    let tag: { x: number; y: number; w: string; r: number; a: number } | null = null;
    for (const g of S.guesses) {
      if (g.r === 1) continue;
      const newest = g === L, k = groupOf(g.r), col = COL[k], f = Scope.far(g.r, S.total) * R;
      if (newest && age < PING_TIME * 0.8) continue; // (it appears when the ring gets there)
      const x = m + Math.cos(g.a) * f, y = m + Math.sin(g.a) * f;
      const mine = S.sel !== 0 && k === S.sel, dim = S.sel !== 0 && !mine;
      // since the beam passed: bright, then fading
      const since = S.still ? 0.4 : (((beam - g.a) % 6.2832) + 6.2832) % 6.2832, lit = Math.exp(-since * 0.75);
      const pop = newest ? Math.max(0, 1 - (age - PING_TIME * 0.8) / 0.4) : 0, beat = mine ? 0.5 + 0.5 * Math.sin(t * 5) : 0;
      c.globalAlpha = dim ? 0.2 : 1;
      if (!dim) halo(x, y, (11 + lit * 9 + pop * 22 + beat * 9 + (newest ? 6 : 0)) * u, col, 0.3 + lit * 0.45 + pop * 0.5 + beat * 0.4);
      const size = (newest || mine ? 1.5 : 1) * many * u * (1 + pop * 0.8);
      icon(k, x, y, size, pop > 0.3 || beat > 0.7 ? "#ffffff" : lit > 0.6 ? "#ffffff" : rgba(col, 0.75 + lit * 0.25));
      c.globalAlpha = 1;
      if (g.w === S.picked) tag = { x, y, w: g.w, r: g.r, a: 1 };
      else if (!tag && newest && !S.over && age < LABEL_TIME) tag = { x, y, w: g.w, r: g.r, a: Math.min(1, (LABEL_TIME - age) * 2) };
    }
    // ---- HEAD TO HEAD: the others, a square in their colour at the distance of their best guess
    S.foes.forEach((f, i) => {
      if (!f.best) return;
      const an = 0.7 + i * 2.4 + Math.sin(t * 0.5 + i) * 0.15, rad = Scope.far(f.best, S.total) * R, x = m + Math.cos(an) * rad, y = m + Math.sin(an) * rad, b = (6 + Math.sin(t * 4 + i)) * u;
      c.strokeStyle = S.foeColors[i % S.foeColors.length];
      c.lineWidth = 2 * u;
      c.strokeRect(x - b, y - b, b * 2, b * 2);
      c.fillStyle = c.strokeStyle;
      c.fillRect(x - 1.5 * u, y - 1.5 * u, 3 * u, 3 * u);
    });
    // ---- the middle: the secret
    if (!S.over) {
      halo(m, m, (20 + 5 * Math.sin(t * 2.4)) * u, [255, 255, 255], 0.55);
      c.fillStyle = "#ffffff";
      const q = Math.round(3 * u);
      c.fillRect(Math.round(m - q), Math.round(m - q), q * 2, q * 2);
    } else {
      const on = 0.5 + 0.5 * Math.sin(t * 4), p = Math.max(1, Math.round(2 * u));
      halo(m, m, (44 + on * 12) * u, [92, 255, 138], 0.75);
      c.strokeStyle = `rgba(92,255,138,${0.8 - ((t * 0.6) % 1) * 0.8})`;
      c.lineWidth = 2 * u;
      c.beginPath();
      c.arc(m, m, (18 + ((t * 0.6) % 1) * 34) * u, 0, 7);
      c.stroke();
      LEAF.forEach((row, y) => {
        for (let x = 0; x < 13; x++)
          if (row[x] === "#") {
            c.fillStyle = y < 6 ? "#d8ffd0" : on > 0.5 ? "#5cff8a" : "#8cffa8";
            c.fillRect(Math.round(m - 6.5 * p) + x * p, Math.round(m - 6.5 * p) + y * p, p, p);
          }
      });
    }
    // ---- the name tag
    if (tag) {
      const fs = Math.max(9, Math.round(9.5 * u)), col = COL[groupOf(tag.r)], txt = `${tag.w.toUpperCase()} ${tag.r}`;
      c.font = `${fs}px ${S.font}, monospace`;
      const w = c.measureText(txt).width + fs * 1.2, h = fs * 2, x = Math.max(2, Math.min(Z - w - 2, tag.x - w / 2)), y = tag.y - h - 10 * u < 2 ? tag.y + 10 * u : tag.y - h - 10 * u;
      c.globalAlpha = tag.a;
      c.fillStyle = "rgba(8,3,16,0.92)";
      c.fillRect(x, y, w, h);
      c.strokeStyle = rgba(col, 1);
      c.lineWidth = Math.max(1.5, 1.5 * u);
      c.strokeRect(x, y, w, h);
      c.fillStyle = "#ffffff";
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.fillText(txt, x + fs * 0.6, y + h / 2 + fs * 0.08);
      c.globalAlpha = 1;
    }
  }
}
