#!/usr/bin/env node
/* Plays a whole campaign with a pretend player, who fights, earns, shops and tries again like a person would.

     node tools/test/campaign.js                               the first campaign, an average player, six times
     node tools/test/campaign.js --skill 0.85 --runs 3         a very good player, three times
     node tools/test/campaign.js --mode rising --waves 1-30    the second campaign
     node tools/test/campaign.js --game ../old-copy            another copy of the game, to compare with
     node tools/test/campaign.js --runs 1 --list               one line for every wave

   One run of 70 waves takes about half a minute. Single runs differ by ten points either way, so compare averages. */
'use strict';
const path = require('path'), P = require('./player.js');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, has = k => process.argv.includes('--' + k);
const game = path.resolve(arg('game', path.join(__dirname, '..', '..'))), mode = arg('mode', 'classic'), [from, to] = arg('waves', mode === 'rising' ? '1-30' : '1-70').split('-').map(Number);
const opt = { skill: +arg('skill', 0.5), play: arg('play', 'active'), eat: true }, runs = +arg('runs', 6), seed0 = +arg('seed', 1);

/* how much he wants each upgrade */
const WANT = { hero: 1.25, sword: 1.35, bow: 1, gate: 1.1, archers: 0.8, bell: 0.6, lead: 1, legion: 0.7, sky: 0.5, undeath: 0.6 };

function campaign(seed) {
  const L = P.load(game), D = L.D, s = L.save = L.freshSave(), d = s[mode], rnd = L.rng(seed * 991), list = [];
  let tries = 0, first = 0, waves = 0, time = 0, stuck = 0; const earned = { coins: 0, gems: 0, balls: 0 };
  if (mode === 'rising') { s.classic.wave = 30; s.coins = 6000; s.gems = 30; }

  /* the five newest allies, the first two abilities */
  const team = w => ({
    allies: Object.keys(D.AL[mode]).filter(k => (!D.AL[mode][k].find || d.found[k]) && L.allyOpen(mode, k)).slice(-5),
    abil: Object.keys(D.AB[mode]).filter(k => (D.AB[mode][k].unlock || 1) <= w).slice(0, 2), charm: null
  });
  const shop = w => {
    const T = team(w);
    for (let n = 0; n < 90; n++) {
      const coins = [], gems = [], put = (cost, want, buy) => { if (cost !== null && cost !== undefined) (cost < 0 ? gems : coins).push([Math.abs(cost) / want, cost, buy]); };
      for (const k in D.UP[mode]) if (L.upOpen(mode, k)) put(D.priceAt(D.UP[mode][k], d.up[k] || 0), WANT[k], () => d.up[k] = (d.up[k] || 0) + 1);
      for (const k of T.allies) put(D.priceAt(D.AL[mode][k], d.al[k] || 1), 0.75, () => d.al[k] = (d.al[k] || 1) + 1);
      for (const k of T.abil) put(D.priceAt(D.AB[mode][k], d.ab[k] || 1), 0.9, () => d.ab[k] = (d.ab[k] || 1) + 1);
      coins.sort((a, b) => a[0] - b[0]); gems.sort((a, b) => a[0] - b[0]);
      const c = coins.find((x, i) => i < 4 && s.coins >= x[1]), g = gems.find((x, i) => i < 3 && s.gems >= -x[1]);
      if (c) { s.coins -= c[1]; c[2](); } if (g) { s.gems += g[1]; g[2](); } if (!c && !g) break;
    }
  };
  /* starting later: what the waves before would have paid */
  for (let w = 1; w < from; w++) { s.coins += D.waveCoins(mode, w, 1) * 1.15; s.gems += 2 + w * 0.02 + (D.MILESTONE[mode][w] || 0); d.wave = w + 1; shop(w); }

  for (let w = from; w <= to; w++) {
    d.wave = w; let n = 0, won = false, last = 0, crowd = 0; const lost = [];
    while (!won && n < 12) {
      n++; const b = new L.Battle(L.battleCfg(mode, w, team(w), { seed: seed * 100000 + w * 100 + n })); let i = 0, own = 0;
      while (b.state !== 'over' && b.state !== 'down' && b.time < 1500 && i++ < 60000) { P.step(L, b, i, rnd, opt); b.step(1 / 30); b.ev.length = 0; for (const u of b.units) if (u.alive && !u.team) own++; }
      crowd = own / Math.max(1, i);
      won = b.state === 'over'; last = b.time; time += b.time; if (!won) lost.push((b.why || 'time') + ' at ' + Math.round(b.killed / b.total * 100) + '%');
      const c0 = s.coins, g0 = s.gems, k0 = s.balls; L.settle(b); earned.coins += s.coins - c0; earned.gems += s.gems - g0; earned.balls += s.balls - k0; shop(d.wave);
    }
    waves++; tries += n; if (n === 1) first++; if (!won) { stuck++; d.wave = w + 1; }
    list.push(`  wave ${w}: ${n === 1 ? 'first try' : n + ' tries'}, ${Math.round(last)} s, ${Math.round(crowd)} friends on the field, Liran ${d.up.hero}, sword ${d.up.sword}, bow ${d.up.bow}, gate ${d.up.gate}, ${Math.round(s.coins)} coins, ${s.gems} gems${lost.length ? '  (' + lost.join(', ') + ')' : ''}`);
  }
  return { first: first / waves * 100, tries: tries / waves, hours: time / 3600, stuck, earned, list };
}

const all = [], t0 = Date.now(), avg = f => all.reduce((s, r) => s + f(r), 0) / all.length;
for (let i = 0; i < runs; i++) {
  const r = campaign(seed0 + i); all.push(r);
  console.log(`run ${seed0 + i}: ${r.first.toFixed(0)}% on the first try, ${r.tries.toFixed(2)} tries a wave, ${r.hours.toFixed(1)} hours, ${Math.round(r.earned.coins)} coins, ${r.earned.gems} gems, ${r.earned.balls} balls${r.stuck ? ', stuck ' + r.stuck + ' times' : ''}`);
  if (has('list')) console.log(r.list.join('\n'));
}
if (runs > 1) console.log(`average of ${runs}: ${avg(r => r.first).toFixed(1)}% on the first try, ${avg(r => r.tries).toFixed(2)} tries a wave, ${avg(r => r.hours).toFixed(1)} hours, ${Math.round(avg(r => r.earned.coins))} coins, ${Math.round(avg(r => r.earned.gems))} gems, ${Math.round(avg(r => r.earned.balls))} balls  (skill ${opt.skill}, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
