/* The battle rules. No drawing and no sound in here: the battle only keeps a list of
   things that happened (this.ev), which the renderer and the sound player read. */
(function (G) {
'use strict';
const L = G.LVZ, D = L.D;

const W = L.WORLD = { len: 3400, left: -560, gate: 300, front: 400, bell: 484, bridge: [700, 1170], towers: [-204, 634], reach: [855, 1312], towerY: 238, heroMin: -120, heroMax: 3270, spawn: 3490, bowR: 470, swordR: 132 };
/* How the hero fights. Sword and bow each have their own beat, so he cuts, knocks them back, and has an arrow on the string while the blade recovers.
   Three cuts: a jumping chop (one target, hard), a rising slash (everyone in front) and a spin (everyone around him).
   hit: when it lands, end: when he is free again, main: what the target takes, more: what others in reach take. */
const CUTS = L.CUTS = [{ hit: 0.2, end: 0.5, main: 1.25, more: 0.35 }, { hit: 0.15, end: 0.42, main: 1, more: 0.55 }, { hit: 0.18, end: 0.46, main: 0.9, more: 0.75 }];
const DRAW = L.DRAW = { hit: 0.3, end: 0.58 }, BEAT = 1.5, SWORDX = 1.7, BOWX = 2.75, REEL = 0.5, RUN = L.RUN = 288;
const SUPPORT = { heal: 1, buff: 1, smith: 1, gunsmith: 1, necro: 1 };

/* ---------- what a wave is made of ---------- */
L.waveBudget = function (mode, w) {
  return mode === 'rising' ? 12 + 5.4 * w + 0.19 * w * w : 9 + 3.4 * w + 0.12 * w * w;
};
L.buildWave = function (mode, w, lv, rnd) {
  const ids = D.WAVES[mode][w - 1].map(id => {
    if (mode === 'classic') {
      if (id === 'bat' && w >= 25) return 'batE';
      if (id === 'drum' && w > 50) return 'drumE';
      if (id === 'pipe' && w > 50) return 'pipeE';
    }
    return id;
  });
  const boss = (D.BOSS[mode][w] || []).slice();
  let budget = L.waveBudget(mode, w);
  for (const b of boss) budget -= D.EN[b].pts * 0.3;
  budget = Math.max(budget, L.waveBudget(mode, w) * 0.5);
  const norm = ids.filter(id => !D.EN[id].boss && !(boss.includes(id) && D.EN[id].pts > 20 && w <= 40));
  let sum = 0; const share = {};
  for (const id of norm) { const e = D.EN[id]; share[id] = Math.pow(e.pts, SUPPORT[e.k] ? 0.05 : 0.38); sum += share[id]; }
  const list = [];
  for (const id of norm) {
    const e = D.EN[id];
    let n = Math.round(budget * share[id] / sum / e.pts);
    if (SUPPORT[e.k]) n = Math.min(n, 1 + Math.floor(w / 16));
    n = Math.max(1, n);
    for (let i = 0; i < n; i++) list.push(id);
  }
  /* light ones lead, heavy ones build up through the wave */
  const keyed = list.map(id => {
    const p = D.EN[id].pts, late = Math.min(0.42, p / 60);
    return { id, k: late + rnd() * (1 - late * 0.75) };
  }).sort((a, b) => a.k - b.k);
  const squads = L.clamp(3 + Math.floor(w / 7), 3, 9);
  const per = Math.ceil(keyed.length / squads), out = [];
  const span = L.clamp(30 + w * 2.1, 30, 140);
  let t = 1.5;
  for (let s = 0; s < squads; s++) {
    let u = t; const rush = mode === 'classic' && w > 10 && !boss.length && s === squads - 1;      /* the last squad comes as one announced rush */
    keyed.slice(s * per, s * per + per).forEach((e, i) => { out.push({ t: u, id: e.id, rush: rush && !i ? 1 : 0 }); u += rush ? 0.2 + rnd() * 0.4 : 0.45 + rnd() * 0.95; });
    t += span / squads;
  }
  if (boss.length) {
    let bt = out[Math.max(0, Math.floor(out.length * 0.84) - 1)].t + 1;
    boss.forEach((id, i) => out.push({ t: bt + i * 2.2, id, boss: 1, first: i === 0 }));
  }
  out.sort((a, b) => a.t - b.t);
  return out;
};

let UID = 1;
class Battle {
  /* cfg: mode, wave, lv, hero{hp,sword,bow,swordLv,bowLv}, lead, gate, archers, archersLv, bell, legion, sky, undeath,
          allies[{id,lv}], abil[{id,lv}], charm, cons{}, dbl, bonus, seed */
  constructor(cfg) {
    this.cfg = cfg; this.mode = cfg.mode; this.wave = cfg.wave; this.lv = cfg.lv || 1;
    this.rnd = L.rng(cfg.seed || 12345);
    this.units = []; this.shots = []; this.drops = []; this.fx = []; this.ev = [];
    this.time = 0; this.state = 'fight'; this.dir = 0;
    this.fxc = {}; if (cfg.charm) D.CH[cfg.charm].fx.forEach(f => this.fxc[f.split(':')[0]] = f.split(':')[1] || true);
    const h = cfg.hero;
    this.hero = {
      hero: true, uid: UID++, id: 'hero', team: 0, x: cfg.bonus ? 950 : 250, z: 0, y: 0, hp: h.hp, mhp: h.hp, face: 1, scale: 1, r: W.swordR,
      anim: 'idle', at: 0, atkT: -1, atk: '', cdT: 0, swT: 0, bwT: 0, vx: 0, seq: 0, calm: 9, flash: 0, safe: 0, slowT: 0, ghost: !!cfg.bonus, alive: true, hitDone: false, combo: 0, moving: 0
    };
    this.gate = { hp: cfg.gate, mhp: cfg.gate, x: W.gate, flash: 0, touched: false, calm: 9 };
    this.lead = { lv: cfg.lead, pts: 0, spent: 0 }; this.lastIn = 0;
    this.abil = cfg.abil.map(a => ({ id: a.id, lv: a.lv, def: D.AB[this.mode][a.id], cdT: D.AB[this.mode][a.id].cd }));
    this.allies = cfg.allies.map(a => ({ id: a.id, lv: a.lv, def: D.AL[this.mode][a.id], cdT: 0 }));
    this.cons = Object.assign({ rice: 0, feast: 0, cup: 0, pot: 0 }, cfg.cons);
    this.used = { rice: 0, feast: 0, cup: 0, pot: 0, revives: 0 };
    this.got = { coins: 0, gems: 0, balls: 0, presents: [] };
    this.stat = { swordK: 0, cutK: 0, lan: 0, oni: 0, spider: 0, shogun: 0, called: 0, calledIds: {}, heroHits: 0, armedF: 0, armedA: 0, killed: 0 };
    this.script = cfg.script || L.buildWave(this.mode, this.wave, this.lv, this.rnd);
    this.next = 0; this.total = this.script.length; this.killed = 0;
    this.totalPts = this.script.reduce((s, e) => s + D.EN[e.id].pts, 0) || 1;
    this.purse = D.waveCoins(this.mode, this.wave, this.lv) * (cfg.bonus ? 0.5 : 1);
    this.drowseT = 0; this.deathlessT = 0; this.archT = [0.6, 1.2]; this.bellT = 5; this.legionT = 14; this.skyT = 20;
    const wv = this.wave - 1, rl = this.lv - 1;
    this.eHp = (this.mode === 'rising' ? 1 + 0.017 * wv : 1 + 0.004 * wv) * (1 + 0.13 * rl);
    this.eDmg = (this.mode === 'rising' ? 1 + 0.015 * wv : 1) * (1 + 0.09 * rl) * (this.fxc.peace ? 0.5 : 1);
    if (this.fxc.giant) this.addGiant(this.fxc.giant);
    if (this.fxc.horde) for (let i = 0; i < 9; i++) { const u = this.addAlly(i % 3 === 0 ? 'ghost' : 'zed', this.sideLv('zed', 4)); u.x = 520 + i * 34; }
    if (this.fxc.peace) for (let i = 0; i < 5; i++) this.addChicken(480 + i * 70);
    this.say(this.mode === 'rising' ? 'the living' : 'here they', this.mode === 'rising' ? 'attack!' : 'come!', cfg.bonus ? 'BONUS WAVE' : 'WAVE ' + this.wave + (this.lv > 1 ? '–' + this.lv : ''));
  }
  sideLv(id, least) { const a = this.cfg.levels && this.cfg.levels[id]; return Math.max(least, a || 1); }
  say(a, b, c, boss) { this.ev.push({ t: 'say', a, b, c, boss }); }
  e(t, o) { o = o || {}; o.t = t; this.ev.push(o); }

  /* ---------- making units ---------- */
  base(id, team, d, hp, dmg) {
    const rnd = this.rnd;
    return {
      uid: UID++, id, team, d, name: d.name, x: 0, z: (rnd() - 0.5) * 54, y: d.fly || 0, hp, mhp: hp, dmg, r: d.r * (0.86 + rnd() * 0.2), r2: d.r2 || 0,
      cd: d.cd, cdT: rnd() * 0.3, sp: d.sp * (0.93 + rnd() * 0.14), k: d.k || '', fly: d.fly || 0, low: d.low, tall: d.tall, stiff: d.stiff, heavy: d.heavy, area: d.area, kb: d.kb || 0, big: d.big, boss: d.boss,
      shield: d.shield || 0, freeze: d.freeze || 0, slow: d.slow || 0, gun: d.gun, multi: d.multi || 1, split: d.split || 0, one: d.one, horse: d.horse, buff: d.buff || 0,
      face: team ? -1 : 1, scale: 1, anim: 'walk', at: rnd() * 2, atkT: -1, atkD: 0, wind: 0, hits: 0, tgt: null, ranged: false,
      slowT: 0, slowF: 1, frozen: 0, frostSafe: 0, burnT: 0, burnD: 0, root: 0, kv: 0, stun: 0, flash: 0, alive: true, dieT: 0, boost: 0, armed: 0, born: 0, pts: d.pts || 0, thinkT: 0
    };
  }
  addAlly(id, lv, x) {
    const d = D.AL[this.mode][id], i = Math.min(lv, d.hp.length) - 1;
    const u = this.base(id, 0, d, d.hp[i], d.dmg[i]);
    u.x = x === undefined ? W.gate + 20 : x; u.lv = lv;
    if (this.fxc.haste) { u.sp *= 1.4; u.cd *= 0.68; u.hasted = 1; }
    this.units.push(u); return u;
  }
  addGiant(id) {
    const d = D.AL[this.mode][id], w = this.wave, k = { general: 1.7, rider: 1.3, iron: 1.5, oni: 1.4 }[id] || 1;
    const u = this.base(id, 0, d, (900 + 130 * w + 2.4 * w * w) * k, (26 + 3.4 * w) * (id === 'rider' ? 3 : 1));
    u.x = 640; u.scale = 1.75; u.giant = 1; u.area = 1; u.stiff = 1; u.big = 1; u.kb = Math.max(u.kb, 46); u.r *= 1.5; u.sp *= 0.9; u.cd = Math.max(0.8, u.cd); u.one = 0; u.k = u.k === 'dual' ? '' : u.k;
    this.units.push(u); return u;
  }
  addChicken(x) {
    const u = this.base('chicken', 0, { name: 'Chicken', r: 36, cd: 0.5, sp: 130 }, 45, 3 + this.wave * 0.2);
    u.x = x; this.units.push(u); this.e('chicken', { x }); return u;
  }
  addFlock(id, x) {
    const teng = id === 'tenF', lv = this.cfg.skyLv || 1;
    const u = this.base(id, 0, D.EN[id], teng ? 500 + 250 * lv : 40 + 25 * lv, teng ? 35 + 15 * lv : 6 + 4 * lv);
    u.x = x; u.y = u.fly = 105; u.low = 1; this.units.push(u); return u;
  }
  addEnemy(id, x, isBoss) {
    const d = D.EN[id];
    let hp = d.hp * this.eHp, dmg = d.dmg * this.eDmg;
    if (this.mode === 'classic' && this.wave > 50 && (id === 'brB' || id === 'shB')) { hp *= 3.4; dmg *= 3; }
    const u = this.base(id, 1, d, hp, dmg);
    if (this.wave > 50 && id === 'brB') u.sp *= 1.5;
    u.x = x || W.spawn + this.rnd() * 30;
    if (isBoss && !d.boss) { u.hp = u.mhp = u.hp * (this.wave <= 10 ? 0.75 : 1.5); u.scale = 1.22; u.boss = 1; }
    if (d.boss) u.scale = 1;
    this.units.push(u); return u;
  }

  /* ---------- time ---------- */
  step(dt) {
    this.time += dt;
    const S = this.state;
    if (S === 'down' || S === 'over') return;
    if (S === 'won') { this.wonT -= dt; if (this.wonT <= 0) this.state = 'over'; }
    if (S === 'fight') this.spawn(dt);
    this.points(dt); this.timers(dt);
    this.stepHero(dt);
    for (const u of this.units) if (u.alive) this.stepUnit(u, dt);
    this.stepShots(dt); this.stepFx(dt); this.stepDrops(dt);
    for (let i = this.units.length - 1; i >= 0; i--) { const u = this.units[i]; if (!u.alive) { u.dieT += dt; if (u.dieT > 0.9) this.units.splice(i, 1); } }
    if (this.state === 'fight' && this.next >= this.script.length && !this.units.some(u => u.team === 1 && u.alive)) this.win();
  }
  win() { this.state = 'won'; this.wonT = 6.5; this.shots.length = 0; this.e('won'); }
  spawn(dt) {
    this.clock = (this.clock || 0) + dt;
    const foes = this.units.some(u => u.team === 1 && u.alive), sc = this.script;
    if (!foes && this.next < sc.length && sc[this.next].t - this.clock > 1.2 && this.clock > 2) this.clock = sc[this.next].t - 1.2;
    while (this.next < sc.length && sc[this.next].t <= this.clock) {
      const s = sc[this.next++]; this.addEnemy(s.id, 0, s.boss); this.lastIn = this.time;      /* once nobody new arrives, enemy healing slowly fades, so every battle ends */
      if (s.boss && s.first) this.say('big trouble', 'ahead!', '', true); else if (s.rush) this.say('a horde', 'breaks loose!', '');
    }
  }
  points(dt) {
    const l = this.lead, cap = D.LEAD.cap[l.lv - 1];
    if (this.state !== 'fight') return;
    if (l.pts < cap) l.pts = Math.min(cap, l.pts + D.LEAD.rate[l.lv - 1] * dt * (this.cfg.bonus ? 3 : 1));
  }
  leadUp() {
    const l = this.lead; if (l.lv >= 4 || this.state !== 'fight') return false;
    const c = D.LEAD.cost[l.lv - 1]; if (l.pts < c - 0.01) return false;
    l.pts -= c; l.lv++; this.e('leadup', { lv: l.lv }); return true;
  }
  timers(dt) {
    for (const a of this.abil) if (a.cdT > 0) a.cdT = Math.max(0, a.cdT - dt);
    for (const a of this.allies) if (a.cdT > 0) a.cdT = Math.max(0, a.cdT - dt);
    if (this.drowseT > 0) this.drowseT -= dt;
    if (this.deathlessT > 0) this.deathlessT -= dt;
    this.gate.flash = Math.max(0, this.gate.flash - dt); this.gate.calm += dt;
    if (this.state !== 'fight') return;
    const C = this.cfg;
    if (C.archers) for (let i = 0; i < (C.archersLv >= 4 ? 2 : 1); i++) {
      this.archT[i] -= dt;
      if (this.archT[i] <= 0) {
        const px = W.towers[i]; let best = null, bd = W.reach[i] - px;
        for (const u of this.units) if (u.team === 1 && u.alive) { const d = u.x - px; if (d > -60 && d < bd) { bd = d; best = u; } }
        if (best) { this.shoot({ x: px + 20, y: W.towerY + 40, team: 0, dmg: C.archers, tgt: best, kind: 'arrow', sp: 760 }); this.archT[i] = 1.35; this.e('twang', { x: px, soft: 1, tower: i }); }
        else this.archT[i] = 0.2;
      }
    }
    if (C.bell) {
      this.bellT -= dt;
      if (this.bellT <= 0) {
        const near = this.units.filter(u => u.team === 1 && u.alive && u.x < W.gate + 780);
        if (near.length) { this.bellT = 8; this.e('bell', { x: W.gate }); near.forEach(u => this.hurt(u, C.bell, { by: 'bell' })); }
        else this.bellT = 0.4;
      }
    }
    if (C.legion) { this.legionT -= dt; if (this.legionT <= 0) { this.legionT = 27; this.say('grave', 'legion!', ''); for (let i = 0; i < C.legion; i++) { const u = this.addAlly(i % 3 === 2 ? 'zpike' : 'zed', this.sideLv('zed', 1), L.clamp(this.hero.x - 160 + i * 55, W.gate + 40, W.heroMax)); u.rise = 0.7; u.stun = 0.7; } } }
    if (C.sky) { this.skyT -= dt; if (this.skyT <= 0) { this.skyT = 31; this.say('sky', 'terror!', ''); for (let i = 0; i < C.sky; i++) this.addFlock(C.skyLv > 1 && i === 0 ? 'tenF' : 'bat', W.gate - 60 - i * 46); } }
    if (C.undeath) { for (const u of this.units) if (u.team === 0 && u.alive && u.hp < u.mhp) u.hp = Math.min(u.mhp, u.hp + C.undeath * dt); const h = this.hero; if (h.hp > 0 && h.hp < h.mhp) h.hp = Math.min(h.mhp, h.hp + C.undeath * 0.5 * dt); }
  }

  /* ---------- the hero ---------- */
  stepHero(dt) {
    const h = this.hero; h.at += dt; h.calm += dt;
    if (h.flash > 0) h.flash -= dt; if (h.safe > 0) h.safe -= dt; if (h.slowT > 0) h.slowT -= dt; if (h.swT > 0) h.swT -= dt; if (h.bwT > 0) h.bwT -= dt;
    if (h.calm > 4 && h.hp > 0 && h.hp < h.mhp) h.hp = Math.min(h.mhp, h.hp + h.mhp * 0.022 * dt);
    const slow = h.slowT > 0 ? 0.55 : 1;
    /* he is at full speed in a tenth of a second and stops with a short skid */
    { const want = this.dir * RUN * slow, k = (this.dir ? 3000 : 3400) * dt; h.vx += L.clamp(want - h.vx, -k, k); if (h.vx) h.x = L.clamp(h.x + h.vx * dt, W.heroMin, W.heroMax); }
    if (this.dir) {
      if (h.atkT >= 0 && !h.hitDone) { if (h.atk === 'sword') h.swT = 0.08; else h.bwT = 0.08; }      /* a cut he broke off is not lost */
      h.atkT = -1; h.face = this.dir; h.anim = 'run'; h.moving += dt; return;
    }
    h.moving = 0;
    if (h.ghost || this.state !== 'fight') { h.anim = 'idle'; h.atkT = -1; if (this.state === 'won') h.anim = 'cheer'; return; }
    if (h.atkT >= 0) {
      h.atkT += dt * slow;
      const sw = h.atk === 'sword', q = sw ? CUTS[h.combo] : DRAW;
      if (!h.hitDone && h.atkT >= q.hit) { h.hitDone = true; if (sw) this.heroSword(); else this.heroBow(); }
      if (h.atkT >= q.end) { h.atkT = -1; h.anim = 'idle'; }
      return;
    }
    h.anim = 'idle';
    if (h.swT > 0 && h.bwT > 0) return;
    /* flyers are for the bow; whatever is in reach is for the sword; everything else gets an arrow */
    let fly = null, fd = W.bowR, near = null, nd = W.swordR, far = null, rd = W.bowR, back = null, bd = W.bowR * 0.8, crowd = 0, sides = 0;
    for (const u of this.units) {
      if (u.team !== 1 || !u.alive) continue;
      const dx = u.x - h.x, ad = Math.abs(dx);
      if (u.fly) { if (ad < fd) { fd = ad; fly = u; } }
      else {
        const m = u.big ? 34 : 0;
        if (ad - m < W.swordR) { crowd++; sides |= dx < 0 ? 1 : 2; }
        if (ad - m < nd) { nd = ad - m; near = u; }
        if (dx > 0 && dx < rd) { rd = dx; far = u; }
        if (dx <= 0 && ad < bd) { bd = ad; back = u; }
      }
    }
    let t = null, sw = false;
    if (fly && h.bwT <= 0) t = fly; else if (near && h.swT <= 0) { t = near; sw = true; } else if (h.bwT <= 0) t = near || far || back;
    if (!t) return;
    h.face = t.x >= h.x ? 1 : -1; h.tgt = t; h.hitDone = false; h.atkT = 0; h.at = 0; h.anim = 'atk';
    if (sw) { h.atk = 'sword'; h.swT = BEAT; h.combo = sides === 3 || crowd > 2 ? 2 : h.seq++ % 3; this.e('swing', { x: h.x, k: h.combo }); }
    else { h.atk = 'bow'; h.bwT = BEAT; }
  }
  crit(team, base) { return this.rnd() < base + (team === 0 && this.fxc.power ? 0.32 : 0); }
  heroSword() {
    const h = this.hero, C = this.cfg.hero, q = CUTS[h.combo], spin = h.combo === 2, fire = C.swordLv >= 6, hit = [];
    for (const u of this.units) { if (u.team !== 1 || !u.alive || u.fly) continue; const d = (u.x - h.x) * h.face, r = W.swordR + 22 + (u.big ? 34 : 0); if (spin ? Math.abs(d) < r : d > -24 && d < r) hit.push([u === h.tgt ? -1 : Math.abs(d), u]); }
    if (h.combo === 0) this.e('stomp', { x: h.x + h.face * 26 });
    if (!hit.length) return;
    hit.sort((a, b) => a[0] - b[0]); this.stat.heroHits++; const crit = this.crit(0, 0.08), push = C.swordLv >= 4 ? 108 : 88;      /* a better blade knocks them further */
    hit.forEach(([, u], i) => this.hurt(u, C.sword * SWORDX * (i ? q.more : q.main * (crit ? 2 : 1)), { by: 'sword', crit: crit && !i, kb: push * (i ? 0.75 : 1), reel: REEL, dirn: spin ? (u.x >= h.x ? 1 : -1) : h.face, burn: fire ? C.sword * (i ? 0.15 : 0.22) : 0 }));
  }
  heroBow() {
    const h = this.hero, C = this.cfg.hero, t = h.tgt; if (!t || !t.alive) return;
    const crit = this.crit(0, 0.08);
    this.shoot({ x: h.x + h.face * 34, y: 92, team: 0, dmg: C.bow * BOWX * (crit ? 2 : 1), crit, tgt: t, kind: C.bowLv >= 6 ? 'fire' : 'arrow', boom: C.bowLv >= 6 ? 88 : 0, sp: 900, by: 'bow' });
    this.e('twang', { x: h.x });
  }

  /* ---------- everyone else ---------- */
  canHit(u, t) {
    if (t.fly && !t.low) return u.ranged || u.k === 'shoot' || u.k === 'bolt' || !!u.fly;
    if (t.tall) return u.ranged || u.k === 'shoot' || u.k === 'bolt' || u.r > 125 || !!u.fly;
    return true;
  }
  rate(u) {
    if (u.frozen > 0) return 0;
    let r = 1;
    if (u.slowT > 0) r *= u.slowF;
    if (u.team === 1 && this.drowseT > 0) r *= 0.34;
    return r;
  }
  stepUnit(u, dt) {
    u.born += dt;
    if (u.flash > 0) u.flash -= dt;
    if (u.rise > 0) u.rise -= dt;
    if (u.burnT > 0) { u.burnT -= dt; u.burnAcc = (u.burnAcc || 0) + u.burnD * dt; if (u.burnAcc >= 1) { const q = Math.floor(u.burnAcc); u.burnAcc -= q; this.hurt(u, q, { by: 'burn', quiet: 1 }); if (!u.alive) return; } }
    if (u.frozen > 0) { u.frozen -= dt; if (u.frozen <= 0) { u.slowT = Math.max(u.slowT, 1.2); u.slowF = 0.5; } }
    if (u.frostSafe > 0) u.frostSafe -= dt;
    if (u.slowT > 0) u.slowT -= dt;
    if (u.kv) { u.x += u.kv * dt; const s = Math.sign(u.kv); u.kv -= s * 620 * dt; if (Math.sign(u.kv) !== s) u.kv = 0; u.x = L.clamp(u.x, W.front - 40, W.spawn + 40); }
    if (u.stun > 0) { u.stun -= dt; u.anim = 'hit'; return; }
    const rate = this.rate(u); u.at += dt * rate;
    if (rate === 0) return;
    if (u.cdT > 0) u.cdT -= dt * rate;
    if (u.atkT >= 0) return this.swing(u, dt * rate);
    if (u.root > 0) u.root -= dt;
    if (u.k === 'bomb') return this.stepBomb(u, dt * rate);
    if (u.k === 'rush') return this.stepRush(u, dt * rate);
    if (u.sup && this.units.some(o => o !== u && o.team === u.team && o.alive && !o.sup && !SUPPORT[o.k] && o.k !== 'bomb' && o.k !== 'rush')) { u.r = u.sup.r; u.k = u.sup.k; u.dmg = u.sup.dmg; u.sup = null; }
    if (SUPPORT[u.k]) return this.stepSupport(u, dt * rate);
    this.fight(u, dt * rate);
  }
  /* nearest opponent this unit is able to hit; dist is measured forward */
  seek(u, reach) {
    const back = u.team ? 14 : 90; let best = null, bd = reach;
    const d = u.team ? -1 : 1, fav = u.k === 'shoot' && u.team === 0;
    for (const t of this.units) {
      if (t.team === u.team || !t.alive || !this.canHit(u, t)) continue;
      const f = (t.x - u.x) * d - (t.big ? 26 : 0); if (f < -back || f > reach) continue;
      const s = (fav && t.fly && !t.low) ? f - 900 : f < 0 ? -f * 0.5 : f;
      if (s < bd) { bd = s; best = t; }
    }
    if (u.team === 1) { const h = this.hero; if (h.hp > 0 && !h.ghost) { const f = (h.x - u.x) * d; if (f >= -back && f < bd) { best = h; } } }
    return best;
  }
  fight(u, dt) {
    const shooter = u.k === 'shoot';
    u.ranged = false;
    if (u.team === 1 && u.x > W.len - 120) return this.walk(u, dt);      /* come through the portal before picking a fight */
    let t = this.seek(u, u.r);
    if (!t && u.r2) { u.ranged = true; t = this.seek(u, u.r2); if (!t) u.ranged = false; else if (u.cdT > 0) { /* keep closing in while the hand is busy */ this.walk(u, dt); return; } }
    const atGate = u.team === 1 && u.x - W.front <= Math.max(26, u.r * 0.62) && (!shooter || u.x - W.front < u.r * 0.8);
    if (!t && !atGate) return this.walk(u, dt);
    u.anim = 'idle';
    if (t) u.face = Math.abs(t.x - u.x) > 6 ? (t.x > u.x ? 1 : -1) : u.face;
    if (u.cdT > 0) return;
    u.tgt = t; u.atkT = 0; u.hits = 0; u.at = 0; u.anim = 'atk';
    const big = u.big || u.giant || u.area;
    u.wind = shooter ? 0.42 : u.multi > 1 ? 0.4 : big ? 0.55 : u.heavy ? 0.44 : 0.3;
    u.wind = Math.min(u.wind, u.cd * 0.6);
    u.atkD = u.multi > 1 ? 1.15 : u.wind + (big ? 0.42 : 0.28);
    u.cdT = u.ranged ? u.cd * 1.7 : u.cd;
    if (big && u.team === 1) this.e('wind', { x: u.x });
  }
  walk(u, dt) {
    if (u.root > 0) { u.anim = 'idle'; return; }
    const d = u.team ? -1 : 1; u.anim = 'walk'; u.face = d;
    const nx = u.x + d * u.sp * dt;
    u.x = u.team ? Math.max(W.front + 8, nx) : Math.min(W.len - 150, nx);
    if (!u.team && u.x >= W.len - 151) u.anim = 'idle';
  }
  swing(u, dt) {
    u.atkT += dt; u.anim = 'atk';
    const due = u.wind + u.hits * 0.24;
    if (u.hits < u.multi && u.atkT >= due) { u.hits++; this.strike(u); }
    if (u.atkT >= u.atkD) { u.atkT = -1; u.anim = 'idle'; }
  }
  power(u) { return u.dmg * (1 + (u.boostT > this.time ? u.boost : 0)); }
  strike(u) {
    const d = u.team ? -1 : 1, crit = this.crit(u.team, 0.04); let dmg = this.power(u) * (crit ? 2 : 1), t = u.tgt;
    if (u.k === 'shoot' || u.ranged) {
      if (!t || (!t.hero && !t.alive)) t = this.seek(u, u.r2 || u.r);
      if (t) { this.shoot({ x: u.x + d * 26 * u.scale, y: 74 * u.scale + u.y, team: u.team, dmg: u.ranged ? dmg * 0.8 : dmg, crit, tgt: t, kind: u.gun || u.armed ? 'bullet' : u.ranged ? 'knife' : u.freeze ? 'ice' : 'arrow', freeze: u.freeze, sp: u.gun || u.armed ? 1300 : u.ranged ? 760 : 640, by: 'ally' }); this.e(u.gun || u.armed ? 'bang' : 'twang', { x: u.x, soft: 1 }); }
      else if (u.team === 1 && u.x - W.front < u.r) { this.shoot({ x: u.x - 26, y: 74, team: 1, dmg, tgt: null, gate: 1, kind: u.gun ? 'bullet' : 'arrow', sp: 640 }); this.e('twang', { x: u.x, soft: 1 }); }
      return;
    }
    const reach = (u.area ? u.r * 1.08 : u.r * 1.12) + 12; let any = false;
    if (u.k === 'bolt') this.e('bolt', { x: u.x, x2: u.x + d * u.r, y: 84 * u.scale });
    const back = u.area ? 26 : 16;
    if (u.area) {
      for (const o of this.units) if (o.team !== u.team && o.alive && this.canHit(u, o)) { const f = (o.x - u.x) * d - (o.big ? 26 : 0); if (f > -back && f < reach) { any = true; this.hurt(o, dmg, { by: 'ally', crit, kb: u.kb, dirn: d }); } }
      if (u.team === 1) any = this.hitHero(u, dmg, reach, back, d) || any;
    } else {
      if (t && t.hero) any = this.hitHero(u, dmg, reach, back, d);
      else if (t && t.alive && (t.x - u.x) * d < reach + (t.big ? 30 : 0)) { any = true; this.hurt(t, dmg, { by: 'ally', crit, kb: u.kb, dirn: d, slow: u.slow }); }
    }
    if (u.team === 1 && u.x - W.front <= Math.max(30, u.r * 0.68)) { if (!any || u.area) { this.hurtGate(this.power(u)); any = true; } }
    if (u.big || u.giant) this.e('slam', { x: u.x + d * u.r * 0.6, big: 1 }); else if (any) this.e('clash', { x: u.x + d * u.r * 0.7, team: u.team });
  }
  hitHero(u, dmg, reach, back, d) {
    const h = this.hero; if (h.ghost || h.hp <= 0) return false;
    const f = (h.x - u.x) * d; if (f < -back || f > reach) return false;
    this.hurtHero(dmg, u); return true;
  }
  stepBomb(u, dt) {
    if (u.team === 1) {
      if (u.x <= W.front + 34) return this.explode(u);
      return this.walk(u, dt);
    }
    const t = this.seek(u, 48); if (t) return this.explode(u);
    this.walk(u, dt); if (u.x >= W.len - 151) this.explode(u);
  }
  explode(u) {
    const R = 128; u.alive = false; u.hp = 0; u.dieT = 0.6; this.e('boom', { x: u.x, y: 40, r: R, big: u.dmg > 150 });
    const dmg = this.power(u);
    for (const o of this.units) if (o.team !== u.team && o.alive && Math.abs(o.x - u.x) < R) this.hurt(o, dmg * (o === u.tgt ? 1 : 0.8), { by: 'ally', kb: 70, dirn: Math.sign(o.x - u.x) || 1 });
    if (u.team === 1) { if (Math.abs(this.hero.x - u.x) < R) this.hurtHero(dmg * 0.6, u); if (u.x < W.front + 90) this.hurtGate(dmg); this.countKill(u, false); }
  }
  stepRush(u, dt) {
    if (u.x - W.front <= 26) { u.anim = 'idle'; if (u.cdT <= 0) { u.tgt = null; u.atkT = 0; u.hits = 0; u.wind = 0.25; u.atkD = 0.5; u.cdT = u.cd; u.anim = 'atk'; } return; }
    this.walk(u, dt);
  }
  stepSupport(u, dt) {
    const d = u.team ? -1 : 1; let front = null;
    for (const o of this.units) if (o !== u && o.team === u.team && o.alive && !o.sup && !SUPPORT[o.k] && o.k !== 'bomb' && o.k !== 'rush' && o.id !== 'chicken') if (front === null || (o.x - front) * d > 0) front = o.x;
    const alone = front === null;
    if (alone && u.team === 1) {           /* nobody left to help: go and poke something */
      u.sup = { r: u.r, k: u.k, dmg: u.dmg }; u.r = 62; u.k = ''; u.dmg = Math.max(8, 6 + this.wave * 0.7) * this.eDmg;
      return this.fight(u, dt);
    }
    const want = alone ? W.gate + 170 : front - d * (u.k === 'buff' ? 130 : 160);
    const gap = (want - u.x) * d;
    if (gap > 14 && !(u.root > 0)) { u.x += d * u.sp * Math.min(1.25, 0.6 + gap / 200) * dt; u.anim = 'walk'; u.face = d; }
    else if (gap < -60 && !(u.root > 0)) { u.x -= d * u.sp * 0.8 * dt; u.anim = 'walk'; u.face = -d; }
    else { if (u.anim !== 'cast' || u.at > 0.7) u.anim = 'idle'; u.face = d; }
    if (u.cdT > 0) return;
    if (u.k === 'heal') {
      let best = null, bs = 0.96;
      for (const o of this.units) if (o.team === u.team && o.alive && o !== u && Math.abs(o.x - u.x) < u.r) { const q = o.hp / o.mhp; if (q < bs) { bs = q; best = o; } }
      if (u.team === 0) {
        const h = this.hero, g = this.gate;
        if (h.hp > 0 && Math.abs(h.x - u.x) < u.r && h.hp / h.mhp < bs - 0.05) { bs = h.hp / h.mhp; best = h; }
        if (!best && g.hp < g.mhp && Math.abs(u.x - g.x) < u.r + 140) best = g;
      }
      if (best) { const q = this.power(u) * (u.team === 1 ? L.clamp(1.7 - (this.time - this.lastIn) / 90, 0.1, 1) : 1); best.hp = Math.min(best.mhp, best.hp + q); u.cdT = u.cd; u.at = 0; u.anim = 'cast'; this.e('heal', { x: best.x, y: (best.y || 0) + 60, bad: u.team === 1, from: u.x }); } else u.cdT = 0.3;
    } else if (u.k === 'buff') {
      u.cdT = 0.5; if (u.at > 1.1) { u.at = 0; } u.anim = 'cast';
      for (const o of this.units) if (o.team === u.team && o.alive && o !== u && Math.abs(o.x - u.x) < u.r) { o.boost = Math.max(o.boostT > this.time ? o.boost : 0, u.buff); o.boostT = this.time + 0.9; }
    } else if (u.k === 'smith' || u.k === 'gunsmith') {
      u.cdT = 0.35; const want2 = u.k === 'smith' ? 'farm' : 'archer';
      for (const o of this.units) if (o.team === 0 && o.alive && o.id === want2 && !o.armed && Math.abs(o.x - u.x) < u.r) {
        o.armed = 1; o.dmg *= u.k === 'smith' ? 1.9 : 2.3; if (u.k === 'smith') { o.mhp *= 1.6; o.hp += o.mhp * 0.375; } else o.r *= 1.12;
        u.at = 0; u.anim = 'cast'; this.e('arm', { x: o.x }); if (u.k === 'smith') this.stat.armedF++; else this.stat.armedA++; break;
      }
    } else if (u.k === 'necro') {
      u.cdT = u.cd; u.at = 0; u.anim = 'cast';
      if (this.units.filter(o => o.minion && o.alive).length < 6) {
        const lv = u.lv, m = this.base('tIron', 0, D.EN.tIron, 260 * Math.pow(1.36, lv), 14 + 8 * lv); m.x = u.x + 90; m.minion = 1; m.rise = 0.7; m.stun = 0.7; m.face = 1; this.units.push(m); this.e('rise', { x: m.x });
      }
    }
  }

  /* ---------- damage ---------- */
  hurt(u, dmg, src) {
    if (!u.alive) return;
    if (u.shield && src.shot) { dmg *= 1 - u.shield; this.e('block', { x: u.x, y: 60 }); }
    if (u.team === 0 && this.deathlessT > 0 && u.hp - dmg < 1) dmg = Math.max(0, u.hp - 1);
    u.hp -= dmg;
    if (!src.quiet) { u.flash = 0.13; this.e('hit', { x: u.x, y: u.y + 62 * u.scale, dmg, crit: src.crit, team: u.team, by: src.by, uid: u.uid }); }
    if (src.burn) { u.burnD = u.burnT > 0 ? Math.max(u.burnD, src.burn) : src.burn; u.burnT = 3; }
    if (src.slow && !u.boss) { u.slowT = Math.max(u.slowT, src.slow); u.slowF = 0.5; }
    if (src.freeze && u.frostSafe <= 0) {
      if (u.boss || u.big) { u.slowT = Math.max(u.slowT, src.freeze + 0.6); u.slowF = 0.6; } else { u.frozen = src.freeze; u.frostSafe = src.freeze + 1.7; }
      this.e('ice', { x: u.x, y: u.y + 50 });
    }
    if (src.kb && !u.stiff && !u.boss && !u.giant) {
      const k = src.kb * (u.heavy ? 0.45 : 1); u.kv = (src.dirn || (u.team ? 1 : -1)) * Math.sqrt(2 * 620 * k);
      if (k > 16) { u.stun = src.reel || 0.2; if (u.atkT >= 0 && u.hits < u.multi) { u.atkT = -1; } }
    }
    if (u.hp <= 0) this.kill(u, src);
  }
  hurtHero(dmg, u) {
    const h = this.hero; if (h.safe > 0 || h.ghost || h.hp <= 0 || this.state !== 'fight') return;
    if (this.deathlessT > 0) dmg = Math.min(dmg, h.hp - 1);
    h.hp -= dmg; h.calm = 0; h.flash = 0.16; this.e('ouch', { x: h.x, dmg, y: 80 });
    if (u && u.freeze) h.slowT = 1.1;
    if (h.hp <= 0) { h.hp = 0; h.anim = 'die'; h.at = 0; this.down('hero'); }
  }
  hurtGate(dmg) {
    const g = this.gate; if (this.state !== 'fight') return;
    if (this.cfg.bonus) dmg *= 0.02;
    g.hp -= dmg; g.flash = 0.2; g.touched = true; if (g.calm > 5) this.e('gatewarn'); g.calm = 0; this.e('gatehit', { x: W.front });
    if (g.hp <= 0) { g.hp = 0; this.e('gatefall'); this.down('gate'); }
  }
  down(why) { this.state = 'down'; this.why = why; this.dir = 0; this.e('down', { why }); }
  revive() {
    if (this.state !== 'down') return;
    const h = this.hero, g = this.gate; this.used.revives++;
    h.hp = h.mhp; h.anim = 'idle'; h.atkT = -1; h.safe = 3; h.calm = 0; g.hp = g.mhp; this.state = 'fight';
    this.e('revive', { x: h.x });
    const d = 300 + this.wave * 45;
    for (const u of this.units.slice()) if (u.team === 1 && u.alive) { const a = Math.abs(u.x - h.x); if (a < 560) this.hurt(u, d * (1.25 - a / 900), { by: 'revive' }); if (u.alive && (a < 900 || u.x < 900)) { u.kv = Math.sqrt(2 * 620 * (u.stiff ? 130 : 330)); u.stun = 0.9; u.atkT = -1; } }
  }
  kill(u, src) {
    u.alive = false; u.hp = 0; u.dieT = 0; u.anim = 'die';
    this.e('die', { x: u.x, y: u.y, id: u.id, team: u.team, big: u.big, by: src.by, z: u.z, face: u.face, scale: u.scale });
    if (u.team !== 1) return;
    const s = this.stat; s.killed++;
    if (src.by === 'sword') s.swordK++;
    if (src.by === 'cut') s.cutK++;
    if (u.id === 'lan' || u.id === 'lanE') s.lan++;
    if (u.id === 'oniS' || u.id === 'oniB') s.oni++;
    if (u.id === 'spid') s.spider++;
    if (u.id === 'shog') s.shogun++;
    if (u.split) for (let i = 0; i < u.split; i++) { const c = this.addEnemy('spidling', u.x - 30 + i * 30); c.hp = c.mhp = c.hp * (1 + this.wave * 0.02); c.kv = -160 + i * 160; c.extra = 1; }
    this.countKill(u, true);
  }
  countKill(u, loot) {
    if (!u.extra) this.killed++;
    if (loot && !u.extra) this.loot(u);
  }

  /* ---------- loot ---------- */
  loot(u) {
    const r = this.rnd, share = u.pts / this.totalPts, k = this.fxc.luck ? 2 : 1;
    if (r() < 0.78) { const n = u.pts >= 20 ? 4 : u.pts >= 5 ? 2 : 1, v = this.purse * 1.12 * share / 0.78 * (0.7 + r() * 0.6) * k; for (let i = 0; i < n; i++) this.drop('coin', u, Math.max(1, Math.round(v / n))); }
    const roll = e => { const q = e * share * k; return Math.floor(q) + (r() < q % 1 ? 1 : 0); };
    const g = roll(1.25 + this.wave * 0.02); for (let i = 0; i < Math.min(g, 5); i++) this.drop('gem', u, 1);
    const b = roll(4 + this.wave * 0.08); for (let i = 0; i < Math.min(b, 6); i++) this.drop('ball', u, 1);
    if (r() < 0.075 * k) this.drop('flag', u, 3);
    if (r() < 0.55 * share * k + (u.boss ? 0.5 : 0)) { const q = r() - (this.wave > 30 ? 0.05 : 0); this.drop('present', u, u.boss && q >= 0.1 ? (q > 0.6 ? 'gold' : 'blue') : q < 0.66 ? 'red' : q < 0.92 ? 'blue' : 'gold'); }
  }
  drop(type, u, v) {
    const r = this.rnd;
    this.drops.push({ type, v, x: L.clamp(u.x + (r() - 0.5) * 30, W.front, W.heroMax + 30), y: 50 + (u.y || 0) * 0.7, vx: (r() - 0.5) * 150, vy: 210 + r() * 130, z: (r() - 0.5) * 50, t: 0, life: 24, uid: UID++ });
  }
  stepDrops(dt) {
    const h = this.hero, mag = this.fxc.wealth;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]; d.t += dt;
      if (d.y > 0 || d.vy > 0) { d.vy -= 760 * dt; d.y += d.vy * dt; d.x += d.vx * dt; if (d.y <= 0) { d.y = 0; if (Math.abs(d.vy) > 120) { d.vy = -d.vy * 0.36; d.vx *= 0.5; } else { d.vy = 0; d.vx = 0; } } }
      d.x = L.clamp(d.x, W.front - 20, W.heroMax + 30);
      if (mag && d.t > 0.5 && h.hp > 0) { const dx = h.x - d.x, s = 900 * dt; d.x += Math.abs(dx) < s ? dx : Math.sign(dx) * s; d.y = Math.max(d.y, 30); }
      if (d.t > 0.3 && h.hp > 0 && Math.abs(d.x - h.x) < 72) { this.take(d); this.drops.splice(i, 1); continue; }
      if (this.state === 'fight') { d.life -= dt; if (d.life <= 0) this.drops.splice(i, 1); }
    }
  }
  take(d) {
    const g = this.got;
    if (d.type === 'coin') g.coins += d.v * (this.cfg.dbl ? 2 : 1);
    else if (d.type === 'gem') g.gems += d.v; else if (d.type === 'ball') g.balls += d.v;
    else if (d.type === 'flag') { const l = this.lead; l.pts = Math.min(D.LEAD.cap[l.lv - 1], l.pts + d.v); }
    else if (d.type === 'present') g.presents.push(d.v);
    this.e('take', { kind: d.type, v: d.type === 'coin' ? d.v * (this.cfg.dbl ? 2 : 1) : d.v, x: d.x, y: d.y + 30 });
  }

  /* ---------- things in the air ---------- */
  shoot(o) {
    const t = o.tgt; o.sx = o.x; o.sy = o.y;
    const tx = o.gate ? W.front - 20 : t.x, ty = o.gate ? 90 : (t.fly ? t.y + 40 : t.tall ? 150 : 56 * (t.scale || 1));
    o.tx = tx; o.ty = ty; o.p = 0; const dist = Math.abs(tx - o.x) + 1; o.dur = Math.max(0.09, dist / o.sp);
    o.arc = o.kind === 'bullet' || o.kind === 'knife' ? 4 : Math.min(74, dist * 0.13); o.dirn = tx >= o.x ? 1 : -1;
    this.shots.push(o);
  }
  stepShots(dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i]; s.p += dt / s.dur;
      const t = s.tgt;
      if (t && !s.gate && (t.hero ? s.p < 0.45 : t.alive)) { s.tx = t.hero ? s.tx : t.x; if (t.fly) s.ty = t.y + 40; }   /* arrows follow units, but the hero can step out of the way */
      const p = Math.min(1, s.p); s.x = L.lerp(s.sx, s.tx, p); s.y = L.lerp(s.sy, s.ty, p) + Math.sin(p * Math.PI) * s.arc;
      s.ang = Math.atan2(-(s.ty - s.sy + Math.cos(p * Math.PI) * Math.PI * s.arc), s.tx - s.sx);
      if (s.p < 1) continue;
      this.shots.splice(i, 1);
      if (s.gate) { this.hurtGate(s.dmg); continue; }
      if (t.hero) { if (Math.abs(this.hero.x - s.tx) < 44) this.hurtHero(s.dmg, { freeze: s.freeze }); else this.e('stick', { x: s.tx, kind: s.kind, dirn: s.dirn }); continue; }
      if (t.alive) { if (s.by === 'bow') this.stat.heroHits++; this.hurt(t, s.dmg, { by: s.by || 'tower', crit: s.crit, shot: 1, freeze: s.freeze, kb: s.by === 'bow' ? 14 : 0, dirn: s.dirn }); }
      else this.e('stick', { x: s.tx, kind: s.kind, dirn: s.dirn });
      if (s.boom) { this.e('boom', { x: s.tx, y: s.ty, r: s.boom, small: 1 }); for (const o of this.units) if (o !== t && o.team === 1 && o.alive && Math.abs(o.x - s.tx) < s.boom && Math.abs((o.fly || 0) - (t.fly || 0)) < 120) this.hurt(o, s.dmg * 0.55, { by: 'bow', kb: 8, dirn: Math.sign(o.x - s.tx) || 1 }); }
    }
  }

  /* ---------- buttons ---------- */
  canCall(i) {
    const a = this.allies[i]; if (!a || this.state !== 'fight' || a.cdT > 0) return false;
    if (this.lead.pts < a.def.lead) return false;
    if (a.def.one && this.units.some(u => u.team === 0 && u.alive && u.id === a.id && !u.giant)) return false;
    return this.units.filter(u => u.team === 0 && u.alive).length < 48;
  }
  isOut(i) { const a = this.allies[i]; return !!a && a.def.one && this.units.some(u => u.team === 0 && u.alive && u.id === a.id && !u.giant); }
  call(i) {
    if (!this.canCall(i)) return false;
    const a = this.allies[i]; this.lead.pts -= a.def.lead; a.cdT = 0.5; this.addAlly(a.id, a.lv);
    this.stat.called++; this.stat.calledIds[a.id] = 1; this.e('call', { x: W.gate + 20, id: a.id }); return true;
  }
  canUse(i) { const a = this.abil[i]; return !!a && this.state === 'fight' && a.cdT <= 0 && this.hero.hp > 0; }
  use(i) {
    if (!this.canUse(i)) return false;
    const a = this.abil[i], v = D.valueAt(a.def, a.lv), h = this.hero, f = h.face, foes = this.units.filter(u => u.team === 1 && u.alive), ix = Math.min(a.lv, 10) - 1;
    if (a.id === 'cut') { this.fx.push({ k: 'cut', x: h.x, x0: h.x, dir: f, v, t: 0, hit: {} }); }
    else if (a.id === 'thunder' || a.id === 'graves') {
      const gr = a.id === 'graves', near = foes.filter(u => { const d = (u.x - h.x) * f; return d > -40 && d < 560 && !(gr && u.fly); });
      near.forEach((u, n) => this.fx.push({ k: 'bolt', gr, u, v, burn: a.def.burn[ix], dur: a.def.dur[ix], wait: n * 0.05 + 0.08 }));
      if (!near.length) this.e('fizz', { x: h.x + f * 200 });
    }
    else if (a.id === 'drowse') { this.drowseT = v; this.e('drowse', {}); }
    else if (a.id === 'prayer' || a.id === 'again') {
      const pool = this.allies.filter(q => !q.def.one && q.def.lead <= D.LEAD.cap[this.lead.lv - 1] + 10);
      if (this.rnd() * 100 < v && pool.length) { const n = 1 + Math.floor(this.rnd() * 3); for (let k = 0; k < n; k++) { const q = pool[Math.floor(this.rnd() * pool.length)], u = this.addAlly(q.id, q.lv, L.clamp(h.x + f * (50 + k * 46), W.gate, W.heroMax)); u.rise = 0.6; u.stun = 0.5; } this.e('pray', { x: h.x, ok: 1, n }); }
      else { const c = this.addChicken(h.x + f * 60); c.rise = 0.4; this.e('pray', { x: h.x, ok: 0 }); }
    }
    else if (a.id === 'wind') this.fx.push({ k: 'wind', x: h.x + f * 60, x0: h.x, dir: f, v, t: 0, tick: 0, took: {} });
    else if (a.id === 'stampede' || a.id === 'dragon') { this.fx.push({ k: a.id, x: W.gate - 160, dir: 1, v, left: v, t: 0, hit: {} }); }
    else if (a.id === 'drain') {
      let t = null, bd = 190; for (const u of foes) { if (u.fly) continue; const d = (u.x - h.x) * f; if (d > -50 && Math.abs(d) < bd) { bd = Math.abs(d); t = u; } }
      if (!t) { a.cdT = 0.25; return false; }
      const took = Math.min(t.hp, v); this.hurt(t, v, { by: 'cut', kb: 40, dirn: Math.sign(t.x - h.x) || 1 }); h.hp = Math.min(h.mhp, h.hp + took * 0.8); this.e('drain', { x: t.x, x2: h.x });
    }
    else if (a.id === 'deathless') { this.deathlessT = v; this.e('deathless', {}); }
    a.cdT = a.def.cd; h.at = 0; this.stat.heroHits += a.id === 'cut' || a.id === 'drain' ? 1 : 0; this.e('ability', { id: a.id, x: h.x, dir: f }); return true;
  }
  stepFx(dt) {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i]; f.t = (f.t || 0) + dt; let done = false;
      if (f.k === 'cut') {
        f.x += f.dir * 940 * dt;
        for (const u of this.units) if (u.team === 1 && u.alive && !f.hit[u.uid] && (u.x - f.x0) * f.dir > -50 && (u.x - f.x) * f.dir < 26 && u.y < 190) { f.hit[u.uid] = 1; this.hurt(u, f.v, { by: 'cut', kb: 90, dirn: f.dir }); }
        done = Math.abs(f.x - f.x0) > 460;
      } else if (f.k === 'bolt') {
        f.wait -= dt;
        if (f.wait <= 0) { done = true; if (f.u.alive) { this.e(f.gr ? 'hands' : 'zap', { x: f.u.x, y: f.u.y }); if (f.gr) f.u.root = Math.max(f.u.root, f.u.big ? f.dur * 0.4 : f.dur); else if (!f.u.stiff) f.u.stun = 0.35; const u = f.u; u.burnD = u.burnT > 0 ? Math.max(u.burnD, f.burn) : f.burn; u.burnT = Math.max(u.burnT, f.dur); this.hurt(u, f.v, { by: 'thunder', crit: f.v > 60 }); } }
      } else if (f.k === 'wind') {
        f.x += f.dir * 300 * dt; f.tick -= dt;
        if (f.tick <= 0) { f.tick = 0.2; for (const u of this.units) if (u.team === 1 && u.alive && Math.abs(u.x - f.x) < 105) { const n = f.took[u.uid] || 0; if (n < 4) { f.took[u.uid] = n + 1; this.hurt(u, f.v / 4 * (u.fly ? 2.2 : 1), { by: 'wind', kb: 46, dirn: f.dir }); if (u.alive && !u.boss && !u.stiff) u.stun = 0.35; } } }
        done = Math.abs(f.x - f.x0) > 1150 || f.x > W.len;
      } else if (f.k === 'stampede' || f.k === 'dragon') {
        f.x += 640 * dt;
        for (const u of this.units) if (u.team === 1 && u.alive && !f.hit[u.uid] && u.x < f.x + 60 && f.left > 0) { f.hit[u.uid] = 1; const d = Math.min(u.hp, f.left); f.left -= d; this.hurt(u, d + 0.01, { by: 'stampede', kb: 70, dirn: 1 }); }
        if (f.left <= 0 && !f.end) f.end = f.t; done = f.x > W.len + 300 || (f.end && f.t - f.end > 0.5);
      }
      if (done) this.fx.splice(i, 1);
    }
  }
  eat(k) {
    if (this.state !== 'fight' || !(this.cons[k] > 0)) return false;
    const h = this.hero, l = this.lead, cap = D.LEAD.cap[l.lv - 1];
    if (k === 'rice') { if (h.hp >= h.mhp) return false; h.hp = h.mhp; }
    else if (k === 'feast') { h.hp = h.mhp; for (const u of this.units) if (u.team === 0 && u.alive) u.hp = u.mhp; }
    else { if (l.pts >= cap) return false; l.pts = Math.min(cap, l.pts + (k === 'cup' ? 25 : 50)); }
    this.cons[k]--; this.used[k]++; this.e('eat', { k, x: h.x }); return true;
  }
}
L.Battle = Battle;

/* ---------- turns the save file into a battle ---------- */
L.battleCfg = function (mode, wave, load, opt) {
  const s = L.save[mode], U = D.UP[mode], v = k => D.valueAt(U[k], s.up[k] || 0);
  const cfg = {
    mode, wave, lv: L.waveLv(mode, wave), hero: { hp: v('hero'), sword: v('sword'), bow: v('bow'), swordLv: s.up.sword, bowLv: s.up.bow },
    lead: v('lead'), gate: v('gate'), allies: load.allies.map(id => ({ id, lv: s.al[id] })), abil: load.abil.map(id => ({ id, lv: s.ab[id] })), charm: load.charm,
    cons: Object.assign({}, L.save.cons), dbl: L.save.dbl, levels: s.al, seed: (Date.now() ^ (wave * 7919)) >>> 0
  };
  if (mode === 'classic') { if (L.upOpen(mode, 'archers')) { cfg.archers = v('archers'); cfg.archersLv = s.up.archers; } if (L.upOpen(mode, 'bell')) cfg.bell = v('bell'); }
  else { cfg.legion = v('legion'); cfg.sky = v('sky'); cfg.skyLv = s.up.sky; cfg.undeath = v('undeath'); }
  return Object.assign(cfg, opt || {});
};

/* Bonus waves: a ghost hero, a borrowed army and nothing to lose. */
const BON = [
  { a: ['farm', 'smith'], b: ['prayer', 'cut'], c: 'haste' }, { a: ['archer', 'gunsmith', 'blade'], b: ['thunder', 'prayer'], c: 'power' },
  { a: ['blade', 'pike', 'night'], b: ['wind', 'cut'], c: 'luck' }, { a: ['iron', 'monk', 'frost'], b: ['drowse', 'thunder'], c: 'wealth' },
  { a: ['lancer', 'farm', 'smith'], b: ['wind', 'stampede'], c: 'haste' }, { a: ['general', 'archer', 'gunsmith', 'monk'], b: ['stampede', 'drowse'], c: 'power' },
  { a: ['night', 'frost', 'rider'], b: ['wind', 'stampede'], c: 'luck' }
];
L.bonusCfg = function (wave) {
  const i = Math.floor(wave / 5) - 1, q = BON[i % BON.length], lv = L.clamp(4 + Math.floor(i / 2), 4, 10), rnd = L.rng(777 + wave);
  const w = Math.min(70, wave), script = L.buildWave('classic', w, 1, rnd).filter(e => !e.boss);
  const more = script.map(e => ({ t: e.t * 0.8 + 6, id: e.id }));
  const all = script.map(e => ({ t: e.t * 0.7, id: e.id })).concat(more).filter(e => !['lan', 'lanE', 'shog', 'gIron', 'gFarm', 'spid'].includes(e.id)).sort((a, b) => a.t - b.t);
  return {
    mode: 'classic', wave: w, lv: 1, bonus: true, hero: { hp: 999, sword: 0, bow: 0, swordLv: 1, bowLv: 1 }, lead: 4, gate: 10000, archers: 21, archersLv: 6, bell: 30,
    allies: q.a.map(id => ({ id, lv: Math.min(lv, D.AL.classic[id].hp.length) })), abil: q.b.map(id => ({ id, lv: Math.min(lv, 6) })), charm: q.c, cons: {}, dbl: L.save.dbl, script: all, seed: 5000 + wave, bonusAt: wave
  };
};

/* Pays out after a battle. Returns what to show on the results screen. */
L.settle = function (b) {
  const s = L.save, c = b.cfg, side = s[c.mode], won = b.state === 'over' || b.state === 'won', out = { won, bonus: c.bonus, wave: c.wave, mode: c.mode, coins: b.got.coins, gems: b.got.gems, balls: b.got.balls, presents: [], extra: [], opened: [] };
  s.coins += b.got.coins; s.gems += b.got.gems; s.balls += b.got.balls;
  if (!c.bonus) { for (const k of D.CONSLIST) s.cons[k] = Math.max(0, s.cons[k] - b.used[k]); }
  /* presents */
  for (const col of b.got.presents) {
    const rank = { red: 0, blue: 1, gold: 2 }[col], find = Object.keys(D.AL[c.mode]).filter(id => { const f = D.AL[c.mode][id].find; return f && { red: 0, blue: 1, gold: 2 }[f] <= rank && !side.found[id]; });
    if (find.length && Math.random() < D.FIND[col]) { const id = L.pick(find); side.found[id] = 1; out.presents.push({ col, get: [['find:' + id, 1]] }); continue; }
    let g = Object.assign({}, L.pick(D.PRESENT[col]));
    if (g.coins) g.coins = Math.round(g.coins * D.waveCoins(c.mode, c.wave, 1) * 0.35 / 10) * 10;
    if (c.mode === 'rising') for (const k in g) if (D.CH[k] && D.CH[k].mode === 'classic') { g = { gOni: 1 }; break; }
    out.presents.push({ col, get: L.give(g, c.mode) });
  }
  if (won) {
    if (c.bonus) { side.bonus[c.bonusAt] = 1; s.packs++; out.extra.push(['packs', 1]); s.balls += 15; out.extra.push(['balls', 15]); }
    else {
      const pay = Math.round(b.purse * 0.2) * (c.dbl ? 2 : 1), balls = 3 + Math.floor(c.wave / 15); s.coins += pay; s.balls += balls;
      out.reward = pay; out.rewardBalls = balls;
      const first = c.wave === side.wave;
      if (first) {
        const m = D.MILESTONE[c.mode][c.wave]; if (m) { s.gems += m; out.extra.push(['gems', m]); }
        if (c.mode === 'classic' && c.wave === 50) { s.balls += 500; out.extra.push(['balls', 500]); }
        side.wave = c.wave + 1; out.first = true;
        for (const t of ['AL', 'AB', 'UP']) for (const id in D[t][c.mode]) if (D[t][c.mode][id].unlock === side.wave) out.opened.push([t, id]);
        if (c.mode === 'classic' && c.wave === D.RISINGAT) out.opened.push(['MODE', 'rising']);
        if (c.wave === D.REPLAY[c.mode]) out.opened.push(['MODE', 'replay']);
        if (c.mode === 'classic' && c.wave % 5 === 0) out.bonusNext = c.wave;
      } else if (L.canReplay(c.mode)) side.lv[c.wave] = Math.min(99, (side.lv[c.wave] || 1) + 1);
      if (first && L.canReplay(c.mode)) side.lv[c.wave] = Math.max(side.lv[c.wave] || 1, 1);
      if (!b.gate.touched) L.bump('gate10');
      if (c.wave >= 5 && !b.stat.called) L.bump('alone');
      if (!b.stat.heroHits) L.bump('pacifist');
      if (c.wave >= 5 && c.mode === 'classic' && b.stat.calledIds.farm && b.stat.calledIds.smith && Object.keys(b.stat.calledIds).length === 2) L.bump('farmonly');
      if (c.mode === 'classic') { if (c.wave >= 25) L.bump('w25'); if (c.wave >= 50) L.bump('w50'); if (c.wave >= 70) L.bump('w70'); }
      else if (c.wave >= 30) L.bump('rise30');
      if ((side.lv[c.wave] || 1) >= 10) L.bump('lv10');
    }
  }
  const t = b.stat;
  if (t.swordK) L.bump('sword250', t.swordK); if (t.cutK && c.mode === 'classic') L.bump('cut100', t.cutK); if (t.lan) L.bump('lan50', t.lan); if (t.oni) L.bump('oni50', t.oni);
  if (t.spider) L.bump('spider'); if (t.shogun) L.bump('shogun'); if (t.armedF) L.bump('smith25', t.armedF); if (t.armedA) L.bump('gun25', t.armedA);
  if (b.used.revives) L.bump('revive');
  if (c.mode === 'classic' && !c.bonus) { const ca = s.st.callIds = s.st.callIds || {}; for (const id in t.calledIds) ca[id] = 1; if (Object.keys(D.AL.classic).every(id => ca[id])) L.bump('all'); }
  if (s.coins >= 15000) L.bump('coins15');
  L.store(true);
  return out;
};
})(typeof window !== 'undefined' ? window : globalThis);
