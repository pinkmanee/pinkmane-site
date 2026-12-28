// WEED NINJA: the pictures, in the same chunky pixels as always. Everything is drawn by the game itself, there are no image files.
// (one pixel in here = one pixel of the game's 320 x 150 screen)

export const Q = 1; // real pixels per game pixel. 1 = the chunky retro look, leave it
const INK = "#111111";

export type NugColors = { base: string; dark: string; light: string; hair: string; frost: string };

export function sheet(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  return { c, g };
}
// A small seeded random, so the pictures look the same every time
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
// a 1 pixel black outline around everything drawn on the canvas
function outline(c: HTMLCanvasElement, color = INK) {
  const g = c.getContext("2d")!;
  const { width: w, height: h } = c;
  const a = g.getImageData(0, 0, w, h).data;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 0;
  g.fillStyle = color;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) g.fillRect(x, y, 1, 1);
}
// a bud: a lumpy ball made of small round lumps, with orange hairs and white crystals
function buildBud(r: number, col: NugColors, seed: number) {
  const S = r * 2 + 6;
  const { c, g } = sheet(S, S);
  const rnd = seeded(seed);
  const lumps: [number, number, number][] = [[0, 0, r * 0.72]];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rnd() * 0.5;
    lumps.push([Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.48, r * 0.48 + rnd() * r * 0.14]);
  }
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const px = x + 0.5 - S / 2;
      const py = y + 0.5 - S / 2;
      if (!lumps.some(([lx, ly, lr]) => (px - lx) ** 2 + (py - ly) ** 2 <= lr * lr)) continue;
      let color = px + py > r * 0.5 ? col.dark : px + py < -r * 0.6 ? col.light : col.base;
      const n = rnd();
      if (n < 0.07) color = col.hair;
      else if (n < 0.15) color = col.frost;
      else if (n < 0.25) color = col.light;
      g.fillStyle = color;
      g.fillRect(x, y, 1, 1);
    }
  outline(c);
  return c;
}

// ONE KIND OF NUG. pic = its picture. `big` = drawn that many times bigger (the giant nug has fatter pixels)
export class Nug {
  readonly pic: HTMLCanvasElement;
  constructor(readonly r: number, col: NugColors, readonly inside: string, seed: number, big = 1) {
    const small = buildBud(Math.round(r / big), col, seed);
    if (big === 1) this.pic = small;
    else {
      const { c, g } = sheet(small.width * big, small.height * big);
      g.drawImage(small, 0, 0, c.width, c.height);
      this.pic = c;
    }
  }
  // CUT IT along a line. rot = how far it's turned, ang = the direction of your swipe, off = how far from the middle you hit it,
  // side 0 = the piece above the line, 1 = the piece below it. The line of the cut gets the inside colour.
  slice(rot: number, ang: number, off: number, side: 0 | 1): HTMLCanvasElement {
    const S = Math.ceil(this.pic.width * 1.3);
    const { c, g } = sheet(S, S);
    g.translate(S / 2, S / 2);
    g.rotate(rot);
    g.drawImage(this.pic, -Math.floor(this.pic.width / 2), -Math.floor(this.pic.height / 2));
    g.setTransform(1, 0, 0, 1, 0, 0);
    const img = g.getImageData(0, 0, S, S);
    const d = img.data;
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    const thick = this.r > 20 ? 5 : 2;
    const p = [1, 3, 5].map((i) => parseInt(this.inside.slice(i, i + 2), 16));
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const at = (y * S + x) * 4;
        const far = ((x + 0.5 - S / 2) * nx + (y + 0.5 - S / 2) * ny - off) * (side ? 1 : -1); // how far behind the cut
        if (far < 0 || d[at + 3] < 128) d[at + 3] = 0;
        else {
          d[at + 3] = 255;
          if (far < thick && d[at] + d[at + 1] + d[at + 2] > 90) d.set(p, at);
        }
      }
    g.putImageData(img, 0, 0);
    return c;
  }
}

// THE BOMB: the black ball with the pink skull, now with a thick red edge so you can't mistake it for a nug
export function bombPicture(r: number) {
  const S = r * 2 + 8;
  const { c, g } = sheet(S, S);
  const m = S / 2;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const px = x + 0.5 - m;
      const py = y + 0.5 - m;
      const d = Math.hypot(px, py);
      if (d > r + 2) continue;
      g.fillStyle = d > r ? "#ff3b5c" : px + py > r * 0.5 ? "#0a0a10" : "#2a2a36";
      g.fillRect(x, y, 1, 1);
    }
  g.fillStyle = "#9a9ab0"; // the shine
  g.fillRect(m - 6, m - 6, 3, 1);
  g.fillRect(m - 7, m - 5, 1, 3);
  const skull = [".#######.", "#########", "#..###..#", "#..###..#", "####.####", ".#######.", "..#.#.#..", "..#.#.#.."];
  skull.forEach((row, y) =>
    row.split("").forEach((ch, x) => {
      if (ch !== "#") return;
      g.fillStyle = "#ff8ade";
      g.fillRect(m - 4.5 + x + 0.5, m - 3 + y, 1, 1);
    })
  );
  outline(c);
  return c;
}

// a light around something, made of loose pixels (more of them near the middle): the old way of drawing see-through things
export function halo(size: number, color: string) {
  const S = Math.ceil(size / 2) * 2;
  const { c, g } = sheet(S, S);
  g.fillStyle = color;
  const grid = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const d = Math.hypot(x + 0.5 - S / 2, y + 0.5 - S / 2) / (S / 2);
      if (d < 1 && (1 - d) * 12 > grid[(y % 4) * 4 + (x % 4)]) g.fillRect(x, y, 1, 1);
    }
  return c;
}

// a sticky splash that stays on the wall behind for a moment
export function splash(size: number, color: string, seed: number) {
  const { c, g } = sheet(size, size);
  const rnd = seeded(seed);
  g.fillStyle = color;
  const drop = (x: number, y: number, r: number) => {
    for (let yy = -Math.ceil(r); yy <= r; yy++) {
      const w = Math.round(Math.sqrt(Math.max(0, r * r - yy * yy)));
      if (w > 0) g.fillRect(Math.round(x - w), Math.round(y + yy), w * 2, 1);
    }
  };
  drop(size / 2, size / 2, size * 0.16);
  for (let i = 0; i < 9; i++) {
    const a = rnd() * 6.283;
    const l = size * (0.2 + rnd() * 0.26);
    drop(size / 2 + Math.cos(a) * l * 0.6, size / 2 + Math.sin(a) * l * 0.6, 2);
    drop(size / 2 + Math.cos(a) * l, size / 2 + Math.sin(a) * l, 1 + rnd() * 1.5);
  }
  return c;
}
