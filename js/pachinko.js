/* The pachinko machine. The table works on its own (so payouts can be measured), the screen draws it.
   Pull the oar down and let it go: that is one ball. How far it was pulled decides how far the ball flies. The treasure chest in the middle spins the reels,
   three clams pay 5 while they are shut and 10 while they are open, two anemones pay 25, and all of it counts as many times as there are balls in play, up to five. */
(function (G) {
'use strict';
const L = G.LVZ, D = L.D, PI = Math.PI;

/* ---------- the table ----------
   The machine is 942 by 720, y runs down. If a pin or an edge moves, run tools/art/pins.js and bake the board again: the picture has every pin on it.
   CX, CY: middle of the round field. RO: its rim. RI: the rail the balls come up behind. WX: from the middle to the straight side on the right.
   OUT: where that rail ends, as an angle above the horizontal. SEA: here a ball is lost */
const CX = 653, CY = 423, RO = 310, RI = 274, WX = 266, R = 5, RP = 4.3, GRAV = 873, OUT = 0.645, SEA = 668, TANO = Math.tan(OUT);
/* how deep a ball sits in the wall, and which way out of the field that is */
const wall = (x, y) => { const dx = x - CX, dy = y - CY, r = Math.hypot(dx, dy) || 1, d = r + R - (dy > 0 || (dx < 0 && -dy < -dx * TANO) ? RI : RO), e = dx + R - WX; return e > d ? [e, 1, 0] : [d, dx / r, dy / r]; };
const onRail = f => [CX - (RO - R) * Math.cos(f), CY - (RO - R) * Math.sin(f)];
/* rows of touching pins that lead the balls: distance from the middle line, height. All of them stand on both sides */
const CHAINS = [
  [[155, 238], [147, 250], [140, 263], [135, 277]], [[73, 240], [82, 251], [90, 265], [96, 281]], [[39, 229], [47, 240], [54, 254], [59, 269]], [[11, 294], [20, 307], [28, 323], [33, 341]],
  [[262, 345], [250, 355], [239, 371], [230, 388], [223, 405]], [[151, 355], [161, 366], [170, 383], [175, 401]], [[126, 355], [115, 367], [105, 385], [99, 404]],
  [[75, 500], [72, 510], [71, 541], [60, 558]], [[102.5, 493], [104, 508], [104, 541], [115, 558]]
];
const PINS = [[0, 223], [20, 223], [34, 249], [12, 249], [23, 270], [0, 270], [35, 291], [76, 319], [65, 340], [88, 340],
  [167, 273], [189, 273], [211, 273], [177, 294], [200, 294], [222, 294], [187, 315], [208, 315], [229, 315], [177, 336], [199, 336], [222, 336], [188, 355], [210, 355], [200, 375],
  [139, 378], [129, 398], [152, 398], [146, 420],
  [130, 461], [153, 461], [177, 461], [202, 461], [228, 461], [117, 482], [141, 482], [165, 482], [188, 482], [212, 482], [131, 503], [155, 503], [177, 503], [200, 503], [226, 503],
  [76, 575], [99, 575], [11, 514], [38, 514], [0, 536], [24, 536], [11, 557], [36, 557], [0, 575], [22, 575], [11.5, 595]];

/* The reels show five pictures. Three alike win, everything else wins nothing. w: how often in a thousand spins */
const WHEEL = [{ k: 'coin', w: 22 }, { k: 'gem', w: 22 }, { k: 'revives', w: 6 }, { k: 'food', w: 26 }, { k: 'charm', w: 18 }];
/* seconds: one spin, the time between two balls, the way up behind the rail */
const SPIN = 0.63, GAP = 0.55, RIDE = 0.5;

class Table {
  constructor() {
    this.balls = []; this.ride = []; this.gulp = []; this.ev = []; this.t = 0; this.queue = 0; this.spin = null; this.line = [2, 2, 2]; this.rest = 0; this.cool = 0; this.next = null;
    /* clams: shut they pay 5 and open, open they pay 10 and shut. Anemones pay 25 */
    this.cups = [[-166, 546, 0], [-87.5, 593, 1], [0, 632, 0], [87.5, 593, 1], [166, 546, 0]].map(q => ({ x: CX + q[0], y: q[1], sea: q[2], open: 0, t: 0 }));
    this.wheels = [[-116, 309, 15.5, 0], [116, 309, 15.5, 0], [-199, 433, 15.5, 0], [199, 433, 15.5, 0], [-111, 435, 21, 1], [111, 435, 21, 1]].map((q, i) => ({ x: CX + q[0], y: q[1], r: q[2], star: q[3], a: i * 0.7, s: 0 }));
    const P = this.pins = [], put = (x, y) => { if (!P.some(q => Math.hypot(q[0] - x, q[1] - y) < 6)) P.push([x, y]); }, both = (x, y) => { for (const s of x ? [-1, 1] : [1]) if (wall(CX + s * x, y)[0] < -6) put(CX + s * x, y); };
    for (const c of CHAINS) { const at = [0]; for (let i = 1; i < c.length; i++) at.push(at[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1])); const l = at[at.length - 1], n = Math.round(l / 8.9); for (let k = 0; k <= n; k++) { const d = l * k / n; let i = 1; while (i < c.length - 1 && at[i] < d) i++; const u = (d - at[i - 1]) / (at[i] - at[i - 1]); both(c[i - 1][0] + (c[i][0] - c[i - 1][0]) * u, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * u); } }
    for (const q of PINS) both(q[0], q[1]); put(CX - 180, 212); put(CX - 173, 220);
    /* solid edges: the chest, and the end of the rail with the flap that keeps balls from falling back */
    const B = this.bars = [], bar = (a, b, c, d) => { for (const s of [-1, 1]) B.push([CX + s * a, b, CX + s * c, d, 3]); }; bar(66, 357, 62, 366); bar(62, 366, 56, 493); bar(56, 493, 14, 498); bar(14, 500, 0, 516);
    { const a = onRail(OUT - 0.02), c = Math.cos(OUT), s = Math.sin(OUT); B.push([CX - (RI + 4) * c, CY - (RI + 4) * s, a[0], a[1], 4]); }
    this.hit = P.map(() => 0);
  }
  live() { return this.balls.length + this.ride.length; }
  mult() { return Math.max(1, Math.min(5, this.live())); }
  /* p: how far down the oar was, 0 to 1. Just under half way is right for the chest: less falls to the left, more flies to the right */
  launch(p) { const v = 380 + p * 190 + (Math.random() - 0.5) * 24; this.ride.push({ t: 0, v, l: RIDE * Math.sqrt(470 / v) }); this.cool = GAP; this.ev.push({ t: 'launch', p }); }
  step(dt) {
    this.cool -= dt;
    for (let i = this.ride.length - 1; i >= 0; i--) { const q = this.ride[i]; q.t += dt; if (q.t < q.l) continue; this.ride.splice(i, 1); const [x, y] = onRail(OUT); this.balls.push({ x, y, vx: Math.sin(OUT) * q.v, vy: -Math.cos(OUT) * q.v, hit: 0, age: 0, slow: 0, kick: 0 }); }
    for (let i = this.gulp.length - 1; i >= 0; i--) if ((this.gulp[i].t += dt) > 0.16) this.gulp.splice(i, 1);
    const n = Math.max(1, Math.round(dt * 240)); for (let i = 0; i < n; i++) this.sub(dt / n);
    this.reels(dt); for (let i = 0; i < this.hit.length; i++) if (this.hit[i] > 0) this.hit[i] -= dt; for (const f of this.cups) if (f.t > 0) f.t -= dt;
  }
  sub(dt) {
    this.t += dt; for (const m of this.wheels) { m.a += m.s * dt; m.s *= 1 - dt * 1.4; }
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i], y0 = b.y; b.age += dt; b.vy += GRAV * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.hit > 0) b.hit -= dt;
      const bump = (x, y, r, e, f, k) => { const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy), m = r + R; if (d >= m || d === 0) return false; const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = x + nx * m; b.y = y + ny * m; if (vn >= 0) return false; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; const vt = (b.vy * nx - b.vx * ny) * f; b.vx += vt * ny; b.vy -= vt * nx; if (vn < -40) { b.vx += (Math.random() - 0.5) * 26; if (b.hit <= 0) { b.hit = 0.05; this.ev.push({ t: k || 'pin', x, y, v: -vn }); } } return true; };
      const gone = e => { this.balls.splice(i, 1); this.ev.push(e); };
      /* into the chest: one spin of the reels */
      if (b.vy > 0 && Math.abs(b.x - CX) < 60 && y0 <= 362 && b.y > 362) { this.queue++; this.gulp.push({ x: b.x, vx: b.vx, t: 0 }); gone({ t: 'chest', x: b.x }); continue; }
      const q = this.cups.find(f => b.vy > 0 && y0 <= f.y && b.y > f.y && Math.abs(b.x - f.x) < (f.sea ? 13 : f.open ? 31 : 22)); if (q) { const m = this.mult(), v = q.sea ? 25 : q.open ? 10 : 5; q.t = 0.5; if (!q.sea) q.open ^= 1; gone({ t: 'cup', x: q.x, y: q.y, v, m, i: this.cups.indexOf(q) }); continue; }
      if (b.y > SEA || b.age > 25) { gone({ t: 'out', x: b.x }); continue; }
      for (let k = 0; k < this.pins.length; k++) { const p = this.pins[k]; if (p[0] - b.x > 10 || b.x - p[0] > 10 || p[1] - b.y > 10 || b.y - p[1] > 10) continue; if (bump(p[0], p[1], RP, 0.5, 0.12)) this.hit[k] = 0.14; }
      for (const s of this.bars) { const ax = s[2] - s[0], ay = s[3] - s[1], u = Math.max(0, Math.min(1, ((b.x - s[0]) * ax + (b.y - s[1]) * ay) / (ax * ax + ay * ay))), x = s[0] + ax * u, y = s[1] + ay * u; if (Math.abs(b.x - x) < 14 && Math.abs(b.y - y) < 14) bump(x, y, s[4], 0.35, 0.04, 'bar'); }
      /* wheels and starfish turn under the ball and carry it along */
      for (const m of this.wheels) if (Math.abs(b.x - m.x) < 36 && Math.abs(b.y - m.y) < 36) { const vx = b.vx, top = b.y < m.y; if (bump(m.x, m.y, m.r, m.star ? 0.35 : 0.45, 0.1, 'mill')) { m.s = Math.max(-9, Math.min(9, m.s + (top ? 1 : -1) * vx * 0.035)); if (m.star) b.vx += (Math.random() - 0.5) * 60 + (b.y < m.y - 12 ? (m.x < CX ? -22 : 22) : 0); } }
      { const [d, nx, ny] = wall(b.x, b.y); if (d > 0) { const vn = b.vx * nx + b.vy * ny; b.x -= nx * d; b.y -= ny * d; if (vn > 0) { b.vx -= 1.25 * vn * nx; b.vy -= 1.25 * vn * ny; } b.vx *= 1 - dt * 0.5; b.vy *= 1 - dt * 0.5; } }
      /* a ball that has come to rest gets a nudge, harder every time */
      if (Math.abs(b.vx) + Math.abs(b.vy) < 16) { if ((b.slow += dt) > 0.3) { b.slow = 0; const k = 90 + 50 * ++b.kick; b.vx += (Math.random() - 0.5) * 2 * k; b.vy -= 0.6 * k; } } else b.slow = 0;
    }
    for (let i = 0; i < this.balls.length; i++) for (let j = i + 1; j < this.balls.length; j++) { const a = this.balls[i], b = this.balls[j], dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > 10 || Math.abs(dy) > 10) continue; const d = Math.hypot(dx, dy); if (d >= R * 2 || d === 0) continue; const nx = dx / d, ny = dy / d, o = (R * 2 - d) / 2, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; if (v < 0) { a.vx += v * nx * 0.75; a.vy += v * ny * 0.75; b.vx -= v * nx * 0.75; b.vy -= v * ny * 0.75; } }
  }
  /* All three reels run up together, swing past their picture and settle, in two thirds of a second. Spins that are waiting follow at once. */
  roll() { let r = Math.random() * 1000; for (let i = 0; i < WHEEL.length; i++) { if (r < WHEEL[i].w) return [WHEEL[i].k, [i, i, i]]; r -= WHEEL[i].w; } let a; do a = [0, 0, 0].map(() => Math.floor(Math.random() * 5)); while (a[0] === a[1] && a[1] === a[2]); return [null, a]; }
  reels(dt) {
    if (!this.spin) { if (this.queue && (this.rest -= dt) <= 0) { this.queue--; const [k, line] = this.roll(); this.spin = { t: 0, k, line, from: this.line, go: [0, 0, 0].map(() => 2 + Math.floor(Math.random() * 2)) }; this.ev.push({ t: 'spin' }); } return; }
    const s = this.spin; s.t += dt; if (s.k && !s.done && s.t > 0.56) { s.done = 1; this.ev.push({ t: 'prize', k: s.k }); } if (s.t > SPIN) { this.line = s.line; this.spin = null; this.rest = 0.05; }
  }
}
/* three coins alike: more than half of what a wave pays, in a round number */
const nice = v => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.round(v / p / 5) * p * 5; };
L.Pachi = Table; L.WHEEL = WHEEL; L.pachi = { wall, onRail, CX, CY, RO, RI, WX, R, OUT, coins: w => Math.max(100, nice(D.waveCoins('classic', w, 1) * 0.6)) };
if (!L.ui) return;

/* ---------- the screen ---------- */
const A = L.A, ui = L.ui, T = A.text, INK = A.INK, sound = (k, o) => L.sound && L.sound.play(k, o), pick = a => a[Math.floor(Math.random() * a.length)], clamp = L.clamp;
const put = (c, n, x, y, k, r) => { const q = A.piece('ui/pk', n); if (q.none) return; c.save(); c.translate(x, y); if (r) c.rotate(r); if (k !== undefined && k !== 1) c.scale(k, k); A.put(c, q); c.restore(); };
const lights = (c, f) => { c.save(); c.globalCompositeOperation = 'lighter'; f(); c.restore(); };
const label = (c, s, x, y, o) => T(c, s, x, y, Object.assign({ f: 'comic', size: 24, ol: 4, col: '#fff' }, o));
const z = () => L.mode() === 'rising';
/* the oar: where it turns, how it lies at rest and pulled all the way down */
const OAR = { x: 764, y: 700, a0: -0.70, a1: -0.13, len: 170 }, SIGN = [171, 259], WIN = [171, 346, 53, 49], REEL = [39, 436, 17.5, 20];
let tb = null, held = false, py0 = 0, pull = 0, shown = 0, keys = 0, next = null, pops = [], wins = [], show = null, drops = [], look = [0, 0], blink = 3, joy = 0, shock = 0, msg = 0, help = null, sparks = [], bump = 0, last = 1;
const an = p => OAR.a0 + (OAR.a1 - OAR.a0) * p;
const sym = (c, k, x, y, s) => { if (k === 'food') { A.icon(c, 'rice', x - s * 0.17, y - s * 0.13, s * 0.78, { z: z() }); A.icon(c, 'cup', x + s * 0.24, y + s * 0.2, s * 0.6, { z: z() }); } else A.icon(c, k === 'charm' ? 'luck' : k, x, y, s); };
/* what the window shows, what is written under it, and what is handed out */
function prize(k) {
  const one = q => ({ g: { [q]: 1 }, ic: q, name: L.nameOf(q, L.mode()) }); if (k === 'coin') { const n = L.pachi.coins(Math.min(D.MAXWAVE.classic, L.save.classic.wave)); return { g: { coins: n }, ic: 'coin', name: L.fmt(n) + ' coins' }; }
  if (k === 'gem') return { g: { gems: 5 }, ic: 'gem', name: '5 gems' }; if (k === 'revives') return one('revives'); if (k === 'food') return one(pick(['rice', 'cup', 'rice', 'cup', 'feast', 'pot'])); return one(pick(['power', 'luck', 'wealth', 'haste', 'peace']));
}
/* the little shapes that light up one after another on the diver, all the way down to the chest: middle x, y, half width, sag, thickness */
const RIBS = [[0, 262, 44, 13, 10], [0, 284, 39, 13, 10], [0, 306, 32, 12, 9], [0, 327, 24, 10, 8]], FINS = [[-97, 262, -86, 306, -52, 322, 13], [-79, 300, -73, 334, -50, 348, 11]];
const rib = (c, q) => { c.beginPath(); c.moveTo(CX - q[2], q[1]); c.quadraticCurveTo(CX, q[1] + q[3] * 2 - q[4] * 0.6, CX + q[2], q[1]); c.quadraticCurveTo(CX, q[1] + q[3] * 2 + q[4] * 1.4, CX - q[2], q[1]); c.fill(); };
const fin = (c, q, s) => { c.beginPath(); c.moveTo(CX + s * q[0], q[1]); c.quadraticCurveTo(CX + s * (q[2] - q[6] * 0.7), q[3] + q[6] * 0.3, CX + s * q[4], q[5]); c.quadraticCurveTo(CX + s * (q[2] + q[6] * 0.7), q[3] - q[6] * 0.9, CX + s * q[0], q[1]); c.fill(); };

/* one reel is a strip of pictures that runs upwards */
function reels(c) {
  const s = tb.spin, [DX, Y, W, H] = REEL, won = show && show.t < 1.6; for (let i = 0; i < 3; i++) {
    const x = CX + (i - 1) * DX; c.save(); c.beginPath(); c.rect(x - W, Y - H, W * 2, H * 2); c.clip(); c.fillStyle = '#fffdf4'; c.fillRect(x - W, Y - H, W * 2, H * 2); let p = 0, n = 0; if (s) { n = s.go[i]; const u = s.t - 0.25; p = u < 0 ? (n - 0.3) * (s.t / 0.25) : n - 0.3 * Math.cos(u * 25) * Math.max(0, 1 - u / 0.38); }
    for (let j = Math.floor(p) - 1; j < p + 1.5; j++) { const k = !s ? tb.line[i] + j * 2 : j <= 0 ? s.from[i] + j : j >= n ? s.line[i] + j - n : s.from[i] + j * 2 + i, y = Y + (j - p) * 44; if (Math.abs(y - Y) < H + 24 && (s || !j)) sym(c, WHEEL[(k % 5 + 5) % 5].k, x, y, 35); }
    const g = c.createLinearGradient(0, Y - H, 0, Y + H); g.addColorStop(0, 'rgba(40,14,20,.5)'); g.addColorStop(0.22, 'rgba(40,14,20,0)'); g.addColorStop(0.8, 'rgba(40,14,20,0)'); g.addColorStop(1, 'rgba(40,14,20,.42)'); c.fillStyle = g; c.fillRect(x - W, Y - H, W * 2, H * 2); if (won && Math.sin(ui.t * 22) > 0) { c.fillStyle = 'rgba(255,214,70,.42)'; c.fillRect(x - W, Y - H, W * 2, H * 2); } c.restore();
  }
}
/* the octopus sits on the machine and follows the lowest ball with his eyes */
function tako(c, t, dt) {
  const face = joy > 0 ? 'tako.h' : shock > 0 ? 'tako.s' : blink < 0.12 ? 'tako.h' : 'tako', up = joy > 0 ? Math.abs(Math.sin(t * 12)) * 8 : Math.sin(t * 1.7) * 1.4; blink -= dt; if (blink < 0) blink = 2.5 + Math.random() * 3;
  let b = null; for (const q of tb.balls) if (!b || q.y > b.y) b = q; const X = 471, Y = 93, goal = show ? [-0.8, 0.8] : b ? [clamp((b.x - X) / 320, -1, 1), clamp((b.y - 60) / 420, -0.4, 1)] : [Math.sin(t * 0.7) * 0.6, 0.3]; for (const i of [0, 1]) look[i] += (goal[i] - look[i]) * Math.min(1, dt * 10);
  c.save(); c.beginPath(); c.rect(X - 200, -40, 400, 134); c.clip(); c.translate(X, Y + 6 - up); c.scale(0.66, 0.66); put(c, face, 0, 0); if (face !== 'tako.h') { const r = face === 'tako.s' ? 6 : 9.5; for (const d of [-1, 1]) { const x = d * 48 + look[0] * 9, y = -28 + look[1] * (face === 'tako.s' ? 7 : 4.5) + (face === 'tako.s' ? 0 : 3); c.fillStyle = '#1c0a22'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * 0.32, y - r * 0.36, r * 0.3, 0, 7); c.fill(); } } c.restore();
}
/* three short lessons, each with an arrow to what it is about */
const LESSONS = [
  ['Pull the oar down and let it go: that is one ball. The further down, the further it flies. Keep them coming, quick hands win here!', 826, 628, 0],
  ['The number in the helmet is how many balls are in play. All coins count that many times, up to five.', 560, 176, 0],
  ['Aim for the chest. It spins the reels, and three alike win a prize. The clams and the anemones pay coins.', 560, 388, 0]
];
function lesson(c, t) {
  const q = LESSONS[help.i], x = 471, y = help.i === 0 ? 330 : 560, w = 640, n = ui.lines(c, q[0], 27, w - 90), h = 74 + n.length * 33, k = L.outBack(Math.min(1, help.t * 5)); c.save(); c.translate(x, y); c.scale(k, k); ui.panel(c, -w / 2, -h / 2, w, h); n.forEach((s, i) => T(c, s, 0, -h / 2 + 42 + i * 33, { size: 27, w: 700, col: '#3a1a10' })); T(c, help.i < 2 ? 'Tap to go on' : 'Tap to play', 0, h / 2 - 16, { size: 19, w: 700, col: '#9a5a34' }); c.restore();
  const d = Math.sin(t * 6) * 9 - 6; c.save(); c.translate(q[1], q[2]); c.rotate(q[3]); c.translate(d, 0); c.lineJoin = 'round'; c.beginPath(); c.moveTo(-84, -13); c.lineTo(-30, -13); c.lineTo(-30, -32); c.lineTo(14, 0); c.lineTo(-30, 32); c.lineTo(-30, 13); c.lineTo(-84, 13); c.closePath(); c.strokeStyle = '#fff6dc'; c.lineWidth = 12; c.stroke(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.fillStyle = '#d8262a'; c.fill(); c.restore();
}

L.screens.pachinko = {
  art() { return ['ui/pk', 'ui/pkb']; },
  enter() { tb = this.table = new Table(); held = false; pull = shown = keys = joy = shock = bump = 0; last = 1; next = show = null; pops = []; wins = []; drops = []; sparks = [0, 1, 2].map(i => ({ a: i * 2.1, v: 3 + i, r: 1 })); help = L.save.seen.pull ? null : { i: 0, t: 0 }; L.sound.music('pachinko'); },
  /* whatever is still in play is played out at once: nothing is lost by leaving */
  leave() { if (tb) for (let i = 0; i < 9000 && (tb.live() || tb.queue || tb.spin); i++) { tb.step(1 / 30); this.events(true); } held = false; L.store(true); },
  shoot(p) { if (L.save.balls < 1) { sound('no'); if (ui.t - msg > 2) { msg = ui.t; ui.toast('Out of balls', 'balls', 'Waves pay balls. The shop sells 50 for 20 gems.'); } return; } if (tb.live() > 40) return; L.save.balls--; L.bump('balls1000'); L.save.set.oar = Math.round(p * 100) / 100; tb.launch(p); },
  /* the oar was let go. The machine needs half a second between two balls: a pull that comes sooner waits its turn */
  release(p) { held = false; pull = 0; keys = 0; if (p > 0.05) next = p; },
  events(quiet) {
    for (const e of tb.ev) switch (e.t) {
      case 'pin': case 'bar': case 'mill': if (!quiet) sound(e.t === 'mill' ? 'spoke' : 'pin', { v: clamp(e.v / 240, 0.25, 1) }); break; case 'launch': sound('launch'); break; case 'spin': if (!quiet) sound('spin'); break; case 'chest': if (!quiet) { shock = 0.3; sound('drop'); } break;
      case 'cup': L.save.coins += e.v * e.m; if (!quiet) { pops.push({ x: e.x, y: e.y - 14, s: '+' + e.v, m: e.m, t: 0 }); sound('cup' + e.v); } break;
      case 'out': if (!quiet) { drops.push({ x: e.x, t: 0 }); sound('plop'); } break;
      case 'prize': { const q = prize(e.k); L.give(q.g, L.mode()); if (!quiet) wins.push(q); break; }
    } tb.ev.length = 0;
  },
  draw(c, dt) {
    const w = ui.w, t = ui.t, K = Math.min(1, w / 942), ox = w / 2 - 471 * K, oy = (720 - 720 * K) / 2, own = L.save.balls, sx = x => ox + x * K, sy = y => oy + y * K;
    if (keys && held) { pull = Math.min(1, (keys += dt) * 0.75 - 0.75); } if (next !== null && tb.cool <= 0) { const p = next; next = null; this.shoot(p); } tb.step(Math.min(dt, 0.05)); this.events(); const m = tb.mult(), live = tb.live();
    shock = Math.max(0, shock - dt); joy = Math.max(0, joy - dt); bump = Math.max(0, bump - dt * 5); if (m !== last) { bump = 1; last = m; } shown += ((held ? pull : 0) - shown) * Math.min(1, dt * 40);
    if (!show && wins.length) { show = Object.assign({ t: 0 }, wins.shift()); joy = 2.2; sound('winner'); } if (show) { show.t += dt; if (show.t > (wins.length ? 2.2 : 2.95)) show = null; }
    c.fillStyle = '#05070f'; c.fillRect(0, 0, w, 720); c.save(); c.translate(ox, oy); c.scale(K, K); const bd = A.piece('ui/pkb', 'all'); if (!bd.none) c.drawImage(bd.c, bd.sx, bd.sy, bd.sw, bd.sh, bd.ox, bd.oy, bd.w, bd.h);

    /* ---------- left: what you own, the prize window, its name ---------- */
    const on = show && show.t < 2.8, flash = on && Math.floor(show.t / 0.13) % 2; T(c, L.fmt(L.save.coins), 190, 161, { size: 25, w: 800, col: '#33201a', max: 104 }); T(c, L.fmt(L.save.gems), 190, 201, { size: 25, w: 800, col: '#33201a', max: 104 }); A.icon(c, 'coin', 110, 160, 37); A.icon(c, 'gem', 110, 200, 37);
    label(c, 'WINNER', SIGN[0], SIGN[1] + 1, on ? { size: 31, ol: 3, col: flash ? '#8affb4' : '#ff5a44', oc: flash ? '#0c4a30' : '#4a0c10' } : { size: 31, ol: 2.5, col: '#8f86a4', oc: '#1a1030' });
    { const [X, Y, W, H] = WIN; c.save(); c.beginPath(); c.rect(X - W, Y - H, W * 2, H * 2); c.clip(); c.fillStyle = '#0a0710'; c.fillRect(X - W, Y - H, W * 2, H * 2); const s = show ? clamp((show.t - 0.1) / 0.2, 0, 1) * (1 - clamp((show.t - 2.42) / 0.5, 0, 1)) : 0; if (s > 0) { lights(c, () => { c.globalAlpha = 0.5 + 0.2 * Math.sin(t * 8); A.halo(c, X, Y, 66, '#ff8a3a'); }); L.gift(c, [show.ic === 'coin' ? 'coins' : show.ic === 'gem' ? 'gems' : show.ic, 1], X, Y + 2, 80 + 3 * Math.sin(t * 7)); }
      const d = W * (1 - Math.cos(s * PI)) / 2; put(c, 'door', X - d, Y); c.save(); c.translate(X + d, Y); c.scale(-1, 1); put(c, 'door', 0, 0); c.restore(); const g = c.createLinearGradient(0, Y - H, 0, Y - H + 16); g.addColorStop(0, 'rgba(10,4,16,.6)'); g.addColorStop(1, 'rgba(10,4,16,0)'); c.fillStyle = g; c.fillRect(X - W, Y - H, W * 2, 16); c.restore();
      if (on) lights(c, () => { for (let i = 0; i < 16; i++) { const k = i % 4, f = i >> 2, a = -1 + k * 0.5, p = f === 0 ? [a, -1] : f === 1 ? [1, a] : f === 2 ? [-a, 1] : [-1, -a]; c.globalAlpha = (i + flash) % 2 ? 0.95 : 0.12; A.halo(c, X + p[0] * 66, Y + p[1] * 61, 22, i % 2 ? '#5affa0' : '#ff5a4a'); } }); }
    if (show && show.t < 2.1) T(c, show.name.toUpperCase(), 171, 453, { size: 23, w: 800, col: '#33201a', max: 176 });

    /* ---------- lights on the diver: down the ribs, and from the shoulders to the hands ---------- */
    if (!L.calm) lights(c, () => { c.fillStyle = '#ff3a24'; const k = t / 0.4; RIBS.forEach((q, i) => { const f = ((k - i * 0.25) % 1 + 1) % 1; c.globalAlpha = f < 0.4 ? 0.85 : 0.06; rib(c, q); }); FINS.forEach((q, i) => { c.globalAlpha = (k + i * 0.5) % 1 < 0.5 ? 0.85 : 0.06; fin(c, q, 1); fin(c, q, -1); }); });
    lights(c, () => tb.pins.forEach((p, i) => { const k = tb.hit[i]; if (k > 0) { c.globalAlpha = k * 5; A.halo(c, p[0], p[1], 15, '#ffe9a0'); } }));

    /* ---------- pockets, wheels, chest ---------- */
    tb.cups.forEach((f, i) => { const k = 1 + Math.max(0, f.t) * 0.22; if (f.t > 0) lights(c, () => { c.globalAlpha = f.t * 1.4; A.halo(c, f.x, f.y, 64, '#ffd07a'); }); if (f.sea) put(c, 'anem', f.x, f.y, k, Math.sin(t * 1.6 + i) * 0.03); else put(c, 'clam.' + (f.t > 0.42 ? 1 : f.open ? 0 : 2), f.x, f.y, k); });
    tb.wheels.forEach(q => { c.fillStyle = 'rgba(2,8,24,.45)'; c.beginPath(); c.arc(q.x - 3, q.y + 5, q.r * (q.star ? 0.8 : 1), 0, 7); c.fill(); put(c, q.star ? 'star' : 'helm', q.x, q.y, q.star ? 1.12 : 0.5, q.a); });
    for (const q of tb.gulp) put(c, 'ball', q.x + q.vx * q.t * 0.5, 362 + q.t * 200, 0.62); reels(c); put(c, 'chest', CX, 436); label(c, 'SPIN', CX, 392, { size: 29, ol: 3.4, col: show && Math.sin(t * 22) > 0 ? '#fff6a0' : '#ffd24a', oc: '#3a1010' });
    if (tb.queue) lights(c, () => { for (let i = 0; i < Math.min(5, tb.queue); i++) A.halo(c, CX + (i - 2) * 17, 471, 13, '#8affea'); });

    /* ---------- the balls: up behind the rail, then down through the pins ---------- */
    for (const q of tb.ride) { const s = q.t / q.l, at = u => onRail(-1.08 + (OUT + 1.08) * (1.55 * u - 0.55 * u * u)), a = at(s); for (let i = 3; i > 0; i--) if (s > i * 0.035) { const b = at(s - i * 0.035); c.globalAlpha = 0.3 - i * 0.08; put(c, 'ball', b[0], b[1], 0.6); } c.globalAlpha = 1; put(c, 'ball', a[0], a[1], 0.62); }
    for (const b of tb.balls) { c.fillStyle = 'rgba(2,8,24,.42)'; c.beginPath(); c.arc(b.x - 2.5, b.y + 4.5, R * 0.95, 0, 7); c.fill(); if (Math.hypot(b.vx, b.vy) > 110) for (let i = 3; i > 0; i--) { c.globalAlpha = 0.34 - i * 0.09; put(c, 'ball', b.x - b.vx * i * 0.011, b.y - b.vy * i * 0.011, 0.62 - i * 0.06); } c.globalAlpha = 1; put(c, 'ball', b.x, b.y, 0.62); }
    for (let i = drops.length - 1; i >= 0; i--) { const q = drops[i]; q.t += dt; if (q.t > 0.22) { drops.splice(i, 1); continue; } c.globalAlpha = 1 - q.t * 4.4; put(c, 'ball', q.x, SEA + q.t * 40, 0.62 - q.t); c.globalAlpha = 1; }

    /* ---------- how many balls are in play: that many times all coins count. The balls fly past behind the helmet ---------- */
    put(c, 'helmet', CX, 187); for (let i = 0; i < 10; i++) { const a = (i - 4.5) * 0.158; label(c, 'MULTIPLIER'[i], CX + Math.sin(a) * 66, 191 - Math.cos(a) * 66, { size: 18, ol: 2, col: '#ffdf8a', oc: '#3a0a10', rot: a }); } { const s = 1 + bump * 0.3, hot = m === 5; lights(c, () => { c.globalAlpha = 0.16 + m * 0.05; A.halo(c, CX, 187, 60, hot ? '#ffe04a' : '#ff6a4a'); }); for (const o of [{ ol: 8, oc: '#fff8e4' }, { ol: 4, oc: INK }]) { const q = Object.assign({ f: 'brush', col: hot ? '#f2ff3e' : '#ff4a3a', sc: s }, o); T(c, '×', CX - 21, 195, Object.assign({}, q, { size: 31 })); T(c, String(m), CX + 9, 186, Object.assign({}, q, { size: 53 })); }
      if (m > 1 && !L.calm) lights(c, () => { for (const q of sparks.slice(0, m > 4 ? 3 : m > 2 ? 2 : 1)) { q.a += q.v * dt; if (Math.random() < dt * 0.7) q.v = (Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 3); const k = 0.6 + 0.4 * Math.sin(t * 17 + q.a * 3); for (let i = 0; i < 4; i++) { const a = q.a - Math.sign(q.v) * i * 0.13; c.globalAlpha = k * (0.9 - i * 0.22); A.halo(c, CX + Math.cos(a) * 50, 187 + Math.sin(a) * 50, 24 - i * 4, '#ffe23a'); } } }); }
    tako(c, t, dt);

    /* ---------- how many balls are left, the oar ---------- */
    T(c, L.fmt(own), 681, 700, { size: 27, w: 800, col: own ? '#33201a' : '#c0281e', max: 112 });
    { const p = L.save.set.oar; if (p !== undefined && L.save.seen.pull) { const a = an(p); c.save(); c.translate(OAR.x + Math.cos(a) * 128, OAR.y + Math.sin(a) * 128); c.rotate(a); c.beginPath(); c.moveTo(-15, -4); c.lineTo(15, -4); c.lineTo(15, 4); c.lineTo(-15, 4); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.fillStyle = '#ffe06a'; c.fill(); c.restore(); } put(c, 'oar', OAR.x, OAR.y, 1, an(shown)); }

    /* ---------- wins ---------- */
    for (let i = pops.length - 1; i >= 0; i--) { const o = pops[i]; o.t += dt; if (o.t > 0.98) { pops.splice(i, 1); continue; } const u = Math.min(1, o.t / 0.66), Y = o.y - 46 * (1 - (1 - u) * (1 - u)), a = clamp((0.68 - o.t) * 7, 0, 1), b = clamp((0.98 - o.t) * 12, 0, 1), k = 1 + 0.25 * Math.max(0, 1 - o.t * 9); c.globalAlpha = a; if (a > 0) { A.icon(c, 'coin', o.x, Y - 16, 66 * k); for (const q of [{ ol: 7.5, oc: '#fff8e4' }, { ol: 0 }]) T(c, o.s, o.x - 2, Y + 14, Object.assign({ f: 'brush', size: 31, col: '#a8141c', sc: k }, q)); } c.globalAlpha = b; for (const q of [{ ol: 7.5, oc: '#fff8e4' }, { ol: 4, oc: INK }]) T(c, '×' + o.m, o.x + 48, Y + 12, Object.assign({ f: 'brush', size: 31, col: o.m > 4 ? '#e8ff3a' : '#ff8a4a', sc: k }, q)); c.globalAlpha = 1; }
    if (show && show.t < 2.1) { c.globalAlpha = clamp(show.t * 9, 0, 1) * clamp((2.1 - show.t) * 8, 0, 1) * (0.62 + 0.38 * Math.cos((show.t - 0.14) * PI * 2 / 0.57)); T(c, 'WINNER!', CX, 287, { f: 'brush', size: 124, ol: 11, od: 5, g: ['#ff7a4a', '#c8101c', '#7a0814'], max: 486 }); c.globalAlpha = 1; }
    c.save(); c.translate(166, 566); { const s = ui.press('help'); c.scale(s, s); put(c, 'help', 0, 0); label(c, 'HELP', 0, 1, { size: 43, ol: 3, col: '#ffdf9a', oc: '#2a0c10' }); } c.restore(); if (help) { help.t += dt; lesson(c, t); } c.restore();

    /* ---------- what can be touched ---------- */
    if (help) { const go = () => { if (help.t < 0.25) return; help = help.i < 2 ? { i: help.i + 1, t: 0 } : null; L.save.seen.pull = 1; }; ui.hit('lesson', 0, 0, w, 720, go, { snd: 'page' }); ui.round(c, 'done', sx(62), sy(662), 41 * K, 'ok', '#2f9a44', null); return; }
    /* the oar can be pulled from anywhere on the right */
    const hx = sx(700), hy = sy(200); ui.hit('oar', hx, hy, w - hx, 720 - hy, null, { drag: (px, py, e) => { if (e === 'down') { held = true; keys = 0; py0 = py; pull = 0; sound('grip'); } else if (e === 'move') pull = clamp((py - py0) / (150 * K), 0, 1); else if (held) this.release(e === 'cancel' ? 0 : pull); } });
    ui.round(c, 'more', sx(381), sy(655), 28 * K, 'balls', '#3a9a4a', () => L.go('shop', { tab: 2 }), { pulse: own < 1 }); label(c, '+', sx(401), sy(673), { size: 34 * K, ol: 5, col: '#8aff6a' }); ui.round(c, 'done', sx(62), sy(662), 41 * K, 'ok', '#2f9a44', () => L.go('shop'), { snd: 'page' });
    ui.hit('help', sx(88), sy(530), 156 * K, 72 * K, () => { help = { i: 0, t: 0 }; }, { pad: 4, snd: 'page' });
  },
  key(k, on) { if (k === 'Escape') { if (on !== false) L.go('shop'); } else if (k === ' ' || k === 'ArrowDown' || k === 'Enter') { if (help) { if (on !== false) { const q = ui.hits.find(h => h.id === 'lesson'); if (q && q.fn) q.fn(); } } else if (on === false) { if (held && keys) this.release(pull); } else if (!held) { held = true; keys = 1; pull = 0; } } }
};
})(typeof window !== 'undefined' ? window : globalThis);
