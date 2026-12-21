/* Turns a battle into pictures: camera, fighters, shots, loot, bursts, comic words, and the battle HUD. */
(function (G) {
'use strict';
const L = G.LVZ, D = L.D, A = L.A, W = L.WORLD, INK = A.INK, PI = Math.PI, rnd = Math.random;
const FONT = A.FONT = { comic: '"Bangers","Impact",sans-serif', brush: '"Knewave","Bangers",sans-serif', body: '"Baloo 2","Trebuchet MS",sans-serif' };

/* ---------- lettering ---------- */
A.text = function (c, s, x, y, o) {
  o = o || {}; c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.skew) c.transform(1, 0, o.skew, 1, 0, 0); if (o.sc) c.scale(o.sc, o.sc);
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
A.orb = function (c, x, y, r, col, o) {        /* a round medallion: dark ring, metal ring, painted centre */
  o = o || {}; const rim = o.rim || ['#fff0b0', '#e0a030', '#8a5010'];
  c.beginPath(); c.arc(x, y + r * 0.05, r * 1.04, 0, 7); c.fillStyle = 'rgba(10,4,16,.45)'; c.fill();
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = INK; c.fill();
  let g = c.createLinearGradient(0, y - r, 0, y + r); rim.forEach((q, i) => g.addColorStop(i / (rim.length - 1), q)); c.beginPath(); c.arc(x, y, r * 0.94, 0, 7); c.fillStyle = g; c.fill();
  c.beginPath(); c.arc(x, y, r * 0.83, 0, 7); c.fillStyle = INK; c.fill();
  g = c.createRadialGradient(x - r * 0.25, y - r * 0.35, r * 0.1, x, y, r * 0.85); g.addColorStop(0, A.lit(col, 0.45)); g.addColorStop(0.6, col); g.addColorStop(1, A.dim(col, 0.45)); c.beginPath(); c.arc(x, y, r * 0.79, 0, 7); c.fillStyle = g; c.fill();
};
const inOrb = (c, x, y, r, f) => { c.save(); c.beginPath(); c.arc(x, y, r * 0.79, 0, 7); c.clip(); c.translate(x, y); f(); c.restore(); };
A.gloss = function (c, x, y, r) { c.save(); c.beginPath(); c.arc(x, y, r * 0.79, 0, 7); c.clip(); c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.ellipse(x, y - r * 0.62, r * 0.7, r * 0.42, 0, 0, 7); c.fill(); c.restore(); };
/* portraits: head of the fighter on a coloured disc; full figure for the odd shapes */
const PORT = { smith: '#c86a3a', gunsmith: '#7a9a4a', farm: '#e0a83a', blade: '#2f8a68', pike: '#8a5ad8', archer: '#4a9a4a', iron: '#c88a2a', monk: '#e88a3a', general: '#b8343a', lancer: '#3a6ad0', night: '#8a3aa8', frost: '#3aa0e0', rider: '#7a3ac8', crawl: '#7a8a4a', zed: '#5a8a4a', zpike: '#2f8a8a', zbow: '#7a8a3a', ghost: '#4a8ab8', zrider: '#5a6a58', hag: '#6a3a9a', oni: '#c8402a', lamp: '#e08a2a', piper: '#a87a3a', spider: '#8a2a6a', shogun: '#4a2a7a', necro: '#3a7a4a', hero: '#2f6fd0', heroZ: '#5a3a8a' };
A.portrait = function (c, id, x, y, r, o) {
  o = o || {}; const zh = id === 'heroZ', key = zh ? 'hero' : id, col = o.col || PORT[id] || '#5a6a8a'; A.orb(c, x, y, r, col, o);
  const s = A.look(key, zh ? { z: 1 } : o.opt);
  inOrb(c, x, y, r, () => {
    c.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 8; i++) { const a = i * PI / 4 + 0.2; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, a, a + 0.38); c.fill(); }
    if (s.free) { const k = r / ({ chicken: 34, crawl: 62, lamp: 68, spider: 92, bat: 48 }[A.units.FMAP[key][0]] || 78); c.translate(id === 'spider' ? -r * 0.06 : id === 'crawl' ? -r * 0.18 : -r * 0.05, r * ({ spider: 0.86, crawl: 0.62, lamp: 0.78 }[id] || 0.6)); c.scale(k, k); s.free(c, { anim: 'idle', t: 0.3, x: 0 }); }
    else { const big = { iron: 1.12, general: 1.18, piper: 1.12, shogun: 1.5, oni: 1.12, pike: 1.18, ghost: 1.1, necro: 1.06, hag: 1.1 }[id] || 1, k = r / (56 * big); c.translate(-r * 0.09, r * (id === 'shogun' ? 0.84 : id === 'monk' ? 0.42 : 0.62)); c.scale(k, k); A.put(c, s.body.c ? { c: s.body.c, ox: s.body.ox, oy: s.body.oy + 78, w: s.body.w, h: s.body.h } : s.body); A.put(c, s.head); }
  });
  A.gloss(c, x, y, r); if (o.dim) { c.beginPath(); c.arc(x, y, r * 0.95, 0, 7); c.fillStyle = 'rgba(16,8,28,' + o.dim + ')'; c.fill(); }
};

/* icons: each draws in a 100×100 box centred on 0,0 */
const I = A.ICON = {};
const pen = (c, f) => { const p = new A.Pen(c); p.range(-46, 46); p.lw = 3; f(p, c); };
I.coin = p => { p.o(0, 0, 40, 40, ['#fff2a8', '#ffc42e', '#c97a10']); p.o(0, 0, 28, 28, ['#ffd84a', '#f0a820', '#ffcf4a'], { sh: 0.4, lw: 2 }); p.star(0, 0, 17, '#fff6c8'); };
I.gem = p => { p.s('M-24,-34 L24,-34 L42,-10 L0,40 L-42,-10Z', ['#c8fbff', '#3ac8f0', '#1a6ac8']); p.l('M-42,-10 L42,-10 M-24,-34 L-14,-10 L0,-34 L14,-10 L24,-34 M-14,-10 L0,38 L14,-10', 'rgba(255,255,255,.75)', 2.6); };
I.balls = p => { p.o(-16, 12, 22, 22, ['#f4f8ff', '#b0bccc', '#5a6a80']); p.o(18, 14, 20, 20, ['#ffe0a0', '#e8a030', '#8a4a10']); p.o(2, -16, 22, 22, ['#ffd0d0', '#e84a4a', '#8a1018']); };
I.revives = p => { p.s('M0,40 C-52,2 -44,-40 -16,-38 C-6,-37 0,-28 0,-24 C0,-28 6,-37 16,-38 C44,-40 52,2 0,40Z', ['#ff9a9a', '#e8283a', '#8a0a24']); p.s('M-7,-20 L7,-20 L7,-8 L19,-8 L19,6 L7,6 L7,18 L-7,18 L-7,6 L-19,6 L-19,-8 L-7,-8Z', '#ffffff', { sh: 0.4, lw: 2 }); };
I.packs = p => { p.s('M-28,-40 L28,-40 L32,42 L-32,42Z', ['#7ab0ff', '#2f6fd8', '#1a3a8a']); p.s('M-28,-40 L28,-40 L29,-24 L-29,-24Z', '#ffc93f', { sh: 0.4 }); p.star(0, 8, 21, '#ffe88a'); p.l('M-26,-34 L26,-34', 'rgba(255,255,255,.6)', 2); };
const bowl = (p, col) => p.s('M-40,0 L40,0 C38,26 22,36 14,38 L-14,38 C-22,36 -38,26 -40,0Z', col);
I.rice = (p, c, z) => { p.blob(z ? [[-22, -4, 12], [-8, -14, 14], [10, -14, 14], [24, -4, 12]] : [[-24, -4, 12], [-10, -16, 14], [8, -18, 14], [24, -5, 12], [0, -8, 14]], z ? '#a8b86a' : '#fffdf4', { lw: 3 }); bowl(p, z ? '#6a5a4a' : '#d8402f'); p.l('M-26,16 L26,16', z ? '#a89a7a' : '#ffd23f', 4); p.bar('M10,-20 L36,-44 M18,-14 L42,-36', '#a8743f', 4, 2.4); if (z) { p.o(-6, -18, 8, 8, '#fff', { sh: 0.3, lw: 2.4 }); p.dot(-5, -17, 3.4, 3.4, INK); } };
I.feast = (p, c, z) => { p.s('M-46,14 L46,14 L40,30 L-40,30Z', z ? '#5a4a4a' : '#8a3a24'); p.s('M-26,14 C-28,-16 26,-18 26,14Z', z ? '#8a9a4a' : ['#ffc07a', '#d87a2a', '#8a3f14']); p.bar('M22,0 L38,-12', '#fff4e0', 6, 2.6); p.o(40, -14, 5, 5, '#fff4e0', { sh: 0.2, lw: 2.4 }); p.o(-32, 6, 10, 9, z ? '#6a3a7a' : '#e8402f'); p.o(-20, 10, 7, 6, z ? '#7a5a3a' : '#5ab03a'); p.l('M-14,-26 C-18,-34 -10,-36 -14,-44 M4,-28 C0,-36 8,-38 4,-46', 'rgba(255,255,255,.7)', 3.4); };
I.cup = (p, c, z) => { if (z) { p.s('M-30,-14 C-34,-46 34,-46 30,-14 L20,2 L20,18 L-20,18 L-20,2Z', '#e8dfc4'); p.dot(-12, -14, 8, 9, INK); p.dot(12, -14, 8, 9, INK); p.l('M-10,6 L-10,18 M0,6 L0,18 M10,6 L10,18', INK, 3); p.s('M-24,18 L24,18 L18,34 L-18,34Z', '#7a5a9a'); return; } p.s('M-32,-12 L32,-12 C32,20 18,34 0,34 C-18,34 -32,20 -32,-12Z', ['#bfe8ff', '#4a9ae0', '#2a5aa8']); p.o(0, -12, 32, 9, '#7ac04a', { sh: 0.3 }); p.l('M-18,8 C-8,16 8,16 18,8', '#ffffff', 4); p.l('M-10,-26 C-16,-34 -4,-36 -10,-46 M10,-26 C4,-34 16,-36 10,-46', 'rgba(255,255,255,.85)', 4); };
I.pot = (p, c, z) => { if (z) { p.s('M-28,-26 L28,-26 L30,36 L-30,36Z', ['rgba(200,255,220,.9)', '#8ae0b0', '#3a8a6a']); p.blob([[-12, 2, 12], [6, -4, 13], [14, 10, 11], [-6, 16, 12], [6, 18, 10]], '#f08aa8', { lw: 2.6 }); p.s('M-32,-40 L32,-40 L32,-24 L-32,-24Z', '#7a5a9a'); return; } p.bar('M-20,-22 C-20,-48 20,-48 20,-22', '#5a3a2a', 6); p.s('M-34,2 C-34,-24 34,-24 34,2 C34,32 18,36 0,36 C-18,36 -34,32 -34,2Z', ['#7ab8ff', '#2f6fd8', '#1a3a8a']); p.s('M30,0 C44,-2 42,-18 50,-22 L46,-28 C34,-24 34,-12 26,-10Z', '#2f6fd8', { sh: 0.4 }); p.o(0, -20, 18, 6, '#ffc93f', { sh: 0.3 }); p.o(0, -27, 5, 5, '#ffc93f', { sh: 0.3 }); p.star(0, 8, 12, '#ffffff'); };
I.double = p => { p.o(-14, 8, 30, 30, ['#fff2a8', '#ffc42e', '#c97a10']); p.o(12, -8, 32, 32, ['#fff2a8', '#ffc42e', '#c97a10']); A.text(p.c, '×2', 12, -6, { f: 'comic', size: 38, ol: 4, col: '#fff' }); };
I.pack = (p, c, z, t) => { const q = { g: ['#8a9a4a', '#b8c86a', '#ffffff', '#f0f4ff'], r: ['#3a4a7a', '#5a70b0', '#e0322f', '#ff7a6a'], y: ['#7a1c2a', '#b8303a', '#ffc93f', '#ffe88a'] }[t] || ['#b8763a', '#d8944a', '#2f6fd8', '#5a9af0']; p.s('M-40,-12 L40,-12 L36,40 L-36,40Z', q[0]); p.s('M-46,-26 L46,-26 L46,-8 L-46,-8Z', q[1]); p.s('M-8,-26 L8,-26 L8,40 L-8,40Z', q[2], { sh: 0.5 }); p.s('M0,-26 C-30,-48 -34,-22 0,-26 C30,-48 34,-22 0,-26Z', q[3], { sh: 0.4 }); };
I.lead = p => { p.bar('M-14,42 L-14,-42', '#8a5a30', 6); p.s('M-10,-40 L38,-34 L26,-18 L38,-2 L-10,0Z', '#2f6fd8'); p.star(8, -20, 12, '#ffd23f'); p.o(-14, -44, 6, 6, '#ffc93f', { sh: 0.3 }); };
I.brain = p => { p.blob([[-22, -6, 17], [-10, -20, 16], [10, -20, 16], [23, -6, 17], [-14, 12, 15], [14, 12, 15], [0, -2, 16], [0, 20, 11]], '#f08aa8', { lw: 3 }); p.l('M0,-32 C4,-16 -4,-4 0,26', '#a83a68', 3); };
I.gate = (p, c, z) => { p.s('M-40,-24 L-30,-42 L30,-42 L40,-24Z', z ? '#5a2f7a' : '#2f62b8'); const r = new Path2D(); r.arc(0, 10, 32, 0, 7); r.moveTo(20, 10); r.arc(0, 10, 20, 0, 7, true); p.o(0, 10, 24, 24, z ? ['#e8ffa0', '#6ad03a', '#1c4a2a'] : ['#eaffff', '#4ac8f0', '#1f4aa8'], { sh: 0 }); p.s(r, z ? '#7a7488' : '#e0dccf'); };
I.archers = p => { p.s('M-24,42 L-20,-6 L20,-6 L24,42Z', '#efe6d2'); p.s('M-34,-6 L34,-6 L34,-18 L-34,-18Z', '#8a5030'); p.bar('M-6,-44 C20,-38 20,-10 -6,-4', '#a8663a', 5); p.l('M-6,-44 L-6,-4', '#fff', 2.4); p.bar('M-26,-24 L26,-24', '#ffd23f', 3.4, 2); p.s('M22,-32 L38,-24 L22,-16Z', '#d5dee6', { sh: 0, lw: 2.4 }); };
I.bell = p => { p.s('M-14,-32 C-28,-22 -26,6 -34,28 L34,28 C26,6 28,-22 14,-32Z', ['#ffe08a', '#d8982e', '#8a5410']); p.s('M-38,26 L38,26 L36,36 L-36,36Z', '#ffc93f', { sh: 0.4 }); p.bar('M-10,-34 C-10,-46 10,-46 10,-34', '#8a5a1a', 5); p.l('M-24,2 L24,2', '#7a4a12', 3); p.star(0, -14, 10, '#fff0b0'); };
I.legion = (p, c) => { for (const x of [-24, 24, 0]) { c.save(); c.translate(x - 4, x ? 26 : 40); c.scale(0.62, 0.62); A.units.HEAD.sh0(p, {}); c.restore(); } };
I.sky = (p, c) => { c.save(); c.translate(-2, 46); c.scale(0.98, 0.98); A.look('bat').free(c, { anim: 'idle', t: 0.24 }); c.restore(); };
I.undeath = p => { p.bar('M-24,24 L24,-24', '#f0e6c8', 13, 3); for (const q of [[-30, 20], [-20, 30], [30, -20], [20, -30]]) p.o(q[0], q[1], 10, 10, '#f0e6c8', { sh: 0.4 }); p.f('M-24,24 L24,-24', '#fff'); p.s('M-6,-40 L6,-40 L6,-28 L18,-28 L18,-16 L6,-16 L6,-4 L-6,-4 L-6,-16 L-18,-16 L-18,-28 L-6,-28Z', '#6adf4a', { sh: 0.4, lw: 2.6 }); };
I.sword = (p, c, z, t) => { c.save(); c.rotate(0.7); c.translate(0, 26); c.scale(1.02, 1.02); A.put(c, z ? A.units.W.sword({ t: 0, z: 1 }) : A.units.W.sword({ t: t || 0 })); c.restore(); };
I.bow = (p, c, z, t) => { c.save(); c.rotate(-0.6); c.translate(4, 0); c.scale(1.16, 1.16); A.drawBow(c, z ? A.units.BOW.bone() : A.units.BOW.wood(t || 0), 0, 0, 90, 0.5, 0, 0, {}, s => A.put(c, s)); c.restore(); };
const G3 = (a, b, d) => [a, b, d];
I.cut = p => { p.s('M-34,34 C10,30 38,-2 26,-42 C52,-6 34,46 -34,34Z', G3('#ffffff', '#8ae8ff', '#2a8ae0')); p.s('M-40,14 C-10,10 10,-10 4,-36 C22,-12 6,24 -40,14Z', G3('#ffffff', '#c8f6ff', '#5ab8f0'), { lw: 2.4 }); };
I.thunder = p => { p.s('M6,-44 L-28,4 L-6,4 L-16,44 L28,-10 L4,-10 L18,-44Z', G3('#fffde0', '#ffe04a', '#ff9a1a')); };
I.drowse = p => { p.o(0, 4, 34, 32, '#3a4aa8'); p.l('M-24,2 C-16,10 -8,10 -2,2 M6,2 C12,10 20,10 26,2', '#fff', 4.4); p.l('M-8,20 C-2,16 6,16 12,20', '#fff', 3.4); A.text(p.c, 'Z', 26, -30, { f: 'comic', size: 32, ol: 4, col: '#ffe88a' }); A.text(p.c, 'z', 6, -36, { f: 'comic', size: 24, ol: 3, col: '#ffe88a' }); };
I.prayer = p => { for (let i = 0; i < 8; i++) { const a = i * PI / 4; p.s('M' + Math.cos(a - 0.14) * 22 + ',' + Math.sin(a - 0.14) * 22 + ' L' + Math.cos(a) * 45 + ',' + Math.sin(a) * 45 + ' L' + Math.cos(a + 0.14) * 22 + ',' + Math.sin(a + 0.14) * 22 + 'Z', '#ffe88a', { sh: 0, lw: 2 }); } p.s('M0,-26 C-10,-14 -16,6 -14,28 L14,28 C16,6 10,-14 0,-26Z', '#ffd9b0'); p.l('M0,-24 L0,26', '#8a5030', 3); p.s('M-18,22 L18,22 L20,36 L-20,36Z', '#ffffff', { sh: 0.4 }); };
I.again = (p, c) => { p.s('M-44,40 C-30,18 30,18 44,40Z', '#6a4a34'); p.s('M-10,30 L-13,-6 L-22,-22 L-15,-25 L-8,-14 L-10,-36 L-3,-37 L0,-16 L5,-37 L12,-34 L8,-13 L17,-24 L23,-19 L12,0 L11,30Z', '#8fb866'); p.l('M-26,34 L-18,28 M20,30 L28,35', '#3a2418', 4); };
I.wind = p => { p.s('M-36,-34 C-10,-46 26,-44 40,-32 C28,-26 -20,-24 -36,-34Z', G3('#ffffff', '#c8f0e8', '#6ac0b8')); p.s('M-26,-18 C-4,-26 22,-24 30,-16 C18,-8 -14,-8 -26,-18Z', G3('#ffffff', '#c8f0e8', '#6ac0b8')); p.s('M-16,0 C0,-8 18,-6 22,0 C14,8 -8,8 -16,0Z', G3('#ffffff', '#c8f0e8', '#6ac0b8')); p.s('M-8,16 C4,10 14,12 16,18 C8,24 -2,24 -8,16Z', G3('#ffffff', '#c8f0e8', '#6ac0b8')); p.s('M0,30 C6,26 10,28 10,32 L2,44Z', G3('#ffffff', '#c8f0e8', '#6ac0b8')); };
I.stampede = (p, c) => { for (const q of [[-22, 34, 0.5], [18, 30, 0.52], [-4, 46, 0.6]]) { c.save(); c.translate(q[0], q[1]); c.scale(q[2], q[2]); A.units.HEAD.farm(p, {}); c.restore(); } };
I.drain = p => { p.s('M0,-44 C16,-18 30,-4 30,14 C30,32 16,42 0,42 C-16,42 -30,32 -30,14 C-30,-4 -16,-18 0,-44Z', G3('#ff9a9a', '#e01a30', '#7a0418')); p.dot(-10, 12, 7, 12, 'rgba(255,255,255,.55)', 0.4); };
I.deathless = (p, c) => { p.o(0, 0, 42, 42, '#6a2a9a'); p.s('M-26,-6 C-30,-38 30,-38 26,-6 L16,8 L16,24 L-16,24 L-16,8Z', '#f0e6c8'); p.dot(-10, -6, 7.5, 8.5, '#3a0a5a'); p.dot(11, -6, 7.5, 8.5, '#3a0a5a'); p.dot(-9, -5, 3, 3, '#e08aff'); p.dot(12, -5, 3, 3, '#e08aff'); p.l('M-8,12 L-8,24 M0,12 L0,24 M8,12 L8,24', INK, 3); };
I.graves = p => { p.s('M-44,42 C-30,22 30,22 44,42Z', '#5a4030'); for (const q of [[-20, 0.86, -0.25], [18, 1, 0.2]]) { p.c.save(); p.c.translate(q[0], 34); p.c.rotate(q[2]); p.c.scale(q[1] * 0.86, q[1] * 0.96); p.s('M-9,0 L-11,-34 L-20,-50 L-14,-54 L-7,-42 L-9,-64 L-3,-65 L0,-44 L5,-65 L11,-62 L8,-41 L16,-52 L21,-47 L11,-28 L10,0Z', '#9cba6d'); p.c.restore(); } };
I.dragon = p => { p.s('M-40,6 C-40,-24 -12,-38 14,-32 L22,-46 L28,-28 C40,-22 46,-10 44,2 L18,6 L20,14 L38,16 C30,32 0,34 -14,26 C-22,40 -40,38 -46,28 C-34,30 -30,22 -40,6Z', '#efe4c6'); p.dot(10, -14, 9, 8, '#1a0a20'); p.dot(12, -13, 4, 4, '#6af0ff'); p.f('M22,4 L26,12 L30,4Z M32,3 L36,11 L40,2Z', '#fff'); p.l('M-28,-6 L-18,2 M-22,-18 L-12,-8', '#8a7a5a', 3); };
const omen = (p, col) => { p.bar('M-10,-34 C-10,-48 10,-48 10,-34', '#d8b060', 4, 2.4); p.s('M-26,-34 L26,-34 L30,30 L0,44 L-30,30Z', col); p.l('M-20,-27 L20,-27 L23,25 L0,36 L-23,25Z', 'rgba(255,240,180,.85)', 3); };
I.power = p => { omen(p, '#d8302a'); p.s('M-16,16 L-14,-12 L-4,-18 L10,-16 L16,-6 L14,14 L2,20Z', '#ffd9b0', { sh: 0.6, lw: 2.6 }); p.l('M-6,-16 L-6,-2 M3,-17 L3,-2 M11,-14 L10,-2', '#8a5030', 2.6); };
I.luck = p => { omen(p, '#2f9a4a'); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; p.o(Math.cos(a) * 11, Math.sin(a) * 11, 9, 9, '#b8f06a', { sh: 0.3, lw: 2.2 }); } p.bar('M2,4 C6,12 8,18 6,26', '#b8f06a', 3, 1.8); };
I.wealth = p => { omen(p, '#8a5ad8'); p.o(0, 2, 17, 17, ['#fff2a8', '#ffc42e', '#c97a10'], { sh: 0.5, lw: 2.6 }); p.star(0, 2, 9, '#fff6c8'); };
I.haste = p => { omen(p, '#e88a1a'); p.s('M-18,-12 L0,2 L-18,16Z M0,-12 L18,2 L0,16Z', '#fff6c8', { sh: 0.3, lw: 2.4 }); };
I.peace = p => { omen(p, '#3a8ad8'); p.s('M-20,6 C-12,-2 -8,-4 0,-4 C2,-14 12,-16 16,-10 L24,-8 L16,-3 C16,12 2,18 -8,14Z', '#ffffff', { sh: 0.5, lw: 2.4 }); p.dot(13, -8, 1.6, 1.8, INK); };
I.horde = (p, c) => { omen(p, '#5a7a3a'); c.save(); c.translate(-4, 26); c.scale(0.54, 0.54); A.units.HEAD.sh0(p, {}); c.restore(); };
for (const k in D.CH) if (k[0] === 'g' && !I[k]) I[k] = (p, c) => { const id = D.CH[k].fx[0].split(':')[1], more = D.CH[k].fx[1]; omen(p, { blade: '#7a8a9a', iron: '#d8982a', pike: '#8a5ad8', farm: '#c88a3a', night: '#5a2a7a', general: '#a8242e', rider: '#7a3ac8', oni: '#c83a2a' }[id] || '#5a6a8a'); c.save(); c.translate(-4, 27); const q = { general: 0.42, iron: 0.42, pike: 0.42 }[id] || 0.5; c.scale(q, q); A.put(c, A.look(id).head); c.restore(); if (more) { c.save(); c.translate(26, 28); c.scale(0.4, 0.4); I[more](p, c); c.restore(); } };
I.present = (p, c, z, t) => { const col = { red: '#e0322f', blue: '#2f7ae0', gold: '#f0a820' }[t || 'red'], r = { red: '#ffe08a', blue: '#ffffff', gold: '#e0322f' }[t || 'red']; p.s('M-34,-8 L34,-8 L30,38 L-30,38Z', col); p.s('M-38,-22 L38,-22 L38,-6 L-38,-6Z', A.lit(col, 0.12)); p.s('M-7,-22 L7,-22 L7,38 L-7,38Z', r, { sh: 0.4 }); p.s('M0,-22 C-28,-46 -34,-20 0,-22 C28,-46 34,-20 0,-22Z', r, { sh: 0.4 }); };
I.flag = p => { p.bar('M-14,40 L-14,-38', '#8a5a30', 6); p.s('M-10,-36 L34,-22 L-10,-6Z', '#2f6fd8'); };
I.pause = p => { p.s('M-22,-26 L-6,-26 L-6,26 L-22,26Z M6,-26 L22,-26 L22,26 L6,26Z', '#fff6d8', { sh: 0.4 }); };
I.back = p => { p.s('M16,-34 L-24,0 L16,34 L16,14 L36,14 L36,-14 L16,-14Z', '#fff6d8', { sh: 0.6 }); };
I.ok = p => { p.s('M-34,2 L-20,-14 L-6,2 L24,-32 L38,-16 L-6,34Z', '#ffffff', { sh: 0.6 }); };
I.no = p => { p.s('M-30,-18 L-18,-30 L0,-12 L18,-30 L30,-18 L12,0 L30,18 L18,30 L0,12 L-18,30 L-30,18 L-12,0Z', '#ffffff', { sh: 0.6 }); };
I.gear = p => { const q = new Path2D(); for (let i = 0; i < 16; i++) { const a = i * PI / 8, r = i % 2 ? 40 : 30; for (const d of [-0.13, 0.13]) q[i || d > 0 ? 'lineTo' : 'moveTo'](Math.cos(a + d) * r, Math.sin(a + d) * r); } q.closePath(); q.moveTo(13, 0); q.arc(0, 0, 13, 0, 7, true); p.s(q, '#d8e0ea'); };
I.cup1 = p => { p.bar('M-22,-26 C-46,-28 -40,4 -16,4 M22,-26 C46,-28 40,4 16,4', '#ffc93f', 5); p.s('M-26,-36 L26,-36 C26,-4 14,10 6,14 L6,24 L18,30 L18,38 L-18,38 L-18,30 L-6,24 L-6,14 C-14,10 -26,-4 -26,-36Z', ['#fff2a8', '#ffc42e', '#c97a10']); p.star(0, -14, 11, '#fff6c8'); };
I.shop = p => { p.s('M-36,-8 L36,-8 L32,38 L-32,38Z', '#b8763a'); p.s('M-10,8 L12,8 L12,38 L-10,38Z', '#5a3420', { sh: 0.3 }); for (let i = 0; i < 6; i++) p.s('M' + (-42 + i * 14) + ',-34 L' + (-28 + i * 14) + ',-34 L' + (-28 + i * 14) + ',-8 C' + (-30 + i * 14) + ',2 ' + (-40 + i * 14) + ',2 ' + (-42 + i * 14) + ',-8Z', i % 2 ? '#ffffff' : '#2f6fd8', { sh: 0.3, lw: 2.4 }); };
I.map = p => { p.s('M-40,-26 L-14,-36 L14,-26 L40,-36 L40,26 L14,36 L-14,26 L-40,36Z', '#f0dfb0'); p.l('M-14,-34 L-14,26 M14,-26 L14,34', '#a8884a', 2.6); p.l('M-30,16 C-16,0 0,16 10,2 C16,-6 24,-6 28,-12', '#e0322f', 4); p.star(28, -16, 9, '#e0322f'); };
I.lock = p => { p.bar('M-16,-6 L-16,-22 C-16,-44 16,-44 16,-22 L16,-6', '#b8c4d0', 7, 3); p.s('M-28,-8 L28,-8 L26,38 L-26,38Z', '#ffc93f'); p.dot(0, 12, 6, 6, INK); p.f('M-3,14 L3,14 L5,28 L-5,28Z', INK); };
I.ally = (p, c) => { c.save(); c.translate(-4, 38); c.scale(0.86, 0.86); A.units.HEAD.blade(p, {}); c.restore(); };
I.zombie = (p, c) => { c.save(); c.translate(-6, 40); c.scale(0.92, 0.92); A.units.HEAD.sh0(p, {}); c.restore(); };
I.human = (p, c) => { c.save(); c.translate(-6, 40); c.scale(0.92, 0.92); A.units.HEAD.farm(p, {}); c.restore(); };
I.heart = p => { p.s('M0,38 C-50,2 -42,-38 -16,-36 C-6,-35 0,-26 0,-22 C0,-26 6,-35 16,-36 C42,-38 50,2 0,38Z', ['#ff9a9a', '#e8283a', '#8a0a24']); };
I.cal = p => { p.s('M-34,-28 L34,-28 L34,38 L-34,38Z', '#fffaf0'); p.s('M-34,-32 L34,-32 L34,-12 L-34,-12Z', '#e0322f', { sh: 0.4 }); p.bar('M-18,-40 L-18,-24 M18,-40 L18,-24', '#d8e0ea', 4, 2.4); p.star(0, 14, 16, '#ffc93f'); };
A.icon = function (c, k, x, y, s, o) {      /* s = size in stage units; cached */
  o = o || {}; const key = 'i:' + k + (o.z ? 'z' : '') + (o.t || ''), f = I[k]; if (!f) return;
  const sp = A.make(key, -52, -58, 56, 56, p => { p.lw = 3; p.range(-46, 46); f(p, p.c, o.z, o.t); }, 2);
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(s / 100, s / 100); if (o.a !== undefined) c.globalAlpha *= o.a; A.put(c, sp); if (o.dim) { c.globalAlpha *= o.dim; A.put(c, A.tint(sp, '#1a1024')); } c.restore();
};
/* which icon and colour an ability, upgrade or item uses */
A.ABCOL = { cut: '#2f7ad8', thunder: '#5a3ab8', drowse: '#4a5ad0', prayer: '#d88a2a', wind: '#2a9a8a', stampede: '#a8602a', drain: '#8a1a2a', deathless: '#4a1a6a', graves: '#4a5a2a', again: '#5a6a2a', dragon: '#2a4a6a' };
A.UPCOL = { sword: '#b83a3a', bow: '#3a8a4a', lead: '#3a5ab8', gate: '#2a8ab0', archers: '#a8743a', bell: '#7a4ab0', legion: '#4a6a3a', sky: '#6a3a8a', undeath: '#3a7a4a' };
A.disc = function (c, k, x, y, r, col, o) { A.orb(c, x, y, r, col, o); A.icon(c, k, x, y, r * 1.34, o); A.gloss(c, x, y, r); if (o && o.dim) { c.beginPath(); c.arc(x, y, r * 0.95, 0, 7); c.fillStyle = 'rgba(16,8,28,' + o.dim + ')'; c.fill(); } };

/* ---------- bursts ---------- */
const PCOL = { spark: ['#fffbe0', '#ffd84a', '#ff9a2a'], blood: ['#8ac04a', '#5a8a2a'], bloodH: ['#ffb0a0', '#e85a4a'], smoke: ['#e8e2ee', '#b8aec4'], dark: ['#6a4a8a', '#3a2454'], heal: ['#d8ff9a', '#7aef5a'], ice: ['#ffffff', '#9ae4ff'], holy: ['#fffbd0', '#ffe06a'], leaf: ['#fff', '#ffd23f'], dirt: ['#a8845a', '#6a4a30'] };
const YEL = ['#fff9b0', '#ffe01a', '#f0b400'];
/* the battle camera: this much closer than the menus, with this line of the scene at the top of the screen */
const Z = A.ZOOM = 1.15, Y0 = A.TOPY = 111, UNDER = Y0 + 112 / Z;
class View {
  constructor(b, stage) {
    this.b = b; this.S = A.scene(stage, b.mode === 'rising'); this.amb = new A.Ambient(this.S.amb); this.cam = L.clamp(b.hero.x - (L.ui && L.ui.w || 1280) / Z / 2, W.left, W.len); this.t = 0;
    this.parts = []; this.rings = []; this.words = []; this.corpses = []; this.bolts = []; this.stuck = []; this.say = []; this.shake = 0; this.flash = 0; this.flashC = '#fff'; this.hpSeen = b.hero.hp; this.gateMsg = 0; this.vig = 0; this.pop = {}; this.fly = [];
    const v = L.save[b.mode].up; this.heroOpt = b.mode === 'rising' ? { z: 1 } : L.heroLook(v);
  }
  part(x, y, n, k, o) { o = o || {}; if (this.parts.length > 260) n = Math.min(n, 3); const cs = PCOL[k]; for (let i = 0; i < n; i++) { const a = o.a === undefined ? rnd() * 6.283 : o.a + (rnd() - 0.5) * (o.w || 1), s = (o.v || 160) * (0.35 + rnd() * 0.9); this.parts.push({ x: x + (rnd() - 0.5) * (o.sx || 14), y: y + (rnd() - 0.5) * (o.sy || 14), vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: o.g === undefined ? 420 : o.g, t: 0, l: (o.l || 0.5) * (0.6 + rnd() * 0.7), r: (o.r || 5) * (0.5 + rnd() * 0.9), c: cs[Math.floor(rnd() * cs.length)], k: o.k || 0, grow: o.grow || 0, add: o.add }); } }
  ring(x, y, r, col, l, w, flat) { this.rings.push({ x, y, r, col, l: l || 0.35, w: w || 10, t: 0, flat }); }
  stars(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, v = 150 + rnd() * 190; this.parts.push({ k: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 260, t: 0, l: 0.45 + rnd() * 0.3, r: 13 + rnd() * 14, c: '#ffe62e', grow: 0, sp: (rnd() - 0.5) * 12 }); } }
  word(s, x, y, o) { if (this.words.length > 26) this.words.shift(); this.words.push(Object.assign({ s, x, y, t: 0, l: 0.7, size: 30, col: '#fff', vy: 60, rot: (rnd() - 0.5) * 0.3 }, o)); }
  announce(a, b, c, boss) { this.say = [{ a, b, c, boss, t: 0, l: boss ? 2.6 : c ? 2.4 : 1.9, k: boss || c || this.big ? 1 : 0.74 }]; this.big = 0; }

  /* reads what happened in the battle */
  event(e) {
    const Y = A.GY, set = L.save.set, big = v => { if (set.shake && !L.calm) this.shake = Math.min(18, Math.max(this.shake, v)); };
    switch (e.t) {
      case 'say': this.big = 1; this.announce(e.a, e.b, e.c, e.boss); if (e.boss) big(8); break;
      case 'hit': {
        const y = Y - e.y; if (e.team === 1) this.part(e.x, y, e.crit ? 9 : 5, this.b.mode === 'rising' ? 'bloodH' : 'blood', { v: 190, r: 4.6 }); this.part(e.x, y, e.crit ? 7 : 3, 'spark', { v: 260, r: 3.4, g: 100, l: 0.26, add: 1 });
        if (e.team === 1 && (e.crit || (e.by === 'sword' && rnd() < 0.5))) this.stars(e.x, y - 10, e.crit ? 4 : 2);
        /* no damage numbers: big yellow words for heavy blows, small ones now and then */
        if (set.words && e.team === 1) {
          if (e.crit && this.t - (this.wordT || -1) > 0.35) { this.wordT = this.t; this.word(L.pick(['BLAM!', 'KAPOW!', 'WHAM!', 'CRACK!']), e.x, y - 58, { size: 92, col: YEL, l: 0.8, vy: 26 }); }
          else if (!e.crit && (e.by === 'sword' || e.by === 'cut' || e.by === 'bow') && rnd() < 0.2) this.word(L.pick(e.by === 'bow' ? ['THWIP!', 'ZING!', 'THUNK!'] : ['SLASH!', 'WHACK!', 'CHOP!', 'SHING!']), e.x, y - 46, { size: 50, col: YEL });
        }
        break;
      }
      case 'swing': break;
      case 'clash': this.part(e.x, Y - 60, 4, 'spark', { v: 200, r: 3, l: 0.2, add: 1 }); break;
      case 'slam': this.part(e.x, Y - 4, 12, 'dirt', { v: 240, a: -PI / 2, w: 2.2, r: 6 }); this.part(e.x, Y - 6, 7, 'smoke', { v: 90, g: -20, r: 15, grow: 26, l: 0.6 }); this.ring(e.x, Y, 120, 'rgba(255,240,200,.8)', 0.35, 9, 1); big(9); break;
      case 'boom': { const y = Y - (e.y || 40), r = e.r; this.ring(e.x, y, r * 1.15, '#fff2b0', 0.32, r * 0.3); this.ring(e.x, y, r * 0.8, '#ff8a2a', 0.26, r * 0.4); this.part(e.x, y, e.small ? 9 : 22, 'spark', { v: e.small ? 240 : 420, r: e.small ? 5 : 8, l: 0.5, add: 1 }); this.part(e.x, y, e.small ? 4 : 12, 'smoke', { v: 110, g: -60, r: e.small ? 13 : 22, grow: 34, l: 0.8 }); if (!e.small) { big(12); if (set.words) this.word(L.pick(['BOOM!', 'KABOOM!', 'KRAKOOM!']), e.x, y - 60, { size: 104, col: YEL, l: 1, vy: 24 }); } break; }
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
      case 'die': { if (e.team === 1 && this.b.mode === 'classic') this.parts.push({ k: 'skull', x: e.x, y: Y - e.y - 96 * e.scale, vx: (rnd() - 0.5) * 24, vy: -64, g: -20, t: 0, l: 1.15, r: e.big ? 22 : 14, grow: 0 }); this.part(e.x, Y - e.y - 50 * e.scale, e.big ? 22 : 8, 'smoke', { v: e.big ? 170 : 90, g: -30, r: e.big ? 24 : 13, grow: 24, l: 0.7 }); if (e.big) { big(12); this.ring(e.x, Y - 60, 220, '#fff', 0.4, 30); if (set.words && e.team === 1) this.word('K.O.!', e.x, Y - 230, { size: 84, col: ['#fff6b0', '#ff5a1a'], l: 1.3 }); } break; }
      case 'take': this.take(e); break;
      case 'stick': if (e.kind !== 'bullet') { this.stuck.push({ k: 'arrow', x: e.x + (rnd() - 0.5) * 30, d: e.dirn, kind: e.kind, t: 0, l: 1.6, z: rnd() * 40 - 20 }); if (this.stuck.length > 30) this.stuck.shift(); } break;
      case 'fizz': this.word('NOBODY THERE', e.x, Y - 160, { size: 30, col: '#fff' }); break;
      case 'drowse': this.flash = 0.35; this.flashC = '#6a7aff'; this.announce('getting', 'sleepy…', ''); break;
      case 'pray': this.ring(e.x, Y - 90, 260, '#fff2a0', 0.6, 40); if (e.ok) this.announce(this.b.mode === 'rising' ? 'rise' : 'prayer', this.b.mode === 'rising' ? 'again!' : 'answered!', ''); else this.announce('chicken', 'blessing!', ''); break;
      case 'drain': this.fly.push({ k: 'blood', x: e.x, y: Y - 80, x2: e.x2, t: 0, l: 0.45 }); this.part(e.x, Y - 80, 10, 'bloodH', { v: 200 }); if (set.words) this.word('SLURP!', e.x, Y - 170, { size: 40, col: ['#ffd0d0', '#e01a30'] }); break;
      case 'deathless': this.flash = 0.35; this.flashC = '#b04aff'; this.announce('death takes', 'a break!', ''); break;
      case 'ability': this.pop['ab' + e.id] = 0.4; if (e.id === 'cut') { this.ring(e.x, Y - 70, 130, '#b8f4ff', 0.3, 26); } else if (e.id === 'thunder') { this.announce('thunder', 'call!', ''); } else if (e.id === 'wind') this.announce('whirl', 'wind!', ''); else if (e.id === 'stampede') { this.announce('stampede!', '', ''); big(8); } else if (e.id === 'dragon') { this.announce('bone', 'dragon!', ''); big(8); } else if (e.id === 'graves') this.announce('grasping', 'graves!', ''); break;
      case 'leadup': this.pop.lead = 0.6; this.announce(this.b.mode === 'rising' ? 'more' : 'level', this.b.mode === 'rising' ? 'brains!' : 'up!', ''); break;
      case 'eat': this.part(this.b.hero.x, Y - 90, 14, 'heal', { v: 110, g: -130, r: 6, l: 0.9, k: 'plus', sx: 60 }); this.word(e.k === 'rice' || e.k === 'feast' ? 'YUM!' : 'AAAH!', this.b.hero.x, Y - 190, { size: 44, col: ['#fff', '#8af05a'] }); break;
      case 'chicken': this.part(e.x, Y - 40, 8, 'leaf', { v: 160, r: 4 }); break;
      case 'bell': this.S.ring = 1; this.ring(W.gate + 150, Y - 120, 780, 'rgba(255,224,130,.75)', 0.9, 26); break;
      case 'wind': break;
      case 'won': this.big = 1; this.announce('wave', 'cleared!', ''); break;
    }
  }
  take(e) {
    const n = { coin: 'coin', gem: 'gem', ball: 'balls', flag: 'lead', present: 'present' }[e.kind]; this.fly.push({ k: 'got', ic: n, tint: e.kind === 'present' ? e.v : '', x: e.x, y: A.GY - e.y, t: 0, l: 0.5 }); this.part(e.x, A.GY - 40, 4, 'holy', { v: 130, r: 3, l: 0.3, add: 1 });
    if (e.kind === 'gem') this.word('+1 GEM', e.x, A.GY - 160, { size: 34, col: ['#fff', '#4ad4ff'], rot: 0, l: 1 }); else if (e.kind === 'present') this.word('PRESENT!', e.x, A.GY - 170, { size: 40, col: ['#fff', '#ffc93f'], rot: 0, l: 1.1 });
  }

  step(dt, vw) {
    this.t += dt; const b = this.b, h = b.hero, ww = this.vw = vw / Z;
    for (const e of b.ev) { this.event(e); L.sound && L.sound.event(e, this); } b.ev.length = 0;
    const want = L.clamp(h.x - ww / 2, W.left, W.len + 170 - ww), k = Math.min(1, dt * 7); this.dcam = (want - this.cam) * k; this.cam += this.dcam;
    this.shake *= Math.pow(0.02, dt); if (this.shake < 0.3) this.shake = 0; this.flash = Math.max(0, this.flash - dt * 2.2); this.vig = Math.max(0, this.vig - dt); this.gateMsg = Math.max(0, this.gateMsg - dt); if (this.S.ring) this.S.ring = Math.max(0, this.S.ring - dt * 0.5);
    for (const q in this.pop) { this.pop[q] -= dt; if (this.pop[q] <= 0) delete this.pop[q]; }
    const age = a => { for (let i = a.length - 1; i >= 0; i--) { a[i].t += dt; if (a[i].t >= a[i].l) a.splice(i, 1); } };
    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.vx *= 1 - dt * 1.6; p.r += p.grow * dt; } age(this.parts); age(this.rings); age(this.words); age(this.bolts); age(this.stuck); age(this.say); age(this.fly);
    for (const w of this.words) { w.y -= w.vy * dt * (1 - w.t / w.l * 0.6); }
    this.hpSeen += (h.hp - this.hpSeen) * Math.min(1, dt * 5);
    /* a few bursts that come from things that are still going on */
    if (rnd() < dt * 30) for (const u of b.units) { if (!u.alive) continue; if (u.burnT > 0 && rnd() < 0.3) this.part(u.x, A.GY - u.y - 50 * u.scale, 1, 'spark', { v: 50, g: -240, r: 6, l: 0.5, sx: 40, add: 1 }); if (u.id === 'whF' && rnd() < 0.7) this.part(u.x, A.GY - 80, 1, 'spark', { v: 40, g: -260, r: 9, l: 0.5, sx: 110, sy: 110, add: 1 }); if (u.root > 0 && rnd() < 0.2) this.part(u.x, A.GY, 1, 'dirt', { v: 90, a: -PI / 2, w: 1.5 }); if ((u.boostT > b.time) && rnd() < 0.06) this.part(u.x, A.GY - 130 * u.scale, 1, 'holy', { v: 20, g: -60, r: 4, l: 0.7, k: 'up' }); }
    if (h.anim === 'run' && rnd() < dt * 16) this.part(h.x - h.face * 14, A.GY - 2, 1, 'smoke', { v: 40, g: -30, r: 6, grow: 14, l: 0.4 });
  }

  unit(c, u, x) {
    const b = this.b, Y = A.GY + u.z * 1.02 - u.y, st = u._st || (u._st = { atk: {} }); st.anim = !u.alive ? 'die' : u.frozen > 0 ? 'idle' : u.anim; st.t = u.alive ? u.at : u.dieT; st.atk.t = u.atkT; st.atk.wind = u.wind; st.atk.end = u.atkD; st.combo = u.multi > 1 ? u.hits % 3 : u.uid % 3; st.x = u.x; st.col = null; st.spark = st.fire = null;
    if (u.multi > 1 && u.alive && u.atkT >= 0) { st.atk = { t: (u.atkT - (u.hits > 0 ? u.wind + (u.hits - 1) * 0.24 : 0)) + (u.hits > 0 ? 0.02 : 0), wind: u.hits ? 0.22 : u.wind, end: u.hits ? 0.4 : u.wind + 0.2 }; }
    if (u.flash > 0 && (u.alive || u.dieT < 0.09)) { st.col = '#ffffff'; st.colA = 0.62; } else if (u.frozen > 0) { st.col = '#6ac8ff'; st.colA = 0.62; } else if (b.drowseT > 0 && u.team === 1) { st.col = '#5a6aff'; st.colA = 0.24; } else if (u.team === 0 && b.deathlessT > 0) { st.col = '#b04aff'; st.colA = 0.26 + Math.sin(this.t * 9) * 0.08; } else if (u.slowT > 0) { st.col = '#7ad0ff'; st.colA = 0.26; } else if (u.giant) { const k = { blade: '#c8d8e8', iron: '#ffc93f', pike: '#8a4ae8' }[u.id]; if (k) { st.col = k; st.colA = 0.32; } }
    const opt = u.armed ? (u.id === 'farm' ? { w: 'sword' } : { gun: 1, t: 'g' }) : undefined;
    c.save(); c.translate(x, Y); const al = u.alive ? 1 : Math.max(0, 1 - Math.max(0, u.dieT - 0.42) * 2.6); c.globalAlpha = al;
    if (!u.fly || !u.alive) { c.fillStyle = 'rgba(12,6,24,.3)'; c.beginPath(); c.ellipse(0, u.y + 1, 30 * u.scale * (u.big ? 1.6 : u.horse ? 1.9 : 1), 7 * u.scale, 0, 0, 7); c.fill(); } else { c.fillStyle = 'rgba(12,6,24,.2)'; c.beginPath(); c.ellipse(0, u.y, 24, 6, 0, 0, 7); c.fill(); }
    if (u.rise > 0) { const q = u.rise / 0.7; c.beginPath(); c.rect(-120, -320, 240, 322); c.clip(); c.translate(0, q * 130); }
    if (!u.alive && u.fly) c.translate(0, Math.min(u.y, u.dieT * u.dieT * 700));
    if (u.face < 0) c.scale(-1, 1); if (u.scale !== 1) c.scale(u.scale, u.scale);
    const K = A.drawUnit(c, u.id === 'chicken' ? 'chicken' : u.id, opt, st, 1);
    c.restore();
    if (!u.alive) return;
    if (st.anim === 'atk' && u.area && !K.free) this.arc(c, u, x, Y, K);
    if (st.spark) this.part(u.x + (u.face * st.spark[0]), A.GY + st.spark[1] * u.scale, 1, 'spark', { v: 80, g: 60, r: 3.2, l: 0.24, add: 1 });
    if (u.stun > 0.25 || u.frozen > 0) { const hh = A.tall(u.id, u.scale); if (u.frozen > 0) { c.fillStyle = 'rgba(190,240,255,.42)'; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - 34, Y + 4); c.lineTo(x - 40, Y - hh * 0.5); c.lineTo(x - 16, Y - hh * 0.92); c.lineTo(x + 20, Y - hh * 0.86); c.lineTo(x + 40, Y - hh * 0.42); c.lineTo(x + 34, Y + 4); c.closePath(); c.fill(); c.stroke(); } }
    if (b.drowseT > 0 && u.team === 1 && (u.uid % 3 === Math.floor(this.t * 1.4) % 3)) A.text(c, 'z', x + 24, Y - A.tall(u.id, u.scale) - (this.t * 40 + u.uid * 9) % 34, { f: 'comic', size: 26, ol: 3, col: '#c8d4ff' });
    /* health bar */
    if (u.boostT > b.time) { const hh = A.tall(u.id, u.scale), by = Math.max(UNDER + 20, Y - hh - 38), q = 1 + Math.sin(this.t * 6 + u.uid) * 0.08; c.save(); c.translate(x, by); c.scale(q, q); c.fillStyle = 'rgba(120,210,255,.4)'; c.beginPath(); c.arc(0, 0, 19, 0, 7); c.fill(); for (const d of [-1, 1]) { c.save(); c.scale(d, 1); c.rotate(0.7); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -16); c.moveTo(-6, 8); c.lineTo(6, 8); c.stroke(); c.strokeStyle = '#f0f4fa'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 6); c.lineTo(0, -16); c.stroke(); c.strokeStyle = '#e8b040'; c.beginPath(); c.moveTo(0, 14); c.lineTo(0, 9); c.moveTo(-6, 8); c.lineTo(6, 8); c.stroke(); c.restore(); } c.restore(); }
    if (u.hp < u.mhp - 0.5 || u.boss) { const hh = A.tall(u.id, u.scale), w = u.big ? 96 : 50, bx = x - w / 2, by = Math.max(UNDER, Y - hh - 10), q = L.clamp(u.hp / u.mhp, 0, 1); c.fillStyle = INK; c.fillRect(bx - 2.5, by - 2.5, w + 5, 11); c.fillStyle = '#3a2434'; c.fillRect(bx, by, w, 6); c.fillStyle = u.team ? '#ef3a2c' : '#5ad03a'; c.fillRect(bx, by, w * q, 6); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(bx, by, w * q, 2); }
  }
  arc(c, u, x, Y, K) { const p = (u.atkT - u.wind) / Math.max(0.05, u.atkD - u.wind); if (p < 0 || p > 0.6) return; const s = u.scale * (K.size || 1), a = 1 - p / 0.6; c.save(); c.translate(x, Y - 62 * s); if (u.face < 0) c.scale(-1, 1); c.globalAlpha = a * 0.75; c.strokeStyle = u.team ? '#ffe0b0' : '#ffffff'; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.lineWidth = (13 - i * 4) * s; c.globalAlpha = a * (0.25 + i * 0.22); c.beginPath(); c.arc(0, 0, (72 + i * 8) * s, -1.9 + p * 1.4, 0.5 + p * 0.6); c.stroke(); } c.restore(); }
  hero(c, x) {
    const h = this.b.hero, Y = A.GY + 6, st = this.hst || (this.hst = { atk: {} }); st.anim = h.anim; st.t = h.anim === 'die' ? h.at : h.anim === 'atk' ? h.at : this.t; if (h.anim === 'run') st.t = this.t; st.atk.t = h.atkT; const sw = h.atk === 'sword'; st.atk.wind = sw ? 0.15 : 0.3; st.atk.end = sw ? 0.4 : 0.62; st.combo = h.combo; st.bow = !sw && h.anim === 'atk'; st.col = null;
    if (h.flash > 0) { st.col = '#ff6a5a'; st.colA = 0.6; } else if (h.safe > 0) { st.col = '#fff6c0'; st.colA = 0.3 + 0.25 * Math.sin(this.t * 22); } else if (this.b.deathlessT > 0) { st.col = '#b04aff'; st.colA = 0.24; } else if (h.slowT > 0) { st.col = '#7ad0ff'; st.colA = 0.4; } else if (h.ghost) { st.col = '#8ae4ff'; st.colA = 0.55; }
    c.save(); c.translate(x, Y); c.fillStyle = 'rgba(12,6,24,.32)'; c.beginPath(); c.ellipse(0, 1, 33, 8, 0, 0, 7); c.fill(); if (h.ghost) { c.globalAlpha = 0.68; c.translate(0, -8 + Math.sin(this.t * 3) * 5); } if (h.face < 0) c.scale(-1, 1); A.drawUnit(c, 'hero', this.heroOpt, st, 1); c.restore();
    /* sword trail */
    if (h.anim === 'atk' && sw && h.atkT > 0.11 && h.atkT < 0.3) { const p = (h.atkT - 0.11) / 0.19, fire = this.b.cfg.hero.swordLv >= 6, a = Math.sin(p * PI); c.save(); c.translate(x, Y - 64); if (h.face < 0) c.scale(-1, 1); if (h.combo === 1) c.scale(1, -1); c.lineCap = 'round'; const r = [fire ? '#ff7a1a' : '#5ac8ff', fire ? '#ffc84a' : '#c8f2ff', '#ffffff']; for (let i = 0; i < 3; i++) { c.strokeStyle = r[i]; c.globalAlpha = a * (0.5 + i * 0.2); c.lineWidth = [30, 18, 7][i]; c.beginPath(); c.ellipse(4, h.combo === 2 ? 6 : 0, 82, h.combo === 2 ? 26 : 78, 0, -1.7 + p * 1.3, 0.1 + p * 1.1); c.stroke(); } c.restore(); if (fire && rnd() < 0.6) this.part(h.x + h.face * 80, A.GY - 70, 1, 'spark', { v: 90, g: -160, r: 6, add: 1, sx: 50, sy: 70 }); }
  }
  shot(c, s, x) {
    const y = A.GY - s.y; c.save(); c.translate(x, y); c.rotate(s.ang || 0); c.lineCap = 'round';
    if (s.kind === 'bullet') { const g = c.createLinearGradient(-60, 0, 8, 0); g.addColorStop(0, 'rgba(255,220,120,0)'); g.addColorStop(1, '#fff6c0'); c.strokeStyle = g; c.lineWidth = 5; c.beginPath(); c.moveTo(-60, 0); c.lineTo(8, 0); c.stroke(); }
    else if (s.kind === 'knife') { c.rotate(this.t * 26); c.fillStyle = '#dfe6f4'; c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 4 : 12; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.stroke(); c.fill(); }
    else {
      const f = s.kind === 'fire', ic = s.kind === 'ice'; if (f || ic) { const g = c.createLinearGradient(-64, 0, 14, 0); g.addColorStop(0, f ? 'rgba(255,90,20,0)' : 'rgba(120,220,255,0)'); g.addColorStop(1, f ? 'rgba(255,190,60,.95)' : 'rgba(210,246,255,.95)'); c.strokeStyle = g; c.lineWidth = f ? 15 : 11; c.beginPath(); c.moveTo(-64, 0); c.lineTo(14, 0); c.stroke(); }
      c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(-26, 0); c.lineTo(18, 0); c.stroke(); c.strokeStyle = ic ? '#c8f0ff' : '#d8a868'; c.lineWidth = 3; c.stroke(); c.fillStyle = f ? '#fff0a0' : ic ? '#ffffff' : '#e2e9f0'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(29, 0); c.lineTo(15, -6); c.lineTo(15, 6); c.closePath(); c.fill(); c.stroke(); c.fillStyle = s.team ? '#e0483a' : '#5aa0ff'; c.beginPath(); c.moveTo(-28, 0); c.lineTo(-34, -6); c.lineTo(-22, -5); c.lineTo(-17, 0); c.lineTo(-22, 5); c.lineTo(-34, 6); c.closePath(); c.fill(); c.stroke();
      if (f && rnd() < 0.7) this.part(s.x, y, 1, 'spark', { v: 30, g: -60, r: 5, l: 0.3, add: 1 });
    }
    c.restore();
  }
  dropDraw(c, d, x) {
    const y = A.GY + d.z * 0.5 - d.y, blink = d.life < 4 && Math.sin(d.life * 16) < -0.2; if (blink) return; const bob = d.y <= 0 ? Math.sin(d.t * 4) * 3 : 0;
    c.fillStyle = 'rgba(12,6,24,.26)'; c.beginPath(); c.ellipse(x, A.GY + d.z * 0.5 + 2, 15, 4, 0, 0, 7); c.fill();
    if (d.type === 'coin') { c.save(); c.translate(x, y - 17 + bob); c.scale(Math.max(0.16, Math.abs(Math.cos(d.t * 4 + d.uid))), 1); A.icon(c, 'coin', 0, 0, d.v > 60 ? 40 : 32); c.restore(); }
    else if (d.type === 'gem') { c.fillStyle = 'rgba(120,240,255,.25)'; c.beginPath(); c.arc(x, y - 22 + bob, 28 + Math.sin(d.t * 5) * 4, 0, 7); c.fill(); A.icon(c, 'gem', x, y - 22 + bob, 42); }
    else if (d.type === 'ball') A.orb(c, x, y - 13 + bob, 14, '#c8d4e4', { rim: ['#fff', '#a8b4c4', '#5a6474'] }); else if (d.type === 'flag') A.icon(c, 'flag', x, y - 26 + bob, 54); else { c.fillStyle = 'rgba(255,240,160,.28)'; c.beginPath(); c.arc(x, y - 28 + bob, 40 + Math.sin(d.t * 5) * 5, 0, 7); c.fill(); A.icon(c, 'present', x, y - 30 + bob, 64, { t: d.v }); }
  }
  effect(c, f, x) {
    const Y = A.GY;
    if (f.k === 'cut') { const p = Math.min(1, Math.abs(f.x - f.x0) / 460), a = 1 - Math.max(0, p - 0.6) / 0.4; c.save(); c.translate(x, Y - 74); c.scale(f.dir, 1); c.globalAlpha = a; for (let i = 0; i < 3; i++) { c.fillStyle = ['rgba(40,140,240,.55)', 'rgba(140,232,255,.8)', '#ffffff'][i]; const w = [96, 70, 40][i], h = [124, 112, 98][i] * (0.75 + p * 0.35); c.beginPath(); c.moveTo(-30, -h); c.quadraticCurveTo(w, 0, -30, h); c.quadraticCurveTo(w * 0.34, 0, -30, -h); c.fill(); } c.restore(); if (rnd() < 0.8) this.part(f.x, Y - 70, 2, 'ice', { v: 120, r: 4, sy: 170, g: 0, l: 0.35, add: 1 }); }
    else if (f.k === 'wind') { c.save(); c.translate(x, Y + 6); for (let i = 0; i < 13; i++) { const q = i / 12, w = 24 + q * 110, y = -q * 330, a = this.t * 13 - i * 0.7; c.globalAlpha = 0.8 - q * 0.35; c.strokeStyle = i % 2 ? '#e8fffa' : '#8ad8cc'; c.lineWidth = 15 - q * 3; c.beginPath(); c.ellipse(Math.sin(a) * 10 * (1 + q), y, w * 0.62, 11 + q * 11, 0, a % 6.28, a % 6.28 + 4.4); c.stroke(); } c.restore(); if (rnd() < 0.8) this.part(f.x, Y - 20, 2, 'dirt', { v: 220, a: -PI / 2, w: 2.4, sx: 90 }); }
    else if (f.k === 'stampede') { const ids = ['farm', 'blade', 'pike', 'farm', 'lancer', 'archer', 'farm', 'blade']; c.save(); c.globalAlpha = f.end ? Math.max(0, 1 - (f.t - f.end) * 2) : 1; ids.forEach((id, i) => { const px = x - i * 58 - (i % 2) * 18; c.save(); c.translate(px, Y + (i % 3) * 13 - 10); A.drawUnit(c, id, id === 'farm' && i % 2 ? { w: 'stick' } : undefined, { anim: id === 'lancer' ? 'walk' : 'run', t: this.t + i * 0.13, atk: {} }, 1); c.restore(); }); c.restore(); if (rnd() < 0.9) this.part(f.x - rnd() * 420, Y, 2, 'smoke', { v: 80, g: -40, r: 14, grow: 30, l: 0.6 }); }
    else if (f.k === 'dragon') { c.save(); c.globalAlpha = f.end ? Math.max(0, 1 - (f.t - f.end) * 2) : 1; const seg = i => [x - i * 40, Y - 190 + Math.sin(this.t * 7 - i * 0.55) * 34 + i * 2]; c.strokeStyle = INK; c.lineCap = 'round'; for (let i = 13; i > 0; i--) { const q = seg(i), s = 30 - i * 1.5; for (const d of [-1, 1]) { c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[0] - 14, q[1] + d * s * 1.6, q[0] - 32, q[1] + d * s * 1.5); c.stroke(); c.strokeStyle = '#e8dcbc'; c.lineWidth = 4.6; c.stroke(); } c.fillStyle = INK; c.beginPath(); c.arc(q[0], q[1], s * 0.66 + 3, 0, 7); c.fill(); c.fillStyle = i % 2 ? '#efe4c6' : '#d4c69e'; c.beginPath(); c.arc(q[0], q[1], s * 0.66, 0, 7); c.fill(); } const hd = seg(0); A.icon(c, 'dragon', hd[0] + 26, hd[1], 172); const g = c.createLinearGradient(hd[0] + 90, 0, hd[0] + 330, 0); g.addColorStop(0, 'rgba(150,250,255,.95)'); g.addColorStop(1, 'rgba(60,140,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(hd[0] + 88, hd[1] + 14); c.lineTo(hd[0] + 330, hd[1] + 96); c.lineTo(hd[0] + 250, Y + 10); c.lineTo(hd[0] + 110, Y); c.closePath(); c.globalAlpha *= 0.55 + Math.sin(this.t * 30) * 0.12; c.fill(); c.restore(); this.part(f.x + 170, Y - 40, 3, 'ice', { v: 240, r: 8, g: -40, add: 1, sx: 160, sy: 120 }); }
  }
  boltDraw(c, q, cam) {
    const r = L.rng(q.s + Math.floor(q.t * 30)), a = 1 - q.t / q.l; c.save(); c.globalAlpha = a; c.lineCap = c.lineJoin = 'round'; const pts = [];
    if (q.h) { for (let i = 0; i <= 9; i++) pts.push([L.lerp(q.x1, q.x2, i / 9) - cam, q.y + (r() - 0.5) * 56 * (i && i < 9 ? 1 : 0.2)]); } else for (let i = 0; i <= 10; i++) pts.push([q.x - cam + (r() - 0.5) * 76 * (1 - i / 10), L.lerp(q.y0, q.y1, i / 10)]);
    for (const k of [[26, 'rgba(120,90,255,.4)'], [13, q.col], [5, '#ffffff']]) { c.strokeStyle = k[1]; c.lineWidth = k[0]; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.stroke(); } c.restore();
  }

  draw(c, vw, dt) {
    const b = this.b, S = this.S, cam = this.cam, t = this.t, Y = A.GY, sw = vw, near = () => { c.save(); c.scale(Z, Z); c.translate(0, -Y0); }; vw = this.vw = sw / Z; c.save();
    if (this.shake) c.translate((rnd() - 0.5) * this.shake, (rnd() - 0.5) * this.shake * 0.8);
    A.sceneSky(c, S, cam * Z, sw, 62); near(); A.sceneLane(c, S, cam, vw); A.sceneGate(c, S, cam, vw, t, b);
    if (b.cfg.archers) for (let i = 0; i < (b.cfg.archersLv >= 4 ? 2 : 1); i++) { const x = W.towers[i] - cam; if (x > -90 && x < vw + 90) { this.tw = this.tw || [{ atk: {} }, { atk: {} }]; const st = this.tw[i], rest = b.archT[i]; st.anim = rest > 0.95 ? 'atk' : 'idle'; st.t = t + i; st.atk.t = 0.42 + (1.35 - rest); st.atk.wind = 0.42; st.atk.end = 0.82; if (rest < 0.42 && rest > 0) { st.anim = 'atk'; st.atk.t = 0.42 - rest; } c.save(); c.translate(x, A.GATEY - 180); A.drawUnit(c, b.mode === 'rising' ? 'zbow' : 'archer', undefined, st, 0.92); c.restore(); } }
    A.sceneRails(c, S, cam);
    for (const q of this.rings) if (q.flat) this.ringDraw(c, q, cam);
    for (const q of this.stuck) { const x = q.x - cam; if (x < -60 || x > vw + 60) continue; c.save(); c.globalAlpha = Math.min(1, (q.l - q.t) * 2); if (q.k === 'arrow') { c.translate(x, Y + q.z * 0.4); c.rotate(q.d > 0 ? 0.9 : 2.2); c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-34, 0); c.lineTo(0, 0); c.stroke(); c.strokeStyle = '#d8a868'; c.lineWidth = 3; c.stroke(); } else { const k = Math.min(1, q.t * 6), dn = Math.max(0, q.t - 1.1) * 2; c.beginPath(); c.rect(x - 90, Y - 160, 180, 168); c.clip(); for (const d of [-26, 4, 30]) { c.save(); c.translate(x + d, Y + 10 + (1 - k + dn) * 90 + (d === 4 ? 6 : 0)); c.scale(d < 0 ? 1 : -1, 1); c.rotate(Math.sin(t * 14 + d) * 0.12 - 0.1); A.icon(c, 'again', 0, -34, 92); c.restore(); } } c.restore(); }
    for (const f of b.fx) if (f.k === 'dragon') this.effect(c, f, f.x - cam);
    /* fighters, sorted so nearer ones cover farther ones */
    const list = b.units.filter(u => { const x = u.x - cam; return x > -260 && x < vw + 260; }).sort((p, q) => (p.z + (p.alive ? 0 : -80)) - (q.z + (q.alive ? 0 : -80))); let heroDone = false;
    for (const u of list) { if (!heroDone && u.z > 14) { this.hero(c, b.hero.x - cam); heroDone = true; } this.unit(c, u, u.x - cam); }
    if (!heroDone) this.hero(c, b.hero.x - cam);
    for (const d of b.drops) { const x = d.x - cam; if (x > -40 && x < vw + 40) this.dropDraw(c, d, x); }
    for (const f of b.fx) if (f.k !== 'dragon' && f.x !== undefined) this.effect(c, f, f.x - cam);
    for (const s of b.shots) this.shot(c, s, s.x - cam);
    for (const q of this.bolts) this.boltDraw(c, q, cam);
    for (const q of this.rings) if (!q.flat) this.ringDraw(c, q, cam);
    for (const p of this.parts) { const x = p.x - cam; if (x < -40 || x > vw + 40) continue; const a = 1 - p.t / p.l; if (p.k === 'star') { c.save(); c.translate(x, p.y); c.rotate(p.x * 0.05 + p.t * p.sp); c.globalAlpha = Math.min(1, a * 3); c.beginPath(); for (let i = 0; i < 10; i++) { const q = i * PI / 5 - PI / 2, r = i % 2 ? p.r * 0.46 : p.r; c[i ? 'lineTo' : 'moveTo'](Math.cos(q) * r, Math.sin(q) * r); } c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.fillStyle = p.c; c.fill(); c.restore(); } else if (p.k === 'skull') { const s = p.r / 14; c.save(); c.translate(x, p.y); c.scale(s, s); c.globalAlpha = Math.min(1, a * 1.6) * 0.95; c.fillStyle = 'rgba(150,220,255,.35)'; c.beginPath(); c.arc(0, 0, 21, 0, 7); c.fill(); c.beginPath(); c.arc(0, -2, 12, PI * 0.86, PI * 2.14); c.lineTo(6, 6); c.lineTo(6, 12); c.lineTo(-6, 12); c.lineTo(-6, 6); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 4.6; c.stroke(); c.fillStyle = '#f6f2e2'; c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(-4.6, -1, 3.5, 0, 7); c.arc(4.6, -1, 3.5, 0, 7); c.fill(); c.fillRect(-1, 4, 2, 2.6); c.fillRect(-2.6, 8, 1.4, 4); c.fillRect(1.2, 8, 1.4, 4); c.restore(); } else if (p.k === 'plus') { c.globalAlpha = a; c.fillStyle = INK; const r = p.r * 1.5; c.fillRect(x - r - 1.5, p.y - r * 0.4 - 1.5, r * 2 + 3, r * 0.8 + 3); c.fillRect(x - r * 0.4 - 1.5, p.y - r - 1.5, r * 0.8 + 3, r * 2 + 3); c.fillStyle = p.c; c.fillRect(x - r, p.y - r * 0.4, r * 2, r * 0.8); c.fillRect(x - r * 0.4, p.y - r, r * 0.8, r * 2); } else if (p.k === 'up') { c.globalAlpha = a; c.fillStyle = '#ffb03a'; c.beginPath(); c.moveTo(x, p.y - 9); c.lineTo(x + 8, p.y + 2); c.lineTo(x - 8, p.y + 2); c.fill(); } else { c.globalAlpha = p.grow ? a * 0.55 : a; if (p.add) c.globalCompositeOperation = 'lighter'; c.fillStyle = p.c; c.beginPath(); c.arc(x, p.y, Math.max(0.4, p.grow ? p.r : p.r * (0.4 + a * 0.6)), 0, 7); c.fill(); if (p.add) c.globalCompositeOperation = 'source-over'; } } c.globalAlpha = 1;
    A.sceneFront(c, S, cam, vw, t); c.restore(); A.sceneRocks(c, S, cam * Z, sw, 458); if (S.th.night) { near(); A.sceneGlow(c, S, cam, vw, t); c.restore(); } this.amb.draw(c, sw, t, dt || 0.016, (this.dcam || 0) * Z);
    if (S.th.tint) { c.fillStyle = S.th.tint; c.fillRect(-20, -20, sw + 40, 760); }
    near(); for (const w of this.words) this.wordDraw(c, w, cam); c.restore();
    c.restore(); vw = sw;
    for (const q of this.fly) { const p = q.t / q.l, e = L.ease(p); if (q.k === 'blood') { const x = (L.lerp(q.x, q.x2, e) - cam) * Z; for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#e01a30' : '#ff6a6a'; c.beginPath(); c.arc(x + Math.sin(i * 2 + t * 20) * 14, (q.y - Y0) * Z - Math.sin(e * PI) * 40 + Math.cos(i * 2.3 + t * 17) * 12, 8 - i, 0, 7); c.fill(); } } else { const to = q.ic === 'coin' ? [vw - 38, 28] : q.ic === 'gem' ? [vw - 38, 64] : q.ic === 'lead' ? [80, 520] : [vw - 38, 100], x = L.lerp((q.x - cam) * Z, to[0], e), y = L.lerp((q.y - Y0) * Z, to[1], e) - Math.sin(p * PI) * 60; A.icon(c, q.ic, x, y, 40 * (1 - p * 0.35), { t: q.tint }); } }
    if (this.flash > 0) { c.globalAlpha = Math.min(0.75, this.flash); c.fillStyle = this.flashC; c.fillRect(0, 0, vw, 720); c.globalAlpha = 1; }
    if (b.drowseT > 0) { c.globalAlpha = Math.min(0.2, b.drowseT * 0.2); c.fillStyle = '#3a3ac0'; c.fillRect(0, 0, vw, 720); c.globalAlpha = 1; }
    const low = b.hero.hp / b.hero.mhp < 0.3 && b.state === 'fight' && !b.hero.ghost, v = Math.max(this.vig, low ? 0.34 + Math.sin(t * 6) * 0.14 : 0); if (v > 0.02) { const g = c.createRadialGradient(vw / 2, 360, 300, vw / 2, 360, vw * 0.62); g.addColorStop(0, 'rgba(200,10,20,0)'); g.addColorStop(1, 'rgba(200,10,20,' + Math.min(0.62, v) + ')'); c.fillStyle = g; c.fillRect(0, 0, vw, 720); }
  }
  ringDraw(c, q, cam) { const p = q.t / q.l, r = q.r * L.ease(Math.min(1, p * 1.1)); c.save(); c.globalAlpha = 1 - p; c.strokeStyle = q.col; c.lineWidth = Math.max(1, q.w * (1 - p)); c.beginPath(); c.ellipse(q.x - cam, q.y, r, q.flat ? r * 0.22 : r, 0, 0, 7); c.stroke(); c.restore(); }
  wordDraw(c, w, cam) { const x = L.clamp(w.x - cam, 60, this.vw - 60), a = Math.min(1, (w.l - w.t) * 5), s = w.n ? 1 : L.outBack(Math.min(1, w.t * 7)); c.globalAlpha = a; A.text(c, w.s, x, Math.max(UNDER + 16, w.y), { f: 'comic', size: w.size, ol: w.size * 0.11 + 1, col: typeof w.col === 'string' ? w.col : '#fff', g: Array.isArray(w.col) ? w.col : null, rot: w.rot, sc: s }); c.globalAlpha = 1; }
}
L.View = View;
L.heroLook = v => ({ t: v.sword >= 6 ? 2 : v.sword >= 3 ? 1 : 0, bt: v.bow >= 6 ? 2 : v.bow >= 3 ? 1 : 0, a: v.hero >= 8 ? 2 : v.hero >= 4 ? 1 : 0 });
})(window);
