/* Stages. Each one was sculpted and painted as one long picture (see tools/art); here it is put together and brought to life:
   the far bank, the path and the near bank slide at their own speed like in a real camera, lamps flicker, water glints, light swirls in the gate, and snow, petals or embers drift past. */
(function (G) {
'use strict';
const L = G.LVZ, A = L.A, W = L.WORLD, LIST = G.LVZ_ART || {}, PI = Math.PI;
const GY = A.GY = 540;          /* where feet touch the ground */
const GATEY = A.GATEY = GY - 48;
const RIVER = { x0: 770, x1: 1104 };

/* what moves in each stage. rays: sunbeams, fog: drifting mist, tint: the light laid over the fighters */
const T = A.THEME = {
  valley: { amb: 'pollen', rays: '255,244,200', glint: '255,255,255' },
  night: { night: 1, amb: 'firefly', glint: '190,215,255', tint: 'rgba(26,34,110,.13)' },
  autumn: { amb: 'maple', rays: '255,228,178', glint: '255,250,230' },
  dusk: { night: 1, amb: 'maple', glint: '190,235,240', tint: 'rgba(10,50,74,.12)', fog: '120,190,200', fogK: 0.5 },
  snow: { amb: 'snow', rays: '255,255,255', glint: '255,255,255' },
  frost: { night: 1, amb: 'snow', glint: '200,240,255', tint: 'rgba(18,50,120,.12)', fog: '150,190,230' },
  blossom: { amb: 'petal', rays: '255,226,214', glint: '255,250,250' },
  moon: { night: 1, amb: 'petal', glint: '230,210,255', tint: 'rgba(60,30,110,.12)' },
  ruins: { night: 1, amb: 'wisp', glint: '220,170,200', tint: 'rgba(60,20,70,.12)', fog: '150,110,150' },
  ember: { night: 1, amb: 'ember', lava: 1, glint: '255,230,130', tint: 'rgba(120,24,0,.10)' },
  abyss: { night: 1, amb: 'soul', glint: '190,255,230', tint: 'rgba(10,40,70,.12)', fog: '70,190,170' },
  cavern: { night: 1, amb: 'spore', glint: '230,255,170', tint: 'rgba(8,60,34,.10)', fog: '70,170,110', fogK: 0.5 },
  marsh: { night: 1, amb: 'wisp', glint: '190,255,225', tint: 'rgba(44,22,90,.12)', fog: '170,150,210' }
};
const sets = (id, rising) => (rising || !(LIST.s && LIST.s[id + '_g'])) && LIST.s && LIST.s[id + '_gg'] ? '_gg' : '_g';
/* the pictures a stage is made of */
A.stageArt = (id, rising) => ['_a', '_b', sets(id, rising)].map(k => 's/' + id + k);
const scenes = {};
A.scene = function (id, rising) {
  const key = id + (rising ? 'r' : ''); let S = scenes[key];
  if (!S) { const g = 's/' + id + sets(id, rising), a = 's/' + id + '_a', b = 's/' + id + '_b', from = k => n => A.piece(k, n); S = scenes[key] = { id, rising: !!rising, th: Object.assign({ id }, T[id]), amb: T[id].amb, A: from(a), B: from(b), G: from(g), glow: (LIST.glow && LIST.glow[id] || []).map((q, i) => ({ x: q[0], y: q[1], c: q[2], r: q[3], s: 3 + (i * 7 % 5), p: i * 1.7 })), glint: glints(id) }; }
  if (A.lastStage !== key) { A.lastStage = key; if (L.cur !== 'story' && L.cur !== 'mode') A.forget('s', L.touch ? 3 : 6); }
  return S;
};
function glints(id) { const r = L.rng(id.length * 77 + 5), a = []; for (let i = 0; i < 26; i++) { const low = i % 4 > 0, y = low ? 604 + r() * 96 : 448 + r() * 22, k = low ? 1 : 0.5; a.push({ x: RIVER.x0 + 16 + r() * (RIVER.x1 - RIVER.x0 - 32), y, w: (10 + r() * 26) * k, p: r() * 6.28, s: 0.7 + r() * 1.3, v: (6 + r() * 10) * k }); } return a; }

/* draws a repeating strip; every copy overlaps the next a little so no seam shows */
function strip(c, s, y, cam, vw, sp, off) { if (!s || s.none) return; let x = -((cam * sp + off) % s.w); if (x > 0) x -= s.w; for (; x < vw; x += s.w) if (x + s.w > 0) c.drawImage(s.c, s.sx, s.sy, s.sw, s.sh, x, y + s.oy, s.w + 1, s.h); }
const at = (c, s, x, y, r) => { if (!s || s.none) return; if (r) { c.save(); c.translate(x, y); c.rotate(r); A.put(c, s); c.restore(); } else c.drawImage(s.c, s.sx, s.sy, s.sw, s.sh, x + s.ox, y + s.oy, s.w, s.h); };

/* Depth. The path is where the fight is and moves with the camera. What stands behind it is seen smaller and slides slower, the bank in front larger and faster,
   all about the middle of the screen, so things line up when they pass it. */
const FAR = A.FAR = 0.86, NEAR = 1.16, FARY = GY - 45, NEARY = GY + 44;
const band = (c, vw, f, y, draw) => { c.save(); c.translate(vw / 2, y); c.scale(f, f); c.translate(-vw / 2, -y); draw(vw / 2 - vw / 2 / f, vw / 2 + vw / 2 / f); c.restore(); };
A.farBand = (c, vw, draw) => band(c, vw, FAR, FARY, draw);
A.farX = (x, vw) => vw / 2 + (x - vw / 2) * FAR; A.farY = y => FARY + (y - FARY) * FAR;      /* where something on the far bank ends up */
A.sceneSky = function (c, S, cam, vw, lift) {
  const s = S.A('sky'); if (s.none) { c.fillStyle = S.th.night ? '#141433' : '#8cc8ee'; c.fillRect(-20, -20, vw + 40, 760); } else c.drawImage(s.c, s.sx, s.sy, s.sw, s.sh, -(((cam + 900) * 0.02) % 200) - 2, -4, Math.max(1600, vw + 210), 524);
  strip(c, S.A('far'), 446 - lift, cam, vw, 0.1, 0); strip(c, S.A('mid'), 474 - lift, cam, vw, 0.26, 300);
};
A.sceneBack = function (c, S, cam, vw) { A.sceneSky(c, S, cam, vw, 0); A.sceneLane(c, S, cam, vw, 0); };
const tiles = (c, S, n, cam, x0, x1) => { for (let i = 0; i < 5; i++) { const s = S.B(n + i); if (!s.none && s.ox - cam < x1 && s.ox + s.w - cam > x0) at(c, s, -cam, GY); } };
A.sceneLane = function (c, S, cam, vw, t) {
  strip(c, S.A('near'), 486, cam, vw, 0.56, 100); t = t || 0; const river = RIVER.x1 - cam > -60 && RIVER.x0 - cam < vw + 60;
  band(c, vw, FAR, FARY, (x0, x1) => { tiles(c, S, 'back', cam, x0, x1); if (river) glint(c, S, cam, t, 0); });
  tiles(c, S, 'path', cam, 0, vw);
  band(c, vw, NEAR, NEARY, (x0, x1) => { tiles(c, S, 'front', cam, x0, x1); if (river) glint(c, S, cam, t, 1); });
  if (river) at(c, S.B('bridgeb'), -cam, GY);
};
/* light on the water, or heat in the lava */
function glint(c, S, cam, t, low) {
  if (S.th.lava && low) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.10 + 0.07 * Math.sin(t * 1.7); halo(c, 937 - cam, 660, 210, '#ff7a20'); c.restore(); }
  c.lineCap = 'round'; for (const q of S.glint) { if ((q.y > 540) !== !!low) continue; const k = Math.sin(t * q.s + q.p); if (k <= 0.05) continue; const dx = Math.sin(t * 0.4 + q.p) * q.v; c.strokeStyle = 'rgba(' + S.th.glint + ',' + (k * 0.7).toFixed(2) + ')'; c.lineWidth = 1.2 + k * 1.5; c.beginPath(); c.moveTo(q.x - cam + dx - q.w * k * 0.5, q.y); c.lineTo(q.x - cam + dx + q.w * k * 0.5, q.y); c.stroke(); }
}

/* a soft round light, painted once per colour */
const halos = {};
function haloOf(col) { let s = halos[col]; if (s) return s; s = halos[col] = A.canvas(128, 128); const x = s.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, A.rgba(col, 1)); g.addColorStop(0.25, A.rgba(col, 0.55)); g.addColorStop(0.6, A.rgba(col, 0.14)); g.addColorStop(1, A.rgba(col, 0)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return s; }
const halo = A.halo = (c, x, y, r, col) => c.drawImage(haloOf(col), x - r, y - r, r * 2, r * 2);

/* swirling light: used inside the gate and in the enemy portal. Two painted spirals turn against each other */
const spirals = {};
function spiral(cols) {
  const key = cols.join(); let s = spirals[key]; if (s) return s; const n = 256, h = n / 2, mk = (arms, tw, wide, base) => { const cv = A.canvas(n, n), x = cv.getContext('2d'), im = x.createImageData(n, n), d = im.data, C = cols.map(q => { const v = parseInt(q.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; });
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = (i + 0.5 - h) / h, dy = (j + 0.5 - h) / h, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), o = (j * n + i) * 4; if (r > 1) continue; const w = 0.5 + 0.5 * Math.cos(a * arms + Math.log(r + 0.05) * tw + Math.sin(r * 9 + a * 2) * 0.35), k = Math.pow(w, wide), f = r < 0.5 ? r * 2 : 1, c0 = r < 0.5 ? C[0] : C[1], c1 = r < 0.5 ? C[1] : C[2]; if (base) { const u = r < 0.5 ? f : (r - 0.5) * 2; for (let e = 0; e < 3; e++) d[o + e] = Math.min(255, (c0[e] + (c1[e] - c0[e]) * u) * (0.72 + 0.5 * k) + 60 * k * (1 - r)); d[o + 3] = 255; } else { for (let e = 0; e < 3; e++) d[o + e] = C[0][e]; d[o + 3] = 235 * k * (1 - r) * Math.min(1, r * 5); } }
    x.putImageData(im, 0, 0); return cv; };
  return spirals[key] = [mk(3, 7, 1.4, true), mk(5, -6, 4, false)];
}
A.swirl = function (c, x, y, R, cols, t, k) {
  const s = spiral(cols); c.save(); c.translate(x, y); if (k) c.scale(k, 1); c.beginPath(); c.arc(0, 0, R, 0, 7); c.clip();
  c.save(); c.rotate(t * 0.9); c.drawImage(s[0], -R - 1, -R - 1, R * 2 + 2, R * 2 + 2); c.restore(); c.save(); c.globalCompositeOperation = 'lighter'; c.rotate(-t * 0.6); c.globalAlpha *= 0.8; c.drawImage(s[1], -R, -R, R * 2, R * 2); c.restore();
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.55 + 0.2 * Math.sin(t * 3); halo(c, 0, 0, R * 0.7, cols[0]); for (let i = 0; i < 9; i++) { const q = (t * 0.22 + i * 0.113) % 1, a = i * 2.4 + t * 1.6 + q * 5, r = R * (1 - q) * 0.96; c.globalAlpha = Math.sin(q * PI) * 0.9; halo(c, Math.cos(a) * r, Math.sin(a) * r, 5 + 5 * q, '#ffffff'); } c.restore();
  /* the rim of the opening throws a shadow on the light */
  c.strokeStyle = 'rgba(10,4,30,.34)'; c.lineWidth = R * 0.14; c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke(); c.restore();
};
const LIGHT = { live: ['#eaffff', '#4ac8f0', '#1f4aa8'], hurt: ['#fff4d0', '#f0c050', '#8a5a20'], worse: ['#ffe0d0', '#f0785a', '#7a2230'], grave: ['#e8ff9a', '#6ad03a', '#1c4a2a'], way: ['#f0ffb0', '#9a4ae0', '#2a1040'], wayR: ['#ffffff', '#6ab8ff', '#20407a'] };
const CRACK = [[-96, -214, 1], [84, -236, -1], [-116, -96, 1], [112, -118, -1], [-40, -252, 1], [58, -34, -1]];
A.sceneGate = function (c, S, cam, vw, t, b) {
  const gx = W.gate - cam, y = GATEY, m = vw * 0.09, see = (x, r) => x > -r - m && x < vw + r + m; A.farBand(c, vw, () => {
  if (see(W.towers[0] - cam, 130)) at(c, S.G('tower'), W.towers[0] - cam, y);
  if (see(L.POLEX - cam, 90)) at(c, S.G('pole'), L.POLEX - cam, y + 2, -(S.pole || 0));
  if (see(gx, 230)) {
    const hurt = b ? 1 - b.gate.hp / b.gate.mhp : 0, dead = b && b.gate.hp <= 0, X = gx + (b && b.gate.flash > 0 ? Math.sin(t * 80) * 4 : 0), g = S.G('gate');
    if (!dead) A.swirl(c, X, y - 138, 92, S.rising ? LIGHT.grave : hurt > 0.66 ? LIGHT.worse : hurt > 0.33 ? LIGHT.hurt : LIGHT.live, t); at(c, g, X, y);
    if (b && b.gate.flash > 0 && !g.none) { c.save(); c.globalAlpha = Math.min(0.6, b.gate.flash * 3); at2(c, A.tint(g, '#ff5a3a'), X, y); c.restore(); }
    if (hurt > 0.3) { const n = hurt > 0.8 ? 6 : hurt > 0.55 ? 4 : 2; for (const pass of [['rgba(255,250,235,.5)', 1.6, 1.8], ['rgba(24,10,26,.92)', 3.4, 0]]) { c.strokeStyle = pass[0]; c.lineWidth = pass[1]; c.lineJoin = 'miter'; c.beginPath(); for (const q of CRACK.slice(0, n)) { const x0 = X + q[0] + pass[2], y0 = y + q[1] + pass[2], d = q[2]; c.moveTo(x0, y0); c.lineTo(x0 + 9 * d, y0 + 13); c.lineTo(x0 + 2 * d, y0 + 24); c.lineTo(x0 + 13 * d, y0 + 41); c.moveTo(x0 + 9 * d, y0 + 13); c.lineTo(x0 + 21 * d, y0 + 18); c.moveTo(x0 + 2 * d, y0 + 24); c.lineTo(x0 - 9 * d, y0 + 31); } c.stroke(); } }
  }
  if (b && b.cfg.bell && see(W.bell - cam, 90)) { at(c, S.G('bellframe'), W.bell - cam, y + 6); at(c, S.G('bell'), W.bell - cam, y - 136, Math.sin(t * 7) * 0.5 * Math.max(0, S.ring || 0) + Math.sin(t * 1.1) * 0.012); }
  if (see(W.towers[1] - cam, 130)) at(c, S.G('tower'), W.towers[1] - cam, y);
  });
  const px = W.len + 30 - cam; if (px < vw + 230) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.4 + 0.08 * Math.sin(t * 2.3); halo(c, px, y - 130, 260, S.rising ? '#4a8aff' : '#8a3ae0'); c.restore(); A.swirl(c, px, y - 132, 146, S.rising ? LIGHT.wayR : LIGHT.way, -t * 1.2, 0.66); at(c, S.G('portal'), px, y + 6); }
};
const at2 = (c, s, x, y) => c.drawImage(s.c, x + s.ox, y + s.oy, s.w, s.h);
A.sceneRails = function (c, S, cam, vw) { A.farBand(c, vw, () => { for (const x of W.towers) if (x - cam > -240) at(c, S.G('rail'), x - cam, GATEY - 203); }); };
A.sceneFront = function (c, S, cam) { at(c, S.B('bridgef'), -cam, GY); };
A.sceneRocks = function (c, S, cam, vw, y) { strip(c, S.A('fore'), y === undefined ? 742 : y, cam, vw, 1.62, 200); };

/* mist and sunbeams are two small pictures, stretched */
let fogs = {}, beam = {};
function fogOf(col) { let s = fogs[col]; if (s) return s; const n = 1024, h = 150; s = fogs[col] = A.canvas(n, h); const x = s.getContext('2d'), r = L.rng(41); for (let i = 0; i < 46; i++) { const X = r() * n, Y = h * (0.35 + r() * 0.4), R = 60 + r() * 110, g = x.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, 'rgba(' + col + ',.20)'); g.addColorStop(1, 'rgba(' + col + ',0)'); x.fillStyle = g; for (const o of [0, -n, n]) { x.save(); x.translate(X + o, Y); x.scale(1, 0.3); x.fillRect(-R, -R, R * 2, R * 2); x.restore(); } } return s; }
function beamOf(col) { let s = beam[col]; if (s) return s; s = beam[col] = A.canvas(400, 300); const x = s.getContext('2d'); for (const q of [[250, 60, 0.5], [170, 34, 0.35], [330, 40, 0.3]]) { const g = x.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, 'rgba(' + col + ',' + q[2] + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); x.fillStyle = g; for (let i = 0; i < 6; i++) { const w = q[1] * (1 - i / 7) * 0.5; x.globalAlpha = 0.24; x.beginPath(); x.moveTo(q[0] - w * 0.6, -4); x.lineTo(q[0] + w * 0.6, -4); x.lineTo(q[0] - 120 + w * 1.7, 304); x.lineTo(q[0] - 120 - w * 1.7, 304); x.fill(); } } return s; }
/* everything that shines, on top of the fighters */
A.sceneGlow = function (c, S, cam, vw, t) {
  c.save(); if (S.th.fog) { const f = fogOf(S.th.fog); for (const q of [[0.9, 16, 402, 0.75], [1.12, -11, 560, 0.5]]) { let x = -((cam * q[0] + t * q[1]) % 1024 + 1024) % 1024; c.globalAlpha = q[3] * (S.th.fogK || 1); for (; x < vw; x += 1024) c.drawImage(f, x, q[2], 1025, 150); } }
  c.globalCompositeOperation = 'lighter'; A.farBand(c, vw, (x0, x1) => { for (const q of S.glow) { const X = q.x - cam; if (X < x0 - q.r || X > x1 + q.r) continue; c.globalAlpha = 0.30 + 0.05 * Math.sin(t * q.s + q.p) + 0.03 * Math.sin(t * 13 + q.p * 3); halo(c, X, q.y, q.r * 0.72, q.c); }
  const gx = W.gate - cam; if (gx > -260 && gx < vw + 260) { c.globalAlpha = (S.th.night ? 0.42 : 0.2) + 0.05 * Math.sin(t * 2); halo(c, gx, GATEY - 138, 210, S.rising ? '#7aff4a' : '#4ac8f0'); } });
  c.restore();
};
A.sceneRays = function (c, S, vw, t) { if (!S.th.rays) return; c.save(); c.globalCompositeOperation = 'lighter'; const b = beamOf(S.th.rays); for (let i = 0; i < 2; i++) { c.globalAlpha = 0.34 + 0.12 * Math.sin(t * 0.5 + i * 2); c.drawImage(b, (i ? vw * 0.42 : vw * -0.06) + Math.sin(t * 0.13 + i) * 30, -10, vw * 0.62, 560); } c.restore(); };

/* drifting petals, snow, fireflies and so on */
const soft = {};
function flake(kind) { let s = soft[kind]; if (s) return s; s = soft[kind] = []; if (kind === 'petal') for (const q of [['#ffd6e6', '#f78ab4'], ['#ffeaf2', '#ffb0cc']]) { const c = A.canvas(32, 32), x = c.getContext('2d'), g = x.createLinearGradient(4, 4, 28, 28); g.addColorStop(0, q[0]); g.addColorStop(1, q[1]); x.fillStyle = g; x.translate(16, 16); x.beginPath(); x.moveTo(0, -13); x.bezierCurveTo(12, -11, 12, 7, 0, 13); x.bezierCurveTo(-12, 7, -12, -11, 0, -13); x.fill(); x.strokeStyle = 'rgba(200,60,110,.4)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, -8); x.lineTo(0, 9); x.stroke(); s.push(c); }
  if (kind === 'maple' || kind === 'leaf') for (const col of kind === 'leaf' ? ['#6cb32e', '#9ec738', '#4c9433'] : ['#dc2712', '#f56e12', '#faae1f', '#ae1717']) { const c = A.canvas(96, 96), x = c.getContext('2d'); x.translate(48, 50); x.lineJoin = x.lineCap = 'round'; x.fillStyle = col; x.strokeStyle = 'rgba(70,16,10,.55)'; x.lineWidth = 2.4; if (kind === 'leaf') { x.beginPath(); x.moveTo(0, 40); x.quadraticCurveTo(-27, 4, 0, -42); x.quadraticCurveTo(27, 4, 0, 40); x.fill(); x.stroke(); x.beginPath(); x.moveTo(0, 40); x.lineTo(0, -30); x.stroke(); } else { x.beginPath(); const at = (a, r) => [Math.sin(a) * r, 6 - Math.cos(a) * r], L5 = [[-1.98, 28], [-0.98, 39], [0, 44], [0.98, 39], [1.98, 28]]; x.moveTo(0, 14); for (const [a, r] of L5) { x.lineTo(...at(a - 0.40, r * 0.5)); x.lineTo(...at(a - 0.44, r * 0.72)); x.lineTo(...at(a - 0.14, r * 0.74)); x.lineTo(...at(a, r)); x.lineTo(...at(a + 0.14, r * 0.74)); x.lineTo(...at(a + 0.44, r * 0.72)); x.lineTo(...at(a + 0.40, r * 0.5)); } x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.moveTo(3, 44); x.lineTo(0, 8); for (const [a, r] of L5) { x.moveTo(0, 6); x.lineTo(...at(a, r * 0.76)); } x.stroke(); } s.push(c); }
  return s; }
const GLO = { firefly: '#fff07a', pollen: '#fffad2', spore: '#96ff82', ember: '#ff963c', wisp: '#96ffd2', soul: '#b48cff', snow: '#ffffff' };
A.Ambient = class {
  constructor(kind) { this.k = kind; this.p = []; const n = { snow: 80, maple: 30, petal: 36, firefly: 24, pollen: 24, spore: 36, ember: 50, wisp: 16, soul: 26 }[kind] || 0; for (let i = 0; i < n; i++) this.p.push({ x: Math.random() * 1700, y: Math.random() * 700, s: Math.random(), a: Math.random() * 6.28 });
    /* a few big ones, close to the eye */ this.big = []; if (!L.calm) for (let i = 0, m = { snow: 7, petal: 5, maple: 6, pollen: 3 }[kind] || 0; i < m; i++) this.big.push({ x: Math.random() * 1700, y: Math.random() * 700, s: 0.7 + Math.random() * 0.5, a: Math.random() * 6.28, i }); }
  draw(c, vw, t, dt, dcam) {
    const k = this.k; c.save(); if (k !== 'petal' && k !== 'maple') c.globalCompositeOperation = k === 'snow' ? 'source-over' : 'lighter';
    for (const q of this.p) {
      q.a += dt * (1 + q.s * 2); q.x -= dcam * (0.6 + q.s * 0.7);
      if (k === 'snow') { q.y += dt * (36 + q.s * 60); q.x -= dt * 14 + Math.sin(q.a) * 0.4; } else if (k === 'petal' || k === 'maple') { q.y += dt * (30 + q.s * 34); q.x -= dt * (40 + q.s * 30) + Math.sin(q.a) * 0.6; } else if (k === 'ember' || k === 'spore' || k === 'soul') { q.y -= dt * (24 + q.s * 60); q.x += Math.sin(q.a) * 0.6; } else { q.y += Math.sin(q.a) * 0.35; q.x += Math.cos(q.a * 0.7) * 0.5; }
      if (q.y > 730) q.y = -10; if (q.y < -14) q.y = 726; if (q.x < -20) q.x += vw + 40; if (q.x > vw + 20) q.x -= vw + 40;
      if (k === 'maple') { const r = 7 + q.s * 8; c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.scale(0.4 + Math.abs(Math.sin(q.a * 1.4)) * 0.6, 1); c.drawImage(flake('maple')[Math.floor(q.s * 3.99)], -r, -r, r * 2, r * 2); c.restore(); }
      else if (k === 'petal') { const r = 5 + q.s * 6; c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.scale(0.55 + Math.sin(q.a * 2) * 0.4, 1); c.drawImage(flake('petal')[q.s < 0.5 ? 0 : 1], -r, -r, r * 2, r * 2); c.restore(); }
      else if (k === 'snow') { const r = 2 + q.s * 5; c.globalAlpha = 0.5 + q.s * 0.5; halo(c, q.x, q.y, r * 1.5, '#ffffff'); }
      else { const al = (0.4 + 0.6 * Math.abs(Math.sin(q.a))) * (k === 'pollen' ? 0.5 : 1), r = k === 'wisp' ? 16 + q.s * 16 : 6 + q.s * 9; c.globalAlpha = al; halo(c, q.x, q.y, r, GLO[k]); if (k !== 'pollen') { c.globalAlpha = al * 0.9; halo(c, q.x, q.y, r * 0.4, '#ffffff'); } }
    }
    if (this.big.length) { c.globalCompositeOperation = 'source-over'; const F = flake(k === 'pollen' ? 'leaf' : k); for (const q of this.big) { q.a += dt * 0.9 * q.s; q.x -= dcam * 1.9 + dt * (150 + Math.sin(q.a) * 60) * q.s; q.y += dt * (k === 'snow' ? 190 : 120) * q.s; if (q.y > 780) { q.y = -60; q.x = Math.random() * vw; } if (q.x < -70) q.x += vw + 140; if (q.x > vw + 70) q.x -= vw + 140; const r = (k === 'snow' ? 13 : k === 'petal' ? 22 : 34) * q.s; c.save(); c.globalAlpha = k === 'snow' ? 0.7 : 0.88; c.translate(q.x, q.y); if (k === 'snow') halo(c, 0, 0, r * 1.7, '#ffffff'); else { c.rotate(q.a); c.scale(0.35 + Math.abs(Math.cos(q.a * 1.3)) * 0.65, 1); c.drawImage(F[q.i % F.length], -r, -r, r * 2, r * 2); } c.restore(); } }
    c.restore();
  }
};
})(window);
