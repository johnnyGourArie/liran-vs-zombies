/* The pachinko machine. The table works on its own (so payouts can be measured), the screen draws it. */
(function (G) {
'use strict';
const L = G.LVZ, D = L.D;
const BW = 560, BH = 648, R = 9;
/* what a spin can bring, and how likely each is (w) */
const WHEEL = [
  { g: { gems: 1 }, w: 17, col: '#3a9ae0' }, { g: { coins: 1 }, w: 11, col: '#e8a02a' }, { g: { rice: 1 }, w: 8, col: '#d8503a' }, { g: { gems: 3 }, w: 8, col: '#5a4ad0' }, { g: { coins: 3 }, w: 8, col: '#e8a02a' }, { g: { cup: 1 }, w: 8, col: '#3f9a5a' },
  { g: { gems: 1 }, w: 15, col: '#3a9ae0' }, { g: { revives: 1 }, w: 4, col: '#e0304a' }, { g: { coins: 2 }, w: 9, col: '#e8a02a' }, { g: { charm: 1 }, w: 7, col: '#8a4ab8' }, { g: { gems: 10 }, w: 2.6, col: '#f0f4ff' }
];
const TOT = WHEEL.reduce((a, q) => a + q.w, 0);
/* what the reels show for each of those */
const SYMS = ['gem', 'coin', 'rice', 'cup', 'heart', 'power', 'hero'];
const LINES = [['gem', 'gem', '?'], ['coin', 'coin', '?'], ['rice', 'rice', 'rice'], ['gem', 'gem', 'gem'], ['coin', 'coin', 'coin'], ['cup', 'cup', 'cup'], ['gem', 'gem', '?'], ['heart', 'heart', 'heart'], ['coin', 'coin', 'hero'], ['power', 'power', 'power'], ['hero', 'hero', 'hero']];
const CHARMS = ['power', 'luck', 'wealth', 'haste', 'peace'];
/* The table. Balls ride the rail up the left side and run along the arch: a soft pull drops off early, a hard one goes all the way round.
   Zed's open skull in the middle starts the reels; the five hands pay coins. */
const WING = 17, CX = 280, ZED = { x: CX, y: 186, r: 45, rim: 140, w: 20 };
/* how far outside the playing field a point is: an arch, straight sides, a curved floor down to the drain */
const ell = (x, y, a, b) => { const k0 = Math.hypot(x / a, y / b), k1 = Math.hypot(x / a / a, y / b / b); return k1 < 1e-6 ? -Math.min(a, b) : k0 * (k0 - 1) / k1; };
const field = (x, y) => { const u = Math.abs(x - CX); return y < 240 ? Math.hypot(u, y - 240) - 266 : y < 452 ? u - 266 : u < 44 ? y - 640 : ell(u - 44, y - 452, 222, 188); };
class Table {
  constructor(coin) {
    this.coin = coin || 10; this.balls = []; this.ev = []; this.t = 0; this.spin = null; this.queue = []; this.last = 0; this.won = []; this.ride = []; this.gulp = [];
    this.cups = [{ x: 92, y: 404, v: 1, w: 19 }, { x: BW - 92, y: 404, v: 1, w: 19 }, { x: 178, y: 478, v: 2, w: 20 }, { x: BW - 178, y: 478, v: 2, w: 20 }, { x: CX, y: 534, v: 3, w: 25 }];
    this.mills = [{ x: 112, y: 262, r: 25, k: 1, a: 0, s: 0 }, { x: BW - 112, y: 262, r: 25, k: 1, a: 0.4, s: 0 }, { x: 62, y: 332, r: 17, a: 0, s: 0 }, { x: BW - 62, y: 332, r: 17, a: 0, s: 0 }];
    /* solid edges of Zed and his machine: eaves, sides, underside */
    this.bars = [[238, 196, 164, 233], [322, 196, 396, 233], [164, 240, 164, 322], [396, 240, 396, 322], [172, 332, 388, 332]];
    this.stop = [534, 112, 508, 146]; this.bars.push(this.stop); this.wings = [-1, 1].map(s => [CX + s * WING, 124, CX + s * (WING + 24), 150]); this.bars.push(...this.wings);      /* the rubber stop that sends hard shots back into play */
    const P = this.pins = [], ok = (x, y) => field(x, y) < -31 && Math.hypot(x - 515, y - 132) > 46 && Math.hypot(x - ZED.x, y - ZED.y) > 62 && !(x > 138 && x < 422 && y > 176 && y < 360) && !this.mills.some(m => Math.hypot(x - m.x, y - m.y) < m.r + 26) && !this.cups.some(q => Math.abs(x - q.x) < 36 && y > q.y - 34 && y < q.y + 56) && !P.some(q => Math.hypot(q.x - x, q.y - y) < 30);
    const add = (x, y, k) => { if (ok(x, y)) P.push({ x, y, k }); };
    /* a halo of pins around his head */
    [94, 134, 174, 214].forEach((r, j) => { const n = Math.round(r * 2.9 / 43); for (let i = 0; i <= n; i++) { const a = Math.PI - 0.1 - (i + (j % 2 ? 0.5 : 0)) * (Math.PI - 0.2) / n; if (a > 0) add(CX + Math.cos(a) * r, ZED.y - Math.sin(a) * r, j === 0 ? 1 : 0); } });
    /* rows that sag towards the middle, over the hands */
    for (let r = 0; r < 7; r++) for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const u = (i + (r % 2 ? 0.5 : 0)) * 43; if (!u && s > 0) continue; add(CX + s * u, 384 + r * 40 - u * 0.2, 0); }
    /* a pair of red pins at the wrists of every hand */
    for (const q of this.cups) for (const s of [-1, 1]) P.push({ x: q.x + s * (q.w + 10), y: q.y - 20, k: 1 });
  }
  mult() { const n = this.balls.length + this.ride.length; return n >= 13 ? 5 : n >= 9 ? 4 : n >= 6 ? 3 : n >= 3 ? 2 : 1; }
  launch(pw) { this.ride.push({ t: 0, v: 425 + pw * 330 + (Math.random() - 0.5) * 60 }); this.ev.push({ t: 'launch' }); this.last = this.t; }
  step(dt) {
    for (let i = this.ride.length - 1; i >= 0; i--) { const q = this.ride[i]; q.t += dt * (2.6 + q.v / 260); if (q.t >= 1) { this.ride.splice(i, 1); const a = Math.PI + 0.44; this.balls.push({ x: CX + Math.cos(a) * 254, y: 240 + Math.sin(a) * 254, vx: -Math.sin(a) * q.v, vy: Math.cos(a) * q.v, r: 0, hit: 0, age: 0, slow: 0 }); } }
    for (let i = this.gulp.length - 1; i >= 0; i--) if ((this.gulp[i].t += dt) > 0.3) this.gulp.splice(i, 1);
    const n = Math.max(1, Math.round(dt * 240)); for (let i = 0; i < n; i++) this.sub(dt / n); this.wheel(dt);
  }
  sub(dt) {
    this.t += dt; for (const m of this.mills) { m.a += m.s * dt; m.s *= 1 - dt * 0.6; }
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i]; b.age += dt; b.vy += 860 * dt; b.vx *= 1 - dt * 0.1; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vx * dt / R; if (b.hit > 0) b.hit -= dt;
      const bump = (x, y, r, e, k) => { const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy), m = r + R; if (d >= m || d === 0) return false; const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = x + nx * m; b.y = y + ny * m; if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; b.vx += (Math.random() - 0.5) * 26; if (vn < -60 && b.hit <= 0) { b.hit = 0.05; this.ev.push({ t: k || 'pin', x, y, v: -vn }); } } return true; };
      /* into the skull */
      if (b.y > ZED.rim - 12 && b.y < ZED.rim + 14 && Math.abs(b.x - ZED.x) < ZED.w && b.vy > 0) { const m = this.mult(); this.balls.splice(i, 1); this.queue.push(m); this.gulp.push({ x: b.x, t: 0 }); this.ev.push({ t: 'cup', x: ZED.x, y: ZED.rim, m }); continue; }
      for (const p of this.pins) { if (Math.abs(p.x - b.x) > 16 || Math.abs(p.y - b.y) > 16) continue; if (bump(p.x, p.y, 4.4, 0.5)) p.t = 0.18; }
      bump(ZED.x, ZED.y, ZED.r, 0.4, 'zed');
      for (const q of this.bars) { const ax = q[2] - q[0], ay = q[3] - q[1], u = Math.max(0, Math.min(1, ((b.x - q[0]) * ax + (b.y - q[1]) * ay) / (ax * ax + ay * ay))), x = q[0] + ax * u, y = q[1] + ay * u; if (Math.abs(b.x - x) < 18 && Math.abs(b.y - y) < 18) bump(x, y, 7, 0.35, 'hub'); }
      for (const m of this.mills) if (bump(m.x, m.y, m.r, 0.62, 'mill')) { m.s = Math.max(-18, Math.min(18, m.s + b.vx * 0.07)); b.vx += m.s * 6; }
      /* the edge of the field */
      const d = field(b.x, b.y) + R; if (d > 0) { const e = 0.5; let nx = field(b.x + e, b.y) - field(b.x - e, b.y), ny = field(b.x, b.y + e) - field(b.x, b.y - e); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
        if (b.y > 612 && Math.abs(b.x - CX) < 74) { this.balls.splice(i, 1); this.ev.push({ t: 'out', x: b.x }); continue; }
        const vn = b.vx * nx + b.vy * ny; b.x -= nx * d; b.y -= ny * d; if (vn > 0) { const k = b.y < 240 ? 1.05 : 1.4; b.vx -= k * vn * nx; b.vy -= k * vn * ny; } }
      let took = false; for (const f of this.cups) if (b.vy > 0 && Math.abs(b.x - f.x) < f.w && b.y > f.y - 12 && b.y < f.y + 6) { const m = this.mult(), v = this.coin * f.v * m; this.balls.splice(i, 1); f.t = 0.5; this.ev.push({ t: 'flower', x: f.x, y: f.y, v, m }); took = true; break; } if (took) continue;
      /* a ball that has come to rest gets a nudge */
      if (Math.abs(b.vx) + Math.abs(b.vy) < 24) { if ((b.slow += dt) > 0.35) { b.slow = 0; b.vx += (Math.random() - 0.5) * 220; b.vy -= 90; } } else b.slow = 0;
      if (b.y > BH + 30 || b.age > 25) { this.balls.splice(i, 1); this.ev.push({ t: b.age > 25 ? 'stuck' : 'out', x: b.x }); }
    }
    for (let i = 0; i < this.balls.length; i++) for (let j = i + 1; j < this.balls.length; j++) { const a = this.balls[i], b = this.balls[j], dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > 18 || Math.abs(dy) > 18) continue; const d = Math.hypot(dx, dy); if (d >= R * 2 || d === 0) continue; const nx = dx / d, ny = dy / d, o = (R * 2 - d) / 2, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; if (v < 0) { a.vx += v * nx * 0.8; a.vy += v * ny * 0.8; b.vx -= v * nx * 0.8; b.vy -= v * ny * 0.8; } }
    for (const p of this.pins) if (p.t > 0) p.t -= dt; for (const f of this.cups) if (f.t > 0) f.t -= dt;
  }
  /* Three reels. Every spin wins something: a pair is a small prize, three alike a bigger one, Liran is wild and doubles, three Lirans are the jackpot. */
  wheel(dt) {
    if (!this.spin && this.queue.length) { const m = this.queue.shift(); let r = Math.random() * TOT, i = 0; while (r > WHEEL[i].w) { r -= WHEEL[i].w; i++; } const L3 = LINES[i].slice(); if (L3[2] === '?') { const o = SYMS.filter(k => k !== L3[0] && k !== 'hero'); L3[2] = o[Math.floor(Math.random() * o.length)]; if (Math.random() < 0.5) { L3[2] = L3[1]; L3[1] = o[Math.floor(Math.random() * o.length)]; if (Math.random() < 0.5) { const q = L3[0]; L3[0] = L3[1]; L3[1] = q; } } }
      const fast = this.queue.length > 2, tease = L3[0] === L3[1] && LINES[i][2] !== '?' && !fast; this.spin = { i, m, t: 0, line: L3, stop: fast ? [0.45, 0.65, 0.85] : [0.7, 1.15, tease ? 2.3 : 1.6], n: 0, tease }; this.spin.d = this.spin.stop[2]; }
    const s = this.spin; if (!s) return; s.t += dt; while (s.n < 3 && s.t >= s.stop[s.n]) { this.ev.push({ t: 'reel', n: s.n }); s.n++; } if (s.n < 3 && Math.floor(s.t * 14) !== s.tick) { s.tick = Math.floor(s.t * 14); this.ev.push({ t: 'wheel' }); }
    if (s.n === 3 && !s.done) { s.done = 1; const g = Object.assign({}, WHEEL[s.i].g), out = {}; for (const q in g) { if (q === 'coins') out.coins = Math.round(this.coin * 10 * g[q]) * s.m; else if (q === 'charm') out[L.pick(CHARMS)] = 1; else if (q === 'gems') out.gems = g[q] * s.m; else out[q] = Math.min(3, s.m); } this.ev.push({ t: 'prize', g: out, m: s.m, i: s.i }); } if (s.t > s.d + 0.7) this.spin = null;
  }
}
L.Pachi = Table; L.WHEEL = WHEEL; L.pachiField = field;
if (!L.ui) return;

/* ---------- the screen ---------- */
const A = L.A, ui = L.ui, C = ui.C, T = A.text, INK = A.INK, PI = Math.PI; let tb = null, board = null, pull = 0, held = false, lastP = 0.5, y0 = 0, pops = [], log = [], coins = [], got = { coins: 0, gems: 0 }, msg = 0, line = ['hero', 'hero', 'hero'], party = 0, shock = 0, idle = 0, snap = 0;
const PK = n => A.piece('ui/pk', n), put = (c, n, x, y, k, r) => { const q = PK(n); if (q.none) return; c.save(); c.translate(x, y); if (r) c.rotate(r); if (k !== undefined && k !== 1) c.scale(k, k); A.put(c, q); c.restore(); };
/* where the lamps sit on the frame of the machine, left foot to right foot */
const LAMPS = []; for (let i = 8; i >= 0; i--) LAMPS.push([CX - 317, 262 + i * 50]); for (let i = 19; i > 0; i--) { const a = i * PI / 20, x = CX + Math.cos(a) * 317, y = 240 - Math.sin(a) * 317; if (Math.abs(x - CX) > 190) LAMPS.push([x, y]); } for (let i = 0; i < 9; i++) LAMPS.push([CX + 317, 262 + i * 50]);
/* the board with every pin on it is put together once */
function mkBoard() {
  const S = Math.min(1.5, Math.max(1.1, A.RES * 0.85)), cv = A.canvas(692 * S, 844 * S), c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.scale(S, S); c.translate(66, 116); put(c, 'board', 0, 0);
  for (const q of tb.pins) { c.fillStyle = 'rgba(4,8,30,.42)'; c.beginPath(); c.ellipse(q.x + 3, q.y + 5, 5.4, 4.6, 0, 0, 7); c.fill(); put(c, q.k ? 'pin1' : 'pin', q.x, q.y); }
  rod(c, tb.stop, 8, '#c8242e', '#ff7a6a'); board = { cv, S };
}
function rod(c, q, w, col, hi) { c.lineCap = 'round'; for (const p of [['rgba(4,6,26,.4)', w * 2 + 3, 3, 5], [INK, w * 2 + 3, 0, 0], [col, w * 2 - 2, 0, 0], [hi, w * 0.55, -w * 0.22, -w * 0.36]]) { c.strokeStyle = p[0]; c.lineWidth = p[1]; c.beginPath(); c.moveTo(q[0] + p[2], q[1] + p[3]); c.lineTo(q[2] + p[2], q[3] + p[3]); c.stroke(); } }
/* a ball on its way up the rail: straight, then round the bend */
function rail(t) { const u = t * 520; if (u < 380) return [CX - 284, 620 - u]; const a = PI + Math.min(0.44, (u - 380) / 284); return [CX + Math.cos(a) * 284, 240 + Math.sin(a) * 284]; }
const sym = (c, k, x, y, s) => { if (k === 'hero') A.portrait(c, 'hero', x, y, s * 0.5); else A.icon(c, k === 'heart' ? 'revives' : k, x, y, s); };
function reels(c, t) {
  const s = tb.spin; if (s && s.n === 3) line = s.line; const win = s && s.done;
  for (let i = 0; i < 3; i++) {
    const x = CX + (i - 1) * 60, y = 282; c.save(); c.beginPath(); c.rect(x - 28, y - 35, 56, 70); c.clip(); const g = c.createLinearGradient(0, y - 35, 0, y + 35); g.addColorStop(0, '#c8b48c'); g.addColorStop(0.3, '#fff8e2'); g.addColorStop(0.7, '#fff4d4'); g.addColorStop(1, '#b89a70'); c.fillStyle = g; c.fillRect(x - 28, y - 35, 56, 70);
    if (s && s.n <= i) {      /* turning: a blur of symbols */
      const v = s.tease && s.n === 2 && i === 2 ? 9 : 17, pos = s.t * v + i * 2.3, f = pos % 1; for (let j = -1; j < 2; j++) { const k = SYMS[((Math.floor(-pos) + j + i * 3) % 7 + 7) % 7], Y = y + (j + f) * 54; c.globalAlpha = 0.3; sym(c, k, x, Y - 9, 44); sym(c, k, x, Y + 9, 44); c.globalAlpha = 0.75; sym(c, k, x, Y, 44); } c.globalAlpha = 1;
    } else { const age = s ? s.t - s.stop[i] : 9, d = age < 0.25 ? Math.sin(age * 25) * 9 * (1 - age * 4) : 0, hit = win && s.line.filter(q => q === s.line[i] || q === 'hero').length > 1; if (hit) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35 + 0.35 * Math.sin(t * 22); A.halo(c, x, y, 46, '#ffc83a'); c.restore(); } sym(c, (s ? s.line : line)[i], x, y + d, hit ? 46 + 5 * Math.sin(t * 16) : 44); }
    const q = c.createLinearGradient(0, y - 35, 0, y + 35); q.addColorStop(0, 'rgba(40,16,20,.72)'); q.addColorStop(0.26, 'rgba(40,16,20,0)'); q.addColorStop(0.74, 'rgba(40,16,20,0)'); q.addColorStop(1, 'rgba(40,16,20,.72)'); c.fillStyle = q; c.fillRect(x - 28, y - 35, 56, 70); c.restore();
  }
}
const sound = (k, o) => L.sound && L.sound.play(k, o);
L.screens.pachinko = {
  art() { return ['ui/pk'].concat(A.artOf('hero'), A.stageArt('night', false)); },
  enter() { const w = Math.min(D.MAXWAVE.classic, L.save.classic.wave); tb = new Table(2 + Math.floor(w / 5)); board = null; pops = []; log = []; coins = []; party = shock = idle = snap = 0; line = ['hero', 'hero', 'hero']; got = { coins: 0, gems: 0 }; L.sound.music('pachinko'); }, leave() { if (tb) while (tb.balls.length || tb.ride.length || tb.queue.length || tb.spin) { tb.step(1 / 30); this.events(true); } L.store(true); },
  shoot(p) { if (L.save.balls < 1) { sound('no'); if (ui.t - msg > 2) { msg = ui.t; ui.toast('Out of balls', 'balls', 'Waves pay balls. The shop sells 50 for 20 gems.'); } return; } if (tb.balls.length > 34) return; L.save.balls--; L.bump('balls1000'); lastP = p; snap = 0.2; tb.launch(p); },
  events(quiet) {
    for (const e of tb.ev) {
      if (e.t === 'pin' || e.t === 'mill' || e.t === 'hub' || e.t === 'zed') { if (!quiet) sound('pin'); } else if (e.t === 'launch') sound('launch'); else if (e.t === 'wheel') { if (!quiet) sound('wheel'); } else if (e.t === 'reel') { if (!quiet) sound('reel', { n: e.n }); }
      else if (e.t === 'flower') { L.save.coins += e.v; got.coins += e.v; pops.push({ x: e.x, y: e.y - 34, s: '+' + L.fmt(e.v), t: 0, c: '#ffe06a' }); if (!quiet) { sound('coin'); for (let i = 0; i < 5; i++) coins.push({ x: e.x, y: e.y - 6, vx: (Math.random() - 0.5) * 220, vy: -170 - Math.random() * 130, t: 0 }); } }
      else if (e.t === 'cup') { shock = 0.7; pops.push({ x: e.x, y: e.y - 34, s: e.m > 1 ? 'SPIN ×' + e.m : 'SPIN!', t: 0, c: '#ffffff', big: 1 }); if (!quiet) sound('pocket'); }
      else if (e.t === 'prize') { const r = L.give(e.g, L.mode()), top = e.i === 10; r.forEach((q, i) => { if (q[0] === 'gems') got.gems += q[1]; if (q[0] === 'coins') got.coins += q[1]; log.unshift({ it: q, t: 0 }); if (log.length > 6) log.pop(); pops.push({ x: CX, y: 214 - i * 34, s: '+' + L.fmt(q[1]), it: q, t: -0.05, c: '#fff2b0', big: 1, l: 1.4 }); }); if (top) { party = 2.6; pops.push({ x: CX, y: 96, s: 'JACKPOT!', t: 0, c: '#ffe04a', big: 2, l: 2.2 }); } else if (e.g.gems >= 3 || e.g.revives) party = Math.max(party, 0.9);
        if (!quiet) { sound(top || e.g.gems >= 3 || e.g.revives ? 'jackpot' : 'gem'); for (let i = 0; i < (top ? 60 : 8); i++) coins.push({ x: CX + (Math.random() - 0.5) * 150, y: 262, vx: (Math.random() - 0.5) * (top ? 520 : 240), vy: -220 - Math.random() * (top ? 420 : 160), t: -Math.random() * (top ? 0.7 : 0.1) }); } }
    } tb.ev.length = 0;
  },
  draw(c, dt) {
    if (!board) mkBoard(); tb.step(Math.min(dt, 0.05)); this.events(); party = Math.max(0, party - dt); shock = Math.max(0, shock - dt); snap = Math.max(0, snap - dt); idle = tb.balls.length || tb.ride.length || tb.spin || held ? 0 : idle + dt;
    const w = ui.w, Z = 0.855, bx = w / 2 - CX * Z, by = 93, t = ui.t, bg = L.bgOf('night', false, 1240); c.drawImage(bg, (w - 1760) / 2 + Math.sin(t * 0.1) * 10, -36, 1760, 792); c.fillStyle = 'rgba(26,8,34,.5)'; c.fillRect(0, 0, w, 720); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; A.halo(c, w / 2, 340, 640, '#c8483a'); c.translate(w / 2, 340); c.globalAlpha = 0.05 + party * 0.04; c.fillStyle = '#ffe06a'; for (let i = 0; i < 14; i++) { const a = i * PI / 7 + t * (party ? 0.5 : 0.06); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 1100, a, a + 0.22); c.fill(); } c.restore();
    c.save(); c.translate(bx, by); c.scale(Z, Z); c.fillStyle = 'rgba(8,2,14,.5)'; c.beginPath(); c.ellipse(CX, 722, 380, 22, 0, 0, 7); c.fill(); c.drawImage(board.cv, -66, -116, 692, 844);
    T(c, 'PACHINKO', CX, -63, { f: 'comic', size: 54, ol: 6, g: ['#fff6c0', '#ffb52a'] });
    /* lamps chase each other round the frame, faster while the reels turn, all together when something big is won */
    c.save(); c.globalCompositeOperation = 'lighter'; const run = t * (tb.spin ? 16 : 5); LAMPS.forEach((q, i) => { const k = party > 0 ? (Math.sin(t * 24 + (i & 1) * PI) > 0 ? 1 : 0.1) : 0.5 + 0.5 * Math.sin(i * 0.9 - run); c.globalAlpha = 0.16 + 0.74 * k * k; A.halo(c, q[0], q[1], 26, '#ffd070'); }); c.globalAlpha = 0.16 + 0.05 * Math.sin(t * 1.3); A.halo(c, CX, 186, 230, '#dff0a0'); c.restore();
    /* the tube on the right: how many times everything pays */
    const m = tb.mult(); for (let i = 1; i <= 5; i++) { const y = 584 - i * 53, on = m >= i; if (on) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 + 0.2 * Math.sin(t * 9 + i); A.halo(c, CX + 284, y, 32, '#ff8a3a'); c.restore(); } A.orb(c, CX + 284, y, 13, on ? '#f0702a' : '#4a3c50', { ring: on ? '' : 'steel' }); T(c, '×' + i, CX + 284, y + 1, { f: 'comic', size: 15, ol: 2.2, col: on ? '#fff' : '#a89cb0' }); }
    for (const q of tb.ride) { const r = rail(q.t); put(c, 'ball', r[0], r[1]); }
    for (const q of tb.mills) { c.fillStyle = 'rgba(4,2,20,.4)'; c.beginPath(); c.arc(q.x + 4, q.y + 8, q.r * 0.8, 0, 7); c.fill(); put(c, q.k ? 'shur' : 'mill', q.x, q.y, q.k ? 1 : q.r / 20, q.a); }
    /* hands snap shut on what they catch */
    for (const f of tb.cups) { const on = f.t > 0.18, k = [0, 1, 1.12, 1.36][f.v]; if (f.t > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = f.t * 1.5; A.halo(c, f.x, f.y, 74 * k, '#ffe08a'); c.restore(); } if (on) put(c, 'ball', f.x, f.y - 10); c.save(); c.translate(f.x, f.y + 6 + 40 * k); if (!on) c.rotate(Math.sin(t * 1.6 + f.x) * 0.025); const s = 1 + Math.max(0, f.t || 0) * 0.14; c.scale(s, s); put(c, 'hand' + f.v + (on ? '.s' : ''), 0, -40 * k); T(c, L.fmt(tb.coin * f.v), 0, -7 * k + 1, { f: 'comic', size: 15 * k, ol: 2.4, col: '#ffe9a0' }); c.restore(); }
    /* Zed and his machine */
    const lift = party > 0 ? Math.abs(Math.sin(t * 13)) * 5 : 0; c.fillStyle = 'rgba(4,2,20,.42)'; ui.rr(c, CX - 100, 224, 212, 128, 20); c.fill(); c.save(); c.translate(0, -lift); reels(c, t); put(c, 'cab', CX, 276); const wait = tb.queue.length; T(c, wait ? 'SPIN +' + wait : tb.spin && tb.spin.m > 1 ? 'PAYS ×' + tb.spin.m : 'SPIN', CX, 327, { f: 'comic', size: 15, ol: 2.4, col: '#ffe9b0', max: 104 });
    for (const q of tb.gulp) if (q.t < 0.16) put(c, 'ball', q.x, 128 + q.t * 130);
    const sq = shock > 0.4 ? Math.sin((0.7 - shock) * 21) * 0.08 : 0, face = shock > 0 || party > 0 || (tb.spin && tb.spin.tease && tb.spin.n === 2) ? 'zed.s' : idle > 5 ? 'zed.b' : 'zed'; c.save(); c.translate(CX, 214); c.rotate(Math.sin(t * (tb.spin ? 9 : 1.4)) * (tb.spin ? 0.035 : 0.02)); c.scale(1 + sq, 1 - sq); put(c, face, 0, -44); c.restore(); for (const q of tb.wings) rod(c, q, 5.5, '#f0a828', '#fff0b0'); c.restore();
    for (const b of tb.balls) { c.fillStyle = 'rgba(4,2,20,.4)'; c.beginPath(); c.ellipse(b.x + 4, b.y + 8, R, R * 0.86, 0, 0, 7); c.fill(); put(c, 'ball', b.x, b.y); }
    /* what is left, lying in the tray */
    { const n = Math.min(39, L.save.balls); for (let i = n - 1; i >= 0; i--) { const row = Math.floor(i / 13), k = i % 13; put(c, 'ball', CX - 103 + k * 17 + (row % 2) * 5 + Math.sin(i * 7.3) * 1.6, 696 - row * 12.5); } T(c, L.fmt(L.save.balls), CX, 684, { f: 'comic', size: 32, ol: 6, col: '#fff' }); }
    for (let i = coins.length - 1; i >= 0; i--) { const q = coins[i]; q.t += dt; if (q.t < 0) continue; q.vy += 760 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.t > 1.3 || q.y > 720) { coins.splice(i, 1); continue; } c.save(); c.translate(q.x, q.y); c.scale(Math.cos(q.t * 13 + i), 1); A.icon(c, 'coin', 0, 0, 22); c.restore(); }
    for (let i = pops.length - 1; i >= 0; i--) { const o = pops[i], l = o.l || 1; o.t += dt; if (o.t > l) { pops.splice(i, 1); continue; } if (o.t < 0) continue; c.globalAlpha = Math.min(1, (l - o.t) * 3); const z = L.outBack(Math.min(1, o.t * 5)), Y = o.y - o.t * (o.big === 2 ? 14 : 46), X = o.x + (o.it ? 20 : 0); if (o.it) L.gift(c, o.it, X - 24 - o.s.length * 9, Y, 40 * z); T(c, o.s, X, Y, { f: 'comic', size: o.big === 2 ? 92 : o.big ? 40 : 30, ol: o.big === 2 ? 8 : 4.6, col: o.c, sc: z }); c.globalAlpha = 1; } c.restore();
    /* left: how it is going */
    const edge = w / 2 - 336 * Z, lx = edge / 2 - 4, lw = Math.min(300, edge - 44); ui.panel(c, lx - lw / 2, 36, lw, 400); T(c, 'Balls on the table', lx, 74, { size: 23, w: 700, col: C.soft, max: lw - 30 }); T(c, String(tb.balls.length + tb.ride.length), lx, 116, { f: 'comic', size: 56, col: C.text }); T(c, '×' + m, lx, 190, { f: 'comic', size: 78 + Math.sin(t * 8) * (m > 1 ? 3 : 0), ol: 6, g: m > 3 ? ['#fff2a0', '#ff5a1a'] : ['#ffffff', '#ffc93f'] }); T(c, 'everything pays', lx, 240, { size: 22, w: 700, col: C.soft });
    T(c, 'Won so far', lx, 290, { size: 23, w: 700, col: C.soft }); A.icon(c, 'coin', lx - lw * 0.32, 328, 40); T(c, L.fmt(got.coins), lx - lw * 0.32 + 24, 330, { al: 'left', size: 27, w: 800, col: C.text }); A.icon(c, 'gem', lx + lw * 0.14, 328, 40); T(c, L.fmt(got.gems), lx + lw * 0.14 + 24, 330, { al: 'left', size: 27, w: 800, col: C.text });
    for (let i = 0; i < 3; i++) sym(c, 'hero', lx - lw * 0.33 + i * 27, 386, 30); T(c, 'Jackpot', lx - lw * 0.33 + 78, 388, { al: 'left', size: 24, w: 800, col: C.text, max: lw * 0.5 });
    log.forEach((q, i) => { q.t += dt; const X = lx - 100 + i * 40; c.globalAlpha = 1 - i * 0.14; L.gift(c, q.it, X, 482, i ? 34 : 34 + 26 * Math.max(0, 1 - q.t * 2)); if (i === 0) T(c, '+' + L.fmt(q.it[1]) + ' ' + L.nameOf(q.it[0], L.mode()), lx, 522, { size: 23, w: 800, ol: 4, col: '#fff2c8', max: edge - 24 }); c.globalAlpha = 1; });
    /* right: the lever is a sword. Pull it out of its sheath, let go, and it snaps home */
    const x = w - edge / 2 + 4, top = 262, len = 158; ui.wallet(c, w - 16, 32); if (!held) pull += (0 - pull) * Math.min(1, dt * 22); const hy = top + pull * len + (snap > 0 && !held ? Math.sin(snap * 60) * 3 : 0);
    for (let i = 0; i <= 8; i++) { const Y = top + 10 + i * len / 8; c.fillStyle = 'rgba(10,4,16,.6)'; ui.rr(c, x + 58, Y - 5, 30, 10, 5); c.fill(); c.fillStyle = i / 8 <= pull + 0.01 && held ? ['#8aff6a', '#c8ff5a', '#ffe04a', '#ffb02a', '#ff5a2a'][Math.floor(i / 2)] : 'rgba(255,255,255,.28)'; ui.rr(c, x + 60, Y - 3, 26, 6, 3); c.fill(); } { const Y = top + 10 + lastP * len; c.fillStyle = INK; c.beginPath(); c.moveTo(x + 90, Y); c.lineTo(x + 113, Y - 14); c.lineTo(x + 113, Y + 14); c.fill(); c.fillStyle = '#ffe06a'; c.beginPath(); c.moveTo(x + 94, Y); c.lineTo(x + 110, Y - 9); c.lineTo(x + 110, Y + 9); c.fill(); }
    c.save(); c.beginPath(); c.rect(x - 60, top - 2, 120, 300); c.clip(); put(c, 'blade', x, hy); c.restore(); put(c, 'sheath', x, top); put(c, 'hilt', x, hy + 8, held ? 1.03 : 1);
    if (L.save.balls > 0) { T(c, 'Pull down, let go', x, 632, { size: 23, w: 800, ol: 4, col: '#fff2c8', max: edge - 20 }); T(c, 'Tap to repeat a shot', x, 660, { size: 20, w: 600, ol: 3, col: '#f0d8d8', max: edge - 20 }); T(c, 'Soft: spins. Hard: coins', x, 686, { size: 18, w: 600, ol: 3, col: '#d8c0d8', max: edge - 20 }); } else { T(c, 'No balls left', x, 612, { size: 23, w: 800, ol: 4, col: '#fff2c8', max: edge - 20 }); ui.btn(c, 'more', x, 660, 210, 62, 'Get balls', () => L.go('shop', { tab: 2 }), { col: 'green', size: 28 }); }
    ui.hit('lever', x - 110, 130, 220, 476, null, { drag: (px, py, e) => { if (e === 'down') { held = true; y0 = py; pull = 0; } else if (e === 'move') pull = L.clamp((py - y0) / len, 0, 1); else { held = false; if (pull < 0.06) this.shoot(lastP); else this.shoot(pull); } } });
    ui.round(c, 'back', 62, 656, 44, 'back', '#c0392b', () => L.go('shop'), { snd: 'page' });
  }, key(k) { if (k === 'Escape') L.go('shop'); if (k === ' ') this.shoot(lastP); }
};
})(typeof window !== 'undefined' ? window : globalThis);
