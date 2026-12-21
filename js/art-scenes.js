/* Stages. Each theme is painted once into a few wide strips that slide at different speeds. */
(function (G) {
'use strict';
const L = G.LVZ, A = L.A, INK = A.INK, lit = A.lit, dim = A.dim, mix = A.mix, rgba = A.rgba, W = L.WORLD;
const GY = A.GY = 540;          /* where feet touch the ground */
const H = 720;

const T = A.THEME = {
  valley: { sky: ['#5fb4e8', '#a9dcf2', '#e8f6ea'], sun: ['#fff8d8', 930, 120, 46], far: '#8fbfc0', mid: '#6fa67c', near: '#4f8a48', grass: ['#8cc04e', '#4e8a34', '#2c5a26'], path: ['#d9b57e', '#a97f4e'], leaf: ['#7cc045', '#3f8a32', '#1f5a2a'], trunk: '#6a4630', rock: '#8a9a82', moss: '#7ab048', water: ['#8fe0ea', '#3f9ab8'], house: 1, cloud: '#ffffff', amb: 'pollen', haze: '#d8f0ea' },
  night: { night: 1, sky: ['#141a48', '#2c3a7c', '#5a5ca0'], moon: ['#fff6c8', 980, 118, 54], far: '#3a4a86', mid: '#2c4470', near: '#234058', grass: ['#4a7a58', '#275048', '#142f34'], path: ['#8a7a78', '#54485a'], leaf: ['#4a8a5a', '#235a4a', '#10343a'], trunk: '#3a2c3a', rock: '#5a6480', moss: '#4a7a5a', water: ['#6a9ae0', '#24408a'], house: 1, lamps: 1, cloud: '#5a68a8', stars: 1, amb: 'firefly', haze: '#4a5a9a', tint: 'rgba(28,30,96,.20)' },
  snow: { sky: ['#7fb8e0', '#bcdcf0', '#f4f6f4'], sun: ['#fffbe8', 860, 130, 40], far: '#b4cce0', mid: '#94b4cc', near: '#7c9cb4', grass: ['#ffffff', '#cfe0ee', '#93aecb'], path: ['#e4e2dc', '#b4b4bc'], leaf: ['#ffffff', '#c8dcec', '#5a8a7a'], trunk: '#5a4640', rock: '#93a4b8', moss: '#ffffff', water: ['#e0f6ff', '#8fc4e0'], house: 1, snow: 1, cloud: '#ffffff', amb: 'snow', haze: '#eef6fc' },
  frost: { night: 1, sky: ['#0f1a3e', '#1f3a70', '#4f7aa8'], moon: ['#e8f6ff', 300, 110, 48], far: '#3f5a8a', mid: '#34507c', near: '#2a4468', grass: ['#b8d0ec', '#7a9ac8', '#3f5a8e'], path: ['#a4b0c8', '#6a7898'], leaf: ['#cfe4fa', '#7fa4cc', '#2f5a72'], trunk: '#33303e', rock: '#5f7496', moss: '#c8dcf2', water: ['#a8e0ff', '#3f78b8'], house: 1, snow: 1, lamps: 1, stars: 1, aurora: 1, cloud: '#46629a', amb: 'snow', haze: '#5a80b0', tint: 'rgba(20,40,110,.18)' },
  blossom: { sky: ['#86cfd8', '#c4e8e2', '#f4f4de'], sun: ['#fffbe0', 640, 150, 50], far: '#a4c6b4', mid: '#82b07c', near: '#5f9a50', grass: ['#a4d652', '#5f9e3a', '#33682a'], path: ['#cfae7e', '#987650'], leaf: ['#ffdcea', '#f79ac0', '#cf5f94'], trunk: '#5a3a34', rock: '#8c9a88', moss: '#7fb648', water: ['#9ae4ea', '#459fb8'], house: 1, cloud: '#ffffff', amb: 'petal', haze: '#e4f2e0' },
  ruins: { night: 1, ruin: 1, dead: 1, sky: ['#0c1226', '#222c4e', '#5a5a80'], moon: ['#ffd0b8', 1010, 128, 44], far: '#2c3658', mid: '#262c4c', near: '#1f2340', grass: ['#56628a', '#2f3a60', '#171c38'], path: ['#6e6688', '#423e5a'], leaf: ['#6a6a98', '#3e3e68', '#1e1e3c'], trunk: '#3c3448', rock: '#565e94', moss: '#4a5a8c', water: ['#8a6ab0', '#2a2450'], house: 1, graves: 1, stars: 1, cloud: '#3a4470', amb: 'wisp', haze: '#4a4a78', tint: 'rgba(36,20,80,.16)' },
  cavern: { night: 1, cave: 1, sky: ['#04140f', '#0c3324', '#1f6a44'], far: '#1c5a40', mid: '#14482f', near: '#0e3626', grass: ['#6ad05a', '#2c7a40', '#0f3a26'], path: ['#7aa06a', '#3f6446'], leaf: ['#8af06a', '#2f9a5a', '#0f4a34'], trunk: '#2c3a30', rock: '#3c5a4c', moss: '#6ad05a', water: ['#b0ff7a', '#2fa04a'], crystal: '#8affb0', skulls: 1, amb: 'spore', haze: '#2f8a5a', tint: 'rgba(10,70,40,.12)' },
  ember: { night: 1, cave: 1, sky: ['#120408', '#3a0a10', '#8a2414'], far: '#5a1a1c', mid: '#421216', near: '#300c12', grass: ['#8a4c30', '#50281c', '#220e0c'], path: ['#b27a4a', '#623a24'], leaf: ['#ff9a40', '#b83a20', '#5a1418'], trunk: '#221014', rock: '#4a2c30', moss: '#7a3a2c', water: ['#ffe070', '#ff5a18'], lava: 1, crystal: '#ff7a3a', skulls: 1, amb: 'ember', haze: '#a02c18', tint: 'rgba(120,10,0,.13)' },
  abyss: { night: 1, cave: 1, sky: ['#0a120e', '#1c2c1e', '#5a3a1c'], far: '#2e4a36', mid: '#243a2a', near: '#1a2c20', grass: ['#7ab04a', '#3c6a34', '#16301c'], path: ['#8a9a62', '#4c5c3c'], leaf: ['#8af06a', '#2f9a5a', '#0f4a34'], trunk: '#2c3a30', rock: '#46524a', moss: '#6a9a3a', water: ['#ffe070', '#ff5a18'], lava: 1, crystal: '#ff7a3a', skulls: 1, amb: 'ember', haze: '#7a4a24', tint: 'rgba(60,50,0,.10)' },
  marsh: { night: 1, sky: ['#1a1030', '#3a2458', '#7a4a88'], moon: ['#d8ffd0', 760, 120, 60], far: '#4a346a', mid: '#3a2a56', near: '#2c2246', grass: ['#6a8a6a', '#3a5a50', '#1a2c34'], path: ['#7a7084', '#463e56'], leaf: ['#8a7aa0', '#54466e', '#2a2040'], trunk: '#2c2234', rock: '#5a5472', moss: '#5a8a6a', water: ['#a0ffc0', '#3a8a7a'], graves: 1, dead: 1, stars: 1, cloud: '#5a4a80', amb: 'wisp', haze: '#6a5a90', tint: 'rgba(50,20,90,.16)' }
};

function wrap(c, w, x, r, f) { f(x); if (x + r > w) f(x - w); if (x - r < 0) f(x + w); }     /* keeps strips seamless */
const vgrad = (c, y0, y1, cs) => { const g = c.createLinearGradient(0, y0, 0, y1); cs.forEach((q, i) => g.addColorStop(i / (cs.length - 1), q)); return g; };
function dabs(c, x, y, rx, ry, n, cols, r, s) { for (let i = 0; i < n; i++) { const a = r() * 6.283, q = Math.sqrt(r()), px = x + Math.cos(a) * rx * q, py = y + Math.sin(a) * ry * q, k = (py - y) / ry; c.fillStyle = cols[k < -0.25 + (r() - 0.5) * 0.7 ? 0 : k < 0.42 + (r() - 0.5) * 0.5 ? 1 : 2]; c.beginPath(); c.ellipse(px, py, s * (0.6 + r() * 0.9), s * (0.32 + r() * 0.4), (r() - 0.5) * 1.6, 0, 7); c.fill(); } }
function cloudPuff(c, x, y, s, col, a, r) { const u = new Path2D(), l = new Path2D(); for (let i = 0; i < 7; i++) { const X = x + (i - 3) * 24 * s + r() * 12 * s, Y = y - Math.sin(i / 6 * Math.PI) * 18 * s + r() * 6, a1 = (26 + r() * 14) * s, b1 = (13 + r() * 7) * s; u.moveTo(X + a1, Y); u.ellipse(X, Y, a1, b1, 0, 0, 7); l.moveTo(X + a1 * 0.86, Y - b1 * 0.3); l.ellipse(X, Y - b1 * 0.3, a1 * 0.86, b1 * 0.7, 0, 0, 7); } c.fillStyle = rgba(col, a * 0.8); c.fill(u); c.fillStyle = rgba(col, a * 0.7); c.fill(l); }

/* a tall rounded peak with streaks, bushes and mist at its foot */
function peak(c, x, base, w, h, col, th, r) {
  const y = base - h, p = new Path2D(), k = w * (0.2 + r() * 0.12);
  p.moveTo(x - w * 0.62, base + 40); p.bezierCurveTo(x - w * 0.5, base - h * 0.4, x - w * 0.44, y + h * 0.16, x - k, y + h * 0.04); p.bezierCurveTo(x - k * 0.4, y - h * 0.03, x + k * 0.6, y - h * 0.02, x + k, y + h * 0.07); p.bezierCurveTo(x + w * 0.42, y + h * 0.22, x + w * 0.46, base - h * 0.4, x + w * 0.62, base + 40); p.closePath();
  c.fillStyle = vgrad(c, y, base, [lit(col, 0.2), col, mix(col, th.haze, 0.55)]); c.fill(p);
  c.save(); c.clip(p);
  c.fillStyle = rgba(dim(col, 0.35), 0.3); c.beginPath(); c.moveTo(x - w * 0.7, base + 40); c.bezierCurveTo(x - w * 0.3, base - h * 0.3, x - w * 0.34, y + h * 0.4, x - w * 0.1, y - 10); c.lineTo(x - w, y - 10); c.lineTo(x - w, base + 40); c.fill();
  for (let i = 0; i < 16; i++) { const sx = x - w * 0.45 + r() * w * 0.9, sy = y + h * (0.12 + r() * 0.6); c.strokeStyle = r() < 0.5 ? rgba(dim(col, 0.4), 0.2) : rgba(lit(col, 0.45), 0.22); c.lineWidth = 2 + r() * 5; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + (r() - 0.5) * 16, sy + h * 0.1, sx + (sx - x) * 0.22, sy + h * (0.14 + r() * 0.2)); c.stroke(); }
  if (th.snow) { c.fillStyle = 'rgba(255,255,255,.82)'; c.beginPath(); c.moveTo(x - w * 0.4, y + h * 0.22); for (let i = 0; i <= 10; i++) c.lineTo(x - w * 0.4 + w * 0.8 * i / 10, y + h * (0.16 + (i % 2 ? 0.1 : 0) + r() * 0.05)); c.lineTo(x + w * 0.4, y - 20); c.lineTo(x - w * 0.4, y - 20); c.fill(); }
  c.restore();
  if (!th.cave && !th.snow) dabs(c, x, y + h * 0.06, k * 1.15, h * 0.05, 26, [lit(mix(col, th.leaf[1], 0.5), 0.18), mix(col, th.leaf[1], 0.55), mix(col, th.leaf[2], 0.55)], r, 8);
  if (th.lava && r() < 0.6) { c.strokeStyle = 'rgba(255,120,40,.65)'; c.lineWidth = 3; c.beginPath(); let lx = x + (r() - 0.5) * w * 0.3, ly = y + h * 0.2; c.moveTo(lx, ly); for (let i = 0; i < 6; i++) { lx += (r() - 0.5) * 26; ly += h * 0.11; c.lineTo(lx, ly); } c.stroke(); }
}

/* ---------- things that stand in the scene ---------- */
const PROP = {
  tree(th, r) { return A.make('tree' + th.id + r.k, -150, -330, 170, 14, (p, c) => {
    const rn = L.rng(r.k * 91 + 7), tr = th.trunk; p.range(-300, 0);
    p.s('M-20,8 C-8,-30 -24,-70 -4,-120 C6,-150 26,-160 44,-196 L56,-190 C44,-160 34,-140 30,-116 C26,-86 22,-40 34,8Z', tr, { lw: 3.2 });
    p.bar('M-2,-118 C-24,-146 -50,-156 -74,-160', tr, 10, 3); p.bar('M34,-150 C60,-164 84,-164 108,-176', tr, 9, 3); p.l('M-2,-4 C2,-40 -8,-70 8,-116 M14,0 C14,-40 12,-70 20,-110', rgba(dim(tr, 0.5), 0.6), 3);
    if (th.dead) { p.bar('M44,-190 C40,-220 60,-240 56,-276 M52,-224 C70,-236 86,-240 98,-262 M-72,-160 C-96,-166 -108,-190 -126,-198 M-60,-158 C-66,-180 -60,-200 -72,-222 M104,-176 C122,-176 134,-190 146,-206', tr, 6, 2.8); return; }
    const cl = [[-78, -172, 58, 30], [8, -214, 74, 38], [96, -188, 60, 30], [50, -262, 62, 32], [-30, -250, 50, 26]];
    for (const q of cl) { c.fillStyle = INK; c.beginPath(); c.ellipse(q[0], q[1], q[2] + 4, q[3] + 4, 0, 0, 7); c.fill(); }
    for (const q of cl) { c.fillStyle = th.leaf[2]; c.beginPath(); c.ellipse(q[0], q[1], q[2], q[3], 0, 0, 7); c.fill(); }
    c.save(); const crown = new Path2D(); for (const q of cl) { crown.moveTo(q[0] + q[2], q[1]); crown.ellipse(q[0], q[1], q[2], q[3], 0, 0, 7); } c.clip(crown); for (const q of cl) { dabs(c, q[0], q[1], q[2] * 0.98, q[3] * 0.95, 130, th.leaf, rn, 8.5); } c.restore();
  }, 1.4); },
  pine(th, r) { return A.make('pine' + th.id + r.k, -80, -280, 80, 10, (p, c) => { const rn = L.rng(r.k * 31 + 3); p.range(-270, 0); p.s('M-9,6 L-6,-70 L6,-70 L9,6Z', th.trunk, { lw: 3 }); if (th.dead) { p.bar('M0,-60 L0,-210 M0,-100 L-40,-140 M0,-130 L38,-166 M0,-164 L-26,-196', th.trunk, 6, 2.8); return; } for (let i = 0; i < 5; i++) { const y = -48 - i * 44, w = 72 - i * 13; p.range(y - 66, y); p.s('M0,' + (y - 74) + ' C' + w * 0.3 + ',' + (y - 40) + ' ' + w * 0.7 + ',' + (y - 16) + ' ' + w + ',' + (y - 4) + ' C' + w * 0.5 + ',' + (y + 10) + ' -' + w * 0.5 + ',' + (y + 10) + ' -' + w + ',' + (y - 4) + ' C-' + w * 0.7 + ',' + (y - 16) + ' -' + w * 0.3 + ',' + (y - 40) + ' 0,' + (y - 74) + 'Z', [th.leaf[1], th.leaf[2]], { lw: 3 }); dabs(c, w * 0.12, y - 26, w * 0.52, 22, 26, [th.leaf[0], th.leaf[0], th.leaf[1]], rn, 7); } }, 1.4); },
  house(th, r) { return A.make('house' + th.id + r.k, -170, -230, 170, 10, (p, c) => {
    const roof = th.snow ? '#dfeaf4' : th.ruin ? '#3a4468' : r.k % 2 ? '#3f5f8a' : '#5a6a74', wall = th.ruin ? '#5c5a78' : th.night ? '#8a7f8a' : '#efe4cc', wood = th.ruin ? '#3e3040' : '#8a4a34'; p.range(-120, 6);
    p.s('M-116,6 L-116,-88 L116,-88 L116,6Z', wall); for (const x of [-116, -60, 0, 60, 116]) p.bar('M' + x + ',4 L' + x + ',-88', wood, 8, 2.6); p.bar('M-116,-44 L116,-44', wood, 6, 2.4);
    for (const x of [-88, 30]) { p.s('M' + x + ',-78 L' + (x + 34) + ',-78 L' + (x + 34) + ',-50 L' + x + ',-50Z', th.ruin ? '#141026' : th.night ? '#ffd87a' : '#7a96a0', { sh: 0.4, lw: 2.4 }); if (!th.ruin) p.l('M' + (x + 17) + ',-78 L' + (x + 17) + ',-50 M' + x + ',-64 L' + (x + 34) + ',-64', wood, 2.4); }
    p.range(-190, -84); p.s('M-160,-84 C-126,-92 -104,-120 -88,-150 L88,-150 C104,-120 126,-92 160,-84 C150,-70 -150,-70 -160,-84Z', roof, { lw: 3.4 }); for (let i = -6; i < 7; i++) p.l('M' + i * 13 + ',-148 C' + i * 15 + ',-124 ' + i * 18 + ',-100 ' + i * 21 + ',-80', rgba(dim(roof, 0.45), 0.6), 3);
    if (th.ruin) { p.s('M' + (r.k % 2 ? 20 : -84) + ',-128 l22,-12 l16,10 l14,-4 l6,22 l-20,8 l-26,-4Z', '#120e22', { sh: 0, lw: 2.6 }); p.bar('M' + (r.k % 2 ? -96 : 74) + ',4 l' + (r.k % 2 ? 40 : -34) + ',-96', wood, 8, 2.6); }
    p.range(-226, -146); p.s('M-104,-148 C-84,-154 -66,-176 -58,-196 L58,-196 C66,-176 84,-154 104,-148Z', lit(roof, 0.08), { lw: 3.2 }); p.bar('M-64,-198 L64,-198', th.night ? '#a88a4a' : '#ffc93f', 9, 3); p.s('M-72,-198 C-84,-204 -84,-216 -74,-220 C-74,-210 -64,-208 -58,-204Z M72,-198 C84,-204 84,-216 74,-220 C74,-210 64,-208 58,-204Z', th.night ? '#a88a4a' : '#ffc93f', { sh: 0.3 });
  }, 1); },
  lantern(th) { return A.make('stone' + th.id, -30, -124, 30, 8, p => { const s = th.rock; p.range(-120, 6); p.s('M-24,6 L-18,-10 L18,-10 L24,6Z', s); p.s('M-9,-10 L-7,-60 L7,-60 L9,-10Z', lit(s, 0.1)); p.s('M-20,-60 L20,-60 L16,-68 L-16,-68Z', s); p.s('M-14,-68 L14,-68 L14,-94 L-14,-94Z', lit(s, 0.14)); p.s('M-8,-72 L8,-72 L8,-90 L-8,-90Z', th.lamps || th.night ? ['#fffbd0', '#ffc040'] : '#3a3a44', { sh: 0, lw: 2 }); p.s('M-28,-92 C-16,-98 -8,-108 0,-118 C8,-108 16,-98 28,-92 C16,-88 -16,-88 -28,-92Z', s); p.o(0, -118, 5, 5, lit(s, 0.2), { sh: 0.3 }); }, 1.5); },
  banner(th, r) { return A.make('flag' + r.k + (th.cave ? 'c' : ''), -12, -230, 62, 8, p => { p.range(-226, 6); p.bar('M0,6 L0,-222', '#7a5030', 7, 2.8); p.bar('M-4,-214 L50,-214', '#7a5030', 5, 2.4); p.range(-210, -80); const c = th.cave || th.graves ? '#5a2a7a' : ['#2f6fd8', '#ffc93f'][r.k % 2]; p.s('M6,-210 L46,-210 L46,-92 L26,-106 L6,-90Z', c); const e = th.cave || th.graves ? '#c8a0e8' : ['#ffc93f', '#2f6fd8'][r.k % 2]; p.star(26, -172, 13, e); p.l('M14,-144 L38,-144 M14,-132 L38,-132 M14,-120 L38,-120', e, 3.4); }, 1.4); },
  grave(th, r) { return A.make('grave' + th.id + r.k, -40, -90, 40, 8, p => { const s = th.rock; p.range(-86, 6); if (r.k % 3 === 0) p.s('M-8,6 L-8,-44 L-28,-44 L-28,-58 L-8,-58 L-8,-80 L8,-80 L8,-58 L28,-58 L28,-44 L8,-44 L10,6Z', s); else p.s(r.k % 3 === 1 ? 'M-26,6 L-24,-50 C-22,-80 22,-80 24,-50 L26,6Z' : 'M-22,6 L-26,-66 L-4,-74 L20,-62 L26,6Z', s); p.l('M-12,-44 L12,-44 M-12,-34 L8,-34 M-14,-20 L-4,-12 L-8,0', rgba(dim(s, 0.5), 0.8), 3); p.blob([[-24, 2, 6], [-14, 4, 6], [20, 3, 7]], th.moss, { lw: 2 }); }, 1.4); },
  skulls(th, r) { return A.make('skulls' + r.k, -46, -56, 46, 8, p => { p.range(-52, 6); const sk = (x, y, s) => { p.s('M' + (x - 13 * s) + ',' + (y - 8 * s) + ' C' + (x - 14 * s) + ',' + (y - 26 * s) + ' ' + (x + 14 * s) + ',' + (y - 26 * s) + ' ' + (x + 13 * s) + ',' + (y - 8 * s) + ' L' + (x + 7 * s) + ',' + (y - 3 * s) + ' L' + (x + 7 * s) + ',' + (y + 3 * s) + ' L' + (x - 7 * s) + ',' + (y + 3 * s) + ' L' + (x - 7 * s) + ',' + (y - 3 * s) + 'Z', '#e4dcc2', { sh: 0.5, lw: 2.2 }); p.dot(x - 5 * s, y - 10 * s, 3.6 * s, 4.2 * s, INK); p.dot(x + 6 * s, y - 10 * s, 3.4 * s, 4 * s, INK); p.dot(x + 0.5 * s, y - 4 * s, 1.6 * s, 2 * s, INK); }; sk(-26, 2, 1); sk(24, 3, 1.05); sk(-2, 3, 1.12); sk(-13, -18, 0.95); sk(13, -18, 1); sk(0, -36, 0.9); }, 1.4); },
  crystal(th, r) { return A.make('cryst' + th.id + r.k, -60, -140, 60, 8, p => { const c = th.crystal; p.range(-136, 6); p.s('M-40,6 L-52,-40 L-34,-66 L-18,-44 L-14,6Z', [lit(c, 0.5), c, dim(c, 0.4)]); p.s('M8,6 L16,-52 L36,-76 L50,-44 L42,6Z', [lit(c, 0.5), c, dim(c, 0.4)]); p.s('M-24,6 L-22,-84 L0,-132 L20,-86 L20,6Z', [lit(c, 0.6), c, dim(c, 0.45)]); p.l('M0,-128 L-2,4 M-34,-62 L-28,4 M36,-72 L30,4', 'rgba(255,255,255,.55)', 2.4); }, 1.4); },
  spike(th, r) { return A.make('spike' + th.id + r.k, -80, -260, 80, 10, p => { p.range(-250, 8); p.s('M-60,8 C-40,-40 -34,-120 -10,-240 C2,-140 24,-60 60,8Z', th.rock, { lw: 3.2 }); p.s('M20,8 C30,-30 40,-70 54,-120 C62,-70 70,-30 78,8Z', dim(th.rock, 0.1), { lw: 3 }); p.l('M-20,-120 C-24,-70 -34,-30 -40,0 M4,-140 C6,-80 14,-40 26,0', rgba(lit(th.rock, 0.4), 0.5), 4); if (th.lava) p.l('M-14,-170 L-6,-130 L-18,-90 L-4,-50 L-16,-10', '#ff8a30', 3.4); }, 1.3); }
};

/* the gate Liran defends: a round stone moon gate with a living light inside */
function gateSprite(th, grave) {
  return A.make('gate' + (grave ? 'g' : '') + th.id, -190, -380, 190, 26, (p) => {
    const stone = grave ? '#6a6478' : th.night ? '#a8aac4' : '#dcd8cc', blue = grave ? '#4a2a5a' : '#2f62b8', gold = grave ? '#b8a05a' : '#ffc93f', wood = grave ? '#3a2c3a' : '#8a4a34';
    p.range(-20, 26); p.s('M-184,26 L-168,2 L168,2 L184,26Z', dim(stone, 0.12), { lw: 3.4 }); p.s('M-160,2 L-148,-16 L148,-16 L160,2Z', stone, { lw: 3.2 });
    for (const x of [-128, 128]) { p.range(-270, -16); p.s('M' + (x - 20) + ',-16 L' + (x - 17) + ',-272 L' + (x + 17) + ',-272 L' + (x + 20) + ',-16Z', wood, { lw: 3.4 }); p.s('M' + (x - 25) + ',-16 L' + (x - 25) + ',-48 L' + (x + 25) + ',-48 L' + (x + 25) + ',-16Z', gold, { sh: 0.6 }); p.s('M' + (x - 23) + ',-232 L' + (x + 23) + ',-232 L' + (x + 23) + ',-254 L' + (x - 23) + ',-254Z', gold, { sh: 0.6 }); }
    const ring = new Path2D(); ring.arc(0, -138, 122, 0, 7); ring.moveTo(88, -138); ring.arc(0, -138, 88, 0, 7, true); p.range(-262, -16); p.s(ring, stone, { lw: 3.4 });
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; p.l('M' + Math.cos(a) * 91 + ',' + (-138 + Math.sin(a) * 91) + ' L' + Math.cos(a) * 119 + ',' + (-138 + Math.sin(a) * 119), rgba(dim(stone, 0.5), 0.55), 3); }
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.196; if (grave) { const x = Math.cos(a) * 105, y = -138 + Math.sin(a) * 105; p.o(x, y, 10, 9, '#e4dcc2', { sh: 0.4, lw: 2.2 }); p.dot(x - 3.6, y - 1, 2.4, 2.8, INK); p.dot(x + 3.6, y - 1, 2.4, 2.8, INK); } else p.star(Math.cos(a) * 105, -138 + Math.sin(a) * 105, 9, gold, 4, 0.5); }
    p.range(-350, -262); p.s('M-188,-262 C-152,-270 -128,-296 -112,-322 L112,-322 C128,-296 152,-270 188,-262 C196,-272 196,-282 194,-290 C200,-268 192,-246 176,-246 L-176,-246 C-192,-246 -200,-268 -194,-290 C-196,-282 -196,-272 -188,-262Z', blue, { lw: 3.6 }); for (let i = -7; i < 8; i++) p.l('M' + i * 15 + ',-319 C' + i * 17 + ',-300 ' + i * 20 + ',-276 ' + i * 23 + ',-254', rgba(dim(blue, 0.5), 0.65), 4);
    p.bar('M-116,-326 L116,-326', gold, 11, 3.4); p.s('M-22,-326 L0,-366 L22,-326Z', gold, { lw: 3 }); if (grave) { p.o(0, -342, 9, 9, '#e4dcc2', { sh: 0.4, lw: 2 }); p.dot(-3, -343, 2.2, 2.6, INK); p.dot(3, -343, 2.2, 2.6, INK); } else p.o(0, -340, 7, 7, '#59d8ff', { sh: 0.4, lw: 2.2 });
    if (th.snow) { p.range(-340, -290); p.s('M-114,-322 C-100,-336 100,-336 114,-322 C100,-312 80,-320 60,-310 C40,-318 20,-308 0,-314 C-20,-306 -50,-318 -70,-310 C-90,-318 -104,-312 -114,-322Z', '#ffffff', { sh: 0.4, lw: 2 }); }
  }, 1.5);
}
function towerSprite(th, grave) {
  return A.make('tower' + (grave ? 'g' : '') + th.id, -96, -248, 96, 26, p => {
    const wall = grave ? '#4a4458' : th.night ? '#9a94a8' : '#efe6d2', wood = grave ? '#2e2430' : '#8a5030', stone = th.rock; p.range(-60, 26);
    p.s('M-78,26 L-70,-44 L70,-44 L78,26Z', stone, { lw: 3.4 }); p.l('M-72,-20 L72,-20 M-74,4 L74,4 M-30,-44 L-30,-20 M20,-44 L20,-20 M-52,-20 L-52,4 M-6,-20 L-6,4 M44,-20 L44,4', rgba(dim(stone, 0.5), 0.6), 3); p.s('M-82,-44 L82,-44 L76,-56 L-76,-56Z', lit(stone, 0.15), { lw: 3 });
    p.range(-188, -56); p.s('M-62,-56 L-55,-180 L55,-180 L62,-56Z', wall, { lw: 3.4 }); p.bar('M-61,-58 L-54,-178 M61,-58 L54,-178', wood, 11, 3); p.bar('M-58,-112 L58,-112', wood, 8, 2.6);
    if (grave) { p.bar('M-26,-126 L26,-164 M26,-126 L-26,-164', '#e4dcc2', 5, 2.2); p.o(0, -147, 18, 16, '#e4dcc2', { sh: 0.6 }); p.dot(-6, -149, 4.6, 5.4, INK); p.dot(7, -149, 4.6, 5.4, INK); p.dot(0, -140, 2.2, 2.8, INK); } else { p.s('M-22,-176 L22,-176 L22,-120 L0,-131 L-22,-120Z', '#2f6fd8'); p.star(0, -154, 13, '#ffc93f'); }
    p.s('M-22,-102 L22,-102 L22,-66 L-22,-66Z', th.night ? '#ffcf6a' : '#6a7a86', { sh: 0.5 }); p.l('M0,-102 L0,-66 M-22,-84 L22,-84', wood, 4);
    p.range(-210, -176); p.s('M-86,-180 L86,-180 L92,-200 L-92,-200Z', wood, { lw: 3.4 });
  }, 1.5);
}
function railSprite(grave) { return A.make('rail' + (grave ? 'g' : ''), -98, -44, 98, 6, p => { const w = grave ? '#4a3a48' : '#a8663a'; p.range(-40, 2); for (const x of [-84, -42, 0, 42, 84]) p.bar('M' + x + ',2 L' + (x + (x > 0 ? 2 : -2)) + ',-36', w, 9, 2.8); p.bar('M-92,-24 L92,-24', lit(w, 0.1), 9, 2.8); if (!grave) for (const x of [-84, -42, 0, 42, 84]) p.o(x + (x > 0 ? 2 : -2), -38, 5, 5, '#ffc93f', { sh: 0.3, lw: 2 }); }, 1.5); }
function bellSprite() { return [A.make('bellframe', -60, -190, 60, 12, p => { p.range(-186, 8); p.bar('M-42,8 L-36,-160 M42,8 L36,-160', '#8a4a34', 11, 3); p.bar('M-56,-162 L56,-162', '#a85c3c', 13, 3); p.s('M-58,-168 L0,-188 L58,-168Z', '#2f62b8'); }, 1.5), A.make('bell', -34, -6, 34, 84, p => { p.range(-2, 80); p.bar('M0,-4 L0,8', '#d8c8a0', 5, 2); p.s('M-12,8 C-24,14 -24,44 -30,66 L30,66 C24,44 24,14 12,8Z', '#c8943a'); p.s('M-32,64 L32,64 L30,74 L-30,74Z', '#e8b850', { sh: 0.4 }); p.l('M-24,34 L24,34 M-25,42 L25,42', '#8a5a1a', 2.6); p.star(0, 23, 7, '#ffe08a'); p.o(0, 77, 5, 5, '#8a5a1a', { sh: 0.3, lw: 2 }); }, 1.5)]; }
function portalSprite(rising) { return A.make('portal' + (rising ? 'r' : ''), -130, -330, 130, 16, p => { const c = rising ? '#b8a888' : '#4a3c4c'; p.range(-320, 12); p.bar('M-86,12 C-110,-90 -96,-220 -30,-284', c, 34, 3.6); p.bar('M86,12 C110,-90 96,-220 30,-284', c, 34, 3.6); p.bar('M-92,-180 C-120,-200 -124,-230 -118,-250 M92,-180 C120,-200 124,-230 118,-250 M-20,-290 C-26,-310 -20,-322 -10,-328 M20,-290 C26,-310 20,-322 10,-328', c, 12, 3); p.o(0, -282, 30, 28, '#e4dcc2'); p.dot(-10, -284, 8, 9, INK); p.dot(11, -284, 8, 9, INK); p.dot(0, -268, 3.4, 4.4, INK); p.l('M-10,-260 L-10,-254 M-3,-259 L-3,-252 M4,-259 L4,-252 M11,-260 L11,-254', INK, 3); for (const x of [-98, 98]) for (const y of [-40, -110]) p.star(x * (1 + y * 0.0006), y, 9, rising ? '#59a8ff' : '#b8ff5a', 4, 0.4); }, 1.4); }

/* ---------- strips ---------- */
function skyStrip(th) {
  const w = 1600, cv = A.canvas(w, H), c = cv.getContext('2d'), r = L.rng(17);
  c.fillStyle = vgrad(c, 0, 470, th.sky); c.fillRect(0, 0, w, H);
  if (th.stars) for (let i = 0; i < 130; i++) { c.fillStyle = 'rgba(255,255,240,' + (0.25 + r() * 0.7) + ')'; const s = r() * 1.7 + 0.5; c.fillRect(r() * w, r() * 330, s, s); }
  if (th.aurora) for (let k = 0; k < 3; k++) { for (let x = 0; x < w; x += 6) { const y = 90 + k * 40 + Math.sin(x * 0.006 + k * 2) * 34 + Math.sin(x * 0.017 + k) * 12, g = c.createLinearGradient(0, y - 70, 0, y + 20); g.addColorStop(0, 'rgba(80,255,190,0)'); g.addColorStop(0.8, k === 1 ? 'rgba(150,120,255,.13)' : 'rgba(80,255,190,.15)'); g.addColorStop(1, 'rgba(80,255,190,0)'); c.fillStyle = g; c.fillRect(x, y - 70, 6, 90); } }
  const orb = th.sun || th.moon; if (orb) { const g = c.createRadialGradient(orb[1], orb[2], orb[3] * 0.6, orb[1], orb[2], orb[3] * 4); g.addColorStop(0, rgba(orb[0], 0.55)); g.addColorStop(1, rgba(orb[0], 0)); c.fillStyle = g; c.fillRect(0, 0, w, H); c.fillStyle = orb[0]; c.beginPath(); c.arc(orb[1], orb[2], orb[3], 0, 7); c.fill(); if (th.moon) { c.fillStyle = 'rgba(120,130,170,.18)'; for (const q of [[-14, -12, 11], [16, 4, 14], [-6, 20, 8], [20, -22, 6]]) { c.beginPath(); c.arc(orb[1] + q[0], orb[2] + q[1], q[2] * orb[3] / 54, 0, 7); c.fill(); } } }
  if (th.cloud) for (let i = 0; i < 7; i++) cloudPuff(c, r() * w, 70 + r() * 190, 0.8 + r() * 1.1, th.cloud, th.night ? 0.16 : 0.42, r);
  if (th.cave) {
    for (let i = 0; i < 40; i++) { c.fillStyle = rgba(th.haze, 0.05 + r() * 0.05); c.beginPath(); c.ellipse(r() * w, 160 + r() * 330, 120 + r() * 160, 40 + r() * 70, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 26; i++) { const x = i * w / 26 + r() * 30, h = 60 + r() * 190, q = 16 + r() * 34; c.fillStyle = vgrad(c, 0, h, [dim(th.near, 0.5), mix(th.far, th.near, 0.5)]); c.beginPath(); c.moveTo(x - q, -4); c.quadraticCurveTo(x - q * 0.3, h * 0.5, x, h); c.quadraticCurveTo(x + q * 0.3, h * 0.5, x + q, -4); c.fill(); }
  }
  return cv;
}
function farStrip(th, seed, col, y, n, hmin, hmax) {
  const w = 1700, cv = A.canvas(w, H), c = cv.getContext('2d'), r = L.rng(seed), list = [];
  for (let i = 0; i < n; i++) list.push([i * w / n + r() * 90, hmin + r() * (hmax - hmin), 150 + r() * 130, r() * 1e6 | 0]);
  list.sort((a, b) => b[1] - a[1]);
  for (const q of list) wrap(c, w, q[0], q[2], x => peak(c, x, y + 50, q[2], q[1], col, th, L.rng(q[3])));
  c.fillStyle = vgrad(c, y - 90, y + 60, [rgba(th.haze, 0), rgba(th.haze, 0.75)]); c.fillRect(0, y - 90, w, 330);
  return cv;
}
function nearStrip(th, rising) {
  const w = 2100, cv = A.canvas(w, H), c = cv.getContext('2d'), r = L.rng(41), y = GY - 62, items = [];
  /* rolling ground behind the lane */
  for (let k = 0; k < 2; k++) { c.fillStyle = vgrad(c, y - 90, y + 60, k ? [lit(th.near, 0.08), th.near] : [mix(th.near, th.haze, 0.4), mix(th.near, th.haze, 0.2)]); c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= w; x += 10) c.lineTo(x, y - (k ? 10 : 44) - Math.sin(x / w * 6.2832 * (k ? 3 : 2) + k) * (k ? 20 : 26) - Math.sin(x / w * 6.2832 * 7) * 7); c.lineTo(w, H); c.fill(); }
  const put = (s, x, yy, sc, al) => wrap(c, w, x, 200, q => { c.save(); c.globalAlpha = al || 1; c.translate(q, yy); c.scale(sc, sc); A.put(c, s); c.restore(); });
  if (th.house) for (const q of [[260, 0.72, 0], [470, 0.6, 1], [1180, 0.7, 2], [1420, 0.58, 3], [1880, 0.66, 1]]) items.push([q[0], y + 4 - q[1] * 14, PROP.house(th, { k: q[2] }), q[1]]);
  for (let i = 0; i < 13; i++) { const x = 60 + i * 160 + r() * 70, s = 0.45 + r() * 0.3; items.push([x, y - 6 + r() * 16, th.cave ? PROP.spike(th, { k: i % 3 }) : i % 3 ? PROP.pine(th, { k: i % 4 }) : PROP.tree(th, { k: 5 + i % 3 }), s]); }
  if (th.crystal) for (let i = 0; i < 8; i++) items.push([120 + i * 260 + r() * 60, y + 10, PROP.crystal(th, { k: i % 2 }), 0.5 + r() * 0.3]);
  if (th.graves) for (let i = 0; i < 16; i++) items.push([40 + i * 130 + r() * 50, y + 8 + r() * 12, PROP.grave(th, { k: i }), 0.5 + r() * 0.2]);
  items.sort((a, b) => a[1] - b[1]).forEach(q => put(q[2], q[0], q[1], q[3]));
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = rgba(th.haze, th.cave ? 0.2 : 0.3); c.fillRect(0, 0, w, H); c.globalCompositeOperation = 'source-over';
  return cv;
}
function groundStrip(th) {
  const w = 1500, over = 4, top = GY - 90, s = 1.25, B = H + 40, cv = A.canvas((w + over) * s, (B - top) * s), c = cv.getContext('2d'), r = L.rng(63); c.scale(s, s); c.translate(0, -top);
  const edge = (x, a, b) => Math.sin(x / w * 6.2832 * 5 + a) * b + Math.sin(x / w * 6.2832 * 13 + a * 2) * b * 0.45;
  c.fillStyle = vgrad(c, top + 10, H, [th.grass[0], th.grass[1], th.grass[1], th.grass[2]]); c.beginPath(); c.moveTo(-10, B); for (let x = -8; x <= w + 16; x += 8) c.lineTo(x, top + 26 + edge(x, 1, 7)); c.lineTo(w + 16, B); c.fill();
  for (let i = 0; i < 520; i++) { const x = r() * w, y = top + 36 + r() * 240, q = r(); wrap(c, w, x, 20, X => { c.strokeStyle = rgba(q < 0.5 ? th.grass[0] : th.grass[2], 0.28 + q * 0.3); c.lineWidth = 2; c.beginPath(); c.moveTo(X, y); c.lineTo(X + 4 - q * 8, y - 5 - q * 8); c.moveTo(X + 4, y); c.lineTo(X + 7, y - 4 - q * 6); c.stroke(); }); }
  /* the path */
  const pt = GY - 40, pb = GY + 44, P = new Path2D(); P.moveTo(-40, pt + edge(-40, 2, 6)); for (let x = -40; x <= w + 40; x += 8) P.lineTo(x, pt + edge(x, 2, 6)); for (let x = w + 40; x >= -40; x -= 8) P.lineTo(x, pb + edge(x, 4, 7)); P.closePath();
  c.lineJoin = 'round'; c.strokeStyle = rgba(th.grass[2], 0.55); c.lineWidth = 9; c.stroke(P); c.fillStyle = vgrad(c, pt, pb, [dim(th.path[1], 0.12), th.path[0], th.path[0], th.path[1]]); c.fill(P);
  c.save(); c.clip(P);
  for (let i = 0; i < 260; i++) { const x = r() * w, y = pt + r() * (pb - pt), q = r(); wrap(c, w, x, 50, X => { c.fillStyle = rgba(q < 0.5 ? dim(th.path[1], 0.2) : lit(th.path[0], 0.3), 0.16 + q * 0.14); c.beginPath(); c.ellipse(X, y, 10 + q * 34, 2 + q * 4, 0, 0, 7); c.fill(); }); }
  for (let i = 0; i < 70; i++) { const x = r() * w, y = pt + 6 + r() * (pb - pt - 12), q = 2 + r() * 5; wrap(c, w, x, 10, X => { c.fillStyle = rgba(INK, 0.35); c.beginPath(); c.ellipse(X, y + 1.6, q + 1.2, q * 0.6 + 1, 0, 0, 7); c.fill(); c.fillStyle = lit(th.rock, 0.12); c.beginPath(); c.ellipse(X, y, q, q * 0.6, 0, 0, 7); c.fill(); }); }
  c.restore();
  for (let i = 0; i < 90; i++) { const x = r() * w, y = i % 2 ? pt + edge(x, 2, 6) + 3 : pb + edge(x, 4, 7) + 5, q = r(); wrap(c, w, x, 20, X => { for (let k = 0; k < 5; k++) { c.strokeStyle = [th.grass[0], th.grass[1], lit(th.grass[0], 0.2)][k % 3]; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(X + k * 4 - 8, y); c.quadraticCurveTo(X + k * 4 - 8 + (k - 2) * 2, y - 7, X + k * 4 - 8 + (k - 2) * 4, y - 10 - q * 9); c.stroke(); } }); }
  if (th.lava) for (let i = 0; i < 12; i++) { const x = r() * w; let y = pb + 20 + r() * 70; c.strokeStyle = 'rgba(255,150,50,.9)'; c.shadowColor = '#ff5a10'; c.shadowBlur = 14; c.lineWidth = 3.4; c.beginPath(); let X = x; c.moveTo(X, y); for (let k = 0; k < 5; k++) { X += 14 + r() * 20; y += (r() - 0.5) * 22; c.lineTo(X, y); } c.stroke(); c.shadowBlur = 0; }
  c.fillStyle = vgrad(c, GY + 60, H, ['rgba(8,4,20,0)', 'rgba(8,4,20,.42)']); c.fillRect(0, GY + 60, w + over, 200);
  return { cv, w, over, top, h: B - top };
}
function rockStrip(th) {
  const w = 1900, hh = 290, s = 1.1, cv = A.canvas(w * s, hh * s), c = cv.getContext('2d'), r = L.rng(85), p = new A.Pen(c); c.scale(s, s);
  const col = th.snow || th.cave ? th.rock : mix(th.rock, th.moss, 0.22);
  const rock = (x, y, a, b, sd) => {
    const n = L.rng(sd), q = (n() - 0.5) * 0.6, sl = 0.56 + n() * 0.2, sr = 0.4 + n() * 0.28; c.save(); c.translate(x, y); p.range(-b, b * 0.5);
    const d = th.cave ? 'M' + -a + ',' + b + ' L' + -a * 0.74 + ',' + -b * 0.24 + ' L' + -a * 0.36 + ',' + -b * sl + ' L' + a * q * 0.5 + ',' + -b + ' L' + a * 0.36 + ',' + -b * sr + ' L' + a * 0.8 + ',' + -b * 0.1 + ' L' + a + ',' + b + 'Z'
      : 'M' + -a + ',' + b + ' C' + -a * 1.06 + ',' + b * 0.3 + ' ' + -a * 1.0 + ',' + -b * 0.22 + ' ' + -a * 0.7 + ',' + -b * sl + ' C' + -a * 0.52 + ',' + -b * (sl + 0.24) + ' ' + a * (q - 0.3) + ',' + -b * 1.0 + ' ' + a * q + ',' + -b + ' C' + a * (q + 0.26) + ',' + -b * 0.99 + ' ' + a * 0.52 + ',' + -b * (sr + 0.3) + ' ' + a * 0.72 + ',' + -b * sr + ' C' + a * 0.96 + ',' + -b * 0.16 + ' ' + a * 1.05 + ',' + b * 0.3 + ' ' + a + ',' + b + 'Z';
    p.s(d, col, { lw: 3.6 }); const P = new Path2D(d); c.save(); c.clip(P);
    c.fillStyle = rgba(lit(col, 0.45), 0.42); c.beginPath(); c.moveTo(a * q, -b * 1.02); c.lineTo(-a * 0.74, -b * sl); c.lineTo(-a * 0.92, b * 0.2); c.lineTo(-a * 0.42, b * 0.1); c.lineTo(-a * 0.2, -b * 0.42); c.closePath(); c.fill();
    c.fillStyle = rgba(dim(col, 0.5), 0.4); c.beginPath(); c.moveTo(a * q, -b * 1.02); c.lineTo(a * (q + 0.12), -b * 0.3); c.lineTo(a * 0.3, b); c.lineTo(a * 1.2, b); c.lineTo(a * 0.8, -b * sr); c.closePath(); c.fill();
    for (let k = 0; k < 26; k++) { c.fillStyle = rgba(n() < 0.5 ? lit(col, 0.4) : dim(col, 0.4), 0.2); c.beginPath(); c.ellipse((n() - 0.5) * a * 1.8, -b + n() * b * 1.7, 4 + n() * 16, 2 + n() * 7, n() * 3, 0, 7); c.fill(); }
    let k1 = a * (q + 0.08), k2 = -b * 0.7; c.strokeStyle = rgba(dim(col, 0.65), 0.65); c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(k1, k2); for (let k = 0; k < 4; k++) { k1 += (n() - 0.45) * a * 0.3; k2 += b * 0.22; c.lineTo(k1, k2); } c.stroke(); c.restore(); c.restore();
    if (!th.cave) { const m = [lit(th.moss, 0.2), th.moss, dim(th.moss, 0.3)]; c.save(); c.translate(x, y); c.clip(P); dabs(c, a * q - a * 0.08, -b * 0.9, a * 0.5, b * 0.16, 54, m, r, 7.5); dabs(c, -a * 0.66, -b * (sl - 0.1), a * 0.3, b * 0.18, 30, m, r, 7); if (n() < 0.7) dabs(c, a * 0.62, -b * (sr - 0.06), a * 0.24, b * 0.13, 22, m, r, 6.5); c.restore(); }
  };
  /* the big ones stand behind, the small ones fill the gaps in front */
  for (const big of [1, 0]) for (let i = 0; i < 8; i++) { const x = (i + (big ? 0 : 0.5)) * w / 8 + (r() - 0.5) * 70, a = big ? 122 + r() * 50 : 74 + r() * 40, b = big ? 124 + r() * 54 : 66 + r() * 40, sd = 1 + Math.floor(r() * 1e6); wrap(c, w, x, a + 8, X => rock(X, hh - 24, a, b, sd)); }
  if (th.crystal) for (let i = 0; i < 6; i++) { const x = 100 + i * 310 + r() * 80; c.save(); c.translate(x, hh - 4); c.scale(0.7, 0.7); A.put(c, PROP.crystal(th, { k: i % 2 })); c.restore(); }
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = vgrad(c, 40, hh, ['rgba(8,4,24,.12)', 'rgba(8,4,24,.55)']); c.fillRect(0, 0, w, hh);
  return { cv, w, h: hh };
}
const BR = { x0: W.bridge[0], x1: W.bridge[1] };       /* where the bridge is */
function bridgeSprites(th, rising) {
  const wood = th.cave ? '#4a3c44' : th.ruin ? '#5a3a4c' : '#a85c3a', len = BR.x1 - BR.x0, NP = Math.round(len / 66);
  const back = A.make('brb' + th.id, -30, -70, len + 30, 230, (p, c) => {
    c.save(); const q = new Path2D('M24,-60 C40,-20 20,30 40,230 L' + (len - 20) + ',230 C' + (len - 34) + ',60 ' + (len - 10) + ',-10 ' + (len - 30) + ',-60Z'); c.fillStyle = vgrad(c, -60, 190, [th.water[1], th.water[0], th.water[1]]); c.fill(q); c.clip(q); const r = L.rng(5); for (let i = 0; i < 60; i++) { c.fillStyle = r() < 0.5 ? rgba(lit(th.water[0], 0.5), 0.5) : rgba(dim(th.water[1], 0.3), 0.4); c.beginPath(); c.ellipse(30 + r() * (len - 60), -50 + r() * 230, 14 + r() * 34, 2 + r() * 3, 0, 0, 7); c.fill(); } c.restore();
    p.range(-46, 52); p.s('M-16,-44 L' + (len + 16) + ',-44 L' + (len + 26) + ',52 L-26,52Z', wood, { lw: 3.6 }); for (let i = 1, n = Math.round(len / 23); i < n; i++) p.l('M' + (i * len / n - 8) + ',-42 L' + (i * len / n - 12) + ',50', rgba(dim(wood, 0.55), 0.7), 3); p.l('M-12,-38 L' + (len + 12) + ',-38', rgba('#ffffff', 0.25), 3);
    p.s('M-26,52 L' + (len + 26) + ',52 L' + (len + 22) + ',66 L-22,66Z', dim(wood, 0.3), { lw: 3.2 });
    p.range(-70, -40); for (let i = 0; i <= NP; i++) p.bar('M' + (i * len / NP) + ',-44 L' + (i * len / NP) + ',-66', dim(wood, 0.1), 9, 2.8); p.bar('M-14,-60 L' + (len + 14) + ',-60', lit(wood, 0.12), 8, 2.8);
  }, 1.3);
  const front = A.make('brf' + th.id, -34, -30, len + 34, 40, p => { p.range(-26, 34); for (let i = 0; i <= NP; i++) p.bar('M' + (i * (len + 24) / NP - 12) + ',34 L' + (i * (len + 24) / NP - 12) + ',-16', wood, 12, 3); p.bar('M-24,-10 L' + (len + 24) + ',-10', lit(wood, 0.14), 11, 3); p.bar('M-24,10 L' + (len + 24) + ',10', wood, 7, 2.8); for (let i = 0; i <= NP; i++) p.o(i * (len + 24) / NP - 12, -20, 7, 7, th.cave ? '#8a7a6a' : '#ffc93f', { sh: 0.4, lw: 2.4 }); }, 1.4);
  return { back, front };
}

/* ---------- the finished stage ---------- */
const CUT = GY - 34;          /* the ground covers everything below this line */
function crop(cv) { const w = cv.width, k = A.canvas(w >> 3, CUT >> 2), x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(cv, 0, 0, w, CUT, 0, 0, k.width, k.height); const d = x.getImageData(0, 0, k.width, k.height).data; let t = 0; for (; t < k.height; t++) { let any = false; for (let i = 3 + t * k.width * 4, e = i + k.width * 4; i < e; i += 4) if (d[i]) { any = true; break; } if (any) break; } const y = Math.max(0, t * 4 - 8), n = A.canvas(w, CUT - y); n.getContext('2d').drawImage(cv, 0, y, w, CUT - y, 0, 0, w, CUT - y); cv.width = cv.height = 1; return { cv: n, w, y, h: CUT - y }; }
const scenes = {}; let recent = [];
A.scene = function (id, rising) {
  const key = id + (rising ? 'r' : ''); if (scenes[key]) return scenes[key];
  const th = Object.assign({ id }, T[id]);
  const S = { id, th, rising, sky: crop(skyStrip(th)), far: crop(farStrip(th, 5, th.far, 400, 9, 170, 330)), mid: crop(farStrip(th, 23, th.mid, 440, 8, 120, 230)), near: crop(nearStrip(th, rising)), ground: groundStrip(th), rocks: rockStrip(th), bridge: bridgeSprites(th, rising), gate: gateSprite(th, rising), tower: towerSprite(th, rising), rail: railSprite(rising), bell: bellSprite(), portal: portalSprite(rising), items: [], glow: [] };
  const r = L.rng(id.length * 131 + 9), it = S.items, yb = GY - 46;
  const add = (s, x, y, sc, z) => it.push({ s, x, y, sc: sc || 1, z: z || 0 });
  const wet = x => x > BR.x0 - 50 && x < BR.x1 + 30;
  if (th.house) { add(PROP.house(th, { k: 0 }), -400, yb + 2, 1); }
  for (const x of [-560, 70, 1290, 1640, 2010, 2390, 2750, 3080]) { const k = Math.floor(r() * 4); if (th.cave) { add(PROP.spike(th, { k: k % 3 }), x + 40, yb, 0.95); if (th.crystal) { add(PROP.crystal(th, { k: k % 2 }), x + 120, yb + 6, 0.8); S.glow.push([x + 120, yb - 40, th.crystal, 110]); } } else add(k % 2 ? PROP.tree(th, { k }) : PROP.tree(th, { k: k + 4 }), x, yb, 0.86 + r() * 0.24); }
  for (const x of [10, 1235, 1830, 2560]) add(PROP.banner(th, { k: Math.floor(r() * 2) }), x, yb + 8, 0.92);
  if (!th.cave && !th.graves) for (const x of [-70, 1215, 1500, 2130, 2620]) { add(PROP.lantern(th), x, yb + 12, 0.9); if (th.lamps) S.glow.push([x, yb - 62, '#ffc860', 130]); }
  if (th.graves) for (let i = 0; i < 22; i++) { const x = -330 + i * 158 + r() * 50, y = yb + 8 + r() * 8, q = 0.8 + r() * 0.3; if (!wet(x) && Math.abs(x - W.gate) > 170) add(PROP.grave(th, { k: i }), x, y, q); }
  if (th.skulls) for (const x of [-60, 1330, 1760, 2300, 2900]) add(PROP.skulls(th, { k: 0 }), x, yb + 14, 0.9);
  for (let i = 0; i < 9; i++) if (!th.graves) add(PROP.grave(th, { k: i }), 2830 + i * 66 + r() * 26, yb + 6 + r() * 12, 0.7 + r() * 0.35);
  it.sort((a, b) => a.y - b.y); S.amb = th.amb;
  scenes[key] = S; recent = recent.filter(k => k !== key); recent.push(key); if (recent.length > 2) { const old = recent.shift(); delete scenes[old]; }
  return S;
};
function strip(c, cv, w, h, y, cam, vw, sp, oy, over) { let x = -((cam * sp + (oy || 0)) % w); if (x > 0) x -= w; x = Math.round(x * 2) / 2; for (; x < vw; x += w) c.drawImage(cv, x, y, w + (over || 1), h); }
A.sceneSky = function (c, S, cam, vw, lift) {
  c.drawImage(S.sky.cv, -((cam + 900) * 0.02) % 200 - 2, 0, Math.max(1600, vw + 220), S.sky.h);
  for (const q of [[S.far, 0.1, 0], [S.mid, 0.24, 300]]) strip(c, q[0].cv, q[0].w, q[0].h, q[0].y - lift, cam, vw, q[1], q[2]);
};
A.sceneBack = function (c, S, cam, vw) { A.sceneSky(c, S, cam, vw, 0); A.sceneLane(c, S, cam, vw); };
A.sceneLane = function (c, S, cam, vw) {
  strip(c, S.near.cv, S.near.w, S.near.h, S.near.y, cam, vw, 0.5, 100);
  strip(c, S.ground.cv, S.ground.w, S.ground.h, S.ground.top, cam, vw, 1, 0, S.ground.over);
  const put = (s, x, y, sc) => { const X = x - cam; if (X < -260 * sc || X > vw + 260 * sc) return; c.save(); c.translate(X, y); if (sc !== 1) c.scale(sc, sc); A.put(c, s); c.restore(); };
  for (const q of S.items) if (q.x < BR.x0) put(q.s, q.x, q.y, q.sc);
  const bx = BR.x0 - cam; if (bx < vw + 40 && bx > BR.x0 - BR.x1 - 60) { c.save(); c.translate(bx, GY); A.put(c, S.bridge.back); c.restore(); }
  for (const q of S.items) if (q.x >= BR.x0) put(q.s, q.x, q.y, q.sc);
};
/* swirling light: used inside the gate and in the enemy portal */
A.swirl = function (c, x, y, R, cols, t, k) {
  c.save(); c.translate(x, y); if (k) c.scale(k, 1); c.beginPath(); c.arc(0, 0, R, 0, 7); c.clip();
  const g = c.createRadialGradient(0, 0, 4, 0, 0, R); g.addColorStop(0, cols[0]); g.addColorStop(0.5, cols[1]); g.addColorStop(1, cols[2]); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2);
  c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = t * (0.9 + i * 0.07) + i * 0.9, q = R * (0.2 + i * 0.12); c.strokeStyle = 'rgba(255,255,255,' + (0.42 - i * 0.04) + ')'; c.lineWidth = 7 - i * 0.7; c.beginPath(); c.arc(Math.cos(a) * 5, Math.sin(a) * 5, q, a, a + 1.9); c.stroke(); }
  c.restore();
};
A.GATEY = GY - 48;
A.sceneGate = function (c, S, cam, vw, t, b) {
  const gx = W.gate - cam, y = A.GATEY, put = (s, X, Y, r) => { c.save(); c.translate(X, Y); if (r) c.rotate(r); A.put(c, s); c.restore(); };
  if (W.towers[0] - cam > -120 && W.towers[0] - cam < vw + 120) put(S.tower, W.towers[0] - cam, y);
  if (gx > -220 && gx < vw + 220) {
    const hurt = b ? 1 - b.gate.hp / b.gate.mhp : 0, dead = b && b.gate.hp <= 0, sh = b && b.gate.flash > 0 ? Math.sin(t * 80) * 4 : 0;
    if (!dead) A.swirl(c, gx + sh, y - 138, 92, S.rising ? ['#e8ff9a', '#6ad03a', '#1c4a2a'] : hurt > 0.66 ? ['#ffe0d0', '#f0785a', '#7a2230'] : hurt > 0.33 ? ['#fff4d0', '#f0c050', '#8a5a20'] : ['#eaffff', '#4ac8f0', '#1f4aa8'], t);
    put(S.gate, gx + sh, y); if (b && b.gate.flash > 0) { c.save(); c.globalAlpha = Math.min(0.6, b.gate.flash * 3); c.translate(gx + sh, y); A.put(c, A.tint(S.gate, '#ff5a3a')); c.restore(); }
    if (hurt > 0.3) { c.strokeStyle = 'rgba(30,14,30,.8)'; c.lineWidth = 3; c.beginPath(); for (const q of [[-92, -200, 1], [70, -230, -1], [-60, -60, 1], [96, -90, -1]].slice(0, hurt > 0.66 ? 4 : 2)) { c.moveTo(gx + q[0], y + q[1]); c.lineTo(gx + q[0] + 12 * q[2], y + q[1] + 16); c.lineTo(gx + q[0] + 4 * q[2], y + q[1] + 30); c.lineTo(gx + q[0] + 18 * q[2], y + q[1] + 48); } c.stroke(); }
  }
  if (b && b.cfg.bell && W.bell - cam > -80) { put(S.bell[0], W.bell - cam, y + 6); put(S.bell[1], W.bell - cam, y - 152, Math.sin(t * 7) * 0.5 * Math.max(0, S.ring || 0)); }
  if (W.towers[1] - cam > -120 && W.towers[1] - cam < vw + 120) put(S.tower, W.towers[1] - cam, y);
  const px = W.len + 30 - cam; if (px < vw + 170) { A.swirl(c, px, y - 118, 96, S.rising ? ['#ffffff', '#6ab8ff', '#20407a'] : ['#e8ffb0', '#8a4ad0', '#2a1040'], -t * 1.2, 0.82); put(S.portal, px, y + 4); }
};
A.sceneRails = function (c, S, cam) { for (const x of W.towers) if (x - cam > -130) { c.save(); c.translate(x - cam, A.GATEY - 198); A.put(c, S.rail); c.restore(); } };
A.sceneFront = function (c, S, cam, vw, t) {
  const bx = BR.x0 - cam; if (bx < vw + 40 && bx > BR.x0 - BR.x1 - 60) { c.save(); c.translate(bx, GY + 62); A.put(c, S.bridge.front); c.restore(); }
};
A.sceneRocks = function (c, S, cam, vw, y) { strip(c, S.rocks.cv, S.rocks.w, S.rocks.h, y || H - 205, cam, vw, 1.22, 200); };
A.sceneGlow = function (c, S, cam, vw, t) {
  if (!S.th.night) return; c.save(); c.globalCompositeOperation = 'lighter';
  const gl = (x, y, col, r) => { const X = x - cam; if (X < -r || X > vw + r) return; const g = c.createRadialGradient(X, y, 2, X, y, r); g.addColorStop(0, rgba(col, 0.42 + Math.sin(t * 5 + x) * 0.05)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(X - r, y - r, r * 2, r * 2); };
  for (const q of S.glow) gl(q[0], q[1], q[2], q[3]); gl(W.gate, A.GATEY - 138, S.rising ? '#8aff5a' : '#4ac8f0', 190); c.restore();
};
/* drifting petals, snow, fireflies and so on */
A.Ambient = class {
  constructor(kind) { this.k = kind; this.p = []; const n = { snow: 70, petal: 34, firefly: 22, pollen: 22, spore: 34, ember: 46, wisp: 14 }[kind] || 0; for (let i = 0; i < n; i++) this.p.push({ x: Math.random() * 1700, y: Math.random() * 700, s: Math.random(), a: Math.random() * 6.28 }); }
  draw(c, vw, t, dt, dcam) {
    const k = this.k; for (const q of this.p) {
      q.a += dt * (1 + q.s * 2); q.x -= dcam * (0.6 + q.s * 0.7);
      if (k === 'snow') { q.y += dt * (36 + q.s * 60); q.x -= dt * 14 + Math.sin(q.a) * 0.4; } else if (k === 'petal') { q.y += dt * (30 + q.s * 34); q.x -= dt * (40 + q.s * 30) + Math.sin(q.a) * 0.6; } else if (k === 'ember' || k === 'spore') { q.y -= dt * (24 + q.s * 60); q.x += Math.sin(q.a) * 0.6; } else { q.y += Math.sin(q.a) * 0.35; q.x += Math.cos(q.a * 0.7) * 0.5; }
      if (q.y > 730) q.y = -10; if (q.y < -14) q.y = 726; if (q.x < -20) q.x += vw + 40; if (q.x > vw + 20) q.x -= vw + 40;
      if (k === 'snow') { c.fillStyle = 'rgba(255,255,255,' + (0.45 + q.s * 0.5) + ')'; c.beginPath(); c.arc(q.x, q.y, 1.4 + q.s * 3, 0, 7); c.fill(); }
      else if (k === 'petal') { c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.scale(1, 0.5 + Math.sin(q.a * 2) * 0.3); c.fillStyle = q.s < 0.5 ? '#ffc4da' : '#ff9ac0'; c.beginPath(); c.ellipse(0, 0, 4 + q.s * 4, 2.6 + q.s * 2, 0, 0, 7); c.fill(); c.restore(); }
      else { const col = { firefly: '255,240,120', pollen: '255,250,210', spore: '150,255,130', ember: '255,150,60', wisp: '150,255,210' }[k], al = (0.4 + 0.6 * Math.abs(Math.sin(q.a))) * (k === 'pollen' ? 0.5 : 1), r = k === 'wisp' ? 5 + q.s * 5 : 1.6 + q.s * 2.4; c.fillStyle = 'rgba(' + col + ',' + al * 0.22 + ')'; c.beginPath(); c.arc(q.x, q.y, r * 3, 0, 7); c.fill(); c.fillStyle = 'rgba(' + col + ',' + al + ')'; c.beginPath(); c.arc(q.x, q.y, r, 0, 7); c.fill(); }
    }
  }
};
})(window);
