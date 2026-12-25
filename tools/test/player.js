/* A pretend player for testing the difficulty. It sees what a person would see (who is near, where a blow will land) and presses the same buttons.
   load(dir): the rules of the game in `dir`, without pictures or sound.
   step(L, battle, frame, random, opt): what he does in this frame. opt.play: 'active' cuts, swipes and turns blows aside, 'mash' hammers the button, '' only stands and shoots.
   opt.skill: 0 to 1, how often he does the right thing in time. 0.5 is an average player, 0.85 a very good one. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

exports.load = function (dir) {
  const g = { console, Math, Date, JSON, setTimeout, clearTimeout };
  g.globalThis = g;
  const c = vm.createContext(g);
  for (const f of ['data', 'core', 'battle']) vm.runInContext(fs.readFileSync(path.join(dir, 'js', f + '.js'), 'utf8'), c, { filename: f });
  g.LVZ.store = () => {};          /* nothing is saved */
  return g.LVZ;
};

exports.step = function (L, b, i, rnd, opt) {
  const W = L.WORLD, h = b.hero, play = opt.play || '', skill = opt.skill === undefined ? 0.5 : opt.skill;
  const foes = b.units.filter(u => u.team === 1 && u.alive), S = b.mind || (b.mind = { next: 0, seen: {}, back: false });
  const gap = u => Math.abs(u.x - h.x);
  let near = 1e9; for (const u of foes) near = Math.min(near, u.x - h.x);
  /* he goes as far forward as his own people do */
  let front = 1500; for (const u of b.units) if (u.team === 0 && u.alive && u.k !== 'shoot' && !u.fly) front = Math.max(front, u.x);

  /* once he is hurt he falls back until he feels better */
  if (h.hp < h.mhp * 0.35) S.back = true;
  if (h.hp > h.mhp * 0.7) S.back = false;

  /* the wave is won: pick up what is left */
  if (b.state === 'won') { const q = b.drops.slice().sort((p, r) => Math.abs(p.x - h.x) - Math.abs(r.x - h.x))[0]; b.dir = q ? (Math.abs(q.x - h.x) < 30 ? 0 : q.x > h.x ? 1 : -1) : 0; return; }

  /* where to run: away when hurt, to the gate when it is attacked, to loot nobody guards, or towards them */
  let d = 0;
  const loot = b.drops.filter(q => q.t > 0.3 && Math.abs(q.x - h.x) < 700 && !foes.some(u => Math.abs(u.x - q.x) < 220)).sort((p, q) => Math.abs(p.x - h.x) - Math.abs(q.x - h.x))[0];
  const gate = h.x > W.front + 260 && foes.some(u => u.x < W.front + 170);
  if (S.back && near < 520) d = -1;
  else if (!S.back) {
    if (gate && !foes.some(u => gap(u) < 130)) d = -1;
    else if (loot && !foes.some(u => gap(u) < 240)) d = Math.abs(loot.x - h.x) < 30 ? 0 : loot.x > h.x ? 1 : -1;
    else if (foes.length && near > (play ? W.swordR * 0.72 : W.bowR * 0.92) && h.x < front) d = 1;
    else if (h.x > front + 200) d = -1;
  }
  b.dir = b.state !== 'fight' || h.x <= W.heroMin + 40 && d < 0 ? 0 : d;

  /* leadership early on, then allies and abilities as they come */
  if (b.lead.lv < 4 && b.lead.pts >= L.D.LEAD.cost[b.lead.lv - 1] && b.time < b.lead.lv * 25) b.leadUp();
  if (i % 12 === 0 && b.allies.length) b.call(Math.floor(rnd() * b.allies.length));
  if (i % 40 === 20 && b.abil.length && foes.filter(u => gap(u) < 400).length > 1) b.use(Math.floor(rnd() * b.abil.length));
  if (opt.eat && h.hp < h.mhp * 0.3 && b.cons.rice > 0) b.eat('rice');

  if (play === 'mash' && i % 5 === 0 && !S.back && foes.some(u => gap(u) < W.swordR + 18)) b.cut(0);
  if (play !== 'active') return;

  /* once for every danger: does he see it in time? */
  const once = key => { if (S.seen[key]) return false; S.seen[key] = 1; return true; };
  const turnAside = u => { if (!(h.sour > 0) && (h.atkT < 0 || h.atkT > 0.27)) { h.beat = null; b.cut(u.x >= h.x ? 1 : -1); } };
  for (const f of b.fx) {
    const key = f.k + (f.id || (f.id = Math.random())), side = (f.x - h.x) * -f.dir;
    if (f.k === 'zone' && f.wait < 0.34 && Math.abs(f.x - h.x) < f.r) { if (once(key) && rnd() < skill) b.special('dash', h.x >= f.x ? 1 : -1); }
    else if (f.k === 'quake' && side < 95 && side > 0) { if (once(key) && rnd() < skill) b.special('rise', 0); }
    else if (f.k === 'crescent' && Math.abs(f.x - h.x) < 110) { if (once(key) && rnd() < skill) b.special('dash', -f.dir); }
  }
  for (const u of foes) if (u.act) {
    const a = u.act, k = a.d.k, key = 'a' + u.uid + k + a.p + Math.round(b.time / 3), dx = gap(u); if (S.seen[key]) continue;
    const lands = k === 'pound' && a.p === 0 && a.t > a.d.wind - 0.25 && dx < a.d.r + 50 || k === 'jump' && a.p === 1 && a.t > 0.42 && Math.abs(a.far - h.x) < a.d.r;
    const comes = a.p === 1 && ((k === 'charge' || k === 'roll' || k === 'lunge') && dx < 130 || k === 'leap' && a.t > 0.28 && dx < 110 || k === 'blink' && a.t > 0.18 || k === 'dive' && a.t > 0.24);
    if (lands) { once(key); if (rnd() < skill) b.special('dash', h.x >= (k === 'jump' ? a.far : u.x) ? 1 : -1); }
    else if (comes) { once(key); if (rnd() < skill) { turnAside(u); S.next = b.time + 0.35; } }
  }
  for (const u of foes) if (u.atkT >= 0 && (u.big || u.area) && u.hits === 0 && u.wind - u.atkT < 0.16 && u.wind - u.atkT > 0 && gap(u) < u.r + 30) {
    if (!once('big' + u.uid + Math.round(b.time))) continue;
    if (rnd() < skill) { if (h.blade >= 1 && rnd() < 0.5) b.special('dash', h.x < u.x ? 1 : -1); else turnAside(u); S.next = b.time + 0.35; }
  }

  /* and in between, the sword: a chain on the beat, as well as he can, or a move when there are many */
  const close = foes.filter(u => gap(u) - (u.big ? 34 : 0) < W.swordR + 18 && !(u.fly && u.y > 95));
  if (b.time < S.next || !close.length || S.back) return;
  if (h.blade >= 1.6 && close.length >= 3 && !h.beat && h.atkT < 0) { b.special(rnd() < 0.5 ? 'slam' : 'rise', 0); S.next = b.time + 0.5; }
  else if (h.beat) {
    if (S.of !== h.beat) { S.of = h.beat; const r = rnd(); S.aim = L.BEATS.at[h.beat.k] + (r < skill * 0.55 ? (rnd() - 0.5) * 0.12 : r < 0.35 + skill * 0.6 ? (rnd() - 0.5) * 0.2 + 0.05 : rnd() < 0.5 ? -0.16 - rnd() * 0.08 : 0.3); }
    if (h.beat.t >= S.aim) { b.cut(0); S.next = b.time + 0.06; }
  }
  else if (!(h.sour > 0) && h.atkT < 0) { b.cut(0); S.next = b.time + 0.12 + rnd() * 0.25; }
};
