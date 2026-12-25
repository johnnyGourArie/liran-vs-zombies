/* Drawing tools: painted shapes, sprite cache, and the jointed puppet every fighter uses.
   Characters are drawn facing right with the feet at 0,0. */
(function (G) {
'use strict';
const L = G.LVZ, A = L.A = L.A || {};
const INK = A.INK = '#1b1018';
A.RES = 2;

A.canvas = function (w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const hex = c => { c = c.replace('#', ''); if (c.length === 3) c = c.replace(/./g, '$&$&'); const n = parseInt(c, 16); return [n >> 16, n >> 8 & 255, n & 255]; };
A.mix = function (a, b, t) { const x = hex(a), y = hex(b); return '#' + [0, 1, 2].map(i => Math.round(x[i] + (y[i] - x[i]) * t).toString(16).padStart(2, '0')).join(''); };
A.lit = (c, t) => A.mix(c, '#ffffff', t); A.dim = (c, t) => A.mix(c, '#120818', t);
A.rgba = (c, a) => { const x = hex(c); return 'rgba(' + x.join(',') + ',' + a + ')'; };

/* soft grain laid over every sprite so flat fills look painted */
let grain = null;
A.grain = function () {
  if (grain) return grain;
  const n = 128, c = A.canvas(n, n), x = c.getContext('2d'), r = L.rng(99), im = x.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = r() < 0.5 ? 0 : 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = r() * r() * 60; }
  x.putImageData(im, 0, 0);
  for (let i = 0; i < 60; i++) { x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.06)'; x.beginPath(); x.ellipse(r() * n, r() * n, 5 + r() * 16, 2 + r() * 5, r() * 3, 0, 7); x.fill(); }
  return grain = c;
};

/* ---------- pen ---------- */
class Pen {
  constructor(c) { this.c = c; this.y0 = -80; this.y1 = 0; this.lw = 2.6; }
  range(a, b) { this.y0 = a; this.y1 = b; return this; }
  fill(f) {
    if (Array.isArray(f)) { const g = this.c.createLinearGradient(0, this.y0, 0, this.y1); f.forEach((q, i) => g.addColorStop(i / (f.length - 1), q)); return g; }
    if (typeof f === 'string' && f[0] === '#') { const g = this.c.createLinearGradient(0, this.y0, 0, this.y1); g.addColorStop(0, A.lit(f, 0.16)); g.addColorStop(0.55, f); g.addColorStop(1, A.dim(f, 0.2)); return g; }
    return f;
  }
  /* outlined shape with a shadow on its back lower edge and a light on its front upper edge */
  s(d, f, o) {
    o = o || {}; const c = this.c, p = typeof d === 'string' ? new Path2D(d) : d, lw = o.lw === undefined ? this.lw : o.lw;
    c.lineJoin = c.lineCap = 'round';
    if (lw) { c.strokeStyle = o.ink || INK; c.lineWidth = lw * 2; c.stroke(p); }
    c.fillStyle = this.fill(f); c.fill(p);
    const sh = o.sh === undefined ? 1 : o.sh;
    if (sh) {
      c.save(); c.clip(p);
      c.save(); c.translate(5 * sh, -6 * sh); c.strokeStyle = 'rgba(28,6,46,.27)'; c.lineWidth = 13 * sh; c.stroke(p); c.restore();
      c.save(); c.translate(-2.5 * sh, 3.5 * sh); c.strokeStyle = 'rgba(255,250,225,.34)'; c.lineWidth = 4 * sh; c.stroke(p); c.restore();
      c.restore();
    }
    return this;
  }
  /* flat shape, no outline */
  f(d, f) { const c = this.c; c.fillStyle = f; c.fill(typeof d === 'string' ? new Path2D(d) : d); return this; }
  /* line */
  l(d, col, w) { const c = this.c; c.strokeStyle = col || INK; c.lineWidth = w || 2; c.lineJoin = c.lineCap = 'round'; c.stroke(typeof d === 'string' ? new Path2D(d) : d); return this; }
  /* thick line with an outline: straps, handles, horns */
  bar(d, col, w, lw) { this.l(d, INK, w + (lw === undefined ? this.lw : lw) * 2); this.l(d, col, w); return this; }
  o(x, y, rx, ry, f, o) { const p = new Path2D(); p.ellipse(x, y, rx, ry === undefined ? rx : ry, (o && o.r) || 0, 0, Math.PI * 2); return this.s(p, f, o); }
  dot(x, y, rx, ry, f, r) { const p = new Path2D(); p.ellipse(x, y, rx, ry === undefined ? rx : ry, r || 0, 0, Math.PI * 2); return this.f(p, f); }
  /* many circles melted into one mass: hair, beards, bushes, smoke */
  blob(cs, col, o) {
    o = o || {}; const p = new Path2D(); for (const q of cs) { p.moveTo(q[0] + q[2], q[1]); p.arc(q[0], q[1], q[2], 0, 7); }
    const c = this.c; c.strokeStyle = INK; c.lineWidth = (o.lw === undefined ? this.lw : o.lw) * 2; if (o.lw !== 0) c.stroke(p); c.fillStyle = this.fill(col); c.fill(p);
    const hi = A.lit(typeof col === 'string' ? col : col[0], 0.24), lo = A.dim(typeof col === 'string' ? col : col[1] || col[0], 0.32);
    c.lineCap = 'round';
    for (const q of cs) { c.strokeStyle = lo; c.lineWidth = Math.max(1.4, q[2] * 0.2); c.beginPath(); c.arc(q[0], q[1], q[2] * 0.66, 1.6, 3.4); c.stroke(); c.strokeStyle = hi; c.lineWidth = Math.max(1.3, q[2] * 0.17); c.beginPath(); c.arc(q[0], q[1], q[2] * 0.62, -1.9, -0.5); c.stroke(); }
    return this;
  }
  star(x, y, r, col, n, k) { const p = new Path2D(); n = n || 5; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * (k || 0.45) : r; p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); return this.s(p, col, { sh: 0.4, lw: 2 }); }
}
A.Pen = Pen;

/* ---------- sprite cache ---------- */
const cache = A.cache = new Map();
A.make = function (key, x0, y0, x1, y1, draw, res) {
  let s = cache.get(key); if (s) return s;
  res = res || A.RES; const pad = 7, w = x1 - x0 + pad * 2, h = y1 - y0 + pad * 2, c = A.canvas(w * res, h * res), x = c.getContext('2d', { willReadFrequently: true });
  x.scale(res, res); x.translate(pad - x0, pad - y0);
  const p = new Pen(x); p.range(y0, y1); draw(p, x);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.5; x.fillStyle = x.createPattern(A.grain(), 'repeat'); x.fillRect(0, 0, c.width, c.height);
  s = trim(c, x, x0 - pad, y0 - pad, res); cache.set(key, s); return s;
};
/* cuts away the empty border, so drawing a fighter does not push thousands of clear pixels around */
function trim(c, x, ox, oy, res) {
  const W = c.width, H = c.height, d = new Uint32Array(x.getImageData(0, 0, W, H).data.buffer); let a = W, b = -1, t = H, u = -1;
  for (let y = 0; y < H; y += 2) { const r = y * W; let i = 0; while (i < W && !d[r + i]) i += 2; if (i >= W) continue; let j = W - 1; while (j > i && !d[r + j]) j -= 2; if (i < a) a = i; if (j > b) b = j; if (y < t) t = y; u = y; }
  if (u < 0) return { c: A.canvas(1, 1), ox: 0, oy: 0, w: 1, h: 1 };
  a = Math.max(0, a - 3); t = Math.max(0, t - 3); b = Math.min(W, b + 4); u = Math.min(H, u + 4); const n = A.canvas(b - a, u - t); n.getContext('2d').drawImage(c, a, t, b - a, u - t, 0, 0, b - a, u - t); c.width = c.height = 1;
  return { c: n, ox: ox + a / res, oy: oy + t / res, w: (b - a) / res, h: (u - t) / res };
}
/* a piece is either a whole canvas or a rectangle inside a bigger picture */
A.put = function (c, s) { if (!s || s.none) return; if (s.sw) c.drawImage(s.c, s.sx, s.sy, s.sw, s.sh, s.ox, s.oy, s.w, s.h); else c.drawImage(s.c, s.ox, s.oy, s.w, s.h); };
function recolour(s, col, k) {
  if (!s || s.none) return s; if (s[k]) return s[k]; const w = s.sw || s.c.width, h = s.sh || s.c.height, q = k[0] === 't' && w / s.w > 1.3 ? 0.55 : 1, c = A.canvas(w * q, h * q), x = c.getContext('2d');
  x.drawImage(s.c, s.sx || 0, s.sy || 0, w, h, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-atop'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return s[k] = { c, ox: s.ox, oy: s.oy, w: s.w, h: s.h };
}
/* flat copies for hit flashes and for frozen or fire-lit units, and darker copies for limbs on the far side */
A.tint = (s, col) => recolour(s, col, 't' + col);
A.shaded = s => recolour(s, 'rgba(26,10,48,.36)', 'dk');
A.putter = (c, st) => s => { if (!s || s.none) return; A.put(c, s); if (st.col) { const g = c.globalAlpha; c.globalAlpha = g * (st.colA || 0.75); A.put(c, A.tint(s, st.col)); c.globalAlpha = g; } };

/* ---------- puppet ----------
   A look holds: head, body, uarm, larm, leg, wpn (front hand), off (back hand), back, size, and joint positions. */
const HIP = -35, SHO = -71, NECK = -77;
A.JOINT = { HIP, SHO, NECK };
function limb(ax, ay, bx, by, l1, l2, bend) {           /* where the elbow goes */
  const dx = bx - ax, dy = by - ay, d = Math.min(l1 + l2 - 0.01, Math.hypot(dx, dy) || 0.01), a = Math.acos(L.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), t = Math.atan2(dy, dx) + a * bend;
  return [ax + Math.cos(t) * l1, ay + Math.sin(t) * l1];
}
const E = L.ease, mixp = (a, b, t) => a + (b - a) * t;
/* The hero's three cuts as key poses, played by A.pose when atk.cut is set.
   time, hand x y, blade angle, up, lean, front leg, back leg, squash, other hand x y, step forward */
const CUTKEYS = [
  [[0, 16, -30, -112, 0, 0, 0, 0, 1, -14, -28, 0], [0.07, 4, -48, -92, 3, -0.12, 0.34, -0.34, 0.9, -4, -44, -4], [0.14, 2, -70, -34, -38, -0.24, 0.85, -0.7, 1.06, -5, -64, 6], [0.2, 42, -40, 100, -14, 0.28, 0.4, -0.75, 1.02, 34, -36, 18], [0.25, 34, -13, 144, 0, 0.42, 0.72, -0.62, 0.87, 27, -12, 24], [0.36, 33, -15, 138, 0, 0.36, 0.62, -0.5, 0.95, 26, -14, 24], [0.5, 16, -30, 248, 0, 0, 0, 0, 1, -14, -28, 0]],
  [[0, 16, -30, 248, 0, 0, 0, 0, 1, -14, -28, 0], [0.06, -12, -16, 236, 2, 0.16, 0.3, -0.35, 0.91, 14, -34, -4], [0.1, 6, -6, 176, 0, 0.22, 0.5, -0.45, 0.94, 6, -40, 6], [0.15, 44, -40, 84, -5, 0.04, 0.45, -0.5, 1.03, -16, -36, 16], [0.21, 32, -68, 6, -12, -0.2, 0.2, -0.4, 1.07, -26, -30, 18], [0.29, 28, -68, -8, -4, -0.18, 0.26, -0.34, 1.03, -24, -30, 16], [0.42, 16, -30, -112, 0, 0, 0, 0, 1, -14, -28, 0]],
  [[0, 16, -30, -112, 0, 0, 0, 0, 1, -14, -28, 0], [0.08, -6, -38, -96, 3, -0.08, 0.42, -0.42, 0.9, -22, -40, 0], [0.12, 40, -38, 92, -8, 0.06, 0.3, -0.5, 1.03, -30, -40, 4], [0.2, 44, -39, 90, -16, 0.05, 0.4, -0.6, 1.05, -34, -42, 6], [0.3, 40, -36, 94, 0, 0.14, 0.66, -0.55, 0.93, -30, -38, 8], [0.36, 34, -28, 112, 0, 0.16, 0.6, -0.5, 0.96, -26, -34, 8], [0.46, 16, -30, 248, 0, 0, 0, 0, 1, -14, -28, 0]]
];
const SPIN = [0.1, 0.3];      /* when he turns, and until when */
const spinAt = t => Math.max(0, Math.min(1, (t - SPIN[0]) / (SPIN[1] - SPIN[0]))) * Math.PI * 2;
function cutPose(P, k, t) {
  const Q = CUTKEYS[k]; let i = 0; while (i < Q.length - 2 && t > Q[i + 1][0]) i++; const a = Q[i], b = Q[i + 1], u = L.clamp((t - a[0]) / (b[0] - a[0]), 0, 1), q = i === Q.length - 2 || i === 0 ? L.ease(u) : u, v = n => a[n] + (b[n] - a[n]) * q;
  P.hx = v(1); P.hy = v(2); P.wa = v(3); P.up = v(4); P.lean = v(5); P.lf = v(6); P.lb = v(7); P.sy = v(8); P.sx = 1 / Math.sqrt(P.sy); P.gx = v(9); P.gy = v(10); P.dx = v(11); P.head = -P.lean * 0.3;
  if (k === 2) { const c = Math.cos(spinAt(t)); P.turn = Math.abs(c) < 0.2 ? (c < 0 ? -0.2 : 0.2) : c; }
  return P;
}
/* where the blade is at a moment of a cut: the hand and the tip, seen from between his feet */
A.bladeAt = function (k, t, len) {
  const P = cutPose({}, k, t), w = P.wa * Math.PI / 180, c = Math.cos(P.lean), s = Math.sin(P.lean), at = (x, y) => { x *= P.sx; y *= P.sy; return [P.dx + x * c - y * s, P.up + HIP + x * s + y * c]; };
  return [at(P.hx, P.hy), at(P.hx + Math.sin(w) * len, P.hy - Math.cos(w) * len)];
};
A.bladeUp = (k, t) => cutPose({}, k, t).up; A.spinAt = spinAt; A.SPIN = SPIN;
/* Pose from what the unit is doing. h: front hand, g: back hand, wa: weapon angle (0 up, 90 forward), all relative to the hips. */
A.pose = function (kind, anim, t, atk, combo) {
  const P = { bob: 0, lean: 0, head: 0, lf: 0, lb: 0, up: 0, hx: 16, hy: -30, gx: -14, gy: -28, wa: -112, ga: 12, draw: 0, trail: 0, sx: 1, sy: 1 };
  const br = Math.sin(t * 2.6);
  if (kind === 'spear') { P.hx = 17; P.hy = -30; P.gx = 2; P.gy = -28; P.wa = 34; }
  else if (kind === 'bow' || kind === 'gun') { P.hx = 10; P.hy = -26; P.gx = 20; P.gy = -30; P.ga = 20; P.wa = kind === 'gun' ? 40 : 0; }
  else if (kind === 'staff') { P.hx = 21; P.hy = -28; P.wa = 6; P.gx = -12; P.gy = -24; }
  else if (kind === 'heavy') { P.hx = 15; P.hy = -26; P.gx = 0; P.gy = -22; P.wa = -58; }
  else if (kind === 'claw') { P.hx = 24; P.hy = -34; P.gx = 14; P.gy = -40; }
  else if (kind === 'shield') { P.hx = 14; P.hy = -26; P.gx = 18; P.gy = -30; P.wa = 24; P.ga = 0; }
  else if (kind === 'drum' || kind === 'pipe') { P.hx = 20; P.hy = -32; P.gx = 12; P.gy = -34; P.wa = 30; P.ga = 30; }
  if (anim === 'idle' || anim === 'cheer') {
    P.sy = 1 + br * 0.014; P.sx = 1 - br * 0.01; P.head = br * 0.02; P.hy += br * 1.3; P.gy += br * 1.1; P.lf = 0.12; P.lb = -0.14;
    if (anim === 'cheer') { const j = Math.abs(Math.sin(t * 6.4)); P.up = -j * 22; P.hx = 45; P.hy = -56 - j * 5; P.wa = 16 + Math.sin(t * 6) * 10; P.gx = -40; P.gy = -58; P.lf = 0.25; P.lb = -0.25; P.head = -0.12; }
  } else if (anim === 'walk' || anim === 'run') {
    const run = anim === 'run', f = t * (run ? 14 : 7.4), s = Math.sin(f), am = run ? 0.95 : 0.52;
    P.lf = s * am; P.lb = -s * am; P.up = -Math.abs(Math.cos(f)) * (run ? 7 : 3.2); P.lean = run ? 0.2 : 0.05; P.head = Math.sin(f * 2) * 0.03 - P.lean * 0.4;
    P.hx += -s * (run ? 7 : 3.5); P.gx += s * (run ? 9 : 4.5); if (run && kind === 'sword') {      /* low and leaning into it, blade trailing behind */
      P.lean = 0.44 + Math.sin(f * 2) * 0.03; P.head = -0.2 + Math.sin(f * 2) * 0.03; P.up = -Math.abs(Math.cos(f)) * 9 + 3; P.lf = s * 1.15 + 0.12; P.lb = -s * 1.15 + 0.12; P.hx = -12 + s * 3; P.hy = -33 + Math.cos(f * 2) * 2; P.wa = -128 + s * 5; P.gx = -6 + s * 15; P.gy = -28 - Math.abs(s) * 5;
    }
    if (kind === 'claw') { P.hy += Math.sin(f) * 3; P.gy += Math.cos(f) * 3; }
  } else if (anim === 'hit') { P.lean = -0.24; P.head = -0.16; P.hx -= 8; P.lf = 0.3; P.lb = -0.2; }
  else if (anim === 'die') { const q = Math.min(1, t * 2.4); P.lean = -1.5 * E(q); P.up = -Math.sin(q * Math.PI) * 26; P.hx = 26; P.hy = -50; P.gx = 6; P.gy = -60; P.lf = 0.5; P.lb = 0.1; P.wa = -40; P.fall = q; }
  else if (anim === 'cast') { const q = Math.min(1, t / 0.7), k = Math.sin(q * Math.PI); if (kind === 'drum') { const b = Math.sin(t * 17); P.hy = -34 - Math.max(0, b) * 16; P.gy = -34 - Math.max(0, -b) * 16; P.up = -Math.abs(b) * 2; } else if (kind === 'pipe') { P.hx = 23; P.hy = -46; P.gx = 18; P.gy = -40; P.wa = 118; P.head = Math.sin(t * 5) * 0.07; P.lean = Math.sin(t * 2.6) * 0.05; } else { P.hx = mixp(P.hx, 16, k); P.hy = mixp(P.hy, -78, k); P.wa = mixp(P.wa, 12, k); P.gx = mixp(P.gx, 24, k); P.gy = mixp(P.gy, -58, k); P.head = -k * 0.12; P.lean = -k * 0.06; } }
  /* an ability: down he goes, up he leaps, and there he hangs with the sword over his head */ else if (anim === 'power') { const q = (a, b) => E(L.clamp((t - a) / (b - a), 0, 1)), d = q(0, 0.13) * (1 - q(0.16, 0.3)), k = q(0.16, 0.3) * (1 - q(0.94, 1.1)); P.lean = 0.3 * d - 0.12 * k; P.up = 9 * d - 66 * k; P.sy = 1 - 0.12 * d + 0.05 * k; P.hx = mixp(16, 14, k); P.hy = mixp(-30, -88, k); P.wa = mixp(-112, 4, k); P.gx = mixp(-14, -30, k); P.gy = mixp(-28, -44, k); P.lf = 0.5 * d + 0.45 * k; P.lb = -0.3 * d - 0.7 * k; P.head = -0.14 * k; }
  else if (anim === 'atk' && atk.cut !== undefined) cutPose(P, atk.cut, atk.t);
  else if (anim === 'atk') {
    const w = atk.wind, p = atk.t < w ? atk.t / w : 1 + Math.min(1, (atk.t - w) / Math.max(0.05, atk.end - w)), a = E(Math.min(1, p / 0.72)), b = p > 0.72 ? E(Math.min(1, (p - 0.72) / 0.36)) : 0, c = p > 1.3 ? E((p - 1.3) / 0.7) : 0;
    P.lf = 0.35 * b * (1 - c); P.lb = -0.3 * b * (1 - c);
    if (kind === 'bow') { P.gx = mixp(20, 38, a); P.gy = mixp(-30, -40, a); P.ga = mixp(20, 90, a); P.hx = p < 1 ? mixp(34, 2, a) : mixp(2, 14, c); P.hy = -41; P.draw = p < 1 ? a : 0; P.lean = p < 1 ? -a * 0.06 : 0.04 * (1 - c); }
    else if (kind === 'gun') { P.wa = 90; P.hx = 14 - (p >= 1 ? 8 * (1 - c) : 0); P.hy = -40; P.gx = 32 - (p >= 1 ? 8 * (1 - c) : 0); P.gy = -40; P.lean = p >= 1 ? -0.14 * (1 - c) : 0; }
    else if (kind === 'spear') { const x = p < 0.72 ? -16 * a : mixp(-16, 26, b) * (1 - c); P.hx = 17 + x; P.gx = 2 + x; P.hy = -38; P.gy = -37; P.wa = mixp(34, 88, a) - 54 * c; P.lean = p < 0.72 ? -0.1 * a : mixp(-0.1, 0.24, b) * (1 - c); P.trail = b * (1 - c); }
    else if (kind === 'claw') { P.hx = mixp(24, 8, a); P.hy = mixp(-34, -70, a); if (b) { P.hx = mixp(8, 38, b); P.hy = mixp(-70, -26, b); } P.gx = P.hx - 10; P.gy = P.hy - 6; P.lean = b * 0.26 * (1 - c) - a * 0.08 * (1 - b); }
    else if (kind === 'heavy') { P.hx = mixp(15, -4, a); P.hy = mixp(-26, -84, a); P.wa = mixp(-58, -30, a); if (b) { P.hx = mixp(-4, 36, b); P.hy = mixp(-84, -20, b); P.wa = mixp(-30, 118, b); } P.gx = P.hx - 9; P.gy = P.hy + 5; P.lean = -0.16 * a * (1 - b) + 0.3 * b * (1 - c); P.up = -7 * a * (1 - b); P.trail = b * (1 - c); if (c) { P.hx = mixp(36, 15, c); P.hy = mixp(-20, -26, c); P.wa = mixp(118, -58, c); P.gx = P.hx - 9; P.gy = P.hy + 5; } }
    else if (kind === 'staff') { P.hx = mixp(21, 30, b) - 10 * a * (1 - b); P.hy = -40; P.wa = mixp(6, 74, b); P.lean = b * 0.14 * (1 - c); }
    else {
      const m = combo || 0;
      if (m === 1) { P.hx = mixp(16, -8, a); P.hy = mixp(-30, -18, a); P.wa = mixp(-112, -140, a); if (b) { P.hx = mixp(-8, 26, b); P.hy = mixp(-18, -72, b); P.wa = mixp(-140, 38, b); } }
      else if (m === 2) { P.hx = mixp(16, -14, a); P.hy = mixp(-30, -44, a); P.wa = mixp(-112, -92, a); if (b) { P.hx = mixp(-14, 38, b); P.hy = mixp(-44, -38, b); P.wa = mixp(-92, 98, b); } }
      else { P.hx = mixp(16, 2, a); P.hy = mixp(-30, -82, a); P.wa = mixp(-112, -44, a); if (b) { P.hx = mixp(2, 35, b); P.hy = mixp(-82, -24, b); P.wa = mixp(-44, 122, b); } }
      P.gx = -16 - 6 * b; P.gy = -34; P.lean = -0.1 * a * (1 - b) + 0.22 * b * (1 - c); P.trail = b * (1 - c); P.up = -4 * a * (1 - b);
      if (c) { P.hx = mixp(P.hx, 16, c); P.hy = mixp(P.hy, -30, c); P.wa = mixp(P.wa > 60 ? P.wa : P.wa, -112, c); }
      if (kind === 'shield') { P.gx = 18; P.gy = -30; }
    }
  }
  return P;
};
const rot = d => d * Math.PI / 180;
/* zombies come head first with the blade held level, and every blow shows in the body: 'over' folds it, 'back' throws it back, 'shot' bends it double. give: {how, k, t} */
const ZOMBIE = K => K.zom === undefined ? K.zom = !K.hero && /^(sh[0-9A-Z]|br[A-Z]|.*z)$/.test(K.art || '') : K.zom;
function bend(P, K, st) {
  if (ZOMBIE(K) && (st.anim === 'walk' || st.anim === 'idle')) { if (K.kind === 'sword') { P.lean += 0.3; P.hx += 9; P.hy -= 2; P.wa = 72; } else if (K.kind === 'claw') P.lean += 0.2; else if (K.kind === 'heavy' || K.kind === 'spear') P.lean += 0.12; }
  const g = st.give; if (!g || g.t > 0.49) return; const u = (g.t < 0.07 ? g.t / 0.07 : 1 - E(L.clamp((g.t - 0.13) / 0.36, 0, 1))) * g.k * (K.size > 1.4 ? 0.35 : 1), how = g.how === 'over' ? 0.62 : g.how === 'back' ? -0.4 : 0.95; if (st.anim === 'hit' && g.how !== 'back') P.lean = 0.1; P.lean += how * u; P.head += how * 0.2 * u; P.lf += 0.2 * u; P.lb -= 0.15 * u;
}
/* which face to show: shouting while striking, wincing when hit, and a blink now and then */
function face(K, st) {
  const a = st.anim; if ((a === 'hit' || a === 'die') && K.hurt) return K.hurt; if (a === 'die' && K.shout) return K.shout;
  if ((a === 'atk' || a === 'cast') && K.shout && !(K.kind === 'bow' || K.kind === 'gun' || K.kind === 'staff')) return K.shout; if (a === 'cheer' && K.shout) return K.shout;
  if (K.blink && (st.t + K.art.length * 0.37) % 3.3 < 0.12 && !st.col) return K.blink; return K.head;
}
/* Draws a puppet. K is the look, st is {anim, t, atk, combo, col} */
A.puppet = function (c, K, st) {
  const P = A.pose(K.kind || 'sword', st.anim, st.t, st.atk || {}, st.combo), put = A.putter(c, st), al = K.arm || 19, long = K.kind === 'sword' && ZOMBIE(K) ? 1.5 : 1; bend(P, K, st); const ox = K.sx || 16, hy = HIP, sy = SHO, ny = NECK;
  c.save(); if (K.size && K.size !== 1) c.scale(K.size, K.size);
  if (P.dx) c.translate(P.dx, 0); if (P.turn !== undefined) c.scale(P.turn, 1);
  c.translate(0, P.up); if (P.fall !== undefined) c.translate(0, hy * 0.2 * P.fall);
  if (K.under) K.under(c, st, P, put);
  if (K.leg) for (const q of [[-K.lx, P.lb, 1], [K.lx, P.lf]]) { c.save(); c.translate(q[0], hy); if (P.fall) c.rotate(P.lean * 0.9); c.rotate(-q[1]); put(q[2] ? A.shaded(K.leg) : K.leg); c.restore(); }
  c.translate(0, hy); c.rotate(P.lean); c.scale(P.sx, P.sy); c.translate(0, -hy);
  if (K.back) { c.save(); c.translate(0, -76); c.rotate(st.anim === 'walk' || st.anim === 'run' ? 0.05 + Math.sin(st.t * 7) * 0.03 : Math.sin(st.t * 1.9) * 0.012); c.translate(0, 76); put(K.back); c.restore(); }
  if (K.flow) K.flow(c, st, P);
  const arm = (ax, hx, hyy, bend, near) => {
    const bx = hx, by = hy + hyy, e = limb(ax, sy, bx, by, al, al, bend), a1 = Math.atan2(e[1] - sy, e[0] - ax) - Math.PI / 2, u = near ? K.uarm : A.shaded(K.uarm), l = near ? K.larm : A.shaded(K.larm);
    c.save(); c.translate(ax, sy); c.rotate(a1); put(u); c.restore(); if (near === 2 && K.pad) { c.save(); c.translate(ax + 1, sy - 1); c.rotate(a1 * 0.55); put(K.pad); c.restore(); }
    c.save(); c.translate(e[0], e[1]); c.rotate(Math.atan2(by - e[1], bx - e[0]) - Math.PI / 2); put(l); c.restore();
  };
  const held = (s, x, y, a) => { if (!s) return; c.save(); c.translate(x, y); c.rotate(rot(a)); if (long > 1 && s === K.wpn) c.scale(1, long); put(s); c.restore(); };
  if (!K.offFront) arm(K.kind === 'bow' ? -ox + 6 : -ox, P.gx, P.gy, K.kind === 'bow' ? -1 : 1, 0);
  if (K.off && !K.offFront) { if (K.kind === 'bow') A.drawBow(c, K.off, P.gx, hy + P.gy, P.ga, P.draw, put); else held(K.off, P.gx, hy + P.gy, P.ga); }
  if (K.wpnBack) held(K.wpn, P.hx, hy + P.hy, P.wa);
  put(K.body);
  c.save(); c.translate(K.hx || 0, ny); c.rotate(P.head - P.lean * 0.45); put(face(K, st)); c.restore();
  if (K.front) K.front(c, put);
  if (K.wpn && !K.wpnBack && K.kind !== 'bow') { const B = K.hero && st.blade; if (B) { c.save(); c.translate(P.hx, hy + P.hy); c.rotate(rot(P.wa)); if (B.size !== 1) c.scale(B.size, B.size); if (B.fire || st.mad) A.blaze(c, B, st.t, -16, -66, st.mad); put(K.wpn); if (B.shine && !st.mad) A.blaze(c, B, st.t, -16, -66); c.restore(); } else held(K.wpn, P.hx, hy + P.hy, P.wa); }
  arm(ox - 3, P.hx, P.hy, 1, 2);
  if (K.offFront) { arm(-ox + 8, P.gx, P.gy, 1, 1); held(K.off, P.gx, hy + P.gy, P.ga); }
  c.restore(); return P;
};
A.drawBow = function (c, s, x, y, ang, draw, put) {
  if (!s || s.none) return; c.save(); c.translate(x, y); c.rotate(rot(ang - 90)); const n = s.nock || 36, pull = draw * 26, line = (col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-9, -n); c.lineTo(-9 - pull, 0); c.lineTo(-9, n); c.stroke(); };
  line('rgba(27,16,24,.8)', 3.4); line('#f4ecd8', 1.5); if (draw > 0.05 && s.arrow) { c.save(); c.translate(23 - pull, 0); put(s.arrow); c.restore(); } put(s); c.restore();
};
/* a ribbon that trails behind the wearer: shaded folds and a stitched edge */
A.ribbon = function (c, x, y, len, w, col, t, speed, seed) {
  const n = 9, pts = [], wind = 0.5 + speed * 1.2;
  for (let i = 0; i <= n; i++) { const k = i / n; pts.push([x - len * k * (0.55 + speed * 0.45), y + (1 - speed) * len * 0.55 * k * k + Math.sin(t * (5 + speed * 7) - k * 5 + seed) * (3 + 8 * k) * wind * 0.6]); }
  const wd = k => w * (0.8 + 0.35 * k), P = new Path2D(); pts.forEach((p, i) => P[i ? 'lineTo' : 'moveTo'](p[0], p[1] - wd(i / n) / 2)); const e = pts[n], q = wd(1) / 2; P.lineTo(e[0] + 7, e[1]); P.lineTo(e[0], e[1] + q); for (let i = n - 1; i >= 0; i--) P.lineTo(pts[i][0], pts[i][1] + wd(i / n) / 2); P.closePath();
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 4.4; c.stroke(P); c.fillStyle = col; c.fill(P); c.save(); c.clip(P);
  for (let i = 0; i < n; i++) { const d = pts[i + 1][1] - pts[i][1]; c.fillStyle = d > 0 ? 'rgba(20,6,50,' + Math.min(0.42, d * 0.07) + ')' : 'rgba(255,255,255,' + Math.min(0.38, -d * 0.06) + ')'; c.fillRect(pts[i + 1][0] - 0.5, Math.min(pts[i][1], pts[i + 1][1]) - w, pts[i][0] - pts[i + 1][0] + 1, w * 2 + 10); }
  c.strokeStyle = 'rgba(20,6,50,.35)'; c.lineWidth = 3; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1] + wd(i / n) / 2 - 0.5)); c.stroke(); c.restore();
};
})(window);
