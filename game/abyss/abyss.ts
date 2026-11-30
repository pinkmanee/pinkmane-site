// PINK ABYSS: a cozy 3D underwater world. You are a mermaid: swim anywhere, dive deeper through four zones (the water gets
// darker and stranger the deeper you go), find and scan the creatures, collect the pearls, fill the logbook.
// Nobody can hurt you and you can't lose.
//
// Everything is drawn by this one file (plain WebGL, no pictures, no libraries):
//   startAbyss(root, { font }) -> { stop() }
// Your look, the creatures you found and your pearls are remembered on this device.

type V3 = [number, number, number];
const hex = (h: string): V3 => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------------------------------------------------------- random numbers that are the same every visit
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash2 = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}
const fbm = (x: number, y: number) => noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15;

// ---------------------------------------------------------------- the sea floor: deeper the farther you swim from the middle
const WORLD_R = 200;
export function floorAt(x: number, z: number) {
  const r = Math.hypot(x, z);
  const base = -(5 + 0.1 * r + 0.0016 * r * r);
  return base + (fbm(x * 0.035 + 7, z * 0.035 + 3) - 0.5) * (5 + r * 0.05) + (noise(x * 0.16, z * 0.16) - 0.5) * 1.2;
}
const ZONES = [
  { id: "z0", name: "THE SUNNY SHALLOWS", to: 55, fog: hex("#27b8cf"), d: 0.02 },
  { id: "z1", name: "THE KELP CATHEDRAL", to: 105, fog: hex("#0f6f8f"), d: 0.026 },
  { id: "z2", name: "THE LANTERN FIELDS", to: 155, fog: hex("#2a1f7a"), d: 0.03 },
  { id: "z3", name: "THE PINK ABYSS", to: 999, fog: hex("#0a0420"), d: 0.034 },
];
const zoneOf = (x: number, z: number) => {
  const r = Math.hypot(x, z);
  return r < 55 ? 0 : r < 105 ? 1 : r < 155 ? 2 : 3;
};

// ---------------------------------------------------------------- building shapes (every corner: place, facing, colour, sway, glow)
const STRIDE = 11;
type Opt = { sw?: (x: number, y: number, z: number) => number; gl?: number; seg?: number; c2?: V3 };
class MB {
  a: number[] = [];
  v(p: V3, n: V3, c: V3, sw: number, gl: number) {
    this.a.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], sw, gl);
  }
  tri(p0: V3, p1: V3, p2: V3, c: V3, o: Opt = {}) {
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2], vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; } // (thin things are lit from above on both sides)
    for (const p of [p0, p1, p2]) this.v(p, [nx, ny, nz], c, o.sw ? o.sw(p[0], p[1], p[2]) : 0, o.gl ?? 0);
  }
  quad(p0: V3, p1: V3, p2: V3, p3: V3, c: V3, o: Opt = {}) {
    this.tri(p0, p1, p2, c, o);
    this.tri(p0, p2, p3, c, o);
  }
  // a ball / egg
  ell(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, c: V3, o: Opt = {}) {
    const seg = o.seg ?? 7, rings = Math.max(3, Math.round(seg * 0.6));
    const pt = (i: number, j: number): [V3, V3] => {
      const th = (i / seg) * Math.PI * 2, ph = (j / rings) * Math.PI;
      const nx = Math.sin(ph) * Math.cos(th), ny = Math.cos(ph), nz = Math.sin(ph) * Math.sin(th);
      return [[cx + nx * rx, cy + ny * ry, cz + nz * rz], [nx, ny, nz]];
    };
    const put = (q: [V3, V3]) => {
      const col = o.c2 ? mix3(o.c2, c, q[1][1] * 0.5 + 0.5) : c;
      this.v(q[0], q[1], col, o.sw ? o.sw(q[0][0], q[0][1], q[0][2]) : 0, o.gl ?? 0);
    };
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < seg; i++) {
        const a = pt(i, j), b = pt(i + 1, j), c1 = pt(i + 1, j + 1), d = pt(i, j + 1);
        if (j > 0) { put(a); put(b); put(c1); }
        if (j < rings - 1) { put(a); put(c1); put(d); }
      }
  }
  // a bendy pipe through some points (stalks, branches, tentacles, arches)
  tube(pts: V3[], rad: number[], c: V3, o: Opt = {}) {
    const k = o.seg ?? 5;
    const rings: V3[][] = [], norms: V3[][] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      const l = Math.hypot(dx, dy, dz) || 1;
      dx /= l; dy /= l; dz /= l;
      let ux = 0, uy = 1, uz = 0;
      if (Math.abs(dy) > 0.9) { ux = 1; uy = 0; }
      let sx = dy * uz - dz * uy, sy = dz * ux - dx * uz, sz = dx * uy - dy * ux;
      const sl = Math.hypot(sx, sy, sz) || 1;
      sx /= sl; sy /= sl; sz /= sl;
      const tx = sy * dz - sz * dy, ty = sz * dx - sx * dz, tz = sx * dy - sy * dx;
      const ring: V3[] = [], nr: V3[] = [];
      for (let j = 0; j < k; j++) {
        const an = (j / k) * Math.PI * 2, cs = Math.cos(an), sn = Math.sin(an);
        const n: V3 = [sx * cs + tx * sn, sy * cs + ty * sn, sz * cs + tz * sn];
        nr.push(n);
        ring.push([pts[i][0] + n[0] * rad[i], pts[i][1] + n[1] * rad[i], pts[i][2] + n[2] * rad[i]]);
      }
      rings.push(ring);
      norms.push(nr);
    }
    const put = (i: number, j: number) => {
      const p = rings[i][j % k];
      this.v(p, norms[i][j % k], c, o.sw ? o.sw(p[0], p[1], p[2]) : 0, o.gl ?? 0);
    };
    for (let i = 0; i < pts.length - 1; i++)
      for (let j = 0; j < k; j++) {
        put(i, j); put(i, j + 1); put(i + 1, j + 1);
        put(i, j); put(i + 1, j + 1); put(i + 1, j);
      }
  }
  add(o: MB, x: number, y: number, z: number, s = 1, yaw = 0) {
    const c = Math.cos(yaw), sn = Math.sin(yaw), a = o.a;
    for (let i = 0; i < a.length; i += STRIDE) {
      const px = a[i] * s, py = a[i + 1] * s, pz = a[i + 2] * s;
      this.a.push(x + px * c + pz * sn, y + py, z - px * sn + pz * c, a[i + 3] * c + a[i + 5] * sn, a[i + 4], -a[i + 3] * sn + a[i + 5] * c, a[i + 6], a[i + 7], a[i + 8], a[i + 9] * s, a[i + 10]);
    }
  }
}

// ---------------------------------------------------------------- the mermaid (you, and the Sirens)
export type Look = { tail: number; hair: number; skin: number; top: number; acc: number };
const TAILS = ["#ff4fb8", "#3ce8f0", "#9b6bff", "#42e08a", "#ffb347", "#ff5a5a", "#ffe066", "#f2f2ff"];
const HAIRS = ["#ff8ce0", "#2a1a3a", "#ffe9a8", "#7a3b12", "#3ce8f0", "#c22b2b", "#f2f2ff", "#9b6bff"];
const SKINS = ["#ffe0cf", "#f3c6a5", "#d9a074", "#a86b45", "#6e4226", "#bfe8ff"];
const TOPS = ["#ffd84a", "#ff4fb8", "#3ce8f0", "#f2f2ff", "#9b6bff", "#42e08a"];
const ACCS = ["NONE", "CROWN", "STAR", "SHELL", "BOW"];
function buildMermaid(L: Look): MB {
  const m = new MB();
  const tail = hex(TAILS[L.tail % TAILS.length]), hair = hex(HAIRS[L.hair % HAIRS.length]), skin = hex(SKINS[L.skin % SKINS.length]), top = hex(TOPS[L.top % TOPS.length]);
  const tailDark = mix3(tail, [0, 0, 0.1], 0.35), tailLight = mix3(tail, [1, 1, 1], 0.45);
  const w = (_x: number, _y: number, z: number) => Math.pow(clamp((0.15 - z) / 1.7, 0, 1), 1.4); // the tail waves, the head doesn't
  // head, face
  m.ell(0, 0.06, 0.62, 0.17, 0.18, 0.17, skin, { seg: 9 });
  m.ell(-0.07, 0.09, 0.77, 0.035, 0.045, 0.02, hex("#1a0a22"));
  m.ell(0.07, 0.09, 0.77, 0.035, 0.045, 0.02, hex("#1a0a22"));
  m.ell(0, 0.0, 0.78, 0.04, 0.018, 0.015, hex("#ff5f9e"));
  // hair: a cap and long locks flowing back
  m.ell(0, 0.13, 0.57, 0.19, 0.17, 0.19, hair, { seg: 9 });
  for (let i = 0; i < 6; i++) {
    const a = -0.9 + i * 0.36, ox = Math.sin(a) * 0.15, oy = 0.12 + Math.cos(a) * 0.1;
    m.tube([[ox, oy, 0.5], [ox * 1.25, oy + 0.03, 0.15], [ox * 1.3, oy, -0.25], [ox * 1.1, oy - 0.04, -0.6]], [0.075, 0.07, 0.055, 0.01], hair, { seg: 4, sw: (_x, _y, z) => clamp((0.5 - z) * 0.35, 0, 0.4) });
  }
  // body, top, arms
  m.ell(0, 0, 0.3, 0.15, 0.11, 0.24, skin, { seg: 8 });
  m.ell(0, 0.0, 0.36, 0.16, 0.12, 0.1, top, { seg: 8 });
  for (const s of [-1, 1]) {
    m.tube([[s * 0.15, 0.02, 0.42], [s * 0.24, -0.02, 0.2], [s * 0.26, -0.03, -0.05]], [0.045, 0.04, 0.03], skin, { seg: 4 });
    m.ell(s * 0.26, -0.03, -0.08, 0.04, 0.035, 0.05, skin, { seg: 5 });
  }
  // the tail: scales getting thinner, then the fin
  const N = 9;
  const pts: V3[] = [], rad: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    pts.push([0, 0, 0.14 - t * 1.25]);
    rad.push(lerp(0.155, 0.045, Math.pow(t, 0.8)));
  }
  m.tube(pts, rad, tail, { seg: 7, sw: w });
  for (let i = 1; i < N; i++) m.ell(0, rad[i] * 0.72, pts[i][2], rad[i] * 0.62, rad[i] * 0.4, 0.05, i % 2 ? tailLight : tailDark, { seg: 5, sw: w, gl: 0.15 });
  m.ell(0, 0, 0.14, 0.165, 0.12, 0.05, tailLight, { seg: 8, gl: 0.2 }); // the belt
  for (const s of [-1, 1]) {
    m.tri([0, 0, -1.08], [s * 0.5, 0.02, -1.62], [s * 0.1, 0, -1.4], tailLight, { sw: w, gl: 0.25 });
    m.tri([0, 0, -1.08], [s * 0.1, 0, -1.4], [0, 0, -1.3], tail, { sw: w, gl: 0.15 });
    m.tri([s * 0.14, 0, -0.2], [s * 0.34, -0.04, -0.42], [s * 0.13, 0, -0.42], tailLight, { sw: w, gl: 0.2 }); // side fins
  }
  // on her head
  const gold = hex("#ffd84a");
  if (L.acc === 1) for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42; m.tri([Math.sin(a) * 0.17 - 0.03, 0.27, 0.6 + Math.cos(a) * 0.05], [Math.sin(a) * 0.17 + 0.03, 0.27, 0.6 + Math.cos(a) * 0.05], [Math.sin(a) * 0.19, 0.4, 0.6 + Math.cos(a) * 0.05], gold, { gl: 0.7 }); }
  if (L.acc === 2) for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, b = a + 0.63; m.tri([0.15, 0.24, 0.62], [0.15 + Math.cos(a) * 0.11, 0.24 + Math.sin(a) * 0.11, 0.64], [0.15 + Math.cos(b) * 0.045, 0.24 + Math.sin(b) * 0.045, 0.64], gold, { gl: 0.8 }); }
  if (L.acc === 3) { m.ell(0.14, 0.24, 0.62, 0.08, 0.07, 0.03, hex("#ffd6f1"), { seg: 6, gl: 0.4 }); m.ell(0.14, 0.22, 0.65, 0.025, 0.025, 0.02, hex("#ffffff"), { seg: 5, gl: 0.9 }); }
  if (L.acc === 4) for (const s of [-1, 1]) { m.tri([0, 0.3, 0.6], [s * 0.14, 0.38, 0.58], [s * 0.14, 0.24, 0.58], hex("#ff4fb8"), { gl: 0.4 }); }
  return m;
}

// ---------------------------------------------------------------- the creatures (all our own)
type Kind = {
  id: string; name: string; hint: string; about: string; zone: number; n: number; size: number; mode: number; wave: [number, number, number];
  speed: number; orbit: [number, number]; mesh: (r: () => number) => MB; school?: number; floor?: boolean; follow?: boolean; still?: boolean; col: string;
};
const tailW = (len: number) => (_x: number, _y: number, z: number) => clamp((0.2 * len - z) / len, 0, 1);
const KINDS: Kind[] = [
  {
    id: "glimmerfin", name: "GLIMMERFIN", hint: "small, shiny, always in a crowd · the shallows", about: "Tiny and curious. They swim in schools and flash like coins when the sun hits them.",
    zone: 0, n: 6, school: 9, size: 1, mode: 1, wave: [9, 9, 0.09], speed: 0.5, orbit: [6, 12], col: "#ffb347",
    mesh: () => { const m = new MB(), w = tailW(0.5); m.ell(0, 0, 0, 0.07, 0.12, 0.26, hex("#ffb347"), { seg: 6, c2: hex("#fff3c4"), sw: w, gl: 0.15 }); m.tri([0, 0, -0.22], [0, 0.14, -0.42], [0, -0.14, -0.42], hex("#ff5fb0"), { sw: w, gl: 0.2 }); m.tri([0, 0.1, 0.05], [0, 0.22, -0.1], [0, 0.1, -0.14], hex("#ff5fb0"), { sw: w }); m.ell(0.06, 0.03, 0.17, 0.02, 0.025, 0.02, hex("#1a0a22"), { seg: 4 }); m.ell(-0.06, 0.03, 0.17, 0.02, 0.025, 0.02, hex("#1a0a22"), { seg: 4 }); return m; },
  },
  {
    id: "bubblepup", name: "BUBBLE PUP", hint: "huge ears, wags its whole body · it finds YOU in the shallows", about: "A sea puppy with enormous ears. Friendly to a fault: once it sees you, it follows you around for a while.",
    zone: 0, n: 4, size: 1, mode: 2, wave: [3.2, 7, 0.07], speed: 0.45, orbit: [5, 9], follow: true, col: "#f3c98b",
    mesh: () => {
      const m = new MB(), w = tailW(1.0), tan = hex("#f3c98b"), cream = hex("#fff1d6"), pink = hex("#ffc2dd"), ink = hex("#1a0a22");
      m.ell(0, 0, -0.05, 0.2, 0.19, 0.42, tan, { seg: 8, c2: cream, sw: w });
      m.ell(0, 0.1, 0.42, 0.2, 0.19, 0.2, tan, { seg: 8, c2: cream });
      m.ell(0, 0.03, 0.6, 0.1, 0.08, 0.08, cream, { seg: 6 });
      m.ell(0, 0.06, 0.68, 0.035, 0.03, 0.025, ink, { seg: 5 });
      for (const s of [-1, 1]) {
        m.tri([s * 0.08, 0.24, 0.4], [s * 0.34, 0.46, 0.36], [s * 0.2, 0.16, 0.37], tan);
        m.tri([s * 0.12, 0.24, 0.41], [s * 0.3, 0.41, 0.375], [s * 0.2, 0.19, 0.385], pink, { gl: 0.2 });
        m.ell(s * 0.09, 0.15, 0.58, 0.045, 0.055, 0.03, ink, { seg: 5 });
        m.ell(s * 0.1, 0.17, 0.605, 0.015, 0.015, 0.01, hex("#ffffff"), { seg: 4, gl: 1 });
        m.tri([s * 0.18, -0.05, 0.15], [s * 0.45, -0.14, -0.05], [s * 0.18, -0.08, -0.08], cream, { sw: w });
        m.tri([0, 0, -0.42], [s * 0.26, 0.02, -0.72], [0, 0, -0.6], cream, { sw: w });
      }
      m.ell(0, 0.24, 0.32, 0.06, 0.03, 0.04, hex("#ff4fb8"), { seg: 5, gl: 0.3 }); // a little bow
      return m;
    },
  },
  {
    id: "mossback", name: "MOSSBACK TURTLE", hint: "slow and old, a garden grows on its shell · where the shallows meet the kelp", about: "It has been swimming the same circle for a hundred years. Small corals grow on its shell.",
    zone: 0, n: 3, size: 1.5, mode: 4, wave: [3, 2.2, 0.16], speed: 0.16, orbit: [14, 22], col: "#6fd13a",
    mesh: () => {
      const m = new MB(), green = hex("#3f8f4a"), moss = hex("#8fd66a"), skin = hex("#c9e6a0");
      m.ell(0, 0.05, 0, 0.5, 0.2, 0.62, green, { seg: 9, c2: hex("#e8d8a8") });
      for (let i = 0; i < 5; i++) m.ell(Math.sin(i * 2.4) * 0.25, 0.22, Math.cos(i * 1.7) * 0.3, 0.1, 0.07, 0.1, i % 2 ? moss : hex("#ff8ce0"), { seg: 5, gl: 0.2 });
      m.ell(0, 0.02, 0.72, 0.14, 0.12, 0.17, skin, { seg: 7 });
      for (const s of [-1, 1]) {
        m.ell(s * 0.08, 0.07, 0.83, 0.025, 0.03, 0.02, hex("#1a0a22"), { seg: 4 });
        m.tri([s * 0.35, 0, 0.35], [s * 1.05, 0, 0.1], [s * 0.4, 0, 0.05], skin, { sw: (x) => clamp((Math.abs(x) - 0.35) / 0.7, 0, 1) });
        m.tri([s * 0.3, 0, -0.4], [s * 0.6, 0, -0.75], [s * 0.2, 0, -0.6], skin, { sw: (x) => clamp((Math.abs(x) - 0.3) / 0.5, 0, 0.5) });
      }
      return m;
    },
  },
  {
    id: "seahorse", name: "RIBBON SEAHORSE", hint: "stands up straight, hides in the tall kelp", about: "Holds on to the kelp with its tail and pretends to be a leaf. It thinks you can't see it.",
    zone: 1, n: 7, size: 1, mode: 3, wave: [5, 3, 0.03], speed: 0.08, orbit: [1.5, 3], col: "#ffe066",
    mesh: () => {
      const m = new MB(), y = hex("#ffe066"), o = hex("#ff8c42");
      const pts: V3[] = [[0, 0.5, 0.05], [0, 0.3, 0.02], [0, 0.05, 0.08], [0, -0.22, 0.04], [0, -0.42, -0.06], [0, -0.5, 0.06], [0, -0.42, 0.13]];
      m.tube(pts, [0.07, 0.1, 0.13, 0.09, 0.05, 0.035, 0.012], y, { seg: 5, sw: (_x, yy) => clamp(-yy, 0, 0.6) });
      m.ell(0, 0.56, 0.1, 0.09, 0.1, 0.11, y, { seg: 6 });
      m.tube([[0, 0.54, 0.18], [0, 0.5, 0.36]], [0.04, 0.025], o, { seg: 4 });
      for (let i = 0; i < 4; i++) m.tri([0, 0.45 - i * 0.16, -0.06], [0, 0.4 - i * 0.16, -0.24], [0, 0.32 - i * 0.16, -0.06], hex("#ff5fb0"), { gl: 0.3, sw: () => 0.5 });
      for (const s of [-1, 1]) m.ell(s * 0.07, 0.59, 0.14, 0.02, 0.025, 0.02, hex("#1a0a22"), { seg: 4 });
      return m;
    },
  },
  {
    id: "kelpdragon", name: "KELP DRAGON", hint: "long, leafy, weaves between the tallest kelp", about: "Looks like a drifting branch of kelp until it turns its head. Shy, harmless, and very long.",
    zone: 1, n: 2, size: 1.3, mode: 1, wave: [1.6, 2.2, 0.55], speed: 0.14, orbit: [20, 28], col: "#42e08a",
    mesh: () => {
      const m = new MB(), g = hex("#2fae6a"), l = hex("#b8f27a"), len = 6, w = tailW(len);
      const pts: V3[] = [], rad: number[] = [];
      for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([0, 0, 1.2 - t * len]); rad.push(0.2 * Math.sin(Math.min(1, t * 3 + 0.25) * Math.PI * 0.5) * (1 - t * 0.85) + 0.02); }
      m.tube(pts, rad, g, { seg: 6, sw: w });
      m.ell(0, 0.02, 1.35, 0.17, 0.14, 0.3, g, { seg: 7, c2: l });
      for (const s of [-1, 1]) { m.ell(s * 0.13, 0.09, 1.48, 0.035, 0.04, 0.035, hex("#ffe066"), { seg: 5, gl: 0.8 }); }
      for (let i = 1; i < 13; i++) { const z = 1.2 - (i / 14) * len, h = 0.5 * (1 - i / 16); m.tri([0, 0.1, z], [0, 0.1 + h, z - 0.3], [0, 0.1, z - 0.4], l, { sw: w, gl: 0.2 }); if (i % 2) for (const s of [-1, 1]) m.tri([s * 0.1, 0, z], [s * (0.2 + h), -0.1, z - 0.35], [s * 0.1, 0, z - 0.3], l, { sw: w, gl: 0.2 }); }
      return m;
    },
  },
  {
    id: "lanternjelly", name: "LANTERN JELLY", hint: "glows in the dark, drifts up and down · the lantern fields", about: "Each one glows a slightly different colour. Together they light the fields like a festival.",
    zone: 2, n: 16, size: 1.2, mode: 3, wave: [4, 2.4, 0.09], speed: 0.03, orbit: [2, 5], col: "#ff8ce0",
    mesh: (r) => {
      const m = new MB(), cols = ["#ff8ce0", "#7df9ff", "#c59bff", "#aaff9e"], c = hex(cols[Math.floor(r() * cols.length)]);
      m.ell(0, 0.1, 0, 0.42, 0.34, 0.42, c, { seg: 9, gl: 0.75, c2: mix3(c, [1, 1, 1], 0.6) });
      m.ell(0, 0.02, 0, 0.3, 0.14, 0.3, hex("#ffffff"), { seg: 7, gl: 0.9 });
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, x = Math.cos(a) * 0.26, z = Math.sin(a) * 0.26, L = 1.1 + (i % 3) * 0.35; m.tube([[x, -0.05, z], [x * 1.1, -L * 0.4, z * 1.1], [x * 0.9, -L * 0.8, z * 0.9], [x, -L, z]], [0.03, 0.025, 0.02, 0.005], c, { seg: 3, gl: 0.6, sw: (_x, y) => clamp(-y / 1.4, 0, 1) }); }
      return m;
    },
  },
  {
    id: "velvetray", name: "VELVET RAY", hint: "flies like a bird, stars on its back · above the lantern fields", about: "It glides without a sound. The dots on its back are the same pattern as the stars above the sea.",
    zone: 2, n: 3, size: 2.2, mode: 4, wave: [2.4, 2.6, 0.3], speed: 0.2, orbit: [16, 26], col: "#9b6bff",
    mesh: () => {
      const m = new MB(), v = hex("#3a2a8a"), b = hex("#9b6bff"), fl = (x: number) => clamp(Math.abs(x) / 1.1, 0, 1);
      m.ell(0, 0, 0, 0.3, 0.1, 0.6, v, { seg: 7, c2: hex("#d8c8ff") });
      for (const s of [-1, 1]) {
        m.tri([s * 0.2, 0, 0.5], [s * 1.25, 0, -0.05], [s * 0.2, 0, -0.5], v, { sw: fl });
        m.tri([s * 0.25, 0.02, 0.35], [s * 1.0, 0.02, -0.03], [s * 0.25, 0.02, -0.3], b, { sw: fl, gl: 0.15 });
        for (let i = 0; i < 3; i++) m.ell(s * (0.35 + i * 0.22), 0.05, 0.05 - i * 0.05, 0.035, 0.02, 0.035, hex("#7df9ff"), { seg: 4, gl: 1, sw: fl });
        m.ell(s * 0.14, 0.07, 0.5, 0.03, 0.03, 0.03, hex("#ffffff"), { seg: 4, gl: 0.9 });
      }
      m.tube([[0, 0, -0.55], [0, 0, -1.2], [0, 0, -1.9]], [0.05, 0.025, 0.004], b, { seg: 3, gl: 0.3 });
      return m;
    },
  },
  {
    id: "prismsquid", name: "PRISM SQUID", hint: "changes colour while you look at it · the lantern fields", about: "Nobody agrees what colour it is. It swims backwards and looks surprised about everything.",
    zone: 2, n: 4, size: 1.1, mode: 1, wave: [4, 5, 0.14], speed: 0.22, orbit: [8, 14], col: "#7df9ff",
    mesh: () => {
      const m = new MB(), c = hex("#ff6ad5"), c2 = hex("#7df9ff"), w = tailW(1.6);
      m.tube([[0, 0, 1.0], [0, 0, 0.7], [0, 0, 0.3], [0, 0, 0]], [0.01, 0.16, 0.22, 0.17], c, { seg: 7, gl: 0.45 });
      for (const s of [-1, 1]) { m.tri([s * 0.1, 0, 0.95], [s * 0.4, 0, 0.7], [s * 0.15, 0, 0.5], c2, { gl: 0.6 }); m.ell(s * 0.15, 0.05, 0.02, 0.07, 0.08, 0.06, hex("#ffffff"), { seg: 6, gl: 0.6 }); m.ell(s * 0.19, 0.05, 0.0, 0.035, 0.045, 0.03, hex("#1a0a22"), { seg: 5 }); }
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, x = Math.cos(a) * 0.1, y = Math.sin(a) * 0.1, L = i % 4 === 0 ? 1.5 : 0.95; m.tube([[x, y, -0.05], [x * 1.4, y * 1.4, -L * 0.5], [x * 0.8, y * 0.8, -L]], [0.04, 0.03, 0.006], i % 2 ? c : c2, { seg: 3, gl: 0.5, sw: w }); }
      return m;
    },
  },
  {
    id: "crystalcrab", name: "CRYSTAL CRAB", hint: "walks sideways on the abyss floor, crystals on its back", about: "It carries a little crystal garden on its shell and waves at anything that glows.",
    zone: 3, n: 6, size: 1.3, mode: 3, wave: [8, 9, 0.03], speed: 0.1, orbit: [4, 7], floor: true, col: "#ff4fb8",
    mesh: () => {
      const m = new MB(), s1 = hex("#3a2440"), cr = hex("#ff4fb8"), cy = hex("#7df9ff");
      m.ell(0, 0.25, 0, 0.42, 0.2, 0.32, s1, { seg: 8, c2: hex("#8a4a7a") });
      for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.14, h = 0.35 + (i % 2) * 0.25; m.tube([[x, 0.38, (i % 3 - 1) * 0.08], [x * 1.3, 0.38 + h, (i % 3 - 1) * 0.1]], [0.07, 0.005], i % 2 ? cr : cy, { seg: 4, gl: 0.85 }); }
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) m.tube([[s * 0.3, 0.2, (i - 1) * 0.2], [s * 0.6, 0.3, (i - 1) * 0.3], [s * 0.75, 0, (i - 1) * 0.36]], [0.04, 0.035, 0.015], s1, { seg: 3, sw: (_x, y) => (y < 0.1 ? 1 : 0) });
        m.tube([[s * 0.25, 0.25, 0.25], [s * 0.45, 0.3, 0.5]], [0.05, 0.05], s1, { seg: 4 });
        m.ell(s * 0.5, 0.32, 0.6, 0.12, 0.09, 0.14, cr, { seg: 6, gl: 0.3 });
        m.tube([[s * 0.12, 0.38, 0.28], [s * 0.14, 0.52, 0.34]], [0.02, 0.02], s1, { seg: 3 });
        m.ell(s * 0.14, 0.55, 0.35, 0.04, 0.04, 0.04, hex("#ffffff"), { seg: 5, gl: 1 });
      }
      return m;
    },
  },
  {
    id: "lumeneel", name: "LUMEN EEL", hint: "a moving string of lights in the dark · the abyss", about: "You see the lights first and the eel second. It draws slow loops in the dark, like handwriting.",
    zone: 3, n: 4, size: 1.2, mode: 1, wave: [1.9, 3, 0.4], speed: 0.2, orbit: [12, 20], col: "#aaff9e",
    mesh: () => {
      const m = new MB(), d = hex("#1c1840"), len = 5, w = tailW(len);
      const pts: V3[] = [], rad: number[] = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([0, 0, 0.8 - t * len]); rad.push(0.13 * (1 - t * 0.8) + 0.01); }
      m.tube(pts, rad, d, { seg: 5, sw: w });
      m.ell(0, 0, 0.9, 0.13, 0.11, 0.24, d, { seg: 6 });
      for (let i = 0; i < 11; i++) { const z = 0.6 - (i / 12) * len; for (const s of [-1, 1]) m.ell(s * 0.1, 0.02, z, 0.04, 0.04, 0.04, hex(i % 2 ? "#aaff9e" : "#7df9ff"), { seg: 4, gl: 1, sw: w }); }
      for (const s of [-1, 1]) m.ell(s * 0.08, 0.05, 1.02, 0.03, 0.03, 0.03, hex("#ffffff"), { seg: 4, gl: 1 });
      return m;
    },
  },
  {
    id: "moonwhale", name: "MOON WHALE", hint: "enormous, slow, covered in lights · it circles the whole abyss", about: "The biggest thing in the sea, and the gentlest. Its song is so low you feel it more than you hear it.",
    zone: 3, n: 1, size: 7, mode: 2, wave: [0.9, 0.9, 0.22], speed: 0.035, orbit: [150, 150], col: "#c59bff",
    mesh: () => {
      const m = new MB(), b = hex("#2a2a6a"), belly = hex("#b9b4ff"), w = tailW(3.2);
      m.ell(0, 0, 0.2, 0.55, 0.5, 1.5, b, { seg: 12, c2: belly, sw: w });
      m.tube([[0, 0, -1.0], [0, 0.05, -1.6], [0, 0.08, -2.2]], [0.36, 0.2, 0.08], b, { seg: 7, sw: w });
      for (const s of [-1, 1]) {
        m.tri([0, 0.08, -2.1], [s * 0.85, 0.1, -2.6], [0, 0.08, -2.4], b, { sw: w });
        m.tri([s * 0.45, -0.2, 0.7], [s * 1.3, -0.45, 0.1], [s * 0.45, -0.25, 0.2], b, { sw: (x) => clamp((Math.abs(x) - 0.45) * 0.5, 0, 0.5) });
        m.ell(s * 0.42, 0.05, 1.25, 0.05, 0.06, 0.06, hex("#ffffff"), { seg: 5, gl: 0.9 });
        for (let i = 0; i < 9; i++) m.ell(s * (0.5 - i * 0.012), 0.12 + Math.sin(i * 1.3) * 0.12, 0.9 - i * 0.3, 0.045, 0.045, 0.045, hex(i % 3 ? "#7df9ff" : "#ff8ce0"), { seg: 4, gl: 1, sw: w });
      }
      for (let i = 0; i < 6; i++) m.ell(0, 0.5 - i * 0.02, 0.9 - i * 0.35, 0.05, 0.03, 0.05, hex("#c59bff"), { seg: 4, gl: 1, sw: w });
      return m;
    },
  },
  {
    id: "siren", name: "THE SIRENS", hint: "you're not the only mermaid down here · a ring of stone arches past the kelp", about: "Three mermaids who never left the grotto. They sing to the jellies and wave at visitors.",
    zone: 1, n: 3, size: 1.25, mode: 2, wave: [3.2, 2.2, 0.1], speed: 0, orbit: [0, 0], still: true, col: "#ffd84a",
    mesh: (r) => buildMermaid({ tail: Math.floor(r() * 8), hair: Math.floor(r() * 8), skin: Math.floor(r() * 6), top: Math.floor(r() * 6), acc: 1 + Math.floor(r() * 4) }),
  },
];
const PLACES = [
  { id: "shell", name: "THE GIANT PEARL SHELL", x: 24, z: 20, r: 12 },
  { id: "grotto", name: "THE SIRENS' GROTTO", x: Math.cos(2.2) * 82, z: Math.sin(2.2) * 82, r: 15 },
  { id: "garden", name: "THE CRYSTAL GARDEN", x: Math.cos(3.9) * 168, z: Math.sin(3.9) * 168, r: 16 },
  { id: "gate", name: "THE GATE", x: Math.cos(-0.9) * 176, z: Math.sin(-0.9) * 176, r: 16 },
];
const PEARLS = 30;

// ---------------------------------------------------------------- building the world (floor + everything that grows on it)
function buildWorld(pearlSpots: V3[]) {
  const mb = new MB(), R = rng(20261130);
  // the floor
  const G = 92, SIZE = 430, cell = SIZE / G;
  const sand = hex("#e9d9a6"), kelpF = hex("#3d6b4a"), lant = hex("#4a3a7a"), aby = hex("#151030");
  const colAt = (x: number, z: number): V3 => {
    const r = Math.hypot(x, z) + (noise(x * 0.05, z * 0.05) - 0.5) * 24, n = 0.82 + noise(x * 0.3, z * 0.3) * 0.3;
    const c = r < 45 ? sand : r < 65 ? mix3(sand, kelpF, (r - 45) / 20) : r < 95 ? kelpF : r < 115 ? mix3(kelpF, lant, (r - 95) / 20) : r < 145 ? lant : r < 165 ? mix3(lant, aby, (r - 145) / 20) : aby;
    return [c[0] * n, c[1] * n, c[2] * n];
  };
  const nrm = (x: number, z: number): V3 => { const e = 1.5, dx = floorAt(x + e, z) - floorAt(x - e, z), dz = floorAt(x, z + e) - floorAt(x, z - e); const l = Math.hypot(dx, 2 * e, dz); return [-dx / l, (2 * e) / l, -dz / l]; };
  for (let i = 0; i < G; i++)
    for (let j = 0; j < G; j++) {
      const x0 = -SIZE / 2 + i * cell, z0 = -SIZE / 2 + j * cell, x1 = x0 + cell, z1 = z0 + cell;
      if (Math.hypot(x0 + cell / 2, z0 + cell / 2) > WORLD_R + 40) continue;
      const P = (x: number, z: number) => mb.v([x, floorAt(x, z), z], nrm(x, z), colAt(x, z), 0, 0);
      P(x0, z0); P(x1, z1); P(x1, z0);
      P(x0, z0); P(x0, z1); P(x1, z1);
    }
  // the surface, seen from underneath
  const S = 260, sc = hex("#c9fbff");
  for (const [a, b, c] of [[[-S, 0, -S], [S, 0, S], [S, 0, -S]], [[-S, 0, -S], [-S, 0, S], [S, 0, S]]] as V3[][]) for (const p of [a, b, c]) mb.v(p, [0, -1, 0], sc, 0, 2);

  // things that grow
  const coralCols = ["#ff5fb0", "#ff8c42", "#ffd84a", "#c77dff", "#ff6b6b", "#5ee6c8"];
  const branch = (x: number, y: number, z: number, s: number, c: V3) => {
    const n = 3 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28, lean = 0.3 + R() * 0.5, h = s * (0.8 + R() * 0.9), mx = x + Math.cos(a) * lean * h * 0.5, mz = z + Math.sin(a) * lean * h * 0.5;
      const tip: V3 = [x + Math.cos(a) * lean * h, y + h, z + Math.sin(a) * lean * h];
      mb.tube([[x, y - 0.2, z], [mx, y + h * 0.55, mz], tip], [0.16 * s, 0.11 * s, 0.05 * s], c, { seg: 4 });
      mb.tube([[mx, y + h * 0.55, mz], [mx + Math.cos(a + 1.6) * h * 0.35, y + h * 0.95, mz + Math.sin(a + 1.6) * h * 0.35]], [0.09 * s, 0.04 * s], mix3(c, [1, 1, 1], 0.25), { seg: 3 });
    }
  };
  const rock = (x: number, y: number, z: number, s: number, c: V3) => mb.ell(x, y + s * 0.2, z, s * (0.8 + R() * 0.6), s * (0.5 + R() * 0.5), s * (0.8 + R() * 0.6), c, { seg: 6, c2: mix3(c, [0, 0, 0], 0.4) });
  const grass = (x: number, y: number, z: number, c: V3, h: number) => { for (let i = 0; i < 4; i++) { const a = R() * 6.28, d = R() * 0.5, bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d, hh = h * (0.6 + R() * 0.7); mb.tri([bx - 0.09, y - 0.1, bz], [bx + 0.09, y - 0.1, bz], [bx, y + hh, bz], c, { sw: (_x, yy) => clamp((yy - y) / hh, 0, 1) * 0.25 }); } };
  const kelp = (x: number, y: number, z: number) => {
    const top = Math.min(-3, y + 10 + R() * 14), h = top - y, a = R() * 3.14, wx = Math.cos(a) * 0.4, wz = Math.sin(a) * 0.4, c = mix3(hex("#2f8f4a"), hex("#9fd65a"), R() * 0.6), n = 8;
    const sw = (_x: number, yy: number) => clamp((yy - y) / h, 0, 1) * 1.3;
    for (let i = 0; i < n; i++) { const y0 = y + (h * i) / n, y1 = y + (h * (i + 1)) / n, k = 1 - i / (n + 2); mb.quad([x - wx * k, y0, z - wz * k], [x + wx * k, y0, z + wz * k], [x + wx * k * 0.9, y1, z + wz * k * 0.9], [x - wx * k * 0.9, y1, z - wz * k * 0.9], c, { sw }); if (i % 2) mb.tri([x, y0, z], [x + wz * 3, y0 + h / n, z - wx * 3], [x, y1, z], mix3(c, [1, 1, 0.6], 0.25), { sw }); }
  };
  const glowCols = ["#7df9ff", "#ff8ce0", "#aaff9e", "#c59bff"];
  const shroom = (x: number, y: number, z: number, s: number) => { const c = hex(glowCols[Math.floor(R() * 4)]); mb.tube([[x, y - 0.2, z], [x + (R() - 0.5) * s * 0.4, y + s, z + (R() - 0.5) * s * 0.4]], [0.12 * s, 0.08 * s], hex("#4a3a6a"), { seg: 4 }); mb.ell(x, y + s * 1.05, z, s * 0.55, s * 0.28, s * 0.55, c, { seg: 7, gl: 0.8, c2: mix3(c, [1, 1, 1], 0.5), sw: () => 0.06 }); };
  const sponge = (x: number, y: number, z: number, s: number) => { const c = hex(glowCols[Math.floor(R() * 4)]); for (let i = 0; i < 3; i++) { const ox = (R() - 0.5) * s, oz = (R() - 0.5) * s, h = s * (1 + R() * 1.5); mb.tube([[x + ox, y - 0.2, z + oz], [x + ox, y + h, z + oz]], [0.2 * s, 0.26 * s], hex("#6a4a9a"), { seg: 5 }); mb.ell(x + ox, y + h, z + oz, 0.2 * s, 0.07 * s, 0.2 * s, c, { seg: 5, gl: 1 }); } };
  const arch = (x: number, y: number, z: number, rad: number, yaw: number, c: V3, thick: number, gl = 0) => { const pts: V3[] = [], rd: number[] = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; pts.push([x + Math.cos(yaw) * Math.cos(a) * rad, y - 0.5 + Math.sin(a) * rad * 1.2, z + Math.sin(yaw) * Math.cos(a) * rad]); rd.push(thick * (0.8 + 0.3 * Math.sin(i * 2.3))); } mb.tube(pts, rd, c, { seg: 5, gl }); };
  const crystal = (x: number, y: number, z: number, s: number, c: V3) => { const n = 2 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const a = R() * 6.28, lean = R() * 0.45, h = s * (1.2 + R() * 2.2), bx = x + Math.cos(a) * s * 0.4, bz = z + Math.sin(a) * s * 0.4; mb.tube([[bx, y - 0.3, bz], [bx + Math.cos(a) * lean * h * 0.8, y + h * 0.8, bz + Math.sin(a) * lean * h * 0.8], [bx + Math.cos(a) * lean * h, y + h, bz + Math.sin(a) * lean * h]], [0.32 * s, 0.26 * s, 0.01], c, { seg: 5, gl: 0.7 }); } };
  const spike = (x: number, y: number, z: number, s: number) => mb.tube([[x, y - 0.5, z], [x + (R() - 0.5) * s, y + s * (2 + R() * 3), z + (R() - 0.5) * s]], [0.7 * s, 0.02], hex("#1a1535"), { seg: 5 });
  const pod = (x: number, y: number, z: number, s: number) => { const c = hex(R() < 0.5 ? "#ff4fb8" : "#7df9ff"), h = s * (1.5 + R() * 2), tx = x + (R() - 0.5) * s, tz = z + (R() - 0.5) * s; mb.tube([[x, y - 0.2, z], [(x + tx) / 2 + 0.3, y + h * 0.5, (z + tz) / 2], [tx, y + h, tz]], [0.08 * s, 0.05 * s, 0.04 * s], hex("#2a2050"), { seg: 3, sw: (_x, yy) => clamp((yy - y) / h, 0, 1) * 0.3 }); mb.ell(tx, y + h + 0.2 * s, tz, 0.26 * s, 0.26 * s, 0.26 * s, c, { seg: 6, gl: 1, sw: () => 0.3 }); };
  const shell = (x: number, y: number, z: number, s: number, yaw: number) => { const o = new MB(), c = hex("#ffd6f1"); o.ell(0, 0.08, 0, 0.5, 0.12, 0.45, c, { seg: 7, c2: hex("#c9a0c0") }); o.ell(0, 0.42, -0.3, 0.5, 0.45, 0.1, c, { seg: 7, c2: hex("#ff9ad5") }); mb.add(o, x, y, z, s, yaw); };

  for (let i = 0; i < 640; i++) {
    const a = R() * 6.2832, r = 6 + Math.sqrt(R()) * 190, x = Math.cos(a) * r, z = Math.sin(a) * r, y = floorAt(x, z), zn = zoneOf(x, z), k = R();
    if (PLACES.some((p) => Math.hypot(x - p.x, z - p.z) < 7)) continue;
    if (zn === 0) {
      if (k < 0.34) branch(x, y, z, 0.7 + R() * 1.1, hex(coralCols[Math.floor(R() * coralCols.length)]));
      else if (k < 0.5) mb.ell(x, y + 0.1, z, 0.7 + R(), 0.4 + R() * 0.4, 0.7 + R(), hex(coralCols[Math.floor(R() * coralCols.length)]), { seg: 7, c2: hex("#7a4a5a") });
      else if (k < 0.66) rock(x, y, z, 0.6 + R() * 1.4, hex("#b8a890"));
      else grass(x, y, z, hex("#5ed67a"), 0.8 + R());
    } else if (zn === 1) {
      if (k < 0.62) { kelp(x, y, z); if (R() < 0.5) kelp(x + 1.2, floorAt(x + 1.2, z + 0.8), z + 0.8); }
      else if (k < 0.8) rock(x, y, z, 1 + R() * 2.4, hex("#5a6a5a"));
      else if (k < 0.9) branch(x, y, z, 0.8 + R(), hex("#5ee6c8"));
      else grass(x, y, z, hex("#3fae5a"), 1.4 + R() * 1.5);
    } else if (zn === 2) {
      if (k < 0.4) shroom(x, y, z, 0.8 + R() * 1.8);
      else if (k < 0.58) sponge(x, y, z, 0.6 + R() * 0.8);
      else if (k < 0.7) arch(x, y, z, 2.5 + R() * 4, R() * 3.14, hex("#5a4a8a"), 0.5 + R() * 0.4);
      else if (k < 0.86) rock(x, y, z, 1 + R() * 2, hex("#4a3f6a"));
      else pod(x, y, z, 0.9 + R());
    } else {
      if (k < 0.32) crystal(x, y, z, 0.7 + R() * 1.3, hex(R() < 0.5 ? "#ff4fb8" : R() < 0.5 ? "#7df9ff" : "#c59bff"));
      else if (k < 0.6) spike(x, y, z, 0.8 + R() * 1.6);
      else if (k < 0.8) pod(x, y, z, 1 + R() * 1.4);
      else { const yaw = R() * 3.14; for (let j = 0; j < 4; j++) arch(x + Math.sin(yaw) * j * 2.2, floorAt(x, z), z - Math.cos(yaw) * j * 2.2, 2.6 - j * 0.3, yaw, hex("#d8d0e8"), 0.22); } // old bones
    }
  }
  // the places
  { const p = PLACES[0], y = floorAt(p.x, p.z); shell(p.x, y, p.z, 7, 0.6); mb.ell(p.x + 0.3, y + 1.9, p.z - 0.2, 1.1, 1.1, 1.1, hex("#fff6ff"), { seg: 10, gl: 0.85, c2: hex("#ff9ad5") }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; branch(p.x + Math.cos(a) * 6.5, floorAt(p.x + Math.cos(a) * 6.5, p.z + Math.sin(a) * 6.5), p.z + Math.sin(a) * 6.5, 1.2, hex(coralCols[i % 6])); } }
  { const p = PLACES[1]; for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28, x = p.x + Math.cos(a) * 9, z = p.z + Math.sin(a) * 9; arch(x, floorAt(x, z), z, 3.2, a + 1.57, hex("#c8b8e8"), 0.55); shroom(p.x + Math.cos(a + 0.4) * 6, floorAt(p.x + Math.cos(a + 0.4) * 6, p.z + Math.sin(a + 0.4) * 6), p.z + Math.sin(a + 0.4) * 6, 1.1); } rock(p.x, floorAt(p.x, p.z), p.z, 2.2, hex("#8a7aa8")); }
  { const p = PLACES[2]; for (let i = 0; i < 26; i++) { const a = R() * 6.28, d = R() * 11, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; crystal(x, floorAt(x, z), z, 1 + R() * 2.4, hex(["#ff4fb8", "#7df9ff", "#c59bff", "#aaff9e"][i % 4])); } }
  { const p = PLACES[3], y = floorAt(p.x, p.z) + 7.5, yaw = Math.atan2(p.z, p.x); const pts: V3[] = [], rd: number[] = []; for (let i = 0; i <= 20; i++) { const a = (i / 20) * 6.2832; pts.push([p.x - Math.sin(yaw) * Math.cos(a) * 7, y + Math.sin(a) * 7, p.z + Math.cos(yaw) * Math.cos(a) * 7]); rd.push(0.75); } mb.tube(pts, rd, hex("#2a2050"), { seg: 6 }); for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832; mb.ell(p.x - Math.sin(yaw) * Math.cos(a) * 7, y + Math.sin(a) * 7, p.z + Math.cos(yaw) * Math.cos(a) * 7, 0.95, 0.3, 0.95, hex(i % 2 ? "#ff4fb8" : "#7df9ff"), { seg: 6, gl: 1 }); } for (let i = 0; i < 12; i++) { const a = R() * 6.28, d = 9 + R() * 5; crystal(p.x + Math.cos(a) * d, floorAt(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d), p.z + Math.sin(a) * d, 1.4, hex("#c59bff")); } }
  // pearls, each in a little open shell
  for (let i = 0; i < PEARLS; i++) {
    const a = R() * 6.2832, r = 12 + (i / PEARLS) * 178 + (R() - 0.5) * 8, x = Math.cos(a) * r, z = Math.sin(a) * r, y = floorAt(x, z);
    shell(x, y, z, 1.5, R() * 6.28);
    pearlSpots.push([x, y + 0.45, z]);
  }
  return new Float32Array(mb.a);
}

// ---------------------------------------------------------------- little maths for the camera
type M4 = Float32Array;
function persp(fov: number, asp: number, n: number, f: number): M4 { const t = 1 / Math.tan(fov / 2), m = new Float32Array(16); m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = (2 * f * n) / (n - f); return m; }
function lookAt(e: V3, c: V3): M4 {
  let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2]; const zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
  let xx = zz, xy = 0, xz = -zx; const xl = Math.hypot(xx, xz) || 1; xx /= xl; xz /= xl;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
}
function mul(a: M4, b: M4): M4 { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
const MODEL = new Float32Array(16);
function model(x: number, y: number, z: number, yaw: number, pitch: number, sx: number, sy = sx, sz = sx) {
  const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), m = MODEL;
  m[0] = c * sx; m[1] = 0; m[2] = -s * sx; m[3] = 0;
  m[4] = -s * sp * sy; m[5] = cp * sy; m[6] = -c * sp * sy; m[7] = 0;
  m[8] = s * cp * sz; m[9] = sp * sz; m[10] = c * cp * sz; m[11] = 0;
  m[12] = x; m[13] = y; m[14] = z; m[15] = 1;
  return m;
}

const VS = `
attribute vec3 aP; attribute vec3 aN; attribute vec3 aC; attribute vec2 aF;
uniform mat4 uVP; uniform mat4 uM; uniform float uT; uniform vec4 uW; uniform float uMode;
varying vec3 vC; varying vec3 vW; varying vec3 vN; varying float vG;
void main() {
  vec3 p = aP;
  if (uMode < 0.5) { p.x += sin(uT * 1.3 + aP.x * 0.35 + aP.y * 0.5) * aF.x; p.z += cos(uT * 1.1 + aP.z * 0.3 + aP.y * 0.4) * aF.x * 0.6; }
  else if (uMode < 1.5) p.x += sin(p.z * uW.x + uT * uW.y + uW.w) * uW.z * aF.x;
  else if (uMode < 2.5) p.y += sin(p.z * uW.x + uT * uW.y + uW.w) * uW.z * aF.x;
  else if (uMode < 3.5) p.x += sin(p.y * uW.x + uT * uW.y + uW.w) * uW.z * aF.x;
  else p.y += sin(abs(p.x) * uW.x - uT * uW.y + uW.w) * uW.z * aF.x;
  vec4 w = uM * vec4(p, 1.0);
  vW = w.xyz; vN = mat3(uM) * aN; vC = aC; vG = aF.y;
  gl_Position = uVP * w;
}`;
const FS = `
precision highp float;
uniform vec3 uCam; uniform vec3 uFog; uniform float uT; uniform float uFogD; uniform float uFlash;
varying vec3 vC; varying vec3 vW; varying vec3 vN; varying float vG;
void main() {
  vec3 n = normalize(vN);
  float d = dot(n, normalize(vec3(0.3, 1.0, 0.2))) * 0.5 + 0.5;
  float sun = mix(0.16, 1.0, clamp(1.0 + vW.y / 62.0, 0.0, 1.0));
  float ca = sin(vW.x * 1.7 + uT * 1.1 + sin(vW.z * 1.3 + uT * 0.6) * 1.5) * sin(vW.z * 1.5 - uT * 0.9 + sin(vW.x * 1.1) * 1.3);
  ca = smoothstep(0.45, 1.0, ca) * max(n.y, 0.0) * clamp(1.0 + vW.y / 40.0, 0.0, 1.0);
  vec3 col = vC * (0.5 + 0.5 * d) * sun + vC * ca * 0.32;
  float g = min(vG, 1.0);
  col = mix(col, vC * (1.2 + 0.15 * sin(uT * 2.0 + vW.x + vW.z)), g);
  if (vG > 1.5) { float sh = sin(vW.x * 0.35 + uT * 0.8) * sin(vW.z * 0.3 - uT * 0.6); col = vec3(0.55, 0.92, 1.0) + sh * 0.14; }
  float dist = length(vW - uCam);
  float f = (1.0 - exp(-dist * uFogD)) * (1.0 - g * 0.5);
  if (vG > 1.5) f = (1.0 - exp(-dist * uFogD * 0.45));
  gl_FragColor = vec4(mix(col, uFog, f) + uFlash, 1.0);
}`;
const PVS = `
attribute vec4 aP; attribute vec4 aC;
uniform mat4 uVP; uniform float uPx;
varying vec4 vC;
void main() { vec4 p = uVP * vec4(aP.xyz, 1.0); gl_Position = p; gl_PointSize = clamp(aP.w * uPx / max(p.w, 0.1), 1.0, 40.0); vC = aC; }`;
const PFS = `
precision mediump float; varying vec4 vC;
void main() { vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(vC.rgb * vC.a * (1.0 - d * d), 1.0); }`;

// ---------------------------------------------------------------- what's remembered
type Save = { look: Look; found: string[]; places: string[]; pearls: number[] };
const SAVE_KEY = "pinkabyss-save";
function loadSave(): Save {
  const s: Save = { look: { tail: 0, hair: 0, skin: 0, top: 0, acc: 1 }, found: [], places: [], pearls: [] };
  try {
    const j = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (j && typeof j === "object") {
      if (j.look) for (const k of ["tail", "hair", "skin", "top", "acc"] as const) if (Number.isFinite(j.look[k])) s.look[k] = Math.max(0, Math.floor(j.look[k]));
      if (Array.isArray(j.found)) s.found = j.found.filter((x: unknown) => typeof x === "string");
      if (Array.isArray(j.places)) s.places = j.places.filter((x: unknown) => typeof x === "string");
      if (Array.isArray(j.pearls)) s.pearls = j.pearls.filter((x: unknown) => Number.isInteger(x));
    }
  } catch {}
  return s;
}

const CSS = `
.ab { position: fixed; inset: 0; background: #0a2a40; color: #fff; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; }
.ab canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.ab button, .ab a.ab-b { font: inherit; font-size: 11px; color: #fff; background: rgba(20, 8, 40, 0.8); border: 2px solid #ff8ce0; padding: 8px 10px; cursor: pointer; text-decoration: none; box-shadow: 3px 3px 0 rgba(0,0,0,0.6); }
.ab button:active { transform: translate(2px, 2px); }
.ab-top { position: absolute; left: 0; right: 0; top: 0; display: flex; justify-content: space-between; align-items: flex-start; gap: 6px; padding: calc(8px + env(safe-area-inset-top)) calc(8px + env(safe-area-inset-right)) 0 calc(8px + env(safe-area-inset-left)); pointer-events: none; }
.ab-top > * { pointer-events: auto; display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.ab-stat { font-size: 11px; background: rgba(20, 8, 40, 0.7); border: 2px solid #7df9ff; padding: 8px 10px; }
.ab-toast { position: absolute; left: 50%; top: 22%; transform: translateX(-50%); text-align: center; font-size: clamp(11px, 3vw, 18px); line-height: 1.8; color: #fff; text-shadow: 0 0 14px #ff4fb8, 2px 2px 0 #000; pointer-events: none; opacity: 0; transition: opacity 0.5s; max-width: 92vw; }
.ab-toast small { display: block; font-size: 0.62em; color: #7df9ff; }
.ab-scan { position: absolute; left: 50%; top: 50%; width: 90px; height: 90px; margin: -45px 0 0 -45px; border-radius: 50%; pointer-events: none; opacity: 0; }
.ab-scan::after { content: ""; position: absolute; inset: 7px; border-radius: 50%; background: transparent; box-shadow: 0 0 0 2px rgba(255,255,255,0.5) inset; }
.ab-scanT { position: absolute; left: 50%; top: calc(50% + 56px); transform: translateX(-50%); font-size: 10px; color: #7df9ff; text-shadow: 2px 2px 0 #000; pointer-events: none; white-space: nowrap; }
.ab-panel { position: absolute; inset: 0; background: rgba(8, 4, 24, 0.82); display: flex; align-items: center; justify-content: center; padding: 14px; z-index: 5; }
.ab-card { width: min(640px, 100%); max-height: 100%; overflow: auto; background: rgba(20, 8, 44, 0.96); border: 3px solid #ff8ce0; box-shadow: 0 0 40px rgba(255, 79, 184, 0.5); padding: 18px; text-align: center; touch-action: pan-y; }
.ab-card h1 { margin: 0 0 6px; font-size: clamp(20px, 6vw, 34px); color: #ff8ce0; text-shadow: 3px 3px 0 #3a0f66, 0 0 22px #ff4fb8; }
.ab-card h1 span { color: #7df9ff; }
.ab-card p { font-size: 10px; line-height: 1.9; margin: 6px 0; color: #d8c8ff; }
.ab-row { display: flex; align-items: center; gap: 8px; margin: 9px 0; justify-content: center; flex-wrap: wrap; }
.ab-row > b { font-size: 10px; width: 52px; text-align: right; color: #7df9ff; }
.ab-sw { width: 30px; height: 30px; border: 2px solid rgba(255,255,255,0.35); padding: 0 !important; box-shadow: none !important; }
.ab-sw.on { border-color: #fff; box-shadow: 0 0 12px #fff !important; transform: scale(1.12); }
.ab-go { font-size: 16px !important; padding: 14px 26px !important; background: #ff4fb8 !important; border-color: #fff !important; margin-top: 10px; }
.ab-log { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 8px; text-align: left; margin-top: 10px; }
.ab-ent { border: 2px solid #4a3a7a; padding: 8px; font-size: 9px; line-height: 1.7; color: #b8a8d8; }
.ab-ent.got { border-color: var(--c); color: #fff; } .ab-ent b { display: block; font-size: 10px; color: var(--c); margin-bottom: 3px; }
.ab-pad { position: absolute; left: calc(18px + env(safe-area-inset-left)); bottom: calc(22px + env(safe-area-inset-bottom)); width: 124px; height: 124px; border-radius: 50%; background: rgba(255,255,255,0.1); border: 2px solid rgba(255,255,255,0.4); display: none; }
.ab-nub { position: absolute; left: 50%; top: 50%; width: 52px; height: 52px; margin: -26px; border-radius: 50%; background: rgba(255, 140, 224, 0.75); }
.ab-ud { position: absolute; right: calc(16px + env(safe-area-inset-right)); bottom: calc(22px + env(safe-area-inset-bottom)); display: none; flex-direction: column; gap: 10px; }
.ab-ud button { width: 60px; height: 56px; font-size: 20px; }
.ab.touch .ab-pad { display: block; } .ab.touch .ab-ud { display: flex; }
.ab-help { position: absolute; left: 50%; bottom: calc(10px + env(safe-area-inset-bottom)); transform: translateX(-50%); font-size: 9px; color: rgba(255,255,255,0.75); text-shadow: 1px 1px 0 #000; pointer-events: none; white-space: nowrap; }
.ab.touch .ab-help { display: none; }
`;

export function startAbyss(root: HTMLElement, opts: { font?: string } = {}) {
  const save = loadSave();
  const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };
  root.innerHTML = `<style>${CSS}</style><div class="ab" style="font-family:${opts.font || "monospace"}">
    <canvas></canvas>
    <div class="ab-scan"></div><div class="ab-scanT"></div>
    <div class="ab-toast"></div>
    <div class="ab-top"><div><a class="ab-b" href="/" data-k="back">← GAMES</a><button data-k="look">👗 LOOK</button><button data-k="snd">♪</button></div>
      <div><span class="ab-stat" data-k="depth">0 M</span><span class="ab-stat" data-k="pearls">🦪 0/${PEARLS}</span><button data-k="log">📖 LOGBOOK</button></div></div>
    <div class="ab-pad"><div class="ab-nub"></div></div>
    <div class="ab-ud"><button data-k="up">▲</button><button data-k="down">▼</button></div>
    <div class="ab-help">W A S D = swim · drag or arrows = look · SPACE = up · SHIFT = down · swim close to a creature and look at it</div>
    <div class="ab-panel" data-k="panel"></div></div>`;
  const wrap = root.querySelector(".ab") as HTMLDivElement, cv = wrap.querySelector("canvas") as HTMLCanvasElement;
  const q = (k: string) => wrap.querySelector(`[data-k="${k}"]`) as HTMLElement;
  const panel = q("panel"), toastEl = wrap.querySelector(".ab-toast") as HTMLElement, scanEl = wrap.querySelector(".ab-scan") as HTMLElement, scanT = wrap.querySelector(".ab-scanT") as HTMLElement;
  const gl = cv.getContext("webgl", { antialias: true, alpha: false }) as WebGLRenderingContext | null;
  if (!gl) { panel.innerHTML = `<div class="ab-card"><h1>PINK <span>ABYSS</span></h1><p>THIS BROWSER CAN'T DRAW 3D (WEBGL IS OFF). TRY ANOTHER BROWSER OR DEVICE.</p></div>`; return { stop() { root.innerHTML = ""; } }; }
  const touch = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  if (touch) wrap.classList.add("touch");

  // ---- the two painters (things, and little lights)
  const mk = (vs: string, fs: string) => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as [number, string][]) { const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p)); return p; };
  const prog = mk(VS, FS), pprog = mk(PVS, PFS);
  const U = (n: string) => gl.getUniformLocation(prog, n), A = (n: string) => gl.getAttribLocation(prog, n);
  const u = { vp: U("uVP"), m: U("uM"), t: U("uT"), w: U("uW"), mode: U("uMode"), cam: U("uCam"), fog: U("uFog"), fogD: U("uFogD"), flash: U("uFlash") };
  const at = { p: A("aP"), n: A("aN"), c: A("aC"), f: A("aF") };
  type Buf = { b: WebGLBuffer; n: number };
  const buf = (data: Float32Array): Buf => { const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return { b, n: data.length / STRIDE }; };
  const bind = (B: Buf) => { gl.bindBuffer(gl.ARRAY_BUFFER, B.b); gl.vertexAttribPointer(at.p, 3, gl.FLOAT, false, 44, 0); gl.vertexAttribPointer(at.n, 3, gl.FLOAT, false, 44, 12); gl.vertexAttribPointer(at.c, 3, gl.FLOAT, false, 44, 24); gl.vertexAttribPointer(at.f, 2, gl.FLOAT, false, 44, 36); };

  // ---- the world
  const pearlSpots: V3[] = [];
  const world = buf(buildWorld(pearlSpots));
  const pearlMesh = (() => { const m = new MB(); m.ell(0, 0, 0, 0.3, 0.3, 0.3, hex("#fff6ff"), { seg: 8, gl: 1, c2: hex("#ff9ad5") }); return buf(new Float32Array(m.a)); })();
  let me = buf(new Float32Array(buildMermaid(save.look).a));
  const remakeMe = () => { gl.deleteBuffer(me.b); me = buf(new Float32Array(buildMermaid(save.look).a)); };

  // ---- the creatures
  type Cr = { k: Kind; mesh: Buf; hx: number; hy: number; hz: number; R: number; a: number; va: number; ph: number; x: number; y: number; z: number; yaw: number; pitch: number; s: number; off: V3; fol: number };
  const crs: Cr[] = [];
  {
    const R = rng(7);
    for (const k of KINDS) {
      const shared = k.id === "lanternjelly" || k.id === "siren" ? null : buf(new Float32Array(k.mesh(R).a));
      for (let i = 0; i < k.n; i++) {
        const r0 = k.zone === 0 ? 14 : ZONES[k.zone - 1].to + 8, r1 = Math.min(ZONES[k.zone].to, 192) - 8;
        let hx = 0, hz = 0;
        if (k.id === "moonwhale") { hx = 0; hz = 0; }
        else if (k.id === "siren") { hx = PLACES[1].x + Math.cos(i * 2.1) * 3.4; hz = PLACES[1].z + Math.sin(i * 2.1) * 3.4; }
        else { const a = R() * 6.2832, r = lerp(r0, r1, R()); hx = Math.cos(a) * r; hz = Math.sin(a) * r; }
        const fl = floorAt(hx, hz);
        const hy = k.id === "moonwhale" ? -38 : k.id === "siren" ? fl + 2.6 + i * 0.5 : k.floor ? fl : Math.min(-2.5, fl + 2.5 + R() * Math.min(14, -fl * 0.45));
        const orbit = lerp(k.orbit[0], k.orbit[1], R());
        for (let j = 0; j < (k.school ?? 1); j++)
          crs.push({ k, mesh: shared ?? buf(new Float32Array(k.mesh(R).a)), hx, hy, hz, R: orbit, a: R() * 6.2832 + j * 0.13, va: (R() < 0.5 ? -1 : 1) * k.speed * (0.8 + R() * 0.4), ph: R() * 6.28, x: hx, y: hy, z: hz, yaw: 0, pitch: 0, s: k.size * (0.85 + R() * 0.3), off: k.school ? [(R() - 0.5) * 2.6, (R() - 0.5) * 1.6, (R() - 0.5) * 2.6] : [0, 0, 0], fol: 0 });
      }
    }
  }

  // ---- the little lights (plankton, bubbles)
  const NP = 260, NB = 46;
  const pts = new Float32Array((NP + NB) * 8), pbuf = gl.createBuffer()!;
  const bub: { x: number; y: number; z: number; life: number }[] = [];
  for (let i = 0; i < NB; i++) bub.push({ x: 0, y: 99, z: 0, life: 0 });
  const pr = rng(99), pseed: V3[] = [];
  for (let i = 0; i < NP; i++) pseed.push([pr() * 44, pr() * 30, pr() * 44]);

  // ---- you
  const P = { x: 0, y: -4, z: -2, yaw: 0.6, pitch: -0.12, vx: 0, vy: 0, vz: 0, byaw: 0.6, bpitch: 0, swim: 0 };
  const cam: V3 = [0, -3, -6];
  const keys = new Set<string>();
  const joy = { x: 0, y: 0, id: -1 };
  let vert = 0, look = -1, lx = 0, ly = 0, started = false, open = "start", zoneNow = -1, scanId = -1, scanT0 = 0, flash = 0;
  let toastUntil = 0;
  const toast = (big: string, small = "") => { toastEl.innerHTML = `${big}${small ? `<small>${small}</small>` : ""}`; toastEl.style.opacity = "1"; toastUntil = performance.now() + 4200; };

  // ---- sound: the hum of the sea, and little chimes
  let ac: AudioContext | null = null, master: GainNode | null = null, sndOn = true;
  try { sndOn = localStorage.getItem("pinkabyss-snd") !== "off"; } catch {}
  const startSound = () => {
    if (ac || !sndOn) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ac = new AC(); master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
      const len = ac.sampleRate * 3, nb = ac.createBuffer(1, len, ac.sampleRate), d = nb.getChannelData(0); let l = 0;
      for (let i = 0; i < len; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2; }
      const src = ac.createBufferSource(); src.buffer = nb; src.loop = true; const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 320; const g = ac.createGain(); g.gain.value = 0.5; src.connect(lp); lp.connect(g); g.connect(master); src.start();
      for (const [f, v] of [[110, 0.05], [164.8, 0.035], [220.5, 0.025]]) { const o = ac.createOscillator(), og = ac.createGain(), lf = ac.createOscillator(), lg = ac.createGain(); o.type = "sine"; o.frequency.value = f; og.gain.value = v; lf.frequency.value = 0.05 + Math.random() * 0.08; lg.gain.value = v * 0.8; lf.connect(lg); lg.connect(og.gain); o.connect(og); og.connect(master); o.start(); lf.start(); }
    } catch { ac = null; }
  };
  const chime = (notes: number[], gap = 0.09, vol = 0.14) => { if (!ac || !master || !sndOn) return; notes.forEach((f, i) => { const o = ac!.createOscillator(), g = ac!.createGain(), t = ac!.currentTime + i * gap; o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9); o.connect(g); g.connect(master!); o.start(t); o.stop(t + 1); }); };

  // ---- the screens: start / look, logbook
  const swRow = (label: string, key: keyof Look, list: string[], text = false) => `<div class="ab-row"><b>${label}</b>${list.map((c, i) => (text ? `<button data-set="${key}:${i}" class="${save.look[key] === i ? "ab-sw on" : "ab-sw"}" style="width:auto;padding:0 8px !important;font-size:9px">${c}</button>` : `<button data-set="${key}:${i}" class="${save.look[key] === i ? "ab-sw on" : "ab-sw"}" style="background:${c}"></button>`)).join("")}</div>`;
  const showStart = () => {
    open = "start";
    panel.style.display = "flex";
    panel.style.background = "rgba(8, 4, 24, 0.45)";
    panel.innerHTML = `<div class="ab-card" style="background:rgba(20,8,44,0.82)"><h1>PINK <span>ABYSS</span></h1><p>YOU ARE A MERMAID. SWIM ANYWHERE, DIVE DEEPER, FIND EVERY CREATURE AND EVERY PEARL.<br>NOTHING DOWN HERE CAN HURT YOU.</p>
      ${swRow("TAIL", "tail", TAILS)}${swRow("HAIR", "hair", HAIRS)}${swRow("SKIN", "skin", SKINS)}${swRow("TOP", "top", TOPS)}${swRow("EXTRA", "acc", ACCS, true)}
      <button class="ab-go" data-go="1">${started ? "▶ KEEP SWIMMING" : "▶ DIVE IN"}</button>
      <p>${touch ? "LEFT STICK = SWIM · DRAG THE SCREEN = LOOK · ▲ ▼ = UP AND DOWN" : "W A S D = SWIM · DRAG THE MOUSE OR ARROWS = LOOK · SPACE = UP · SHIFT = DOWN"}<br>SWIM CLOSE TO A CREATURE AND LOOK AT IT TO ADD IT TO YOUR LOGBOOK</p></div>`;
  };
  const showLog = () => {
    open = "log";
    panel.style.display = "flex";
    panel.style.background = "";
    const ents = KINDS.map((k) => { const got = save.found.includes(k.id); return `<div class="ab-ent ${got ? "got" : ""}" style="--c:${k.col}"><b>${got ? k.name : "? ? ?"}</b>${got ? k.about : k.hint}</div>`; }).join("");
    const places = [...ZONES.map((z) => ({ id: z.id, name: z.name })), ...PLACES].map((p) => { const got = save.places.includes(p.id); return `<div class="ab-ent ${got ? "got" : ""}" style="--c:#7df9ff"><b>${got ? p.name : "? ? ?"}</b>${got ? "YOU'VE BEEN HERE" : "A PLACE YOU HAVEN'T FOUND YET"}</div>`; }).join("");
    panel.innerHTML = `<div class="ab-card"><h1>LOG<span>BOOK</span></h1><p>CREATURES ${save.found.length}/${KINDS.length} · PLACES ${save.places.length}/${ZONES.length + PLACES.length} · PEARLS ${save.pearls.length}/${PEARLS}</p><div class="ab-log">${ents}</div><p style="margin-top:14px">PLACES</p><div class="ab-log">${places}</div><button class="ab-go" data-go="1">▶ BACK TO THE SEA</button></div>`;
  };
  const close = () => { open = ""; panel.style.display = "none"; started = true; startSound(); };
  const onPanel = (e: Event) => {
    const t = (e.target as HTMLElement).closest("button") as HTMLElement | null;
    if (!t) return;
    if (t.dataset.go) return close();
    if (t.dataset.set) { const [k, v] = t.dataset.set.split(":"); save.look[k as keyof Look] = Number(v); store(); remakeMe(); showStart(); }
  };
  panel.addEventListener("click", onPanel);
  const hud = () => { q("pearls").textContent = `🦪 ${save.pearls.length}/${PEARLS}`; q("log").textContent = `📖 ${save.found.length + save.places.length}/${KINDS.length + ZONES.length + PLACES.length}`; q("snd").textContent = sndOn ? "♪" : "×"; };
  q("look").onclick = () => showStart();
  q("log").onclick = () => showLog();
  q("snd").onclick = () => { sndOn = !sndOn; try { localStorage.setItem("pinkabyss-snd", sndOn ? "on" : "off"); } catch {} if (master) master.gain.value = sndOn ? 0.5 : 0; if (sndOn) startSound(); hud(); };
  q("back").addEventListener("click", () => { try { sessionStorage.setItem("pinkmane-open-games", "1"); } catch {} });
  hud();
  showStart();

  // ---- controls
  const kd = (e: KeyboardEvent) => { if (open) { if (e.key === "Enter" || e.key === "Escape") close(); return; } const k = e.key.toLowerCase(); keys.add(k); if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault(); if (k === "l") showLog(); };
  const ku = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
  window.addEventListener("keydown", kd);
  window.addEventListener("keyup", ku);
  const pad = wrap.querySelector(".ab-pad") as HTMLElement, nub = wrap.querySelector(".ab-nub") as HTMLElement;
  const padMove = (e: PointerEvent) => { const r = pad.getBoundingClientRect(); let dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } joy.x = dx; joy.y = dy; nub.style.transform = `translate(${dx * 36}px, ${dy * 36}px)`; };
  pad.addEventListener("pointerdown", (e) => { joy.id = e.pointerId; pad.setPointerCapture(e.pointerId); padMove(e); e.stopPropagation(); });
  pad.addEventListener("pointermove", (e) => { if (e.pointerId === joy.id) padMove(e); });
  const padEnd = (e: PointerEvent) => { if (e.pointerId !== joy.id) return; joy.id = -1; joy.x = joy.y = 0; nub.style.transform = ""; };
  pad.addEventListener("pointerup", padEnd);
  pad.addEventListener("pointercancel", padEnd);
  for (const [k, v] of [["up", 1], ["down", -1]] as [string, number][]) { const b = q(k); b.addEventListener("pointerdown", (e) => { vert = v; e.stopPropagation(); }); for (const ev of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(ev, () => { if (vert === v) vert = 0; }); }
  cv.addEventListener("pointerdown", (e) => { if (look !== -1) return; look = e.pointerId; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); startSound(); });
  cv.addEventListener("pointermove", (e) => { if (e.pointerId !== look) return; const k = touch ? 0.007 : 0.005; P.yaw -= (e.clientX - lx) * k; P.pitch = clamp(P.pitch - (e.clientY - ly) * k, -1.35, 1.35); lx = e.clientX; ly = e.clientY; });
  const lookEnd = (e: PointerEvent) => { if (e.pointerId === look) look = -1; };
  cv.addEventListener("pointerup", lookEnd);
  cv.addEventListener("pointercancel", lookEnd);

  // ---- every frame
  let raf = 0, last = performance.now(), T = 0, dead = false, depthShown = -1;
  const frame = (now: number) => {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    T += dt;
    const dpr = Math.min(window.devicePixelRatio || 1, touch ? 1.5 : 2), w = Math.floor(cv.clientWidth * dpr), h = Math.floor(cv.clientHeight * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }

    // you swim where you look
    let f = 0, s = 0, up = vert;
    if (!open) {
      if (keys.has("w")) f += 1; if (keys.has("s")) f -= 1; if (keys.has("a")) s -= 1; if (keys.has("d")) s += 1;
      if (keys.has(" ")) up += 1; if (keys.has("shift") || keys.has("c")) up -= 1;
      if (keys.has("arrowleft")) P.yaw += dt * 1.8; if (keys.has("arrowright")) P.yaw -= dt * 1.8;
      if (keys.has("arrowup")) P.pitch = clamp(P.pitch + dt * 1.2, -1.35, 1.35); if (keys.has("arrowdown")) P.pitch = clamp(P.pitch - dt * 1.2, -1.35, 1.35);
      f -= joy.y; s += joy.x;
    } else if (!started) P.yaw += dt * 0.12; // (the start screen: a slow look around)
    const cy = Math.cos(P.yaw), sy = Math.sin(P.yaw), cp = Math.cos(P.pitch), sp = Math.sin(P.pitch);
    const SPD = 7.5;
    const ax = (sy * cp * f - cy * s) * SPD, ay = (sp * f + up * 0.8) * SPD, az = (cy * cp * f + sy * s) * SPD;
    const ease = Math.min(1, dt * 2.6);
    P.vx += (ax - P.vx) * ease; P.vy += (ay - P.vy) * ease; P.vz += (az - P.vz) * ease;
    P.x += P.vx * dt; P.y += P.vy * dt; P.z += P.vz * dt;
    const rr = Math.hypot(P.x, P.z);
    if (rr > WORLD_R - 6) { const k = (WORLD_R - 6) / rr; P.x *= k; P.z *= k; if (now > toastUntil) toast("THE OPEN OCEAN", "nothing out there but dark water · turn back"); }
    P.y = clamp(P.y, floorAt(P.x, P.z) + 0.9, -0.9);
    const sp2 = Math.hypot(P.vx, P.vy, P.vz);
    P.swim = lerp(P.swim, clamp(sp2 / SPD, 0, 1), Math.min(1, dt * 4));
    if (sp2 > 0.6) { const ty = Math.atan2(P.vx, P.vz); let d = ty - P.byaw; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; P.byaw += d * Math.min(1, dt * 5); P.bpitch = lerp(P.bpitch, Math.asin(clamp(P.vy / sp2, -1, 1)), Math.min(1, dt * 5)); }
    else P.bpitch = lerp(P.bpitch, 0.25, Math.min(1, dt * 1.5));

    // the camera floats behind you
    const dist = 4.6, tx = P.x - sy * cp * dist, ty0 = P.y - sp * dist + 1.1, tz = P.z - cy * cp * dist;
    const ce = Math.min(1, dt * 7);
    cam[0] += (tx - cam[0]) * ce; cam[1] += (ty0 - cam[1]) * ce; cam[2] += (tz - cam[2]) * ce;
    cam[1] = clamp(cam[1], floorAt(cam[0], cam[2]) + 0.5, -0.35);
    const VP = mul(persp(1.15, w / h, 0.2, 220), lookAt(cam, [P.x + sy * cp * 2, P.y + 0.5 + sp * 2, P.z + cy * cp * 2]));

    // the water: its colour and how far you can see, by how deep the camera is
    const dep = -cam[1], zf = dep < 12 ? 0 : dep < 30 ? 1 + (dep - 12) / 18 - 1 : dep < 56 ? 1 + (dep - 30) / 26 : dep < 80 ? 2 + (dep - 56) / 24 : 3;
    const zi = Math.min(2, Math.floor(zf)), zt = clamp(zf - zi, 0, 1), fog = mix3(ZONES[zi].fog, ZONES[zi + 1].fog, zt), fogD = lerp(ZONES[zi].d, ZONES[zi + 1].d, zt);
    gl.viewport(0, 0, w, h);
    gl.clearColor(fog[0], fog[1], fog[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.useProgram(prog);
    for (const a of [at.p, at.n, at.c, at.f]) gl.enableVertexAttribArray(a);
    flash = Math.max(0, flash - dt * 1.6);
    gl.uniformMatrix4fv(u.vp, false, VP); gl.uniform1f(u.t, T); gl.uniform3f(u.cam, cam[0], cam[1], cam[2]); gl.uniform3f(u.fog, fog[0], fog[1], fog[2]); gl.uniform1f(u.fogD, fogD); gl.uniform1f(u.flash, flash * 0.25);
    gl.uniformMatrix4fv(u.m, false, model(0, 0, 0, 0, 0, 1)); gl.uniform1f(u.mode, 0); gl.uniform4f(u.w, 0, 0, 0, 0);
    bind(world); gl.drawArrays(gl.TRIANGLES, 0, world.n);

    // pearls
    bind(pearlMesh);
    gl.uniform1f(u.mode, 1); gl.uniform4f(u.w, 0, 0, 0, 0);
    for (let i = 0; i < pearlSpots.length; i++) {
      if (save.pearls.includes(i)) continue;
      const p = pearlSpots[i], d = Math.hypot(p[0] - P.x, p[1] - P.y, p[2] - P.z);
      if (d < 1.7 && !open) { save.pearls.push(i); store(); hud(); flash = 0.6; chime([880, 1320, 1760], 0.07); toast(`🦪 PEARL ${save.pearls.length}/${PEARLS}`, save.pearls.length === PEARLS ? "you found every pearl in the sea!" : ""); continue; }
      if (Math.hypot(p[0] - cam[0], p[2] - cam[2]) > 90) continue;
      gl.uniformMatrix4fv(u.m, false, model(p[0], p[1] + Math.sin(T * 2 + i) * 0.08, p[2], T + i, 0, 1 + Math.sin(T * 3 + i) * 0.08));
      gl.drawArrays(gl.TRIANGLES, 0, pearlMesh.n);
    }

    // creatures: each one swims its own little round
    const fwd: V3 = [sy * cp, sp, cy * cp];
    let best = -1, bestD = 1e9;
    let lastMesh: Buf | null = null;
    for (let i = 0; i < crs.length; i++) {
      const c = crs[i], k = c.k;
      c.a += c.va * dt;
      let nx: number, ny: number, nz: number;
      if (k.still) { nx = c.hx; ny = c.hy + Math.sin(T * 0.8 + c.ph) * 0.25; nz = c.hz; c.yaw = Math.atan2(P.x - nx, P.z - nz); c.pitch = 0.9; }
      else {
        const cx = k.follow && c.fol > 0 ? P.x : c.hx, cz = k.follow && c.fol > 0 ? P.z : c.hz, R0 = k.follow && c.fol > 0 ? 2.6 + (i % 3) * 0.7 : c.R;
        nx = cx + Math.cos(c.a) * R0 + c.off[0]; nz = cz + Math.sin(c.a) * R0 + c.off[2];
        const baseY = k.follow && c.fol > 0 ? P.y + 0.4 : c.hy;
        ny = k.floor ? floorAt(nx, nz) + 0.05 : baseY + Math.sin(T * (k.id === "lanternjelly" ? 0.5 : 0.35) + c.ph) * (k.id === "lanternjelly" ? 2.2 : 0.9) + c.off[1];
        if (!k.floor) ny = clamp(ny, floorAt(nx, nz) + 0.6 * c.s, -1.2);
        if (k.follow) { const dm = Math.hypot(c.x - P.x, c.z - P.z); if (dm < 9 && started) c.fol = 22; c.fol -= dt; const e = Math.min(1, dt * 1.6); nx = lerp(c.x, nx, e); ny = lerp(c.y, ny, e); nz = lerp(c.z, nz, e); }
        const dx = nx - c.x, dy = ny - c.y, dz = nz - c.z, dl = Math.hypot(dx, dz);
        if (dl > 0.0005) { let d = Math.atan2(dx, dz) + (k.floor ? 1.57 : 0) - c.yaw; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; c.yaw += d * Math.min(1, dt * 6); c.pitch = k.mode === 3 ? 0 : lerp(c.pitch, clamp(Math.atan2(dy, dl + 0.001), -0.6, 0.6), Math.min(1, dt * 4)); }
      }
      c.x = nx; c.y = ny; c.z = nz;
      const dc = Math.hypot(nx - cam[0], ny - cam[1], nz - cam[2]);
      if (dc > 70 + c.s * 12) continue;
      // can you see it well enough to scan it?
      if (!open && started && !save.found.includes(k.id)) {
        const vx = nx - cam[0], vy = ny - cam[1], vz = nz - cam[2], dot = (vx * fwd[0] + vy * fwd[1] + vz * fwd[2]) / (dc || 1), near = Math.hypot(nx - P.x, ny - P.y, nz - P.z);
        if (near < 9 + c.s * 2.2 && dot > 0.9 && near < bestD) { best = i; bestD = near; }
      }
      if (c.mesh !== lastMesh) { bind(c.mesh); lastMesh = c.mesh; }
      const pulse = k.id === "lanternjelly" ? 1 + Math.sin(T * 2.4 + c.ph) * 0.12 : 1;
      gl.uniformMatrix4fv(u.m, false, model(nx, ny, nz, c.yaw, c.pitch, c.s * pulse, c.s / pulse, c.s * pulse));
      gl.uniform1f(u.mode, k.mode); gl.uniform4f(u.w, k.wave[0], k.wave[1], k.wave[2], c.ph);
      gl.drawArrays(gl.TRIANGLES, 0, c.mesh.n);
    }
    // you
    bind(me);
    gl.uniformMatrix4fv(u.m, false, model(P.x, P.y, P.z, P.byaw, P.bpitch, 1.25));
    gl.uniform1f(u.mode, 2); gl.uniform4f(u.w, 3.2, 3 + P.swim * 7, 0.1 + P.swim * 0.16, 0);
    gl.drawArrays(gl.TRIANGLES, 0, me.n);

    // scanning: look at something new for a moment
    if (best !== scanId) { scanId = best; scanT0 = T; }
    if (scanId >= 0) {
      const pr0 = clamp((T - scanT0) / 1.3, 0, 1), k = crs[scanId].k;
      scanEl.style.opacity = "1"; scanEl.style.background = `conic-gradient(${k.col} ${pr0 * 360}deg, rgba(255,255,255,0.12) 0deg)`; scanT.textContent = "LOOKING CLOSER...";
      if (pr0 >= 1) { save.found.push(k.id); store(); hud(); flash = 0.8; chime([523, 659, 784, 1047], 0.1, 0.16); toast(`✨ NEW: ${k.name}`, `${save.found.length}/${KINDS.length} creatures · read about it in your logbook`); scanId = -1; }
    } else { scanEl.style.opacity = "0"; scanT.textContent = ""; }

    // little lights: drifting plankton (it follows you around) and your bubbles
    let o = 0;
    const glowDeep = clamp(dep / 50, 0.25, 1);
    for (let i = 0; i < NP; i++) {
      const sd = pseed[i], wx = ((sd[0] - cam[0] + Math.sin(T * 0.2 + i) * 0.6) % 44 + 44) % 44 - 22, wy = ((sd[1] - cam[1] + T * 0.12) % 30 + 30) % 30 - 15, wz = ((sd[2] - cam[2]) % 44 + 44) % 44 - 22;
      const tw = 0.5 + 0.5 * Math.sin(T * 1.7 + i * 2.1);
      pts[o++] = cam[0] + wx; pts[o++] = Math.min(-0.3, cam[1] + wy); pts[o++] = cam[2] + wz; pts[o++] = 0.07 + (i % 5) * 0.012;
      pts[o++] = i % 3 ? 0.7 : 1; pts[o++] = 0.95; pts[o++] = i % 4 ? 1 : 0.7; pts[o++] = (0.25 + 0.6 * tw) * glowDeep;
    }
    for (const b of bub) {
      b.life -= dt;
      if (b.life <= 0 && Math.random() < dt * (1 + P.swim * 10)) { b.x = P.x + (Math.random() - 0.5) * 0.5 - Math.sin(P.byaw) * 0.8; b.y = P.y + 0.2; b.z = P.z + (Math.random() - 0.5) * 0.5 - Math.cos(P.byaw) * 0.8; b.life = 2 + Math.random() * 1.5; }
      if (b.life > 0) { b.y += dt * 1.7; b.x += Math.sin(T * 5 + b.z) * dt * 0.3; if (b.y > -0.3) b.life = 0; }
      pts[o++] = b.x; pts[o++] = b.life > 0 ? b.y : 99; pts[o++] = b.z; pts[o++] = 0.05; pts[o++] = 0.8; pts[o++] = 1; pts[o++] = 1; pts[o++] = b.life > 0 ? 0.3 : 0;
    }
    gl.useProgram(pprog);
    gl.bindBuffer(gl.ARRAY_BUFFER, pbuf); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.DYNAMIC_DRAW);
    const pa = gl.getAttribLocation(pprog, "aP"), pc = gl.getAttribLocation(pprog, "aC");
    for (const a of [at.p, at.n, at.c, at.f]) gl.disableVertexAttribArray(a);
    gl.enableVertexAttribArray(pa); gl.enableVertexAttribArray(pc);
    gl.vertexAttribPointer(pa, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(pc, 4, gl.FLOAT, false, 32, 16);
    gl.uniformMatrix4fv(gl.getUniformLocation(pprog, "uVP"), false, VP); gl.uniform1f(gl.getUniformLocation(pprog, "uPx"), h * 1.1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    gl.drawArrays(gl.POINTS, 0, NP + NB);
    gl.depthMask(true); gl.disable(gl.BLEND);
    gl.disableVertexAttribArray(pa); gl.disableVertexAttribArray(pc);

    // where you are
    if (started && !open) {
      const zn = zoneOf(P.x, P.z);
      if (zn !== zoneNow) { zoneNow = zn; const first = !save.places.includes(ZONES[zn].id); if (first) { save.places.push(ZONES[zn].id); store(); hud(); chime([392, 523, 659], 0.14); } toast(ZONES[zn].name, first ? "a new part of the sea" : ""); }
      for (const p of PLACES) if (!save.places.includes(p.id) && Math.hypot(P.x - p.x, P.z - p.z) < p.r) { save.places.push(p.id); store(); hud(); flash = 0.6; chime([523, 784, 1047, 1568], 0.12, 0.16); toast(`✨ ${p.name}`, "a new place for your logbook"); }
    }
    if (now > toastUntil) toastEl.style.opacity = "0";
    const dm = Math.round(-P.y);
    if (dm !== depthShown) { depthShown = dm; q("depth").textContent = `${dm} M DEEP`; }
  };
  raf = requestAnimationFrame(frame);

  return {
    stop() {
      dead = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      try { ac?.close(); } catch {}
      root.innerHTML = "";
    },
  };
}
