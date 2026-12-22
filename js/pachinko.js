/* The pachinko machine. The table works on its own (so payouts can be measured), the screen draws it. */
(function (G) {
'use strict';
const L = G.LVZ, D = L.D;
const BW = 560, BH = 648, R = 9;
/* wheel slices: what they give, how wide they are */
const WHEEL = [
  { g: { gems: 1 }, w: 17, col: '#3a9ae0' }, { g: { coins: 1 }, w: 11, col: '#e8a02a' }, { g: { rice: 1 }, w: 8, col: '#d8503a' }, { g: { gems: 3 }, w: 8, col: '#5a4ad0' }, { g: { coins: 3 }, w: 8, col: '#e8a02a' }, { g: { cup: 1 }, w: 8, col: '#3f9a5a' },
  { g: { gems: 1 }, w: 15, col: '#3a9ae0' }, { g: { revives: 1 }, w: 4, col: '#e0304a' }, { g: { coins: 2 }, w: 9, col: '#e8a02a' }, { g: { charm: 1 }, w: 7, col: '#8a4ab8' }, { g: { gems: 10 }, w: 2.6, col: '#f0f4ff' }
];
const TOT = WHEEL.reduce((a, q) => a + q.w, 0);
const CHARMS = ['power', 'luck', 'wealth', 'haste', 'peace'];
class Table {
  constructor(coin) {
    this.coin = coin || 10; this.balls = []; this.ev = []; this.t = 0; this.spin = null; this.queue = []; this.ang = 0; this.last = 0; this.won = [];
    const p = this.pins = [], cx = BW / 2;
    this.flowers = [{ x: 96, y: 318, v: 1 }, { x: BW - 96, y: 318, v: 1 }, { x: 168, y: 474, v: 2 }, { x: BW - 168, y: 474, v: 2 }, { x: cx, y: 556, v: 3 }];
    this.hub = { x: cx, y: 232, r: 84 }; this.cup = { x: cx, y: 388, w: 21 };
    this.mills = [{ x: 140, y: 214, r: 17, a: 0, s: 0 }, { x: BW - 140, y: 214, r: 17, a: 1, s: 0 }, { x: 104, y: 420, r: 15, a: 0, s: 0 }, { x: BW - 104, y: 420, r: 15, a: 0, s: 0 }];
    const free = (x, y) => Math.hypot(x - cx, y - this.hub.y) > 112 && !this.flowers.some(f => Math.abs(x - f.x) < 34 && y > f.y - 34 && y < f.y + 30) && !this.mills.some(m => Math.hypot(x - m.x, y - m.y) < 44) && !(Math.abs(x - cx) < 38 && y > 322 && y < 420);
    for (let r = 0; r < 12; r++) { const y = 104 + r * 40, n = 12; for (let i = 0; i <= n; i++) { const x = 34 + i * 41 + (r % 2 ? 20.5 : 0); if (x > BW - 30) continue; const dx = x - cx, top = 262 * 262 - dx * dx; if (y < 240 && (240 - y) * (240 - y) > top - 2600) continue; if (free(x, y)) p.push({ x, y }); } }
    /* guide pins: a loose funnel over the centre cup, a pair over each flower */
    for (const q of [[-52, 344], [52, 344], [-39, 362], [39, 362], [-27, 380], [27, 380]]) p.push({ x: cx + q[0], y: q[1], k: 1 });
    for (const f of this.flowers) for (const s of [-1, 1]) { p.push({ x: f.x + s * 21, y: f.y - 13, k: 1 }); }
  }
  mult() { const n = this.balls.length; return n >= 13 ? 5 : n >= 9 ? 4 : n >= 6 ? 3 : n >= 3 ? 2 : 1; }
  launch(pw) { const s = 170 + pw * 690 + (Math.random() - 0.5) * 34; this.balls.push({ x: 62, y: 118, vx: s, vy: -Math.min(150, s * 0.22) - 40, r: 0, c: Math.floor(Math.random() * 4), hit: 0, age: 0 }); this.ev.push({ t: 'launch' }); this.last = this.t; }
  step(dt) { const n = Math.max(1, Math.round(dt * 240)); for (let i = 0; i < n; i++) this.sub(dt / n); this.wheel(dt); }
  sub(dt) {
    this.t += dt; for (const m of this.mills) { m.a += m.s * dt; m.s *= 1 - dt * 0.7; } const cx = BW / 2;
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i]; b.age += dt; b.vy += 860 * dt; b.vx *= 1 - dt * 0.12; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vx * dt / R; if (b.hit > 0) b.hit -= dt;
      const bump = (x, y, r, e, k) => { const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy), m = r + R; if (d >= m || d === 0) return false; const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = x + nx * m; b.y = y + ny * m; if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; b.vx += (Math.random() - 0.5) * 26; if (vn < -60 && b.hit <= 0) { b.hit = 0.05; this.ev.push({ t: k || 'pin', x, y, v: -vn }); } } return true; };
      for (const p of this.pins) { if (Math.abs(p.x - b.x) > 16 || Math.abs(p.y - b.y) > 16) continue; if (bump(p.x, p.y, 4, 0.5)) p.t = 0.18; }
      bump(this.hub.x, this.hub.y, this.hub.r, 0.42, 'hub');
      for (const m of this.mills) if (bump(m.x, m.y, m.r, 0.62, 'mill')) { m.s = Math.max(-16, Math.min(16, m.s + b.vx * 0.06)); b.vx += m.s * 6; }
      /* walls: an arch on top, straight sides below */
      if (b.y < 240) { const dx = b.x - cx, dy = b.y - 240, d = Math.hypot(dx, dy); if (d > 266 - R) { const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = cx + nx * (266 - R); b.y = 240 + ny * (266 - R); if (vn > 0) { b.vx -= 1.3 * vn * nx; b.vy -= 1.3 * vn * ny; } } }
      else { if (b.x < 14 + R) { b.x = 14 + R; b.vx = Math.abs(b.vx) * 0.5; } if (b.x > BW - 14 - R) { b.x = BW - 14 - R; b.vx = -Math.abs(b.vx) * 0.5; } }
      if (b.y > this.cup.y && b.y < this.cup.y + 14 && Math.abs(b.x - this.cup.x) < this.cup.w && b.vy > 0) { const m = this.mult(); this.balls.splice(i, 1); this.queue.push(m); this.ev.push({ t: 'cup', x: this.cup.x, y: this.cup.y, m }); continue; }
      let took = false; for (const f of this.flowers) if (b.vy > 0 && Math.abs(b.x - f.x) < 15 && b.y > f.y - 8 && b.y < f.y + 8) { const m = this.mult(), v = this.coin * f.v * m; this.balls.splice(i, 1); f.t = 0.5; this.ev.push({ t: 'flower', x: f.x, y: f.y, v, m }); took = true; break; } if (took) continue;
      if (b.y > BH + 20 || b.age > 25) { this.balls.splice(i, 1); this.ev.push({ t: 'out' }); }
    }
    for (let i = 0; i < this.balls.length; i++) for (let j = i + 1; j < this.balls.length; j++) { const a = this.balls[i], b = this.balls[j], dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > 18 || Math.abs(dy) > 18) continue; const d = Math.hypot(dx, dy); if (d >= R * 2 || d === 0) continue; const nx = dx / d, ny = dy / d, o = (R * 2 - d) / 2, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; if (v < 0) { a.vx += v * nx * 0.8; a.vy += v * ny * 0.8; b.vx -= v * nx * 0.8; b.vy -= v * ny * 0.8; } }
    for (const p of this.pins) if (p.t > 0) p.t -= dt; for (const f of this.flowers) if (f.t > 0) f.t -= dt;
  }
  wheel(dt) {
    if (!this.spin && this.queue.length) { const m = this.queue.shift(); let r = Math.random() * TOT, i = 0; while (r > WHEEL[i].w) { r -= WHEEL[i].w; i++; } let a0 = 0; for (let k = 0; k < i; k++) a0 += WHEEL[k].w; const mid = (a0 + WHEEL[i].w * (0.2 + Math.random() * 0.6)) / TOT * Math.PI * 2, goal = -Math.PI / 2 - mid, turns = Math.PI * 2, from = this.ang % turns; let to = goal; while (to < from + turns * 3) to += turns; this.spin = { i, m, t: 0, d: this.queue.length > 2 ? 1 : 1.9, from, to, tick: 0 }; }
    const s = this.spin; if (!s) return; s.t += dt; const p = Math.min(1, s.t / s.d), e = 1 - Math.pow(1 - p, 3); this.ang = s.from + (s.to - s.from) * e; const k = Math.floor(this.ang * 11 / 6.283); if (k !== s.tick && p < 0.97) { s.tick = k; this.ev.push({ t: 'wheel' }); }
    if (p >= 1 && !s.done) { s.done = 1; const g = Object.assign({}, WHEEL[s.i].g), out = {}; for (const q in g) { if (q === 'coins') out.coins = Math.round(this.coin * 10 * g[q]) * s.m; else if (q === 'charm') out[L.pick(CHARMS)] = 1; else if (q === 'gems') out.gems = g[q] * s.m; else out[q] = Math.min(3, s.m); } this.ev.push({ t: 'prize', g: out, m: s.m, i: s.i }); } if (s.t > s.d + 0.55) this.spin = null;
  }
}
L.Pachi = Table; L.WHEEL = WHEEL;
if (!L.ui) return;

/* ---------- the screen ---------- */
const A = L.A, ui = L.ui, C = ui.C, T = A.text, INK = A.INK, PI = Math.PI; let tb = null, board = null, wheelC = null, pull = 0, held = false, lastP = 0.55, y0 = 0, pops = [], log = [], got = { coins: 0, gems: 0 }, msg = 0;
const PK = n => A.piece('ui/pk', n), put = (c, n, x, y, k, r) => { const q = PK(n); if (q.none) return; c.save(); c.translate(x, y); if (r) c.rotate(r); if (k !== undefined && k !== 1) c.scale(k, k); A.put(c, q); c.restore(); };
/* where the lamps sit on the frame of the machine */
const LAMPS = []; for (let i = 7; i >= 0; i--) LAMPS.push([280 - 298, 262 + i * 52]); for (let i = 17; i > 0; i--) { const a = i * PI / 18; LAMPS.push([280 + Math.cos(a) * 298, 240 - Math.sin(a) * 298]); } for (let i = 0; i < 8; i++) LAMPS.push([280 + 298, 262 + i * 52]);
/* the board with every pin on it is put together once; the wheel too */
function mkBoard() {
  const S = Math.min(1.5, Math.max(1.1, A.RES * 0.85)), cv = A.canvas(640 * S, 776 * S), c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.scale(S, S); c.translate(40, 84); put(c, 'board', 0, 0);
  c.save(); c.beginPath(); c.moveTo(12, 652); c.lineTo(12, 240); c.arc(280, 240, 268, PI, 0); c.lineTo(548, 652); c.clip(); const g = c.createLinearGradient(0, 300, 0, 652); g.addColorStop(0, 'rgba(8,18,50,.08)'); g.addColorStop(1, 'rgba(8,18,50,.42)'); c.fillStyle = g; c.fillRect(0, -40, 560, 700); c.restore();
  for (const q of tb.pins) { c.fillStyle = 'rgba(4,8,30,.4)'; c.beginPath(); c.ellipse(q.x + 3, q.y + 5, 5.4, 4.6, 0, 0, 7); c.fill(); put(c, q.k ? 'pin1' : 'pin', q.x, q.y); } board = { cv, S };
  const N = 190, w = wheelC = A.canvas(N * 2, N * 2), k = w.getContext('2d'); k.imageSmoothingQuality = 'high'; k.translate(N, N); k.scale(N / 80, N / 80); let a = 0; for (const q of WHEEL) { const b = a + q.w / TOT * PI * 2, gr = k.createRadialGradient(0, 0, 8, 0, 0, 79); gr.addColorStop(0, A.lit(q.col, 0.36)); gr.addColorStop(0.6, q.col); gr.addColorStop(1, A.dim(q.col, 0.34)); k.beginPath(); k.moveTo(0, 0); k.arc(0, 0, 79, a, b); k.closePath(); k.fillStyle = gr; k.fill(); k.strokeStyle = '#5a2a12'; k.lineWidth = 3.4; k.stroke(); k.strokeStyle = '#ffd86a'; k.lineWidth = 1.5; k.stroke(); a = b; }
  a = 0; for (const q of WHEEL) { const b = a + q.w / TOT * PI * 2; k.save(); k.rotate((a + b) / 2); k.translate(57, 0); k.rotate(PI / 2); const id = Object.keys(q.g)[0], big = q.g.gems === 10 || q.g.coins === 3; A.icon(k, id === 'coins' ? 'coin' : id === 'gems' ? 'gem' : id === 'charm' ? 'power' : id, 0, 0, big ? 32 : q.w < 5 ? 19 : 26); if (id === 'gems' && q.g.gems > 1) T(k, String(q.g.gems), 0, 11, { f: 'comic', size: 15, ol: 2.4 }); k.restore(); a = b; }
}
const sound = (k, o) => L.sound && L.sound.play(k, o);
L.screens.pachinko = {
  art() { return ['ui/pk'].concat(A.stageArt('night', false)); },
  enter() { const w = Math.min(D.MAXWAVE.classic, L.save.classic.wave); tb = new Table(2 + Math.floor(w / 5)); board = null; pops = []; log = []; got = { coins: 0, gems: 0 }; L.sound.music('pachinko'); }, leave() { if (tb) while (tb.balls.length || tb.queue.length || tb.spin) { tb.step(1 / 30); this.events(true); } L.store(true); },
  shoot(p) { if (L.save.balls < 1) { sound('no'); if (ui.t - msg > 2) { msg = ui.t; ui.toast('Out of balls', 'balls', 'Waves pay balls. The shop sells 50 for 20 gems.'); } return; } if (tb.balls.length > 34) return; L.save.balls--; L.bump('balls1000'); lastP = p; tb.launch(p); },
  events(quiet) { for (const e of tb.ev) { if (e.t === 'pin' || e.t === 'mill' || e.t === 'hub') { if (!quiet) sound('pin'); } else if (e.t === 'launch') sound('launch'); else if (e.t === 'wheel') { if (!quiet) sound('wheel'); } else if (e.t === 'flower') { L.save.coins += e.v; got.coins += e.v; pops.push({ x: e.x, y: e.y - 20, s: '+' + L.fmt(e.v), t: 0, c: '#ffe06a' }); if (!quiet) sound('coin'); } else if (e.t === 'cup') { pops.push({ x: e.x, y: e.y - 6, s: e.m > 1 ? 'SPIN ×' + e.m : 'SPIN!', t: 0, c: '#ffffff', big: 1 }); if (!quiet) sound('pocket'); } else if (e.t === 'prize') { const r = L.give(e.g, L.mode()); r.forEach(q => { if (q[0] === 'gems') got.gems += q[1]; if (q[0] === 'coins') got.coins += q[1]; log.unshift({ it: q, t: 0 }); if (log.length > 6) log.pop(); }); if (!quiet) sound(e.g.gems >= 3 || e.g.revives ? 'jackpot' : 'gem'); } } tb.ev.length = 0; },
  draw(c, dt) {
    if (!board) mkBoard(); tb.step(Math.min(dt, 0.05)); this.events(); const w = ui.w, Z = 0.925, bx = w / 2 - BW * Z / 2, by = 64, t = ui.t; const bg = L.bgOf('night', false, 1240); c.drawImage(bg, (w - 1760) / 2 + Math.sin(t * 0.1) * 10, -36, 1760, 792); c.fillStyle = 'rgba(26,8,34,.5)'; c.fillRect(0, 0, w, 720); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; A.halo(c, w / 2, 340, 620, '#c8483a'); c.translate(w / 2, 340); c.globalAlpha = 0.05; c.fillStyle = '#ffe06a'; for (let i = 0; i < 14; i++) { const a = i * PI / 7 + t * 0.06; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 1100, a, a + 0.22); c.fill(); } c.restore();
    c.save(); c.translate(bx, by); c.scale(Z, Z); c.fillStyle = 'rgba(8,2,14,.5)'; c.beginPath(); c.ellipse(280, 700, 350, 26, 0, 0, 7); c.fill(); c.drawImage(board.cv, -40, -84, 640, 776);
    /* lamps chase each other round the frame, faster while the wheel turns */
    c.save(); c.globalCompositeOperation = 'lighter'; const run = t * (tb.spin ? 16 : 5); LAMPS.forEach((q, i) => { const k = 0.5 + 0.5 * Math.sin(i * 0.9 - run); c.globalAlpha = 0.16 + 0.74 * k * k; A.halo(c, q[0], q[1], 25, '#ffd070'); }); c.restore();
    for (const m of tb.mills) put(c, 'mill', m.x, m.y, m.r / 17, m.a);
    for (const f of tb.flowers) { const k = 1 + Math.max(0, f.t || 0) * 0.7; c.save(); c.translate(f.x, f.y); c.scale(k, k); if (f.t > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = f.t * 1.6; A.halo(c, 0, 0, 60, '#ffe08a'); c.restore(); } put(c, 'cup' + f.v, 0, 0); T(c, L.fmt(tb.coin * f.v), 0, 7, { f: 'comic', size: 16, col: '#ffe9a0' }); c.restore(); }
    const h = tb.hub; c.fillStyle = 'rgba(4,2,20,.45)'; c.beginPath(); c.arc(h.x + 4, h.y + 9, 98, 0, 7); c.fill(); c.save(); c.translate(h.x, h.y); c.rotate(tb.ang); c.drawImage(wheelC, -80, -80, 160, 160); c.restore(); put(c, 'hub', h.x, h.y); if (tb.spin) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.34 + 0.2 * Math.sin(t * 20); A.halo(c, h.x, h.y, 140, '#ffcf5a'); c.restore(); } put(c, 'cap', h.x, h.y); put(c, 'ptr', h.x, h.y - 84, 1.05, tb.spin && !tb.spin.done ? Math.sin(t * 40) * 0.12 : 0);
    const q = tb.cup; put(c, 'spin', q.x, q.y + 8); T(c, 'SPIN', q.x, q.y + 23.5, { f: 'comic', size: 19, ol: 2.6, col: '#fff' });
    for (const b of tb.balls) { c.fillStyle = 'rgba(4,2,20,.4)'; c.beginPath(); c.ellipse(b.x + 4, b.y + 8, R, R * 0.86, 0, 0, 7); c.fill(); put(c, 'ball' + b.c, b.x, b.y); }
    for (let i = pops.length - 1; i >= 0; i--) { const o = pops[i]; o.t += dt; if (o.t > 1) { pops.splice(i, 1); continue; } c.globalAlpha = Math.min(1, (1 - o.t) * 3); T(c, o.s, o.x, o.y - o.t * 46, { f: 'comic', size: o.big ? 40 : 28, ol: 4, col: o.c, sc: L.outBack(Math.min(1, o.t * 5)) }); c.globalAlpha = 1; } c.restore();
    /* left: how it is going */
    const lx = (bx - 30) / 2, m = tb.mult(), lw = Math.min(300, bx - 60); ui.panel(c, lx - lw / 2, 116, lw, 390); T(c, 'Balls on the table', lx, 152, { size: 23, w: 700, col: C.soft, max: lw - 30 }); T(c, String(tb.balls.length), lx, 194, { f: 'comic', size: 56, col: C.text }); T(c, '×' + m, lx, 268, { f: 'comic', size: 78 + Math.sin(ui.t * 8) * (m > 1 ? 3 : 0), ol: 6, g: m > 3 ? ['#fff2a0', '#ff5a1a'] : ['#ffffff', '#ffc93f'] }); T(c, 'everything pays', lx, 318, { size: 22, w: 700, col: C.soft }); for (let i = 1; i <= 5; i++) { const X = lx + (i - 3) * 44, on = m >= i; A.orb(c, X, 356, 20, on ? '#e8602a' : '#8a8088', { ring: on ? '' : 'steel' }); T(c, String(i), X, 358, { f: 'comic', size: 20, ol: 2.4, col: on ? '#fff' : '#d8d0d8' }); } T(c, 'Won so far', lx, 404, { size: 23, w: 700, col: C.soft }); A.icon(c, 'coin', lx - lw * 0.32, 444, 40); T(c, L.fmt(got.coins), lx - lw * 0.32 + 24, 446, { al: 'left', size: 27, w: 800, col: C.text }); A.icon(c, 'gem', lx + lw * 0.14, 444, 40); T(c, L.fmt(got.gems), lx + lw * 0.14 + 24, 446, { al: 'left', size: 27, w: 800, col: C.text });
    log.forEach((q, i) => { q.t += dt; const X = lx - 100 + i * 40; c.globalAlpha = 1 - i * 0.14; L.gift(c, q.it, X, 556, i ? 34 : 34 + 26 * Math.max(0, 1 - q.t * 2)); if (i === 0) T(c, '+' + L.fmt(q.it[1]) + ' ' + L.nameOf(q.it[0], L.mode()), lx, 592, { size: 23, w: 800, ol: 4, col: '#fff2c8', max: bx - 50 }); c.globalAlpha = 1; });
    /* right: balls and the lever */
    const RW = w - bx - BW * Z - 30, rx = w - RW / 2, x = rx; ui.wallet(c, w - 16, 32); ui.money(c, 'balls', L.fmt(L.save.balls), w - 12, 108); if (!held) pull += (0 - pull) * Math.min(1, dt * 16); const top = 246, len = 200, ky = top + pull * len; put(c, 'slot', x, top); for (let i = 0; i <= 8; i++) { c.fillStyle = i / 8 <= pull ? ['#8aff6a', '#c8ff5a', '#ffe04a', '#ffb02a', '#ff5a2a'][Math.floor(i / 2)] : 'rgba(255,255,255,.2)'; { const X = x + 36, Y = top + i * len / 8; ui.rr(c, X, Y - 4, 24, 8, 4); c.fill(); } } const lpY = top + lastP * len; c.fillStyle = '#ffe06a'; c.beginPath(); c.moveTo(x + 64, lpY); c.lineTo(x + 80, lpY - 10); c.lineTo(x + 80, lpY + 10); c.fill(); c.fillStyle = 'rgba(8,2,14,.4)'; c.beginPath(); c.ellipse(x + 3, ky + 9, 40, 38, 0, 0, 7); c.fill(); put(c, 'knob', x, ky, held ? 0.96 : 1); T(c, L.save.balls > 0 ? 'Pull down, let go' : 'No balls left', x, top + len + 82, { size: 23, w: 800, ol: 4, col: '#fff2c8', max: RW - 20 }); T(c, 'Tap to repeat a shot', x, top + len + 110, { size: 20, w: 600, ol: 3, col: '#f0d8d8', max: RW - 20 });
    ui.hit('lever', x - 110, top - 60, 220, len + 130, null, { drag: (px, py, e) => { if (e === 'down') { held = true; y0 = py; this.pd = ui.t; pull = 0; } else if (e === 'move') pull = L.clamp((py - y0) / len, 0, 1); else { held = false; if (pull < 0.06) this.shoot(lastP); else this.shoot(pull); } } });
    if (L.save.balls < 1) ui.btn(c, 'more', x, 610, 210, 62, 'Get balls', () => L.go('shop', { tab: 2 }), { col: 'green', size: 28 }); ui.round(c, 'back', 62, 656, 44, 'back', '#c0392b', () => L.go('shop'), { snd: 'page' }); ui.banner(c, 'PACHINKO', lx, 54, Math.min(280, bx - 120), { size: 36 });
  }, key(k) { if (k === 'Escape') L.go('shop'); if (k === ' ') this.shoot(lastP); }
};
})(typeof window !== 'undefined' ? window : globalThis);
