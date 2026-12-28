// PINK HIGH: ALL THE DRAWINGS (28 December 2026). Everything is drawn here in code, no picture files:
//   Pinkmane, the monsters, the bosses, the floor of every zone, the things lying around, the upgrade pictures.
// Everything is measured in GAME PIXELS (a small monster is about 9 wide). S = how many real pixels one game pixel has,
// so the same drawing comes out finer on a computer (4) than on a phone (3).

type G = CanvasRenderingContext2D;
export type Pic = HTMLCanvasElement;
export type Rgb = [number, number, number];

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};
export const hash2 = (a: number, b: number) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// ---------- the pixel press ----------
// Draws a shape, then turns it into real pixel art: hard edges, a dark line round it, light from the top left.
function press(w: number, h: number, S: number, draw: (g: G) => void, line = "#120818", shade = true): Pic {
  const cv = canvas(w * S, h * S), g = cv.getContext("2d", { willReadFrequently: true })!;
  g.scale(S, S);
  g.translate(w / 2, h / 2);
  g.lineCap = g.lineJoin = "round";
  draw(g);
  const W = cv.width, H = cv.height, id = g.getImageData(0, 0, W, H), d = id.data;
  const solid = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) solid[i] = d[i * 4 + 3] > 120 ? 1 : 0;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : solid[y * W + x]);
  const k = Math.max(1, Math.round(S * 0.7)), o = S >= 4 ? 2 : 1;
  const lr = parseInt(line.slice(1, 3), 16), lg = parseInt(line.slice(3, 5), 16), lb = parseInt(line.slice(5, 7), 16);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (solid[y * W + x]) {
        d[i + 3] = 255;
        if (!shade) continue;
        const m = !at(x - k, y - k) ? 1.22 : !at(x + k, y + k) ? 0.7 : 1;
        if (m !== 1)
          for (let n = 0; n < 3; n++) d[i + n] = Math.min(255, d[i + n] * m + (m > 1 ? 14 : 0));
      } else if (at(x - o, y) || at(x + o, y) || at(x, y - o) || at(x, y + o) || (o > 1 && (at(x - 1, y - 1) || at(x + 1, y - 1) || at(x - 1, y + 1) || at(x + 1, y + 1)))) {
        d[i] = lr;
        d[i + 1] = lg;
        d[i + 2] = lb;
        d[i + 3] = 255;
      } else d[i + 3] = 0;
    }
  g.putImageData(id, 0, 0);
  return cv;
}
/** the same picture in one colour (a monster that was just hit) */
export function tinted(src: Pic, col: string): Pic {
  const cv = canvas(src.width, src.height), g = cv.getContext("2d")!;
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = col;
  g.fillRect(0, 0, cv.width, cv.height);
  return cv;
}

// ---------- small drawing helpers ----------
const dot = (g: G, x: number, y: number, rx: number, col: string, ry = rx, rot = 0) => {
  g.fillStyle = col;
  g.beginPath();
  g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, 6.2832);
  g.fill();
};
const poly = (g: G, pts: number[], col: string) => {
  g.fillStyle = col;
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  g.fill();
};
const line = (g: G, pts: number[], col: string, w: number) => {
  g.strokeStyle = col;
  g.lineWidth = w;
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.stroke();
};
const box = (g: G, x: number, y: number, w: number, h: number, r: number, col: string) => {
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
  g.fill();
};
const TAU = 6.2832;
/** a weed leaf, r = how big */
export function leaf(g: G, x: number, y: number, r: number, col: string, vein?: string) {
  for (const [a, l] of [[0, 1], [0.62, 0.86], [-0.62, 0.86], [1.25, 0.6], [-1.25, 0.6], [1.9, 0.34], [-1.9, 0.34]]) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    poly(g, [0, 0, r * 0.17 * l + 0.1, -r * 0.45 * l, 0, -r * l, -r * 0.17 * l - 0.1, -r * 0.45 * l], col);
    if (vein) line(g, [0, 0, 0, -r * l * 0.8], vein, r * 0.05);
    g.restore();
  }
  line(g, [x, y, x + r * 0.06, y + r * 0.42], col, r * 0.09);
}

// ---------- PINKMANE ----------
// B = hair, D = dark hair, F = skin, A = lines, T = tee, J = joint, E = the lit end
export const PLAYER_BOX = 20;
export const WALK_FRAMES = 8;
export function drawPlayer(pal: Record<string, string>, p: number, moving: boolean, S: number, roll = false): Pic {
  return press(PLAYER_BOX, PLAYER_BOX, S, (g) => {
    const a = p * TAU, sw = moving ? Math.sin(a) : 0, up = moving ? Math.abs(Math.cos(a)) * 0.7 : 0;
    g.translate(0, 1.4 - up);
    // legs + shoes
    const foot = (s: number, near: boolean) => {
      const fx = s * 2.3 + (near ? 0.5 : -0.5), lift = moving ? Math.max(0, near ? -Math.cos(a) : Math.cos(a)) * 1.4 : 0;
      const fy = 6.4 + up - (roll ? 2 : lift);
      line(g, [near ? 0.8 : -1, 3, fx, fy], near ? "#2c2c3a" : "#1e1e2a", 1.9);
      box(g, fx - 1.1, fy - 0.3, 3, 1.5, 0.6, near ? "#f4f4f4" : "#b8b8c8");
    };
    foot(-sw, false);
    foot(sw, true);
    // the far arm
    line(g, [-1.6, 0.6, -2.6 - sw * 1.6, 3], pal.F, 1.5);
    // the tee
    box(g, -3.1, -0.4, 6.2, 4.6, 1.3, pal.T);
    leaf(g, 0.7, 2.7, 1.9, pal.B);
    // the near arm
    line(g, [1.7, 0.7, 2.4 + sw * 1.8, 3.1], pal.F, 1.6);
    line(g, [1.5, 0.4, 1.95 + sw * 0.7, 1.4], pal.T, 1.9);
    // the back of the hair, the head, the ear
    const flow = moving ? Math.sin(a * 2) * 0.35 : 0;
    poly(g, [-4.4, -1.4, -5.1 - flow, -4.2, -4.4, -7.2, 0, -8, 3, -7, 3.6, -4.6, 1, -4.4, -2.2, -1.2], pal.D);
    box(g, -3.3, -6.6, 7.1, 6.7, 2, pal.F);
    // the hair: a wild mohawk
    poly(g, [3.9, -5.2, 4.5, -8.6 + flow, 2.6, -7.8, 2.2, -10.8 + flow, 0.4, -8.7, -1.2, -11 + flow, -2, -8.5, -4.6 - flow, -9.6, -3.9, -6.8, -5.9 - flow, -6.6, -4.4, -4.6, -5 - flow, -2.6, -3, -2.8, -2.5, -5.4, 0, -5.6, 1.6, -4.9, 2.6, -5.8], pal.B);
    line(g, [-3.4, -8.1, -1.8, -6.6], pal.D, 0.5);
    line(g, [-0.9, -9.6, -0.4, -7], pal.D, 0.5);
    line(g, [2.3, -9.3, 1.8, -7], pal.D, 0.5);
    // the face
    if (roll) {
      line(g, [-0.4, -3.4, 0.8, -3.2], pal.A, 0.6);
      line(g, [2.2, -3.2, 3.2, -3.4], pal.A, 0.6);
    } else {
      dot(g, 0.3, -3.3, 0.72, pal.A, 1.15);
      dot(g, 2.7, -3.3, 0.72, pal.A, 1.15);
      dot(g, 0.55, -3.8, 0.24, "#ffffff");
      dot(g, 2.95, -3.8, 0.24, "#ffffff");
    }
    line(g, [1.5, -1.2, 2.8, -1.3], pal.A, 0.45);
    // the joint
    line(g, [2.8, -1.3, 6.4, -2], pal.J, 1.05);
    dot(g, 6.8, -2.1, 0.8, pal.E);
  });
}

// ---------- THE MONSTERS (p = where in its movement, 0 to 1) ----------
export const MOB_FRAMES = 8;
export const MOB_BOX = 18;
type Paint = (g: G, p: number) => void;
const slimeBody = (g: G, p: number, body: string, dark: string, shine: string) => {
  const q = Math.sin(p * TAU), w = 4.9 + q * 0.7, h = 4 - q * 0.8, y = 4.4;
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(-w, y);
  g.bezierCurveTo(-w - 0.4, y - h * 1.3, -w * 0.55, y - h * 2.05, 0, y - h * 2.05);
  g.bezierCurveTo(w * 0.55, y - h * 2.05, w + 0.4, y - h * 1.3, w, y);
  g.bezierCurveTo(w * 0.7, y + 1.1, w * 0.4, y + 0.1, w * 0.1, y + 0.8);
  g.bezierCurveTo(-w * 0.3, y + 1.3, -w * 0.7, y + 0.1, -w, y);
  g.fill();
  dot(g, 0.4, y - 1, w * 0.72, dark, h * 0.36);
  dot(g, -w * 0.42, y - h * 1.5, 0.9, shine, 0.55, -0.6);
  dot(g, w * 0.5, y - h * 0.8, 0.4, shine);
  dot(g, -w * 0.6, y - h * 0.5, 0.35, shine);
  return { y, h };
};
const eyes = (g: G, x: number, y: number, gap: number, r: number, white = "#fff", pupil = "#140a1c") => {
  for (const s of [-1, 1]) {
    dot(g, x + s * gap, y, r, white, r * 1.12);
    dot(g, x + s * gap + r * 0.2, y + r * 0.15, r * 0.52, pupil, r * 0.6);
  }
};
const MOB_ART: Record<string, Paint> = {
  slime: (g, p) => {
    const { y, h } = slimeBody(g, p, "#46c84e", "#2c9a44", "#c8ffb8");
    eyes(g, 0, y - h * 1.15, 1.7, 1.15);
    line(g, [-0.9, y - h * 0.55, 0.2, y - h * 0.45, 1.1, y - h * 0.6], "#0e3a1c", 0.5);
  },
  rat: (g, p) => {
    const a = p * TAU, run = Math.sin(a);
    g.strokeStyle = "#f08ab8";
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(-3.6, 2);
    g.bezierCurveTo(-6, 2.6, -6.4, -0.6 + run, -7.4, -1.6 + run * 1.6);
    g.stroke();
    for (const [x, s] of [[-2.4, 1], [-1.2, -1], [1.6, 1], [2.6, -1]]) line(g, [x, 2.4, x + run * s * 1.5, 4.6], "#5e5870", 1);
    dot(g, -0.7, 1, 3.9, "#7e7890", 2.7);
    dot(g, -0.9, 2, 2.8, "#a8a2b8", 1.3);
    dot(g, 3.1, -0.1, 2.5, "#7e7890", 2.1);
    poly(g, [4.4, -1.2, 6.8, 0.7, 4.4, 1.6], "#8c86a0");
    dot(g, 6.6, 0.6, 0.6, "#ff8ac0");
    dot(g, 1.7, -2.3, 1.4, "#8c86a0");
    dot(g, 1.8, -2.2, 0.75, "#ff9ac8");
    dot(g, 3.7, -2.1, 1.1, "#8c86a0");
    dot(g, 4, -0.5, 0.62, "#ff3048");
    line(g, [5, 1.5, 5.1, 2.3], "#ffffff", 0.6);
  },
  bird: (g, p) => {
    const f = Math.sin(p * TAU), wy = -f * 4.2;
    for (const s of [-1, 1]) {
      poly(g, [s * 1.4, -1, s * 4.4, -1.6 + wy * 0.6, s * 7.8, wy - 0.6, s * 7, wy + 1.3, s * 5.8, wy * 0.7 + 1.3, s * 5.2, wy * 0.6 + 2.6, s * 3.6, wy * 0.4 + 2, s * 1.4, 2.2], "#dfe6f4");
      line(g, [s * 2, 0.4, s * 5.6, wy * 0.66 + 0.6], "#9fb0cc", 0.5);
    }
    dot(g, 0, 0.9, 2.5, "#ff9a3a", 3.2);
    dot(g, 0, 2.1, 1.6, "#ffd0a0", 1.7);
    dot(g, 0, -1.9, 2.1, "#ff9a3a");
    poly(g, [-1.5, -3.4, -0.6, -5.4, 0.2, -3.7, 1.2, -5, 1.2, -3.2], "#e05a2a");
    eyes(g, 0, -2.2, 0.95, 0.75);
    line(g, [-1.9, -3.2, -0.3, -2.7], "#3a1408", 0.5);
    line(g, [1.9, -3.2, 0.3, -2.7], "#3a1408", 0.5);
    poly(g, [-0.8, -1.4, 0.8, -1.4, 0, 0.3], "#ffe08a");
  },
  cloud: (g, p) => {
    const b = Math.sin(p * TAU) * 0.35;
    for (const [x, y, r] of [[-4, 0.8, 2.7], [4, 0.9, 2.6], [-1.9, -1.4 - b, 3.1], [1.9, -1 + b, 3], [0, 1.4, 3.6]]) dot(g, x, y, r + b * 0.3, "#8e9ab8");
    for (const [x, y, r] of [[-2.2, -2.1 - b, 2], [1.7, -1.7 + b, 1.9], [-4.2, 0.1, 1.6]]) dot(g, x, y, r, "#c8d2e8");
    line(g, [-3, -1.6, -0.9, -0.6], "#2a2440", 0.8);
    line(g, [3, -1.6, 0.9, -0.6], "#2a2440", 0.8);
    dot(g, -1.7, 0.2, 0.8, "#ff3a52");
    dot(g, 1.7, 0.2, 0.8, "#ff3a52");
    line(g, [-1.4, 2.5, -0.5, 1.9, 0.4, 2.5, 1.3, 1.9], "#2a2440", 0.6);
    for (let i = 0; i < 3; i++) {
      const q = (p + i / 3) % 1;
      line(g, [-2.8 + i * 2.8, 4.6 + q * 2.4, -3 + i * 2.8, 5.8 + q * 2.4], "#8ce4ff", 0.8);
    }
  },
  eye: (g, p) => {
    const a = p * TAU;
    for (let i = 0; i < 5; i++) {
      const x = -3.2 + i * 1.6, w = Math.sin(a + i * 1.3) * 1.1;
      line(g, [x, 3, x + w * 0.5, 5, x + w, 6.8 - Math.abs(i - 2) * 0.6], i % 2 ? "#b81c40" : "#d83058", 0.9);
    }
    dot(g, 0, -0.6, 5, "#f4eef0");
    for (const [x, y, x2, y2] of [[-4.6, -1.6, -2.6, -1.2], [-3.8, 1.8, -2.2, 0.8], [4.5, -2, 2.8, -1.3], [3.6, 2, 2.3, 0.9], [0.6, -5, 0.3, -3.3]]) line(g, [x, y, (x + x2) / 2 + 0.4, (y + y2) / 2 - 0.3, x2, y2], "#ff7088", 0.4);
    dot(g, 0, -0.6, 2.9, "#c01838");
    dot(g, 0, -0.6, 2.3, "#ff3a4e");
    dot(g, 0, -0.6, 0.75 + Math.sin(a) * 0.15, "#16060c", 2);
    dot(g, -1.1, -1.8, 0.7, "#ffffff");
  },
  alien: (g, p) => {
    const a = p * TAU, s = Math.sin(a);
    line(g, [-0.9, 3, -1.6 - s * 0.9, 6], "#4cb848", 1.1);
    line(g, [0.9, 3, 1.6 - s * 0.9, 6], "#4cb848", 1.1);
    line(g, [-1.2, 1.6, -3.2, 2.6 + s], "#5cd454", 0.9);
    line(g, [1.2, 1.6, 3.2, 2.6 - s], "#5cd454", 0.9);
    box(g, -1.5, 0.6, 3, 3.4, 1.2, "#5cd454");
    poly(g, [-5, -3.6, -3.6, -6.4, 0, -7.2, 3.6, -6.4, 5, -3.6, 3.4, -0.4, 0, 1.4, -3.4, -0.4], "#7cf06a");
    for (const m of [-1, 1]) {
      dot(g, m * 2.2, -2.8, 1.35, "#0c1410", 2, m * -0.6);
      dot(g, m * 2.2 - 0.4, -3.6, 0.42, "#c8fff0");
    }
    line(g, [-0.5, -0.1, 0.5, -0.1], "#1c5a24", 0.4);
    line(g, [0, -7, s * 0.8, -8.3], "#5cd454", 0.5);
    dot(g, s * 0.8, -8.3, 0.65, "#ff5fd2");
  },
  ufo: (g, p) => {
    dot(g, 0, -1.6, 3.6, "#8cdcf4", 3.8);
    dot(g, -1.2, -3.2, 0.9, "#ffffff", 0.7);
    dot(g, 0, -1.9, 1.5, "#7cf06a", 1.7);
    dot(g, -0.6, -2, 0.42, "#101010", 0.6);
    dot(g, 0.6, -2, 0.42, "#101010", 0.6);
    dot(g, 0, 1.4, 7.8, "#7c84a4", 2.6);
    dot(g, 0, 0.7, 7.2, "#b4bcd4", 1.8);
    dot(g, 0, 3.2, 3, "#50587a", 1);
    const on = Math.floor(p * 8);
    for (let i = 0; i < 5; i++) dot(g, -5.2 + i * 2.6, 1.7 - Math.abs(i - 2) * 0.22, 0.72, (i + on) % 4 === 0 ? "#ffffff" : (i + on) % 2 ? "#ff5fd2" : "#ffe23c");
  },
  skull: (g, p) => {
    const a = p * TAU, j = 0.6 + Math.abs(Math.sin(a)) * 1.1;
    for (let i = 0; i < 5; i++) {
      const x = -3.6 + i * 1.8, h = 3 + Math.sin(a + i * 2.1) * 1.4 + (2 - Math.abs(i - 2));
      poly(g, [x - 1.4, -2, x + Math.sin(a + i) * 0.7, -3.6 - h, x + 1.4, -2], i % 2 ? "#c83cff" : "#ff5fd2");
    }
    dot(g, 0, -0.9, 4.7, "#ffe4f6", 4.2);
    box(g, -2.6, 2, 5.2, 1.9, 0.6, "#ffe4f6");
    box(g, -2.4, 3.1 + j, 4.8, 1.6, 0.7, "#e8b8dc");
    box(g, -2.2, 3.6, 4.4, j, 0.1, "#3a0838");
    for (const m of [-1, 1]) {
      dot(g, m * 1.95, -0.7, 1.45, "#3a0838", 1.6);
      dot(g, m * 1.95, -0.5, 0.6, "#ff3ad0");
    }
    poly(g, [0, 0.7, 0.7, 2, -0.7, 2], "#3a0838");
    for (let i = -1; i <= 1; i++) line(g, [i * 1.2, 2.9, i * 1.2, 3.9], "#3a0838", 0.35);
  },
};
export function drawMob(kind: string, p: number, S: number): Pic {
  return press(MOB_BOX, MOB_BOX, S, (g) => MOB_ART[kind](g, p));
}

// ---------- THE BOSSES ----------
export const BOSS_BOX = 48;
const crown = (g: G, x: number, y: number, w: number) => {
  poly(g, [x - w, y, x - w * 1.12, y - w * 0.95, x - w * 0.5, y - w * 0.42, x, y - w * 1.2, x + w * 0.5, y - w * 0.42, x + w * 1.12, y - w * 0.95, x + w, y], "#ff5fd2");
  line(g, [x - w * 0.95, y - w * 0.12, x + w * 0.95, y - w * 0.12], "#ffb0ec", w * 0.16);
  for (const [a, b] of [[-1.12, -0.95], [0, -1.2], [1.12, -0.95]]) dot(g, x + a * w, y + b * w, w * 0.15, "#e8f4ff");
};
const BOSS_ART: Paint[] = [
  // KING SLIME
  (g, p) => {
    g.scale(2.9, 2.9);
    const { y, h } = slimeBody(g, p, "#3cb84c", "#22863c", "#c8ffb8");
    // (things he swallowed)
    line(g, [-2.6, y - 1.6, -1.2, y - 0.9], "#e8f0e0", 0.5);
    dot(g, 2.4, y - 1.1, 0.55, "#1c6a30");
    eyes(g, 0, y - h * 1.2, 1.75, 1.15, "#fff", "#7a0a2a");
    line(g, [-2.9, y - h * 1.75, -0.8, y - h * 1.42], "#0e3a1c", 0.55);
    line(g, [2.9, y - h * 1.75, 0.8, y - h * 1.42], "#0e3a1c", 0.55);
    poly(g, [-2, y - h * 0.72, 2, y - h * 0.72, 1.3, y - h * 0.22, -1.3, y - h * 0.22], "#0e3a1c");
    for (const x of [-1.2, 0.2, 1.3]) poly(g, [x - 0.4, y - h * 0.72, x + 0.4, y - h * 0.72, x, y - h * 0.42], "#fff");
    crown(g, 0, y - h * 1.95, 1.7);
  },
  // THUNDERHEAD
  (g, p) => {
    const b = Math.sin(p * TAU);
    for (const x of [-9, -1, 8]) {
      const f = (Math.floor(p * 8) + (x > 0 ? 2 : 0)) % 4 < 2;
      poly(g, [x, 6, x + 4, 6, x + 1.6, 11, x + 4.6, 11, x - 2, 19 + (f ? 1.5 : 0), x, 12.8, x - 2.6, 12.8], f ? "#ffffff" : "#ffe23c");
    }
    for (const [x, y, r] of [[-13, 2, 6.6], [13, 2.4, 6.4], [-7, -5 - b * 0.6, 8], [7, -4 + b * 0.6, 7.8], [0, 3, 9.4], [0, -8 - b * 0.4, 7]]) dot(g, x, y, r, "#4c5478");
    for (const [x, y, r] of [[-8, -7 - b * 0.6, 5], [6, -6 + b * 0.6, 4.8], [-14, 0, 3.8], [0, -10.4 - b * 0.4, 4.2]]) dot(g, x, y, r, "#7c88b0");
    for (const m of [-1, 1]) {
      poly(g, [m * 9, -4.6, m * 2.2, -0.4, m * 3.2, 2.4, m * 8, 1], "#8cf4ff");
      dot(g, m * 5, 0.2, 1.2, "#ffffff");
      line(g, [m * 10, -6.4, m * 1.8, -1.6], "#1c1c38", 2);
    }
    g.fillStyle = "#1c1c38";
    g.beginPath();
    g.moveTo(-6, 5);
    g.quadraticCurveTo(0, 3, 6, 5);
    g.quadraticCurveTo(0, 11 + b, -6, 5);
    g.fill();
    for (let i = -2; i <= 2; i++) poly(g, [i * 2 - 0.8, 4.2, i * 2 + 0.8, 4.2, i * 2, 6], "#e8f4ff");
  },
  // THE ALL-SEER
  (g, p) => {
    const a = p * TAU;
    for (let i = 0; i < 9; i++) {
      const q = Math.PI * (0.1 + (i / 8) * 0.8), w = Math.sin(a + i * 1.1);
      const x = Math.cos(q) * 11, y = Math.sin(q) * 11 - 3;
      line(g, [x, y, x * 1.3 + w * 1.6, y + 5, x * 1.35 - w * 2, y + 9], i % 2 ? "#8c1638" : "#b82450", 2.4);
      dot(g, x * 1.35 - w * 2, y + 9, 1.7, "#f4eef0");
      dot(g, x * 1.35 - w * 2, y + 9.2, 0.8, "#c01838");
    }
    dot(g, 0, -3, 14, "#f0e6ea");
    for (let i = 0; i < 12; i++) {
      const q = (i / 12) * TAU + 0.2, c = Math.cos(q), s = Math.sin(q);
      line(g, [c * 13, s * 13 - 3, c * 11 + s * 1.4, s * 11 - 3 - c, c * 9, s * 9 - 3], "#ff6480", 0.8);
    }
    dot(g, 0, -3, 8.2, "#7a1030");
    dot(g, 0, -3, 7, "#e82848");
    for (let i = 0; i < 16; i++) {
      const q = (i / 16) * TAU + a / 16;
      line(g, [Math.cos(q) * 3, Math.sin(q) * 3 - 3, Math.cos(q) * 6.4, Math.sin(q) * 6.4 - 3], "#ff9a5a", 0.6);
    }
    dot(g, 0, -3, 2 + Math.sin(a) * 0.5, "#14040a", 5.6);
    dot(g, -3.4, -6.6, 1.8, "#ffffff");
    g.fillStyle = "#a82048";
    g.beginPath();
    g.arc(0, -3, 14.6, Math.PI * 1.08, Math.PI * 1.92);
    g.quadraticCurveTo(0, -12.6, -14, -6.6);
    g.fill();
  },
  // THE MOTHERSHIP
  (g, p) => {
    dot(g, 0, -6, 8.6, "#7cd4f0", 9.4);
    dot(g, -3, -10.4, 2, "#ffffff", 1.4, -0.5);
    for (const x of [-3.6, 0, 3.6]) {
      dot(g, x, -5.6 + Math.sin(p * TAU + x) * 0.5, 1.9, "#7cf06a", 2.4);
      dot(g, x - 0.7, -5.9 + Math.sin(p * TAU + x) * 0.5, 0.55, "#101010", 0.9);
      dot(g, x + 0.7, -5.9 + Math.sin(p * TAU + x) * 0.5, 0.55, "#101010", 0.9);
    }
    dot(g, 0, 3.4, 21, "#565e84", 6.6);
    dot(g, 0, 1.6, 19.6, "#a4acc8", 4.9);
    dot(g, 0, 0.6, 14, "#c8d0e4", 2.8);
    for (let i = 0; i < 8; i++) line(g, [-16 + i * 4.6, 1 + Math.abs(i - 3.5) * 0.3, -17 + i * 4.9, 5 - Math.abs(i - 3.5) * 0.3], "#7c84a4", 0.6);
    dot(g, 0, 8.6, 7.4, "#3a4064", 2.4);
    dot(g, 0, 9, 4.8, "#ff5fd2", 1.4);
    const on = Math.floor(p * 8);
    for (let i = 0; i < 9; i++) dot(g, -17 + i * 4.25, 5.2 - Math.abs(i - 4) * 0.3, 1.25, (i + on) % 4 === 0 ? "#ffffff" : (i + on) % 2 ? "#ff5fd2" : "#7cf06a");
    line(g, [-6, -13, -9, -18], "#a4acc8", 0.9);
    line(g, [6, -13, 9, -18], "#a4acc8", 0.9);
    dot(g, -9, -18, 1.3, "#ff3a52");
    dot(g, 9, -18, 1.3, "#ff3a52");
  },
  // THE BAD TRIP
  (g, p) => {
    const a = p * TAU, j = 1.2 + Math.abs(Math.sin(a)) * 3;
    for (let i = 0; i < 9; i++) {
      const x = -12 + i * 3, h = 9 + Math.sin(a + i * 2.1) * 3 + (4 - Math.abs(i - 4)) * 1.3;
      poly(g, [x - 3.4, -3, x + Math.sin(a + i) * 1.8, -8 - h, x + 3.4, -3], ["#5cf6ff", "#ff5fd2", "#c83cff"][i % 3]);
    }
    dot(g, 0, -2.6, 13.6, "#ffe4f6", 12);
    dot(g, 0, 1, 9.6, "#f4c8e6", 7);
    box(g, -7.6, 5.4, 15.2, 5.6, 1.6, "#ffe4f6");
    box(g, -6.6, 9.4, 13.2, j + 1, 0.2, "#3a0838");
    box(g, -7, 10 + j, 14, 4, 1.8, "#e8b0d8");
    for (const m of [-1, 1]) {
      dot(g, m * 5.6, -1.8, 4.2, "#3a0838", 4.6);
      // (the eyes spin like a trip)
      for (let k = 0; k < 14; k++) {
        const q = a * m + k * 0.62, r = 0.3 + k * 0.23;
        dot(g, m * 5.6 + Math.cos(q) * r, -1.8 + Math.sin(q) * r, 0.62, k % 3 ? "#ff3ad0" : "#5cf6ff");
      }
      line(g, [m * 11, -8.6, m * 2.6, -5.8], "#c884b4", 1.5);
    }
    poly(g, [0, 2, 2, 5.4, -2, 5.4], "#3a0838");
    for (let i = -3; i <= 3; i++) {
      line(g, [i * 2, 7.6, i * 2, 11], "#3a0838", 0.7);
      line(g, [i * 2, 10.4 + j, i * 2, 12.6 + j], "#3a0838", 0.7);
    }
    line(g, [3, -14, 1.6, -11, 3.4, -9.6, 2.4, -7.6], "#c884b4", 0.7);
  },
];
export function drawBoss(i: number, p: number, S: number): Pic {
  return press(BOSS_BOX, BOSS_BOX, S, (g) => BOSS_ART[i % BOSS_ART.length](g, p));
}

// ---------- YOUR WEAPONS (what spins around you) ----------
export const TOOL_BOX = 18;
export function drawTool(t: number, p: number, S: number): Pic {
  return press(TOOL_BOX, TOOL_BOX, S, (g) => {
    const a = p * TAU;
    if (t === 0) {
      g.rotate(a / 4);
      for (let i = 0; i < 8; i++) {
        g.save();
        g.rotate((i / 8) * TAU);
        poly(g, [-0.75, -1, 0, i % 2 ? -3 : -3.9, 0.75, -1], "#e4e8f4");
        g.restore();
      }
      dot(g, 0, 0, 1.7, "#a0a6bc");
      dot(g, -0.5, -0.5, 0.6, "#ffffff");
    } else if (t === 1) {
      g.rotate(a / 10);
      for (let i = 0; i < 10; i++) {
        g.save();
        g.rotate((i / 10) * TAU);
        poly(g, [-1.4, -2.7, 1.2, -4.7, 1.3, -2.7], "#dfe4f0");
        g.restore();
      }
      dot(g, 0, 0, 3.4, "#b8bed0");
      dot(g, 0, 0, 2.3, "#d8dcec");
      dot(g, 0, 0, 1.1, "#ff5fd2");
      dot(g, 0, 0, 0.45, "#40304a");
    } else if (t === 2) {
      for (let i = 0; i < 9; i++) {
        const q = (i / 9) * TAU, r = 4.2 + Math.sin(a + i * 2.3) * 1.1;
        dot(g, Math.cos(q) * r * 0.66, Math.sin(q) * r * 0.66 - 0.4, 1.9, "#ff3a1c");
      }
      dot(g, 0, 0, 3.2, "#ff8a1c");
      dot(g, 0.2, 0.4, 2.1, "#ffd050");
      dot(g, 0.3, 0.6, 1.1, "#ffffff");
    } else if (t === 3) {
      g.rotate(Math.sin(a) * 0.25);
      for (let i = 0; i < 6; i++) {
        g.save();
        g.rotate((i / 6) * TAU);
        const l = 4.4 + ((Math.floor(p * 8) + i) % 2) * 1.6;
        poly(g, [-0.9, 0, 0.5, -l * 0.55, -0.4, -l * 0.55, 0.3, -l, 1.1, -l * 0.4, 0.4, -l * 0.42], "#8cecff");
        g.restore();
      }
      dot(g, 0, 0, 2.5, "#c8f8ff");
      dot(g, 0, 0, 1.4, "#ffffff");
    } else {
      for (let i = 0; i < 12; i++) {
        g.save();
        g.rotate((i / 12) * TAU + a / 12);
        poly(g, [-1.1, -3.6, 0, -6.4 - Math.sin(a + i * 1.7) * 0.9, 1.1, -3.6], i % 2 ? "#ff3ab8" : "#ff8ae4");
        g.restore();
      }
      dot(g, 0, 0, 4.2, "#ff5fd2");
      dot(g, -0.3, -0.3, 3, "#ffa8ec");
      dot(g, -0.5, -0.5, 1.7, "#ffffff");
    }
  }, t === 4 ? "#4a0a4c" : t === 2 ? "#4a0c10" : t === 3 ? "#0c2a4c" : "#120818", t < 2);
}

// ---------- the little things ----------
export function drawBudPic(S: number): Pic {
  return press(9, 9, S, (g) => {
    leaf(g, 0, 1.6, 3.6, "#2c8a34");
    for (const [x, y, r] of [[-0.9, 0.9, 1.2], [0.9, 0.9, 1.2], [0, -0.3, 1.4], [0, -1.5, 0.9]]) dot(g, x, y, r, "#6cea5c");
    dot(g, -0.5, -0.7, 0.45, "#d0ffb0");
    dot(g, 0.8, 0.6, 0.35, "#ff9a3a");
  }, "#0c2a14");
}
/** what an ELITE drops: 0 = a heart, 1 = the magnet, 2 = the bong (clears the screen) */
export function drawGift(k: number, S: number): Pic {
  return press(16, 16, S, (g) => {
    if (k === 0) {
      dot(g, -2, -1.3, 2.3, "#ff3a5c");
      dot(g, 2, -1.3, 2.3, "#ff3a5c");
      poly(g, [-4.1, -0.4, 4.1, -0.4, 0, 4.6], "#ff3a5c");
      dot(g, -2.2, -1.9, 0.8, "#ffd0d8");
    } else if (k === 1) {
      g.strokeStyle = "#ff5fd2";
      g.lineWidth = 2.5;
      g.lineCap = "butt";
      g.beginPath();
      g.moveTo(-3.2, 3.4);
      g.lineTo(-3.2, -0.6);
      g.arc(0, -0.6, 3.2, Math.PI, 0);
      g.lineTo(3.2, 3.4);
      g.stroke();
      box(g, -4.5, 2.2, 2.6, 2.2, 0.2, "#ffffff");
      box(g, 1.9, 2.2, 2.6, 2.2, 0.2, "#ffffff");
    } else {
      dot(g, 0, 3, 3.6, "#6cd8f0", 3);
      box(g, -1.3, -5.6, 2.6, 7, 0.4, "#8ce8fa");
      box(g, -1.9, -6.4, 3.8, 1.3, 0.5, "#d0f8ff");
      dot(g, 0, 3.8, 2.8, "#3a9a4c", 1.6);
      line(g, [2.2, 2, 4.4, -0.6], "#ff5fd2", 1);
      dot(g, 4.6, -1, 1.1, "#ff5fd2");
      dot(g, -1.6, 1.6, 0.6, "#ffffff");
    }
  });
}

// ---------- THE UPGRADE PICTURES ----------
export function drawUpgrade(id: string, col: string, S: number): Pic {
  return press(26, 22, S, (g) => {
    if (id === "spike" || id === "ring2") {
      g.strokeStyle = "#6a4c8c";
      g.lineWidth = 0.7;
      g.beginPath();
      g.arc(0, 0, 7.4, 0, TAU);
      g.stroke();
      const n = id === "spike" ? 5 : 3;
      for (let i = 0; i < n; i++) dot(g, Math.cos((i / n) * TAU - 1.57) * 7.4, Math.sin((i / n) * TAU - 1.57) * 7.4, 1.9, i ? "#c8cce0" : col);
      if (id === "ring2") for (let i = 0; i < 3; i++) dot(g, Math.cos((i / 3) * TAU + 1.57) * 3.4, Math.sin((i / 3) * TAU + 1.57) * 3.4, 1.5, col);
      else line(g, [-2, 0, 2, 0], "#fff", 1.2), line(g, [0, -2, 0, 2], "#fff", 1.2);
    } else if (id === "spin") {
      for (const o of [0, Math.PI]) {
        g.strokeStyle = col;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(0, 0, 6.2, o + 0.4, o + 2.5);
        g.stroke();
        const a = o + 2.7, x = Math.cos(a) * 6.2, y = Math.sin(a) * 6.2;
        g.save();
        g.translate(x, y);
        g.rotate(a + 1.57);
        poly(g, [3, 0, -1.2, -2.8, -1.2, 2.8], col);
        g.restore();
      }
      dot(g, 0, 0, 1.6, "#fff");
    } else if (id === "range") {
      dot(g, 0, 0, 2.4, "#fff");
      for (let i = 0; i < 4; i++) {
        g.save();
        g.rotate((i / 4) * TAU);
        line(g, [3.8, 0, 7, 0], col, 1.6);
        poly(g, [6.4, -2.4, 9.6, 0, 6.4, 2.4], col);
        g.restore();
      }
    } else if (id === "sharp") {
      g.rotate(0.7);
      poly(g, [-1.7, 3, -1.7, -6, 0, -9.4, 1.7, -6, 1.7, 3], "#e8ecf8");
      line(g, [0, -7, 0, 2.4], "#a0a8c0", 0.6);
      box(g, -3.6, 3, 7.2, 1.7, 0.6, col);
      box(g, -1, 4.6, 2, 4.4, 0.7, "#6a3a4c");
    } else if (id === "feet") {
      poly(g, [-5.4, -5, -0.6, -5, 0, -0.4, 5.4, 1.2, 7, 3.4, 6.6, 5, -5.6, 5], col);
      line(g, [-5.4, 5.4, 6.8, 5.4], "#ffffff", 1.6);
      for (const x of [0.6, 2.4]) line(g, [x - 1, -0.6 + (x - 0.6) * 0.4, x + 0.4, -2 + (x - 0.6) * 0.5], "#fff", 0.8);
      for (const y of [-3, 0, 3]) line(g, [-10.6, y, -7.6, y], "#fff", 0.8);
    } else if (id === "heart") {
      dot(g, -3.2, -2.2, 3.8, col);
      dot(g, 3.2, -2.2, 3.8, col);
      poly(g, [-6.8, -0.8, 6.8, -0.8, 0, 7.6], col);
      line(g, [-2.4, -0.4, 2.4, -0.4], "#fff", 1.6);
      line(g, [0, -2.8, 0, 2], "#fff", 1.6);
    } else if (id === "magnet") {
      g.strokeStyle = col;
      g.lineWidth = 4;
      g.lineCap = "butt";
      g.beginPath();
      g.moveTo(-5, 6);
      g.lineTo(-5, -1);
      g.arc(0, -1, 5, Math.PI, 0);
      g.lineTo(5, 6);
      g.stroke();
      g.lineCap = "round";
      box(g, -7, 4, 4, 3.6, 0.3, "#fff");
      box(g, 3, 4, 4, 3.6, 0.3, "#fff");
      dot(g, 0, 5, 1.7, "#6cea5c");
    } else if (id === "multi") {
      for (const a of [-0.55, 0, 0.55]) {
        g.save();
        g.translate(0, 7);
        g.rotate(a);
        poly(g, [-1.5, -9, 0, -14, 1.5, -9], a ? "#fff" : col);
        line(g, [0, -8.6, 0, -4.6], a ? "#c8b8d8" : col, 0.9);
        g.restore();
      }
      dot(g, 0, 7, 1.8, "#ff5fd2");
    } else {
      // THE MUNCHIES: a cookie
      dot(g, 0, 0, 7.6, "#d8944c");
      dot(g, 6.6, -5, 3.6, "#120818");
      for (const [x, y] of [[-3.4, -3], [1.2, -3.6], [-4, 2], [0.4, 1.2], [4.2, 1.8], [-0.6, 5]]) dot(g, x, y, 1.2, "#4a2410");
      dot(g, -1.4, -0.6, 0.8, "#6cea5c");
      dot(g, 2.8, 4.4, 0.8, "#6cea5c");
    }
  });
}

// ---------- THE FLOORS ----------
// One square of floor for every zone. It repeats without a seam. Painted a few rows per picture (see build), so the
// next zone's floor is ready before you get there and nothing ever stutters.
export const TILE = 192; // game pixels
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sm = (t: number) => t * t * (3 - 2 * t);
/** soft bumps that repeat every TILE; n = how many bumps in a row */
function noise(x: number, y: number, n: number, seed: number) {
  const u = (x / TILE) * n, v = (y / TILE) * n, i = Math.floor(u), j = Math.floor(v), a = sm(u - i), b = sm(v - j);
  const m = (k: number) => ((k % n) + n) % n, h = (p: number, q: number) => hash2(m(p) + seed * 57, m(q) + seed * 131);
  return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
}
const cell = { f1: 0, f2: 0, id: 0, dx: 0, dy: 0 };
/** which stone / puff / crystal this spot belongs to; n = how many in a row */
function cells(x: number, y: number, n: number, seed: number) {
  const k = TILE / n, u = x / k, v = y / k, i = Math.floor(u), j = Math.floor(v), m = (q: number) => ((q % n) + n) % n;
  cell.f1 = cell.f2 = 9;
  for (let b = j - 1; b <= j + 1; b++)
    for (let a = i - 1; a <= i + 1; a++) {
      const ha = hash2(m(a) + seed * 31, m(b) + 7), hb = hash2(m(a) + 101, m(b) + seed * 17);
      const dx = u - (a + 0.15 + ha * 0.7), dy = v - (b + 0.15 + hb * 0.7), d = Math.sqrt(dx * dx + dy * dy);
      if (d < cell.f1) {
        cell.f2 = cell.f1;
        cell.f1 = d;
        cell.id = ha;
        cell.dx = dx;
        cell.dy = dy;
      } else if (d < cell.f2) cell.f2 = d;
    }
  return cell;
}
const FLOORS: ((x: number, y: number, r: number) => Rgb)[] = [
  // THE BLOCK: old paving stones at night, cracks, puddles that mirror neon signs
  (x, y, r) => {
    const wx = x + (noise(x, y, 12, 1) - 0.5) * 5, wy = y + (noise(x, y, 12, 2) - 0.5) * 5;
    const wet = noise(x, y, 5, 3) * 0.7 + noise(x, y, 14, 4) * 0.3;
    if (wet > 0.67) {
      const e = (wet - 0.67) * 14, neon = noise(x * 1, y, 32, 5), side = noise(x, y, 6, 6);
      const base: Rgb = [20, 14, 36], c: Rgb = side > 0.5 ? [150, 40, 128] : [30, 104, 140];
      const s = Math.max(0, neon - 0.52) * 2.1 * (0.6 + 0.4 * Math.sin(y * 2.6 + neon * 6));
      return e < 0.22 ? [74, 62, 96] : mix(base, c, Math.max(0, Math.min(0.75, s)));
    }
    const row = Math.floor(wy / 16), off = (row % 2) * 12, col = Math.floor((wx + off) / 24);
    const u = (((wx + off) % 24) + 24) % 24, v = ((wy % 16) + 16) % 16, h = hash2(((col % 8) + 8) % 8, ((row % 12) + 12) % 12);
    let l = 0.86 + h * 0.3 + (noise(x, y, 48, 7) - 0.5) * 0.3 + (r - 0.5) * 0.1;
    if (u < 0.9 || v < 0.9) return [20, 15, 28];
    if (u < 1.8 || v < 1.8) l *= 1.28;
    if (u > 23.1 || v > 15.1) l *= 0.75;
    if (Math.abs(noise(x, y, 9, 8) - 0.5) < 0.008 && h > 0.3) return [22, 16, 30];
    const c: Rgb = h > 0.9 ? [66, 46, 74] : h < 0.12 ? [44, 44, 66] : [52, 44, 66];
    return [c[0] * l, c[1] * l, c[2] * l];
  },
  // CLOUD 9: walking on puffy clouds, the lights of the city far below in the gaps
  (x, y, r) => {
    const w = (noise(x, y, 16, 1) - 0.5) * 6;
    const big = cells(x + w, y - w, 9, 2), f = big.f1, lit = -(big.dx + big.dy * 1.3), id = big.id;
    const sml = cells(x - w, y + w, 22, 3), puff = 1 - sml.f1;
    const gap = noise(x, y, 5, 4);
    if (gap > 0.66 && f > 0.34) {
      // down there
      return r > 0.987 ? (r > 0.994 ? [255, 150, 220] : [160, 230, 255]) : gap > 0.7 ? [10, 16, 34] : [26, 66, 92];
    }
    const dome = Math.max(0, 1 - f * f * 1.5);
    const l = 0.24 + dome * 0.42 + lit * 0.3 + puff * 0.22 + id * 0.1 + (r - 0.5) * 0.03;
    const q = Math.round(l * 9) / 9; // (in steps, like it's painted)
    return mix([13, 32, 52], [62, 108, 130], Math.max(0, Math.min(1, q - 0.15)));
  },
  // THE STRATOSPHERE: a sheet of blue ice, frost and long scratches of wind
  (x, y, r) => {
    const c = cells(x + (noise(x, y, 20, 1) - 0.5) * 3, y, 7, 5), edge = c.f2 - c.f1, id = c.id, tilt = c.dx * (id - 0.5) * 2 + c.dy * (0.5 - id);
    if (edge < 0.03) return [78, 110, 172];
    if (edge < 0.055) return [48, 70, 134];
    const wind = noise(x * 1, y * 3, 30, 6), frost = noise(x, y, 40, 7) * noise(x, y, 6, 8);
    let l = 0.8 + id * 0.35 + tilt * 0.5 + (r - 0.5) * 0.06;
    if (wind > 0.8) l += 0.22;
    const b: Rgb = [30 * l, 44 * l, 98 * l];
    return frost > 0.42 ? mix(b, [84, 112, 172], Math.min(0.45, (frost - 0.42) * 3)) : b;
  },
  // OUTER SPACE: clouds of gas and dust (the stars are drawn on top, at different depths)
  (x, y, r) => {
    const a = noise(x, y, 4, 1), w = noise(x + a * 24, y - a * 24, 7, 2) * 0.6 + noise(x + a * 40, y, 15, 3) * 0.28 + noise(x, y, 34, 4) * 0.12;
    const q = Math.round(Math.max(0, w - 0.42) * 26) / 26, p = noise(x, y, 3, 5);
    const c = mix([6, 5, 15], p > 0.5 ? [112, 34, 128] : [26, 62, 138], Math.min(0.75, q * 2));
    const g = (r - 0.5) * 5;
    return [c[0] + g, c[1] + g, c[2] + g];
  },
  // THE PINK VOID: liquid, like a lava lamp
  (x, y, r) => {
    const a = noise(x, y, 5, 1) * 30, b = noise(x, y, 5, 2) * 30, w = noise(x + a, y + b, 6, 3) * 0.75 + noise(x + b, y - a, 13, 4) * 0.25;
    const f = (w * 7) % 1, band = Math.floor(w * 7), l = f < 0.1 ? 1.7 : f > 0.86 ? 0.68 : 1 + (0.5 - f) * 0.25;
    const c: Rgb[] = [[36, 6, 46], [66, 10, 74], [44, 8, 72], [92, 16, 88], [54, 10, 60], [30, 8, 58], [80, 14, 92]];
    const k = c[((band % 7) + 7) % 7], g = l + (r - 0.5) * 0.06;
    return [k[0] * g, k[1] * g, k[2] * g];
  },
];
/** turns a colour round the colour wheel (the second time round, the zones come in other colours) */
export function turn([r, g, b]: Rgb, deg: number): Rgb {
  if (!deg) return [r, g, b];
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [
    r * (0.213 + c * 0.787 - s * 0.213) + g * (0.715 - c * 0.715 - s * 0.715) + b * (0.072 - c * 0.072 + s * 0.928),
    r * (0.213 - c * 0.213 + s * 0.143) + g * (0.715 + c * 0.285 + s * 0.14) + b * (0.072 - c * 0.072 - s * 0.283),
    r * (0.213 - c * 0.213 - s * 0.787) + g * (0.715 - c * 0.715 + s * 0.715) + b * (0.072 + c * 0.928 + s * 0.072),
  ];
}
export class Floor {
  pic: Pic;
  done = false;
  private y = 0;
  private g: G;
  constructor(public zone: number, public hue: number, private R: number) {
    this.pic = canvas(TILE * R, TILE * R);
    this.g = this.pic.getContext("2d")!;
  }
  /** paints for about this many milliseconds */
  build(ms: number) {
    const t0 = performance.now(), N = this.pic.width, f = FLOORS[this.zone], R = this.R;
    while (!this.done && performance.now() - t0 < ms) {
      const id = this.g.createImageData(N, 4), d = id.data;
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < N; i++) {
          const c = turn(f((i + 0.5) / R, (this.y + j + 0.5) / R, hash2(i, this.y + j)), this.hue), o = (j * N + i) * 4;
          d[o] = c[0];
          d[o + 1] = c[1];
          d[o + 2] = c[2];
          d[o + 3] = 255;
        }
      this.g.putImageData(id, 0, this.y);
      this.y += 4;
      this.done = this.y >= N;
    }
  }
}

// ---------- THINGS LYING AROUND (only to look at, you walk past them) ----------
export type Prop = { w: number; h: number; foot: number; flat?: boolean; glow?: Rgb; gy?: number; gr?: number; float?: boolean; draw: (g: G) => void };
export const PROPS: Prop[][] = [
  [
    { w: 18, h: 44, foot: 21, glow: [255, 170, 220], gy: -15, gr: 34, draw: (g) => { line(g, [0, 20, 0, -14], "#4a4460", 1.6); box(g, -2.4, 18, 4.8, 3, 0.8, "#5c5676"); line(g, [0, -14, 3, -18, 5.4, -17], "#4a4460", 1.4); poly(g, [2.8, -17.4, 8, -17.4, 6.8, -14.4, 4, -14.4], "#6a6488"); dot(g, 5.4, -14, 1.7, "#ffe0f4"); } },
    { w: 20, h: 14, foot: 0, flat: true, draw: (g) => { dot(g, 0, 0, 8.4, "#3a3448", 5.4); dot(g, 0, -0.3, 7, "#544e68", 4.3); for (let i = -2; i <= 2; i++) line(g, [i * 2.4, -3 + Math.abs(i) * 0.5, i * 2.4, 2.6 - Math.abs(i) * 0.5], "#2a2438", 0.8); } },
    { w: 30, h: 30, foot: 0, flat: true, draw: (g) => { g.rotate(0.3); leaf(g, 0, 5, 12, "#a83a94", "#6a2468"); } },
    { w: 12, h: 14, foot: 6, draw: (g) => { box(g, -4.4, 4, 8.8, 1.6, 0.5, "#c84a28"); poly(g, [-3, 4, -0.9, -5.4, 0.9, -5.4, 3, 4], "#ff7a3a"); poly(g, [-2.2, 1, -1.6, -1.6, 1.6, -1.6, 2.2, 1], "#f4f0f8"); } },
    { w: 16, h: 20, foot: 9, draw: (g) => { box(g, -5, -5, 10, 13.4, 1, "#565e78"); for (const x of [-2.6, 0, 2.6]) line(g, [x, -3, x, 7], "#3c4258", 0.8); box(g, -6, -7, 12, 2.6, 1, "#727a96"); poly(g, [-4, -7, -2.4, -9.4, 0.4, -7.4, 3, -9, 4, -7], "#2c2638"); } },
  ],
  [
    { w: 34, h: 20, foot: 0, float: true, draw: (g) => { for (const [x, y, r] of [[-9, 2, 5], [9, 2.4, 4.8], [-3, -1.6, 6.4], [4.6, -0.8, 5.6], [0, 3, 6]]) dot(g, x, y, r, "#5a94aa"); for (const [x, y, r] of [[-4, -3.6, 3.8], [4, -2.6, 3], [-9.6, 0.6, 2.6]]) dot(g, x, y, r, "#8cc0d0"); } },
    { w: 18, h: 30, foot: 14, float: true, glow: [255, 120, 210], gy: -4, gr: 22, draw: (g) => { poly(g, [-3.4, 1, 3.4, 1, 1.8, 6, -1.8, 6], "#c83c9c"); dot(g, 0, -4, 6.4, "#ff6ac8", 7.4); dot(g, 0, -4, 3, "#ff9ade", 7.3); line(g, [-1.6, 6, -1.6, 9], "#7a5a8a", 0.5); line(g, [1.6, 6, 1.6, 9], "#7a5a8a", 0.5); box(g, -2.4, 9, 4.8, 3.4, 0.6, "#8a5a3a"); } },
    { w: 14, h: 14, foot: 5, draw: (g) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - 1.57; poly(g, [Math.cos(a) * 5.6, Math.sin(a) * 5.6, Math.cos(a + 0.63) * 2.4, Math.sin(a + 0.63) * 2.4, 0, 0, Math.cos(a - 0.63) * 2.4, Math.sin(a - 0.63) * 2.4], "#a4e8f4"); } dot(g, 0, 0, 2, "#e0ffff"); } },
  ],
  [
    { w: 18, h: 30, foot: 12, glow: [110, 190, 255], gy: 2, gr: 26, draw: (g) => { poly(g, [-6, 12, -7, 2, -4.4, -3, -2.4, 3, -2, 12], "#5a8ae0"); poly(g, [-3, 12, -3, -8, 0, -13, 3, -7, 3, 12], "#8cc4ff"); poly(g, [2, 12, 2.6, 0, 5, -4, 7, 2, 6, 12], "#6a9cf0"); poly(g, [-0.4, 10, -0.4, -9, 1.6, -6.6, 1.6, 10], "#d8f0ff"); } },
    { w: 16, h: 26, foot: 10, float: true, draw: (g) => { dot(g, 0, -5, 5.8, "#dfe8f8", 6.6); dot(g, -1.8, -7.4, 1.6, "#ffffff"); line(g, [0, 1.6, 0, 7], "#8c98b8", 0.5); box(g, -2.4, 7, 4.8, 3.6, 0.5, "#c0406a"); dot(g, 0.9, 8.6, 0.7, "#ffffff"); } },
    { w: 24, h: 12, foot: 4, draw: (g) => { poly(g, [-10, 4, -8, -1, -4, -3, 0, -1.4, 4, -4, 9, 0, 10, 4], "#7ea4e4"); poly(g, [-7.6, -0.8, -4, -3, 0, -1.4, -3, 0.6], "#dcecff"); poly(g, [1, -2, 4, -4, 8, -0.6, 4, -0.6], "#dcecff"); } },
  ],
  [
    { w: 44, h: 44, foot: 0, float: true, flat: true, glow: [150, 100, 255], gy: 0, gr: 34, draw: (g) => { dot(g, 0, 0, 12, "#7a4cc8"); for (const [y, h, c] of [[-6, 1.6, "#9a6ce8"], [-1, 2, "#5a34a0"], [4.6, 1.7, "#a884f0"]] as [number, number, string][]) dot(g, 0, y, Math.sqrt(144 - y * y) - 0.6, c, h); g.strokeStyle = "#e8b0f0"; g.lineWidth = 1.7; g.beginPath(); g.ellipse(0, 1, 19, 4.6, -0.3, -0.35, Math.PI + 0.35); g.stroke(); } },
    { w: 22, h: 20, foot: 6, float: true, draw: (g) => { poly(g, [-8, 1, -6, -5, -1, -7, 5, -5.4, 8, -0.6, 6, 5, 0, 7, -6, 5.4], "#6a6078"); for (const [x, y, r] of [[-2.6, -2, 2.1], [3, 1.6, 1.7], [-3, 3.4, 1.2]]) { dot(g, x, y, r, "#483f58"); dot(g, x + 0.4, y + 0.5, r * 0.7, "#585068"); } } },
    { w: 34, h: 16, foot: 4, float: true, draw: (g) => { for (const s of [-1, 1]) { box(g, s > 0 ? 4.4 : -14.4, -4, 10, 7, 0.4, "#2c58b8"); for (let i = 0; i < 4; i++) line(g, [s * (5.8 + i * 2.6), -3.6, s * (5.8 + i * 2.6), 2.6], "#7ca8f0", 0.4); } box(g, -3.2, -4.4, 6.4, 8, 1, "#c4c8d8"); dot(g, 0, -5, 2.4, "#e8ecf8", 1.4); line(g, [0, -5.6, 0, -7], "#e8ecf8", 0.5); dot(g, 0, 0, 1, "#ff3a52"); } },
  ],
  [
    { w: 22, h: 26, foot: 11, glow: [255, 90, 210], gy: -3, gr: 26, draw: (g) => { poly(g, [-1.8, 11, -1.2, -1, 1.2, -1, 2, 11], "#f0d0ec"); g.fillStyle = "#c83cff"; g.beginPath(); g.ellipse(0, -2, 8.6, 8, 0, Math.PI, 0); g.quadraticCurveTo(0, 1.4, -8.6, -2); g.fill(); for (const [x, y, r] of [[-4, -4.6, 1.6], [1.6, -7, 1.9], [5, -3.6, 1.2]]) dot(g, x, y, r, "#ffd0f6"); } },
    { w: 20, h: 24, foot: 10, draw: (g) => { box(g, -6.4, -10, 12.8, 20, 1, "#3a2048"); dot(g, 0, 3.4, 4.6, "#1c0c26"); dot(g, 0, 3.4, 3.4, "#ff5fd2"); dot(g, 0, 3.4, 1.4, "#1c0c26"); dot(g, 0, -5.4, 2.6, "#1c0c26"); dot(g, 0, -5.4, 1.6, "#5cf6ff"); } },
    { w: 16, h: 24, foot: 10, draw: (g) => { g.strokeStyle = "#8a2c9c"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 10); g.bezierCurveTo(-3, 4, 3, 2, 0, -3); g.stroke(); for (let i = 0; i < 7; i++) dot(g, Math.cos((i / 7) * TAU) * 3.6, Math.sin((i / 7) * TAU) * 3.6 - 5, 2, "#ff7ade"); dot(g, 0, -5, 3, "#fff0fa"); dot(g, 0.3, -5, 1.5, "#5a0a5c"); dot(g, -0.4, -5.7, 0.5, "#fff"); } },
  ],
];
export const drawProp = (p: Prop, S: number, hue: number): Pic => {
  const c = press(p.w, p.h, S, p.draw, "#140a1e");
  if (hue) {
    const g = c.getContext("2d")!, id = g.getImageData(0, 0, c.width, c.height), d = id.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) [d[i], d[i + 1], d[i + 2]] = turn([d[i], d[i + 1], d[i + 2]], hue).map((v) => Math.max(0, Math.min(255, v)));
    g.putImageData(id, 0, 0);
  }
  return c;
};
