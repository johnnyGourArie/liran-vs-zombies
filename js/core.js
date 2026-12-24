/* Shared helpers, and the save file: what the player owns and how it is stored. */
(function (G) {
'use strict';
const L = G.LVZ, D = L.D;

L.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
L.lerp = (a, b, t) => a + (b - a) * t;
L.ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
L.outBack = t => { t = L.clamp(t, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
L.rng = function (seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};
L.pick = (arr, r) => arr[Math.floor((r || Math.random)() * arr.length) % arr.length];
L.fmt = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
L.today = function () { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

/* ---------- save ---------- */
const KEY = 'liran-vs-zombies-save';
function freshSide(mode) {
  const s = { wave: 1, lv: {}, up: {}, ab: {}, al: {}, bonus: {}, load: { allies: [], abil: [], charm: null } };
  for (const k in D.UP[mode]) s.up[k] = D.UP[mode][k].cost[0] === 0 ? 1 : 0;
  for (const k in D.AB[mode]) s.ab[k] = 1;
  for (const k in D.AL[mode]) s.al[k] = 1;
  s.found = {};
  return s;
}
L.freshSave = function () {
  const c = {}; D.CHLIST.forEach(k => c[k] = 0); c.luck = 1;
  return {
    v: 1, rev: 0, at: 0, coins: 0, gems: 5, balls: 10, revives: 1, dbl: false,
    cons: { rice: 2, feast: 0, cup: 1, pot: 0 }, ch: c,
    classic: freshSide('classic'), rising: freshSide('rising'),
    packs: 0, daily: { last: '', n: 0 }, ach: {}, st: {}, seen: {},
    set: { music: 0.7, sfx: 0.9, shake: true, words: true, turn: 'auto', flat: 'off' }
  };
};
function merge(base, got) {        /* keeps old saves loading after the game changes */
  for (const k in got) {
    if (got[k] && typeof got[k] === 'object' && !Array.isArray(got[k]) && base[k] && typeof base[k] === 'object') merge(base[k], got[k]);
    else if (got[k] !== undefined && got[k] !== null || base[k] === null) base[k] = got[k];
  }
  return base;
}
L.save = L.freshSave();
let cloud = null, cloudTimer = 0, writing = false, dirty = false;
L.cloudState = 'local';

function readLocal() { try { const t = G.localStorage && G.localStorage.getItem(KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
function writeLocal() { try { G.localStorage.setItem(KEY, JSON.stringify(L.save)); return true; } catch (e) { return false; } }
async function writeCloud() {
  if (!cloud || writing) { dirty = true; return; }
  writing = true; dirty = false;
  try { await cloud.set({ json: JSON.stringify(L.save), rev: L.save.rev, at: L.save.at }); L.cloudState = 'cloud'; }
  catch (e) { L.cloudState = 'local'; }
  writing = false;
  if (dirty) setTimeout(writeCloud, 1500);
}
L.store = function (now) {
  L.save.rev++; L.save.at = Date.now();
  writeLocal();
  if (cloud) { clearTimeout(cloudTimer); cloudTimer = setTimeout(writeCloud, now ? 50 : 1800); }
};
L.loadSave = function () {
  const got = readLocal();
  L.save = got && got.v ? merge(L.freshSave(), got) : L.freshSave();
  L.hadSave = !!got;
};
/* The account copy: private to each player, follows them between devices. Only a copy the server has
   confirmed is trusted, because a cached one can be older than what another device saved. */
L.connectCloud = async function (onNewer) {
  try {
    if (!G.claude || !G.claude.use) return;
    const [db, user] = await Promise.all([G.claude.use('db'), G.claude.use('user')]);
    if (!db || !user) return;
    const id = await user.id();
    if (!id) return;
    const doc = db.doc('data/users/' + id + '/save');
    doc.onSnapshot(snap => {
      const m = snap.metadata || {};
      if (m.fromCache || m.hasPendingWrites) return;
      const d = snap.exists ? snap.data() : null, rev = d && d.rev || 0, first = !cloud;
      cloud = doc; L.cloudState = 'cloud';
      if (d && d.json && rev > (L.save.rev || 0)) {
        try { const got = JSON.parse(d.json); if (got && got.v) { L.save = merge(L.freshSave(), got); writeLocal(); onNewer && onNewer(); } } catch (e) { /* unreadable copy: keep what is here */ }
      } else if (first && L.save.rev > rev) writeCloud();
    }, () => { cloud = null; L.cloudState = 'local'; });
  } catch (e) { cloud = null; }
};
L.exportSave = () => { try { return 'LVZ1.' + btoa(unescape(encodeURIComponent(JSON.stringify(L.save)))); } catch (e) { return ''; } };
L.importSave = function (txt) {
  try {
    const m = String(txt).trim();
    if (m.slice(0, 5) !== 'LVZ1.') return false;
    const got = JSON.parse(decodeURIComponent(escape(atob(m.slice(5)))));
    if (!got || !got.v || !got.classic) return false;
    const rev = Math.max(L.save.rev, got.rev || 0);
    L.save = merge(L.freshSave(), got); L.save.rev = rev; L.store(true); return true;
  } catch (e) { return false; }
};
L.resetSave = function () { const rev = L.save.rev, set = L.save.set; L.save = L.freshSave(); L.save.rev = rev; L.save.set = set; L.store(true); };

/* ---------- questions about the save ---------- */
L.side = mode => L.save[mode];
L.allyOpen = function (mode, id) {
  const a = D.AL[mode][id], s = L.save[mode];
  if (a.find) return !!s.found[id];
  return !a.unlock || s.wave >= a.unlock;
};
L.abilOpen = (mode, id) => { const a = D.AB[mode][id]; return !a.unlock || L.save[mode].wave >= a.unlock; };
L.upOpen = (mode, id) => { const u = D.UP[mode][id]; return !u.unlock || L.save[mode].wave >= u.unlock; };
L.canReplay = mode => L.save[mode].wave > D.REPLAY[mode];
L.waveLv = (mode, w) => L.save[mode].lv[w] || 1;
L.canPay = c => c === 0 || (c > 0 ? L.save.coins >= c : L.save.gems >= -c);
L.pay = function (c) { if (!L.canPay(c)) return false; if (c > 0) L.save.coins -= c; else L.save.gems += c; return true; };

/* Hands over a bundle such as {coins:50, rice:1}. Returns lines to show. */
L.give = function (g, mode) {
  const s = L.save, out = [];
  for (const k in g) {
    const n = g[k];
    if (k === 'n') continue;
    if (k === 'coins' || k === 'gems' || k === 'balls' || k === 'revives') { s[k] += n; out.push([k, n]); }
    else if (k === 'packs') { s.packs += n; out.push([k, n]); }
    else if (D.CONS[k]) { s.cons[k] += n; out.push([k, n]); }
    else if (D.CH[k]) { s.ch[k] += n; out.push([k, n]); }
    else if (k === 'up') {
      const m = mode || 'classic', times = g.n || 1;
      for (let i = 0; i < times; i++) {
        const c = Object.keys(D.AL[m]).filter(id => L.allyOpen(m, id) && D.priceAt(D.AL[m][id], s[m].al[id]) !== null);
        if (!c.length) { s.coins += 2500; out.push(['coins', 2500]); continue; }
        const id = L.pick(c); s[m].al[id]++; out.push(['ally:' + id, s[m].al[id]]);
      }
    }
  }
  return out;
};
/* what was picked up in a battle, in words: "214 coins, 12 balls and a present" */
L.haul = function (g) {
  const a = [], put = (n, one, many) => { if (n > 0) a.push(n === 1 ? one : L.fmt(n) + ' ' + many); }; put(Math.round(g.coins), 'a coin', 'coins'); put(g.gems, 'a gem', 'gems'); put(g.balls, 'a ball', 'balls'); put(g.presents.length, 'a present', 'presents');
  return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || '';
};
L.nameOf = function (k, mode) {
  const z = mode === 'rising';
  if (k === 'coins') return 'Coins'; if (k === 'gems') return 'Gems'; if (k === 'balls') return 'Pachinko balls';
  if (k === 'revives') return 'Revive'; if (k === 'packs') return 'Reward pack';
  if (D.CONS[k]) return z ? D.CONS[k].name2 : D.CONS[k].name;
  if (D.CH[k]) return D.CH[k].name;
  if (k.slice(0, 5) === 'ally:') { const id = k.slice(5); return (D.AL.classic[id] || D.AL.rising[id]).name; }
  if (k.slice(0, 5) === 'find:') { const id = k.slice(5); return (D.AL.classic[id] || D.AL.rising[id]).name; }
  return k;
};

/* ---------- achievements ---------- */
L.toasts = [];
L.bump = function (id, n) {
  const a = D.ACH.find(x => x.id === id), s = L.save;
  if (!a || s.ach[id]) return;
  s.st[id] = (s.st[id] || 0) + (n === undefined ? 1 : n);
  if (s.st[id] >= (a.n || 1)) { s.ach[id] = 1; s.gems += a.gems; L.toasts.push(a); }
};
})(typeof window !== 'undefined' ? window : globalThis);
