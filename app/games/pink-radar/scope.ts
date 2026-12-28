// PINK RADAR: THE RADAR SCREEN itself (28 December 2026). A retro screen: it is 126 x 126 fat pixels, no blur and no soft light.
// (only the name tag is drawn sharp, so you can read it)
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
const css = (c: [number, number, number], k = 1) => `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;
const N = 126; // how many pixels wide the radar is
const MID = N / 2;
const R = 57; // the glass, in those pixels
// the order in which dots are filled in when something is half see-through (that's how old screens did it)
const GRID = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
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
  private back: ImageData | null = null; // the screen without anything moving on it
  private now: ImageData | null = null;
  private ang = new Float32Array(N * N); // for every pixel: its direction from the middle...
  private dist = new Float32Array(N * N); // ...and how far it is
  private small: HTMLCanvasElement | null = null;
  private total = 0;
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
      const f = Scope.far(g.r, S.total) * (R / N), d = Math.hypot(0.5 + Math.cos(g.a) * f - x, 0.5 + Math.sin(g.a) * f - y);
      if (d < bd) {
        bd = d;
        best = g.w;
      }
    }
    return best;
  }

  // the zones, the lines and the frame
  private screen(g: CanvasRenderingContext2D, total: number) {
    const im = g.createImageData(N, N), d = im.data;
    const edge = [100, 500, 1500].map((r) => Scope.far(r, total) * R);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const dx = x + 0.5 - MID, dy = y + 0.5 - MID, r = Math.hypot(dx, dy), i = y * N + x;
        this.dist[i] = r;
        this.ang[i] = Math.atan2(dy, dx);
        if (r > MID) continue;
        let p: number[];
        if (r > R + 5) p = [17, 8, 28];
        else if (r > R + 1) p = dx + dy < -20 ? [138, 92, 184] : dx + dy > 30 ? [58, 34, 88] : [94, 60, 134]; // the frame
        else if (r > R) p = [10, 4, 18];
        else {
          const z = r < edge[0] ? 1 : r < edge[1] ? 2 : r < edge[2] ? 3 : 4, c = COL[z];
          const out = z === 4 ? R : edge[z - 1], inn = z === 1 ? 0 : edge[z - 2];
          const fill = z === 1 ? 7 : ((r - inn) / (out - inn)) * 8; // (more dots towards the edge of the zone)
          const k = GRID[(y % 4) * 4 + (x % 4)] < fill ? (z === 1 ? 0.24 : 0.2) : 0.07;
          p = [11 + c[0] * k, 6 + c[1] * k, 20 + c[2] * k];
          if (Math.abs(dx) < 1 || Math.abs(dy) < 1) p = [58, 38, 88]; // the cross
          if (z < 4 && out - r < 1) p = c.map((v) => v * 0.7); // the line round a zone
          const a = ((this.ang[i] / 6.2832) * 24 + 24) % 1;
          if (R - r < 3 && (a < 0.09 || a > 0.91)) p = [200, 150, 220]; // little marks
        }
        d[i * 4] = p[0];
        d[i * 4 + 1] = p[1];
        d[i * 4 + 2] = p[2];
        d[i * 4 + 3] = 255;
      }
    this.back = im;
    this.now = g.createImageData(N, N);
    this.total = total;
  }

  draw(c: CanvasRenderingContext2D, Z: number, t: number, S: ScopeState) {
    if (!this.small) {
      this.small = document.createElement("canvas");
      this.small.width = this.small.height = N;
    }
    const g = this.small.getContext("2d", { willReadFrequently: true })!;
    if (!this.back || this.total !== S.total) this.screen(g, S.total);
    const word = S.last?.w ?? "";
    if (word !== this.lastWord) {
      this.lastWord = word;
      this.lastAt = this.first ? -99 : t; // (not for the ones that were already there when you opened the page)
    }
    this.first = false;
    const age = t - this.lastAt;
    // ---- the beam: it turns in small jumps and leaves a tail of dots. And the ring of your newest ping
    const TICKS = 90;
    const beam = S.still ? -0.8 : (Math.floor(((t / BEAM_TURN) % 1) * TICKS) / TICKS) * Math.PI * 2;
    const L = S.last;
    const ring = L && L.r > 1 && age < PING_TIME + 0.25 ? Math.round(Scope.far(L.r, S.total) * R * Math.min(1, age / PING_TIME)) : -1;
    const rc = L ? COL[groupOf(L.r)] : COL[1];
    const now = this.now!, d = now.data;
    d.set(this.back!.data);
    for (let i = 0; i < N * N; i++) {
      const r = this.dist[i];
      if (r >= R) continue;
      const since = (((beam - this.ang[i]) % 6.2832) + 6.2832) % 6.2832;
      if (since < 1.2) {
        const x = i % N, y = (i / N) | 0;
        if (GRID[(y % 4) * 4 + (x % 4)] < (1 - since / 1.2) * 13) {
          d[i * 4] = Math.min(255, d[i * 4] + 96);
          d[i * 4 + 1] = Math.min(255, d[i * 4 + 1] + 26);
          d[i * 4 + 2] = Math.min(255, d[i * 4 + 2] + 78);
        }
      }
      if (ring >= 0 && Math.abs(r - ring) < 0.8) {
        d[i * 4] = rc[0];
        d[i * 4 + 1] = rc[1];
        d[i * 4 + 2] = rc[2];
      }
    }
    g.putImageData(now, 0, 0);
    const dot = (x: number, y: number, w: number, h: number, col: string) => {
      g.fillStyle = col;
      g.fillRect(Math.round(x), Math.round(y), w, h);
    };
    for (let r = 0; r < R; r++) dot(MID + Math.cos(beam) * r - 0.5, MID + Math.sin(beam) * r - 0.5, 1, 1, "#ffd2f5");
    // ---- every word: its little picture. White when the beam goes over it, then bright, then a bit darker
    const icon = (k: number, x: number, y: number, col: string) => {
      const x0 = Math.round(x) - 3, y0 = Math.round(y) - 3;
      ICON[k].forEach((row, j) => {
        for (let i = 0; i < 7; i++)
          if (row[i] === "#") {
            g.fillStyle = "#0b0614";
            g.fillRect(x0 + i - 1, y0 + j, 3, 1);
            g.fillRect(x0 + i, y0 + j - 1, 1, 3);
          }
      });
      g.fillStyle = col;
      ICON[k].forEach((row, j) => {
        for (let i = 0; i < 7; i++) if (row[i] === "#") g.fillRect(x0 + i, y0 + j, 1, 1);
      });
    };
    const frame = (x: number, y: number, b: number, col: string) => {
      dot(x - b, y - b, b * 2 + 1, 1, col);
      dot(x - b, y + b, b * 2 + 1, 1, col);
      dot(x - b, y - b, 1, b * 2 + 1, col);
      dot(x + b, y - b, 1, b * 2 + 1, col);
    };
    let tag: { x: number; y: number; w: string; r: number } | null = null;
    for (const q of S.guesses) {
      if (q.r === 1) continue;
      const newest = q === L, k = groupOf(q.r), col = COL[k], f = Scope.far(q.r, S.total) * R;
      if (newest && age < PING_TIME * 0.9) continue; // (it appears when the ring gets there)
      const x = Math.round(MID + Math.cos(q.a) * f), y = Math.round(MID + Math.sin(q.a) * f);
      const mine = S.sel !== 0 && k === S.sel, dim = S.sel !== 0 && !mine;
      const since = S.still ? 1.5 : (((beam - q.a) % 6.2832) + 6.2832) % 6.2832;
      const blink = Math.floor(t * 4) % 2 === 0;
      const white = !dim && (since < 0.35 || (mine && blink) || (newest && age < PING_TIME + 1.4 && blink));
      icon(k, x, y, white ? "#ffffff" : css(col, dim ? 0.3 : since < 1.8 ? 1 : since < 3.6 ? 0.85 : 0.7));
      if (q.w === S.picked || (newest && !S.over)) frame(x, y, blink ? 5 : 6, q.w === S.picked ? "#ffffff" : css(col));
      if (q.w === S.picked) tag = { x, y, w: q.w, r: q.r };
      else if (!tag && newest && !S.over && age < LABEL_TIME) tag = { x, y, w: q.w, r: q.r };
    }
    // ---- HEAD TO HEAD: the others, a square in their colour at the distance of their best guess
    S.foes.forEach((f, i) => {
      if (!f.best) return;
      const an = 0.7 + i * 2.4 + Math.sin(t * 0.5 + i) * 0.15, rad = Scope.far(f.best, S.total) * R, x = Math.round(MID + Math.cos(an) * rad), y = Math.round(MID + Math.sin(an) * rad);
      const col = S.foeColors[i % S.foeColors.length];
      frame(x, y, Math.floor(t * 3 + i) % 2 ? 3 : 4, col);
      dot(x - 1, y - 1, 3, 3, col);
    });
    // ---- the middle: the secret
    if (!S.over) {
      const on = Math.floor(t * 2) % 2 === 0;
      dot(MID - 3, MID - 3, 6, 6, "#0b0614");
      dot(MID - 2, MID - 2, 4, 4, on ? "#ffffff" : "#ffb8f2");
    } else {
      const on = Math.floor(t * 3) % 2 === 0;
      dot(MID - 9, MID - 9, 18, 18, "#0b0614");
      frame(MID, MID, 9 + (Math.floor(t * 4) % 4), on ? "#5cff8a" : "#2f9a54");
      LEAF.forEach((row, y) => {
        for (let x = 0; x < 13; x++) if (row[x] === "#") dot(MID - 6 + x, MID - 6 + y, 1, 1, on ? "#5cff8a" : "#eaffd8");
      });
    }
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, Z, Z);
    c.drawImage(this.small, 0, 0, Z, Z);
    // ---- the name tag
    if (tag) {
      const u = Z / N, fs = Math.max(9, Math.round(4.8 * u)), col = css(COL[groupOf(tag.r)]), txt = `${tag.w.toUpperCase()} ${tag.r}`, b = Math.max(1, Math.round(u));
      c.font = `${fs}px ${S.font}, monospace`;
      const w = Math.round(c.measureText(txt).width + fs * 1.2), h = Math.round(fs * 2), tx = tag.x * u, ty = tag.y * u;
      const x = Math.round(Math.max(2, Math.min(Z - w - 2, tx - w / 2))), y = Math.round(ty - h - 8 * u < 2 ? ty + 8 * u : ty - h - 8 * u);
      c.fillStyle = col;
      c.fillRect(x, y, w, h);
      c.fillStyle = "#0b0614";
      c.fillRect(x + b, y + b, w - b * 2, h - b * 2);
      c.fillStyle = "#ffffff";
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.fillText(txt, x + fs * 0.6, y + h / 2 + fs * 0.08);
    }
  }
}
