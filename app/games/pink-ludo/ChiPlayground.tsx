"use client";

// THE CHIHUAHUA PLAYGROUND: the background of Pink Ludo's 💋 look. A pack of little chihuahuas wanders around behind the
// board while you play, and you can play with them:
//   tap an empty spot  = throw a treat there (the pups race for it)
//   tap a pup          = pet it (hearts!)
// Every pet and every treat is +1 LOVE. Every 10 LOVE a new pup moves in (up to 9). Your LOVE is remembered on this device.
// It never gets in the way of the game: taps on the board, the dice and the buttons still go to the game.

import { useEffect, useRef } from "react";

type Pup = { x: number; y: number; tx: number; ty: number; dir: number; coat: number; bow: string; walk: number; wait: number; happy: number; sit: boolean; chase: number; name: string };
type Treat = { x: number; y: number; z: number; vz: number; sx: number; sy: number; t: number; kind: number; gone: boolean };
type Pop = { x: number; y: number; t: number; text: string };

const COATS = [
  { fur: "#f3c98b", light: "#fff1d6", dark: "#b8824a" }, // tan
  { fur: "#fff3e0", light: "#ffffff", dark: "#d9b99a" }, // cream
  { fur: "#8a5a3a", light: "#e8c9a0", dark: "#4f2f1c" }, // chocolate
  { fur: "#2e2630", light: "#e0a868", dark: "#120c14" }, // black and tan
  { fur: "#ffd6e8", light: "#fff3f8", dark: "#e58fb5" }, // strawberry (it's a glam world)
];
const BOWS = ["#ff4fb8", "#7df9ff", "#ffd84a", "#c59bff", "#aaff9e"];
const NAMES = ["COCO", "PEANUT", "BELLA", "TACO", "LOLA", "CHICO", "MIMI", "NACHO", "PRINCESS"];
const KEY = "pinkludo-pups";

export default function ChiPlayground({ font }: { font: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    let love = 0;
    try {
      love = Math.max(0, Math.floor(Number(localStorage.getItem(KEY)) || 0));
    } catch {}
    const pups: Pup[] = [];
    const treats: Treat[] = [];
    const pops: Pop[] = [];
    let W = 0, H = 0, raf = 0, last = performance.now(), T = 0, dead = false, banner = "", bannerT = 0, hintT = 6;
    // where the pups shouldn't stand: under the board (they'd be hidden)
    let hide = { x0: 0, y0: 0, x1: 0, y1: 0 };
    const measure = () => {
      const b = document.querySelector(".pl-stage, .pl-panel")?.getBoundingClientRect();
      hide = b ? { x0: b.left - 14, y0: b.top - 14, x1: b.right + 14, y1: b.bottom + 14 } : { x0: 0, y0: 0, x1: 0, y1: 0 };
    };
    const inHide = (x: number, y: number) => x > hide.x0 && x < hide.x1 && y > hide.y0 && y < hide.y1;
    const spot = (): [number, number] => {
      for (let i = 0; i < 12; i++) {
        const x = 30 + Math.random() * (W - 60), y = 70 + Math.random() * (H - 110);
        if (!inHide(x, y)) return [x, y];
      }
      return [30 + Math.random() * (W - 60), H - 40 - Math.random() * 40];
    };
    const addPup = (fromEdge: boolean) => {
      const [x, y] = spot();
      const i = pups.length;
      pups.push({ x: fromEdge ? -40 : x, y, tx: x, ty: y, dir: 1, coat: i % COATS.length, bow: BOWS[(i * 2) % BOWS.length], walk: Math.random() * 6, wait: Math.random() * 3, happy: 0, sit: false, chase: -1, name: NAMES[i % NAMES.length] });
    };
    const wanted = () => Math.min(9, 4 + Math.floor(love / 10));
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = Math.floor(W * dpr);
      cv.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      measure();
    };
    size();
    while (pups.length < wanted()) addPup(false);
    const scale = () => Math.max(0.8, Math.min(1.25, Math.min(W, H) / 620));
    const addLove = (x: number, y: number, text: string) => {
      love++;
      try {
        localStorage.setItem(KEY, String(love));
      } catch {}
      pops.push({ x, y, t: 0, text });
      if (pups.length < wanted()) {
        addPup(true);
        banner = `${pups[pups.length - 1].name} MOVED IN!`;
        bannerT = 3.5;
      }
    };

    // taps: on a pup = pet, on an empty spot = a treat. (Taps on the game itself never get here.)
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t || t.closest("button, a, input, textarea, select, .pl-board, .pl-panel, .pl-chat, .pl-plate, .pl-dice, .pl-over")) return;
      const x = e.clientX, y = e.clientY, s = scale();
      measure();
      if (inHide(x, y)) return; // (that's the game's own space)
      hintT = 0;
      let hit: Pup | null = null;
      for (const p of pups) if (Math.hypot(p.x - x, p.y - 14 * s - y) < 34 * s && (!hit || p.y > hit.y)) hit = p;
      if (hit) {
        hit.happy = 1.6;
        hit.sit = true;
        hit.wait = 1.8;
        hit.chase = -1;
        addLove(hit.x, hit.y - 46 * s, "💗");
        return;
      }
      if (treats.filter((k) => !k.gone).length >= 6) return;
      treats.push({ x, y, z: 260, vz: 0, sx: x + (Math.random() - 0.5) * 60, sy: y, t: 0, kind: Math.floor(Math.random() * 3), gone: false });
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("resize", size);
    const mt = window.setInterval(measure, 1500);

    const drawPup = (p: Pup, s: number) => {
      const c = COATS[p.coat], x = p.x, y = p.y, d = p.dir;
      const moving = !p.sit && Math.hypot(p.tx - p.x, p.ty - p.y) > 3;
      const hop = p.happy > 0 ? Math.abs(Math.sin(T * 14)) * 5 * s : 0;
      ctx.save();
      ctx.translate(x, y - hop);
      ctx.scale(d * s, s);
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      // shadow
      ctx.fillStyle = "rgba(40, 0, 60, 0.28)";
      ctx.beginPath();
      ctx.ellipse(0, 2 + hop / s, 22, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      const edge = "#3a1030";
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2.2;
      // tail (wags)
      const wag = Math.sin(T * (p.happy > 0 ? 26 : 9) + p.walk) * (p.happy > 0 ? 0.7 : 0.3);
      ctx.save();
      ctx.translate(-15, -18);
      ctx.rotate(-0.9 + wag);
      ctx.fillStyle = c.fur;
      ctx.beginPath();
      ctx.ellipse(0, -7, 3, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      // legs
      const sw = moving ? Math.sin(p.walk * 9) * 5 : 0;
      ctx.fillStyle = c.fur;
      for (const [lx, k] of [[-10, 1], [-5, -1], [7, -1], [12, 1]] as [number, number][]) {
        const h = p.sit && lx < 0 ? 5 : 12;
        ctx.beginPath();
        ctx.roundRect(lx - 2.5 + sw * k * 0.6, -h, 5, h, 2.5);
        ctx.fill();
        ctx.stroke();
      }
      // body
      ctx.save();
      if (p.sit) ctx.rotate(-0.28);
      ctx.fillStyle = c.fur;
      ctx.beginPath();
      ctx.ellipse(0, -16, 17, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.light;
      ctx.beginPath();
      ctx.ellipse(4, -12, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // head (it bobs a little)
      const hy = -32 + Math.sin(T * 3 + p.walk) * 0.8 - (p.sit ? 3 : 0);
      ctx.save();
      ctx.translate(15, hy);
      ctx.rotate(p.happy > 0 ? Math.sin(T * 12) * 0.15 : 0);
      // the huge ears
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 7 - 1, -6);
        ctx.rotate(side * 0.55 + Math.sin(T * 2 + side + p.walk) * 0.05);
        ctx.fillStyle = side < 0 ? c.dark : c.fur;
        ctx.beginPath();
        ctx.moveTo(-6, 2);
        ctx.quadraticCurveTo(-8, -12, 0, -19);
        ctx.quadraticCurveTo(8, -12, 6, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffc2dd";
        ctx.beginPath();
        ctx.moveTo(-3, 0);
        ctx.quadraticCurveTo(-4, -9, 0, -14);
        ctx.quadraticCurveTo(4, -9, 3, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = c.fur;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // muzzle, nose
      ctx.fillStyle = c.light;
      ctx.beginPath();
      ctx.ellipse(7, 4, 7, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1a0a22";
      ctx.beginPath();
      ctx.ellipse(12.5, 2.5, 2.4, 1.9, 0, 0, Math.PI * 2);
      ctx.fill();
      // eyes: big and shiny; closed and smiling when happy
      const blink = (T * 1000 + p.walk * 900) % 3600 < 130;
      ctx.lineWidth = 1.6;
      for (const ex of [-2, 6]) {
        if (p.happy > 0 || blink) {
          ctx.beginPath();
          ctx.arc(ex, -2, 2.6, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        } else {
          ctx.fillStyle = "#1a0a22";
          ctx.beginPath();
          ctx.arc(ex, -2, 3.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fff";
          ctx.beginPath();
          ctx.arc(ex - 0.9, -3, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // tongue when happy or running
      if (p.happy > 0 || p.chase >= 0) {
        ctx.fillStyle = "#ff5f9e";
        ctx.beginPath();
        ctx.ellipse(9, 9, 2.2, 3.4 + Math.sin(T * 16) * 0.8, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // cheeks, bow
      ctx.fillStyle = "rgba(255, 95, 158, 0.5)";
      ctx.beginPath();
      ctx.ellipse(1, 4.5, 2.8, 1.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.bow;
      ctx.lineWidth = 1.2;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-1, -10);
        ctx.lineTo(-1 + side * 6, -14);
        ctx.lineTo(-1 + side * 6, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      // collar
      ctx.strokeStyle = p.bow;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(9, -25);
      ctx.lineTo(14, -19);
      ctx.stroke();
      ctx.restore();
    };

    const frame = (now: number) => {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      T += dt;
      const s = scale();
      ctx.clearRect(0, 0, W, H);

      // treats: they fly in, bounce, and wait for the fastest pup
      for (const k of treats) {
        if (k.gone) continue;
        k.t += dt;
        k.vz -= 900 * dt;
        k.z += k.vz * dt;
        if (k.z < 0) { k.z = 0; k.vz = k.vz < -120 ? -k.vz * 0.45 : 0; }
        if (k.t > 14) k.gone = true;
      }
      // pups: wander, sit, or race for the nearest treat
      for (const p of pups) {
        p.happy = Math.max(0, p.happy - dt);
        let best = -1, bd = 1e9;
        treats.forEach((k, i) => { if (!k.gone) { const d = Math.hypot(k.x - p.x, k.y - p.y); if (d < bd) { bd = d; best = i; } } });
        p.chase = best;
        let speed = 46 * s;
        if (best >= 0) {
          p.tx = treats[best].x; p.ty = treats[best].y; p.sit = false; speed = 190 * s;
          if (bd < 16 * s && treats[best].z < 12) { treats[best].gone = true; p.happy = 1.4; addLove(p.x, p.y - 46 * s, "YUM!"); }
        } else if (p.wait > 0) {
          p.wait -= dt;
          if (p.wait <= 0) { p.sit = false; [p.tx, p.ty] = spot(); }
        }
        const dx = p.tx - p.x, dy = p.ty - p.y, dl = Math.hypot(dx, dy);
        if (dl > 3 && !(p.sit && best < 0)) {
          p.x += (dx / dl) * Math.min(dl, speed * dt);
          p.y += (dy / dl) * Math.min(dl, speed * dt * 0.8);
          if (Math.abs(dx) > 2) p.dir = dx > 0 ? 1 : -1;
          p.walk += dt * (best >= 0 ? 2.4 : 1);
        } else if (best < 0 && p.wait <= 0) { p.wait = 1.5 + Math.random() * 4; p.sit = Math.random() < 0.45; }
      }
      // draw: far ones first
      const order = [...pups].sort((a, b) => a.y - b.y);
      let ti = 0;
      const ts = [...treats].filter((k) => !k.gone).sort((a, b) => a.y - b.y);
      const drawTreat = (k: Treat) => {
        ctx.fillStyle = "rgba(40, 0, 60, 0.25)";
        ctx.beginPath();
        ctx.ellipse(k.x, k.y + 2, 9 * s, 3 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = `${22 * s}px serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(["🦴", "🍪", "🎾"][k.kind], k.x, k.y - 8 * s - k.z * 0.5);
      };
      for (const p of order) {
        while (ti < ts.length && ts[ti].y < p.y) drawTreat(ts[ti++]);
        drawPup(p, s);
      }
      while (ti < ts.length) drawTreat(ts[ti++]);
      for (let i = treats.length - 1; i >= 0; i--) if (treats[i].gone) treats.splice(i, 1);
      // hearts and YUMs
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = pops.length - 1; i >= 0; i--) {
        const q = pops[i];
        q.t += dt;
        if (q.t > 1.3) { pops.splice(i, 1); continue; }
        ctx.globalAlpha = 1 - q.t / 1.3;
        ctx.font = q.text.length > 2 ? `${11 * s}px ${font}` : `${24 * s}px serif`;
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = "#7a0f52";
        ctx.lineWidth = 3;
        if (q.text.length > 2) ctx.strokeText(q.text, q.x, q.y - q.t * 44);
        ctx.fillText(q.text, q.x, q.y - q.t * 44);
        ctx.globalAlpha = 1;
      }
      // LOVE, bottom left; news and the first hint in the middle
      ctx.font = `${10 * s}px ${font}`;
      ctx.textAlign = "left";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#5a0a3a";
      const lt = `💗 LOVE ${love} · ${pups.length} PUPS`;
      ctx.strokeText(lt, 12, H - 14);
      ctx.fillStyle = "#fff";
      ctx.fillText(lt, 12, H - 14);
      const mid = bannerT > 0 ? banner : hintT > 0 ? "TAP A PUP TO PET IT · TAP AN EMPTY SPOT TO THROW A TREAT" : "";
      bannerT -= dt;
      hintT -= dt;
      if (mid) {
        ctx.textAlign = "center";
        ctx.font = `${Math.min(11 * s, W / 52)}px ${font}`;
        ctx.strokeText(mid, W / 2, H - 36);
        ctx.fillText(mid, W / 2, H - 36);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      clearInterval(mt);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", size);
    };
  }, [font]);

  return <canvas ref={ref} aria-hidden="true" style={{ position: "fixed", inset: 0, width: "100%", height: "100%", zIndex: 1, pointerEvents: "none" }} />;
}
