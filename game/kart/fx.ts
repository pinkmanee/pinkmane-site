// PINK KART: THE JUICE. Everything here is drawn by code on top of your pictures (it changes none of them):
//   dust behind the wheels off the road (in the colour of the ground you're on), sparks in hard corners,
//   a jet of pixels out of the exhaust while boosting, engine smoke on the start line, a burst of stars on a hit,
//   a dust ring on landing, confetti from an item box, flying bits from the 808 bomb, sparks when karts bump,
//   speed lines at the edge of the screen while you boost, and the screen shaking on the big moments.
// All of it is small squares, so it sits in the chunky pixel look of the game.
//
// TURN THINGS UP OR DOWN HERE (0 = off, 1 = as made, 2 = double):
export const FX = {
  dust: 1, // dust off the road
  sparks: 1, // sparks in corners and when karts bump
  exhaust: 1, // the pixel jet while boosting, the smoke on the start line
  bursts: 1, // hits, landings, item boxes, bombs, the finish
  speedLines: 1, // the streaks at the screen edge while boosting
  shake: 1, // the screen shake
  camKick: 1, // the camera dropping back a little while boosting
  size: 0.6, // how big the squares are (bigger number = chunkier)
};

type RGB = [number, number, number];
type P = { x: number; y: number; h: number; vx: number; vy: number; vh: number; g: number; drag: number; t: number; life: number; size: number; grow: number; col: string; floor: boolean; note?: boolean };
type Ring = { x: number; y: number; h: number; t: number; life: number; from: number; to: number; cols: string[]; size: number };
// what the effects need to know about a kart (the game's own kart has all of these)
export type FxKart = {
  x: number; y: number; a: number; speed: number; boost: number; spin: number; air: number; fall: number; alt: number; tuned?: number;
  roulette: number; finished: boolean; player: boolean; left: boolean; rev: number; stall: number; skin: number; steerVis?: number; born?: number;
};
export type FxThing = { kind: string; x: number; y: number; alt: number; t: number; life: number; vx: number; vy: number; z: number; tune?: boolean };
export type FxWorld = {
  karts: FxKart[];
  me: FxKart;
  things: FxThing[];
  state: string;
  typeAt: (x: number, y: number) => number; // 0 field, 1 road, 2 boost pad, 3 void, 4 jump, 5 flying, 6 painted ground
  groundCol: (x: number, y: number) => RGB; // the colour of the ground picture there
  colourOf: (k: FxKart) => RGB; // the racer's colour
  orangeFire: (k: FxKart) => boolean; // orange exhaust (everyone else: turquoise)
  onIce: (k: FxKart) => boolean;
  fallAt: (k: FxKart) => { p: number; x: number; y: number; h: number }; // where a falling kart is
  splash: number; // how far the bomb's blast reaches
  sea: string; // "water" / "smoke" when the void of this map is the sea
};
type Seen = { spin: number; air: number; boost: number; roulette: number; finished: boolean; acc: number; acc2: number; fall: number; born: number };

const MAX = 520; // never more squares than this at once (phones)
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
const css = (c: RGB, k = 1, add = 0) => `rgb(${Math.min(255, Math.round(c[0] * k + add))},${Math.min(255, Math.round(c[1] * k + add))},${Math.min(255, Math.round(c[2] * k + add))})`;
const TURQ = ["#3cf0e0", "#b4fff6", "#ffffff", "#28b4dc"];
const ORANGE = ["#ffb028", "#ffe23c", "#ffffff", "#ff5a1e"];
const STARS = ["#ffffff", "#ffe23c", "#ff46c8"];
const MUTE = ["#ff5fd2", "#c846ff", "#7a2cff", "#2a0a44", "#ffffff"];
const RAINBOW = ["#ff5fd2", "#5cf6ff", "#b4ff6e", "#ffe23c", "#b77cff", "#ff7a5c"];
const CONFETTI = ["#ff46c8", "#ffe23c", "#3cf0e0", "#ffffff", "#c846ff"];

export class KartFx {
  private ps: P[] = [];
  private rings: Ring[] = []; // rings of light racing outward over the ground
  private seen = new WeakMap<FxKart, Seen>();
  private things = new WeakSet<FxThing>();
  private landed = new WeakSet<FxThing>();
  private bumpCool = 0;
  private shakeAmt = 0;
  private calm = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** how far the picture is pushed this frame (in game pixels) */
  shakeX = 0;
  /** the picture is blown up this much while it shakes, so no empty edge shows */
  shakeRoom = 0;
  /** squares may sit on this fraction of a game pixel (2 = half pixels) */
  fine = 1;
  /** the visitor asked their device for less motion */
  get still() {
    return this.calm;
  }
  shakeY = 0;
  /** 0..1: how hard you're boosting right now (eased), for the speed lines and the camera */
  kick = 0;

  reset() {
    this.ps.length = 0;
    this.rings.length = 0;
    this.seen = new WeakMap();
    this.things = new WeakSet();
    this.shakeAmt = this.shakeX = this.shakeY = this.kick = this.shakeRoom = 0;
  }

  /** shake the screen: 1 = a nudge, 4 = a hit, 8 = a bomb next to you */
  shake(n: number) {
    if (this.calm) return;
    this.shakeAmt = Math.min(9, Math.max(this.shakeAmt, n * FX.shake));
  }

  private add(x: number, y: number, h: number, vx: number, vy: number, vh: number, life: number, size: number, col: string, o: { g?: number; drag?: number; grow?: number; floor?: boolean } = {}) {
    if (this.ps.length >= MAX) this.ps.shift();
    this.ps.push({ x, y, h, vx, vy, vh, g: o.g ?? 0, drag: o.drag ?? 0, t: 0, life, size, grow: o.grow ?? -1, col, floor: o.floor ?? true });
  }

  /** squares flying out in all directions from one spot */
  burst(x: number, y: number, h: number, n: number, cols: string[], speed: number, up: number, life: number, size: number, flat = false) {
    n = Math.round(n * FX.bursts);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * rnd(0.45, 1);
      this.add(x, y, h, Math.cos(a) * s, Math.sin(a) * s, flat ? rnd(0, up) : rnd(up * 0.4, up), life * rnd(0.6, 1), size * rnd(0.7, 1.3), pick(cols), { g: flat ? 40 : 190, drag: flat ? 3.2 : 1.2 });
    }
  }

  /** a music note flying up */
  private note(x: number, y: number, h: number, vx: number, vy: number, vh: number, life: number) {
    this.add(x, y, h, vx, vy, vh, life, 6, pick(RAINBOW), { g: 40, drag: 0.8, floor: false });
    this.ps[this.ps.length - 1].note = true;
  }

  update(dt: number, w: FxWorld) {
    // ---- the squares already flying
    const ps = this.ps;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      p.t += dt;
      if (p.t >= p.life) {
        ps.splice(i, 1);
        continue;
      }
      const d = Math.max(0, 1 - p.drag * dt);
      p.vx *= d;
      p.vy *= d;
      p.vh -= p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.h += p.vh * dt;
      if (p.floor && p.h < 0) {
        p.h = 0;
        p.vh *= -0.35; // a little bounce
      }
    }
    for (let i = this.rings.length - 1; i >= 0; i--) if ((this.rings[i].t += dt) >= this.rings[i].life) this.rings.splice(i, 1);
    // ---- the shake dies away fast; it jumps in whole pixels (chunky, like the rest)
    this.shakeAmt *= Math.pow(0.0009, dt);
    if (this.shakeAmt < 0.35) this.shakeAmt = 0;
    this.shakeX = this.shakeAmt ? Math.round(rnd(-1, 1) * this.shakeAmt) : 0;
    this.shakeY = this.shakeAmt ? Math.round(rnd(-1, 1) * this.shakeAmt * 0.7) : 0;
    this.shakeRoom = this.shakeAmt * 0.0056;
    const me = w.me;
    const boosting = !!me && me.boost > 0 && me.fall <= 0 && (w.state === "race" || w.state === "done");
    this.kick += ((boosting ? 1 : 0) - this.kick) * Math.min(1, (boosting ? 9 : 3.5) * dt);
    if (this.kick < 0.01) this.kick = 0;
    if (this.bumpCool > 0) this.bumpCool -= dt;
    if (w.state === "title") return;

    const near = (x: number, y: number, r: number) => !!me && Math.abs(x - me.x) < r && Math.abs(y - me.y) < r;
    for (const k of w.karts) {
      if (k.left) continue;
      let s = this.seen.get(k);
      if (!s) {
        // first time this kart is seen: remember how it is, fire nothing
        this.seen.set(k, { spin: k.spin, air: k.air, boost: k.boost, roulette: k.roulette, finished: k.finished, acc: 0, acc2: 0, fall: k.fall, born: k.born ?? 0 });
        continue;
      }
      const close = k === me || near(k.x, k.y, 520);
      const cx = Math.cos(k.a), cy = Math.sin(k.a);
      const bx = k.x - cx * 9, by = k.y - cy * 9; // the back of the kart
      const sx = -cy, sy = cx; // sideways
      const h0 = k.alt;
      const grounded = k.air <= 0 && k.alt <= 1 && k.fall <= 0;
      const fire = w.orangeFire(k) ? ORANGE : TURQ;

      // ---- THE BIG MOMENTS (something just changed)
      if (k.fall <= 0) {
        if (k.spin > 0 && s.spin <= 0) {
          // HIT: a burst of stars, and the screen shakes (a lot if it's you, a little if it's close)
          if (close) this.burst(k.x, k.y, h0 + 8, 20, [...STARS, css(w.colourOf(k))], 95, 120, 0.7, 2.6);
          if (k === me) this.shake(5);
          else if (near(k.x, k.y, 130)) this.shake(1.6);
        }
        if (k.air <= 0 && s.air > 0 && k.alt <= 6) {
          // LANDING: a ring of dust flat on the ground
          if (close) this.burst(k.x, k.y, h0 + 0.5, 16, [css(w.groundCol(k.x, k.y), 1.25, 40), "#ffffff"], 85, 14, 0.5, 2.8, true);
          if (k === me) this.shake(2.6);
        }
        if (k.air > 0 && s.air <= 0 && close) this.burst(bx, by, h0 + 3, 10, fire, 60, 70, 0.45, 2.2); // TAKE-OFF
        if (k.boost > s.boost + 0.4) {
          // A BOOST KICKS IN: a pop of light out of the back
          if (close) this.burst(bx, by, h0 + 5, 14, fire, 110, 60, 0.4, 2.6);
          if (k === me) this.shake(1.6);
        }
        if (k.roulette > 0 && s.roulette <= 0 && close) this.burst(k.x, k.y, h0 + 10, 18, CONFETTI, 70, 150, 0.8, 2.2); // ITEM BOX
        if (k.finished && !s.finished && close) this.burst(k.x, k.y, h0 + 12, k === me ? 60 : 24, CONFETTI, 130, 220, 1.5, 2.8); // THE FINISH
      }
      if (k.fall > 0 && s.fall <= 0 && close) {
        // OVER THE EDGE: bits of road break off; on the sea a big splash (or a puff of smoke)
        if (w.sea) {
          const cols = w.sea === "water" ? ["#ffffff", "#b4f0ff", "#46b4ff", "#1e64dc"] : ["#dcd2e6", "#a096b4", "#ffffff"];
          this.burst(k.x + cx * 14, k.y + cy * 14, 0, 46, cols, 62, 190, 1, 3.4);
          this.burst(k.x + cx * 14, k.y + cy * 14, 0, 22, cols, 120, 24, 0.7, 3, true);
        } else for (let i = 0; i < Math.round(16 * FX.bursts); i++) this.add(k.x + sx * rnd(-9, 9), k.y + sy * rnd(-9, 9), 0, cx * rnd(20, 90) + sx * rnd(-40, 40), cy * rnd(20, 90) + sy * rnd(-40, 40), rnd(10, 60), rnd(0.7, 1.2), rnd(2, 4), pick([css(w.colourOf(k)), "#ff46c8", "#48143a", "#ffffff"]), { g: 170, floor: false });
        if (k === me) this.shake(2);
      }
      if (k.fall > 0.9 && close) {
        // FALLING: a trail of light in the racer's colour is left behind in the air
        const f = w.fallAt(k);
        s.acc += 70 * FX.exhaust * dt;
        while (s.acc >= 1) {
          s.acc--;
          this.add(f.x + rnd(-5, 5), f.y + rnd(-5, 5), f.h + rnd(2, 14), rnd(-8, 8), rnd(-8, 8), rnd(6, 26), rnd(0.4, 0.8), rnd(1.6, 3), pick([css(w.colourOf(k)), css(w.colourOf(k), 1, 90), "#ffffff"]), { drag: 1, floor: false });
        }
      }
      if ((k.born ?? 0) <= 0 && s.born > 0 && k.fall <= 0) {
        // PUT BACK: touches down in a ring of light
        if (close) this.burst(k.x, k.y, 0.5, 22, [css(w.colourOf(k), 1, 60), "#ffffff"], 95, 16, 0.55, 2.8, true);
        if (k === me) this.shake(2.2);
      }
      if ((k.tuned ?? 0) > 0 && close) {
        // AUTOTUNED: notes keep flying off it, and little squares in every colour
        const n = k.tuned! / 1.7;
        if (Math.random() < 22 * dt * FX.bursts * n) this.note(k.x + rnd(-8, 8), k.y + rnd(-8, 8), h0 + rnd(8, 20), rnd(-30, 30), rnd(-30, 30), rnd(40, 90), 0.9);
        if (Math.random() < 60 * dt * FX.bursts * n) this.add(k.x + rnd(-8, 8), k.y + rnd(-8, 8), h0 + rnd(0, 18), rnd(-20, 20), rnd(-20, 20), rnd(20, 60), rnd(0.3, 0.6), rnd(1.4, 2.6), pick(RAINBOW), { drag: 1, floor: false });
      }
      s.fall = k.fall;
      s.born = k.born ?? 0;
      s.spin = k.spin;
      s.air = k.air;
      s.boost = k.boost;
      s.roulette = k.roulette;
      s.finished = k.finished;
      if (!close || k.fall > 0) continue;

      // ---- THE STEADY STUFF (a few squares every frame while it's happening)
      const sp = Math.abs(k.speed);
      if (w.state === "count") {
        // on the start line: grey puffs while revving
        if (k.rev >= 0) {
          s.acc += 16 * FX.exhaust * dt;
          while (s.acc >= 1) {
            s.acc--;
            this.add(bx + sx * rnd(-4, 4), by + sy * rnd(-4, 4), 4, -cx * rnd(20, 50), -cy * rnd(20, 50), rnd(10, 28), rnd(0.35, 0.6), rnd(2, 3.4), pick(["#b4aabe", "#8c829a", "#dcd2e6"]), { drag: 2.5, grow: 0.6, floor: false });
          }
        }
        continue;
      }
      if (k.stall > 0) {
        // the engine choked: dark smoke
        s.acc += 30 * FX.exhaust * dt;
        while (s.acc >= 1) {
          s.acc--;
          this.add(bx + sx * rnd(-3, 3), by + sy * rnd(-3, 3), 6, rnd(-10, 10), rnd(-10, 10), rnd(18, 40), rnd(0.5, 0.8), rnd(2.4, 4), pick(["#2a2030", "#463a50", "#14101a"]), { drag: 1.5, grow: 0.8, floor: false });
        }
      }
      if (k.boost > 0) {
        // BOOSTING: a jet of pixels out of the exhaust
        s.acc += (k === me ? 110 : 55) * FX.exhaust * dt;
        while (s.acc >= 1) {
          s.acc--;
          const back = rnd(70, 150);
          this.add(bx + sx * rnd(-4.5, 4.5), by + sy * rnd(-4.5, 4.5), h0 + rnd(3, 7), k.speed * cx * 0.35 - cx * back + sx * rnd(-18, 18), k.speed * cy * 0.35 - cy * back + sy * rnd(-18, 18), rnd(-6, 22), rnd(0.18, 0.36), rnd(1.6, 3.2), pick(fire), { drag: 2, floor: false });
        }
      }
      if (!grounded) continue;
      const type = w.typeAt(k.x, k.y);
      if ((type === 0 || type === 6) && sp > 45) {
        // OFF THE ROAD: dust in the colour of the ground, more of it the faster you go
        s.acc2 += Math.min(70, 14 + sp * 0.4) * FX.dust * dt;
        const g = w.groundCol(k.x, k.y);
        while (s.acc2 >= 1) {
          s.acc2--;
          // (it sprays out to both sides from the back wheels, so you see it next to the kart and it never covers the kart)
          const side = Math.random() < 0.5 ? -1 : 1;
          this.add(k.x - cx * 5 + sx * side * rnd(8, 11), k.y - cy * 5 + sy * side * rnd(8, 11), 0.5, k.speed * cx * 0.45 + sx * side * rnd(18, 60), k.speed * cy * 0.45 + sy * side * rnd(18, 60), rnd(12, 34), rnd(0.35, 0.7), rnd(2, 4.2), css(g, rnd(1.3, 1.8), rnd(45, 90)), { g: 70, drag: 2.2, grow: 0.5 });
        }
      } else if (type !== 0 && type !== 6) {
        const turn = Math.abs(k.steerVis ?? 0);
        const ice = w.onIce(k);
        if ((turn > 0.6 && sp > 150) || (ice && turn > 0.35 && sp > 90)) {
          // A HARD CORNER: sparks off the outside back wheel (on ice: ice chips)
          s.acc2 += (ice ? 34 : 26) * FX.sparks * dt;
          const out = (k.steerVis ?? 0) > 0 ? -6 : 6;
          while (s.acc2 >= 1) {
            s.acc2--;
            this.add(bx + sx * out, by + sy * out, 0.5, k.speed * cx * 0.3 + sx * out * rnd(3, 9), k.speed * cy * 0.3 + sy * out * rnd(3, 9), rnd(20, 60), rnd(0.18, 0.34), rnd(1, 1.8), ice ? pick(["#ffffff", "#c8e6ff", "#8cc8ff"]) : pick(["#ffffff", "#ffe23c", "#ff46c8"]), { g: 220, drag: 1 });
          }
        }
      }
    }

    // ---- karts bumping: a few sparks where they touch
    if (this.bumpCool <= 0)
      for (let i = 0; i < w.karts.length; i++)
        for (let j = i + 1; j < w.karts.length; j++) {
          const a = w.karts[i], b = w.karts[j];
          if (a.left || b.left || a.fall > 0 || b.fall > 0 || Math.abs(a.alt - b.alt) > 20) continue;
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d > 15.6 || Math.abs(a.speed - b.speed) + Math.abs(Math.sin(a.a - b.a)) * 120 < 30) continue;
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          if (!near(mx, my, 400)) continue;
          this.burst(mx, my, a.alt + 6, Math.round(7 * FX.sparks), ["#ffffff", "#ffe23c"], 80, 90, 0.3, 1.5);
          if (a === me || b === me) this.shake(1.3);
          this.bumpCool = 0.22;
        }

    // ---- the things on the road
    for (const t of w.things) {
      if (t.kind === "bomb" && near(t.x, t.y, 500) && Math.random() < 40 * dt * FX.exhaust)
        this.add(t.x, t.y, t.alt + t.z + 4, rnd(-12, 12), rnd(-12, 12), rnd(8, 26), 0.35, rnd(1.6, 2.6), pick(["#ffb028", "#ffe23c", "#5a4660"]), { drag: 2, floor: false }); // the fuse trail
      if (t.kind === "mute") {
        // THE MUTE SPELL: a purple puff as it leaves the car, a trail behind every eye, a splash of ink where it lands
        if (!(t.t >= 0)) continue;
        const h = t.alt + t.z;
        if (!this.things.has(t)) {
          this.things.add(t);
          this.burst(t.x, t.y, h, 9, MUTE, 70, 80, 0.5, 2.6);
        }
        if (near(t.x, t.y, 700)) for (let i = 0; i < 2; i++) this.add(t.x + rnd(-3, 3), t.y + rnd(-3, 3), h + rnd(-3, 3), rnd(-8, 8), rnd(-8, 8), rnd(-6, 14), rnd(0.35, 0.6), rnd(1.8, 3.4), pick(MUTE), { drag: 1.5, floor: false });
        if (t.t > t.life - dt * 1.6 && !this.landed.has(t)) {
          this.landed.add(t);
          this.burst(t.x, t.y, h, 22, MUTE, 120, 120, 0.6, 3);
          this.rings.push({ x: t.x, y: t.y, h: h - 6, t: 0, life: 0.35, from: 4, to: 30, cols: ["#ff5fd2", "#7a2cff", "#ffffff"], size: 3.4 });
          if (Math.hypot(t.x - me.x, t.y - me.y) < 14) this.shake(3.5);
        }
        continue;
      }
      if (this.things.has(t)) continue;
      if (t.kind === "boom" && t.tune) {
        this.things.add(t);
        // AUTOTUNE HITS: three rings of colour, notes and sparks everywhere, a big shake
        for (let i = 0; i < 3; i++) this.rings.push({ x: t.x, y: t.y, h: t.alt + 2 + i * 7, t: -i * 0.09, life: 0.55, from: 6, to: 78 - i * 12, cols: [RAINBOW[i * 2], "#ffffff", RAINBOW[i * 2 + 1]], size: 4.4 });
        this.burst(t.x, t.y, t.alt + 10, 54, RAINBOW, 150, 210, 0.95, 3);
        for (let i = 0; i < Math.round(14 * FX.bursts); i++) {
          const a = (i / 14) * Math.PI * 2;
          this.note(t.x, t.y, t.alt + 12, Math.cos(a) * 70, Math.sin(a) * 70, rnd(70, 150), rnd(0.8, 1.3));
        }
        if (me) this.shake(8 * Math.max(0, 1 - Math.hypot(t.x - me.x, t.y - me.y) / 300));
      } else if (t.kind === "boom") {
        this.things.add(t);
        // (the ring shows how far the blast reaches)
        this.rings.push({ x: t.x, y: t.y, h: t.alt + 1, t: 0, life: 0.38, from: 10, to: w.splash, cols: ["#ffffff", "#ffe23c", "#ff9628"], size: 6 });
        this.rings.push({ x: t.x, y: t.y, h: t.alt + 1, t: -0.07, life: 0.45, from: 6, to: w.splash * 0.8, cols: ["#ff5a1e", "#ffb028"], size: 4 });
        // THE 808 BOMB GOES OFF: bits fly, smoke rises, and the nearer you are the harder the screen shakes
        this.burst(t.x, t.y, t.alt + 6, 52, ["#ffb028", "#ffe23c", "#ffffff", "#ff5a1e", "#2a2030"], 230, 240, 1, 3.6);
        for (let i = 0; i < Math.round(10 * FX.bursts); i++) this.add(t.x + rnd(-14, 14), t.y + rnd(-14, 14), t.alt + rnd(4, 14), rnd(-14, 14), rnd(-14, 14), rnd(20, 50), rnd(0.7, 1.2), rnd(4, 7), pick(["#2a2030", "#463a50", "#5a4660"]), { drag: 1.2, grow: 0.7, floor: false });
        if (me) this.shake(8 * Math.max(0, 1 - Math.hypot(t.x - me.x, t.y - me.y) / 420));
      } else if (t.kind === "wave") {
        this.things.add(t);
        // THE BASS DROP: a ring of pink racing outward along the ground
        const n = Math.round(34 * FX.bursts);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          this.add(t.x, t.y, t.alt + 1, Math.cos(a) * 300, Math.sin(a) * 300, 0, 0.5, 3.4, i % 2 ? "#ff46c8" : "#c846ff", { floor: false });
        }
        if (me) this.shake(5 * Math.max(0, 1 - Math.hypot(t.x - me.x, t.y - me.y) / 260));
      }
    }
  }

  /** the squares, drawn into the race picture. at(x, y, h) says where a spot in the world is on screen (null = not in view) */
  draw(b: CanvasRenderingContext2D, at: (x: number, y: number, h: number) => { px: number; py: number; sc: number } | null) {
    for (const r of this.rings) {
      if (r.t < 0) continue;
      const f = r.t / r.life, rad = r.from + (r.to - r.from) * (1 - (1 - f) * (1 - f)), n = 72;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, q = at(r.x + Math.cos(a) * rad, r.y + Math.sin(a) * rad, r.h);
        if (!q) continue;
        const s = Math.max(0.7, Math.min(9, r.size * (1 - f * 0.8) * q.sc * 0.62));
        b.fillStyle = r.cols[i % r.cols.length];
        b.globalAlpha = 1 - f * f;
        b.fillRect(Math.round((q.px - s / 2) * this.fine) / this.fine, Math.round((q.py - s / 2) * this.fine) / this.fine, s, s);
      }
      b.globalAlpha = 1;
    }
    for (const p of this.ps) {
      const q = at(p.x, p.y, p.h);
      if (!q) continue;
      const f = p.t / p.life;
      // most squares shrink away; smoke and dust (grow > 0) swell a little, then thin out
      const size = p.grow > 0 ? p.size * (1 + p.grow * f) * (f > 0.6 ? 1 - (f - 0.6) / 0.4 * 0.7 : 1) : p.size * (1 - f * 0.75);
      // (kept small even right in front of the camera: a few chunky pixels, never a block that hides your kart)
      const s = Math.max(1, Math.min(p.grow > 0 ? 8 : 5, Math.round(size * q.sc * FX.size)));
      b.fillStyle = p.col;
      if (p.note) {
        // a note: head, stem and flag
        const u = Math.max(0.5, Math.min(2.4, q.sc * 0.55)) * (f > 0.7 ? 1 - (f - 0.7) * 2 : 1), x = q.px + Math.sin(p.t * 9 + p.life * 20) * 2, y = q.py;
        b.fillStyle = "#12041c";
        b.fillRect(x - u * 1.5, y - u * 0.5, u * 4, u * 3);
        b.fillRect(x + u * 0.6, y - u * 5.5, u * 2.9, u * 6);
        b.fillStyle = p.col;
        b.fillRect(x - u, y, u * 3, u * 2);
        b.fillRect(x + u * 1.1, y - u * 5, u * 0.9, u * 5.4);
        b.fillRect(x + u * 1.1, y - u * 5, u * 1.9, u * 1.4);
        continue;
      }
      const n = this.fine;
      b.fillRect(Math.round((q.px - s / 2) * n) / n, Math.round((q.py - s / 2) * n) / n, s, s);
    }
  }

  /** speed lines at the edge of the screen while you boost (drawn into the race picture, W x H pixels) */
  drawSpeedLines(b: CanvasRenderingContext2D, W: number, H: number, now: number, orange: boolean) {
    const k = this.kick * FX.speedLines;
    if (k < 0.05) return;
    const cx = W / 2, cy = H * 0.52;
    const tick = Math.floor(now / 45);
    const n = Math.round(22 * k);
    for (let i = 0; i < n; i++) {
      // each streak lives for a few frames at a made-up angle, then jumps somewhere else
      const seed = Math.sin((i + 1) * 91.7 + Math.floor((tick + i * 3) / 4) * 13.3) * 43758.5;
      const r = seed - Math.floor(seed);
      const a = r * Math.PI * 2;
      const ph = ((tick + i * 3) % 4) / 4;
      const dx = Math.cos(a), dy = Math.sin(a) * 0.62;
      const r0 = (0.5 + 0.2 * ((r * 7) % 1) + ph * 0.18) * W * 0.62, len = (10 + 22 * ((r * 13) % 1)) * k;
      b.fillStyle = i % 3 === 0 ? (orange ? "rgba(255,226,60,0.75)" : "rgba(180,255,246,0.75)") : "rgba(255,255,255,0.6)";
      // drawn as a row of little blocks, so it stays pixelly at any angle
      for (let s = 0; s < len; s += 2) {
        const x = Math.round(cx + dx * (r0 + s)), y = Math.round(cy + dy * (r0 + s));
        if (x < 0 || y < 0 || x >= W || y >= H) break;
        b.fillRect(x, y, 2, 1);
      }
    }
  }
}
