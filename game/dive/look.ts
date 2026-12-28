// PINK DIVE + PINK MINE: THE GRAPHICS TOOLKIT both looks share (28 December 2026).
//   how fine the picture is, the smooth camera, soft light, the neon glow and the dark corners.
//
// CHANGE THE LOOK HERE:
export const LOOK = {
  detail: 4, // how fine the pixels are on a computer (2 = the old chunky look, 4 = twice as fine). Phones use 3.
  glide: 0.5, // how long the camera takes to sink (seconds-ish; bigger = slower and softer)
  glow: 0.42, // the neon glow around bright things (0 = off)
  corners: 0.5, // how dark the corners get (0 = off)
};

export const detailFor = () => (typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches ? 3 : LOOK.detail);

/** A CAMERA THAT GLIDES: starts softly, speeds up, slows down before it stops. The same on every screen. */
export class Glide {
  v = 0;
  constructor(public x: number) {}
  to(goal: number, dt: number) {
    if (dt <= 0) return this.x;
    const w = 2 / LOOK.glide, k = w * dt, e = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
    const d = this.x - goal, m = (this.v + w * d) * dt;
    this.v = (this.v - w * m) * e;
    this.x = goal + (d + m) * e;
    if (Math.abs(this.x - goal) < 0.01 && Math.abs(this.v) < 0.05) {
      this.x = goal;
      this.v = 0;
    }
    return this.x;
  }
}

/** eases a value towards a goal, the same speed at 60 and at 144 pictures a second (rate = how much per 1/60 s) */
export const ease = (rate: number, dt: number) => 1 - Math.pow(1 - rate, dt * 60);

const glows = new Map<string, HTMLCanvasElement>();
/** a soft round light in this colour (made once, then reused) */
export function glowOf(r: number, g: number, b: number): HTMLCanvasElement {
  const key = `${r},${g},${b}`;
  let c = glows.get(key);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!;
  const grad = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, `rgba(${key},1)`);
  grad.addColorStop(0.25, `rgba(${key},0.5)`);
  grad.addColorStop(0.6, `rgba(${key},0.13)`);
  grad.addColorStop(1, `rgba(${key},0)`);
  x.fillStyle = grad;
  x.fillRect(0, 0, 64, 64);
  glows.set(key, c);
  return c;
}
/** put a light into the picture: it adds to what's there, like real light */
export function light(c: CanvasRenderingContext2D, x: number, y: number, r: number, col: [number, number, number], power: number, squash = 1) {
  if (power <= 0.004 || r <= 0) return;
  c.save();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = Math.min(1, power);
  c.imageSmoothingEnabled = true;
  c.drawImage(glowOf(...col), x - r, y - r * squash, r * 2, r * 2 * squash);
  c.restore();
}

/** the finishing touches on a finished picture: the neon glow, then the dark corners */
export class Finish {
  private a: HTMLCanvasElement | null = null;
  private b: HTMLCanvasElement | null = null;
  draw(c: CanvasRenderingContext2D, cv: HTMLCanvasElement, W: number, H: number, seenX: number, seenW: number, glow = 1) {
    if (LOOK.glow > 0) {
      if (!this.a || !this.b) {
        this.a = document.createElement("canvas");
        this.b = document.createElement("canvas");
        this.a.width = W / 2;
        this.a.height = H / 2;
        this.b.width = W / 6;
        this.b.height = H / 6;
      }
      const a = this.a.getContext("2d")!, b = this.b.getContext("2d")!;
      a.imageSmoothingEnabled = b.imageSmoothingEnabled = true;
      a.drawImage(cv, 0, 0, W / 2, H / 2);
      b.globalCompositeOperation = "source-over";
      b.drawImage(this.a, 0, 0, W / 6, H / 6);
      b.globalCompositeOperation = "multiply"; // (times itself: only the bright things stay)
      b.drawImage(this.b, 0, 0);
      b.drawImage(this.b, 0, 0);
      c.save();
      c.imageSmoothingEnabled = true;
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = LOOK.glow * glow;
      c.drawImage(this.b, 0, 0, W, H);
      c.restore();
    }
    if (LOOK.corners > 0) {
      const g = c.createRadialGradient(seenX + seenW / 2, H / 2, Math.min(seenW, H) * 0.42, seenX + seenW / 2, H / 2, Math.hypot(seenW, H) * 0.56);
      g.addColorStop(0, "rgba(4,1,10,0)");
      g.addColorStop(1, `rgba(4,1,10,${LOOK.corners})`);
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    }
  }
}

/** watches the speed: a picture that stutters for 1.5 seconds gets one step less fine (never below the old look) */
export class Watch {
  private slow = 0;
  /** says true when the detail should go down */
  tick(dt: number) {
    if (typeof document !== "undefined" && document.hidden) return false;
    this.slow = dt > 1 / 45 ? this.slow + dt : Math.max(0, this.slow - dt);
    if (this.slow < 1.5) return false;
    this.slow = 0;
    return true;
  }
}

/**
 * FINER PIXEL ART: makes a drawing twice as fine without blurring it (the "Scale2x" trick: corners and diagonals get
 * rounded off, straight edges stay straight). The drawing itself doesn't change.
 */
export function finer(src: CanvasImageSource & { width: number; height: number }, times = 1): HTMLCanvasElement {
  let w = (src as HTMLImageElement).naturalWidth || src.width, h = (src as HTMLImageElement).naturalHeight || src.height;
  let cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  let x = cv.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(src, 0, 0);
  for (let n = 0; n < times; n++) {
    const a = new Uint32Array(x.getImageData(0, 0, w, h).data.buffer);
    const W = w * 2, H = h * 2, out = x.createImageData(W, H), o = new Uint32Array(out.data.buffer);
    // (see-through pixels all count as the same colour)
    const at = (px: number, py: number) => {
      if (px < 0 || py < 0 || px >= w || py >= h) return 0;
      const v = a[py * w + px];
      return v >>> 24 ? v : 0;
    };
    for (let y = 0; y < h; y++)
      for (let i = 0; i < w; i++) {
        const p = at(i, y), up = at(i, y - 1), dn = at(i, y + 1), l = at(i - 1, y), r = at(i + 1, y), k = y * 2 * W + i * 2;
        const corner = up !== dn && l !== r;
        o[k] = corner && l === up ? l : p;
        o[k + 1] = corner && up === r ? r : p;
        o[k + W] = corner && l === dn ? l : p;
        o[k + W + 1] = corner && dn === r ? r : p;
      }
    cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    x = cv.getContext("2d", { willReadFrequently: true })!;
    x.putImageData(out, 0, 0);
    w = W;
    h = H;
  }
  return cv;
}

/** a drawing made of letters (1 letter = 1 pixel, "." = nothing) as a picture, twice made finer */
export function artOf(rows: string[], col: (ch: string, x: number, y: number) => string, times = 2): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = Math.max(...rows.map((r) => r.length));
  cv.height = rows.length;
  const x = cv.getContext("2d")!;
  rows.forEach((row, y) => {
    for (let i = 0; i < row.length; i++)
      if (row[i] !== ".") {
        x.fillStyle = col(row[i], i, y);
        x.fillRect(i, y, 1, 1);
      }
  });
  return finer(cv, times);
}
