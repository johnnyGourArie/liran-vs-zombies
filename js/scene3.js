/* Small 3D sets for the screens around the battle: the title, the choice of campaign, the results, and the model that turns on a card in the shop.
   A screen makes a Set3, puts people in it, and draws its buttons on top. Until the models are here, or on a device without 3D, the screen shows its flat picture. */
(function (G) {
'use strict';
const L = G.LVZ, A = L.A, g3 = L.G3, M = g3.M, C = g3.CELL, RB = L.RIG.BONES, V3 = L.View3.prototype, PI = Math.PI, sin = Math.sin, cos = Math.cos, rnd = Math.random, mix = (a, b, t) => a + (b - a) * t;
/* while the edge is moving fast enough to leave light behind it */
const SWISH = { cut0: [0.12, 0.30], cut1: [0.05, 0.24], cut2: [0.09, 0.36], cut3: [0.2, 0.38] }, STEEL = [0.16, 0.58, 1];

class Set3 {
  constructor(stage, o) { Object.assign(this, { stage, t: 0, cast: [], P: [], dec: [], trails: new Map(), cam: new g3.Cam(), x: 0, y: 140, z: 0, D: 780, yaw: 0, pt: 0.06, fov: 0.56, warm: 0, ready: false }, o); }
  /* brings the models. who: [[id, opt]] */
  load(who, step) {
    const packs = [...new Set(who.flatMap(q => L.RIG.packs(q[0], q[1])))]; this.who = who;
    return this.wait = Promise.all([this.stage ? L.World3.load(this.stage) : 0, g3.need(packs, step)]).then(() => { this.ready = true; }).catch(e => { console.warn('3D scenery did not load', e); });
  }
  get on() { return this.ready && L.use3() && (!this.stage || L.World3.ready(this.stage)); }
  /* q: {id, opt, x, y, z, dir, sc, yaw, anim, tint, flash, a, blade: L.bladeOf(...) for the hero} */
  add(q) { q = Object.assign({ x: 0, y: 0, z: 0, dir: 1, sc: 1, anim: 'idle', t0: rnd() * 9, st: { atk: {} } }, q); this.cast.push(q); return q; }
  /* the next cut of the chain */
  cut(q) { const p = q.play; if (p && p.t < L.CUTS[p.i].free) { p.more = 1; return; } q.play = { i: p ? (p.i + 1) % 4 : 0, t: 0 }; if (L.sound) L.sound.play('swing' + q.play.i); }
  /* one enemy blow */
  blow(q) { if (!q.play) q.play = { i: -1, t: 0, c: q.c = ((q.c || 0) + 1) % 3 }; }
  actor(q, dt) {
    const r = q.r || (q.r = new L.Rig(q.id, q.opt)); if (!r.ready) return; if (q.blade) r.wk = q.blade.size; const st = q.st, p = q.play, n = p && p.i >= 0 ? 4 : 1; st.t = this.t * (q.rate || 1) + q.t0; st.ready = q.guard; st.f = undefined;
    for (let i = 1; i <= n; i++) {
      const d = dt / n; if (p) { p.t += d; st.anim = 'atk'; st.atk.t = p.t; if (p.i >= 0) { const c = L.CUTS[p.i]; st.move = 'cut' + p.i; st.atk.wind = c.hit; st.atk.end = c.end + 0.12; if (p.more && p.t >= c.free) { p.i = (p.i + 1) % 4; p.t = 0; p.more = p.auto && p.i < 3; if (q.loud && L.sound) L.sound.play('swing' + p.i); } else if (p.t > c.end) q.play = null; } else { st.move = ''; st.combo = p.c; st.atk.wind = 0.42; st.atk.end = 0.9; if (p.t > 0.95) q.play = null; } } else { st.anim = q.anim; st.move = ''; }
      r.pose(st, d || 1e-4); r.place(q.x, q.y, q.z, q.dir, q.sc, q.yaw, d || 1e-4); if (p && p.i >= 0 && r.K.wpn && dt) { const w = SWISH[st.move]; if (p.t > w[0] && p.t < w[1]) { let T = this.trails.get(q); if (!T) this.trails.set(q, T = { p: [], a: 1, life: 0.17 }); T.c = q.blade ? q.blade.c : STEEL; if (q.blade) T.life = 0.17 * q.blade.life; V3.pushTrail.call(this, T, r.point(RB.WR, 0, 12, 0), r.point(RB.WR, 0, 84 + (q.blade ? q.blade.wide : 3), 0), this.t - dt + dt * i / n); } }
    }
    const o = r.oo || (r.oo = {}); o.flash = q.flash; o.tint = q.tint; o.hot = q.hot || 0; o.a = q.a === undefined ? r.K.alpha : q.a; o.ink = q.ink === undefined ? 1.5 : q.ink; o.inkC = q.inkC; o.fine = q.fine; r.draw(o); if (q.blade && r.K.wpn && !q.flash) L.blaze3(r, q.blade, this.t, dt, p => this.bit(Object.assign(p, { air: 1 })), [12, 84]);
    g3.marks.add(q.x, 1.5 + (q.floor || 0), q.z, 40 * q.sc * (r.K.size > 1.2 ? 1.5 : 1) * (r.K.horse ? 1.8 : 1), C.shade, 0.03, 0.015, 0.05, 0.55, 0, 0, 20 * q.sc * (r.K.size > 1.2 ? 1.5 : 1));
  }
  /* bits: paper, sparks */
  bit(o) { o.t = 0; this.P.push(o); if (this.P.length > 400) this.P.shift(); }
  /* rect: [x, y, w, h] on the 720-high screen, or nothing for all of it. o: {mask: [[x, y] x 3] in that rectangle, -1..1, keep: do not wipe what is there} */
  draw(dt, rect, o) {
    const w = this.stage ? L.World3.get(this.stage) : studio(this), k = g3.W / L.ui.w, r = rect ? [Math.round(rect[0] * k), Math.round(g3.H - (rect[1] + rect[3]) * k), Math.round(rect[2] * k), Math.round(rect[3] * k)] : null, asp = r ? r[2] / r[3] : g3.W / g3.H, c = this.cam, half = this.D * Math.tan(this.fov / 2) * asp; this.t += dt; const t = this.t;
    c.fov = this.fov; c.t = [this.x, this.y, this.z]; c.e = [this.x + sin(this.yaw) * cos(this.pt) * this.D, this.y + sin(this.pt) * this.D, this.z + cos(this.yaw) * cos(this.pt) * this.D]; if (this.stage) w.set({ rising: !!this.rising, bell: false, gate: { hp: 1, flash: 0 }, push: null, reach: half * 1.5 + 300, flashAll: 0 });
    const F = g3.begin(c, w.day, [this.x, 0, 20, Math.min(760, Math.max(this.stage ? 420 : 200, half + 60))], r); if (o) Object.assign(F, o); if (w.lights) w.lights(c, dt); if (this.warm) g3.lamp(this.x + 90, 130, 210, 420, [0.62 * this.warm, 0.55 * this.warm, 0.42 * this.warm]);
    for (const q of this.cast) this.actor(q, dt); V3.ribbons.call(this); if (this.amb) g3.air(this, this.amb, this.x, t, dt, c, asp, this.stage && A.scene(this.stage).th.night ? 0.62 : 1);
    for (let i = this.P.length - 1; i >= 0; i--) { const p = this.P[i]; p.t += dt; if (p.t >= p.l) { this.P[i] = this.P[this.P.length - 1]; this.P.pop(); continue; } p.vy -= (p.g || 0) * dt; const q = Math.max(0, 1 - (p.drag || 0) * dt); p.vx *= q; p.vy *= q; p.vz *= q; p.x += (p.vx + (p.sway ? sin(t * 3 + p.p) * p.sway : 0)) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += (p.vr || 0) * dt; if (p.y < 2 && !p.air) { p.y = 2; p.vy = 0; p.vr = 0; } g3.fx.add(p.x, p.y, p.z, p.r, p.cell, p.c[0], p.c[1], p.c[2], (p.a || 1) * Math.min(1, (1 - p.t / p.l) * 3), p.add || 0, p.rot); }
    if (this.more) this.more(F, dt); g3.end(w);
  }
}
L.Set3 = Set3;

/* a plain room for one model: a painted backdrop, a round floor and soft light */
let ROOMS = {}; function room(col) { if (ROOMS[col]) return ROOMS[col]; const n = 256, c = A.canvas(n, n), x = c.getContext('2d'), g = x.createRadialGradient(n / 2, n * 0.46, 10, n / 2, n * 0.5, n * 0.72); g.addColorStop(0, A.lit(col, 0.5)); g.addColorStop(0.5, col); g.addColorStop(1, A.dim(col, 0.62)); x.fillStyle = g; x.fillRect(0, 0, n, n); x.globalAlpha = 0.13; x.fillStyle = '#fff'; for (let i = 0; i < 12; i++) { const a = i * PI / 6 + 0.1; x.beginPath(); x.moveTo(n / 2, n * 0.46); x.arc(n / 2, n * 0.46, n, a, a + PI / 12); x.fill(); } return ROOMS[col] = g3.tex(c, { lod: 2 }); }
const ROOMDAY = { sun: [0.34, 0.66, 0.70], sunC: [1.12, 1.03, 0.88], sky: [0.56, 0.58, 0.74], gnd: [0.40, 0.32, 0.40], rim: [0.9, 1.0, 1.3], fogC: [0, 0, 0], fog: [9000, 0, 0], k: 1 };
const studio = s => ({ day: ROOMDAY, solid() {}, back(F) { const gl = g3.gl, p = g3.prog('plane'), u = g3.common(p), c = F.cam, w = s.D * 4; if (!s.pv) { s.pv = gl.createVertexArray(); gl.bindVertexArray(s.pv); gl.bindBuffer(gl.ARRAY_BUFFER, g3.unitQuad()); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); } gl.bindVertexArray(s.pv); gl.uniform4f(u.uMul, 1, 1, 1, 1); gl.uniform4f(u.uAdd, 1, 1, 1, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, room(s.col || '#3a5a9a')); const h = 2 * (s.D + 400) * Math.tan(s.fov / 2) * 1.4, W = h * Math.max(1, (F.rect ? F.rect[2] / F.rect[3] : 1)); gl.uniform4f(u.uR, c.t[0] - W / 2, c.t[1] - h * 0.56, W, h); gl.uniform4f(u.uUV, 0, 0, 1, 1); gl.uniform1f(u.uZ, c.t[2] - 400); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } });

/* ---------- the model on a card ---------- */
/* card.draw(...) paints it into a window of the flat picture: the window is wiped clear, and the 3D picture lies underneath. Says false until it can. */
class Card3 {
  constructor() { this.key = ''; this.set = null; this.spin = 0; }
  /* who: id and look of a fighter, or {piece: name in the weapon pack} */
  want(id, opt, col, blade) { const key = id + JSON.stringify([opt, blade]) + col; if (key === this.key) return; this.key = key; if (!L.use3()) { this.set = null; return; } const s = this.set = new Set3(null, { col, fov: 0.5, pt: 0.10 }), it = opt && opt.piece; this.id = id; if (it) { s.ready = false; g3.need(['w']).then(() => { s.ready = true; }).catch(() => { this.set = null; }); s.piece = it; s.D = opt.D || 350; s.y = 0; s.more = (F, dt) => { const a = s.t; const dart = opt.dart, up = (opt.y || 0) + sin(a * 1.6) * 4, turn = dart ? -0.5 + sin(a * 0.7) * 0.3 + this.spin : a * 0.9 + this.spin, q = g3.rigid('w', it, dart ? -14 : 0, up, 0, turn, opt.lean || 0.5, 0, opt.blade ? 1.5 * opt.blade.size : 1.5, { ink: 1.6 }), put = p => s.bit(Object.assign(p, { air: 1 }));
      if (q && opt.blade) { const B = q.B; L.blaze3({ point: (b, x, y, z) => [B[0] * x + B[1] * y + B[2] * z + B[3], B[4] * x + B[5] * y + B[6] * z + B[7], B[8] * x + B[9] * y + B[10] * z + B[11]] }, opt.blade, a, dt, put, [12, 84]); }
      if (dart) { const x = -6, y = up, z = 26; g3.rigid('w', opt.arrow || 'arrow', x, y, z, 0, 0, 0, 1.55 + 0.05 * (dart.s || 0), { ink: 1.5 }); if (dart.shine) { g3.fx.add(x + 40, y, z + 4, 30, C.star, 0.8, 0.95, 1, 0.7 + 0.3 * sin(a * 5), 1, a * 2); } g3.strips.add([[x - 58, y, z - 2, x - 58, y, z - 2], [x + 10, y - Math.min(14, dart.w), z - 2, x + 10, y + Math.min(14, dart.w), z - 2]], dart.c, 0.7); L.flare3(Object.assign({}, dart, { ball: dart.ball ? 0.62 + 0.3 * dart.ball : 0 }), x + 40, y, z + 4, 1, 0, a, dt, put); } g3.fx.add(0, 0, -60, 190, C.glow, 1, 0.9, 0.6, 0.35, 1, 0); if (rnd() < dt * 5) s.bit({ x: (rnd() - 0.5) * 150, y: (rnd() - 0.5) * 190, z: 40, vx: 0, vy: 6, vz: 0, l: 0.7, r: 12 + rnd() * 9, cell: C.star, c: [1, 0.95, 0.75], add: 1, rot: 0, air: 1 }); }; return; }
    const size = A.tall(id, 1), big = L.D.EN[id] && L.D.EN[id].big, sc = 1; s.load([[id, opt]]); const q = s.add({ id, opt, sc, fine: 1, t0: 0, blade }); this.q = q; s.D = Math.max(300, size * 2.38) * (/^(lancer|rider|cart|spid|grider)$/.test(id) ? 1.25 : 1); s.y = size * 0.47; s.next = 1.6; }
  draw(c, x, y, w, h, dt) {
    const s = this.set; if (!s || !(s.stage || s.ready)) return false; L.peek3 = L.ui.t; if (!L.deepOn) return false; const q = this.q; if (q && !s.piece) { q.yaw = -0.62 + sin(s.t * 0.55) * 0.5 + this.spin; s.next -= dt; if (s.next < 0) { s.next = 3.4; if (this.id === 'hero') { s.cut(q); q.play.more = q.play.auto = 1; } else s.blow(q); } }
    this.spin = Math.max(0, this.spin - dt * 9); s.draw(dt, [x, y, w, h]); c.save(); L.ui.rr(c, x, y, w, h, 18); c.clip(); c.clearRect(x - 2, y - 2, w + 4, h + 4); c.restore(); return true;
  }
  reset() { this.key = ''; this.set = this.q = null; }
  /* joy: once round, and a cut */
  cheer() { this.spin = PI * 2; const s = this.set; if (s && this.q && !s.piece) { s.next = 0.5; for (let i = 0; i < 30; i++) s.bit({ x: (rnd() - 0.5) * 120, y: 20 + rnd() * 120, z: (rnd() - 0.5) * 80, vx: (rnd() - 0.5) * 160, vy: 60 + rnd() * 160, vz: (rnd() - 0.5) * 100, g: 160, l: 1, r: 7 + rnd() * 9, cell: C.star, c: [1, 0.85, 0.3], add: 0.8, rot: 0, air: 1 }); } }
  tap() { const s = this.set; if (!s || !this.q || s.piece) return; if (this.id === 'hero') s.cut(this.q); else s.blow(this.q); s.next = 3.4; }
}
L.card3 = new Card3(); g3.forget(() => { ROOMS = {}; L.card3.reset(); });
/* bright paper falling, for a won wave */
L.confetti = (s, dt, x, w) => { const K = [[1, 0.25, 0.2], [1, 0.8, 0.15], [0.2, 0.65, 1], [0.35, 0.9, 0.3], [0.85, 0.4, 1]]; for (let i = 0; i < 2; i++) if (rnd() < dt * 26) s.bit({ x: x + (rnd() - 0.5) * w, y: 420, z: -80 + rnd() * 260, vx: 0, vy: -70 - rnd() * 60, vz: 0, l: 5.5, r: 5 + rnd() * 5, cell: C.leaf, c: K[Math.floor(rnd() * 5)], rot: rnd() * 6, vr: (rnd() - 0.5) * 9, sway: 34, p: rnd() * 6 }); };
})(window);
