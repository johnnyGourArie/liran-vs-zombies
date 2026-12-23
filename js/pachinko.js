/* The pachinko machine. The table works on its own (so payouts can be measured), the screen draws it.
   Push the oar down and hold it: balls come out one after another, and how far down it is decides how far they fly. The shell in the middle spins the reels,
   the five clams pay coins, and everything pays more the more balls are in play. */
(function (G) {
'use strict';
const L = G.LVZ, D = L.D, PI = Math.PI;

/* ---------- the table ----------
   The machine is 1240 by 720, y runs down. If a pin or an edge moves, run tools/art/pins.js and bake the board again: the picture has every pin on it. */
const CX = 620, CY = 330, RA = 560, RT = 289, RL = 298, R = 9, SEA = 604, GRAV = 900, OUT = 0.66;
const ell = (x, y, a, b) => { const k0 = Math.hypot(x / a, y / b), k1 = Math.hypot(x / a / a, y / b / b); return k1 < 1e-7 ? -Math.min(a, b) : k0 * (k0 - 1) / k1; };
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
/* how far outside the machine's opening a point is: an arch above, slanting reefs below. The balls have less room on the left: up to where they come out, the rail takes a strip off */
const outer = (x, y) => { const u = Math.abs(x - CX); return smax(y < CY ? ell(u, y - CY, RA, RT) : u - RA, (u - RA) * 0.6657 + (y - 384) * 0.7461, 90); };
const field = (x, y) => { const d = outer(x, y); if (x > CX) return d; return d + 27 * ss(0.66, 0.5, Math.atan2(CY - y, (CX - x) * RT / RA)) * ss(560, 520, y); };
/* a point on the rail. f: angle above the horizontal, off: how far inside the wall */
const onArc = (f, off) => [CX - (RA - off) * Math.cos(f), CY - (f > 0 ? RT - off : RL - off) * Math.sin(f)];
/* chains of pins that lead the balls, each with the places where one is missing; mirrored on the right */
const CHAINS = [[[[192, 106], [154, 132], [134, 164]]], [[[330, 150], [292, 196], [272, 232]]], [[[312, 330], [330, 366], [322, 400]]], [[[214, 326], [190, 352], [184, 386]]], [[[250, 420], [190, 438], [128, 456], [78, 484]], [5, 6]], [[[440, 300], [470, 340], [474, 372]]]];

/* What three reels can bring. w: how often in a thousand spins. Two coins anywhere pay a little, three alike pay their prize, three octopuses are the jackpot. The rest of the time: nothing */
const WHEEL = [
  { k: 'coin2', w: 190, g: { coins: 3 } }, { k: 'coin', w: 60, g: { coins: 12 } }, { k: 'gem', w: 16, g: { gems: 1 } }, { k: 'rice', w: 30, g: { rice: 1 } }, { k: 'cup', w: 30, g: { cup: 1 } },
  { k: 'charm', w: 18, g: { charm: 1 } }, { k: 'revives', w: 7, g: { revives: 1 } }, { k: 'tako', w: 2.5, g: { gems: 10, coins: 240 } }
];
const SYMS = ['coin', 'gem', 'rice', 'cup', 'charm', 'revives', 'tako'], CHARMS = ['power', 'luck', 'wealth', 'haste', 'peace'], pick = a => a[Math.floor(Math.random() * a.length)];

class Table {
  constructor(coin) {
    this.coin = coin || 1; this.balls = []; this.ride = []; this.gulp = []; this.ev = []; this.t = 0; this.queue = []; this.spin = null; this.line = ['tako', 'tako', 'tako'];
    this.cups = [[226, 430, 26, 1], [404, 520, 25, 2], [620, 546, 35, 5], [836, 520, 25, 2], [1014, 430, 26, 1]].map(q => ({ x: q[0], y: q[1], w: q[2], v: q[3], t: 0 }));
    this.bowl = { x: CX, y: 196, w: 70 };
    this.wheels = [[404, 268, 33], [836, 268, 33], [250, 262, 21], [990, 262, 21]].map((q, i) => ({ x: q[0], y: q[1], r: q[2], a: i, s: 0 }));
    /* solid edges: rim of the shell, his head, the slot machine; and the rubber stop that sends hard shots back */
    const B = this.bars = [], m = (a, b, c, d, r) => { for (const s of [-1, 1]) B.push([CX + s * a, b, CX + s * c, d, r || 7]); };
    m(76, 192, 60, 222, 6); m(62, 227, 98, 242); m(98, 242, 124, 264); m(124, 264, 136, 292); m(136, 292, 136, 384); m(136, 388, 0, 398); B.push([1112, 176, 1082, 200, 7]);
    const P = this.pins = [], near = (x, y, d) => P.some(q => Math.hypot(q[0] - x, q[1] - y) < d), pin = (x, y, k) => P.push([x, y, k || 0]), both = (x, y, k) => { pin(CX - x, y, k); if (x) pin(CX + x, y, k); };
    const seg = (x, y, q) => { const ax = q[2] - q[0], ay = q[3] - q[1], u = Math.max(0, Math.min(1, ((x - q[0]) * ax + (y - q[1]) * ay) / (ax * ax + ay * ay))); return Math.hypot(x - q[0] - ax * u, y - q[1] - ay * u) - q[4]; };
    for (const [pts, gaps] of CHAINS) { const at = []; let l = 0; for (let i = 0; i + 1 < pts.length; i++) { at.push(l); l += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); } const n = Math.round(l / 13.5); for (let k = 0; k <= n; k++) { if ((gaps || []).includes(k)) continue; const d = k / n * l; let i = at.length - 1; while (i > 0 && at[i] > d) i--; const u = (d - at[i]) / Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); both(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u); } }
    /* a pair of red ones over every clam, three over the shell */
    for (const q of this.cups) for (const s of [-1, 1]) pin(q.x + s * (q.w + 9), q.y - 20, 1); both(42, 148, 1); both(0, 162, 1);
    /* the rest of the field in staggered rows */
    const ok = (x, y, d) => y < SEA - 16 && field(x, y) < -21 && !near(x, y, d) && !B.some(q => seg(x, y, q) < 21) && !(Math.abs(x - CX) < 150 && y > 186 && y < 412) && !this.wheels.some(w => Math.hypot(x - w.x, y - w.y) < w.r + 21) && !this.cups.some(q => Math.abs(x - q.x) < q.w + 24 && y > q.y - 40 && y < q.y + 62) && !(Math.abs(x - CX) < 66 && y < 138);
    for (let r = 0; r < 18; r++) for (let i = 0; i < 15; i++) { const u = (i + (r % 2 ? 0.5 : 0)) * 38, y = 58 + r * 30.5; if (ok(CX + u, y, 28) && ok(CX - u, y, 28)) both(u, y); }
    this.hit = P.map(() => 0);
  }
  live() { return this.balls.length + this.ride.length; }
  mult() { const n = this.live(); return n >= 13 ? 5 : n >= 9 ? 4 : n >= 6 ? 3 : n >= 3 ? 2 : 1; }
  /* pw: how far down the oar is, 0 to 1 */
  launch(pw) { this.ride.push({ t: 0, v: 390 + pw * 860 + (Math.random() - 0.5) * 110 }); this.ev.push({ t: 'launch', pw }); }
  step(dt) {
    for (let i = this.ride.length - 1; i >= 0; i--) { const q = this.ride[i]; q.t += dt * (2.2 + q.v / 420); if (q.t < 1) continue; this.ride.splice(i, 1); const [x, y] = onArc(OUT, 13), tx = Math.sin(OUT) * RA, ty = -Math.cos(OUT) * RT, l = Math.hypot(tx, ty); this.balls.push({ x, y, vx: tx / l * q.v, vy: ty / l * q.v, r: 0, hit: 0, age: 0, slow: 0 }); }
    for (let i = this.gulp.length - 1; i >= 0; i--) if ((this.gulp[i].t += dt) > 0.22) this.gulp.splice(i, 1);
    const n = Math.max(1, Math.round(dt * 240)); for (let i = 0; i < n; i++) this.sub(dt / n); this.reels(dt); for (let i = 0; i < this.hit.length; i++) if (this.hit[i] > 0) this.hit[i] -= dt; for (const f of this.cups) if (f.t > 0) f.t -= dt;
  }
  sub(dt) {
    this.t += dt; for (const m of this.wheels) { m.a += m.s * dt; m.s *= 1 - dt * 0.7; }
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i], y0 = b.y; b.age += dt; b.vy += GRAV * dt; b.vx *= 1 - dt * 0.08; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vx * dt / R; if (b.hit > 0) b.hit -= dt;
      const bump = (x, y, r, e, k) => { const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy), m = r + R; if (d >= m || d === 0) return false; const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = x + nx * m; b.y = y + ny * m; if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; b.vx += (Math.random() - 0.5) * 22; if (vn < -60 && b.hit <= 0) { b.hit = 0.05; this.ev.push({ t: k || 'pin', x, y, v: -vn }); } } return true; };
      const into = (q, w) => b.vy > 0 && y0 <= q.y && b.y > q.y && Math.abs(b.x - q.x) < w, gone = e => { this.balls.splice(i, 1); this.ev.push(e); };
      /* into the shell: a spin, worth as much as there are balls in play right now */
      if (into(this.bowl, this.bowl.w)) { const m = this.mult(); this.queue.push(m); this.gulp.push({ x: b.x, vx: b.vx, t: 0 }); gone({ t: 'cup', x: b.x, y: this.bowl.y, m }); continue; }
      const f = this.cups.find(q => into(q, q.w)); if (f) { const m = this.mult(), v = this.coin * f.v * m; f.t = 0.55; gone({ t: 'clam', x: f.x, y: f.y, v, m, i: this.cups.indexOf(f) }); continue; }
      if (b.y > SEA) { gone({ t: 'out', x: b.x }); continue; } if (b.age > 25) { gone({ t: 'stuck', x: b.x }); continue; }
      for (let k = 0; k < this.pins.length; k++) { const p = this.pins[k]; if (p[0] - b.x > 14 || b.x - p[0] > 14 || p[1] - b.y > 14 || b.y - p[1] > 14) continue; if (bump(p[0], p[1], 3.6, 0.46)) this.hit[k] = 0.16; }
      for (const q of this.bars) { const ax = q[2] - q[0], ay = q[3] - q[1], u = Math.max(0, Math.min(1, ((b.x - q[0]) * ax + (b.y - q[1]) * ay) / (ax * ax + ay * ay))), x = q[0] + ax * u, y = q[1] + ay * u; if (Math.abs(b.x - x) < 18 && Math.abs(b.y - y) < 18) bump(x, y, q[4], 0.32, 'bar'); }
      for (const m of this.wheels) if (bump(m.x, m.y, m.r, 0.6, 'mill')) { m.s = Math.max(-16, Math.min(16, m.s + b.vx * 0.06)); b.vx += m.s * 6; }
      /* the edge of the field */
      const d = field(b.x, b.y) + R; if (d > 0) { const e = 0.5; let nx = field(b.x + e, b.y) - field(b.x - e, b.y), ny = field(b.x, b.y + e) - field(b.x, b.y - e); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const vn = b.vx * nx + b.vy * ny; b.x -= nx * d; b.y -= ny * d; if (vn > 0) { const k = b.y < CY ? 1.04 : 1.35; b.vx -= k * vn * nx; b.vy -= k * vn * ny; } }
      /* a ball that has come to rest gets a nudge */
      if (Math.abs(b.vx) + Math.abs(b.vy) < 22) { if ((b.slow += dt) > 0.3) { b.slow = 0; b.vx += (Math.random() - 0.5) * 220; b.vy -= 90; } } else b.slow = 0;
    }
    for (let i = 0; i < this.balls.length; i++) for (let j = i + 1; j < this.balls.length; j++) { const a = this.balls[i], b = this.balls[j], dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > 18 || Math.abs(dy) > 18) continue; const d = Math.hypot(dx, dy); if (d >= R * 2 || d === 0) continue; const nx = dx / d, ny = dy / d, o = (R * 2 - d) / 2, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; if (v < 0) { a.vx += v * nx * 0.8; a.vy += v * ny * 0.8; b.vx -= v * nx * 0.8; b.vy -= v * ny * 0.8; } }
  }
  /* Three reels, one stop after the other. The more spins are waiting, the faster they go; when something big is coming the last one takes its time. */
  roll() {
    let r = Math.random() * 1000, i = 0; while (i < WHEEL.length && r > WHEEL[i].w) r -= WHEEL[i++].w; const win = WHEEL[i], mix = a => a.sort(() => Math.random() - 0.5);
    if (win && win.k === 'coin2') return [win, mix(['coin', 'coin', pick(SYMS.slice(1))])]; if (win) return [win, [win.k, win.k, win.k]];
    const s = mix(SYMS.slice()), a = s.find(k => k !== 'coin'); if (Math.random() < 0.34) return [null, [a, a, s.find(k => k !== a)]]; return [null, [s[0], s[1], s[2]]];
  }
  reels(dt) {
    if (!this.spin && this.queue.length) { const m = this.queue.shift(), [win, line] = this.roll(), n = this.queue.length, big = win && ['gem', 'revives', 'tako'].includes(win.k), near = line[0] === line[1] && line[0] !== 'coin' && (big || n < 2), k = n > 7 ? 0.27 : n > 2 ? 0.54 : 1, s1 = 0.42 * k, s2 = s1 + 0.3 * k; this.spin = { m, win, line, t: 0, n: 0, near, big, stop: [s1, s2, s2 + (near ? (big ? 1.7 : 0.95) : 0.34 * k)], rest: (win ? 0.5 : 0.22) * (win && win.k === 'tako' ? 4 : k) }; }
    const s = this.spin; if (!s) return; s.t += dt; while (s.n < 3 && s.t >= s.stop[s.n]) { this.ev.push({ t: 'reel', n: s.n, near: s.near && s.n === 1 }); s.n++; } if (s.n < 3 && Math.floor(s.t * 14) !== s.tick) { s.tick = Math.floor(s.t * 14); this.ev.push({ t: 'wheel' }); }
    if (s.n === 3 && !s.done) {
      s.done = 1; this.line = s.line; if (!s.win) { if (s.near) this.ev.push({ t: 'close' }); } else { const g = s.win.g, o = {}; for (const q in g) { if (q === 'coins') o.coins = this.coin * g[q] * s.m; else if (q === 'gems') o.gems = g[q] * s.m; else o[q === 'charm' ? pick(CHARMS) : q] = 1; } this.ev.push({ t: 'prize', g: o, m: s.m, k: s.win.k, big: s.big }); }
    } if (s.t > s.stop[2] + s.rest) this.spin = null;
  }
}
L.Pachi = Table; L.WHEEL = WHEEL; L.pachi = { field, outer, onArc, CX, CY, R, OUT, coin: w => Math.max(1, Math.round(D.waveCoins('classic', w, 1) * 0.0012)) };
if (!L.ui) return;

/* ---------- the screen ---------- */
const A = L.A, ui = L.ui, T = A.text, INK = A.INK, PK = n => A.piece('ui/pk', n), sound = (k, o) => L.sound && L.sound.play(k, o);
const put = (c, n, x, y, k, r) => { const q = PK(n); if (q.none) return; c.save(); c.translate(x, y); if (r) c.rotate(r); if (k !== undefined && k !== 1) c.scale(k, k); A.put(c, q); c.restore(); };
/* things that stand out from the board are nearer to the eye, so they show a little further from the middle, like the pins in the picture */
const nearX = x => CX + (x - CX) * 1.0075, nearY = y => CY + (y - CY) * 1.0075;
/* where the lamps sit in the picture of the board */
const LAMPS = (() => { const p = []; for (let i = 0; i <= 700; i++) { const a = PI * 0.8 + i / 700 * PI * 1.4, c = Math.cos(a), s = Math.sin(a); let lo = 0, hi = 900; for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (outer(CX + c * m, CY + s * m) < 30) lo = m; else hi = m; } p.push([CX + c * lo, CY + s * lo]); } let l = 0; const d = p.map((q, i) => i ? l += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), n = Math.round(l / 47), o = []; for (let k = 0, i = 0; k <= n; k++) { while (i < p.length - 1 && d[i] < l * k / n - 1e-6) i++; o.push([CX + (p[i][0] - CX) * 1.01, CY + (p[i][1] - CY) * 1.01]); } return o; })();
/* the oar: where it turns, how it lies at rest and pushed all the way down */
const OAR = { x: 806, y: 684, a0: -0.42, a1: 0.05, len: 300 }, RATE = 0.235;
let tb = null, held = false, pull = 0, shown = 0, lastP = 0.42, fired = 0, wait = 0, pops = [], coins = [], log = [], splash = [], got = { coins: 0, gems: 0 }, msg = 0, party = 0, shock = 0, joy = 0, gulpK = 0, heat = 0, look = [0, 0], blink = 3, path = null;
const sym = (c, k, x, y, s) => { if (k === 'tako') put(c, 'oct', x, y + s * 0.03, s / 60); else A.icon(c, k === 'charm' ? 'power' : k, x, y, s); };
/* the way a ball will fly with the oar where it is now, until it is about to come down among the pins */
function aim(p) { const v = 390 + p * 860, [x0, y0] = onArc(OUT, 13), tx = Math.sin(OUT) * RA, ty = -Math.cos(OUT) * RT, l = Math.hypot(tx, ty), b = { x: x0, y: y0, vx: tx / l * v, vy: ty / l * v }, o = []; for (let i = 0; i < 260; i++) { const dt = 1 / 120; b.vy += GRAV * dt; b.x += b.vx * dt; b.y += b.vy * dt; const d = field(b.x, b.y) + R; if (d > 0) { const e = 0.5; let nx = field(b.x + e, b.y) - field(b.x - e, b.y), ny = field(b.x, b.y + e) - field(b.x, b.y - e); const q = Math.hypot(nx, ny) || 1; nx /= q; ny /= q; const vn = b.vx * nx + b.vy * ny; b.x -= nx * d; b.y -= ny * d; if (vn > 0) { b.vx -= 1.04 * vn * nx; b.vy -= 1.04 * vn * ny; } } if (i % 7 === 0) o.push([b.x, b.y]); if (b.vy > 60 && b.y > 150) break; } return o; }

function reels(c, t) {
  const s = tb.spin, W = 38, H = 40; for (let i = 0; i < 3; i++) {
    const x = CX + (i - 1) * 86, y = 340, win = s && s.done && s.win && (s.win.k !== 'coin2' || s.line[i] === 'coin'); c.save(); c.beginPath(); c.rect(x - W, y - H, W * 2, H * 2); c.clip(); const g = c.createLinearGradient(0, y - H, 0, y + H); g.addColorStop(0, '#b8a892'); g.addColorStop(0.28, '#fffaf0'); g.addColorStop(0.72, '#fff6e4'); g.addColorStop(1, '#a8947a'); c.fillStyle = win ? '#ffe9a0' : g; c.fillRect(x - W, y - H, W * 2, H * 2);
    if (s && s.n <= i) { const slow = s.near && s.n === 2, v = slow ? 8 - 4 * Math.min(1, (s.t - s.stop[1]) / (s.stop[2] - s.stop[1])) : 19, pos = (slow ? s.t * v : s.t * v) + i * 2.3, f = pos % 1; for (let j = -1; j < 2; j++) { const k = SYMS[((Math.floor(-pos) + j + i * 3) % 7 + 7) % 7], Y = y + (j + f) * 66; if (!slow) { c.globalAlpha = 0.28; sym(c, k, x, Y - 13, 58); sym(c, k, x, Y + 13, 58); } c.globalAlpha = slow ? 1 : 0.62; sym(c, k, x, Y, 58); } c.globalAlpha = 1; }
    else { const age = s ? s.t - s.stop[i] : 9, d = age < 0.22 ? Math.sin(age * 28) * 8 * (1 - age * 4.5) : 0; sym(c, (s ? s.line : tb.line)[i], x, y + d, win ? 60 + 7 * Math.sin(t * 18) : 58); }
    const q = c.createLinearGradient(0, y - H, 0, y + H); q.addColorStop(0, 'rgba(24,10,30,.7)'); q.addColorStop(0.24, 'rgba(24,10,30,0)'); q.addColorStop(0.76, 'rgba(24,10,30,0)'); q.addColorStop(1, 'rgba(24,10,30,.7)'); c.fillStyle = q; c.fillRect(x - W, y - H, W * 2, H * 2); if (win) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.22 + 0.2 * Math.sin(t * 24); c.fillStyle = '#ffd84a'; c.fillRect(x - W, y - H, W * 2, H * 2); } c.restore();
  }
}
/* the octopus: his head, his eyes that follow the balls, the shell he balances */
function tako(c, t, dt) {
  const s = tb.spin, tense = s && s.near && s.n === 2, face = joy > 0 ? 'tako.h' : shock > 0 || tense ? 'tako.s' : blink < 0.12 ? 'tako.h' : 'tako', up = joy > 0 ? Math.abs(Math.sin(t * 12)) * 9 : Math.sin(t * 1.7) * 1.6 + (heat > 0.6 ? Math.sin(t * 15) * 1.6 : 0), sq = gulpK * 0.10 * Math.sin(gulpK * 12); blink -= dt; if (blink < 0) blink = 2.5 + Math.random() * 3;
  let b = null, bd = 1e9; for (const q of tb.balls) { const d = Math.hypot(q.x - CX, (q.y - 200) * 1.2); if (d < bd) { bd = d; b = q; } } const goal = tense ? [0, 1] : b ? [Math.max(-1, Math.min(1, (b.x - CX) / 170)), Math.max(-1, Math.min(1, (b.y - 262) / 150))] : [Math.sin(t * 0.7) * 0.6, 0.1]; look[0] += (goal[0] - look[0]) * Math.min(1, dt * 12); look[1] += (goal[1] - look[1]) * Math.min(1, dt * 12);
  c.save(); c.translate(CX, 292); c.scale(1 + sq, 1 - sq); c.translate(0, -up); put(c, face, 0, 0); if (face !== 'tako.h') { const r = face === 'tako.s' ? 6 : 9.5; for (const d of [-1, 1]) { const x = d * 48 + look[0] * 9, y = -28 + look[1] * (face === 'tako.s' ? 7 : 4.5) + (face === 'tako.s' ? 0 : 3); c.fillStyle = '#1c0a22'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = '#c0247a'; c.globalAlpha = 0.55; c.beginPath(); c.arc(x, y + r * 0.25, r * 0.55, 0, PI); c.fill(); c.globalAlpha = 1; c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * 0.32, y - r * 0.36, r * 0.3, 0, 7); c.fill(); } }
  c.restore(); const wob = Math.sin(t * 2.1) * 0.012 + gulpK * Math.sin(t * 50) * 0.02, Y = 206 - up * 0.8 + gulpK * 4; put(c, 'shell', CX, Y, 1, wob); for (const q of tb.gulp) put(c, 'ball', q.x + q.vx * q.t * 0.5, 192 + q.t * 130); put(c, 'shellf', CX, Y, 1, wob);
}
const label = (c, s, x, y, o) => T(c, s, x, y, Object.assign({ f: 'comic', size: 24, ol: 4, col: '#fff' }, o));
L.screens.pachinko = {
  art() { return ['ui/pk', 'ui/pkb'].concat(A.artOf('hero')); },
  enter() { const w = Math.min(D.MAXWAVE.classic, L.save.classic.wave); tb = new Table(L.pachi.coin(w)); held = false; pull = shown = wait = fired = 0; pops = []; coins = []; log = []; splash = []; party = shock = joy = gulpK = heat = 0; path = null; got = { coins: 0, gems: 0 }; L.sound.music('pachinko'); },
  /* whatever is still in play is played out at once: nothing is lost by leaving */
  leave() { if (tb) for (let i = 0; i < 9000 && (tb.live() || tb.queue.length || tb.spin); i++) { tb.step(1 / 30); this.events(true); } held = false; L.store(true); },
  shoot(p) { if (L.save.balls < 1) { held = false; sound('no'); if (ui.t - msg > 2) { msg = ui.t; ui.toast('Out of balls', 'balls', 'Waves pay balls. The shop sells 50 for 20 gems.'); } return false; } if (tb.live() > 44) return false; L.save.balls--; L.bump('balls1000'); lastP = p; L.save.set.oar = Math.round(p * 100) / 100; L.save.seen.oar = 1; tb.launch(p); return true; },
  pop(x, y, s, o) { pops.push(Object.assign({ x, y, s, t: 0, l: 1, size: 30, c: '#ffe06a' }, o)); if (pops.length > 26) pops.shift(); },
  burst(x, y, n, v) { for (let i = 0; i < n && coins.length < 160; i++) coins.push({ x: x + (Math.random() - 0.5) * 30, y, vx: (Math.random() - 0.5) * v, vy: -v * (0.5 + Math.random() * 0.7), t: -Math.random() * n * 0.006, r: Math.random() * 6 }); },
  events(quiet) {
    for (const e of tb.ev) switch (e.t) {
      case 'pin': case 'bar': if (!quiet) sound('pin'); break; case 'mill': if (!quiet) sound('pin'); break; case 'launch': sound('launch'); break; case 'wheel': if (!quiet) sound('wheel'); break;
      case 'reel': if (!quiet) { sound('reel', { n: e.n }); if (e.near) sound('near'); } break; case 'close': if (!quiet) { sound('soon'); this.pop(CX, 268, 'SO CLOSE!', { size: 30, c: '#ffd0e0', l: 0.8 }); } break;
      case 'clam': L.save.coins += e.v; got.coins += e.v; if (!quiet) { this.pop(e.x, e.y - 42, '+' + L.fmt(e.v), { size: 27 + e.m * 3 + (e.i === 2 ? 10 : 0), c: e.m > 3 ? '#fff2a0' : '#ffe06a' }); sound('coin'); if (e.i === 2) sound('pocket'); this.burst(e.x, e.y - 10, e.i === 2 ? 12 : 5, e.i === 2 ? 330 : 230); } break;
      case 'cup': gulpK = 1; if (!quiet) { if (!tb.spin && tb.queue.length < 2) shock = 0.35; sound('pocket'); } break;
      case 'out': if (!quiet) { splash.push({ x: e.x, t: 0 }); if (splash.length > 20) splash.shift(); sound('plop'); } break;
      case 'prize': {
        const r = L.give(e.g, L.mode()), top = e.k === 'tako'; r.forEach((q, i) => { if (q[0] === 'gems') got.gems += q[1]; if (q[0] === 'coins') got.coins += q[1]; const same = log.find(o => o.it[0] === q[0]); if (same) { same.it = [q[0], same.it[1] + q[1]]; same.t = 0; } else { log.unshift({ it: q, t: 0 }); if (log.length > 6) log.pop(); } if (!quiet) this.pop(CX + (r.length > 1 ? (i - 0.5) * 190 : 0), 262, '+' + L.fmt(q[1]), { it: q, size: e.big ? 52 : 40, c: '#fff6c8', l: e.big ? 1.6 : 1.05, vy: 62 }); });
        if (quiet) break; joy = Math.max(joy, top ? 3 : e.big ? 1.3 : 0.45); if (top) { party = 3.4; this.pop(CX, 470, 'JACKPOT!', { size: 118, c: '#ffe04a', l: 3, vy: 8, ol: 10 }); } else if (e.big) party = Math.max(party, 1); sound(top ? 'jackpot' : e.big ? 'jackpot' : 'gem'); this.burst(CX, 330, top ? 90 : e.big ? 26 : 7, top ? 700 : 340); break;
      }
    } tb.ev.length = 0;
  },
  draw(c, dt) {
    const w = ui.w, t = ui.t, K = Math.min(1, w / 1240), ox = w / 2 - CX * K, oy = (720 - 720 * K) / 2; const own = L.save.balls;
    /* balls come one after another for as long as the oar is held down */
    if (held) { wait -= dt; if (wait <= 0) { if (this.shoot(pull)) fired++; wait = RATE; } } tb.step(Math.min(dt, 0.05)); this.events(); const m = tb.mult(), full = Math.min(1, tb.live() / 13);
    party = Math.max(0, party - dt); shock = Math.max(0, shock - dt); joy = Math.max(0, joy - dt); gulpK = Math.max(0, gulpK - dt * 4); heat += (full - heat) * Math.min(1, dt * 4); shown += ((held ? pull : 0) - shown) * Math.min(1, dt * (held ? 26 : 12));
    c.fillStyle = '#0a2248'; c.fillRect(0, 0, w, 720); c.save(); c.translate(ox, oy); c.scale(K, K); const bd = A.piece('ui/pkb', 'all'); if (!bd.none) c.drawImage(bd.c, bd.sx, bd.sy, bd.sw, bd.sh, -180, 0, 1600, 720);
    /* light playing in the water */
    if (!L.calm) { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const a = -0.62 + i * 0.31 + Math.sin(t * 0.23 + i * 1.7) * 0.07, k = 0.035 + 0.03 * Math.sin(t * 0.6 + i * 2.1); c.save(); c.beginPath(); c.ellipse(CX, CY - 4, 530, 262, 0, 0, 7); c.clip(); c.translate(CX, -170); c.rotate(-a); c.globalAlpha = k; c.fillStyle = '#c8fff4'; c.beginPath(); c.moveTo(-12, 0); c.lineTo(12, 0); c.lineTo(62, 860); c.lineTo(-62, 860); c.fill(); c.restore(); } c.restore();
      for (let i = 0; i < 16; i++) { const q = (t * (34 + i % 5 * 9) + i * 137) % 640, x = 330 + (i * 211 % 580) + Math.sin(t * 1.3 + i) * 12, y = 622 - q, r = 2.5 + i % 4 * 1.4; if (y < 90 || field(x, y) > -20) continue; c.globalAlpha = 0.5 * Math.min(1, q / 60); c.strokeStyle = '#e0fffa'; c.lineWidth = 1.3; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); } c.globalAlpha = 1; }
    /* lamps: they run round the machine, faster and hotter the more balls are in play, and all blink together on a win */
    c.save(); c.globalCompositeOperation = 'lighter'; const hot = m > 4 ? '#ff6a3a' : m > 2 ? '#ffb03a' : '#ffe0a0', run = t * (3 + heat * 12); LAMPS.forEach((q, i) => { const k = party > 0 ? (Math.sin(t * 22 + (i & 1) * PI) > 0 ? 1 : 0.08) : Math.pow(0.5 + 0.5 * Math.sin(i * 0.8 - run), 2); c.globalAlpha = 0.14 + (0.45 + heat * 0.4) * k; A.halo(c, q[0], q[1], 24 + heat * 8, hot); }); if (heat > 0.5 || party > 0) { c.globalAlpha = party > 0 ? 0.35 : (heat - 0.5) * 0.4 * (0.8 + 0.2 * Math.sin(t * 9)); A.halo(c, CX, 330, 560, party > 0 ? '#ffd84a' : '#ff8a4a'); } c.restore();
    /* how many times everything pays: up where the balls fly past */
    { const s = 1 + (this.lm !== m ? (this.lp = 1, this.lm = m, 0) : 0) + (this.lp = Math.max(0, (this.lp || 0) - dt * 4)) * 0.4, cs = m > 4 ? ['#fff6b0', '#ff5a1a'] : m > 2 ? ['#fff8c0', '#ffa01a'] : ['#ffffff', '#8ad8ff'], x = nearX(CX), y = 86; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25 + heat * 0.35; A.halo(c, x, y, 70, m > 2 ? '#ff8a3a' : '#4ac0ff'); c.restore(); label(c, '×' + m, x, y + 1, { size: 56, ol: 6, g: cs, sc: s, col: '#fff' }); for (let i = 0; i < 13; i++) { const on = i < tb.live(); c.fillStyle = on ? (i > 8 ? '#ff6a3a' : i > 4 ? '#ffc03a' : '#8ae4ff') : 'rgba(120,160,210,.35)'; c.beginPath(); c.arc(x - 54 + i * 9, y + 34, 3, 0, 7); c.fill(); } }
    /* where the next ball will go */
    if (held || !L.save.seen.oar) { const p = held ? pull : 0.42; if (!path || path.p !== p) { path = aim(p); path.p = p; } path.forEach((q, i) => { c.globalAlpha = 0.55 * (1 - i / (path.length + 4)) * (0.7 + 0.3 * Math.sin(t * 10 - i)); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(nearX(q[0]), nearY(q[1]), 2.8, 0, 7); c.fill(); }); c.globalAlpha = 1; }
    for (const q of tb.ride) { const f = -0.86 + (OUT + 0.86) * q.t, r = onArc(f, 13); put(c, 'ball', r[0], r[1]); }
    /* pins that have just been hit light up */
    c.save(); c.globalCompositeOperation = 'lighter'; tb.pins.forEach((p, i) => { const k = tb.hit[i]; if (k > 0) { c.globalAlpha = k * 5; A.halo(c, CX + (p[0] - CX) * 1.011, CY + (p[1] - CY) * 1.011, 17, p[2] ? '#ff7a8a' : '#ffe9a0'); } }); c.restore();
    tb.wheels.forEach((q, i) => { const x = nearX(q.x), y = nearY(q.y); c.fillStyle = 'rgba(4,14,40,.4)'; c.beginPath(); c.arc(x + 5, y + 9, q.r * 0.86, 0, 7); c.fill(); put(c, i < 2 ? 'helm' : 'star', x, y, 1, q.a + (i > 1 ? Math.sin(t * 1.4 + i) * 0.12 : 0)); });
    tb.cups.forEach((f, i) => { const x = nearX(f.x), y = nearY(f.y), n = [1, 2, 3, 2, 1][i], k = f.t > 0 ? 1 + f.t * 0.16 : 1, st = f.t > 0.42 ? 1 : f.t > 0.14 ? 2 : f.t > 0 ? 1 : 0; if (f.t > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = f.t * 1.5; A.halo(c, x, y, n === 3 ? 110 : 78, '#ffe08a'); c.restore(); } put(c, 'clam' + n + '.' + st, x, y + 2, k, st ? 0 : Math.sin(t * 1.5 + i * 2) * 0.03); label(c, L.fmt(tb.coin * f.v * m), x, y + (n === 3 ? 49.5 : 37), { size: n === 3 ? 25 : 19, ol: 3, col: m > 1 ? '#ffe04a' : '#fff2d0', max: n === 3 ? 52 : 38 }); });
    tako(c, t, dt); reels(c, t); put(c, 'box', CX, 345); { const n = tb.queue.length; for (let i = 0; i < 8; i++) if (i < n) { const x = CX + (i - 3.5) * 22; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.9; A.halo(c, x, 391, 15, n > 8 ? '#ff7a3a' : '#8affea'); c.restore(); c.fillStyle = '#f2fffc'; c.beginPath(); c.arc(x, 391, 5, 0, 7); c.fill(); } if (n > 8) label(c, '+' + (n - 8), CX + 112, 391, { size: 20, ol: 3.4, col: '#ffe04a' }); }
    for (const b of tb.balls) { const x = nearX(b.x), y = nearY(b.y); c.fillStyle = 'rgba(4,14,40,.38)'; c.beginPath(); c.arc(x + 4, y + 8, R * 0.95, 0, 7); c.fill(); const v = Math.hypot(b.vx, b.vy); if (v > 420) { c.globalAlpha = 0.28; put(c, 'ball', x - b.vx * 0.011, y - b.vy * 0.011); c.globalAlpha = 0.14; put(c, 'ball', x - b.vx * 0.022, y - b.vy * 0.022); c.globalAlpha = 1; } put(c, 'ball', x, y); }
    for (let i = splash.length - 1; i >= 0; i--) { const q = splash[i]; q.t += dt; if (q.t > 0.5) { splash.splice(i, 1); continue; } c.globalAlpha = 1 - q.t * 2; if (q.t < 0.16) put(c, 'ball', nearX(q.x), 612 + q.t * 160, 1 - q.t * 3); c.strokeStyle = '#d8fbff'; c.lineWidth = 2; for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(nearX(q.x) + (j - 1.5) * 9, 606 - q.t * (60 + j * 34 % 50), 2.5 + j % 3 * 1.6, 0, 7); c.stroke(); } c.globalAlpha = 1; }
    /* what is left */
    put(c, 'ball', 519, 684, 1.45); label(c, L.fmt(own), 643, 685, { size: 44, ol: 5, col: own > 0 ? '#fff' : '#ff9a8a', max: 160 });
    /* the oar, and the mark where it was let go last */
    { const an = p => OAR.a0 + (OAR.a1 - OAR.a0) * p, a = an(shown) + (held && fired ? Math.sin(t * 60) * 0.004 : 0), q = an(L.save.set.oar || lastP); if (!held && L.save.seen.oar) { c.save(); c.translate(OAR.x + Math.cos(q) * (OAR.len + 58), OAR.y + Math.sin(q) * (OAR.len + 58)); c.rotate(q); c.fillStyle = INK; c.beginPath(); c.moveTo(-14, 0); c.lineTo(12, -15); c.lineTo(12, 15); c.fill(); c.fillStyle = '#ffe06a'; c.beginPath(); c.moveTo(-9, 0); c.lineTo(9, -10); c.lineTo(9, 10); c.fill(); c.restore(); } c.save(); c.translate(6, 12); c.globalAlpha = 0.3; c.restore(); if (held) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.4; A.halo(c, OAR.x + Math.cos(a) * 285, OAR.y + Math.sin(a) * 285, 90, '#ffd06a'); c.restore(); } put(c, 'oar', OAR.x, OAR.y, 1, a);
      if (!L.save.seen.oar && !held) { const y = 556 + Math.abs(Math.sin(t * 2.6)) * 60; c.save(); c.translate(1096, y); c.lineJoin = 'round'; c.beginPath(); c.moveTo(-15, -34); c.lineTo(15, -34); c.lineTo(15, 0); c.lineTo(34, 0); c.lineTo(0, 38); c.lineTo(-34, 0); c.lineTo(-15, 0); c.closePath(); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); c.fillStyle = '#ffe04a'; c.fill(); c.restore(); label(c, 'Push the oar down and hold it', 1078, 500, { size: 27, col: '#fff2c8', max: 300 }); } }
    for (let i = coins.length - 1; i >= 0; i--) { const q = coins[i]; q.t += dt; if (q.t < 0) continue; q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.t > 1.6 || q.y > 760) { coins.splice(i, 1); continue; } c.save(); c.translate(q.x, q.y); c.scale(Math.cos(q.t * 13 + q.r), 1); A.icon(c, 'coin', 0, 0, 25); c.restore(); }
    for (let i = pops.length - 1; i >= 0; i--) { const o = pops[i]; o.t += dt; if (o.t > o.l) { pops.splice(i, 1); continue; } c.globalAlpha = Math.min(1, (o.l - o.t) * 4); const z = L.outBack(Math.min(1, o.t * 6)), Y = o.y - o.t * (o.vy || 48), X = o.x + (o.it ? o.size * 0.5 : 0); if (o.it) L.gift(c, o.it, X - o.size * 0.55 - A.measure(c, o.s, o.size, 'comic') / 2, Y, o.size * 1.35 * z); label(c, o.s, X, Y, { size: o.size, ol: o.ol || 5, col: o.c, sc: z }); c.globalAlpha = 1; }
    c.restore();
    /* beside the machine, where the screen is wide enough: what pays on the left, what has been won on the right */
    if (w >= 1500) { const x = (w - 1280) / 4 + 2, W2 = (w - 1280) / 2 - 14, rows = [['tako', 'JACKPOT'], ['revives', ''], ['gem', ''], ['charm', ''], ['rice', ''], ['cup', ''], ['coin', '']]; c.fillStyle = 'rgba(6,20,48,.66)'; ui.rr(c, x - W2 / 2, 118, W2, 452, 14); c.fill(); c.strokeStyle = '#e8b04a'; c.lineWidth = 2.5; c.stroke(); rows.forEach((q, i) => { const y = 154 + i * 62; for (let j = 0; j < 3; j++) sym(c, q[0], x + (j - 1) * 37, y, 34); if (q[1]) T(c, q[1], x, y + 28, { f: 'comic', size: 19, ol: 3, col: '#ffe04a' }); });
      const x2 = w - x; c.fillStyle = 'rgba(6,20,48,.66)'; ui.rr(c, x2 - W2 / 2, 118, W2, 250, 14); c.fill(); c.strokeStyle = '#e8b04a'; c.stroke(); label(c, 'YOU WON', x2, 142, { size: 24, col: '#ffe9b0' }); const list = [['coins', got.coins], ['gems', got.gems]].concat(log.filter(q => q.it[0] !== 'coins' && q.it[0] !== 'gems').map(q => q.it)); list.slice(0, 5).forEach((q, i) => { L.gift(c, q, x2 - W2 / 2 + 28, 180 + i * 40, 34); T(c, L.fmt(q[1]), x2 - W2 / 2 + 52, 181 + i * 40, { al: 'left', size: 24, w: 800, ol: 3, col: '#fff', max: W2 - 60 }); }); }
    ui.wallet(c, w - 14, 30); ui.round(c, 'back', 58, 58, 42, 'back', '#c0392b', () => L.go('shop'), { snd: 'page' }); ui.round(c, 'more', 66, 648, 44, 'balls', '#3a9a4a', () => L.go('shop', { tab: 2 }), { label: '', pulse: own < 1 }); label(c, '+', 98, 676, { size: 46, ol: 6, col: '#8aff6a' });
    /* the whole corner takes hold of the oar */
    const hx = ox + 830 * K, hy = oy + 410 * K, map = (px, py) => { const X = (px - ox) / K - OAR.x, Y = (py - oy) / K - OAR.y, a = Math.atan2(Y, Math.max(120, X)); return L.clamp((a - OAR.a0) / (OAR.a1 - OAR.a0), 0, 1); };
    ui.hit('oar', hx, hy, w - hx, 720 - hy, null, { drag: (px, py, e) => { if (e === 'down') { held = true; fired = 0; pull = map(px, py); wait = 0.09; } else if (e === 'move') pull = map(px, py); else if (held) { held = false; if (!fired && e !== 'cancel') this.shoot(pull); } } });
  },
  key(k, on) { if (k === 'Escape') { if (on !== false) L.go('shop'); } else if (k === ' ' || k === 'ArrowDown') { if (on === false) held = false; else if (!held) { held = true; fired = 0; pull = L.save.set.oar || lastP; wait = 0; } } else if (on !== false && (k === 'ArrowLeft' || k === 'ArrowRight')) { const p = L.clamp((L.save.set.oar || lastP) + (k === 'ArrowLeft' ? -0.03 : 0.03), 0, 1); L.save.set.oar = lastP = p; if (held) pull = p; } }
};
})(typeof window !== 'undefined' ? window : globalThis);
