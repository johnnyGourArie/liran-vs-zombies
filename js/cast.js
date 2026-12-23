/* The cast: which pieces each fighter is built from and how it moves.
   The pieces are painted ahead of time by tools/art and live in art/u. A.look(id, opt) returns the puppet for a unit. */
(function (G) {
'use strict';
const L = G.LVZ, A = L.A, INK = A.INK, S = (l, p) => A.piece('u/' + l, p), W = n => A.piece('u/w', n);

/* ---------- puppets ---------- */
function fig(art, o) {
  const has = p => A.hasPiece('u/' + art, p), head = p => has('head' + p) ? S(art, 'head' + p) : null;
  return Object.assign({ art, kind: 'sword', size: 1, sx: 16, lx: 9, uarm: S(art, 'uarm'), larm: S(art, 'larm'), leg: has('leg') ? S(art, 'leg') : null, body: S(art, 'body'), back: has('back') ? S(art, 'back') : null, pad: has('pad') ? S(art, 'pad') : null, head: head(''), shout: head('.s'), hurt: head('.h'), blink: head('.b') }, o);
}
const BOWS = { bow0: '#d9e2ea', bow1: '#d9e2ea', bow2: '#ffb040', bone: '#d9e2ea', ice: '#bff0ff', icez: '#bff0ff' };
const bow = (n, ar) => { const s = W(n); if (!s.none) { s.nock = 36; s.arrow = W(ar || (n === 'bow2' ? 'arrowf' : n === 'ice' || n === 'icez' ? 'arrowi' : n === 'bone' ? 'arrowb' : 'arrow')); } return s; };
const ribbons = (x, y, len, col, k) => (c, st) => { const sp = st.anim === 'run' ? 1 : st.anim === 'walk' ? 0.55 : 0.14; A.ribbon(c, x, y, len, 11 * (k || 1), col, st.t, sp, 0); A.ribbon(c, x + 1, y + 5, len * 0.76, 9 * (k || 1), A.lit(col, 0.16), st.t, sp, 2.2); };
/* a rider sits on a horse whose legs gallop on their own */
function mounted(K, horse) {
  const H = p => S(horse, p); K.leg = null; K.lift = 60;
  K.under = (c, st, P, put) => {
    const run = st.anim === 'walk' || st.anim === 'run', f = st.t * 11, by = run ? -Math.abs(Math.sin(f)) * 7 : Math.sin(st.t * 2), lean = run ? Math.sin(f) * 0.04 : st.anim === 'atk' ? -0.06 : 0; c.save();
    c.save(); c.translate(0, by); c.rotate(lean); c.translate(-55, -80); c.rotate(run ? 0.55 + Math.sin(f) * 0.14 : 0.06 + Math.sin(st.t * 1.6) * 0.06); put(H('tail')); c.restore();
    [[-42, 0, 1], [-31, 1.4], [30, 2.6, 1], [42, 4]].forEach(q => { c.save(); c.translate(q[0], -44 + by * 0.8); c.rotate(run ? Math.sin(f + q[1]) * 0.72 : 0); put(q[2] ? A.shaded(H('leg')) : H('leg')); c.restore(); });
    c.translate(0, by); c.rotate(lean); put(H('body')); c.save(); c.translate(45, -82); c.rotate(run ? Math.sin(f + 1) * 0.08 : Math.sin(st.t * 1.4) * 0.04); put(H('head')); c.restore(); c.restore();
    c.translate(0, -58 + (run ? -Math.abs(Math.sin(st.t * 11)) * 7 : 0));
  };
  return K;
}
const LOOK = {
  hero: v => { const z = v.z, a = z ? 0 : v.a || 0, K = fig((z ? 'heroz' : 'hero') + a, { hero: 1, wpn: W('sword' + (z ? 3 : v.t || 0)), bow: bow(z ? 'bone' : 'bow' + (v.bt || 0)) }); K.flow = ribbons(-30, A.JOINT.NECK - 57, 70, z ? '#7a3a5e' : a === 2 ? '#d8362e' : '#2f78e0'); return K; },
  farm: v => fig(v.z ? 'farmz' : 'farm', { size: 0.92, wpn: W({ knife: 'knife', stick: 'stick', sword: v.z ? 'sword3' : 'sword0' }[v.w] || 'fork') }),
  blade: () => fig('blade', { size: 0.97, kind: 'shield', offFront: 1, wpn: W('sword1'), off: W('round0') }),
  pike: () => fig('pike', { size: 0.96, kind: 'spear', wpn: W('spear0') }),
  archer: v => fig(v.z ? 'archerz' : 'archer', v.gun ? { size: 0.93, kind: 'gun', wpn: W('rifle') } : { size: 0.93, kind: 'bow', off: bow('bow0') }),
  iron: v => fig(v.z ? 'ironz' : 'iron', { size: 1.12, kind: 'heavy', sx: 21, lx: 11, wpn: W('mace') }),
  monk: () => fig('monk', { size: 0.99, kind: 'staff', sx: 17, wpn: W('staff0') }),
  general: v => fig(v.z ? 'generalz' : 'general', { size: 1.22, kind: 'heavy', sx: 20, lx: 11, wpn: W(v.z ? 'great1' : 'great0') }),
  lancer: v => mounted(fig(v.z ? 'lancerz' : 'lancer', { size: 0.97, kind: 'spear', wpn: W(v.z ? 'lance1' : 'lance0') }), v.z ? 'horseBz' : 'horseB'),
  rider: v => mounted(fig(v.z ? 'riderz' : 'rider', { size: 0.99, kind: 'spear', wpn: W('bolt') }), v.z ? 'horseWz' : 'horseW'),
  night: v => { const d = W(v.z ? 'dagger1' : 'dagger0'), K = fig(v.z ? 'nightz' : 'night', { size: 0.89, sx: 14, wpn: d, off: d }); K.flow = ribbons(-10, -76, 50, v.z ? '#6e5a44' : '#f0508e', 0.9); return K; },
  frost: v => fig(v.z ? 'frostz' : 'frost', { size: 0.93, kind: 'bow', off: bow(v.z ? 'icez' : 'ice') }),
  smith: () => fig('smith', { size: 1.03, sx: 20, lx: 11, wpn: W('tongs') }),
  gunsmith: () => fig('gunsmith', { size: 0.95, wpn: W('wrench') }),
  shield: v => fig('shield' + v.n, { size: 1.03, kind: 'shield', offFront: 1, wpnBack: 1, sx: 18, lx: 10, wpn: W('sword1'), off: W('tower' + v.n) }),
  banner: () => fig('banner', { kind: 'staff', wpnBack: 1, wpn: W('flag') }),
  keeper: () => fig('keeper', { kind: 'claw', sx: 14 }),
  stilt: () => { const K = fig('farm', { size: 0.94, wpn: W('fork') }), lg = K.leg, pole = S('stilt', 'pole'); K.leg = null; K.under = (c, s, P, put) => { const w = s.anim === 'walk' ? Math.sin(s.t * 6) * 0.3 : 0; for (const q of [[-9, w], [9, -w]]) { c.save(); c.translate(q[0], -86); c.rotate(q[1]); put(pole); c.restore(); } c.translate(0, -84); for (const q of [[-9, w, 1], [9, -w]]) { c.save(); c.translate(q[0], -36); c.rotate(q[1] * 0.4); put(q[2] ? A.shaded(lg) : lg); c.restore(); } }; return K; },
  sh: v => { const id = v.id, K = fig(id, { size: id === 'shH' ? 1.02 : 0.94, sx: 15, kind: { sh0: 'claw', shP: 'spear', shB: 'bow' }[id] || 'sword' }), w = { shA: 'axe', shS: 'sword3', shH: 'hammer', shP: 'spear1' }[id]; if (w) K.wpn = W(w); if (id === 'shB') K.off = bow('bone'); return K; },
  br: v => { const id = v.id, K = fig(id, { size: 1.15, sx: 22, lx: 12, kind: { brP: 'spear', brB: 'bow' }[id] || 'heavy' }), w = { brA: 'great1', brS: 'cleaver', brH: 'club', brP: 'spear2' }[id]; if (w) K.wpn = W(w); if (id === 'brB') K.off = bow('bow2', 'arrowb'); return K; },
  hag: () => fig('hag', { kind: 'staff', size: 0.97, sx: 14, wpn: W('staff1') }),
  oni: v => fig(v.big ? 'oniB' : 'oni', { kind: 'heavy', size: v.big ? 1.62 : 1.13, sx: 25, lx: 14, arm: 21, wpn: W('club') }),
  ten: v => { const K = fig('tengu', { kind: 'spear', size: 1.2, sx: 17, wpn: W('spear2') }); if (v.fly) { const wing = S('tengu', 'wing'); K.under = (c, st, P, put) => { const f = Math.sin(st.t * 9); c.save(); c.translate(12, -74); c.scale(-0.8, 0.8 + f * 0.3); c.rotate(-0.2 + f * 0.5); put(A.shaded(wing)); c.restore(); c.save(); c.translate(-4, -70); c.rotate(-0.2 + f * 0.5); c.scale(1, 0.8 + f * 0.3); put(wing); c.restore(); }; } return K; },
  drum: v => { const art = v.e ? 'drummerE' : 'drummer', d = S(art, 'drum'), K = fig(art, { kind: 'drum', size: 0.98, offFront: 1, wpn: W('drumstick'), off: W('drumstick') }); K.front = (c, put) => { c.save(); c.translate(21, -42); c.scale(0.9, 0.9); put(d); c.restore(); }; return K; },
  pipe: v => fig(v.e ? 'piperE' : 'piper', { kind: 'pipe', size: 0.97, wpn: W('flute') }),
  shog: () => fig('shogun', { kind: 'heavy', size: 1.75, sx: 23, lx: 13, wpn: W('odachi') }),
  shogun: () => fig('shogun', { kind: 'heavy', size: 1.26, sx: 23, lx: 13, wpn: W('odachi') }),
  ghost: () => fig('ghost', { alpha: 0.82, floaty: 1, wpn: W('sword1') }),
  necro: () => fig('necro', { kind: 'staff', wpn: W('staff1') })
};
/* heads for a puppet of its own drawing */
const FREE = {
  bat: v => { const n = v.e ? 'batE' : 'bat', b = S(n, 'body'), w = S(n, 'wing'); return (c, st) => { const f = Math.sin(st.t * 13), y = -44 + Math.sin(st.t * 3) * 7 + (st.anim === 'atk' ? Math.sin(Math.min(1, st.atk.t / st.atk.end) * Math.PI) * 34 : 0), put = A.putter(c, st); c.save(); c.translate(0, y); if (st.anim === 'die') c.rotate(st.t * 5); c.save(); c.translate(17, -4); c.scale(-0.82, 0.35 + f * 0.85); put(A.shaded(w)); c.restore(); c.save(); c.translate(-8, -4); c.scale(1, 0.35 + f * 0.85); put(w); c.restore(); put(b); c.restore(); }; },
  wheel: v => { const n = 'wheel' + v.k, w = S(n, 'ring'), f0 = S(n, 'face'), f1 = S(n, 'face.s'); return (c, st) => { const roll = (st.x || 0) / 66, put = A.putter(c, st); let y = -78, x = 0, sq = 0; if (st.anim === 'atk') { const q = st.atk.t < st.atk.wind ? st.atk.t / st.atk.wind : 1 + (st.atk.t - st.atk.wind) / Math.max(0.1, st.atk.end - st.atk.wind); if (q < 1) { y -= Math.sin(q * Math.PI * 0.6) * 62; x = -10 * q; } else sq = Math.max(0, 1 - (q - 1) * 2) * 0.16; if (q > 0.86 && q < 1) y = -78 - (1 - q) / 0.14 * 58; } c.save(); if (st.anim === 'die') { c.globalAlpha *= Math.max(0, 1 - st.t * 1.3); c.translate(0, st.t * 30); } c.translate(x, y + sq * 60); c.scale(1 + sq, 1 - sq); c.save(); c.rotate(roll + (st.anim === 'idle' ? Math.sin(st.t * 3) * 0.06 : 0)); put(w); c.restore(); put(st.anim === 'atk' && !f1.none ? f1 : f0); c.restore(); if (v.k === 'F') st.fire = [0, -78, 80]; }; },
  lamp: v => { const n = v.e ? 'lampE' : 'lamp', b = S(n, 'body'), l = S(n, 'leg'); return (c, st) => { if (st.anim === 'die') return; const run = st.anim === 'walk', f = st.t * 19, s = Math.sin(f), put = A.putter(c, st); c.save(); for (const q of [[-9, -s, 1], [11, s]]) { c.save(); c.translate(q[0], -30); c.rotate(run ? -q[1] * 0.95 : 0); c.scale(0.9, 0.86); put(q[2] ? A.shaded(l) : l); c.restore(); } c.translate(0, -24 - (run ? Math.abs(Math.cos(f)) * 9 : 0)); c.rotate(run ? 0.16 + s * 0.05 : Math.sin(st.t * 3) * 0.04); put(b); st.spark = [16, -122 + (run ? 0 : 6)]; c.restore(); }; },
  spider: () => { const ab = S('spider', 'abd'), lu = S('spider', 'up'), ll = S('spider', 'lo'), K = fig('spider', { kind: 'claw', sx: 14 }); K.leg = null; return (c, st) => { const w = st.anim === 'walk' ? st.t * 15 : st.t * 1.6, amp = st.anim === 'walk' ? 1 : 0.12, bob = Math.sin(w * 2) * 2.5 * amp, put = A.putter(c, st); c.save(); if (st.anim === 'die') { c.globalAlpha *= Math.max(0, 1 - st.t * 1.2); c.translate(0, st.t * 24); }
    const legs = side => { for (let i = 0; i < 4; i++) { const ph = w + i * 1.7 + (side ? 2.6 : 0), hx = -12 + i * 9, dir = i < 2 ? -1 : 1, spread = (i < 2 ? 1.3 - i * 0.45 : 0.55 + (i - 2) * 0.6), kx = hx + dir * 44 * spread, ky = -86 + (side ? 4 : 0) - Math.max(0, Math.sin(ph)) * 12 * amp, fx = kx + dir * 36 * spread + Math.cos(ph) * 14 * amp, fy = -Math.max(0, Math.sin(ph)) * 18 * amp; for (const q of [[kx, ky, fx, fy, ll, 88], [hx, -40 + bob, kx, ky, lu, 62]]) { const d = Math.hypot(q[2] - q[0], q[3] - q[1]); c.save(); c.translate(q[0], q[1]); c.rotate(Math.atan2(q[3] - q[1], q[2] - q[0])); c.scale(d / q[5], dir < 0 ? -1 : 1); put(side ? A.shaded(q[4]) : q[4]); c.restore(); } } };
    legs(1); c.save(); c.translate(0, bob); put(ab); c.save(); c.translate(20, -20); A.puppet(c, K, st); c.restore(); c.restore(); legs(0); c.restore(); }; },
  spidling: () => { const b = S('spidling', 'body'); return (c, st) => { const w = st.t * 24; c.save(); if (st.anim === 'die') c.globalAlpha *= Math.max(0, 1 - st.t * 2); c.lineCap = c.lineJoin = 'round'; for (let s = 0; s < 2; s++) for (let i = 0; i < 4; i++) { const f = Math.sin(w + i * 1.6 + s * 3), x = -10 + i * 8, d = i < 2 ? -1 : 1; c.beginPath(); c.moveTo(x, -15); c.lineTo(x + d * 17, -36 + f * 5); c.lineTo(x + d * 28 + f * 6, -Math.max(0, f) * 6); c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.strokeStyle = s ? '#7a52a4' : '#4a2f70'; c.lineWidth = 3.2; c.stroke(); } A.putter(c, st)(b); c.restore(); }; },
  crawl: () => { const b = S('crawl', 'body'), h = S('sh0', 'head'), hs = S('sh0', 'head.s'), u = S('crawl', 'uarm'), l = S('crawl', 'larm'); return (c, st) => { const f = st.t * 10, s = st.anim === 'walk' ? Math.sin(f) : 0, at = st.anim === 'atk' ? Math.sin(Math.min(1, st.atk.t / st.atk.end) * Math.PI) : 0, put = A.putter(c, st); c.save(); if (st.anim === 'die') c.globalAlpha *= Math.max(0, 1 - st.t * 1.6); c.scale(0.88, 0.88); c.translate(at * 16, -4 - Math.abs(s) * 6 - at * 22); c.rotate(-at * 0.3 + s * 0.04); const arm = (x, q, d) => { c.save(); c.translate(x, -22); c.rotate(-0.9 - q * 0.5 - at * 0.8); put(d ? A.shaded(u) : u); c.translate(0, 19); c.rotate(0.5 + q * 0.3); put(d ? A.shaded(l) : l); c.restore(); }; arm(8, -s, 1); put(b); c.save(); c.translate(26, -24); c.rotate(-0.06 + s * 0.05); c.scale(0.92, 0.92); put(st.anim === 'atk' && !hs.none ? hs : h); c.restore(); arm(18, s); c.restore(); }; },
  cart: () => { const b = S('cart', 'body'), w = S('cart', 'wheel'); return (c, st) => { if (st.anim === 'die') return; const F = A.look('farm', { w: 'knife' }), put = A.putter(c, st); c.save(); c.translate(-68, 0); c.scale(0.92, 0.92); A.puppet(c, Object.assign({}, F, { wpn: null }), { anim: st.anim === 'walk' ? 'run' : 'idle', t: st.t, col: st.col }); c.restore(); c.save(); c.translate(30, Math.sin(st.t * 22) * 1.4); put(b); for (const x of [-32, 34]) { c.save(); c.translate(x, -23); c.rotate(st.t * 7); put(w); c.restore(); } c.restore(); st.spark = [46, -108]; }; },
  chicken: () => { const b = S('chicken', 'body'), l = S('chicken', 'leg'); return (c, st) => { const f = st.t * 20, s = Math.sin(f), w = st.anim === 'walk', put = A.putter(c, st); c.save(); if (st.anim === 'die') { c.globalAlpha *= Math.max(0, 1 - st.t * 1.5); c.translate(0, -st.t * 60); c.rotate(st.t * 6); } for (const q of [[-6, s], [4, -s]]) { c.save(); c.translate(q[0], -12); c.rotate(w ? q[1] * 0.7 : 0); put(l); c.restore(); } c.translate(0, w ? -Math.abs(s) * 4 : 0); c.rotate(st.anim === 'atk' ? Math.sin(st.t * 24) * 0.25 : s * 0.05 * (w ? 1 : 0.3)); put(b); c.restore(); }; }
};

/* ---------- which look belongs to which unit ---------- */
const Z = { z: 1 };
const MAP = {
  farm: ['farm', {}], blade: ['blade', {}], pike: ['pike', {}], archer: ['archer', {}], iron: ['iron', {}], monk: ['monk', {}], general: ['general', {}], lancer: ['lancer', {}], night: ['night', {}], frost: ['frost', {}], smith: ['smith', {}], gunsmith: ['gunsmith', {}], rider: ['rider', {}],
  sh0: ['sh', { id: 'sh0' }], shA: ['sh', { id: 'shA' }], shS: ['sh', { id: 'shS' }], shH: ['sh', { id: 'shH' }], shP: ['sh', { id: 'shP' }], shB: ['sh', { id: 'shB' }], brA: ['br', { id: 'brA' }], brS: ['br', { id: 'brS' }], brH: ['br', { id: 'brH' }], brP: ['br', { id: 'brP' }], brB: ['br', { id: 'brB' }],
  oni: ['oni', {}], oniS: ['oni', {}], oniB: ['oni', { big: 1 }], tenF: ['ten', { fly: 1 }],
  grider: ['lancer', Z], zrider: ['lancer', Z], tIron: ['iron', Z], tFarm: ['farm', { z: 1, w: 'sword' }], tNight: ['night', Z], tGen: ['general', Z], tFrost: ['frost', Z], tGun: ['archer', { z: 1, gun: 1 }], tRider: ['rider', Z], gIron: ['iron', Z], gFarm: ['farm', Z],
  drumE: ['drum', { e: 1 }], pipeE: ['pipe', { e: 1 }], piper: ['pipe', {}], zed: ['sh', { id: 'sh0' }], zpike: ['sh', { id: 'shP' }], zbow: ['sh', { id: 'shB' }],
  hSt: ['farm', { w: 'stick' }], hKn: ['farm', { w: 'knife' }], hSw: ['farm', { w: 'sword' }], hBl: ['blade', {}], hAr: ['archer', {}], hGu: ['archer', { gun: 1 }], hPi: ['pike', {}], hIr: ['iron', {}], hMo: ['monk', {}], hGe: ['general', {}], hLa: ['lancer', {}], hTa: ['stilt', {}], hS1: ['shield', { n: 1 }], hS2: ['shield', { n: 2 }], hS3: ['shield', { n: 3 }], hFr: ['frost', {}], hNi: ['night', {}], hBa: ['banner', {}], hRi: ['rider', {}], hGF: ['farm', {}], hGI: ['iron', {}]
};
const FMAP = { bat: ['bat', {}], batE: ['bat', { e: 1 }], whW: ['wheel', { k: 'W' }], whF: ['wheel', { k: 'F' }], whS: ['wheel', { k: 'S' }], lan: ['lamp', {}], lanE: ['lamp', { e: 1 }], lamp: ['lamp', {}], spid: ['spider', {}], spider: ['spider', {}], spidling: ['spidling', {}], crawl: ['crawl', {}], hCa: ['cart', {}], chicken: ['chicken', {}] };
const GSIZE = { gIron: 2.3, gFarm: 2.5, hGF: 2.0, hGI: 2.3, tGen: 1.12, tRider: 1.12, spid: 1.12 };
/* the pictures a unit needs before it can be drawn */
const FART = { bat: ['bat'], batE: ['batE'], whW: ['wheelW'], whF: ['wheelF'], whS: ['wheelS'], lan: ['lamp'], lanE: ['lampE'], lamp: ['lamp'], spid: ['spider', 'spidling'], spider: ['spider'], spidling: ['spidling'], crawl: ['crawl', 'sh0'], hCa: ['cart', 'farm'], chicken: ['chicken'] };
A.artOf = function (id, opt) {
  if (FMAP[id]) return FART[id].map(k => 'u/' + k); const m = MAP[id] || [id, {}], v = Object.assign({}, m[1], opt), z = v.z ? 'z' : '';
  const n = { hero: [(v.z ? 'heroz0' : 'hero' + (v.a || 0))], sh: [v.id], br: [v.id], shield: ['shield' + v.n], stilt: ['farm', 'stilt'], oni: [v.big ? 'oniB' : 'oni'], ten: ['tengu'], drum: ['drummer' + (v.e ? 'E' : '')], pipe: ['piper' + (v.e ? 'E' : '')], shog: ['shogun'], lancer: ['lancer' + z, v.z ? 'horseBz' : 'horseB'], rider: ['rider' + z, v.z ? 'horseWz' : 'horseW'] }[m[0]] || [m[0] + z];
  return n.concat('w').map(k => 'u/' + k);
};
const looks = new Map();
A.look = function (id, opt) {
  const k = id + (opt ? JSON.stringify(opt) : ''); let q = looks.get(k); if (q) return q;
  if (FMAP[id]) q = { free: FREE[FMAP[id][0]](Object.assign({}, FMAP[id][1], opt)), size: GSIZE[id] || 1 };
  else { const m = MAP[id] || [id, {}]; q = (LOOK[m[0]] || LOOK.farm)(Object.assign({}, m[1], opt)); if (GSIZE[id]) q.size *= GSIZE[id]; }
  if (A.artOf(id, opt).every(A.artReady)) looks.set(k, q); return q;
};
A.units = { MAP, FMAP, LOOK, FREE, GSIZE };
A.clearLooks = () => looks.clear();
})(window);
