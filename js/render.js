/* Turns a battle into pictures: camera, fighters, shots, loot, bursts, comic words, and the battle HUD. */
(function (G) {
'use strict';
const L = G.LVZ, D = L.D, A = L.A, W = L.WORLD, INK = A.INK, PI = Math.PI, rnd = Math.random;
const FONT = A.FONT = { comic: '"Bangers","Impact",sans-serif', brush: '"Knewave","Bangers",sans-serif', body: '"Baloo 2","Trebuchet MS",sans-serif' };

/* ---------- lettering ---------- */
A.text = function (c, s, x, y, o) {
  o = o || {}; c.save(); c.translate(x, y); if (A.mirror) c.scale(-1, 1);      /* the picture may be turned over, but nobody wants to read backwards */
  if (o.rot) c.rotate(o.rot); if (o.skew) c.transform(1, 0, o.skew, 1, 0, 0); if (o.sc) c.scale(o.sc, o.sc);
  c.font = (o.w ? o.w + ' ' : '') + (o.size || 24) + 'px ' + (FONT[o.f || 'body']); c.textAlign = o.al || 'center'; c.textBaseline = o.base || 'middle'; c.lineJoin = 'round';
  if (o.max) { const m = c.measureText(s).width; if (m > o.max) c.scale(o.max / m, 1); }
  if (o.ol) { c.strokeStyle = o.oc || INK; c.lineWidth = o.ol * 2; c.strokeText(s, 0, o.od || 0); if (o.od) c.strokeText(s, 0, 0); }
  if (o.g) { const h = (o.size || 24) * 0.42, g = c.createLinearGradient(0, -h, 0, h); o.g.forEach((q, i) => g.addColorStop(i / (o.g.length - 1), q)); c.fillStyle = g; } else c.fillStyle = o.col || '#fff';
  c.fillText(s, 0, 0); c.restore();
};
A.measure = function (c, s, size, f, w) { c.font = (w ? w + ' ' : '') + size + 'px ' + FONT[f || 'body']; return c.measureText(s).width; };

/* ---------- a unit at a place ---------- */
A.drawUnit = function (c, id, opt, st, sc) {
  const K = A.look(id, opt); c.save(); if (sc && sc !== 1) c.scale(sc, sc);
  if (K.free) { if (K.size !== 1) c.scale(K.size, K.size); K.free(c, st); }
  else {
    let k = K; if (st.bow && K.bow) { k = K.asBow || (K.asBow = Object.assign({}, K, { kind: 'bow', off: K.bow })); }
    if (K.alpha) c.globalAlpha *= K.alpha; if (K.floaty) c.translate(0, -8 + Math.sin(st.t * 3) * 4);
    A.puppet(c, k, st);
  }
  c.restore(); return K;
};
A.TALL = { bat: 80, batE: 80, spidling: 50, lan: 120, lanE: 120, lamp: 120, chicken: 60, crawl: 100, grider: 235, zrider: 235, lancer: 235, rider: 245, hLa: 235, hRi: 250, tRider: 260, whW: 165, whF: 165, whS: 165, hTa: 240, spid: 200, spider: 180, hCa: 150 };
A.tall = function (id, sc) { if (A.TALL[id]) return A.TALL[id] * sc; const K = A.look(id); return 172 * (K.size || 1) * sc; };

/* ---------- pictures for the interface ---------- */
const kit = A.kit = n => A.piece('ui/kit', n), IC = n => A.piece('ui/ic', n);
/* stretches a piece cut into nine: the corners keep their shape. cx, cy: corner size inside the piece; k: how large to draw them */
A.nine = function (c, s, x, y, w, h, cx, cy, k) {
  if (!s || s.none) return; k = k || 1; const px = s.sw / s.w, py = s.sh / s.h, dx = Math.min(cx * k, w / 2), dy = Math.min(cy * k, h / 2), X = [x, x + dx, x + w - dx, x + w], Y = [y, y + dy, y + h - dy, y + h], U = [0, cx * px, s.sw - cx * px, s.sw], V = [0, cy * py, s.sh - cy * py, s.sh];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const w1 = X[i + 1] - X[i], h1 = Y[j + 1] - Y[j]; if (w1 > 0.1 && h1 > 0.1 && U[i + 1] - U[i] > 0.1 && V[j + 1] - V[j] > 0.1) c.drawImage(s.c, s.sx + U[i], s.sy + V[j], U[i + 1] - U[i], V[j + 1] - V[j], X[i], Y[j], w1 + (i < 2 ? 0.7 : 0), h1 + (j < 2 ? 0.7 : 0)); }
};
/* the coloured enamel inside a medallion, painted once per colour */
const enamel = {};
function enamelOf(col) {
  let s = enamel[col]; if (s) return s; const n = 128; s = enamel[col] = A.canvas(n, n); const x = s.getContext('2d'); x.translate(n / 2, n / 2); x.beginPath(); x.arc(0, 0, n / 2, 0, 7); x.clip(); let g = x.createRadialGradient(-12, -18, 6, 0, 0, n * 0.54); g.addColorStop(0, A.lit(col, 0.5)); g.addColorStop(0.55, col); g.addColorStop(1, A.dim(col, 0.5)); x.fillStyle = g; x.fillRect(-n, -n, n * 2, n * 2);
  x.fillStyle = 'rgba(255,255,255,.09)'; for (let i = 0; i < 9; i++) { const a = i * PI / 4.5 + 0.2; x.beginPath(); x.moveTo(0, 6); x.arc(0, 6, n, a, a + 0.34); x.fill(); } g = x.createRadialGradient(0, 0, n * 0.34, 0, 0, n * 0.5); g.addColorStop(0, 'rgba(20,4,30,0)'); g.addColorStop(1, 'rgba(20,4,30,.5)'); x.fillStyle = g; x.fillRect(-n, -n, n * 2, n * 2); return s;
}
/* a round medallion: enamel in a studded metal ring. o.ring picks the ring: red, steel, bone, purple, green */
A.orb = function (c, x, y, r, col, o) {
  c.fillStyle = 'rgba(10,4,16,.38)'; c.beginPath(); c.arc(x, y + r * 0.07, r * 1.04, 0, 7); c.fill(); const q = r * 0.88; c.drawImage(enamelOf(col), x - q, y - q, q * 2, q * 2); const s = kit('ring' + (o && o.ring ? '.' + o.ring : '')); if (s.none) return; const k = r / 51; c.drawImage(s.c, s.sx, s.sy, s.sw, s.sh, x + s.ox * k, y + s.oy * k, s.w * k, s.h * k);
};
const inOrb = (c, x, y, r, f) => { c.save(); c.beginPath(); c.arc(x, y, r * 0.81, 0, 7); c.clip(); c.translate(x, y); f(); c.restore(); };
A.gloss = function (c, x, y, r) { c.save(); c.beginPath(); c.arc(x, y, r * 0.8, 0, 7); c.clip(); c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.ellipse(x - r * 0.1, y - r * 0.66, r * 0.7, r * 0.36, -0.12, 0, 7); c.fill(); c.restore(); };
const shade = (c, x, y, r, a) => { c.beginPath(); c.arc(x, y, r * 0.98, 0, 7); c.fillStyle = 'rgba(16,8,28,' + a + ')'; c.fill(); };
/* portraits: head of the fighter on a coloured disc; full figure for the odd shapes */
const PORT = { smith: '#c86a3a', gunsmith: '#7a9a4a', farm: '#e0a83a', blade: '#2f8a68', pike: '#8a5ad8', archer: '#4a9a4a', iron: '#b8722a', monk: '#e88a3a', general: '#b8343a', lancer: '#3a6ad0', night: '#8a3aa8', frost: '#3aa0e0', rider: '#7a3ac8', crawl: '#7a8a4a', zed: '#5a8a4a', zpike: '#2f8a8a', zbow: '#7a8a3a', ghost: '#4a8ab8', zrider: '#5a6a58', hag: '#6a3a9a', oni: '#c8402a', lamp: '#e08a2a', piper: '#a87a3a', spider: '#8a2a6a', shogun: '#4a2a7a', necro: '#3a7a4a', hero: '#2f6fd0', heroZ: '#5a3a8a' };
const PFREE = { crawl: ['sh0', 1], bat: [0.62, 0, 0.62], lamp: [0.6, -0.05, 0.86], spider: ['spider', 1.05], chicken: [0.62, 0, 0.62] };
const PBIG = { iron: 1.2, general: 1.24, piper: 1.12, shogun: 1.62, oni: 1.18, pike: 1.3, ghost: 1.14, necro: 1.12, hag: 1.16, archer: 1.1, blade: 1.08, lancer: 1.12, zrider: 1.12, rider: 1.06, zpike: 1.16, smith: 1.02, frost: 1.04 };
A.portrait = function (c, id, x, y, r, o) {
  o = o || {}; const zh = id === 'heroZ', key = zh ? 'hero' : id, col = o.col || PORT[id] || '#5a6a8a'; A.orb(c, x, y, r, col, o);
  const swap = PFREE[id], s = A.look(swap && typeof swap[0] === 'string' ? swap[0] === 'spider' ? 'spider' : swap[0] : key, zh ? { z: 1 } : o.opt);
  inOrb(c, x, y, r, () => {
    const big = PBIG[id] || 1, k = r / (54 * big); let body, head;
    if (id === 'spider') { body = A.piece('u/spider', 'body'); head = A.piece('u/spider', 'head'); } else if (s.free) { const q = swap || [0.6, 0, 0.6], z = r * q[0] / 34; c.translate(r * q[1], r * q[2]); c.scale(z, z); s.free(c, { anim: 'idle', t: 0.3, x: 0, atk: {} }); return; } else { body = s.body; head = s.head; }
    c.translate(-r * 0.10, r * (id === 'monk' ? 0.44 : id === 'shogun' ? 0.74 : 0.60)); c.scale(k, k); if (s.back && !s.hero) { c.save(); c.translate(0, 77); A.put(c, s.back); c.restore(); } c.save(); c.translate(0, 77); A.put(c, body); c.restore(); A.put(c, head);
  });
  A.gloss(c, x, y, r); if (o.dim) shade(c, x, y, r, o.dim);
};

/* icons are sculpted pictures in a box of 100 by 100; a few are put together from the fighters themselves */
const heads = (c, l) => { for (const q of l) { c.save(); c.translate(q[1], q[2]); c.scale(q[3], q[3]); A.put(c, A.look(q[0]).head); c.restore(); } };
const OMEN = { blade: 'steel', iron: 'gold', pike: 'wealth', farm: 'haste', night: 'night', general: 'power', rider: 'wealth', oni: 'power' };
const I = A.ICON = {
  legion: c => heads(c, [['sh0', -28, 26, 0.62], ['sh0', 20, 26, 0.62], ['sh0', -4, 42, 0.7]]), stampede: c => heads(c, [['farm', -26, 32, 0.54], ['farm', 18, 28, 0.56], ['farm', -4, 46, 0.64]]),
  ally: c => heads(c, [['blade', -4, 38, 0.86]]), zombie: c => heads(c, [['sh0', -6, 40, 0.92]]), human: c => heads(c, [['farm', -6, 40, 0.92]]),
  sky: c => { c.translate(-2, 46); c.scale(0.98, 0.98); A.look('bat').free(c, { anim: 'idle', t: 0.24 }); },
  sword: (c, z, t, k) => { c.rotate(0.7); c.translate(0, 28); c.scale(1.06, 1.06); const s = A.piece('u/w', 'sword' + (z ? 3 : t || 0)); if (k && k.fire) A.blaze(c, Object.assign({}, k, { s: Math.min(1.7, 0.7 + 0.45 * k.s) }), (L.ui ? L.ui.t : 0) * 0.6, -16, -66); A.put(c, s); if (k && k.shine) A.blaze(c, k, L.ui ? L.ui.t : 0, -16, -66); },
  bow: (c, z, t, k) => { c.rotate(-0.6); c.translate(4, 0); c.scale(1.16, 1.16); const b = A.piece('u/w', z ? 'bone' : 'bow' + (t || 0)); b.arrow = A.piece('u/w', 'arrow'); if (k && k.tip) { const r = k.ball ? 12 + 4 * k.ball : 8 + 2 * k.s; c.save(); c.translate(34, 0); c.save(); c.globalCompositeOperation = 'lighter'; A.halo(c, 0, 0, r * 2.4, A.rgb(k.tip[0])); c.restore(); c.rotate(PI / 2); A.blaze(c, { fire: k.tip, n: 2, s: r / 13 }, (L.ui ? L.ui.t : 0) * 0.6, 14, -2); c.restore(); } A.drawBow(c, b, 0, 0, 90, 0.5, s => A.put(c, s)); },
  horde: c => { A.put(c, IC('om.horde')); heads(c, [['sh0', -3, 22, 0.52]]); }
};
for (const k in D.CH) if (k[0] === 'g' && !I[k]) { const id = D.CH[k].fx[0].split(':')[1], more = D.CH[k].fx[1], q = { general: 0.42, iron: 0.42, pike: 0.42 }[id] || 0.5; I[k] = c => { A.put(c, IC('om.' + (OMEN[id] || 'steel'))); heads(c, [[id, -3, 22, q]]); if (more) { c.translate(28, 28); c.scale(0.44, 0.44); A.put(c, IC(more)); } }; }
const HAS = {};
const nameOf = (k, o) => { const n = k + (k === 'present' ? o.t || 'red' : k === 'pack' ? o.t || '' : ''), q = n + (o.z ? 'z' : ''); if (HAS[q] === undefined) HAS[q] = A.hasPiece('ui/ic', q) ? q : A.hasPiece('ui/ic', n) ? n : ''; return HAS[q]; };
A.icon = function (c, k, x, y, s, o) {      /* s = size in stage units */
  o = o || {}; c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(s / 100, s / 100); if (o.a !== undefined) c.globalAlpha *= o.a;
  if (I[k]) { if (o.dim) c.globalAlpha *= 1 - o.dim * 0.7; I[k](c, o.z, o.t, o.look); } else { const n = nameOf(k, o); if (n) { const sp = IC(n); A.put(c, sp); if (o.dim && !sp.none) { c.globalAlpha *= o.dim; A.put(c, A.tint(sp, '#1a1024')); } } } c.restore();
};
/* which icon and colour an ability, upgrade or item uses */
A.ABCOL = { cut: '#2f7ad8', thunder: '#5a3ab8', drowse: '#4a5ad0', prayer: '#d88a2a', wind: '#2a9a8a', stampede: '#a8602a', drain: '#8a1a2a', deathless: '#4a1a6a', graves: '#4a5a2a', again: '#5a6a2a', dragon: '#2a4a6a' };
A.UPCOL = { sword: '#b83a3a', bow: '#3a8a4a', lead: '#3a5ab8', gate: '#2a8ab0', archers: '#a8743a', bell: '#7a4ab0', legion: '#4a6a3a', sky: '#6a3a8a', undeath: '#3a7a4a' };
A.disc = function (c, k, x, y, r, col, o) { A.orb(c, x, y, r, col, o); A.icon(c, k, x, y, r * 1.3, o && o.dim ? Object.assign({}, o, { dim: 0 }) : o); if (o && o.dim) shade(c, x, y, r, o.dim); };

/* ---------- bursts ---------- */
const PCOL = { spark: ['#fffbe0', '#ffd84a', '#ff9a2a'], blood: ['#8ac04a', '#5a8a2a'], bloodH: ['#ffb0a0', '#e85a4a'], smoke: ['#e8e2ee', '#b8aec4'], dark: ['#6a4a8a', '#3a2454'], heal: ['#d8ff9a', '#7aef5a'], ice: ['#ffffff', '#9ae4ff'], holy: ['#fffbd0', '#ffe06a'], leaf: ['#fff', '#ffd23f'], dirt: ['#a8845a', '#6a4a30'], red: ['#c8202a', '#7a0e1a', '#ff5a4a'], gore: ['#4a0c1c', '#2a0a18', '#6a1424'], sparkB: ['#ffffff', '#8ad8ff', '#2a7aff'], sparkG: ['#f0ffe0', '#8aff5a', '#2ac83a'], sparkV: ['#ffffff', '#d09aff', '#8a3aff'], pink: ['#ffffff', '#ff9ad0', '#ffd0e8'] };
const YEL = ['#fff9b0', '#ffe01a', '#f0b400'];
/* streak behind a shot, an arrow flying right, and a ball of smoke or dust */
function trail(c, col, l, w) { const g = c.createLinearGradient(-l, 0, 10, 0); g.addColorStop(0, col + '0)'); g.addColorStop(1, col + '.85)'); c.fillStyle = g; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(-l * 0.3, -w / 2, 10, -w / 2); c.lineTo(10, w / 2); c.quadraticCurveTo(-l * 0.3, w / 2, -l, 0); c.fill(); }
const arrow = (c, k) => A.put(c, A.piece('u/w', 'arrow' + (k === 'fire' ? 'f' : k === 'ice' ? 'i' : '')));
/* the bright sickle a blade leaves in the air: thick in the middle, pointed at both ends */
function sickle(c, rx, ry, a0, a1, w, col) { const n = 14, P = [], Q = []; for (let i = 0; i <= n; i++) { const u = i / n, a = a0 + (a1 - a0) * u, k = Math.pow(Math.sin(PI * Math.pow(u, 1.7)), 0.8) * w; P.push([Math.cos(a) * rx, Math.sin(a) * ry]); Q.push([Math.cos(a) * (rx - k), Math.sin(a) * (ry - k * ry / rx)]); } c.fillStyle = col; c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); Q.reverse().forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.fill(); }
/* the flat pictures know fewer poses than the models do: what to show instead */
const FLAT = { crouch: 'idle', roar: 'cast', charge: 'run', leap: 'hit', block: 'idle', stun: 'hit', pant: 'idle', land: 'idle', heft: 'atk', throw: 'atk', thrust: 'atk', aim: 'atk' };
function skull(c, s, a) { c.save(); c.scale(s, s); c.globalAlpha = a; c.beginPath(); c.arc(0, -2, 12, PI * 0.86, PI * 2.14); c.lineTo(6, 6); c.lineTo(6, 12); c.lineTo(-6, 12); c.lineTo(-6, 6); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 4.6; c.stroke(); c.fillStyle = '#f6f2e2'; c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(-4.6, -1, 3.5, 0, 7); c.arc(4.6, -1, 3.5, 0, 7); c.fill(); c.fillRect(-2.6, 8, 1.4, 4); c.fillRect(1.2, 8, 1.4, 4); c.restore(); }
/* over the head of whoever a drum or a flute has stirred up: two crossed swords on a blue spark. And the notes around the musician */
let plate = null; A.swords = function (c, x, y, k) {
  if (!plate) { plate = A.canvas(112, 112); const p = plate.getContext('2d'); p.translate(56, 56); p.scale(2, 2); const g = p.createRadialGradient(0, 0, 3, 0, 0, 27); g.addColorStop(0, 'rgba(190,240,255,.95)'); g.addColorStop(0.5, 'rgba(40,130,255,.8)'); g.addColorStop(1, 'rgba(30,90,255,0)'); p.fillStyle = g; p.beginPath(); for (let i = 0; i < 16; i++) { const a = i * PI / 8, r = i % 2 ? 15 : i % 4 ? 22 : 27; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); p.fill(); p.lineCap = 'round';
    for (const d of [-1, 1]) { p.save(); p.scale(d, 1); p.rotate(0.72); for (const [col, w] of [[INK, 9], ['#ffffff', 5]]) { p.strokeStyle = col; p.lineWidth = w; p.beginPath(); p.moveTo(0, 7); p.lineTo(0, -17); p.stroke(); } for (const [col, w] of [[INK, 7.6], ['#ffce4a', 3.8]]) { p.strokeStyle = col; p.lineWidth = w; p.beginPath(); p.moveTo(0, 16); p.lineTo(0, 9); p.moveTo(-6, 8); p.lineTo(6, 8); p.stroke(); } p.restore(); } }
  c.drawImage(plate, x - 28 * k, y - 28 * k, 56 * k, 56 * k);
};
let note = null; A.note = function (c, x, y, k, a, two) {
  if (!note) { note = [0, 1].map(n => { const q = A.canvas(80, 80), p = q.getContext('2d'); p.translate(40, 40); p.scale(2, 2); p.lineCap = p.lineJoin = 'round'; const draw = (col, w) => { p.strokeStyle = p.fillStyle = col; p.lineWidth = w; const L1 = n ? [[-7, 8], [5, 5]] : [[-3, 8]]; for (const [X, Y] of L1) { p.save(); p.translate(X, Y); p.rotate(-0.4); p.beginPath(); p.ellipse(0, 0, 4.4, 3.2, 0, 0, 7); p.fill(); p.stroke(); p.restore(); p.beginPath(); p.moveTo(X + 3.8, Y - 1); p.lineTo(X + 3.8, Y - 17); p.stroke(); } p.beginPath(); if (n) { p.moveTo(-3.2, -9); p.lineTo(8.8, -12); p.moveTo(-3.2, -5); p.lineTo(8.8, -8); } else { p.moveTo(0.8, -9); p.quadraticCurveTo(8, -6, 6, 1); } p.stroke(); }; draw(INK, 5.4); draw('#ffffff', 2); return q; }); }
  c.save(); c.globalAlpha *= a; c.drawImage(note[two ? 1 : 0], x - 20 * k, y - 20 * k, 40 * k, 40 * k); c.restore();
};
const puffs = {};
function puffOf(col) { let s = puffs[col]; if (s) return s; s = puffs[col] = A.canvas(96, 96); const x = s.getContext('2d'), r = L.rng(col.length * 7 + 3); for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = r() * 22, R = 13 + r() * 13, X = 48 + Math.cos(a) * d, Y = 48 + Math.sin(a) * d * 0.9, g = x.createRadialGradient(X - R * 0.2, Y - R * 0.3, 1, X, Y, R), k = 0.5 - (Y - 48) / 60; g.addColorStop(0, A.rgba(A.lit(col, Math.max(0, k * 0.5)), 0.62)); g.addColorStop(0.6, A.rgba(A.dim(col, Math.max(0, 0.2 - k * 0.2)), 0.34)); g.addColorStop(1, A.rgba(col, 0)); x.fillStyle = g; x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill(); } return s; }
/* the battle camera: this much closer than the menus, with this line of the scene at the top of the screen */
const Z = A.ZOOM = 1.15, Y0 = A.TOPY = 111, UNDER = Y0 + 112 / Z;
class View {
  constructor(b, stage) {
    this.b = b; this.S = A.scene(stage, b.mode === 'rising'); this.amb = new A.Ambient(this.S.amb); this.cam = L.clamp(b.hero.x - (L.ui && L.ui.w || 1280) / Z / 2, W.left, W.len); this.t = 0;
    this.parts = []; this.rings = []; this.words = []; this.corpses = []; this.bolts = []; this.stuck = []; this.say = []; this.shake = 0; this.flash = 0; this.flashC = '#fff'; this.hpSeen = b.hero.hp; this.gateMsg = 0; this.vig = 0; this.pop = {}; this.fly = []; this.noB = 0; this.warn = [];
    /* redK: he was hit while nearly dead. dark: an ability or lightning, the sky goes dark violet for as many seconds. souls: allies who fell. suns: abilities. rounds: healers' rings. bubbles: the bell. shock: who was struck by lightning, and for how much longer it shows */
    this.redK = this.dark = this.gleam = 0; this.souls = []; this.suns = []; this.rounds = []; this.bubbles = []; this.shock = new Map(); this.ringT = 9;
    const v = L.save[b.mode].up; this.heroOpt = b.mode === 'rising' ? { z: 1 } : L.heroLook(v); this.blade = L.bladeOf(b.mode, b.cfg.hero.swordLv); this.dart = L.dartOf(b.mode, b.cfg.hero.bowLv); this.flip = b.mode === 'rising';
  }
  lift(x) { const q = (x - 935) / 235; return Math.abs(q) < 1 ? 9 * (1 - q * q) : 0; }      /* the bridge is arched */
  /* what a better sword or bow adds to a hit. y: from the top of the picture */
  bite(e, y) {
    const sw = e.by === 'sword' || e.by === 'cut', q = sw ? this.blade : e.by === 'bow' ? this.dart : null; if (!q || !(q.fire || q.tip)) return; const n = sw ? q.spark || 0 : q.ball ? 0 : 4 + 2 * q.s; if (n) this.part(e.x, y, Math.round(n), L.sparkOf(q), { v: 300 + 60 * q.s, r: 3.4 + q.s, l: 0.36, add: 1 });
    if (!sw && q.puff && !(this.t - (this.puffT || -9) < 0.25)) { this.puffT = this.t; this.reek(e.x, e.y, 1); }
  }
  felled() { for (let i = 0; i < 4; i++) this.part((L.POLEX - 60 - i * 70 - this.cam - this.vw / 2) * A.FAR + this.vw / 2 + this.cam, A.GATEY - 6, 5, 'smoke', { v: 120, g: -30, r: 13, grow: 34, l: 0.8 }); }
  /* smoke that hangs where it was made for about two seconds */
  reek(x, y, k) { for (let i = 0; i < 4; i++) this.parts.push({ x: x + (rnd() - 0.5) * 50 * k, y: A.GY - y + (rnd() - 0.5) * 40 * k, vx: (rnd() - 0.5) * 16, vy: -10 - rnd() * 10, g: -4, t: 0, l: 1.6 + rnd() * 0.7, r: (15 + rnd() * 10) * k, c: ['#b8b0c0', '#8a8494'][i % 2], k: 0, grow: 13 * k, add: 0, soft: 1 }); }
  part(x, y, n, k, o) { o = o || {}; if (this.parts.length > 260) n = Math.min(n, 3); const cs = PCOL[k]; for (let i = 0; i < n; i++) { const a = o.a === undefined ? rnd() * 6.283 : o.a + (rnd() - 0.5) * (o.w || 1), s = (o.v || 160) * (0.35 + rnd() * 0.9); this.parts.push({ x: x + (rnd() - 0.5) * (o.sx || 14), y: y + (rnd() - 0.5) * (o.sy || 14), vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: o.g === undefined ? 420 : o.g, t: 0, l: (o.l || 0.5) * (0.6 + rnd() * 0.7), r: (o.r || 5) * (0.5 + rnd() * 0.9), c: cs[Math.floor(rnd() * cs.length)], k: o.k || 0, grow: o.grow || 0, add: o.add }); } }
  ring(x, y, r, col, l, w, flat) { this.rings.push({ x, y, r, col, l: l || 0.35, w: w || 10, t: 0, flat }); }
  stars(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, v = 150 + rnd() * 190; this.parts.push({ k: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 260, t: 0, l: 0.45 + rnd() * 0.3, r: 13 + rnd() * 14, c: '#ffe62e', grow: 0, sp: (rnd() - 0.5) * 12 }); } }
  word(s, x, y, o) { if (this.words.length > 26) this.words.shift(); this.words.push(Object.assign({ s, x, y, t: 0, l: 0.7, size: 30, col: '#fff', vy: 60, rot: (rnd() - 0.5) * 0.3 }, o)); }
  announce(a, b, c, boss, kind) { this.say = [{ a, b, c, boss, kind, t: 0, l: boss ? 2.6 : c ? 2.4 : 1.9, k: kind === 'good' ? 0.6 : boss || c || this.big ? 1 : 0.74 }]; this.big = 0; }

  /* the things both views show at length: near-death, a fallen friend, an ability, lightning, a healer, the bell */
  omen(e) {
    const h = this.b.hero;
    if (e.t === 'ouch') { if (h.hp > 0 && h.hp < h.mhp * 0.1 && !h.ghost) this.redK = this.redK < 0.35 ? 1 : Math.max(this.redK, 0.62); }
    else if (e.t === 'die') { if (e.team === 0 && e.lead) this.souls.push({ x: e.x, y: e.y || 0, z: e.z || 0, t: 0, l: 1.15, k: e.lead >= 30 ? 1.3 : e.lead <= 5 ? 0.72 : 1 }); }
    else if (e.t === 'ability') { const bite = e.id === 'drain'; this.suns.push({ x: e.x, t: 0, l: bite ? 1.1 : 1.9, k: bite ? 0.5 : 1 }); if (!bite) this.dark = 3.1; }
    else if (e.t === 'zap') { this.dark = Math.max(this.dark, 1.5); if (e.uid) this.shock.set(e.uid, 0.55); }
    else if (e.t === 'healring') this.rounds.push({ x: e.x, r: e.r, t: 0, l: 1, green: e.id === 'hag' });
    else if (e.t === 'bell') { this.ringT = 0; this.bubbles.push({ x: e.x, t: 0, l: 1 }); }
  }
  /* reads what happened in the battle */
  event(e) {
    const Y = A.GY, set = L.save.set, big = v => { if (set.shake && !L.calm) this.shake = Math.min(18, Math.max(this.shake, v)); };
    switch (e.t) {
      case 'say': this.big = 1; this.announce(e.a, e.b, e.c, e.boss, e.kind); if (e.boss) big(8); break;
      case 'horn': case 'charge': case 'raidover': case 'captain': case 'capdown': case 'bite': case 'sweet': case 'soon': case 'flawless': this.moment(e, Y, big, set.words); break;
      case 'hit': {
        const y = Y - e.y, hu = this.b.units.find(u => u.uid === e.uid); if (hu && !this.three) { const h = this.b.hero, by = e.by, dir = e.dirn || (e.x >= h.x ? 1 : -1); let how = e.shot ? 'shot' : by === 'sword' ? h.move ? h.move === 'slam' ? 'over' : 'back' : ['over', 'back', 'back', 'over'][h.combo] : by === 'ally' && e.uid % 2 ? 'over' : 'back'; if (how === 'back' && dir * hu.face > 0) how = 'over'; hu._give = { how, k: by === 'ally' ? 0.6 : e.crit ? 1.2 : 1, at: this.t }; } if (e.team === 1) this.part(e.x, y, e.crit ? 9 : 5, this.b.mode === 'rising' ? 'bloodH' : 'blood', { v: 190, r: 4.6 }); this.part(e.x, y, e.crit ? 7 : 3, 'spark', { v: 260, r: 3.4, g: 100, l: 0.26, add: 1 });
        if (e.team === 1 && (e.crit || (e.by === 'sword' && rnd() < 0.5))) this.stars(e.x, y - 10, e.crit ? 4 : 2); if (e.team === 1) this.bite(e, y);
        /* no damage numbers: big yellow words for heavy blows, small ones now and then */
        if (set.words && e.team === 1) {
          if (e.crit && this.t - (this.wordT || -1) > 0.35) { this.wordT = this.t; this.word(L.pick(['BLAM!', 'KAPOW!', 'WHAM!', 'CRACK!']), e.x, y - 58, { size: 92, col: YEL, l: 0.8, vy: 26 }); }
          else if (!e.crit && (e.by === 'sword' || e.by === 'cut' || e.by === 'bow') && rnd() < 0.2) this.word(L.pick(e.by === 'bow' ? ['THWIP!', 'ZING!', 'THUNK!'] : ['SLASH!', 'WHACK!', 'CHOP!', 'SHING!']), e.x, y - 46, { size: 50, col: YEL });
        }
        break;
      }
      case 'swing': break;
      /* the sword in the player's hands, and what monsters are up to */
      case 'parry': this.ring(e.x, Y - e.y, 130, '#bfe8ff', 0.3, 34); this.part(e.x, Y - e.y, 16, 'spark', { v: 460, r: 5, l: 0.4, add: 1 }); this.stars(e.x, Y - e.y, 4); this.flash = 0.22; this.flashC = '#e8f6ff'; big(8); this.word('PARRY!', e.x, Y - e.y - 90, { size: 76, col: ['#ffffff', '#8ad8ff', '#3a8ae0'], l: 0.9, vy: 30 }); break;
      case 'ting': this.part(e.x, Y - e.y, 7, 'spark', { v: 300, r: 4, l: 0.28, add: 1 }); if (set.words && rnd() < 0.5) this.word('TING!', e.x, Y - e.y - 50, { size: 36, col: ['#fff', '#b8e0ff'] }); break;
      case 'smash': this.ring(e.x, Y, e.r * 1.2, e.foe ? 'rgba(255,130,60,.9)' : 'rgba(200,236,255,.95)', 0.36, 16, 1); this.part(e.x, Y - 4, 14, 'dirt', { v: 320, a: -PI / 2, w: 2.2, r: 6 }); this.part(e.x, Y - 6, 8, 'smoke', { v: 130, g: -20, r: 15, grow: 30, l: 0.6 }); big(e.foe ? 9 : 11); break;
      case 'fury': this.flash = 0.4; this.flashC = '#e8d0ff'; this.announce('moon', 'cut!', ''); big(12); break;
      case 'move': this.part(e.x, Y - 6, 7, 'smoke', { v: 110, g: -20, r: 12, grow: 22, l: 0.4 }); break; case 'noblade': this.noB = 0.5; if (set.words) this.word('WAIT!', e.x, Y - 190, { size: 26, col: ['#fff', '#9ac8ff'], l: 0.5 }); break;
      case 'dodge': if (this.t - (this.dg || -1) > 0.8) { this.dg = this.t; if (set.words) this.word('DODGED!', e.x, Y - 190, { size: 38, col: ['#fff', '#b8ff9a'] }); } break; case 'break': if (set.words) this.word('BREAK!', e.x, Y - 170, { size: 60, col: ['#fff8d0', '#ffb02a', '#e0600a'], l: 0.9 }); this.part(e.x, Y - 90, 12, 'spark', { v: 360, l: 0.4, add: 1 }); big(6); break;
      case 'rage': if (set.words) this.word('GRRR!', e.x, Y - 200, { size: 48, col: ['#ffd0a0', '#ff3a1a'], l: 1 }); break; case 'webbed': if (set.words) this.word('STUCK!', e.x, Y - 190, { size: 40, col: ['#fff', '#d8c8ff'] }); break; case 'tell': this.warn.push({ uid: e.uid, big: e.big, t: 0, l: 0.75 }); break;
      case 'thud': case 'rush': case 'land': this.part(e.x, Y - 2, e.big ? 9 : 4, 'smoke', { v: 100, g: -20, r: e.big ? 17 : 10, grow: 20, l: 0.4 }); if (e.big) big(5); break; case 'vanish': case 'hex': this.part(e.x, Y - 80, 10, 'dark', { v: 100, r: 11, grow: 24, l: 0.5, sy: 80 }); break;
      case 'beam': this.bolts.push({ h: 1, x1: e.x, x2: e.x2, y: Y - e.y, t: 0, l: 0.14, s: 1, col: '#ffb06a' }); break; case 'volley': for (let i = 0; i < 6; i++) this.stuck.push({ k: 'arrow', x: e.x + (rnd() - 0.5) * e.r * 1.6, d: rnd() < 0.5 ? 1 : -1, kind: 'arrow', t: 0, l: 1.4, z: rnd() * 40 - 20 }); big(3); break;
      case 'stomp': this.part(e.x, Y - 2, 7, 'smoke', { v: 120, a: -PI / 2, w: 2.8, g: -20, r: 8, grow: 20, l: 0.42 }); this.part(e.x, Y - 2, 5, 'dirt', { v: 190, a: -PI / 2, w: 2, r: 3.6 }); big(3.5); break;
      case 'clash': this.part(e.x, Y - 60, 4, 'spark', { v: 200, r: 3, l: 0.2, add: 1 }); break;
      case 'slam': this.part(e.x, Y - 4, 12, 'dirt', { v: 240, a: -PI / 2, w: 2.2, r: 6 }); this.part(e.x, Y - 6, 7, 'smoke', { v: 90, g: -20, r: 15, grow: 26, l: 0.6 }); this.ring(e.x, Y, 120, 'rgba(255,240,200,.8)', 0.35, 9, 1); big(9); break;
      case 'boom': { const mine = e.by === 'bow' ? this.dart : null, y = Y - (e.y || 40), r = e.r * (mine && mine.ball ? 0.9 * mine.ball : 1); if (mine) { this.part(e.x, y, 5 + Math.round(5 * mine.ball), L.sparkOf(mine), { v: 320 * Math.sqrt(mine.ball), r: 5 * Math.sqrt(mine.ball), l: 0.5, add: 1 }); if (set.words && this.t - (this.boomT || -9) > 0.55) { this.boomT = this.t; this.word(L.pick(['BOOM!', 'FWOOM!', 'BLAM!', 'KABOOM!']), e.x, y - 52, { size: 54 + 11 * mine.ball, col: this.b.mode === 'rising' ? ['#f4ffe0', '#8aff5a', '#1a9a3a'] : ['#fff6c0', '#ffb02a', '#ff4a12'], l: 0.6, vy: 30 }); } } this.ring(e.x, y, r * 1.15, '#fff2b0', 0.32, r * 0.3); this.ring(e.x, y, r * 0.8, '#ff8a2a', 0.26, r * 0.4); this.part(e.x, y, e.small ? 9 : 22, 'spark', { v: e.small ? 240 : 420, r: e.small ? 5 : 8, l: 0.5, add: 1 }); this.part(e.x, y, e.small ? 4 : 12, 'smoke', { v: 110, g: -60, r: e.small ? 13 : 22, grow: 34, l: 0.8 }); if (!e.small) { big(12); /* a ball of fire, then grey smoke */ for (let i = 0; i < 13; i++) { const a = rnd() * 6.283, v = e.r * (0.7 + rnd() * 1.1); this.parts.push({ x: e.x + Math.cos(a) * 14, y: y + Math.sin(a) * 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 30, g: -40, t: 0, l: 0.36 + rnd() * 0.24, r: e.r * (0.2 + rnd() * 0.12), c: ['#ff7a14', '#ffb52a', '#c8340a'][i % 3], k: 0, grow: e.r * 0.5 }); } this.reek(e.x, 96, 2.2); if (set.words && this.t - (this.kaT || -9) > 0.35) { this.kaT = this.t; this.word(L.pick(['BOOM!', 'KABOOM!', 'KRAKOOM!']), e.x, y - 150, { size: 84, col: YEL, l: 0.9, vy: 24 }); } } break; }
      case 'zap': { const y = Y - e.y; this.bolts.push({ x: e.x, y0: -20, y1: y - 10, t: 0, l: 0.24, s: rnd() * 1e4 | 0, col: '#fff6a0' }); this.part(e.x, y - 30, 10, 'spark', { v: 300, r: 4, add: 1 }); this.flash = Math.max(this.flash, 0.28); this.flashC = '#fff8d0'; if (set.words && rnd() < 0.4) this.word('ZZAP!', e.x, y - 100, { size: 48, col: ['#ffffff', '#ffe04a'] }); big(4); break; }
      case 'hands': this.stuck.push({ k: 'hands', x: e.x, t: 0, l: 1.6 }); this.part(e.x, Y, 10, 'dirt', { v: 210, a: -PI / 2, w: 1.6 }); break;
      case 'bolt': { const x1 = e.x, x2 = e.x2, y = Y - e.y; this.bolts.push({ h: 1, x1, x2, y, t: 0, l: 0.26, s: rnd() * 1e4 | 0, col: '#ffe86a' }); this.part(x2, y, 8, 'spark', { v: 260, add: 1 }); big(4); break; }
      case 'ice': this.part(e.x, Y - e.y, 9, 'ice', { v: 170, r: 5 }); if (set.words && rnd() < 0.3) this.word('FREEZE!', e.x, Y - e.y - 60, { size: 36, col: ['#ffffff', '#6ad4ff'] }); break;
      case 'block': this.part(e.x - 20, Y - 60, 5, 'spark', { v: 180, r: 3, l: 0.2, add: 1 }); if (set.words && rnd() < 0.4) this.word('CLANK!', e.x, Y - 150, { size: 34, col: ['#fff', '#b8c8d8'] }); break;
      case 'heal': this.part(e.x, Y - e.y, 9, 'heal', { v: 70, g: -150, r: 5, l: 0.8, k: 'plus', sx: 50 }); break;
      case 'arm': this.part(e.x, Y - 70, 10, 'holy', { v: 160, r: 4, add: 1 }); this.word('ARMED!', e.x, Y - 170, { size: 34, col: ['#fff', '#ffc93f'] }); break;
      case 'rise': case 'call': if (e.t === 'rise') this.part(e.x, Y, 12, 'dirt', { v: 200, a: -PI / 2, w: 1.4 }); else this.part(e.x, Y - 70, 12, 'holy', { v: 170, r: 5, add: 1 }); break;
      case 'ouch': this.part(this.b.hero.x, Y - 80, 6, this.b.mode === 'rising' ? 'blood' : 'bloodH', { v: 200, r: 4 }); this.vig = 0.5; big(5); if (set.words && rnd() < 0.4) this.word(L.pick(['OOF!', 'OUCH!', 'HEY!']), e.x, Y - 180, { size: 46, col: ['#ffd0c0', '#ff3a2a'] }); break;
      case 'gatewarn': this.gateMsg = 2.4; break;
      case 'gatehit': this.part(e.x - 60, Y - 90, 5, 'spark', { v: 160, r: 4 }); this.gateMsg = Math.max(this.gateMsg, 1.4); big(3); break;
      case 'gatefall': this.ring(W.gate, Y - 180, 340, '#8ae8ff', 0.8, 70); this.part(W.gate, Y - 180, 40, 'spark', { v: 520, r: 8, l: 1, add: 1 }); big(18); break;
      case 'down': break;
      case 'revive': this.ring(e.x, Y - 60, 620, '#fff2b0', 0.7, 80); this.ring(e.x, Y - 60, 400, '#ffb03a', 0.6, 60); this.flash = 0.7; this.flashC = '#fff6d0'; this.part(e.x, Y - 60, 40, 'holy', { v: 520, r: 7, l: 0.9, add: 1 }); this.announce('back on', 'your feet!', ''); big(14); break;
      case 'die': { if (e.id === 'hTa') { this.part(e.x, Y - 50, 12, 'dirt', { v: 260, r: 5, sy: 90 }); break; } if (e.team === 1 && this.b.mode === 'classic') this.parts.push({ k: 'skull', x: e.x, y: Y - e.y - 96 * e.scale, vx: (rnd() - 0.5) * 24, vy: -64, g: -20, t: 0, l: 1.15, r: e.big ? 22 : 14, grow: 0 }); this.part(e.x, Y - e.y - 50 * e.scale, e.big ? 22 : 8, 'smoke', { v: e.big ? 170 : 90, g: -30, r: e.big ? 24 : 13, grow: 24, l: 0.7 }); if (e.team === 1) { const k = e.big ? 1.6 : e.by === 'sword' || e.by === 'cut' || e.by === 'bow' ? 1 : 0.6; this.part(e.x, Y - e.y - 60 * e.scale, Math.round(5 * k), 'gore', { v: 70 * k, g: -14, r: 26 * k, grow: 58 * k, l: 0.9, sx: 40 * k, sy: 40 * k }); } else if (e.lead) this.part(e.x, Y - e.y - 60, 9, 'red', { v: 90, g: -20, r: 26, grow: 60, l: 0.9, sx: 40, sy: 40 }); if (e.big) { big(12); this.ring(e.x, Y - 60, 220, '#fff', 0.4, 30); if (set.words && e.team === 1) this.word('K.O.!', e.x, Y - 230, { size: 84, col: ['#fff6b0', '#ff5a1a'], l: 1.3 }); } break; }
      case 'take': this.take(e); break;
      case 'stick': if (e.kind !== 'bullet') { this.stuck.push({ k: 'arrow', x: e.x + (rnd() - 0.5) * 30, d: e.dirn, kind: e.kind, t: 0, l: 1.6, z: rnd() * 40 - 20 }); if (this.stuck.length > 30) this.stuck.shift(); } break;
      case 'fizz': this.word('NOBODY THERE', e.x, Y - 160, { size: 30, col: '#fff' }); break;
      case 'drowse': this.flash = 0.35; this.flashC = '#6a7aff'; this.announce('getting', 'sleepy…', ''); break;
      case 'pray': this.ring(e.x, Y - 90, 260, '#fff2a0', 0.6, 40); if (e.ok) this.announce(this.b.mode === 'rising' ? 'rise' : 'prayer', this.b.mode === 'rising' ? 'again!' : 'answered!', ''); else this.announce('chicken', 'blessing!', ''); break;
      case 'drain': this.fly.push({ k: 'blood', x: e.x, y: Y - 80, x2: e.x2, t: 0, l: 0.45 }); this.part(e.x, Y - 80, 10, 'bloodH', { v: 200 }); if (set.words) this.word('SLURP!', e.x, Y - 170, { size: 40, col: ['#ffd0d0', '#e01a30'] }); break;
      case 'deathless': this.flash = 0.35; this.flashC = '#b04aff'; this.announce('death takes', 'a break!', ''); break;
      case 'ability': this.pop['ab' + e.id] = 0.4; if (e.id === 'cut') { this.ring(e.x, Y - 70, 130, '#b8f4ff', 0.3, 26); if (set.words) this.word('SLASH!', e.x + e.dir * 230, Y - 214, { size: 64, col: ['#ffe0c0', '#ff5a2a', '#b01010'], l: 0.7, vy: 14 }); } else if (e.id === 'thunder') { this.announce('thunder', 'call!', ''); } else if (e.id === 'wind') this.announce('whirl', 'wind!', ''); else if (e.id === 'stampede') { this.announce('stampede!', '', ''); big(8); } else if (e.id === 'dragon') { this.announce('bone', 'dragon!', ''); big(8); } else if (e.id === 'graves') this.announce('grasping', 'graves!', ''); break;
      case 'leadup': this.pop.lead = 0.6; this.announce(this.b.mode === 'rising' ? 'more' : 'level', this.b.mode === 'rising' ? 'brains!' : 'up!', ''); break;
      case 'eat': this.part(this.b.hero.x, Y - 90, 14, 'heal', { v: 110, g: -130, r: 6, l: 0.9, k: 'plus', sx: 60 }); this.word(e.k === 'rice' || e.k === 'feast' ? 'YUM!' : 'AAAH!', this.b.hero.x, Y - 190, { size: 44, col: ['#fff', '#8af05a'] }); break;
      case 'chicken': this.part(e.x, Y - 40, 8, 'leaf', { v: 160, r: 4 }); break;
      case 'bell': this.S.ring = 1; break;
      case 'healring': break;
      case 'pray0': break;
      case 'wind': break; case 'whiff': if (set.words) this.word('MISSED!', e.x, Y - 176, { size: 38, col: ['#f4ffd8', '#8ae04a', '#1a7a2a'], l: 0.7 }); break;
      case 'won': this.big = 1; this.announce('wave', 'cleared!', ''); break;
    }
  }
  /* big attacks and the timing of the sword: the same in both views, which bring their own puffs and flashes */
  moment(e, Y, big, words) {
    const h = this.b.hero;
    switch (e.t) {
      case 'horn': this.flash = 0.3; this.flashC = '#4a0a14'; big(6); break;
      case 'charge': this.rumble = 1.6; big(9); break;
      case 'raidover': this.flash = 0.25; this.flashC = '#fff2c0'; this.part(h.x, Y - 90, 18, 'holy', { v: 240, r: 5, l: 0.8, add: 1 }); break;
      case 'captain': break;
      case 'capdown': this.flash = 0.3; this.flashC = '#fff0c0'; big(12); this.ring(e.x, Y - 60, 420, '#ffd84a', 0.6, 40); this.part(e.x, Y - 80, 26, 'holy', { v: 420, r: 6, l: 0.9, add: 1 }); this.word('CAPTAIN DOWN!', e.x, Y - 318, { size: 62, col: ['#fff6b0', '#ffb01a', '#e05a0a'], l: 1.5, vy: 26 }); break;
      case 'bite': this.warned(e); if (words) this.word(L.pick(['ENOUGH!', 'GRAAH!', 'RAAH!']), e.x, Y - 200, { size: 40, col: ['#ffd0a0', '#ff3a1a'], l: 0.7 }); this.ring(e.x, Y - 70, 110, '#ff5a3a', 0.28, 16); break;
      case 'sweet': this.beatK = 1; this.ring(e.x + h.face * 40, Y - 84 - (h.sky || 0), 74, '#ffe88a', 0.22, 10); if (words) this.word(e.n > 1 ? 'PERFECT ×' + e.n : 'PERFECT!', e.x - h.face * 20, Y - 214 - (h.sky || 0), { size: 32 + Math.min(4, e.n) * 4, col: ['#ffffff', '#ffe04a', '#f0a010'], l: 0.55, vy: 50 }); break;
      case 'soon': if (this.t - (this.soonT || -9) > 0.7) { this.soonT = this.t; this.word('TOO SOON', e.x, Y - 200, { size: 27, col: ['#ffffff', '#c8b0b8'], l: 0.6, vy: 24 }); } break;
      case 'flawless': this.flash = 0.2; this.flashC = '#fff6d0'; this.word('FLAWLESS!', e.x, Y - 236, { size: 70, col: ['#ffffff', '#ffe04a', '#ff8a1a'], l: 1, vy: 26 }); big(7); break;
    }
  }
  warned(e) { this.warn.push({ uid: e.uid, big: e.big, t: 0, l: 0.7 }); }
  /* the air turns red while a big attack is on */
  mood(c, vw, dt) {
    const k = this.b.storm || 0; if (this.rumble > 0) { this.rumble -= dt; if (L.save.set.shake && !L.calm) this.shake = Math.max(this.shake, 5 * Math.min(1, this.rumble)); } if (k < 0.02) return; const g = c.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, 'rgba(74,2,14,' + 0.74 * k + ')'); g.addColorStop(0.4, 'rgba(120,8,10,' + 0.32 * k + ')'); g.addColorStop(0.72, 'rgba(90,6,14,' + 0.2 * k + ')'); g.addColorStop(1, 'rgba(50,2,20,' + 0.5 * k + ')'); c.fillStyle = g; c.fillRect(-2, -2, vw + 4, 724);
    if (!L.calm) { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const s = 34 + (i * 37 % 50), x = ((i * 173.7 - this.t * (60 + i % 5 * 22)) % (vw + 80) + vw + 80) % (vw + 80) - 40, y = 560 - ((this.t * s + i * 91) % 520), a = Math.sin(((this.t * s + i * 91) % 520) / 520 * PI) * k; c.globalAlpha = a * 0.8; A.halo(c, x + Math.sin(this.t * 2 + i) * 14, y, 7 + i % 3 * 2.5, '#ff7a2a'); } c.restore(); }
  }
  take(e) {
    const n = { coin: 'coin', gem: 'gem', ball: 'balls', flag: 'lead', present: 'present' }[e.kind]; this.fly.push({ k: 'got', ic: n, tint: e.kind === 'present' ? e.v : '', x: e.x, y: A.GY - e.y, t: 0, l: 0.5 }); this.part(e.x, A.GY - 40, 4, 'holy', { v: 130, r: 3, l: 0.3, add: 1 });
    if (e.kind === 'gem') this.word('+1 GEM', e.x, A.GY - 160, { size: 34, col: ['#fff', '#4ad4ff'], rot: 0, l: 1 }); else if (e.kind === 'present') this.word('PRESENT!', e.x, A.GY - 170, { size: 40, col: ['#fff', '#ffc93f'], rot: 0, l: 1.1 });
  }

  step(dt, vw) {
    this.t += dt; const b = this.b, h = b.hero, ww = this.vw = vw / Z;
    for (const e of b.ev) { this.omen(e); this.event(e); L.sound && L.sound.event(e, this); } b.ev.length = 0;
    if (this.lost !== undefined) { const t0 = this.lost; this.lost += dt; if (t0 < 0.95 && this.lost >= 0.95) { this.shake = Math.max(this.shake, 12); L.sound && L.sound.play('slam'); this.felled(); } }
    /* his feet, one soft step for every 66 paces of ground */ if (h.anim === 'run' && !(h.sky > 4) && !h.ghost) { this.walked = (this.walked || 0) + Math.abs(h.x - (this.stepX === undefined ? h.x : this.stepX)); if (this.walked > 66) { this.walked -= 66; L.sound && L.sound.event({ t: 'step', x: h.x, wood: h.x > W.bridge[0] && h.x < W.bridge[1] }, this); } } this.stepX = h.x;
    const want = L.clamp((this.lost !== undefined ? 150 : h.x) - ww / 2, W.left, W.len + 170 - ww), k = Math.min(1, dt * (this.lost !== undefined ? 3 : 10)); this.dcam = (want - this.cam) * k; this.cam += this.dcam;
    this.shake *= Math.pow(0.02, dt); if (this.shake < 0.3) this.shake = 0; this.flash = Math.max(0, this.flash - dt * 2.2); this.vig = Math.max(0, this.vig - dt); this.gateMsg = Math.max(0, this.gateMsg - dt); if (this.S.ring) this.S.ring = Math.max(0, this.S.ring - dt * 0.5);
    for (const q in this.pop) { this.pop[q] -= dt; if (this.pop[q] <= 0) delete this.pop[q]; }
    const age = a => { for (let i = a.length - 1; i >= 0; i--) { a[i].t += dt; if (a[i].t >= a[i].l) a.splice(i, 1); } };
    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.vx *= 1 - dt * 1.6; p.r += p.grow * dt; } age(this.parts); age(this.rings); age(this.words); age(this.bolts); age(this.stuck); age(this.say); age(this.fly); age(this.warn); this.noB = Math.max(0, this.noB - dt); age(this.souls); age(this.suns); age(this.rounds); age(this.bubbles); if (this.gleam > 0 && !this.three) { this.gleam -= dt; for (let i = 0; i < 2; i++) if (rnd() < 0.6) { const a = rnd() * PI, r = 92 + rnd() * 40; this.part((W.gate - this.cam - this.vw / 2) * A.FAR + this.vw / 2 + this.cam + Math.cos(a) * r, A.GATEY - 120 - Math.sin(a) * r, 1, 'holy', { v: 40, g: 60, r: 6, l: 0.7, add: 1 }); } } this.redK = Math.max(0, this.redK - dt); this.dark = Math.max(0, this.dark - dt); this.ringT += dt; for (const [k, v] of this.shock) if (v <= dt) this.shock.delete(k); else this.shock.set(k, v - dt);
    for (const w of this.words) { w.y -= w.vy * dt * (1 - w.t / w.l * 0.6); }
    this.hpSeen += (h.hp - this.hpSeen) * Math.min(1, dt * 5);
    /* a few bursts that come from things that are still going on */
    if (rnd() < dt * 30) for (const u of b.units) { if (!u.alive) continue; if (u.burnT > 0 && rnd() < 0.3) this.part(u.x, A.GY - u.y - 50 * u.scale, 1, 'spark', { v: 50, g: -240, r: 6, l: 0.5, sx: 40, add: 1 }); if (u.id === 'whF' && rnd() < 0.7) this.part(u.x, A.GY - 80, 1, 'spark', { v: 40, g: -260, r: 9, l: 0.5, sx: 110, sy: 110, add: 1 }); if (u.root > 0 && rnd() < 0.2) this.part(u.x, A.GY, 1, 'dirt', { v: 90, a: -PI / 2, w: 1.5 }); }
    if (h.anim === 'run' && rnd() < dt * 16) this.part(h.x - h.face * 14, A.GY - 2, 1, 'smoke', { v: 40, g: -30, r: 6, grow: 14, l: 0.4 });
  }

  unit(c, u, x) {
    const b = this.b, up = u.y + (u.h || 0), Y = A.GY + u.z * 1.02 - up - this.lift(u.x), st = u._st || (u._st = { atk: {} }); st.anim = !u.alive ? 'die' : u.frozen > 0 ? 'idle' : u.anim; st.t = u.alive ? u.at : u.dieT; st.atk.t = u.atkT; st.atk.wind = u.wind; st.atk.end = u.atkD; st.combo = u.multi > 1 ? u.hits % 3 : u.uid % 3; st.x = u.x; st.col = null; st.give = u._give ? { how: u._give.how, k: u._give.k, t: this.t - u._give.at } : null; st.spark = st.fire = null;
    if (u.multi > 1 && u.alive && u.atkT >= 0) { st.atk = { t: (u.atkT - (u.hits > 0 ? u.wind + (u.hits - 1) * 0.24 : 0)) + (u.hits > 0 ? 0.02 : 0), wind: u.hits ? 0.22 : u.wind, end: u.hits ? 0.4 : u.wind + 0.2 }; }
    if (FLAT[st.anim]) { const a = u.act, to = FLAT[st.anim]; if (to === 'atk' && a) { const w = a.d.wind || 0.5; st.atk = { t: a.p === 0 ? Math.min(0.96, a.t / w) * 0.4 : 0.4 + a.t, wind: 0.4, end: 0.9 }; } st.anim = to; }
    if (u.lit > 0) { st.col = '#fff4d0'; st.colA = 0.5 + 0.4 * Math.sin(this.t * 70); } else if (this.shock.has(u.uid)) { st.col = '#07030f'; st.colA = 0.94; } else if (u.flash > 0 && (u.alive || u.dieT < 0.09)) { st.col = u.team ? '#ff3a2a' : '#ffffff'; st.colA = 0.5; } else if (u.frozen > 0) { st.col = '#6ac8ff'; st.colA = 0.62; } else if (b.drowseT > 0 && u.team === 1) { st.col = '#5a6aff'; st.colA = 0.24; } else if (u.team === 0 && b.deathlessT > 0) { st.col = '#b04aff'; st.colA = 0.26 + Math.sin(this.t * 9) * 0.08; } else if (u.slowT > 0) { st.col = '#7ad0ff'; st.colA = 0.26; } else if (u.giant) { const k = { blade: '#c8d8e8', iron: '#ffc93f', pike: '#8a4ae8' }[u.id]; if (k) { st.col = k; st.colA = 0.32; } }
    if (!u.alive && u.id === 'hTa') return;
    const opt = u.armed ? (u.id === 'farm' ? { w: 'sword' } : { gun: 1, t: 'g' }) : undefined;
    c.save(); c.translate(x, Y); const al = u.alive ? 1 : Math.max(0, 1 - Math.max(0, u.dieT - 0.42) * 2.6); c.globalAlpha = al;
    if (!u.fly || !u.alive) { c.fillStyle = 'rgba(12,6,24,.3)'; c.beginPath(); c.ellipse(0, up + 1, 30 * u.scale * (u.big ? 1.6 : u.horse ? 1.9 : 1), 7 * u.scale, 0, 0, 7); c.fill(); } else { c.fillStyle = 'rgba(12,6,24,.2)'; c.beginPath(); c.ellipse(0, up, 24, 6, 0, 0, 7); c.fill(); }
    if (u.rise > 0) { const q = u.rise / 0.7; c.beginPath(); c.rect(-120, -320, 240, 322); c.clip(); c.translate(0, q * 130); }
    if (!u.alive && u.fly) c.translate(0, Math.min(u.y, u.dieT * u.dieT * 700));
    if (u.face < 0) c.scale(-1, 1); if (u.scale !== 1) c.scale(u.scale, u.scale); if (u.lit > 0 && u.toss) { c.translate(0, -56); c.rotate(-(1 - u.lit / u.lit0) * 5); c.translate(0, 56); }
    const K = A.drawUnit(c, u.id === 'chicken' ? 'chicken' : u.id, opt, st, 1);
    c.restore();
    if (!u.alive) return;
    if (st.anim === 'atk' && u.area && !K.free) this.arc(c, u, x, Y, K);
    if (st.spark) this.part(u.x + (u.face * st.spark[0]), A.GY + st.spark[1] * u.scale, 1, 'spark', { v: 80, g: 60, r: 3.2, l: 0.24, add: 1 });
    if (u.stun > 0.25 || u.frozen > 0) { const hh = A.tall(u.id, u.scale); if (u.frozen > 0) { c.fillStyle = 'rgba(190,240,255,.42)'; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - 34, Y + 4); c.lineTo(x - 40, Y - hh * 0.5); c.lineTo(x - 16, Y - hh * 0.92); c.lineTo(x + 20, Y - hh * 0.86); c.lineTo(x + 40, Y - hh * 0.42); c.lineTo(x + 34, Y + 4); c.closePath(); c.fill(); c.stroke(); } }
    if (b.drowseT > 0 && u.team === 1 && (u.uid % 3 === Math.floor(this.t * 1.4) % 3)) A.text(c, 'z', x + 24, Y - A.tall(u.id, u.scale) - (this.t * 40 + u.uid * 9) % 34, { f: 'comic', size: 26, ol: 3, col: '#c8d4ff' });
    if (this.shock.has(u.uid)) this.bonesDraw(c, x, Y, A.tall(u.id, u.scale), u.face);
    if (u.boostT > b.time) A.swords(c, x, Math.max(UNDER + 20, Y - A.tall(u.id, u.scale) - 34), 0.92 + Math.sin(this.t * 6 + u.uid) * 0.07); if (u.k === 'buff') this.notes(c, x, Y - A.tall(u.id, u.scale) * 0.72, 1, u.uid);
    /* health bar */
    if (u.elite) A.text(c, (u.cap ? 'CAPTAIN' : u.elite.toUpperCase()), x, Math.max(UNDER, Y - A.tall(u.id, u.scale) - 10) - 13, { f: 'comic', size: 18, ol: 3, col: '#ffc05a' });
    if (u.hp < u.mhp - 0.5 || u.boss) { const hh = A.tall(u.id, u.scale), w = u.big ? 96 : 50, bx = x - w / 2, by = Math.max(UNDER, Y - hh - 10), q = L.clamp(u.hp / u.mhp, 0, 1); c.fillStyle = INK; c.fillRect(bx - 2.5, by - 2.5, w + 5, 11); c.fillStyle = '#3a2434'; c.fillRect(bx, by, w, 6); c.fillStyle = u.team ? '#ef3a2c' : '#5ad03a'; c.fillRect(bx, by, w * q, 6); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(bx, by, w * q, 2); }
  }
  arc(c, u, x, Y, K) { const p = (u.atkT - u.wind) / Math.max(0.05, u.atkD - u.wind); if (p < 0 || p > 0.6) return; const s = u.scale * (K.size || 1), a = 1 - p / 0.6; c.save(); c.translate(x, Y - 62 * s); if (u.face < 0) c.scale(-1, 1); c.globalAlpha = a * 0.75; c.globalCompositeOperation = 'lighter'; [[u.team ? '#ff9a4a' : '#6ab8ff', 34, 0.45], [u.team ? '#ffe0b0' : '#dff2ff', 20, 0.7], ['#ffffff', 8, 0.9]].forEach(q => { c.globalAlpha = a * q[2]; sickle(c, 88 * s, 84 * s, -2.0 + p * 1.5, 0.5 + p * 0.7, q[1] * s, q[0]); }); c.restore(); }
  /* The light a blade leaves behind it follows the tip exactly: the cut is replayed a moment back in time and the path filled in. */
  trail(c, h, back, k, t) {
    const B = this.blade, mad = h.fury >= 100, len = 70 * B.size + B.wide * 0.8, S = [[0.12, 0.25], [0.08, 0.2], [0.1, 0.32]][k], gone = 1 - L.clamp((t - S[1]) / (0.13 * B.life), 0, 1); if (t < S[0] || gone <= 0) return;
    const t1 = Math.min(t, S[1]), t0 = Math.max(S[0], t1 - (k === 2 ? 0.15 : 0.1) * B.life), n = k === 2 ? 22 : 14, P = [], base = mad ? L.FURY[0] : B.c, cols = [A.rgb(base), A.rgb(base, 0.6), '#ffffff'];
    for (let i = 0; i <= n; i++) {
      const q = t0 + (t1 - t0) * i / n;
      if (k === 2) { const a = A.spinAt(q), up = -66 - 10 * Math.sin((q - 0.1) / 0.2 * PI); P.push([[8, up], [8 + Math.cos(a) * 118, up + Math.sin(a) * 30 - Math.cos(a) * 9], Math.sin(a)]); } else { const r = A.bladeAt(k, q, len); P.push([r[0], r[1], 0]); }
    }
    c.save(); c.globalCompositeOperation = 'lighter';
    [[0.3, 1.04, cols[0], 0.5], [0.58, 1.02, cols[1], 0.62], [0.86, 1, cols[2], 1]].forEach(([in_, out, col, al]) => {
      c.fillStyle = col; for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1], w = i / n; if (k === 2 && (p[2] + q[2] < 0) !== !!back) continue; const g = u => (1 - (1 - in_) * Math.min(1, 0.25 + u)), e = (r, v) => [r[0][0] + (r[1][0] - r[0][0]) * v, r[0][1] + (r[1][1] - r[0][1]) * v], A1 = e(p, out), B1 = e(q, out), B2 = e(q, g(w + 1 / n)), A2 = e(p, g(w)); c.globalAlpha = al * gone * Math.pow((i + 1) / n, 1.3); c.beginPath(); c.moveTo(A1[0], A1[1]); c.lineTo(B1[0], B1[1]); c.lineTo(B2[0], B2[1]); c.lineTo(A2[0], A2[1]); c.fill(); }
    }); c.restore();
  }
  hero(c, x) {
    const h = this.b.hero, Y = A.GY + 6 - this.lift(h.x), st = this.hst || (this.hst = { atk: {} }), sw = h.atk === 'sword', q = sw ? L.CUTS[h.combo] : L.DRAW, cut = h.anim === 'atk' && sw, fire = this.blade.fire || h.fury >= 100, mv = cut && h.move, k = mv ? (mv === 'rise' ? 1 : 0) : h.combo % 3, T = cut && !mv && h.combo === 3 ? (h.atkT < 0.3 ? h.atkT * 0.6 : 0.18 + (h.atkT - 0.3) * 0.7) : h.atkT, up = Math.max(h.sky || 0, cut ? h.air || 0 : 0); const pw = h.castT > 0 && h.anim !== 'die' && h.anim !== 'hit'; st.anim = pw ? 'power' : h.anim; st.t = pw ? (1 - h.castT / h.castAll) * L.CAST.all : h.anim === 'die' ? h.at : h.anim === 'atk' ? h.at : this.t; st.atk.t = T; st.atk.wind = q.hit; st.atk.end = q.end; st.atk.cut = cut && !pw ? k : undefined; st.combo = h.combo; st.bow = !sw && h.anim === 'atk' && !pw; st.col = null; st.blade = this.blade; st.mad = h.fury >= 100;
    if (h.flash > 0) { st.col = '#ff5a4a'; st.colA = 0.4; } else if (h.safe > 0) { st.col = '#fff6c0'; st.colA = 0.3 + 0.25 * Math.sin(this.t * 22); } else if (this.b.deathlessT > 0) { st.col = '#b04aff'; st.colA = 0.24; } else if (h.slowT > 0) { st.col = '#7ad0ff'; st.colA = 0.4; } else if (h.ghost) { st.col = '#8ae4ff'; st.colA = 0.55; }
    /* the shadow stays on the ground and shrinks while he is in the air */
    const air = cut ? Math.max(0, -A.bladeUp(k, T)) / 40 + up / 90 : up / 90, skid = h.anim === 'run' ? 0 : L.clamp((h.vx || 0) / L.RUN, -1, 1);
    c.save(); c.translate(x, Y); c.fillStyle = 'rgba(12,6,24,.32)'; c.beginPath(); c.ellipse(0, 1, 33 * Math.max(0.4, 1 - air * 0.3), 8 * Math.max(0.4, 1 - air * 0.3), 0, 0, 7); c.fill(); c.translate(0, -up); if (h.ghost) { c.globalAlpha = 0.68; c.translate(0, -8 + Math.sin(this.t * 3) * 5); } if (skid) c.rotate(-skid * 0.16); if (h.face < 0) c.scale(-1, 1);
    if (mv === 'dash') { c.save(); for (let i = 3; i > 0; i--) { c.globalAlpha = 0.16; c.translate(-26, 0); A.drawUnit(c, 'hero', this.heroOpt, st, 1); } c.restore(); }
    if (cut && !pw && k === 2) this.trail(c, h, true, k, T); A.drawUnit(c, 'hero', this.heroOpt, st, 1); if (cut && !pw) this.trail(c, h, false, k, T); c.restore();
    if (cut && fire && h.atkT > 0.12 && h.atkT < 0.3 && rnd() < 0.6) this.part(h.x + h.face * 80, A.GY - 70, 1, 'spark', { v: 90, g: -160, r: 6, add: 1, sx: 50, sy: 70 });
  }
  shot(c, s, x) {
    let y = A.GY - s.y - this.lift(s.x); if (s.high === undefined) s.high = s.by !== 'bow' && s.team === 0 && s.y > 200 ? s.y - 62 : 0;
    if (s.high) { const k = L.clamp((s.y - 62) / s.high, 0, 1); x += (A.farX(x, this.vw) - x) * k; y += (A.farY(y) - y) * k; }      /* arrows from the towers fly out of the distance */
    const mine = s.by === 'bow' && s.team === 0 ? this.dart : null, f = s.kind === 'fire', ic = s.kind === 'ice', add = (col, X, r, a) => { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; A.halo(c, X, 0, r, col); c.restore(); }; c.save(); c.translate(x, y); c.rotate(s.ang || 0); c.lineCap = 'round';
    if (s.kind === 'bullet') { trail(c, 'rgba(255,220,120,', 70, 5); add('#ffd86a', 4, 18, 0.9); }
    else if (s.kind === 'knife') { trail(c, 'rgba(220,235,255,', 46, 7); c.rotate(this.t * 26); A.put(c, A.piece('u/w', 'kunai')); }
    else if (s.kind === 'axe') { c.rotate(this.t * 17); A.put(c, A.piece('u/w', 'axe')); } else if (s.kind === 'skull') { add('#5aff3a', 0, 44, 0.8); c.rotate(-(s.ang || 0)); skull(c, 1.5, 1); } else if (s.kind === 'web') { c.strokeStyle = '#ffffff'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = i * PI / 3 + this.t * 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 17, Math.sin(a) * 17); c.stroke(); } for (const r of [7, 13]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); } } else if (s.kind === 'feather') { trail(c, 'rgba(230,80,50,', 50, 8); c.fillStyle = '#2a1c34'; c.beginPath(); c.ellipse(0, 0, 18, 5, 0, 0, 7); c.fill(); }
    else if (mine) { const q = mine.c.map(v => Math.round(v * 255)).join(','); trail(c, 'rgba(' + q + ',', mine.len * 0.62, mine.w * 1.5); if (mine.shine) add('#bfeaff', 14, 26, 0.6); if (!mine.ball) arrow(c, 'arrow'); if (mine.tip) { const z = mine.ball ? 24 * mine.ball : 13 * mine.s, X = mine.ball ? 0 : 18; add(A.rgb(mine.tip[0]), X, z * 2.1, 0.95); for (let j = 0; j < 2; j++) { c.fillStyle = A.rgb(mine.tip[j]); const w = z * (j ? 0.62 : 1); c.beginPath(); c.arc(X, 0, w, -PI / 2, PI / 2); for (let i = 0; i < 3; i++) { const y0 = w - i * w * 0.667, l = w * (1.9 + 0.7 * Math.sin(this.t * 26 + i * 2 + s.uid) - Math.abs(i - 1) * 0.5); c.quadraticCurveTo(X - l * 0.5, y0, X - l, y0 - w * 0.33); c.quadraticCurveTo(X - l * 0.4, y0 - w * 0.4, X - w * 0.2, y0 - w * 0.667); } c.fill(); } if (mine.ball) add('#ffffff', X + z * 0.2, z * 0.9, 1); if (rnd() < 0.7) this.part(s.x, y, 1, mine.tip[0][2] > 0.6 ? 'ice' : 'spark', { v: 40, g: -60, r: 3 + 2 * mine.s, l: 0.32, add: 1 }); } }
    else { if (f || ic) { trail(c, f ? 'rgba(255,120,30,' : 'rgba(150,230,255,', 84, f ? 17 : 13); add(f ? '#ff9a2a' : '#8ae4ff', 16, f ? 46 : 38, 0.9); } else trail(c, 'rgba(255,255,255,', 58, 3); arrow(c, s.kind); if (f && rnd() < 0.7) this.part(s.x, y, 1, 'spark', { v: 30, g: -60, r: 5, l: 0.3, add: 1 }); }
    c.restore();
  }
  dropDraw(c, d, x) {
    const up = this.lift(d.x), y = A.GY + d.z * 0.5 - d.y - up, blink = d.life < 4 && Math.sin(d.life * 16) < -0.2; if (blink) return; const bob = d.y <= 0 ? Math.sin(d.t * 4) * 3 : 0;
    c.fillStyle = 'rgba(12,6,24,.26)'; c.beginPath(); c.ellipse(x, A.GY + d.z * 0.5 + 2 - up, 15, 4, 0, 0, 7); c.fill();
    if (d.type === 'coin') { c.save(); c.translate(x, y - 17 + bob); c.scale(Math.max(0.16, Math.abs(Math.cos(d.t * 4 + d.uid))), 1); A.icon(c, 'coin', 0, 0, d.v > 60 ? 40 : 32); c.restore(); }
    else if (d.type === 'gem') { c.fillStyle = 'rgba(120,240,255,.25)'; c.beginPath(); c.arc(x, y - 22 + bob, 28 + Math.sin(d.t * 5) * 4, 0, 7); c.fill(); A.icon(c, 'gem', x, y - 22 + bob, 42); }
    else if (d.type === 'ball') A.icon(c, 'balls', x, y - 16 + bob, 40); else if (d.type === 'flag') A.icon(c, 'flag', x, y - 26 + bob, 54); else { c.fillStyle = 'rgba(255,240,160,.28)'; c.beginPath(); c.arc(x, y - 28 + bob, 40 + Math.sin(d.t * 5) * 5, 0, 7); c.fill(); const k = d.big ? 1.7 : 1; if (d.big) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7; A.halo(c, x, y - 48 + bob, 130 + Math.sin(d.t * 4) * 12, '#ffd24a'); c.restore(); } A.icon(c, 'present', x, y - 30 * k + bob, 64 * k, { t: d.v }); }
  }
  effect(c, f, x) {
    const Y = A.GY;
    if (f.k === 'cut') { const p = Math.min(1, Math.abs(f.x - f.x0) / (f.big ? 720 : 460)), a = 1 - Math.max(0, p - 0.6) / 0.4, z = f.big ? 1.45 : 1; c.save(); c.translate(x, Y - 74 * z); c.scale(f.dir * z, z); c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * 0.5; A.halo(c, 10, 0, 150, '#3a9cff'); [['#1f7aff', 60, 0.8], ['#7adcff', 40, 0.9], ['#ffffff', 17, 1]].forEach((q, i) => { c.globalAlpha = a * q[2]; const hh = 122 * (0.75 + p * 0.35) - i * 6; c.save(); c.translate(-48, 0); sickle(c, 104 - i * 3, hh, -1.45, 1.45, q[1], q[0]); c.restore(); }); c.globalAlpha = a * 0.5; c.translate(-34, 0); sickle(c, 86, 88, -1.3, 1.3, 14, '#8ae4ff'); c.restore(); if (rnd() < 0.8) this.part(f.x, Y - 70, 2, 'ice', { v: 120, r: 4, sy: 170, g: 0, l: 0.35, add: 1 }); }
    else if (f.k === 'zone') { this.zone(c, x, f.r, L.clamp(1 - f.wait / f.all, 0, 1), f.what === 'zap' ? '#8a8aff' : f.ice ? '#5ac8ff' : '#ff2a14'); if (f.what === 'volley' && f.wait < 0.24) for (let i = 0; i < 6; i++) { c.save(); c.translate(x + (i - 2.5) * f.r * 0.32, Y - f.wait / 0.24 * 560 - 20); c.rotate(PI / 2); arrow(c, f.ice ? 'ice' : ''); c.restore(); } } else if (f.k === 'mine') this.zone(c, x, f.r, L.clamp(1 - f.wait / 0.55, 0, 1), '#ff8a14');
    else if (f.k === 'quake') { this.part(f.x, Y, 2, 'dirt', { v: 340, a: -PI / 2, w: 1.2, r: 7, sx: 50 }); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.8; A.halo(c, x, Y - 10, 70, '#ff7a2a'); c.translate(x, Y); c.scale(f.dir, 1); sickle(c, 60, 74, -1.5, 0.2, 34, '#ffb05a'); c.restore(); } else if (f.k === 'crescent') { c.save(); c.translate(x, Y - 74); c.scale(f.dir, 1); c.globalCompositeOperation = 'lighter'; [['#c01af0', 50], ['#ff9af0', 26]].forEach(q => { c.save(); c.translate(-40, 0); sickle(c, 90, 108, -1.45, 1.45, q[1], q[0]); c.restore(); }); c.restore(); }
    else if (f.k === 'wind') { c.save(); c.translate(x, Y + 6); for (let i = 0; i < 13; i++) { const q = i / 12, w = 24 + q * 110, y = -q * 330, a = this.t * 13 - i * 0.7; c.globalAlpha = 0.8 - q * 0.35; c.strokeStyle = i % 2 ? '#e8fffa' : '#8ad8cc'; c.lineWidth = 15 - q * 3; c.beginPath(); c.ellipse(Math.sin(a) * 10 * (1 + q), y, w * 0.62, 11 + q * 11, 0, a % 6.28, a % 6.28 + 4.4); c.stroke(); } c.restore(); if (rnd() < 0.8) this.part(f.x, Y - 20, 2, 'dirt', { v: 220, a: -PI / 2, w: 2.4, sx: 90 }); }
    else if (f.k === 'stampede') { const ids = ['farm', 'blade', 'pike', 'farm', 'lancer', 'archer', 'farm', 'blade']; c.save(); c.globalAlpha = f.end ? Math.max(0, 1 - (f.t - f.end) * 2) : 1; ids.forEach((id, i) => { const px = x - i * 58 - (i % 2) * 18; c.save(); c.translate(px, Y + (i % 3) * 13 - 10); A.drawUnit(c, id, id === 'farm' && i % 2 ? { w: 'stick' } : undefined, { anim: id === 'lancer' ? 'walk' : 'run', t: this.t + i * 0.13, atk: {} }, 1); c.restore(); }); c.restore(); if (rnd() < 0.9) this.part(f.x - rnd() * 420, Y, 2, 'smoke', { v: 80, g: -40, r: 14, grow: 30, l: 0.6 }); }
    else if (f.k === 'dragon') { c.save(); c.globalAlpha = f.end ? Math.max(0, 1 - (f.t - f.end) * 2) : 1; const seg = i => [x - i * 40, Y - 190 + Math.sin(this.t * 7 - i * 0.55) * 34 + i * 2]; for (let i = 13; i > 0; i--) { const q = seg(i), n = seg(i - 1); A.icon(c, 'dseg', q[0], q[1] + 4, 112 - i * 5, { rot: Math.atan2(n[1] - q[1], n[0] - q[0]) }); } const hd = seg(0); A.icon(c, 'dragon', hd[0] + 30, hd[1], 190); const g = c.createLinearGradient(hd[0] + 90, 0, hd[0] + 330, 0); g.addColorStop(0, 'rgba(150,250,255,.95)'); g.addColorStop(1, 'rgba(60,140,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(hd[0] + 88, hd[1] + 14); c.lineTo(hd[0] + 330, hd[1] + 96); c.lineTo(hd[0] + 250, Y + 10); c.lineTo(hd[0] + 110, Y); c.closePath(); c.globalAlpha *= 0.55 + Math.sin(this.t * 30) * 0.12; c.fill(); c.restore(); this.part(f.x + 170, Y - 40, 3, 'ice', { v: 240, r: 8, g: -40, add: 1, sx: 160, sy: 120 }); }
  }
  boltDraw(c, q, cam) {
    const r = L.rng(q.s + Math.floor(q.t * 30)), a = 1 - q.t / q.l; c.save(); c.globalAlpha = a; c.lineCap = c.lineJoin = 'round'; const pts = [];
    if (q.h) { for (let i = 0; i <= 9; i++) pts.push([L.lerp(q.x1, q.x2, i / 9) - cam, q.y + (r() - 0.5) * 56 * (i && i < 9 ? 1 : 0.2)]); } else for (let i = 0; i <= 10; i++) pts.push([q.x - cam + (r() - 0.5) * 76 * (1 - i / 10), L.lerp(q.y0, q.y1, i / 10)]);
    for (const k of [[26, 'rgba(120,90,255,.4)'], [13, q.col], [5, '#ffffff']]) { c.strokeStyle = k[1]; c.lineWidth = k[0]; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.stroke(); } c.restore();
  }

  draw(c, vw, dt) {
    this.pin = [Z, Y0]; const b = this.b, S = this.S, cam = this.cam, t = this.t, Y = A.GY, sw = vw, near = () => { c.save(); c.scale(Z, Z); c.translate(0, -Y0); }; vw = this.vw = sw / Z; c.save(); const flip = this.flip, side = x => flip ? sw - x : x; if (flip) { c.translate(sw, 0); c.scale(-1, 1); A.mirror = 1; }
    if (this.shake) c.translate((rnd() - 0.5) * this.shake, (rnd() - 0.5) * this.shake * 0.8);
    A.sceneSky(c, S, cam * Z, sw, 62); if (this.dark > 0) { c.fillStyle = 'rgba(20,9,58,' + 0.76 * Math.min(1, this.dark * 1.6) + ')'; c.fillRect(-20, -20, sw + 40, 760); } near(); S.pole = L.poleAt(this.lost); A.sceneLane(c, S, cam, vw, t); A.sceneGate(c, S, cam, vw, t, b);
    if (b.cfg.archers) for (let i = 0; i < (b.cfg.archersLv >= 4 ? 2 : 1); i++) { const x = W.towers[i] - cam; if (x > -200 && x < vw + 200) { this.tw = this.tw || [{ atk: {} }, { atk: {} }]; const st = this.tw[i], rest = b.archT[i]; st.anim = rest > 0.95 ? 'atk' : 'idle'; st.t = t + i; st.atk.t = 0.42 + (1.35 - rest); st.atk.wind = 0.42; st.atk.end = 0.82; if (rest < 0.42 && rest > 0) { st.anim = 'atk'; st.atk.t = 0.42 - rest; } A.farBand(c, vw, () => { c.translate(x, A.GATEY - 200); A.drawUnit(c, b.mode === 'rising' ? 'zbow' : 'archer', undefined, st, 0.92); }); } }
    A.sceneRails(c, S, cam, vw); this.ringer(c, vw); for (const q of this.suns) this.sunDraw(c, q, cam);
    for (const q of this.rings) if (q.flat) this.ringDraw(c, q, cam);
    for (const u of b.units) { const q = L.blowOf(u); if (q) this.zone(c, q[0] - cam, q[1], q[2], '#ff2a14'); const a = u.act; if (!a || !u.alive || u.team !== 1) continue; const k = a.d.k, p = L.clamp(a.t / (a.d.wind || 1), 0, 1), x = u.x - cam; if (a.p === 0) { if (k === 'pound') this.zone(c, x + a.dir * 44, a.d.r, p, '#ff2a14'); else if (k === 'jump') this.zone(c, a.x - cam, a.d.r, p * 0.55, '#ff2a14'); else if (k === 'leap' || k === 'dive') this.zone(c, a.x - cam, 48, p, '#ff2a14'); else if (k === 'charge' || k === 'roll' || k === 'lunge') this.lane(c, x, a.dir, k === 'lunge' ? 170 : Math.min(560, Math.abs(a.x - u.x) + 80), p, '#ff2a14'); else if (k === 'quake' || k === 'crescent') this.lane(c, x, a.dir, a.d.go * 0.8, p, k === 'quake' ? '#ff7a1a' : '#e02af0'); else if (k === 'aim') { c.strokeStyle = '#ff1a1a'; c.lineWidth = 2.5 + (p > 0.8 ? 3 * Math.abs(Math.sin(t * 50)) : 0); c.beginPath(); c.moveTo(x, Y - 72); c.lineTo(a.x - cam, Y - 66); c.stroke(); } } else if (a.p === 1 && k === 'jump') this.zone(c, a.far - cam, a.d.r, 0.55 + 0.45 * L.clamp(a.t / 0.72, 0, 1), '#ff2a14'); }
    for (const q of this.stuck) { const x = q.x - cam; if (x < -60 || x > vw + 60) continue; c.save(); c.globalAlpha = Math.min(1, (q.l - q.t) * 2); if (q.k === 'arrow') { c.translate(x, Y + q.z * 0.4); c.rotate(q.d > 0 ? 0.9 : 2.2); c.translate(-22, 0); arrow(c, q.kind); } else { const k = Math.min(1, q.t * 6), dn = Math.max(0, q.t - 1.1) * 2; c.beginPath(); c.rect(x - 90, Y - 160, 180, 168); c.clip(); for (const d of [-26, 4, 30]) { c.save(); c.translate(x + d, Y + 10 + (1 - k + dn) * 90 + (d === 4 ? 6 : 0)); c.scale(d < 0 ? 1 : -1, 1); c.rotate(Math.sin(t * 14 + d) * 0.12 - 0.1); A.icon(c, 'again', 0, -34, 92); c.restore(); } } c.restore(); }
    for (const f of b.fx) if (f.k === 'dragon') this.effect(c, f, f.x - cam);
    /* fighters, sorted so nearer ones cover farther ones */
    const list = b.units.filter(u => { const x = u.x - cam; return x > -260 && x < vw + 260; }).sort((p, q) => (p.z + (p.alive ? 0 : -80)) - (q.z + (q.alive ? 0 : -80))); let heroDone = false;
    for (const u of list) { const q = u.alive && L.haloOf(u); if (q) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.86 + 0.12 * Math.sin(t * 3 + u.uid); A.halo(c, u.x - cam, Y - 130, 380, A.rgb(q)); A.halo(c, u.x - cam, Y - 130, 300, A.rgb(q, 0.25)); c.restore(); } }
    for (const u of list) { if (!heroDone && u.z > 14) { this.hero(c, b.hero.x - cam); heroDone = true; } this.unit(c, u, u.x - cam); }
    if (!heroDone) this.hero(c, b.hero.x - cam);
    for (const d of b.drops) { const x = d.x - cam; if (x > -40 && x < vw + 40) this.dropDraw(c, d, x); }
    for (const f of b.fx) if (f.k !== 'dragon' && f.x !== undefined) this.effect(c, f, f.x - cam);
    for (const s of b.shots) this.shot(c, s, s.x - cam);
    for (const q of this.bolts) this.boltDraw(c, q, cam);
    for (const q of this.rings) if (!q.flat) this.ringDraw(c, q, cam);
    for (const q of this.rounds) this.roundDraw(c, q.x - cam, Y - 80, q.r * L.ease(Math.min(1, q.t * 2.6)), 1 - Math.max(0, q.t - 0.55) / 0.45, q.green ? ['#eaffd0', '#8aff5a'] : ['#ffffff', '#ff9ac8']); for (const q of this.bubbles) this.roundDraw(c, (q.x - cam - vw / 2) * A.FAR + vw / 2, A.GATEY - 110, 210 * L.outBack(Math.min(1, q.t * 2.2)), 1 - Math.max(0, q.t - 0.5) / 0.5, ['#ffffff', '#8ad0ff']); for (const q of this.souls) this.soulDraw(c, q, cam);
    for (const p of this.parts) { const x = p.x - cam; if (x < -40 || x > vw + 40) continue; const a = 1 - p.t / p.l; if (p.k === 'star') { c.save(); c.translate(x, p.y); c.rotate(p.x * 0.05 + p.t * p.sp); c.globalAlpha = Math.min(1, a * 3); c.beginPath(); for (let i = 0; i < 10; i++) { const q = i * PI / 5 - PI / 2, r = i % 2 ? p.r * 0.46 : p.r; c[i ? 'lineTo' : 'moveTo'](Math.cos(q) * r, Math.sin(q) * r); } c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.fillStyle = p.c; c.fill(); c.restore(); } else if (p.k === 'skull') { const s = p.r / 14; c.save(); c.translate(x, p.y); c.scale(s, s); c.globalAlpha = Math.min(1, a * 1.6) * 0.95; c.fillStyle = 'rgba(150,220,255,.35)'; c.beginPath(); c.arc(0, 0, 21, 0, 7); c.fill(); c.beginPath(); c.arc(0, -2, 12, PI * 0.86, PI * 2.14); c.lineTo(6, 6); c.lineTo(6, 12); c.lineTo(-6, 12); c.lineTo(-6, 6); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 4.6; c.stroke(); c.fillStyle = '#f6f2e2'; c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(-4.6, -1, 3.5, 0, 7); c.arc(4.6, -1, 3.5, 0, 7); c.fill(); c.fillRect(-1, 4, 2, 2.6); c.fillRect(-2.6, 8, 1.4, 4); c.fillRect(1.2, 8, 1.4, 4); c.restore(); } else if (p.k === 'plus') { c.globalAlpha = a; c.fillStyle = INK; const r = p.r * 1.5; c.fillRect(x - r - 1.5, p.y - r * 0.4 - 1.5, r * 2 + 3, r * 0.8 + 3); c.fillRect(x - r * 0.4 - 1.5, p.y - r - 1.5, r * 0.8 + 3, r * 2 + 3); c.fillStyle = p.c; c.fillRect(x - r, p.y - r * 0.4, r * 2, r * 0.8); c.fillRect(x - r * 0.4, p.y - r, r * 0.8, r * 2); } else if (p.k === 'up') { c.globalAlpha = a; c.fillStyle = '#ffb03a'; c.beginPath(); c.moveTo(x, p.y - 9); c.lineTo(x + 8, p.y + 2); c.lineTo(x - 8, p.y + 2); c.fill(); } else if (p.grow) { const r = Math.max(2, p.r) * 1.5; c.globalAlpha = Math.min(1, a * 0.9); c.drawImage(puffOf(p.c), x - r, p.y - r, r * 2, r * 2); } else if (p.add) { const r = Math.max(1, p.r * (0.4 + a * 0.6)) * 2.4; c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; A.halo(c, x, p.y, r, p.c); c.globalAlpha = a * 0.8; A.halo(c, x, p.y, r * 0.42, '#ffffff'); c.globalCompositeOperation = 'source-over'; } else { c.globalAlpha = a; c.fillStyle = p.c; c.beginPath(); c.arc(x, p.y, Math.max(0.4, p.r * (0.4 + a * 0.6)), 0, 7); c.fill(); } } c.globalAlpha = 1;
    A.sceneFront(c, S, cam, vw, t); c.restore(); A.sceneRocks(c, S, cam * Z, sw, 686); if (S.th.lava) this.lava(c, cam * Z, sw); near(); A.sceneGlow(c, S, cam, vw, t); c.restore(); A.sceneRays(c, S, sw, t); this.amb.draw(c, sw, t, dt || 0.016, (this.dcam || 0) * Z);
    if (S.th.tint) { c.fillStyle = S.th.tint; c.fillRect(-20, -20, sw + 40, 760); }
    near(); for (const q of this.warn) { const u = b.units.find(o => o.uid === q.uid); if (u && u.alive) { c.globalAlpha = Math.min(1, (q.l - q.t) * 5); A.text(c, '!', u.x - cam, Math.max(UNDER + 20, Y - u.y - (u.h || 0) - A.tall(u.id, u.scale) - 26), { f: 'comic', size: 58, ol: 7, g: ['#fff2a0', '#ff5a1a'], sc: L.outBack(Math.min(1, q.t * 7)) * (q.big ? 1.3 : 1), rot: 0.1 }); c.globalAlpha = 1; } } for (const w of this.words) this.wordDraw(c, w, cam); c.restore();
    c.restore(); vw = sw; A.mirror = 0;
    for (const q of this.fly) { const p = q.t / q.l, e = L.ease(p); if (q.k === 'blood') { const x = side((L.lerp(q.x, q.x2, e) - cam) * Z); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#e01a30' : '#ff6a6a'; c.beginPath(); c.arc(x + Math.sin(i * 2 + t * 20) * 14, (q.y - Y0) * Z - Math.sin(e * PI) * 40 + Math.cos(i * 2.3 + t * 17) * 12, 8 - i, 0, 7); c.fill(); } } else { const to = q.ic === 'coin' ? [vw - 38, 28] : q.ic === 'gem' ? [vw - 38, 64] : q.ic === 'lead' ? [80, 520] : [vw - 38, 100], x = L.lerp(side((q.x - cam) * Z), to[0], e), y = L.lerp((q.y - Y0) * Z, to[1], e) - Math.sin(p * PI) * 60; A.icon(c, q.ic, x, y, 40 * (1 - p * 0.35), { t: q.tint }); } }
    if (this.redK > 0 && !L.calm) { c.fillStyle = 'rgba(206,10,16,' + 0.52 * Math.min(1, this.redK * 1.7) + ')'; c.fillRect(-2, -2, vw + 4, 724); }
    this.mood(c, vw, dt || 0); if (this.flash > 0) { c.globalAlpha = Math.min(0.75, this.flash); c.fillStyle = this.flashC; c.fillRect(0, 0, vw, 720); c.globalAlpha = 1; }
    if (b.drowseT > 0) { c.globalAlpha = Math.min(0.2, b.drowseT * 0.2); c.fillStyle = '#3a3ac0'; c.fillRect(0, 0, vw, 720); c.globalAlpha = 1; }
    const low = b.hero.hp / b.hero.mhp < 0.3 && b.state === 'fight' && !b.hero.ghost, v = Math.max(this.vig, low ? 0.34 + Math.sin(t * 6) * 0.14 : 0); if (v > 0.02) { const g = c.createRadialGradient(vw / 2, 360, 300, vw / 2, 360, vw * 0.62); g.addColorStop(0, 'rgba(200,10,20,0)'); g.addColorStop(1, 'rgba(200,10,20,' + Math.min(0.62, v) + ')'); c.fillStyle = g; c.fillRect(0, 0, vw, 720); }
    if (b.state === 'fight' && !b.hero.ghost) { const h = b.hero; this.blades(c, side((h.x - cam) * Z), Math.max(122, (Y - 186 - this.lift(h.x) - (h.sky || 0) - Y0) * Z), vw, dt, (Y - 76 - this.lift(h.x) - (h.sky || 0) - Y0) * Z, Z); }
  }
  /* in the burning caves flames lick up between the rocks in front */
  lava(c, cam, vw) {
    const t = this.t, step = 236, off = cam * 1.22; for (let i = Math.floor((off - 120) / step); i <= Math.ceil((off + vw + 120) / step); i++) { const h = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1, h2 = Math.abs(Math.sin(i * 78.233) * 12543.7) % 1; if (h2 < 0.24) continue; const x = i * step + (h - 0.5) * 130 - off, s = 0.8 + h2 * 0.7; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.55; A.halo(c, x, 706, 130 * s, '#ff6a14'); c.restore();
      for (const [col, k] of [['#f0450c', 1], ['#ffb41e', 0.6], ['#fff0a0', 0.3]]) { c.fillStyle = col; c.beginPath(); for (let j = -1; j < 2; j++) { const w = 20 * s * k, H = (j ? 46 : 74) * s * k * (0.85 + 0.2 * Math.sin(t * 12 + i * 3 + j * 2)), X = x + j * 27 * s * k, d = Math.sin(t * 6 + j + i) * 6; c.moveTo(X - w, 724); c.quadraticCurveTo(X - w * 1.2, 724 - H * 0.45, X + d, 716 - H); c.quadraticCurveTo(X + w * 1.2, 724 - H * 0.4, X + w, 724); } c.fill(); } }
  }
  /* where a place in the battle shows on the screen */
  spot(x, y) { const q = this.pin || [1, 0], X = (x - this.cam) * q[0]; return [this.flip ? this.vw * q[0] - X : X, (A.GY - y - q[1]) * q[0]]; }
  /* what an ability does behind him: a sun that opens and fades within a second */
  sunDraw(c, q, cam) {
    const ss = (p, r, x) => L.ease(L.clamp((x - p) / (r - p), 0, 1)), s = q.k * (L.calm ? 0.8 : 1), open = L.outBack(L.clamp((q.t - 0.13) / 0.2, 0, 1)), a = 1 - ss(0.6, 0.98, q.t), mist = ss(0.45, 0.8, q.t) * (1 - ss(1, q.l, q.t)), R = 214 * s * open; c.save(); c.translate(q.x - cam, A.GY - 4); c.beginPath(); c.rect(-900, -700, 1800, 702); c.clip();
    const dome = (r, al, st) => { if (r < 2 || al <= 0.01) return; const g = c.createRadialGradient(0, 0, 0, 0, 0, r); for (const [p, v] of st) g.addColorStop(p, v); c.globalAlpha = al; c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, PI, 0); c.fill(); };
    if (a > 0.01 && open > 0) { for (let i = 0; i < 17; i++) { const long = i % 2 === 0, an = -PI * (i + 0.5) / 17 + (L.calm ? 0 : Math.sin(q.t * 3 + i * 2.1) * 0.025), w = long ? 0.052 : 0.037, r = R * (long ? 1.86 + 0.2 * Math.sin(i * 5.3 + q.t * 11) : 1.45), g = c.createRadialGradient(0, 0, 0, 0, 0, Math.max(1, r)); g.addColorStop(0, long ? 'rgba(255,70,16,1)' : 'rgba(255,160,40,1)'); g.addColorStop(1, 'rgba(255,60,10,0)'); c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(an - w) * r, Math.sin(an - w) * r); c.lineTo(Math.cos(an + w) * r, Math.sin(an + w) * r); c.fill(); } dome(R * 1.24, a, [[0, 'rgba(255,120,20,.9)'], [0.75, 'rgba(255,90,14,.6)'], [1, 'rgba(255,70,10,0)']]); dome(R, a, [[0, '#ffffe0'], [0.45, '#ffe070'], [1, 'rgba(255,140,24,.72)']]); }
    dome((230 + 170 * ss(0.45, q.l, q.t)) * s, mist, [[0, 'rgba(255,190,70,.5)'], [0.92, 'rgba(255,150,40,.26)'], [1, 'rgba(255,140,30,0)']]); c.restore();
  }
  /* a healer's ring or the bubble the bell sends out */
  roundDraw(c, x, y, r, a, cs) { if (a <= 0 || r < 4) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 * a; A.halo(c, x, y, r * 1.2, cs[1]); c.globalAlpha = a; for (const [k, w, col] of [[0.97, 11, cs[1]], [1, 4, cs[0]], [0.86, 2.4, cs[1]]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r * k, 0, 7); c.stroke(); } c.restore(); }
  /* a friend has fallen: a beam of light straight up */
  soulDraw(c, q, cam) { const x = q.x - cam, a = Math.min(1, q.t * 8) * (1 - Math.max(0, q.t - 0.35) / 0.8), w = 26 * q.k * (1 - q.t * 0.4), y = A.GY + q.z - q.y; if (a <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6 * a; A.halo(c, x, y - 60, 120 * q.k, '#ff3a2a'); for (const [k, col] of [[1, '255,90,70'], [0.34, '255,250,240']]) { const g = c.createLinearGradient(x - w * k, 0, x + w * k, 0); g.addColorStop(0, 'rgba(' + col + ',0)'); g.addColorStop(0.5, 'rgba(' + col + ',.95)'); g.addColorStop(1, 'rgba(' + col + ',0)'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - w * k, -10, w * k * 2, y + 6); } c.restore(); }
  /* struck by lightning: black, with the bones showing */
  bonesDraw(c, x, y, h, f) { const k = h / 172, P = (a) => { c.beginPath(); a.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.stroke(); }; c.save(); c.translate(x, y); c.scale(k * f, k); c.strokeStyle = '#ffffff'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 6; P([[0, -88], [0, -44]]); P([[0, -84], [22, -66], [34, -84]]); P([[0, -84], [-18, -62], [-6, -46]]); P([[0, -44], [13, -24], [11, -3]]); P([[0, -44], [-12, -23], [-14, -3]]); c.lineWidth = 4; for (const q of [[-78, 15], [-69, 14], [-60, 11]]) P([[-q[1], q[0] + 2], [0, q[0] - 2], [q[1], q[0] + 2]]); c.translate(4, -124); skull(c, 2.5, 1); c.restore(); }
  notes(c, x, y, k, id) { for (let i = 0; i < 3; i++) { const p = (this.t * 0.45 + i / 3 + id * 0.137) % 1, a = i * 2.1 + this.t * 1.7; A.note(c, x + Math.cos(a) * 52 * k, y - p * 66 * k, 0.95 * k, Math.sin(p * PI), (i + id) % 2); } }
  /* the farmer who rings the bell */
  ringer(c, vw) { const b = this.b, x = W.bell + 58 - this.cam; if (!b.cfg.bell || x < -240 || x > vw + 240) return; const st = this.rst || (this.rst = { atk: {} }), t = this.ringT; st.anim = t < 0.75 ? 'atk' : 'idle'; st.t = t < 0.75 ? t : this.t; st.atk.t = 0.3 + t; st.atk.wind = 0.32; st.atk.end = 1; A.farBand(c, vw, () => { c.translate(x, A.GATEY + 8); c.scale(-1, 1); A.drawUnit(c, 'farm', undefined, st, 0.92); }); }
  /* a warning on the ground that fills up until it happens */
  zone(c, x, r, p, col) { const hot = p > 0.82 && Math.sin(this.t * 60) > 0; c.save(); c.translate(x, A.GY + 5); c.scale(1, 0.25); c.fillStyle = col; c.globalAlpha = 0.34; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.globalAlpha = 0.55; c.beginPath(); c.arc(0, 0, r * Math.max(0.06, p), 0, 7); c.fill(); c.globalAlpha = 0.95; c.lineWidth = 9; c.strokeStyle = hot ? '#ffffff' : '#ffc0a0'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.restore(); }
  lane(c, x, dir, len, p, col) { const n = Math.max(2, Math.round(len / 74)); c.save(); c.translate(x, A.GY + 5); c.scale(dir, 0.5); c.fillStyle = col; for (let i = 0; i < n; i++) { const u = (i + 0.7) / n, X = 50 + u * len; c.globalAlpha = u < p + 0.05 ? 0.9 : 0.3; c.beginPath(); c.moveTo(X + 26, 0); c.lineTo(X - 8, -26); c.lineTo(X - 20, -26); c.lineTo(X + 4, 0); c.lineTo(X - 20, 26); c.lineTo(X - 8, 26); c.closePath(); c.fill(); } c.restore(); }
  /* When to tap: a ring closes in on a still one around him. Tap as they meet */
  beat(c, X, Y, k) {
    const h = this.b.hero, q = h.beat, B = L.BEATS; if (this.beatK > 0) { c.save(); c.globalAlpha = this.beatK; c.strokeStyle = '#ffe88a'; c.lineWidth = 7 * this.beatK; c.beginPath(); c.arc(X, Y, (58 + (1 - this.beatK) * 60) * k, 0, 7); c.stroke(); c.restore(); } if (!q) return; const at = B.at[q.k], d = q.t - at, open = d >= -B.soon && d <= B.late, sweet = Math.abs(d) <= B.sweet, r0 = 58 * k, r = d < 0 ? r0 + 74 * k * Math.pow(-d / at, 0.9) : r0 - Math.min(16, d * 60) * k, a = d < 0 ? Math.min(1, q.t / 0.08) : 1 - d / B.late; if (a <= 0) return;
    c.save(); c.globalAlpha = 0.5 * Math.max(0.3, a); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(X, Y, r0, 0, 7); c.stroke(); c.globalAlpha = Math.max(0.35, a); c.strokeStyle = sweet ? '#ffe04a' : open ? '#ffffff' : 'rgba(255,255,255,.55)'; c.lineWidth = sweet ? 5 : 2.4; c.beginPath(); c.arc(X, Y, r0, 0, 7); c.stroke();
    c.globalAlpha = 0.9 * a; c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.arc(X, Y, r, 0, 7); c.stroke(); c.strokeStyle = sweet ? '#ffffff' : open ? '#ffd23a' : '#8ad4ff'; c.lineWidth = 3.4; c.beginPath(); c.arc(X, Y, r, 0, 7); c.stroke();
    if (sweet) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; A.halo(c, X, Y, r0 * 1.5, '#ffd84a'); c.globalAlpha = 1; c.translate(X + r0 * 0.72, Y - r0 * 0.72); c.rotate(this.t * 2); c.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) { c.rotate(PI / 2); c.beginPath(); c.moveTo(0, -15); c.lineTo(2.6, 0); c.lineTo(-2.6, 0); c.fill(); } } c.restore();
  }
  /* above the hero: three charges for his moves, and how long his run of hits is */
  blades(c, X, Y, vw, dt, by, bk) {
    const h = this.b.hero; if (this.beatK > 0) this.beatK = Math.max(0, this.beatK - (dt || 0) * 5); if (by !== undefined && L.save.set.beat !== 'off') this.beat(c, X, by, bk);
    /* how far into the chain he is */ if (h.beat || h.atkT >= 0 && h.man && !h.move) { const n = h.combo + 1; for (let i = 0; i < 4; i++) { const on = i < n, x = X + (i - 1.5) * 17, r = i === 3 ? 7 : 5; c.save(); c.translate(x, Y + 33); c.rotate(PI / 4); c.fillStyle = INK; c.fillRect(-r - 2, -r - 2, r * 2 + 4, r * 2 + 4); c.fillStyle = on ? h.keen >= i && h.keen > 0 && i > 0 ? '#ffe04a' : '#ffffff' : 'rgba(90,80,110,.9)'; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); } }
    const wob = this.noB > 0 ? Math.sin(this.t * 60) * 4 : 0; for (let i = 0; i < 3; i++) { const q = L.clamp(h.blade - i, 0, 1), x = X + (i - 1) * 23 + wob; c.save(); c.translate(x, Y); c.rotate(0.35); c.beginPath(); c.moveTo(0, -11); c.lineTo(5, -4); c.lineTo(4, 9); c.lineTo(-4, 9); c.lineTo(-5, -4); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.fillStyle = this.noB > 0 ? '#8a3a4a' : 'rgba(60,50,80,.9)'; c.fill(); if (q > 0) { c.save(); c.clip(); c.fillStyle = q >= 1 ? '#8ae4ff' : '#4a8ac0'; c.fillRect(-8, 10 - 22 * q, 16, 22 * q); c.restore(); } c.restore(); }
    if (h.fury > 0) { const q = h.fury / 100, full = q >= 1; c.fillStyle = INK; L.ui.rr(c, X - 36, Y + 15, 72, 8, 4); c.fill(); c.fillStyle = full ? (Math.sin(this.t * 14) > 0 ? '#ffffff' : '#c88aff') : '#a05aff'; L.ui.rr(c, X - 34, Y + 17, 68 * q, 4, 2); c.fill(); }
    if (h.hits > 1) { this.hitN = (this.hitN || 0); if (this.hitN !== h.hits) { this.hitN = h.hits; this.hitP = 1; } this.hitP = Math.max(0, (this.hitP || 0) - (dt || 0) * 5); const s = 1 + this.hitP * 0.45, x = vw - 116, y = 250, k = Math.min(1, h.hits / 30), g = h.hits >= 30 ? ['#ffffff', '#e08aff', '#8a2ae0'] : h.hits >= 12 ? ['#fff6b0', '#ff9a1a', '#e03a0a'] : ['#ffffff', '#ffe04a', '#f0a010']; c.save(); c.translate(x, y); c.rotate(-0.08); A.text(c, String(h.hits), -8, 0, { f: 'comic', size: 78 + 26 * k, ol: 8, od: 4, g, sc: s }); A.text(c, h.hits >= 45 ? 'LEGEND' : h.hits >= 30 ? 'UNREAL' : h.hits >= 20 ? 'DEADLY' : h.hits >= 12 ? 'FIERCE' : h.hits >= 6 ? 'SHARP' : 'COMBO', 10, 46, { f: 'comic', size: 34, ol: 5, col: '#fff' }); c.fillStyle = INK; L.ui.rr(c, -44, 66, 100, 8, 4); c.fill(); c.fillStyle = g[1]; L.ui.rr(c, -42, 68, 96 * L.clamp(h.hitsT / 1.9, 0, 1), 4, 2); c.fill(); c.restore(); } else this.hitN = 0;
  }
  ringDraw(c, q, cam) { const p = q.t / q.l, r = q.r * L.ease(Math.min(1, p * 1.1)); c.save(); c.globalAlpha = 1 - p; c.strokeStyle = q.col; c.lineWidth = Math.max(1, q.w * (1 - p)); c.beginPath(); c.ellipse(q.x - cam, q.y, r, q.flat ? r * 0.22 : r, 0, 0, 7); c.stroke(); c.restore(); }
  wordDraw(c, w, cam) { const x = L.clamp(w.x - cam, 60, this.vw - 60), a = Math.min(1, (w.l - w.t) * 5), s = w.n ? 1 : L.outBack(Math.min(1, w.t * 7)); c.globalAlpha = a; A.text(c, w.s, x, Math.max(UNDER + 16, w.y), { f: 'comic', size: w.size, ol: w.size * 0.11 + 1, col: typeof w.col === 'string' ? w.col : '#fff', g: Array.isArray(w.col) ? w.col : null, rot: w.rot, sc: s }); c.globalAlpha = 1; }
}
L.View = View;
/* The wave is lost: the banner beside the gate sways, goes over and lies in the dust. t: seconds since then. Says how far it leans */
L.poleAt = t => { if (t === undefined) return 0; if (t < 0.45) return Math.sin(t * 26) * 0.05 * (t / 0.45); const p = L.clamp((t - 0.45) / 0.5, 0, 1); return p < 1 ? 1.52 * p * p : 1.52 - Math.abs(Math.sin((t - 0.95) * 11)) * 0.2 * Math.exp(-(t - 0.95) * 5); }; L.POLEX = 22;
/* the light giants stand in, so that nobody loses sight of them: violet for the dead, gold for the living and for friends */
const DUSKY = [0.72, 0.16, 1], GOLDEN = [1, 0.74, 0.16], LIT = { gIron: DUSKY, gFarm: DUSKY, shog: DUSKY, hGF: GOLDEN, hGI: GOLDEN }; L.haloOf = u => u.giant ? GOLDEN : LIT[u.id];
/* the blow one of the big ones is about to strike: [middle, half its length, how far it has come], or nothing */
L.blowOf = u => { if (!u.alive || u.team !== 1 || !u.slowly || u.act || u.atkT < 0 || u.hits || u.stun > 0 || u.atkT >= u.wind) return null; const d = u.tgt && u.tgt.hero ? u.face : -1, far = u.r * 1.08 + 12, back = 26; return [u.x + d * (far - back) / 2, (far + back) / 2, u.atkT / u.wind, d]; };
/* What every level of his sword and his bow looks like. This is about looks only: how hard they hit is in data.js.
   c: the light the edge leaves in the air, life: how long it stays, wide: how far it reaches past the tip, size: the blade itself, shine: a glint on bare steel,
   fire: flames along it, outside and inside, n and s: how many and how big, hot: a white core, spark: how many sparks each hit throws, hit: how big a hit looks */
const ORANGE = [[1, 0.30, 0.04], [1, 0.80, 0.26]], BLUE = [[0.07, 0.30, 1], [0.50, 0.88, 1]], WHITE = [[1, 0.50, 0.10], [1, 0.98, 0.86]], GREEN = [[0.16, 0.85, 0.12], [0.80, 1, 0.42]], VIOLET = [[0.46, 0.12, 1], [0.90, 0.62, 1]], PALE = [[0.20, 1, 0.40], [0.95, 1, 0.90]];
const BLADES = [
  { c: [0.40, 0.60, 0.86], life: 0.85, wide: 1, size: 1, hit: 0.85 }, { c: [0.66, 0.90, 1], life: 1.5, wide: 7, size: 1.02, shine: 1, hit: 1 },
  { c: [1, 0.42, 0.08], life: 1.3, wide: 8, size: 1.03, fire: ORANGE, n: 5, s: 1, hit: 1.05 }, { c: [0.12, 0.46, 1], life: 1.35, wide: 9, size: 1.05, fire: BLUE, n: 5, s: 1.08, hit: 1.1 },
  { c: [0.24, 0.68, 1], life: 1.45, wide: 11, size: 1.07, fire: BLUE, n: 6, s: 1.3, spark: 10, hit: 1.2 }, { c: [1, 0.74, 0.34], life: 1.6, wide: 13, size: 1.1, fire: WHITE, hot: 1, n: 6, s: 1.45, spark: 8, hit: 1.3 },
  { c: [1, 0.78, 0.40], life: 1.75, wide: 17, size: 1.16, fire: WHITE, hot: 1.2, n: 6, s: 1.62, spark: 11, hit: 1.45 }, { c: [1, 0.82, 0.46], life: 1.9, wide: 21, size: 1.22, fire: WHITE, hot: 1.4, n: 7, s: 1.82, spark: 14, hit: 1.6 },
  { c: [1, 0.86, 0.52], life: 2.05, wide: 25, size: 1.28, fire: WHITE, hot: 1.6, n: 7, s: 1.98, spark: 18, hit: 1.8 }, { c: [1, 0.90, 0.60], life: 2.2, wide: 30, size: 1.35, fire: WHITE, hot: 1.8, n: 8, s: 2.16, spark: 22, hit: 2 }
];
/* len, w: the streak behind an arrow, tip: the flame at its point, s: how big, puff: smoke that hangs where it hits, ball: a ball of fire, and how big */
const DARTS = [
  { c: [0.82, 0.90, 1], len: 110, w: 3 }, { c: [0.62, 0.90, 1], len: 240, w: 4.6, shine: 1 }, { c: [1, 0.44, 0.10], len: 200, w: 6.5, tip: ORANGE, s: 1 }, { c: [0.16, 0.50, 1], len: 220, w: 7.5, tip: BLUE, s: 1.12 }, { c: [0.28, 0.68, 1], len: 240, w: 8.5, tip: BLUE, s: 1.3, puff: 1 },
  { c: [1, 0.48, 0.12], len: 260, w: 10, tip: WHITE, s: 1.5, ball: 1 }, { c: [1, 0.52, 0.16], len: 300, w: 13, tip: WHITE, s: 1.75, ball: 1.28 }, { c: [1, 0.56, 0.2], len: 340, w: 16, tip: WHITE, s: 2, ball: 1.58 }, { c: [1, 0.62, 0.26], len: 380, w: 19, tip: WHITE, s: 2.3, ball: 1.9 }, { c: [1, 0.68, 0.32], len: 430, w: 23, tip: WHITE, s: 2.6, ball: 2.3 }
];
/* the undead hero burns green, violet and pale */
const dead = new Map([[ORANGE, GREEN], [BLUE, VIOLET], [WHITE, PALE]]), turned = o => { const f = o.fire || o.tip; if (!f) return o; const g = dead.get(f); return Object.assign({}, o, o.fire ? { fire: g } : { tip: g }, { c: g[1].map((v, i) => v * 0.45 + g[0][i] * 0.55) }); }, DEAD = { b: BLADES.map(turned), d: DARTS.map(turned) };
const lookAt = (l, n) => l[L.clamp((n || 1) - 1, 0, l.length - 1)]; L.bladeOf = (mode, n) => lookAt(mode === 'rising' ? DEAD.b : BLADES, n); L.dartOf = (mode, n) => lookAt(mode === 'rising' ? DEAD.d : DARTS, n); L.FURY = [[0.42, 0.14, 1], [0.94, 0.76, 1]]; L.sparkOf = o => ({ [BLUE]: 'sparkB', [GREEN]: 'sparkG', [PALE]: 'sparkG', [VIOLET]: 'sparkV' }[o.fire || o.tip] || 'spark');
const rgb = A.rgb = (q, k) => '#' + q.map(v => ('0' + Math.round(255 * Math.min(1, v + (1 - v) * (k || 0))).toString(16)).slice(-2)).join('');
/* flat flames along a blade that points up from his hand. y0, y1: where they start and end */
A.blaze = function (c, k, t, y0, y1, mad) {
  const f = mad ? L.FURY : k.fire, len = y0 - y1; if (k.shine && !mad) { c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = 'rgba(190,236,255,.85)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, y0); c.lineTo(0, y1); c.stroke(); const u = (t * 0.7) % 1.6; if (u < 1) A.halo(c, 0, y0 - len * u, 17, '#ffffff'); c.restore(); } if (!f) return; const n = k.n || 5, s = (k.s || 1) * (mad ? 1.15 : 1);
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.5; A.halo(c, 0, (y0 + y1) / 2, 46 * s + 14, rgb(f[0])); c.restore();
  for (let j = 0; j < 2; j++) { c.save(); if (j) c.globalCompositeOperation = 'lighter'; c.globalAlpha *= j ? 0.85 : 0.9; c.fillStyle = rgb(f[j]); c.beginPath(); for (let i = 0; i < n; i++) for (const d of [-1, 1]) { const u = (i + (d > 0 ? 0.75 : 0.25)) / n, h = (15 + 7 * Math.sin(t * 17 + i * 2.3 + d)) * s * (j ? 0.52 : 1), w = 7.5 * Math.sqrt(s) * (j ? 0.6 : 1), y = y0 - len * u; c.moveTo(-d * 2, y + w); c.quadraticCurveTo(d * w * 1.5, y + w * 0.5, d * (w * 0.9 + h * 0.36), y - h); c.quadraticCurveTo(d * w * 0.1, y - h * 0.3, -d * 2, y - w); } c.fill(); c.restore(); }
  if (k.hot && !mad) { c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = '#fff8e0'; c.lineWidth = 4 + 2 * k.hot; c.beginPath(); c.moveTo(0, y0); c.lineTo(0, y1 + 3); c.stroke(); c.restore(); }
};
L.heroLook = v => ({ t: v.sword >= 6 ? 2 : v.sword >= 3 ? 1 : 0, bt: v.bow >= 6 ? 2 : v.bow >= 3 ? 1 : 0, a: v.hero >= 8 ? 2 : v.hero >= 4 ? 1 : 0 });
})(window);
