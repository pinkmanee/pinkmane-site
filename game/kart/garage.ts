// PINK KART GARAGE: which car you drive and how it's painted.
//
// Every driver has a 3D sheet for every car (public/kart/kart3d-<driver>-<car>.png, 16 views x 9 pictures), and next to
// it a PARTS MAP of the same size (kart3d-<driver>-<car>-parts.png). For each pixel the parts map says:
//   red = which part (0 = keep as drawn, 1 body, 2 trim, 3 stripe, 4 tyres, 5 rims, 6 / 7 / 8 = the flame's outer / middle / core)
//   green = how lit it is (x100), blue = its shine (0..3)
// so a part can be repainted in any colour with exactly the same shading: colour x green / 100 + shine.
// (The sheets are made by the 3D renderer render-custom.py, outside the site.)
//
// A "look" is one short line that says it all: driver.car.body,trim,stripe,tyres,rims,flame (x = the driver's own colour),
// e.g. "mane.rod.ff46c8,x,x,x,ffd43a,ff7a1e". It's what the game draws, and what other players get sent online.

export const CAR_MODELS: { id: string; name: string }[] = [
  { id: "kart", name: "KART" },
  { id: "rod", name: "HOT ROD" },
  { id: "buggy", name: "BUGGY" },
];
export const LOOK_DRIVERS = ["mane", "tomb", "bmp", "bobo"];

export type PaintKey = "body" | "trim" | "stripe" | "tyre" | "rim" | "flame";
export type Paint = Partial<Record<PaintKey, string>>; // "rrggbb"; missing = the driver's own colour
export const PAINT_PARTS: { key: PaintKey; label: string }[] = [
  { key: "body", label: "BODY" },
  { key: "trim", label: "TRIM" },
  { key: "stripe", label: "STRIPE" },
  { key: "rim", label: "RIMS" },
  { key: "tyre", label: "TYRES" },
  { key: "flame", label: "FLAMES" },
];
const ORDER: PaintKey[] = ["body", "trim", "stripe", "tyre", "rim", "flame"];
const PART_ID: Record<PaintKey, number> = { body: 1, trim: 2, stripe: 3, tyre: 4, rim: 5, flame: 6 };

// the colours you can pick in the garage
export const SWATCHES = [
  "ff46c8", "d628a0", "ff2a2a", "ff8a3c", "ffd43a", "d4a83c", "b4f03c", "3cdc5a", "1aa59a",
  "3ce8f0", "3a5fa8", "8a5cff", "5c308c", "6b3d1f", "e6e2cc", "f2eefc", "78708c", "181220",
];
export const FLAME_SWATCHES = ["1eaaff", "ff7a1e", "ff46c8", "3cff6a", "9a4cff", "ff2a2a", "ffd43a", "e8e8ff"];

const HEX = /^[0-9a-f]{6}$/;
export function lookOf(driver: string, car: string, paint: Paint): string {
  return `${driver}.${car}.${ORDER.map((k) => (paint[k] && HEX.test(paint[k]!) ? paint[k] : "x")).join(",")}`;
}
export function parseLook(s: unknown): { driver: string; car: string; paint: Paint } | null {
  if (typeof s !== "string" || s.length > 80) return null;
  const m = /^([a-z]+)\.([a-z]+)\.((?:[0-9a-fx]+,){5}[0-9a-fx]+)$/.exec(s);
  if (!m || !LOOK_DRIVERS.includes(m[1]) || !CAR_MODELS.some((c) => c.id === m[2])) return null;
  const vals = m[3].split(",");
  const paint: Paint = {};
  for (let i = 0; i < ORDER.length; i++) {
    if (vals[i] === "x") continue;
    if (!HEX.test(vals[i])) return null;
    paint[ORDER[i]] = vals[i];
  }
  return { driver: m[1], car: m[2], paint };
}
export const isLook = (s: unknown) => parseLook(s) !== null;

// ---- remembered on this device
export function savedCar(): string {
  try {
    const c = localStorage.getItem("pinkkart-car");
    if (c && CAR_MODELS.some((m) => m.id === c)) return c;
  } catch {}
  return "kart";
}
export function savedPaint(car: string): Paint {
  try {
    const p = JSON.parse(localStorage.getItem(`pinkkart-paint-${car}`) ?? "{}");
    const out: Paint = {};
    for (const k of ORDER) if (typeof p?.[k] === "string" && HEX.test(p[k])) out[k] = p[k];
    return out;
  } catch {
    return {};
  }
}
export function savePaint(car: string, paint: Paint) {
  try {
    localStorage.setItem(`pinkkart-paint-${car}`, JSON.stringify(paint));
  } catch {}
}
export function saveCar(car: string) {
  try {
    localStorage.setItem("pinkkart-car", car);
  } catch {}
}
export function savedLook(driver: string): string {
  const car = savedCar();
  return lookOf(driver, car, savedPaint(car));
}

// ---- painting a sheet
const imgs = new Map<string, Promise<HTMLImageElement>>();
function loadImg(src: string) {
  let p = imgs.get(src);
  if (!p) {
    p = new Promise((ok, bad) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => {
        imgs.delete(src);
        bad(new Error(src));
      };
      im.src = src;
    });
    imgs.set(src, p);
  }
  return p;
}
type Raw = { w: number; h: number; col: Uint8ClampedArray; parts: Uint8ClampedArray };
const raws = new Map<string, Promise<Raw>>();
function raw(driver: string, car: string): Promise<Raw> {
  const key = `${driver}-${car}`;
  let p = raws.get(key);
  if (!p) {
    p = Promise.all([loadImg(`/kart/kart3d-${key}.png`), loadImg(`/kart/kart3d-${key}-parts.png`)]).then(([a, b]) => {
      const read = (im: HTMLImageElement) => {
        const c = document.createElement("canvas");
        c.width = im.width;
        c.height = im.height;
        const x = c.getContext("2d", { willReadFrequently: true })!;
        x.drawImage(im, 0, 0);
        return x.getImageData(0, 0, c.width, c.height).data;
      };
      return { w: a.width, h: a.height, col: read(a), parts: read(b) };
    });
    p.catch(() => raws.delete(key));
    raws.set(key, p);
  }
  return p;
}
const rgb = (h: string) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];

/** the whole sheet for a look, painted (a canvas the size of the sheet) */
export async function paintedSheet(look: string): Promise<HTMLCanvasElement | null> {
  const L = parseLook(look);
  if (!L) return null;
  const r = await raw(L.driver, L.car);
  // the colour for each part id 0..8 (null = keep the drawn colour)
  const cols: (number[] | null)[] = new Array(9).fill(null);
  for (const k of ORDER) if (L.paint[k] && k !== "flame") cols[PART_ID[k]] = rgb(L.paint[k]!);
  if (L.paint.flame) {
    const c = rgb(L.paint.flame);
    cols[6] = c;
    cols[7] = c.map((v) => v + (255 - v) * 0.45);
    cols[8] = c.map((v) => v + (255 - v) * 0.85);
  }
  const out = new ImageData(r.w, r.h);
  const o = out.data, src = r.col, pm = r.parts;
  for (let i = 0; i < o.length; i += 4) {
    const c = cols[pm[i]];
    if (!c || !src[i + 3]) {
      o[i] = src[i];
      o[i + 1] = src[i + 1];
      o[i + 2] = src[i + 2];
      o[i + 3] = src[i + 3];
      continue;
    }
    const lv = pm[i + 1] / 100, sh = (pm[i + 2] / 3) * 0.85 * 255;
    o[i] = c[0] * lv + sh;
    o[i + 1] = c[1] * lv + sh;
    o[i + 2] = c[2] * lv + sh;
    o[i + 3] = 255;
  }
  const cv = document.createElement("canvas");
  cv.width = r.w;
  cv.height = r.h;
  cv.getContext("2d")!.putImageData(out, 0, 0);
  return cv;
}
