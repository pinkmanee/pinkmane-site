// PINK TREASURE: pilot PINKMANE's submarine, grab treasure off the sea floor with the claw, sell it at the boat, upgrade, go deeper.
// Everything is drawn here in code (no picture files). startTreasure(box, { font, music }) fills the box with the game.
//   LEFT of the island  = THE REEF   (bright, easier)
//   RIGHT of the island = THE TRENCH (dark, deep, richer)
//   THE ISLAND in the middle = PUFF's shop: upgrades, and trades for the weed leaves you find.
/* eslint-disable */
export function startTreasure(root, opts = {}) {
  const FONT = opts.font || "monospace";
  root.innerHTML = `
<style>
  .pt { position: absolute; inset: 0; overflow: hidden; background: #12041c; font-family: ${FONT}; color: #fff; touch-action: none; user-select: none; -webkit-user-select: none; }
  .pt canvas { position: absolute; inset: 0; width: 100%; height: 100%; image-rendering: pixelated; }
  .pt .hid { display: none !important; }
  .pt-shop { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(560px, 94%); max-height: 92%; overflow-y: auto; box-sizing: border-box; padding: 16px; background: linear-gradient(160deg, rgba(42, 8, 52, 0.97), rgba(10, 4, 20, 0.97)); border: 3px solid #ff46c8; box-shadow: 0 0 40px rgba(255, 70, 200, 0.5); z-index: 5; }
  .pt-shop h2 { margin: 0 0 4px; font-size: 16px; letter-spacing: 2px; color: #ff8ce0; text-shadow: 0 0 10px #ff46c8; }
  .pt-shop .cash { font-size: 13px; color: #ffd84a; margin-bottom: 10px; }
  .pt-up { display: grid; grid-template-columns: 1fr auto; gap: 4px 10px; align-items: center; padding: 8px 0; border-top: 1px solid rgba(255, 70, 200, 0.25); }
  .pt-up b { font-size: 11px; letter-spacing: 1px; } .pt-up span { font-size: 9px; line-height: 1.5; color: rgba(255, 230, 247, 0.75); grid-column: 1; }
  .pt-up .pips { font-size: 10px; color: #3ce8f0; letter-spacing: 2px; }
  .pt-up button, .pt-go, .pt-btn { font-family: ${FONT}; font-size: 10px; padding: 9px 10px; border: none; background: #ffd84a; color: #12041c; cursor: pointer; grid-row: span 2; }
  .pt-up button:disabled { background: #4a3a52; color: #a79; cursor: default; }
  .pt-keeper { display: flex; gap: 12px; align-items: flex-end; margin-bottom: 10px; }
  .pt-keeper canvas { position: static; width: 112px; height: 112px; flex: none; image-rendering: auto; }
  .pt-say { position: relative; flex: 1; background: #fff; color: #12041c; font-size: 10px; line-height: 1.7; padding: 10px 12px; border-radius: 12px; margin-bottom: 26px; }
  .pt-say::after { content: ""; position: absolute; left: -12px; bottom: 10px; border: 7px solid transparent; border-right-color: #fff; }
  .pt-sec { margin: 12px 0 2px; font-size: 10px; letter-spacing: 2px; color: #3ce8f0; }
  .pt-go { display: block; width: 100%; margin-top: 12px; background: #ff46c8; font-size: 13px; padding: 12px; }
  .pt-stick { position: absolute; left: 20px; bottom: 26px; width: 128px; height: 128px; border-radius: 50%; background: rgba(10, 4, 20, 0.35); border: 2px solid rgba(255, 70, 200, 0.7); z-index: 3; }
  .pt-knob { position: absolute; left: 50%; top: 50%; width: 54px; height: 54px; margin: -27px 0 0 -27px; border-radius: 50%; background: rgba(255, 70, 200, 0.8); border: 2px solid #fff; pointer-events: none; }
  .pt-claw { position: absolute; right: 22px; bottom: 34px; width: 104px; height: 104px; border-radius: 50%; font-family: ${FONT}; font-size: 11px; color: #12041c; background: #ffd84a; border: 3px solid #fff; z-index: 3; }
  .pt-top { position: absolute; right: 10px; top: 10px; display: flex; gap: 6px; z-index: 4; }
  .pt-btn { background: rgba(10, 4, 20, 0.75); color: #fff; border: 2px solid #ff46c8; padding: 7px 9px; }
  .pt.touch .pt-shopbtn { bottom: auto; top: 160px; }
  .pt-shopbtn { position: absolute; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 4; background: #ffd84a; color: #12041c; border: 3px solid #fff; font-size: 12px; padding: 12px 16px; }
</style>
<div class="pt">
  <canvas></canvas>
  <div class="pt-top"><button class="pt-btn hid" data-a="bubble">🫧 0</button><button class="pt-btn" data-a="music">♪ OFF</button><button class="pt-btn" data-a="help">?</button></div>
  <button class="pt-btn pt-shopbtn hid" data-a="shop">🏝 PUFF'S SHOP</button>
  <div class="pt-stick hid"><div class="pt-knob"></div></div>
  <button class="pt-claw hid" data-a="claw">CLAW</button>
  <div class="pt-shop hid"></div>
</div>`;
  const box = root.querySelector(".pt"), C = box.querySelector("canvas"), g = C.getContext("2d");
  const $ = (s) => box.querySelector(s);
  const offs = []; let dead = false;
  const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); };

  // ------------------------------------------------------------ the sea
  const WORLD = 2800, WATER = 0;
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function floorY(x) {
    const d = Math.abs(x);
    const near = 240 + Math.min(d, 300) * 0.22;
    if (x < 0) return near + 720 * sm(250, 2500, d) + 55 * Math.sin(d / 90) + 30 * Math.sin(d / 37 + 1) + 150 * Math.pow(Math.max(0, Math.sin(d / 400 - 0.6)), 6);   // the reef: a long slope with pits
    return near + 260 * sm(250, 800, d) + 480 * sm(950, 1120, d) + 560 * sm(1750, 1900, d) + 45 * Math.sin(d / 70) + 26 * Math.sin(d / 23 + 2);                      // the trench: two big cliffs
  }
  // a random generator that always gives the same sea
  let seed = 20261129; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  // ------------------------------------------------------------ treasure. w = how heavy (the claw needs strength w - 1)
  const KINDS = {
    coin: { v: 25, w: 1, name: "COIN" }, pearl: { v: 70, w: 1, name: "PEARL" }, disc: { v: 180, w: 2, name: "GOLD RECORD" },
    chest: { v: 450, w: 3, name: "CHEST" }, crown: { v: 950, w: 3, name: "CROWN" }, relic: { v: 6000, w: 4, name: "RELIC" },
    leaf: { v: 0, w: 1, name: "WEED LEAF" },   // not sold for money: PUFF trades for them
  };
  const loot = [];
  for (let x = -WORLD + 120; x < WORLD - 120; x += 55 + rnd() * 75) {
    if (Math.abs(x) < 170) continue;
    const y = floorY(x), r = rnd();
    const kind = y < 420 ? (r < 0.8 ? "coin" : "pearl") : y < 700 ? (r < 0.45 ? "coin" : r < 0.8 ? "pearl" : "disc") : y < 1050 ? (r < 0.3 ? "pearl" : r < 0.72 ? "disc" : "chest") : (r < 0.35 ? "disc" : r < 0.75 ? "chest" : "crown");
    loot.push({ x, kind: rnd() < 0.16 ? "leaf" : kind, gone: 0, ph: rnd() * 6 });
  }
  loot.push({ x: -2560, kind: "relic", gone: 0, ph: 0 }, { x: 2590, kind: "relic", gone: 0, ph: 1 });
  for (const t of loot) t.y = floorY(t.x) - 8;

  // ------------------------------------------------------------ sea creatures (touch one: lose a heart)
  const foes = [];
  for (let i = 0; i < 16; i++) { const x = (rnd() * 2 - 1) * 2300, top = 130, bot = Math.min(520, floorY(x) - 60); if (Math.abs(x) > 260 && bot > top + 40) foes.push({ type: "jelly", x, y: top + rnd() * (bot - top), y0: 0, ph: rnd() * 6, r: 13 }); }
  for (let i = 0; i < 12; i++) { const x = (rnd() * 2 - 1) * 2400, fy = floorY(x); if (Math.abs(x) > 500 && fy > 560) foes.push({ type: "shark", x, y: 420 + rnd() * Math.min(520, fy - 520), x0: x, dir: rnd() < 0.5 ? 1 : -1, ph: rnd() * 6, r: 18 }); }
  for (let i = 0; i < 9; i++) { const x = 1150 + rnd() * 1500, fy = floorY(x); foes.push({ type: "angler", x, y: fy - 90 - rnd() * 260, x0: x, y0: 0, ph: rnd() * 6, r: 16 }); }
  for (let i = 0; i < 12; i++) { const x = (i < 4 ? -1 : 1) * (1300 + rnd() * 1300), fy = floorY(x); foes.push({ type: "mine", x, y: fy - 50 - rnd() * 200, ph: rnd() * 6, r: 13, gone: 0 }); }
  for (const f of foes) { f.y0 = f.y; }

  // ------------------------------------------------------------ the sub, the upgrades, the save
  const UP = [
    { id: "air", name: "AIR TANK", tip: "more seconds of air", base: 90, val: (l) => 55 + l * 30, show: (v) => v + " s" },
    { id: "bat", name: "BATTERY", tip: "the engine and the light run longer", base: 90, val: (l) => 90 + l * 50, show: (v) => v + "" },
    { id: "hull", name: "HULL PLATING", tip: "how deep you can go before it cracks", base: 140, val: (l) => [380, 620, 900, 1250, 1600, 2000][l], show: (v) => v + " m" },
    { id: "eng", name: "PROPELLER", tip: "faster", base: 110, val: (l) => 125 + l * 24, show: (v) => v + "" },
    { id: "light", name: "SPOTLIGHT", tip: "see further in the dark", base: 120, val: (l) => 62 + l * 46, show: (v) => v + "" },
    { id: "cable", name: "CABLE", tip: "the claw reaches further down", base: 80, val: (l) => 80 + l * 38, show: (v) => v + "" },
    { id: "claw", name: "CLAW GRIP", tip: "lifts heavier treasure (records, chests, crowns, the relic)", base: 160, val: (l) => l, show: (v) => ["COINS + PEARLS", "+ RECORDS", "+ CHESTS + CROWNS", "+ THE RELIC", "MAX", "MAX"][v] },
    { id: "cargo", name: "CARGO HOLD", tip: "carry more treasure per trip", base: 130, val: (l) => 1 + l, show: (v) => v + "" },
  ];
  const MAXL = { air: 5, bat: 5, hull: 5, eng: 5, light: 5, cable: 5, claw: 3, cargo: 4 };
  const cost = (u, l) => Math.round((u.base * Math.pow(l + 1, 1.7)) / 10) * 10;
  const S = { money: 0, total: 0, best: 0, relics: 0, lv: {}, seen: false, leaves: 0, bubbles: 0, hearts: 3 };
  for (const u of UP) S.lv[u.id] = 0;
  try { const o = JSON.parse(localStorage.getItem("pink-treasure") || "null"); if (o && o.lv) { S.money = +o.money || 0; S.total = +o.total || 0; S.best = +o.best || 0; S.relics = +o.relics || 0; S.seen = !!o.seen; S.leaves = Math.max(0, o.leaves | 0); S.bubbles = Math.max(0, o.bubbles | 0); S.hearts = Math.max(3, Math.min(5, o.hearts | 0 || 3)); for (const u of UP) S.lv[u.id] = Math.max(0, Math.min(MAXL[u.id], o.lv[u.id] | 0)); } } catch {}
  const save = () => { try { localStorage.setItem("pink-treasure", JSON.stringify(S)); } catch {} };
  const stat = (id) => UP.find((u) => u.id === id).val(S.lv[id]);

  // THE BOAT sails: while the sub is attached, LEFT / RIGHT move the boat. SPACE (or DOWN) drops the sub.
  // THE ISLAND floats in the middle of the sea (x = 0). Park the boat next to it and press E: that's PUFF's shop.
  const boat = { x: 120 };
  const atIsland = () => Math.abs(boat.x) < 210;
  let freeT = 0;   // just dropped: the boat's hook leaves you alone for a moment
  const sub = { x: 120, y: 6, vx: 0, vy: 0, face: 1, air: 0, bat: 0, hearts: 3, cargo: [], hurt: 0, docked: true, prop: 0, crack: 0, choke: 0 };
  const claw = { st: 0, len: 0, grab: null, open: 1 };   // st: 0 in, 1 going down, 2 closing, 3 coming up
  sub.air = stat("air"); sub.bat = stat("bat"); sub.hearts = S.hearts;
  let keeperSay = "", keeperT = 0, redK = 0;
  let shopOpen = false, msg = "", msgT = 0, tripValue = 0, time = 0, shake = 0, helpT = S.seen ? 0 : 30;
  const say = (t, s = 2.6) => { if (msg === t && msgT > 0.5) return; msg = t; msgT = s; };
  const bubbles = [], pops = [];

  // ------------------------------------------------------------ sound (little beeps) and your music, muffled under water
  let actx = null, music = null, musicOn = false, lp = null;
  function beep(f, d = 0.08, type = "square", v = 0.05, slide = 0) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), a = actx.createGain(); o.type = type; o.frequency.value = f; if (slide) o.frequency.linearRampToValueAtTime(f + slide, actx.currentTime + d);
      a.gain.value = v; a.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d); o.connect(a); a.connect(actx.destination); o.start(); o.stop(actx.currentTime + d);
    } catch {}
  }
  function toggleMusic() {
    if (!opts.music) return;
    musicOn = !musicOn; $("[data-a=music]").textContent = musicOn ? "♪ ON" : "♪ OFF";
    try {
      if (!music) { music = new Audio(opts.music); music.loop = true; music.volume = 0.5; actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const src = actx.createMediaElementSource(music); lp = actx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 18000; src.connect(lp); lp.connect(actx.destination); }
      if (musicOn) { actx.resume(); music.play().catch(() => {}); } else music.pause();
    } catch {}
  }
  if (!opts.music) $("[data-a=music]").classList.add("hid");

  // ------------------------------------------------------------ controls
  const keys = {}, joy = { x: 0, y: 0, id: null };
  const fire = () => { if (shopOpen) return; if (sub.docked) { sub.docked = false; freeT = 1.2; sub.y = 64; sub.vy = 80; beep(220, 0.1, "sine", 0.05, -80); return; } if (claw.st === 0) { claw.st = 1; claw.len = 0; claw.grab = null; beep(300, 0.12, "sawtooth", 0.04, -120); } };
  on(window, "keydown", (e) => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    keys[e.code] = true;
    if (e.code === "Space") { e.preventDefault(); if (!e.repeat) fire(); }
    if ((e.code === "KeyE" || e.code === "Enter") && !e.repeat) { if (shopOpen) openShop(false); else if (sub.docked) openShop(true); }
    if (e.code === "Escape") openShop(false);
    if (e.code === "KeyM" && !e.repeat) toggleMusic();
    if (e.code === "KeyQ" && !e.repeat) useBubble();
    if (e.code.startsWith("Arrow")) e.preventDefault();
  });
  on(window, "keyup", (e) => { keys[e.code] = false; });
  on(window, "blur", () => { for (const k in keys) keys[k] = false; });
  on(box, "click", (e) => {
    const a = e.target.closest && e.target.closest("[data-a]"); if (!a) return;
    const k = a.dataset.a;
    if (k === "music") toggleMusic(); if (k === "help") helpT = helpT > 0 ? 0 : 12; if (k === "shop") openShop(true); if (k === "close") openShop(false);
    if (k === "buy") buy(a.dataset.id);
    if (k === "trade") trade(a.dataset.id);
    if (k === "bubble") useBubble();
  });
  { // phone: a stick and a CLAW button
    const st = $(".pt-stick"), kn = $(".pt-knob"), cb = $(".pt-claw");
    const touch = () => { st.classList.remove("hid"); cb.classList.remove("hid"); box.classList.add("touch"); };
    if (typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches) touch();
    on(window, "touchstart", touch, { passive: true });
    const mv = (e) => { const r = st.getBoundingClientRect(), R = r.width / 2; let dx = (e.clientX - r.left - R) / R, dy = (e.clientY - r.top - R) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } joy.x = Math.abs(dx) < 0.15 ? 0 : dx; joy.y = Math.abs(dy) < 0.15 ? 0 : dy; kn.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`; };
    const end = (e) => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; kn.style.transform = ""; };
    on(st, "pointerdown", (e) => { joy.id = e.pointerId; try { st.setPointerCapture(e.pointerId); } catch {} mv(e); e.preventDefault(); });
    on(st, "pointermove", (e) => { if (e.pointerId === joy.id) mv(e); });
    on(st, "pointerup", end); on(st, "pointercancel", end);
    on(cb, "pointerdown", (e) => { fire(); e.preventDefault(); });
  }

  // ------------------------------------------------------------ the shop (at the boat)
  function useBubble() {
    if (S.bubbles <= 0 || sub.docked || shopOpen) return;
    S.bubbles--; sub.air = stat("air"); save(); beep(500, 0.25, "sine", 0.06, 500); pops.push({ x: sub.x, y: sub.y - 20, t: 1.4, s: "AIR!" });
    for (let i = 0; i < 20; i++) bubbles.push({ x: sub.x, y: sub.y, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 80, r: 2 + Math.random() * 4, t: 1.5 });
  }
  function openShop(open) {
    if (open && !(sub.docked && atIsland())) return;
    shopOpen = open; $(".pt-shop").classList.toggle("hid", !open);
    if (open) { keeperSay = S.total ? pick(["BACK AGAIN? THE SEA PROVIDES, MY FRIEND.", "YOOO. WHAT DID YOU DRAG UP THIS TIME?", "WELCOME TO THE ISLAND. EVERYTHING'S LEGAL OUT HERE. PROBABLY."]) : "NEW FACE! I'M PUFF. I SELL SUB PARTS AND I TRADE FOR LEAVES. DON'T ASK."; drawShop(); }
  }
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  // PUFF, the shopkeeper: a very relaxed pufferfish in a bucket hat
  function puff(c, t) {
    const x = c.getContext("2d"), W = c.width; x.clearRect(0, 0, W, W); x.save(); x.scale(W / 120, W / 120);
    const bob = Math.sin(t * 2) * 2, pf = 1 + Math.sin(t * 1.3) * 0.03;
    x.translate(60, 66 + bob); x.scale(pf, pf);
    x.strokeStyle = "#e0b020"; x.lineWidth = 3; for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283 + 0.2; x.beginPath(); x.moveTo(Math.cos(a) * 34, Math.sin(a) * 32); x.lineTo(Math.cos(a) * 45, Math.sin(a) * 43); x.stroke(); }
    x.fillStyle = "#ffd84a"; x.beginPath(); x.ellipse(0, 0, 38, 36, 0, 0, 7); x.fill();
    x.fillStyle = "#fff3c0"; x.beginPath(); x.ellipse(0, 14, 27, 19, 0, 0, 7); x.fill();
    x.fillStyle = "#ffb020"; x.beginPath(); x.moveTo(-36, 2); x.lineTo(-52, -8 + Math.sin(t * 6) * 4); x.lineTo(-50, 12); x.fill(); x.beginPath(); x.moveTo(36, 2); x.lineTo(52, -8 - Math.sin(t * 6) * 4); x.lineTo(50, 12); x.fill();
    for (const s of [-1, 1]) {   // big red sleepy eyes
      x.fillStyle = "#ffd0d6"; x.beginPath(); x.ellipse(s * 14, -8, 11, 10, 0, 0, 7); x.fill();
      x.fillStyle = "#12041c"; x.beginPath(); x.arc(s * 14 + Math.sin(t * 0.7) * 3, -5, 4, 0, 7); x.fill();
      x.fillStyle = "#e0a010"; x.beginPath(); x.ellipse(s * 14, -13, 12, 8 + Math.sin(t * 0.9 + s) * 1.5, 0, Math.PI, 0); x.fill();
    }
    x.strokeStyle = "#12041c"; x.lineWidth = 2.5; x.lineCap = "round"; x.beginPath(); x.arc(0, 10, 13, 0.15, Math.PI - 0.15); x.stroke();   // the grin
    x.fillStyle = "#fff"; x.fillRect(-8, 15, 16, 5); x.strokeStyle = "#12041c"; x.lineWidth = 1; x.strokeRect(-8, 15, 16, 5); x.beginPath(); x.moveTo(0, 15); x.lineTo(0, 20); x.stroke();
    x.fillStyle = "#ff46c8"; x.beginPath(); x.ellipse(0, -32, 30, 7, 0, 0, 7); x.fill(); x.fillRect(-19, -52, 38, 22); x.fillStyle = "#ff8ce0"; x.fillRect(-19, -38, 38, 4);   // bucket hat
    x.strokeStyle = "#ffd84a"; x.lineWidth = 3; x.beginPath(); x.arc(0, 22, 22, 0.5, Math.PI - 0.5); x.stroke(); x.fillStyle = "#3cdc5a"; x.beginPath(); x.arc(0, 45, 5, 0, 7); x.fill();   // gold chain, green gem
    x.restore();
  }
  function drawShop() {
    const row = (name, pips, tip, btn, attr, off) => `<div class="pt-up"><b>${name} <span class="pips" style="display:inline">${pips}</span></b><button ${attr} ${off ? "disabled" : ""}>${btn}</button><span>${tip}</span></div>`;
    $(".pt-shop").innerHTML = `<div class="pt-keeper"><canvas width="224" height="224"></canvas><div class="pt-say">${keeperSay}</div></div>
      <div class="cash">$${S.money} · 🍃 ${S.leaves} LEAVES · 🫧 ${S.bubbles} · LIFETIME HAUL $${S.total}${S.relics ? " · RELICS " + S.relics + "/2" : ""}</div>
      <div class="pt-sec">TRADE (FOR LEAVES)</div>` +
      row("SELL A LEAF", "", "PUFF pays cash for a weed leaf", "+$150", `data-a="trade" data-id="sell"`, S.leaves < 1) +
      row("AIR BUBBLE", "🫧 " + S.bubbles, "a full tank of air, any time you need it: press Q (or tap 🫧) under water", "2 🍃", `data-a="trade" data-id="bubble"`, S.leaves < 2) +
      row("EXTRA HEART", "♥".repeat(S.hearts), "one more heart for good (5 at most)", S.hearts >= 5 ? "MAX" : "6 🍃", `data-a="trade" data-id="heart"`, S.leaves < 6 || S.hearts >= 5) +
      `<div class="pt-sec">SUB PARTS</div>` + UP.map((u) => {
        const l = S.lv[u.id], mx = MAXL[u.id], c = cost(u, l);
        return row(u.name, "■".repeat(l) + "□".repeat(mx - l), `${u.tip} · NOW ${u.show(u.val(l))}${l < mx ? " → " + u.show(u.val(l + 1)) : ""}`, l >= mx ? "MAX" : "$" + c, `data-a="buy" data-id="${u.id}"`, l >= mx);
      }).join("") + `<button class="pt-go" data-a="close">BACK TO THE BOAT ▶</button>`;
    puff($(".pt-shop canvas"), time);
  }
  function trade(id) {
    const ok = () => { save(); beep(660, 0.1, "square", 0.05, 330); keeperSay = pick(["PLEASURE DOING BUSINESS.", "EXCELLENT CHOICE, CAPTAIN.", "NOW THAT'S A TRADE.", "MMM. PREMIUM LEAF."]); drawShop(); };
    const no = () => { beep(150, 0.12); keeperSay = pick(["NO LEAVES, NO DEAL. THEY GROW ON THE SEA FLOOR.", "BRING ME MORE GREEN, FRIEND."]); drawShop(); };
    if (id === "sell") { if (S.leaves < 1) return no(); S.leaves--; S.money += 150; S.total += 150; return ok(); }
    if (id === "bubble") { if (S.leaves < 2) return no(); S.leaves -= 2; S.bubbles++; return ok(); }
    if (id === "heart") { if (S.hearts >= 5 || S.leaves < 6) return no(); S.leaves -= 6; S.hearts++; sub.hearts = S.hearts; return ok(); }
  }
  function buy(id) {
    const u = UP.find((x) => x.id === id), l = S.lv[id], c = cost(u, l);
    if (l >= MAXL[id]) return;
    if (S.money < c) { beep(150, 0.12); keeperSay = pick(["SORRY, THAT'S $" + c + ". YOU'VE GOT $" + S.money + ".", "NO CASH, NO PARTS. GO GRAB SOME TREASURE.", "COME BACK RICHER, MY FRIEND."]); drawShop(); return; }
    S.money -= c; S.lv[id]++; sub.air = stat("air"); sub.bat = stat("bat"); save(); beep(660, 0.1, "square", 0.05, 330);
    keeperSay = pick(["EXCELLENT CHOICE!", "SHE'LL DIVE LIKE A DREAM NOW.", "FRESH PARTS. NO REFUNDS.", "THAT'S THE GOOD STUFF."]); drawShop();
  }

  // ------------------------------------------------------------ one step of the game
  function hit(why) {
    if (sub.hurt > 0) return;
    sub.hearts--; sub.hurt = 1.6; shake = 0.4; beep(120, 0.3, "sawtooth", 0.08, -60); pops.push({ x: sub.x, y: sub.y - 22, t: 1.2, s: why, c: "#ff5a6e" });
    if (sub.hearts <= 0) {   // the sub is lost: Bobo tows you back, the cargo and a quarter of your money stay in the sea
      const lost = Math.floor(S.money * 0.25); S.money -= lost; save();
      for (const t of sub.cargo) t.gone = 0;
      sub.cargo = []; claw.st = 0; claw.len = 0; if (claw.grab) { claw.grab.gone = 0; claw.grab = null; }
      sub.x = boat.x; sub.y = 6; sub.vx = sub.vy = 0; sub.hearts = S.hearts; tripValue = 0; sub.crack = 0;
      say(`SUB LOST! BOBO TOWED YOU BACK${lost ? " · -$" + lost : ""}`, 4.5);
    }
  }
  function step(dt) {
    if (helpT > 0 && sub.y > 90) helpT = 0;
    time += dt; msgT -= dt; sub.hurt = Math.max(0, sub.hurt - dt); shake = Math.max(0, shake - dt); if (helpT > 0) helpT -= dt;
    const speed = stat("eng") * (sub.bat <= 0 ? 0.35 : 1) / (1 + sub.cargo.reduce((a, t) => a + KINDS[t.kind].w, 0) * 0.07);
    let ix = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0) + joy.x, iy = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0) + joy.y;
    if (shopOpen || claw.st !== 0) ix = iy = 0;
    if (sub.docked && !shopOpen) {   // attached: you're sailing the boat
      boat.x = Math.max(-WORLD + 220, Math.min(WORLD - 220, boat.x + ix * 105 * dt));
      if (ix) sub.face = ix > 0 ? 1 : -1;
      sub.x = boat.x; sub.vx = 0; ix = 0; if (iy < 0) iy = 0;
    }
    const im = Math.hypot(ix, iy); if (im > 1) { ix /= im; iy /= im; }
    sub.vx += (ix * speed - sub.vx) * Math.min(1, dt * 3.2); sub.vy += (iy * speed * 0.85 - sub.vy) * Math.min(1, dt * 3.2);
    if (ix) sub.face = ix > 0 ? 1 : -1;
    sub.x += sub.vx * dt; sub.y += sub.vy * dt; sub.prop += (Math.abs(sub.vx) + Math.abs(sub.vy)) * dt * 0.2 + dt * 2;
    if (sub.y < 6) { sub.y = 6; sub.vy = Math.max(0, sub.vy); }
    if (Math.abs(sub.x) > WORLD - 30) { sub.x = Math.sign(sub.x) * (WORLD - 30); sub.vx = 0; }
    for (const ox of [-16, 0, 16]) { const fy = floorY(sub.x + ox) - 13; if (sub.y > fy) { sub.y = fy; sub.vy = Math.min(0, sub.vy); } }
    const under = sub.y > 24, depth = Math.max(0, Math.round(sub.y));
    // ---- the boat: dock, refill, sell
    const atBoat = Math.abs(sub.x - boat.x) < (sub.docked ? 105 : 80) && sub.y < (sub.docked ? 60 : 44);
    freeT = Math.max(0, freeT - dt);
    if (atBoat && !sub.docked && freeT <= 0) {
      sub.docked = true;
      if (sub.cargo.length) {
        let sum = 0, lv = 0; for (const t of sub.cargo) { sum += KINDS[t.kind].v; if (t.kind === "leaf") lv++; if (t.kind === "relic") S.relics = Math.min(2, S.relics + 1); else t.gone = time; }
        S.money += sum; S.total += sum; S.leaves += lv; tripValue = 0; sub.cargo = []; S.best = Math.max(S.best, sum); save();
        say((sum ? `SOLD FOR $${sum}!` : "") + (lv ? `${sum ? "  " : ""}+${lv} 🍃 FOR PUFF` : ""), 3); beep(880, 0.09); setTimeout(() => beep(1320, 0.14), 90);
      }
      if (!S.seen) { S.seen = true; save(); }
    }
    if (!atBoat && sub.docked) { sub.docked = false; if (shopOpen) openShop(false); }
    $(".pt-shopbtn").classList.toggle("hid", !sub.docked || shopOpen || !atIsland());
    { const bb = $("[data-a=bubble]"); bb.classList.toggle("hid", S.bubbles <= 0); const tx = "🫧 " + S.bubbles; if (bb.textContent !== tx) bb.textContent = tx; }
    if (sub.docked && iy <= 0) { sub.y += (6 - sub.y) * Math.min(1, dt * 2.5); sub.vy *= 0.8; }   // the boat's hook pulls you in
    if (sub.docked) { sub.air = Math.min(stat("air"), sub.air + dt * 40); sub.bat = Math.min(stat("bat"), sub.bat + dt * 60); sub.hearts = S.hearts; }
    // ---- air, battery, pressure
    if (under) sub.air -= dt; else sub.air = Math.min(stat("air"), sub.air + dt * 12);
    if (under && !sub.docked) sub.bat = Math.max(0, sub.bat - dt * (0.45 + im * 1.3));
    if (sub.air <= 0) { sub.air = 0; sub.choke += dt; if (sub.choke > 1.5) { sub.choke = 0; hit("NO AIR!"); } } else sub.choke = 0;
    // PRESSURE: below the red line the hull is crushed fast (a heart every 0.6 s, nothing protects you)
    const maxD = stat("hull");
    if (depth > maxD) {
      sub.crack += dt; redK = Math.min(1, redK + dt * 4); shake = Math.max(shake, 0.15);
      if (sub.crack > 0.6) { sub.crack = 0; sub.hurt = 0; hit("CRUSHED!"); }
    } else { sub.crack = 0; redK = Math.max(0, redK - dt * 3); }
    if (lp) lp.frequency.value = under ? Math.max(500, 2600 - depth * 1.6) : 18000;
    // ---- the claw
    const cy = sub.y + 14;
    if (claw.st === 1) {
      claw.len += 230 * dt; claw.open = 1;
      const tx = sub.x, ty = cy + claw.len;
      let got = null; for (const t of loot) if (!t.gone && !sub.cargo.includes(t) && Math.hypot(t.x - tx, t.y - ty) < 17) { got = t; break; }
      if (got) {
        const k = KINDS[got.kind];
        if (sub.cargo.length >= stat("cargo")) { say("CARGO FULL · BACK TO THE BOAT", 2); claw.st = 3; beep(180, 0.15); }
        else if (k.w - 1 > stat("claw")) { say(`TOO HEAVY · NEEDS A STRONGER CLAW`, 2.4); claw.st = 3; beep(180, 0.15); }
        else { claw.grab = got; claw.st = 2; claw.t = 0.25; beep(520, 0.06); }
      } else if (ty >= floorY(tx) - 4 || claw.len >= stat("cable")) { claw.st = 3; if (claw.len >= stat("cable") && ty < floorY(tx) - 30) say("CABLE TOO SHORT", 1.6); }
    } else if (claw.st === 2) { claw.t -= dt; claw.open = Math.max(0, claw.t / 0.25); if (claw.t <= 0) claw.st = 3; }
    else if (claw.st === 3) {
      claw.len -= (claw.grab ? 190 / (1 + KINDS[claw.grab.kind].w * 0.35) : 300) * dt;
      if (claw.grab) { claw.grab.x = sub.x; claw.grab.y = cy + claw.len + 8; }
      if (claw.len <= 0) {
        claw.len = 0; claw.st = 0; claw.open = 1;
        if (claw.grab) { const k = KINDS[claw.grab.kind]; sub.cargo.push(claw.grab); claw.grab.gone = -1; tripValue += k.v; beep(780, 0.07); setTimeout(() => beep(1040, 0.1), 70); pops.push({ x: sub.x, y: sub.y - 20, t: 1.2, s: k.v ? "+$" + k.v : "+1 LEAF", c: k.v ? "#ffd84a" : "#7dff6a" }); claw.grab = null; }
      }
    }
    // ---- treasure comes back after a while (never the relics)
    for (const t of loot) if (t.gone > 0 && time - t.gone > 150 && Math.abs(t.x - sub.x) > 500) { t.gone = 0; t.y = floorY(t.x) - 8; }
    // ---- creatures
    for (const f of foes) {
      if (f.type === "jelly") { f.y = f.y0 + Math.sin(time * 0.9 + f.ph) * 42; f.x += Math.sin(time * 0.3 + f.ph) * 4 * dt; }
      else if (f.type === "shark") { f.x += f.dir * 62 * dt; if (Math.abs(f.x - f.x0) > 230 || f.y > floorY(f.x + f.dir * 40) - 40) f.dir *= -1; f.y += Math.sin(time * 0.7 + f.ph) * 6 * dt; }
      else if (f.type === "angler") {
        const d = Math.hypot(sub.x - f.x, sub.y - f.y);
        if (d < 230 && !sub.docked) { f.x += ((sub.x - f.x) / d) * 48 * dt; f.y += ((sub.y - f.y) / d) * 48 * dt; f.dir = sub.x > f.x ? 1 : -1; }
        else { f.x += (f.x0 - f.x) * dt * 0.3; f.y += (f.y0 + Math.sin(time * 0.6 + f.ph) * 20 - f.y) * dt * 0.5; }
        f.y = Math.min(f.y, floorY(f.x) - 24);
      } else if (f.type === "mine") { if (f.gone) { if (time - f.gone > 90 && Math.abs(f.x - sub.x) > 500) f.gone = 0; continue; } f.y += Math.sin(time * 1.1 + f.ph) * 3 * dt; }
      if (Math.hypot(sub.x - f.x, sub.y - f.y) < f.r + 15 && sub.hurt <= 0 && !sub.docked) {
        sub.vx += Math.sign(sub.x - f.x || 1) * 150; sub.vy -= 90;
        if (f.type === "mine") { f.gone = time; for (let i = 0; i < 24; i++) bubbles.push({ x: f.x, y: f.y, vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.5) * 220, r: 2 + Math.random() * 4, t: 1 }); hit("BOOM!"); }
        else hit(f.type === "jelly" ? "ZAP!" : "CHOMP!");
      }
    }
    // ---- bubbles
    if (under && Math.random() < dt * (3 + im * 14)) bubbles.push({ x: sub.x - sub.face * 20, y: sub.y + (Math.random() - 0.5) * 8, vx: -sub.face * 20 * im, vy: -30 - Math.random() * 25, r: 1.5 + Math.random() * 2.5, t: 2 });
    for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.96; if (b.t <= 0 || b.y < 2) bubbles.splice(i, 1); }
    for (let i = pops.length - 1; i >= 0; i--) { pops[i].t -= dt; pops[i].y -= 24 * dt; if (pops[i].t <= 0) pops.splice(i, 1); }
  }

  // ------------------------------------------------------------ drawing
  let VW = 640, VH = 420, K = 1;
  function resize() {
    const w = box.clientWidth || 640, h = box.clientHeight || 420;
    K = Math.max(0.5, Math.min(3, Math.min(w / 320, h / 400)));   // (phones held upright get big enough text)
    VW = Math.ceil(w / K); VH = Math.ceil(h / K);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    C.width = Math.round(w * dpr); C.height = Math.round(h * dpr);
    g.setTransform((C.width / VW), 0, 0, (C.height / VH), 0, 0);
    dark.width = VW; dark.height = VH;
  }
  const dark = document.createElement("canvas"), dg = dark.getContext("2d");
  let puffPic = null;
  const T = (s, x, y, px = 8, col = "#fff", al = "left") => { g.font = `${px}px ${FONT}`; g.textAlign = al; g.fillStyle = "rgba(10,4,20,0.75)"; g.fillText(s, x + 1, y + 1); g.fillStyle = col; g.fillText(s, x, y); };
  function drawLoot(t, x, y) {
    const k = t.kind, bob = Math.sin(time * 2 + t.ph) * 1.2;
    if (t.x !== undefined && Math.sin(time * 3 + t.ph * 3) > 0.86) { g.fillStyle = "#fff"; g.fillRect(x + 6, y - 14 + bob, 1.5, 7); g.fillRect(x + 3.2, y - 11.2 + bob, 7, 1.5); }   // a twinkle
    g.save(); g.translate(x, y + bob);
    if (k === "coin") { g.fillStyle = "#ffd84a"; g.beginPath(); g.ellipse(0, 0, 6, 6, 0, 0, 7); g.fill(); g.fillStyle = "#b8860b"; g.fillRect(-1, -3, 2, 6); }
    else if (k === "pearl") { g.fillStyle = "#b46ad6"; g.beginPath(); g.ellipse(0, 3, 9, 4, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(0, -1, 4.5, 0, 7); g.fill(); g.fillStyle = "#ffd0f0"; g.beginPath(); g.arc(-1.5, -2.5, 1.5, 0, 7); g.fill(); }
    else if (k === "disc") { g.fillStyle = "#ffcf3a"; g.beginPath(); g.arc(0, -2, 9, 0, 7); g.fill(); g.strokeStyle = "#b8860b"; g.lineWidth = 1; g.beginPath(); g.arc(0, -2, 6, 0, 7); g.stroke(); g.fillStyle = "#ff46c8"; g.beginPath(); g.arc(0, -2, 2.5, 0, 7); g.fill(); }
    else if (k === "leaf") {   // a weed leaf: seven pointed fingers
      g.translate(0, 2); g.fillStyle = "#3cdc5a"; g.strokeStyle = "#157a2c"; g.lineWidth = 0.8;
      for (const [a, l] of [[-1.35, 7], [-0.9, 10], [-0.45, 12.5], [0, 14], [0.45, 12.5], [0.9, 10], [1.35, 7]]) { g.save(); g.rotate(a + Math.sin(time * 1.5 + t.ph) * 0.05); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(2.6, -l * 0.5, 0, -l); g.quadraticCurveTo(-2.6, -l * 0.5, 0, 0); g.fill(); g.stroke(); g.restore(); }
      g.fillStyle = "#157a2c"; g.fillRect(-0.7, 0, 1.4, 5);
    }
    else if (k === "chest") { g.fillStyle = "#8a4a1c"; g.fillRect(-11, -8, 22, 14); g.fillStyle = "#b86a2a"; g.fillRect(-11, -12, 22, 6); g.fillStyle = "#ffd84a"; g.fillRect(-11, -7, 22, 2); g.fillRect(-2, -8, 4, 6); }
    else if (k === "crown") { g.fillStyle = "#ffd84a"; g.beginPath(); g.moveTo(-10, 5); g.lineTo(-10, -6); g.lineTo(-5, 0); g.lineTo(0, -9); g.lineTo(5, 0); g.lineTo(10, -6); g.lineTo(10, 5); g.fill(); g.fillStyle = "#ff46c8"; g.fillRect(-1.5, -1, 3, 3); g.fillStyle = "#3ce8f0"; g.fillRect(-7, 1, 2, 2); g.fillRect(5, 1, 2, 2); }
    else { const gl = 0.6 + 0.4 * Math.sin(time * 3); g.fillStyle = `rgba(255,70,200,${0.25 * gl})`; g.beginPath(); g.arc(0, -6, 22, 0, 7); g.fill(); g.fillStyle = "#ffd84a"; g.beginPath(); g.moveTo(0, -20); g.lineTo(9, -6); g.lineTo(0, 8); g.lineTo(-9, -6); g.fill(); g.fillStyle = "#ff46c8"; g.beginPath(); g.moveTo(0, -13); g.lineTo(4.5, -6); g.lineTo(0, 1); g.lineTo(-4.5, -6); g.fill(); }
    g.restore();
  }
  function drawSub(x, y) {
    g.save(); g.translate(x, y); if (sub.hurt > 0 && Math.floor(time * 14) % 2) g.globalAlpha = 0.45; g.scale(sub.face, 1);
    g.fillStyle = "#8a1a78"; g.fillRect(-25, -3, 5, 6);                                                  // propeller hub
    g.fillStyle = "#ffd84a"; const pw = Math.abs(Math.sin(sub.prop * 3)) * 9 + 1; g.fillRect(-29, -pw, 3, pw * 2);
    g.fillStyle = "#ff46c8"; g.beginPath(); g.ellipse(0, 0, 22, 12.5, 0, 0, 7); g.fill();                // body
    g.fillStyle = "#d226a8"; g.beginPath(); g.ellipse(0, 5, 20, 7, 0, 0, Math.PI); g.fill();
    g.fillStyle = "#ff8ce0"; g.fillRect(-5, -19, 10, 8); g.fillRect(2, -24, 3, 6); g.fillRect(2, -24, 7, 3);   // tower + periscope
    g.fillStyle = "#12041c"; g.beginPath(); g.arc(7, -1, 8, 0, 7); g.fill();                             // window
    g.fillStyle = "#9fe8ff"; g.beginPath(); g.arc(7, -1, 6.5, 0, 7); g.fill();
    g.fillStyle = "#ffc700"; g.beginPath(); g.arc(7, 0.5, 4, 0, 7); g.fill();                            // PINKMANE at the wheel
    g.fillStyle = "#db3dd1"; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(7 + i * 1.6 - 1, -2.5); g.lineTo(7 + i * 2.2, -7.5); g.lineTo(7 + i * 1.6 + 1, -2.5); g.fill(); }
    g.fillStyle = "#fff"; g.fillRect(6, -1, 2, 2); g.fillRect(9, -1, 2, 2); g.fillStyle = "#000"; g.fillRect(7, 0, 1, 1); g.fillRect(10, 0, 1, 1);
    g.fillStyle = "#fff6"; g.fillRect(-14, -8, 12, 2);
    g.fillStyle = "#ffd84a"; g.beginPath(); g.arc(21, 3, 2.5, 0, 7); g.fill();                           // headlight
    g.restore();
    // the claw (three fingers on a cable)
    const cy = y + 13, ty = cy + claw.len, o = claw.st === 0 ? 0.35 : claw.open;
    g.strokeStyle = "#ece6ff"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, cy); g.lineTo(x, ty); g.stroke();
    g.fillStyle = "#4a4a52"; g.fillRect(x - 4, ty - 1, 8, 4);
    g.strokeStyle = "#c9c9d6"; g.lineWidth = 2; g.lineCap = "round";
    for (const s of [-1, 0, 1]) { const sp = s * (3 + o * 7); g.beginPath(); g.moveTo(x + s * 3, ty + 3); g.lineTo(x + sp, ty + 8); g.lineTo(x + sp * (1 - 0.55 * (1 - o)) - s * 2 * (1 - o), ty + 14); g.stroke(); }
  }
  function drawFoe(f, x, y) {
    g.save(); g.translate(x, y);
    if (f.type === "jelly") { const p = Math.sin(time * 3 + f.ph); g.fillStyle = "rgba(255,120,220,0.85)"; g.beginPath(); g.ellipse(0, 0, 11 + p, 9 - p, 0, Math.PI, 0); g.fill(); g.strokeStyle = "rgba(255,160,235,0.8)"; g.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 4, 0); g.quadraticCurveTo(i * 4 + Math.sin(time * 4 + i + f.ph) * 4, 9, i * 4, 16 + p * 2); g.stroke(); } g.fillStyle = "#fff"; g.fillRect(-4, -5, 2, 2); g.fillRect(2, -5, 2, 2); }
    else if (f.type === "shark") { g.scale(f.dir, 1); g.fillStyle = "#5b6f9a"; g.beginPath(); g.moveTo(24, 0); g.quadraticCurveTo(6, -11, -16, -3); g.lineTo(-27, -11 + Math.sin(time * 6 + f.ph) * 3); g.lineTo(-23, 2); g.lineTo(-27, 9); g.lineTo(-15, 4); g.quadraticCurveTo(6, 10, 24, 0); g.fill(); g.beginPath(); g.moveTo(-2, -7); g.lineTo(-7, -17); g.lineTo(-11, -6); g.fill(); g.fillStyle = "#dfe6f5"; g.beginPath(); g.moveTo(22, 1); g.quadraticCurveTo(6, 9, -12, 4); g.lineTo(8, 3); g.fill(); g.fillStyle = "#000"; g.fillRect(13, -4, 2, 2); }
    else if (f.type === "angler") { g.scale(f.dir || 1, 1); g.fillStyle = "#2b1840"; g.beginPath(); g.ellipse(0, 0, 16, 12, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-13, 0); g.lineTo(-24, -8); g.lineTo(-24, 8); g.fill(); g.fillStyle = "#fff"; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(4 + i * 3, 3); g.lineTo(5.5 + i * 3, 8); g.lineTo(7 + i * 3, 3); g.fill(); } g.fillStyle = "#ffd84a"; g.fillRect(5, -5, 3, 3); g.strokeStyle = "#2b1840"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(2, -11); g.quadraticCurveTo(14, -24, 20, -13); g.stroke(); }
    else { g.fillStyle = "#33333d"; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); g.strokeStyle = "#33333d"; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; g.beginPath(); g.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); g.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); g.stroke(); } g.fillStyle = Math.sin(time * 6 + f.ph) > 0 ? "#ff2a2a" : "#7a1010"; g.beginPath(); g.arc(0, 0, 3, 0, 7); g.fill(); }
    g.restore();
  }
  function gauge(x, y, r, v, label, col, warn) {
    g.fillStyle = "rgba(10,4,20,0.78)"; g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.fill();
    g.lineWidth = 5; g.strokeStyle = "rgba(255,255,255,0.14)"; g.beginPath(); g.arc(x, y, r - 3, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
    g.strokeStyle = warn && Math.floor(time * 6) % 2 ? "#ff2a2a" : col; g.beginPath(); g.arc(x, y, r - 3, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * Math.max(0, Math.min(1, v)))); g.stroke();
    const a = Math.PI * (0.75 + 1.5 * Math.max(0, Math.min(1, v))); g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (r - 8), y + Math.sin(a) * (r - 8)); g.stroke();
    T(label, x, y + r - 4, 6, "#fff", "center");
  }
  function render() {
    const sx = (Math.random() - 0.5) * shake * 14, sy = (Math.random() - 0.5) * shake * 14;
    const mobile = !$(".pt-stick").classList.contains("hid");
    const camX = sub.x - VW / 2 + sx, camY = Math.max(-VH * 0.42, sub.y - VH * 0.45) + sy;
    const depth = Math.max(0, sub.y), reef = sub.x < 0;
    // sky
    const sk = g.createLinearGradient(0, 0, 0, VH); sk.addColorStop(0, "#3a1466"); sk.addColorStop(0.55, "#ff5aa8"); sk.addColorStop(1, "#ffb86b"); g.fillStyle = sk; g.fillRect(0, 0, VW, VH);
    const hy = -camY;   // the water line on screen
    if (hy > 0) {
      g.fillStyle = "#ffe08a"; g.beginPath(); g.arc(VW * 0.72 - camX * 0.02, hy - 26, 30, 0, 7); g.fill();
      g.fillStyle = "rgba(255,255,255,0.5)"; for (let i = 0; i < 5; i++) { const cx = ((i * 310 - camX * 0.15 + time * 5) % (VW + 200) + VW + 200) % (VW + 200) - 100, cy = hy - 70 - (i % 3) * 34; g.fillRect(cx, cy, 60, 8); g.fillRect(cx + 12, cy - 6, 34, 8); }
    }
    // water
    const wt = Math.max(0, hy), k = Math.min(1, depth / 1500);
    const wg = g.createLinearGradient(0, wt, 0, VH);
    const topC = reef ? [28, 190, 200] : [40, 120, 190], botC = reef ? [60, 30, 120] : [14, 8, 46];
    const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
    wg.addColorStop(0, mix(topC, botC, Math.min(1, k * 1.5))); wg.addColorStop(1, mix(topC, botC, Math.min(1, k * 1.5 + 0.55)));
    g.fillStyle = wg; g.fillRect(0, wt, VW, VH - wt);
    if (hy > -40) { g.fillStyle = "rgba(255,255,255,0.8)"; g.beginPath(); g.moveTo(0, hy + 3); for (let x = 0; x <= VW + 4; x += 4) g.lineTo(x, hy + Math.sin((x + camX) * 0.06 + time * 2.2) * 1.6 + Math.sin((x + camX) * 0.023 - time * 1.3) * 1.2); g.lineTo(VW, hy + 3); g.fill(); g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, hy + 3, VW, 5); }
    g.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 6; i++) { const rx = ((i * 190 - camX * 0.4) % (VW + 300) + VW + 300) % (VW + 300) - 150; g.beginPath(); g.moveTo(rx, wt); g.lineTo(rx + 40, wt); g.lineTo(rx - 60, VH); g.lineTo(rx - 130, VH); g.fill(); }
    g.fillStyle = "rgba(10,4,30,0.22)"; g.beginPath(); g.moveTo(0, VH);   // far-away hills, just a shadow in the water
    for (let x = 0; x <= VW + 8; x += 8) g.lineTo(x, Math.max(wt, floorY((x + camX * 0.5) * 1.3 + 400) * 0.8 - camY * 0.5 - 60));
    g.lineTo(VW, VH); g.fill();
    g.fillStyle = "rgba(255,255,255,0.28)"; for (let i = 0; i < 26; i++) { const px = ((i * 137.5 - camX * 0.8) % VW + VW) % VW, py = ((i * 91.3 - camY * 0.8 + time * 6) % VH + VH) % VH; if (py > wt + 6) g.fillRect(px, py, 1.2, 1.2); }
    // sea floor (a dark shape with a glowing rim)
    g.beginPath(); g.moveTo(0, VH);
    for (let x = 0; x <= VW + 6; x += 6) g.lineTo(x, floorY(x + camX) - camY);
    g.lineTo(VW, VH); g.closePath(); { const fg = g.createLinearGradient(0, 0, 0, VH); fg.addColorStop(0, reef ? "#2a1046" : "#150b2c"); fg.addColorStop(1, reef ? "#12041c" : "#05020c"); g.fillStyle = fg; } g.fill();
    for (const [lw, al] of [[7, 0.18], [2.2, 1]]) { g.globalAlpha = al; g.strokeStyle = reef ? "#ff46c8" : "#7a5cff"; g.lineWidth = lw; g.beginPath(); for (let x = 0; x <= VW + 6; x += 6) { const y = floorY(x + camX) - camY; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.globalAlpha = 1;
    // (nothing grows on the floor: everything you see down there can be grabbed)
    // ---- the red line: as deep as this hull can go
    { const ly = stat("hull") - camY; if (ly > 20 && ly < VH + 10) { g.strokeStyle = `rgba(255,42,42,${0.55 + 0.3 * Math.sin(time * 5)})`; g.lineWidth = 2; g.setLineDash([10, 7]); g.lineDashOffset = -time * 20; g.beginPath(); g.moveTo(0, ly); g.lineTo(VW, ly); g.stroke(); g.setLineDash([]); T("☠ HULL LIMIT " + stat("hull") + " m", VW - 8, ly - 5, 6, "#ff5a6e", "right"); g.fillStyle = "rgba(255,0,30,0.07)"; g.fillRect(0, ly, VW, VH - ly); } }
    // the boat (your base) with Bobo on deck
    {
      { // THE ISLAND: a chunk of beach floating in the middle of the sea, with PUFF's shop on it
        const ix = -camX, iy = hy + Math.sin(time * 0.8) * 2;
        if (ix > -200 && ix < VW + 200) {
          g.fillStyle = "#5a3418"; g.beginPath(); g.moveTo(ix - 88, iy - 2); g.lineTo(ix + 88, iy - 2); g.lineTo(ix + 52, iy + 20); g.lineTo(ix + 18, iy + 36); g.lineTo(ix - 8, iy + 24); g.lineTo(ix - 44, iy + 30); g.lineTo(ix - 70, iy + 14); g.fill();   // the rock underneath
          g.fillStyle = "#ffe08a"; g.beginPath(); g.ellipse(ix, iy - 4, 92, 13, 0, Math.PI, 0); g.fill(); g.fillRect(ix - 92, iy - 5, 184, 5);
          for (const [px, lean] of [[-66, -0.25], [70, 0.2]]) {   // palms
            g.strokeStyle = "#8a4a1c"; g.lineWidth = 5; g.beginPath(); g.moveTo(ix + px, iy - 12); g.quadraticCurveTo(ix + px + lean * 30, iy - 44, ix + px + lean * 60, iy - 74); g.stroke();
            g.fillStyle = "#3cdc5a"; for (let k = 0; k < 5; k++) { const a = -2.6 + k * 0.5 + Math.sin(time * 1.2 + k + px) * 0.05; g.beginPath(); g.ellipse(ix + px + lean * 60 + Math.cos(a) * 14, iy - 74 + Math.sin(a) * 9, 17, 5, a, 0, 7); g.fill(); }
          }
          g.fillStyle = "#3a1466"; g.fillRect(ix - 34, iy - 52, 68, 42); g.fillStyle = "#12041c"; g.fillRect(ix - 24, iy - 44, 48, 22);                // the shop hut
          for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? "#fff" : "#ff46c8"; g.fillRect(ix - 42 + i * 12, iy - 64, 12, 13); }
          g.fillStyle = "#ffd84a"; g.fillRect(ix - 30, iy - 23, 60, 4);
          if (!puffPic) { puffPic = document.createElement("canvas"); puffPic.width = puffPic.height = 96; } puff(puffPic, time); g.drawImage(puffPic, ix - 12, iy - 46, 24, 24);
          T("PUFF'S SHOP", ix, iy - 70, 6, "#ffd84a", "center");
          g.fillStyle = "#ff46c8"; g.fillRect(ix - 90, iy + 4, 3, 3); g.fillRect(ix + 87, iy + 4, 3, 3);
        }
      }
      const bx = boat.x - camX, by = hy + Math.sin(time * 1.6) * 1.5, OUT = "#3a0a3e";
      g.lineJoin = "round"; g.strokeStyle = OUT; g.lineWidth = 1.6;
      const hg = g.createLinearGradient(0, by - 12, 0, by + 9); hg.addColorStop(0, "#ff5ad0"); hg.addColorStop(1, "#b0189a");
      g.fillStyle = hg; g.beginPath(); g.moveTo(bx - 64, by - 13); g.lineTo(bx + 70, by - 13); g.lineTo(bx + 52, by + 8); g.lineTo(bx - 52, by + 8); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = "#fff"; g.fillRect(bx - 63, by - 13, 132, 3); g.fillStyle = "#ffd84a"; g.fillRect(bx - 56, by - 2, 110, 2);
      g.fillStyle = "#2a1438"; g.fillRect(bx - 26, by - 34, 40, 21); g.strokeRect(bx - 26, by - 34, 40, 21); g.fillStyle = "#ff8ce0"; g.fillRect(bx - 29, by - 37, 46, 4); g.strokeRect(bx - 29, by - 37, 46, 4);
      g.fillStyle = "#9fe8ff"; g.fillRect(bx - 21, by - 29, 12, 9); g.fillRect(bx - 5, by - 29, 12, 9); g.fillStyle = "rgba(255,255,255,0.6)"; g.fillRect(bx - 20, by - 28, 3, 7); g.fillRect(bx - 4, by - 28, 3, 7);
      g.fillStyle = "#ffd84a"; g.fillRect(bx + 16, by - 50, 2, 37); g.fillStyle = "#ff46c8"; g.beginPath(); g.moveTo(bx + 18, by - 50); g.lineTo(bx + 36 + Math.sin(time * 5) * 2, by - 45); g.lineTo(bx + 18, by - 40); g.fill(); g.stroke();
      { // BOBO: a white poodle, solid, with a wagging tail
        const ox = bx + 44, oy = by - 14, wag = Math.sin(time * 10) * 0.5, dot = (x, y, r, c = "#fff") => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
        g.strokeStyle = "#cfc6e6"; g.lineWidth = 1;
        g.fillStyle = "#fff"; g.fillRect(ox - 6, oy - 5, 2.6, 6); g.fillRect(ox - 1, oy - 5, 2.6, 6); g.fillRect(ox + 4, oy - 5, 2.6, 6);          // legs
        dot(ox - 6, oy + 1, 2); dot(ox + 5.5, oy + 1, 2);
        g.fillStyle = "#fff"; g.beginPath(); g.ellipse(ox, oy - 8, 9, 5.5, 0, 0, 7); g.fill(); g.stroke();                                      // body
        g.save(); g.translate(ox - 9, oy - 10); g.rotate(-0.9 + wag); g.fillRect(-1, -8, 2, 8); dot(0, -9, 3); g.restore();                      // tail + pom
        dot(ox + 9, oy - 14, 5.5); g.beginPath(); g.arc(ox + 9, oy - 14, 5.5, 0, 7); g.stroke(); dot(ox + 9, oy - 20, 4); dot(ox + 5, oy - 13, 3.4);  // head, top puff, ear
        g.fillStyle = "#fff"; g.fillRect(ox + 12, oy - 14, 5, 4); dot(ox + 17, oy - 13, 1.3, "#12041c"); dot(ox + 11.5, oy - 15.5, 1.1, "#12041c");  // snout, nose, eye
        g.fillStyle = "#ff46c8"; g.fillRect(ox + 4, oy - 10.5, 6, 1.8);                                                                         // collar
      }
      T("PINK TREASURE", bx, by + 4, 6, "#fff", "center");
      if (sub.docked && !shopOpen && atIsland()) T(mobile ? "TAP PUFF'S SHOP" : "E = PUFF'S SHOP", bx, by + 38, 7, "#ffd84a", "center");
    }
    // treasure, creatures, bubbles, the sub
    for (const t of loot) { if (t.gone && t !== claw.grab) continue; const x = t.x - camX, y = t.y - camY; if (x > -30 && x < VW + 30 && y > -30 && y < VH + 30) drawLoot(t, x, y); }
    for (const f of foes) { if (f.gone) continue; const x = f.x - camX, y = f.y - camY; if (x > -40 && x < VW + 40 && y > -40 && y < VH + 40) drawFoe(f, x, y); }
    g.strokeStyle = "rgba(255,255,255,0.6)"; g.lineWidth = 1; for (const b of bubbles) { g.beginPath(); g.arc(b.x - camX, b.y - camY, b.r, 0, 7); g.stroke(); }
    drawSub(sub.x - camX, sub.y - camY);
    // the dark (deeper = darker), with the spotlight cutting a hole in it
    const dk = Math.max(0, Math.min(0.95, (depth - 380) / 650));
    if (dk > 0.01) {
      dg.globalCompositeOperation = "source-over"; dg.clearRect(0, 0, VW, VH); dg.fillStyle = `rgba(4,0,14,${dk})`; dg.fillRect(0, 0, VW, VH);
      dg.globalCompositeOperation = "destination-out";
      const R = stat("light") * (sub.bat <= 0 ? 0.5 : 1), lx = sub.x - camX + sub.face * 30, ly = sub.y - camY + 8;
      const lg = dg.createRadialGradient(lx, ly, R * 0.25, lx, ly, R); lg.addColorStop(0, "rgba(0,0,0,1)"); lg.addColorStop(1, "rgba(0,0,0,0)"); dg.fillStyle = lg; dg.beginPath(); dg.arc(lx, ly, R, 0, 7); dg.fill();
      const sg = dg.createRadialGradient(sub.x - camX, sub.y - camY, 8, sub.x - camX, sub.y - camY, 46); sg.addColorStop(0, "rgba(0,0,0,0.9)"); sg.addColorStop(1, "rgba(0,0,0,0)"); dg.fillStyle = sg; dg.beginPath(); dg.arc(sub.x - camX, sub.y - camY, 46, 0, 7); dg.fill();
      g.drawImage(dark, 0, 0);
      // glints: things that glow in the dark
      for (const t of loot) { if (t.gone) continue; const x = t.x - camX, y = t.y - camY, d = Math.hypot(t.x - sub.x, t.y - sub.y); if (x < 0 || x > VW || y < 0 || y > VH) continue; if (t.kind === "relic" || (d < R * 2.4 && Math.sin(time * 4 + t.ph) > 0.5)) { g.fillStyle = t.kind === "relic" ? "#ff8ce0" : "#ffe9a0"; g.fillRect(x - 1, y - 8, 2, 6); g.fillRect(x - 3, y - 6, 6, 2); } }
      for (const f of foes) { if (f.gone) continue; const x = f.x - camX, y = f.y - camY; if (x < -20 || x > VW + 20 || y < -20 || y > VH + 20) continue; if (f.type === "angler") { g.fillStyle = "#b4f03c"; g.beginPath(); g.arc(x + (f.dir || 1) * 20, y - 13, 3 + Math.sin(time * 5 + f.ph), 0, 7); g.fill(); } if (f.type === "mine" && Math.sin(time * 6 + f.ph) > 0) { g.fillStyle = "#ff2a2a"; g.fillRect(x - 1.5, y - 1.5, 3, 3); } if (f.type === "jelly") { g.fillStyle = "rgba(255,120,220,0.35)"; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } }
    }
    for (const p of pops) T(p.s, p.x - camX, p.y - camY, 8, p.c || "#ffd84a", "center");
    if (redK > 0.01) {   // being crushed: the screen goes red and says so
      const rg = g.createRadialGradient(VW / 2, VH / 2, VH * 0.2, VW / 2, VH / 2, VH * 0.75); rg.addColorStop(0, "rgba(255,0,30,0)"); rg.addColorStop(1, `rgba(255,0,30,${0.6 * redK * (0.7 + 0.3 * Math.sin(time * 18))})`); g.fillStyle = rg; g.fillRect(0, 0, VW, VH);
      if (Math.floor(time * 6) % 2) T("☠ TOO DEEP! GO UP! ☠", VW / 2, VH * 0.3, VW < 560 ? 12 : 16, "#ff2a2a", "center");
    }
    { const vg = g.createRadialGradient(VW / 2, VH / 2, VH * 0.45, VW / 2, VH / 2, VH * 0.95); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(8,0,20,0.4)"); g.fillStyle = vg; g.fillRect(0, 0, VW, VH); }
    // ---- the dashboard
    T("$" + S.money + (tripValue ? "  +" + tripValue + " ON BOARD" : ""), 10, 18, 10, "#ffd84a");
    T("♥".repeat(Math.max(0, sub.hearts)) + "♡".repeat(Math.max(0, S.hearts - sub.hearts)), 10, 34, 11, "#ff5a8a");
    { g.save(); g.translate(15, 70); g.scale(0.7, 0.7); drawLoot({ kind: "leaf", ph: 0 }, 0, 0); g.restore(); T("x" + S.leaves, 26, 74, 8, "#7dff6a"); }
    const cap = stat("cargo"); for (let i = 0; i < cap; i++) { g.strokeStyle = "#ffd84a"; g.lineWidth = 1.5; g.strokeRect(10 + i * 17, 42, 13, 13); if (sub.cargo[i]) { g.save(); g.translate(16.5 + i * 17, 50); g.scale(0.5, 0.5); drawLoot({ kind: sub.cargo[i].kind, ph: 0 }, 0, 0); g.restore(); } }
    T(Math.round(depth) + " m" + (sub.y > 30 ? (reef ? " · THE REEF" : " · THE TRENCH") : ""), VW / 2, 18, 8, depth > stat("hull") ? "#ff2a2a" : "#fff", "center");
    const gy = VH - 44, gx = mobile ? VW / 2 - 76 : 44, gs = 76;
    gauge(gx, mobile ? 76 : gy, 30, sub.air / stat("air"), "AIR", "#3ce8f0", sub.air < 12 && sub.y > 24);
    gauge(gx + gs, mobile ? 76 : gy, 30, sub.bat / stat("bat"), "BATTERY", "#b4f03c", sub.bat <= 0);
    gauge(gx + gs * 2, mobile ? 76 : gy, 30, depth / stat("hull"), "PRESSURE", "#ff8a3c", depth > stat("hull"));
    if (Math.abs(sub.x - boat.x) > 260 || sub.y > VH * 0.5) { const a = Math.atan2(-sub.y, boat.x - sub.x), ax = VW / 2 + Math.cos(a) * 54, ay = 46 + Math.sin(a) * 12; g.save(); g.translate(ax, ay); g.rotate(a); g.fillStyle = "#ff46c8"; g.beginPath(); g.moveTo(9, 0); g.lineTo(-5, -5); g.lineTo(-5, 5); g.fill(); g.restore(); T("BOAT " + Math.round(Math.hypot(sub.x - boat.x, sub.y)) + " m", VW / 2, 36, 6, "#ff8ce0", "center"); }
    { // the map: the whole sea in one strip (boat, sub, the two shops, the relics)
      const mw = Math.min(260, VW - 40), mx = VW / 2 - mw / 2, my = mobile ? 116 : VH - 16, px = (wx) => mx + ((wx + WORLD) / (WORLD * 2)) * mw;
      g.fillStyle = "rgba(10,4,20,0.75)"; g.fillRect(mx - 4, my - 7, mw + 8, 13);
      g.fillStyle = "#22b8c8"; g.fillRect(mx, my - 1, mw / 2, 3); g.fillStyle = "#4a3cff"; g.fillRect(mx + mw / 2, my - 1, mw / 2, 3);
      g.fillStyle = "#ffe08a"; g.fillRect(px(0) - 3, my - 5, 6, 5);   // the island
      for (const t of loot) if (t.kind === "relic" && !t.gone) { g.fillStyle = "#ffd84a"; g.fillRect(px(t.x) - 1, my + 2, 3, 3); }
      g.fillStyle = "#fff"; g.fillRect(px(boat.x) - 3, my - 4, 6, 3); g.fillStyle = "#ff46c8"; g.beginPath(); g.arc(px(sub.x), my + 1 + Math.min(4, sub.y / 400), 2.5, 0, 7); g.fill();
    }
    if (msgT > 0) { const mp = VW < 560 ? 6 : 8; g.font = `${mp}px ${FONT}`; let w = g.measureText(msg).width + 18; if (w > VW - 8) w = VW - 8; g.fillStyle = "rgba(10,4,20,0.85)"; g.fillRect(VW / 2 - w / 2, 54, w, 20); g.strokeStyle = "#ff46c8"; g.lineWidth = 1.5; g.strokeRect(VW / 2 - w / 2, 54, w, 20); T(msg, VW / 2, 67, mp, "#fff", "center"); }
    if (helpT > 0 && !shopOpen) {
      const L = mobile ? ["STICK = MOVE (AT THE BOAT IT SAILS THE BOAT)", "CLAW = DROP THE SUB, THEN GRAB TREASURE", "BRING IT BACK TO THE BOAT · STAY ABOVE THE RED LINE"] : ["ARROWS = MOVE (AT THE BOAT THEY SAIL THE BOAT)", "SPACE = DROP THE SUB, THEN GRAB TREASURE", "BRING IT BACK TO THE BOAT · STAY ABOVE THE RED LINE"];
      const hp = VW < 560 ? 6 : 7, bw = Math.min(VW - 16, 380), bh = 22 + L.length * 14, bx = VW / 2 - bw / 2, by = VH * 0.62 - bh / 2; g.fillStyle = "rgba(10,4,20,0.88)"; g.fillRect(bx, by, bw, bh); g.strokeStyle = "#3ce8f0"; g.lineWidth = 1.5; g.strokeRect(bx, by, bw, bh);
      L.forEach((s, i) => T(s, VW / 2, by + 20 + i * 14, hp, i === 2 ? "#ffd84a" : "#fff", "center"));
    }
  }

  // ------------------------------------------------------------ go
  resize(); on(window, "resize", resize);
  let last = performance.now();
  function frame(now) {
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!shopOpen) step(dt); else { time += dt; const pc = $(".pt-shop canvas"); if (pc) puff(pc, time); }
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if (typeof window !== "undefined") window.__pt = { boat, sub, S, openShop, claw, loot, foes, floorY, stat, save, say };
  return { destroy() { dead = true; offs.forEach((f) => f()); try { if (music) music.pause(); if (actx) actx.close(); } catch {} root.innerHTML = ""; } };
}
