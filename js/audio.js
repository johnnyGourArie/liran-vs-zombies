/* Music and sound effects, all made in code. Nothing plays before the first touch. */
(function (G) {
'use strict';
const L = G.LVZ;
let ac = null, out, mus, sfx, wet, noise, timer = null;
const S = L.sound = { on: false, track: null, want: null };
const now = () => ac.currentTime;
const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const hz = s => { const m = /^([a-g])([#b]?)(\d)$/.exec(s); return 440 * Math.pow(2, (NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12 - 69) / 12); };

S.wake = function () {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
  try {
    const K = G.AudioContext || G.webkitAudioContext; if (!K) return; ac = new K(); S.on = true; const cp = ac.createDynamicsCompressor(), lim = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 5; lim.threshold.value = -5; lim.knee.value = 3; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.09; cp.connect(lim); lim.connect(ac.destination); out = ac.createGain(); out.gain.value = 0.9; out.connect(cp); mus = ac.createGain(); mus.connect(out); sfx = ac.createGain(); sfx.connect(out);
    const n = ac.sampleRate, nb = ac.createBuffer(1, n, n), q = nb.getChannelData(0); for (let i = 0; i < n; i++) q[i] = Math.random() * 2 - 1; noise = nb;
    const len = Math.floor(n * 1.5), ib = ac.createBuffer(2, len, n); for (let k = 0; k < 2; k++) { const d = ib.getChannelData(k); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4); } const cv = ac.createConvolver(); cv.buffer = ib; const wg = ac.createGain(); wg.gain.value = 0.34; wet = ac.createGain(); wet.connect(cv); cv.connect(wg); wg.connect(mus);
    S.volume(); ac.resume().catch(() => {}); if (S.want) { const w = S.want; S.want = null; S.music(w); }
  } catch (e) { ac = null; S.on = false; }
};
S.volume = function () { if (!ac) return; const s = L.save.set; mus.gain.value = s.music * s.music * 0.85; sfx.gain.value = s.sfx * s.sfx * 0.95; };
S.sleep = v => { if (!ac) return; if (v) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); };

/* ---------- voices ---------- */
function env(t, a, d, v, to) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(to); return g; }
function osc(type, f, t, d, to, f2, ft) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + (ft || d)); o.connect(to); o.start(t); o.stop(t + d + 0.05); return o; }
function nz(t, d, type, f, q, v, to, f2, a) { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; const g = env(t, a || 0.004, d, v, to); s.connect(b); b.connect(g); s.start(t, Math.random() * 0.8); s.stop(t + d + (a || 0) + 0.06); }
const strings = new Map();
function string(f) {          /* a plucked string, worked out once per pitch */
  const k = Math.round(f * 10); let b = strings.get(k); if (b) return b; const r = 22050, n = Math.floor(r * 1.25), p = Math.max(2, Math.round(r / f)); b = ac.createBuffer(1, n, r); const d = b.getChannelData(0), ring = new Float32Array(p); let last = 0; for (let i = 0; i < p; i++) { const w = Math.random() * 2 - 1; last = last * 0.35 + w * 0.65; ring[i] = last * (i < p * 0.5 ? 1 : 0.7); } const damp = 0.9965 - Math.min(0.006, f / 200000); for (let i = 0, j = 0; i < n; i++) { const v = ring[j], w = ring[(j + 1) % p]; d[i] = v * Math.min(1, (n - i) / 1600); ring[j] = (v + w) * 0.5 * damp; j = (j + 1) % p; } strings.set(k, b); return b;
}
const V = {
  pluck(t, f, d, v, to) { const s = ac.createBufferSource(); s.buffer = string(f); const g = ac.createGain(); g.gain.value = v * 1.25; s.connect(g); g.connect(to); g.connect(wet); s.start(t); },
  bass(t, f, d, v, to) { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(180, t + 0.22); const g = env(t, 0.006, Math.max(0.16, d * 0.9), v, to); lp.connect(g); osc('sawtooth', f, t, d + 0.1, lp); const g2 = env(t, 0.006, Math.max(0.2, d), v * 0.9, to); osc('sine', f, t, d + 0.1, g2); },
  flute(t, f, d, v, to) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.05); g.gain.setValueAtTime(v * 0.9, t + Math.max(0.06, d - 0.06)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.07); g.connect(to); g.connect(wet); const o = osc('sine', f * 0.985, t, d + 0.1, g, f, 0.06), h = ac.createGain(); h.gain.value = 0.22; h.connect(g); osc('triangle', f * 2, t, d + 0.1, h); const lf = ac.createOscillator(), lg = ac.createGain(); lf.frequency.value = 5.4; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.009, t + Math.min(d, 0.35)); lf.connect(lg); lg.connect(o.frequency); lf.start(t); lf.stop(t + d + 0.1); nz(t, Math.min(0.12, d), 'bandpass', f * 2, 2, v * 0.16, g); },
  brass(t, f, d, v, to) { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.4; lp.frequency.setValueAtTime(f * 1.4, t); lp.frequency.linearRampToValueAtTime(f * 5.5, t + 0.05); lp.frequency.linearRampToValueAtTime(f * 2.6, t + Math.max(0.1, d)); const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.5, t + 0.03); g.gain.setValueAtTime(v * 0.42, t + Math.max(0.05, d - 0.05)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.05); lp.connect(g); g.connect(to); g.connect(wet); osc('sawtooth', f, t, d + 0.08, lp).detune.value = -6; osc('sawtooth', f, t, d + 0.08, lp).detune.value = 7; },
  pad(t, f, d, v, to) { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.4, t + Math.min(0.5, d * 0.4)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.25); lp.connect(g); g.connect(to); g.connect(wet); osc('sawtooth', f, t, d + 0.3, lp).detune.value = -9; osc('sawtooth', f, t, d + 0.3, lp).detune.value = 9; },
  bone(t, f, d, v, to) { const g = env(t, 0.002, 0.24, v, to); g.connect(wet); osc('sine', f, t, 0.3, g); const g2 = env(t, 0.001, 0.05, v * 0.6, to); osc('triangle', f * 3.9, t, 0.08, g2); },
  saw(t, f, d, v, to) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.6, t + 0.09); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.12); g.connect(to); g.connect(wet); const o = osc('sine', f * 0.94, t, d + 0.15, g, f, 0.12), lf = ac.createOscillator(), lg = ac.createGain(); lf.frequency.value = 6.2; lg.gain.value = f * 0.017; lf.connect(lg); lg.connect(o.frequency); lf.start(t); lf.stop(t + d + 0.15); },
  T(t, f, d, v, to) { const g = env(t, 0.002, 0.42, v * 1.5, to); osc('sine', 128, t, 0.45, g, 46, 0.16); nz(t, 0.05, 'lowpass', 900, 0.6, v * 0.7, to); },
  t(t, f, d, v, to) { const g = env(t, 0.002, 0.2, v * 0.9, to); osc('sine', 230, t, 0.24, g, 120, 0.09); nz(t, 0.04, 'lowpass', 1600, 0.6, v * 0.5, to); },
  k(t, f, d, v, to) { nz(t, 0.045, 'bandpass', 2100, 3, v * 0.9, to); },
  s(t, f, d, v, to) { nz(t, 0.06, 'highpass', 6200, 0.7, v * 0.34, to); },
  g(t, f, d, v, to) { for (const q of [[1, 1], [1.48, 0.6], [2.13, 0.5], [2.9, 0.3]]) { const g = env(t, 0.004, 1.6, v * 0.35 * q[1], to); osc('sine', 98 * q[0], t, 1.7, g); } }
};

/* ---------- tunes: one token per step; "-" holds the note, "." is a rest ---------- */
const arp = (cs, pat) => cs.map(c => pat.map(i => i === null ? '.' : c[i]).join(' ')).join(' ');
const D_ = ['d3', 'a3', 'd4', 'f#4', 'a4'], GM = ['g2', 'd3', 'g3', 'bb3', 'd4'], CM = ['c3', 'g3', 'c4', 'eb4', 'g4'], EB = ['eb3', 'bb3', 'eb4', 'g4', 'bb4'];
const roll = [0, 1, 2, 3, 4, 3, 2, 1], root = (cs, p) => cs.map(c => p.split('').map(x => x === '1' ? c : x === '-' ? '-' : '.').join(' ')).join(' ');
const TR = {
  menu: { bpm: 84, parts: [
    ['flute', 0.17, 'a4 - - - bb4 - a4 g4 f#4 - - - - - . . g4 - - - a4 - g4 f#4 eb4 - - - d4 - . . d5 - - - eb5 - d5 c5 bb4 - - - a4 - g4 - f#4 - g4 a4 bb4 - a4 - f#4 - eb4 - d4 - - - . . . . . . . . . . . . . . . . d4 - - - f#4 - g4 a4 bb4 - a4 - g4 - f#4 - g4 - - - bb4 - a4 g4 a4 - - - - - . . c5 - bb4 - a4 - g4 - f#4 - eb4 - d4 - - -'],
    ['pluck', 0.3, arp([D_, D_, GM, D_, GM, CM, EB, D_, D_, D_, D_, GM, GM, D_, CM, D_], roll)],
    ['bass', 0.14, root(['d2', 'd2', 'g2', 'd2', 'g2', 'c2', 'eb2', 'd2', 'd2', 'd2', 'd2', 'g2', 'g2', 'd2', 'c2', 'd2'], '1---1---')],
    ['drum', 0.2, 'T . . . . . t . . . . . T . . .'], ['drum', 0.12, '. . s . . . s .']] },
  battle: { bpm: 142, parts: [
    ['brass', 0.13, 'd5 - d5 eb5 f#5 - eb5 d5 c5 - bb4 c5 a4 - - . bb4 - bb4 c5 d5 - c5 bb4 a4 - g4 a4 f#4 - - . g4 - a4 bb4 c5 - bb4 a4 bb4 - a4 g4 a4 - - . f#4 g4 a4 bb4 a4 g4 f#4 eb4 d4 - - - d5 - - . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .'],
    ['flute', 0.17, '. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . a5 - g5 f#5 g5 - f#5 eb5 f#5 - eb5 d5 eb5 - d5 c5 d5 - c5 bb4 c5 - bb4 a4 bb4 - a4 g4 a4 - - . g4 . g4 bb4 d5 - - c5 bb4 . bb4 d5 g5 - - f#5 eb5 - d5 c5 bb4 - a4 g4 a4 - c5 eb5 d5 - - .'],
    ['bass', 0.2, root(['d2', 'c2', 'g2', 'd2', 'c2', 'g2', 'd2', 'd2', 'd2', 'c2', 'g2', 'd2', 'g2', 'g2', 'c2', 'd2'], '11.11.11')],
    ['pluck', 0.24, arp([D_, CM, GM, D_, CM, GM, D_, D_, D_, CM, GM, D_, GM, GM, CM, D_], [2, null, 3, 4, null, 3, 2, 1])],
    ['drum', 0.3, 'T . t t T . t . T . t t T t t t'], ['drum', 0.2, '. s . s . s . s'], ['drum', 0.16, '. . k . . . k . . . k . . k . k']] },
  boss: { bpm: 158, parts: [
    ['brass', 0.15, 'd4 - - eb4 d4 - ab4 - g4 - - f4 eb4 - d4 - d4 - - eb4 d4 - bb4 - a4 - ab4 - g4 - - . d5 - - c5 bb4 - ab4 - g4 - ab4 - f4 - - . eb4 - g4 - bb4 - d5 - c#5 - - - a4 - - .'],
    ['pad', 0.2, 'd3 - - - - - - - eb3 - - - - - - - d3 - - - - - - - g3 - - - - - - - bb3 - - - - - - - ab3 - - - - - - - eb3 - - - - - - - a3 - - - - - - -'],
    ['bass', 0.23, root(['d2', 'd2', 'd2', 'g2', 'bb1', 'ab1', 'eb2', 'a1'], '1.11.111')],
    ['drum', 0.36, 'T . T t . t T . T t T t . t t t'], ['drum', 0.24, 's s k s s s k s']] },
  /* while a big attack is on: war drums and a call that keeps climbing */
  raid: { bpm: 172, parts: [
    ['brass', 0.13, 'd4 - . d4 f4 - . f4 g4 - - - ab4 - g4 - d4 - . d4 f4 - . f4 bb4 - - - a4 - - - d4 - . d4 f4 - . f4 g4 - - - ab4 - bb4 - c5 - - - bb4 - ab4 - a4 - - - c#5 - - -'],
    ['pad', 0.17, 'd3 - - - - - - - eb3 - - - - - - - d3 - - - - - - - bb2 - - - a2 - - - d3 - - - - - - - eb3 - - - - - - - g3 - - - f3 - - - a3 - - - - - - -'],
    ['bass', 0.24, root(['d2', 'eb2', 'd2', 'a1', 'd2', 'eb2', 'g1', 'a1'], '11.11.11')],
    ['drum', 0.42, 'T . T t T t . t T T . t T t T t'], ['drum', 0.24, 't . . t . . t . t . . t t . t t'], ['drum', 0.22, 's s k s s s k s']] },
  rising: { bpm: 176, parts: [
    ['bone', 0.28, 'c5 . g4 eb5 . g4 d5 . g4 c5 . g4 ab4 . eb4 c5 . eb4 b4 . d4 g4 . d4 c5 . g4 eb5 . g4 f5 . c5 ab4 . f4 g4 . ab4 b4 . d5 c5 . . c4 . .'],
    ['saw', 0.12, '. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . g5 - - - - - f5 - - eb5 - - d5 - - - - - b4 - - g4 - - c5 - - - - - d5 - - eb5 - - d5 - - b4 - - c5 - - - - -'],
    ['bass', 0.2, root(['c2', 'c2', 'ab1', 'g1', 'c2', 'f2', 'g1', 'c2'], '1..1..').replace(/$/, '')],
    ['pluck', 0.2, arp([['c3', 'g3', 'eb4'], ['c3', 'g3', 'eb4'], ['ab2', 'eb3', 'c4'], ['g2', 'd3', 'b3'], ['c3', 'g3', 'eb4'], ['f2', 'c3', 'ab3'], ['g2', 'd3', 'b3'], ['c3', 'g3', 'eb4']], [0, null, 1, 2, null, 1])],
    ['drum', 0.26, 'T . t . k t T . t k . t'], ['drum', 0.14, '. s s . s s']] },
  /* at the pachinko machine the balls make the music: only a few long notes, far away */
  pachinko: { bpm: 72, parts: [
    ['flute', 0.022, 'b4 - - - - . . . . . . . e5 - - d5 - - - . . . . . . . . . g4 - - - a4 - - - - . . . . . . . . . . . . e4 - - - - - . . . . . . . . . . . . . d5 - - - - . . b4 - - . . . . . . . a4 - - - g4 - - - - - . . . . . . . . . . . . e5 - - - - - . . . . . . . . .'],
    ['pluck', 0.05, 'e3 . . . . . . . . . b3 . . . . . g3 . . . . . . . . . d4 . . . . . a3 . . . . . . . . . e4 . . . . . b2 . . . . . . . f#3 . . . . . . .'],
    ['pad', 0.014, 'e3 - - - - - - - - - - - - - - - g3 - - - - - - - - - - - - - - - a3 - - - - - - - - - - - - - - - b2 - - - - - - - - - - - - - - -']] },
  won: { bpm: 132, once: 1, parts: [
    ['brass', 0.17, 'd4 d4 d4 f#4 - . a4 - d5 - - . c5 d5 - - f#5 - - - - - - .'], ['brass', 0.12, 'a3 a3 a3 d4 - . f#4 - a4 - - . g4 a4 - - d5 - - - - - - .'], ['bass', 0.2, 'd2 d2 d2 d2 - . d2 - g2 - - . c2 d2 - - d2 - - - - - - .'], ['drum', 0.34, 'T t t T . . T . T . t t T T . . T . t t T . . .'], ['drum', 0.3, 'g . . . . . . . g . . . . . . . g . . . . . . .']] },
  down: { bpm: 76, once: 1, parts: [['flute', 0.18, 'd5 - c5 - bb4 - a4 - g4 - f#4 - eb4 - - - d4 - - - - - - -'], ['pad', 0.2, 'g3 - - - - - - - c3 - - - - - - - d3 - - - - - - -'], ['drum', 0.3, 'T . . . . . . . T . . . . . . . g . . . . . . .']] }
};
for (const k in TR) for (const p of TR[k].parts) { const q = p[2].trim().split(/\s+/), n = []; for (let i = 0; i < q.length; i++) { if (q[i] === '-' || q[i] === '.') { n.push(null); continue; } let d = 1; while (q[i + d] === '-') d++; n.push([q[i], d]); } p.n = n; }
let step = 0, next = 0, cur = null;
S.music = function (k) {
  if (!ac) { S.want = k; return; } if (S.track === k) return; S.track = k; cur = TR[k] || null; step = 0; next = now() + 0.12; if (!timer) timer = setInterval(tick, 55);
};
function tick() {
  if (!cur || !ac || ac.state !== 'running') return; if (next < now() - 0.6) next = now() + 0.05; const sd = 60 / cur.bpm / 2;
  while (next < now() + 0.26) {
    let len = 0; for (const p of cur.parts) len = Math.max(len, p.n.length);
    if (cur.once && step >= len) { const w = S.after || 'menu'; S.after = null; S.track = null; S.music(w); return; }
    if (L.save.set.music > 0.01) for (const p of cur.parts) { const q = p.n[step % p.n.length]; if (!q) continue; const v = p[1] * (0.9 + Math.random() * 0.2); if (p[0] === 'drum') V[q[0]](next, 0, 0, v, mus); else V[p[0]](next, hz(q[0]), q[1] * sd * 0.96, v, mus); }
    step++; next += sd;
  }
}

/* ---------- sound effects ---------- */
const last = {}; let busy = 0;
const metal = (t, v, f, d, to) => { for (const q of [1, 1.51, 2.27, 3.1]) { const g = env(t, 0.001, d * (1.2 - q * 0.2), v * 0.3 / q, to); osc('square', f * q, t, d + 0.05, g); } nz(t, 0.05, 'highpass', 3600, 1, v * 0.6, to); };
const chord = (t, fs, gap, v, d, voice, to) => fs.forEach((f, i) => V[voice || 'bone'](t + i * gap, hz(f), d, v, to));
/* the sword: air first, then steel, then whatever was in the way */
const whoosh = (t, to, f1, f2, d, v, q) => nz(t, d * 0.75, 'bandpass', f1, q || 1.3, v * 1.9, to, f2, d * 0.25);
const ring = (t, v, f, d, to) => { for (const q of [[1, 1], [2.76, 0.6], [5.4, 0.35], [8.93, 0.2]]) { const g = env(t, 0.001, d / Math.sqrt(q[0]), v * q[1], to); osc('sine', f * q[0], t, d + 0.05, g); } };
/* a coin into a cup: a drop, then thin bright metal. And a small bell */
const clink = (t, v, to) => { const g = env(t + 0.01, 0.012, 0.055, 0.34 * v, to); osc('sine', 190, t + 0.01, 0.09, g, 410, 0.06); for (const q of [[2640, 0.5, 0.2], [3560, 0.8, 0.17], [4410, 1, 0.2], [5960, 0.8, 0.13], [7700, 0.5, 0.09]]) { const e = env(t, 0.001, q[2], 0.085 * v * q[1], to); osc('sine', q[0] * (0.99 + Math.random() * 0.02), t, q[2] + 0.03, e); } };
const chime = (t, f, v, d, to) => { for (const q of [[1, 1, 1], [2.02, 0.32, 0.6], [2.98, 0.2, 0.4], [5.4, 0.1, 0.2]]) { const g = env(t, 0.004, d * q[2], v * q[1], to); osc('sine', f * q[0], t, d * q[2] + 0.05, g); } };
const thump = (t, v, f, f2, d, to) => { const g = env(t, 0.002, d, v, to); osc('sine', f, t, d + 0.04, g, f2, d * 0.7); };
const growl = (t, to, f, d, v) => { const lp = ac.createBiquadFilter(); lp.type = 'bandpass'; lp.Q.value = 2.2; lp.frequency.setValueAtTime(280, t); lp.frequency.linearRampToValueAtTime(760, t + d * 0.35); lp.frequency.linearRampToValueAtTime(240, t + d); const g = env(t, 0.05, d, v, to), am = ac.createGain(), lf = ac.createOscillator(), lg = ac.createGain(); am.gain.value = 0.6; lf.frequency.value = 27; lg.gain.value = 0.4; lf.connect(lg); lg.connect(am.gain); lf.start(t); lf.stop(t + d + 0.2); lp.connect(am); am.connect(g); osc('sawtooth', f, t, d + 0.1, lp, f * 0.72); osc('sawtooth', f * 1.06, t, d + 0.1, lp, f * 0.8); nz(t, d, 'bandpass', 900, 1.2, v * 0.3, to, 400, 0.06); };
const F = {
  swing0: (t, o) => whoosh(t, o, 2400, 520, 0.19, 0.5), swing1: (t, o) => whoosh(t, o, 700, 2600, 0.17, 0.5), swing2: (t, o) => { whoosh(t, o, 600, 2900, 0.2, 0.5); whoosh(t + 0.12, o, 2600, 700, 0.2, 0.4); }, swing3: (t, o) => { whoosh(t, o, 300, 1300, 0.2, 0.4); whoosh(t + 0.17, o, 2600, 260, 0.18, 0.7); },
  slice: (t, o) => { nz(t, 0.07, 'highpass', 3000, 0.8, 0.5, o, 900); nz(t + 0.012, 0.09, 'bandpass', 700, 1.4, 0.55, o, 260); thump(t, 0.6, 175, 56, 0.13, o); ring(t, 0.05, 1500 + Math.random() * 700, 0.14, o); }, finish: (t, o) => { thump(t, 1, 150, 34, 0.42, o); nz(t, 0.3, 'lowpass', 2600, 0.7, 0.8, o, 160); ring(t, 0.12, 980, 0.6, o); },
  parry: (t, o) => { nz(t, 0.05, 'highpass', 4600, 1, 0.7, o); ring(t, 0.34, 1480, 1.1, o); ring(t + 0.02, 0.2, 2217, 0.8, o); thump(t, 0.5, 200, 70, 0.14, o); }, ting: (t, o) => { ring(t, 0.2, 2500 + Math.random() * 700, 0.34, o); nz(t, 0.03, 'highpass', 5200, 1, 0.3, o); },
  dash: (t, o) => { whoosh(t, o, 500, 3800, 0.26, 0.7); thump(t, 0.35, 210, 80, 0.14, o); }, rise: (t, o) => { whoosh(t, o, 380, 3000, 0.26, 0.6); const g = env(t, 0.02, 0.2, 0.14, o); osc('triangle', 240, t, 0.24, g, 720); }, plunge: (t, o) => { whoosh(t, o, 3000, 260, 0.2, 0.6); const g = env(t, 0.01, 0.16, 0.12, o); osc('triangle', 700, t, 0.2, g, 180); },
  smash: (t, o) => { thump(t, 1, 135, 30, 0.5, o); nz(t, 0.42, 'lowpass', 1700, 0.6, 0.9, o, 110); for (let i = 0; i < 6; i++) nz(t + 0.09 + i * 0.045 + Math.random() * 0.03, 0.035, 'bandpass', 600 + Math.random() * 1200, 2.4, 0.26, o); }, fury: (t, o) => { chord(t, ['d5', 'a5', 'd6', 'f#6'], 0.035, 0.2, 0.7, 'flute', o); F.cut(t, o); thump(t, 0.8, 120, 36, 0.4, o); },
  break: (t, o) => { metal(t, 0.55, 430, 0.34, o); nz(t, 0.24, 'bandpass', 1500, 0.9, 0.7, o, 320); thump(t, 0.6, 160, 52, 0.2, o); }, dodge: (t, o) => whoosh(t, o, 900, 3000, 0.16, 0.36), rage: (t, o) => growl(t, o, 92, 0.85, 1.5), tell: (t, o) => { const g = env(t, 0.006, 0.17, 0.2, o); osc('triangle', 587, t, 0.2, g, 932, 0.09); V.k(t, 0, 0, 0.5, o); }, tellbig: (t, o) => { growl(t, o, 70, 0.6, 1.2); const g = env(t, 0.006, 0.24, 0.2, o); osc('triangle', 392, t, 0.28, g, 622, 0.12); },
  rush: (t, o) => { nz(t, 0.42, 'lowpass', 420, 0.8, 0.7, o, 1000, 0.08); for (let i = 0; i < 4; i++) V.t(t + i * 0.1, 0, 0, 0.34, o); }, vanish: (t, o) => { nz(t, 0.3, 'bandpass', 2800, 2, 0.5, o, 300); const g = env(t, 0.004, 0.28, 0.22, o); osc('sine', 760, t, 0.32, g, 90); }, hex: (t, o) => { for (const f of [410, 424, 616]) { const g = env(t, 0.06, 0.5, 0.13, o); osc('sine', f, t, 0.6, g, f * 2.2, 0.3); } nz(t, 0.45, 'bandpass', 900, 3, 0.3, o, 2400, 0.1); },
  beam: (t, o) => { F.bang(t, o); const g = env(t, 0.001, 0.18, 0.24, o); osc('sawtooth', 3400, t, 0.2, g, 260); }, volley: (t, o) => { for (let i = 0; i < 6; i++) { nz(t + i * 0.028, 0.05, 'bandpass', 1200 + Math.random() * 500, 2, 0.4, o); thump(t + i * 0.028, 0.24, 300, 120, 0.06, o); } }, thud: (t, o) => { thump(t, 0.7, 115, 42, 0.2, o); nz(t, 0.1, 'lowpass', 600, 0.7, 0.5, o); }, land: (t, o) => { thump(t, 0.36, 95, 48, 0.1, o); nz(t, 0.07, 'lowpass', 800, 0.7, 0.3, o); }, stomp: (t, o) => thump(t, 0.4, 100, 46, 0.12, o),
  horn: (t, o) => { for (const q of [[0, 98, 0.55], [0.5, 146.8, 1.5]]) { V.brass(t + q[0], q[1], q[2], 0.42, o); V.brass(t + q[0] + 0.01, q[1] * 1.006, q[2], 0.3, o); V.brass(t + q[0], q[1] * 2, q[2], 0.13, o); } for (let i = 0; i < 6; i++) V.T(t + 0.5 + i * 0.24, 0, 0, 0.3 + i * 0.05, o); }, charge: (t, o) => { growl(t, o, 64, 1, 1.3); growl(t + 0.12, o, 88, 0.9, 1); nz(t, 1.3, 'lowpass', 240, 0.8, 1, o, 520, 0.2); for (let i = 0; i < 14; i++) V.t(t + i * 0.085 + Math.random() * 0.03, 0, 0, 0.28, o); },
  raidover: (t, o) => { chord(t, ['a4', 'd5', 'f#5', 'a5'], 0.09, 0.26, 0.4, 'brass', o); V.T(t, 0, 0, 0.45, o); V.T(t + 0.27, 0, 0, 0.5, o); }, captain: (t, o) => growl(t, o, 58, 1.1, 1.7), capdown: (t, o) => { thump(t, 0.9, 140, 32, 0.5, o); chord(t + 0.05, ['d4', 'a4', 'd5', 'f#5'], 0.05, 0.24, 0.5, 'brass', o); }, bite: (t, o) => { growl(t, o, 118, 0.42, 1.5); ring(t, 0.12, 880, 0.2, o); },
  sweet: (t, o) => { const k = 1 + 0.12 * Math.min(4, (o && o.n) || 0); ring(t, 0.16, 1760 * k, 0.42, o); ring(t + 0.02, 0.1, 2637 * k, 0.3, o); }, soon: (t, o) => { V.k(t, 0, 0, 0.35, o); const g = env(t, 0.004, 0.09, 0.09, o); osc('triangle', 196, t, 0.11, g, 120); }, flawless: (t, o) => { chord(t, ['a5', 'd6', 'f#6', 'a6'], 0.04, 0.16, 0.5, 'flute', o); ring(t, 0.16, 1320, 1, o); },
  noblade: (t, o) => { V.k(t, 0, 0, 0.5, o); const g = env(t, 0.004, 0.08, 0.1, o); osc('square', 180, t, 0.1, g, 130); }, webbed: (t, o) => { nz(t, 0.24, 'bandpass', 420, 2, 2.2, o, 1500); thump(t, 0.3, 240, 90, 0.1, o); }, swoosh: (t, o) => { whoosh(t, o, 420, 2000, 0.3, 0.6); ring(t, 0.1, 520, 0.5, o); }, quake: (t, o) => { thump(t, 0.9, 74, 34, 0.9, o); nz(t, 0.9, 'lowpass', 340, 0.7, 0.9, o, 150, 0.04); },
  tap: (t, o) => { V.k(t, 0, 0, 0.5, o); V.bone(t, 520, 0.1, 0.18, o); }, no: (t, o) => { const g = env(t, 0.004, 0.16, 0.2, o); osc('square', 150, t, 0.2, g, 110); },
  buy: (t, o) => { V.T(t, 0, 0, 0.3, o); chord(t, ['d5', 'f#5', 'a5', 'd6'], 0.055, 0.24, 0.3, 'bone', o); metal(t + 0.02, 0.12, 2200, 0.2, o); }, card: (t, o) => { nz(t, 0.12, 'bandpass', 1800, 1.2, 0.3, o, 700); },
  coin: (t, o) => { const g = env(t, 0.002, 0.16, 0.16, o); osc('square', 988, t, 0.05, g); osc('square', 1319, t + 0.05, 0.14, g); }, gem: (t, o) => chord(t, ['e6', 'g#6', 'b6', 'e7'], 0.045, 0.2, 0.4, 'bone', o), ball: (t, o) => V.bone(t, 1500, 0.1, 0.22, o), present: (t, o) => chord(t, ['g5', 'b5', 'd6', 'g6'], 0.07, 0.25, 0.3, 'bone', o), flag: (t, o) => chord(t, ['a4', 'd5'], 0.07, 0.25, 0.2, 'bone', o),
  swing: (t, o) => nz(t, 0.13, 'bandpass', 900, 1.6, 0.34, o, 3200), cut: (t, o) => { nz(t, 0.34, 'bandpass', 700, 1.2, 0.7, o, 5200); metal(t, 0.24, 1500, 0.4, o); },
  hit: (t, o) => { nz(t, 0.07, 'lowpass', 1500, 0.8, 0.55, o); const g = env(t, 0.001, 0.1, 0.5, o); osc('sine', 190, t, 0.12, g, 70); }, crit: (t, o) => { F.hit(t, o); metal(t, 0.4, 1240, 0.32, o); }, arrow: (t, o) => { nz(t, 0.05, 'bandpass', 1400, 2, 0.4, o); const g = env(t, 0.001, 0.07, 0.24, o); osc('triangle', 330, t, 0.09, g, 140); },
  twang: (t, o) => { const s = ac.createBufferSource(); s.buffer = string(147); s.playbackRate.setValueAtTime(1.5, t); s.playbackRate.exponentialRampToValueAtTime(0.9, t + 0.1); const g = env(t, 0.001, 0.2, 0.5, o); s.connect(g); s.start(t); s.stop(t + 0.3); nz(t, 0.09, 'bandpass', 2400, 1.4, 0.16, o, 900); }, bang: (t, o) => { nz(t, 0.16, 'lowpass', 3400, 0.7, 0.8, o, 400); const g = env(t, 0.001, 0.12, 0.5, o); osc('sine', 160, t, 0.14, g, 48); },
  clash: (t, o) => metal(t, 0.26, 900 + Math.random() * 500, 0.16, o), slam: (t, o) => { const g = env(t, 0.002, 0.4, 0.95, o); osc('sine', 105, t, 0.45, g, 32); nz(t, 0.24, 'lowpass', 700, 0.7, 0.7, o, 120); }, boom: (t, o) => { const g = env(t, 0.002, 0.7, 1, o); osc('sine', 120, t, 0.75, g, 26); nz(t, 0.7, 'lowpass', 2600, 0.6, 0.95, o, 90); }, pop: (t, o) => { nz(t, 0.22, 'lowpass', 1700, 0.6, 0.5, o, 160); const g = env(t, 0.002, 0.2, 0.4, o); osc('sine', 150, t, 0.24, g, 44); },
  zap: (t, o) => { nz(t, 0.42, 'highpass', 1600, 0.7, 0.55, o); const g = env(t, 0.002, 0.3, 0.3, o); osc('sawtooth', 1800, t, 0.32, g, 80); nz(t + 0.04, 0.8, 'lowpass', 420, 0.6, 0.6, o, 80); }, ice: (t, o) => { chord(t, ['b6', 'f#6', 'd7'], 0.03, 0.16, 0.3, 'bone', o); nz(t, 0.16, 'highpass', 5000, 1, 0.24, o); }, heal: (t, o) => chord(t, ['d5', 'a5', 'd6'], 0.06, 0.14, 0.3, 'flute', o), block: (t, o) => metal(t, 0.3, 620, 0.14, o), arm: (t, o) => { metal(t, 0.34, 1600, 0.3, o); metal(t + 0.12, 0.34, 2000, 0.3, o); },
  ouch: (t, o) => { const g = env(t, 0.004, 0.16, 0.36, o); osc('sawtooth', 260, t, 0.18, g, 120); nz(t, 0.08, 'lowpass', 900, 0.7, 0.5, o); }, gatehit: (t, o) => { const g = env(t, 0.002, 0.34, 0.6, o); osc('sine', 88, t, 0.36, g, 60); nz(t, 0.1, 'bandpass', 600, 1, 0.4, o); }, gatewarn: (t, o) => { for (let i = 0; i < 3; i++) V.brass(t + i * 0.17, 392, 0.11, 0.24, o); }, gatefall: (t, o) => { F.boom(t, o); chord(t, ['a4', 'f4', 'd4', 'a3'], 0.12, 0.3, 0.5, 'brass', o); },
  bell: (t, o) => { for (const q of [[1, 1], [2.02, 0.7], [2.76, 0.5], [4.1, 0.3], [5.4, 0.2]]) { const g = env(t, 0.003, 2.6 / Math.sqrt(q[0]), 0.34 * q[1], o); osc('sine', 174 * q[0], t, 2.7, g); } nz(t, 0.05, 'bandpass', 2000, 1, 0.3, o); }, leadup: (t, o) => { chord(t, ['d4', 'f#4', 'a4', 'd5'], 0.08, 0.26, 0.2, 'brass', o); V.T(t, 0, 0, 0.4, o); V.T(t + 0.24, 0, 0, 0.45, o); }, call: (t, o) => { V.brass(t, 293.7, 0.1, 0.24, o); V.brass(t + 0.1, 440, 0.16, 0.26, o); },
  chicken: (t, o) => { for (let i = 0; i < 4; i++) { const u = t + i * 0.11 + (i === 3 ? 0.04 : 0), g = env(u, 0.006, i === 3 ? 0.2 : 0.06, 0.22, o); osc('sawtooth', i === 3 ? 620 : 480, u, i === 3 ? 0.24 : 0.08, g, i === 3 ? 900 : 400); } }, groan: (t, o) => { const f = 80 + Math.random() * 50, lp = ac.createBiquadFilter(); lp.type = 'bandpass'; lp.Q.value = 3; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(260, t + 0.4); const g = env(t, 0.03, 0.42, 0.55, o); lp.connect(g); osc('sawtooth', f * 1.3, t, 0.5, lp, f * 0.7); }, yell: (t, o) => { const f = 260 + Math.random() * 120, lp = ac.createBiquadFilter(); lp.type = 'bandpass'; lp.Q.value = 2; lp.frequency.value = 900; const g = env(t, 0.01, 0.22, 0.36, o); lp.connect(g); osc('sawtooth', f, t, 0.26, lp, f * 0.5); },
  revive: (t, o) => { F.boom(t, o); chord(t + 0.05, ['d4', 'a4', 'd5', 'f#5', 'a5', 'd6'], 0.07, 0.24, 0.4, 'brass', o); }, eat: (t, o) => { for (let i = 0; i < 3; i++) nz(t + i * 0.12, 0.06, 'bandpass', 700, 2, 0.5, o, 350); chord(t + 0.36, ['a5', 'd6'], 0.07, 0.2, 0.2, 'bone', o); }, fizz: (t, o) => nz(t, 0.3, 'highpass', 2400, 0.8, 0.3, o, 6000),
  drowse: (t, o) => chord(t, ['a5', 'f5', 'd5', 'a4', 'f4'], 0.12, 0.17, 0.5, 'saw', o), pray: (t, o) => { F.bell(t, o); chord(t, ['d5', 'f#5', 'a5'], 0.1, 0.16, 0.7, 'flute', o); }, drain: (t, o) => { nz(t, 0.4, 'bandpass', 500, 4, 0.7, o, 2400, 0.08); const g = env(t, 0.05, 0.3, 0.26, o); osc('sawtooth', 90, t, 0.4, g, 230); }, deathless: (t, o) => { chord(t, ['c3', 'eb3', 'gb3'], 0.02, 0.4, 1.1, 'pad', o); F.bell(t, o); }, wind: (t, o) => nz(t, 1.9, 'bandpass', 420, 2.4, 0.9, o, 1300, 0.3), stampede: (t, o) => { for (let i = 0; i < 26; i++) V.t(t + i * 0.09 + Math.random() * 0.03, 0, 0, 0.26 * Math.min(1, i / 6, (26 - i) / 6), o); }, dragon: (t, o) => { const lp = ac.createBiquadFilter(); lp.type = 'bandpass'; lp.Q.value = 1.6; lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(1100, t + 0.5); lp.frequency.linearRampToValueAtTime(260, t + 1.4); const g = env(t, 0.12, 1.4, 0.9, o); lp.connect(g); osc('sawtooth', 62, t, 1.6, lp, 40); osc('sawtooth', 93, t, 1.6, lp, 55); nz(t, 1.4, 'bandpass', 900, 1, 0.5, o, 2600, 0.3); }, graves: (t, o) => { F.slam(t, o); nz(t, 0.7, 'lowpass', 500, 1, 0.7, o, 200, 0.05); },
  /* the pachinko machine: ticking pins, a ball rolling up behind the rail, coins that ring longer the more they are worth, reels on a wooden ratchet */
  pin: (t, o) => { nz(t, 0.012, 'highpass', 4200, 0.8, 0.5, o); ring(t, 0.035, 5000 + Math.random() * 1500, 0.035, o); }, spoke: (t, o) => { nz(t, 0.03, 'bandpass', 2700, 3, 0.34, o); ring(t, 0.05, 2200 + Math.random() * 500, 0.09, o); }, plop: (t, o) => { const g = env(t, 0.004, 0.1, 0.05, o); osc('sine', 240, t, 0.12, g, 150, 0.09); }, grip: (t, o) => { V.k(t, 0, 0, 0.16, o); thump(t, 0.1, 210, 150, 0.05, o); },
  launch: (t, o) => { nz(t, 0.24, 'bandpass', 420, 1.6, 1.1, o, 560, 0.02); nz(t + 0.01, 0.22, 'bandpass', 1200, 1.1, 0.5, o, 1700, 0.03); V.k(t, 0, 0, 0.3, o); }, drop: (t, o) => { thump(t, 0.32, 176, 118, 0.09, o); for (const d of [0.02, 0.06]) ring(t + d, 0.03, 4300 + Math.random() * 900, 0.09, o); },
  spin: (t, o) => { for (const d of [0, 0.19]) { thump(t + d, 0.3, 172, 132, 0.12, o); nz(t + d, 0.06, 'bandpass', 900, 1.2, 0.6, o); } for (let i = 0; i < 15; i++) { nz(t + i * 0.03, 0.02, 'bandpass', 1100 + (i % 3) * 420, 1.5, 0.75 - i * 0.034, o); nz(t + i * 0.03 + 0.008, 0.014, 'bandpass', 3400 + (i % 4) * 700, 1.3, 0.55 - i * 0.025, o); } const g = env(t, 0.02, 0.52, 0.2, o), q = osc('triangle', 470, t, 0.56, g); [[0.13, 425], [0.3, 500], [0.42, 400], [0.52, 338]].forEach(e => q.frequency.linearRampToValueAtTime(e[1], t + e[0])); },
  cup5: (t, o) => { clink(t, 0.7, o); chime(t, 587, 0.15, 0.5, o); }, cup10: (t, o) => { clink(t, 0.85, o); chime(t, 494, 0.1, 0.45, o); chime(t + 0.07, 988, 0.1, 0.4, o); }, cup25: (t, o) => { clink(t, 1, o); clink(t + 0.13, 0.5, o); chime(t, 523, 0.15, 0.75, o); chime(t + 0.1, 740, 0.15, 0.7, o); chime(t + 0.1, 932, 0.09, 0.4, o); },
  jackpot: (t, o) => { chord(t, ['g4', 'b4', 'd5', 'g5', 'b5', 'd6', 'g6'], 0.07, 0.28, 0.3, 'bone', o); chord(t, ['g3', 'd4', 'g4'], 0.02, 0.26, 0.7, 'brass', o); },
  winner: (t, o) => { clink(t, 0.6, o); chime(t, 587, 0.2, 0.7, o); chime(t + 0.17, 784, 0.18, 0.7, o); chime(t + 0.34, 988, 0.2, 1.1, o); chime(t + 0.34, 392, 0.14, 0.9, o); for (let i = 0; i < 7; i++) ring(t + 0.4 + i * 0.09, 0.035, 3900 + Math.random() * 2200, 0.12, o); },
  page: (t, o) => nz(t, 0.24, 'bandpass', 900, 0.9, 0.3, o, 2600, 0.05), 
  /* running: a dull heel and a little grit; on the bridge the planks answer */
  step: (t, o) => { nz(t, 0.055, 'lowpass', 300 + Math.random() * 130, 0.8, 0.34, o, 140); nz(t + 0.018, 0.05, 'bandpass', 1500 + Math.random() * 700, 0.9, 0.055, o); },
  stepw: (t, o) => { const g = env(t, 0.002, 0.07, 0.2, o); osc('triangle', 150 + Math.random() * 36, t, 0.1, g, 96, 0.06); nz(t, 0.05, 'bandpass', 620 + Math.random() * 160, 2.4, 0.2, o); }
};
/* heavy blows are many sounds at once: kept low enough that a small speaker does not crackle */
const LOUD = { horn: 0.75, charge: 0.6, captain: 0.7, capdown: 0.65, bite: 0.6, slice: 0.5, crit: 0.6, finish: 0.55, smash: 0.55, parry: 0.6, fury: 0.6, break: 0.55, slam: 0.62, boom: 0.6, quake: 0.6, thud: 0.7, gatefall: 0.6, revive: 0.7, graves: 0.7, pray: 0.8, beam: 0.7 };
const GAP = { step: 0.1, stepw: 0.1, plop: 0.07, spoke: 0.05, drop: 0.06, launch: 0.05, hit: 0.05, slice: 0.045, crit: 0.08, ting: 0.05, tell: 0.12, tellbig: 0.3, thud: 0.06, land: 0.1, stomp: 0.08, dodge: 0.2, hex: 0.12, volley: 0.1, rush: 0.2, rage: 0.4, vanish: 0.12, arrow: 0.05, twang: 0.06, clash: 0.09, coin: 0.05, groan: 0.16, yell: 0.16, zap: 0.07, pop: 0.07, ice: 0.1, block: 0.08, pin: 0.025, swing: 0.05, heal: 0.18, ouch: 0.1, gatehit: 0.14, slam: 0.09, bang: 0.07, boom: 0.07 };
S.play = function (k, o) {
  if (!ac || ac.state !== 'running' || !F[k] || L.save.set.sfx < 0.02) return; const t = now(); if (last[k] && t - last[k] < (GAP[k] || 0.03)) return; if (busy > 26 && GAP[k]) return; last[k] = t; busy++; setTimeout(() => busy--, 260);
  let to = sfx; const loud = LOUD[k] || 1; if (loud < 1 && !o) o = { v: 1 }; if (o && (o.v !== undefined || o.pan !== undefined)) { const g = ac.createGain(); g.gain.value = (o.v === undefined ? 1 : o.v) * loud; if (ac.createStereoPanner && o.pan !== undefined) { const p = ac.createStereoPanner(); p.pan.value = L.clamp(o.pan, -0.8, 0.8); g.connect(p); p.connect(sfx); } else g.connect(sfx); to = g; }
  if (o && o.n) to.n = o.n; try { F[k](t + 0.004, to); } catch (e) { /* a browser that lacks one of the nodes just skips this sound */ }
};
/* battle events to sounds */
S.event = function (e, v) {
  if (!ac) return; const x = e.x === undefined ? v.cam + v.vw / 2 : e.x, d = (x - v.cam - v.vw / 2) / (v.vw / 2) * (v.flip ? -1 : 1), o = { pan: d * 0.7, v: Math.abs(d) > 1 ? Math.max(0.15, 1.1 - Math.abs(d) * 0.5) : 1 }, p = (k, q) => S.play(k, Object.assign({}, o, q));
  switch (e.t) {
    case 'swing': p('swing' + (e.k || 0), { v: o.v * (e.man ? 1 : 0.7) }); break; case 'move': p({ dash: 'dash', rise: 'rise', slam: 'plunge' }[e.k]); break; case 'tell': p(e.big ? 'tellbig' : 'tell'); break; case 'swoosh': p(e.k === 'quake' ? 'quake' : 'swoosh'); break; case 'hit': if (e.by === 'sword' || e.by === 'cut') { p('slice'); if (e.crit) p('crit', { v: o.v * 0.7 }); } else if (e.crit) p('crit'); else if (e.by === 'bow' || e.by === 'tower') p('arrow'); else if (e.team === 1) p('hit'); else p('hit', { v: o.v * 0.6 }); break;
    case 'twang': p('twang', { v: o.v * (e.soft ? 0.45 : 1) }); break; case 'clash': p('clash', { v: o.v * 0.5 }); break; case 'boom': p(e.small ? 'pop' : 'boom'); break; case 'die': if (e.team === 1) p(L.battle && L.battle.mode === 'rising' ? 'yell' : 'groan', { v: o.v * (e.big ? 1.5 : 0.75) }); else p('pop', { v: 0.5 }); if (e.big) p('slam'); /* the boss who came early is gone, the wave is not */ if (S.track === 'boss' && L.battle && L.battle.state === 'fight' && !L.battle.units.some(u => u.boss && u.alive)) S.music(L.battle.raid ? 'raid' : L.battle.mode === 'rising' ? 'rising' : 'battle'); break;
    case 'take': p({ coin: 'coin', gem: 'gem', ball: 'ball', flag: 'flag', present: 'present' }[e.kind]); break; case 'ability': if (e.id === 'cut') p('cut'); else if (e.id === 'wind') p('wind'); else if (e.id === 'stampede') { p('stampede'); p('call'); } else if (e.id === 'dragon') p('dragon'); else if (e.id === 'graves') p('graves'); break;
    case 'sweet': S.play('sweet', Object.assign({}, o, { n: e.n })); break; case 'horn': S.play('horn'); if (e.k !== 'boss' && S.track !== 'boss') S.music('raid'); break; case 'charge': S.play('charge'); break; case 'raidover': S.play('raidover'); if (S.track === 'raid') S.music(L.battle && L.battle.mode === 'rising' ? 'rising' : 'battle'); break;
    case 'say': if (e.boss) { S.play('gatewarn'); S.music('boss'); } else if (e.c !== '') { S.play('call'); } break; case 'won': S.after = 'menu'; S.track = null; S.music('won'); break; case 'down': S.after = 'menu'; S.track = null; S.music('down'); break; case 'bolt': p('zap'); break; case 'rise': case 'hands': p('pop'); break; case 'slam': p('slam'); if (e.k === 'quake') p('quake'); break; case 'smash': p(e.foe ? 'slam' : e.slam ? 'smash' : 'finish'); break;
    case 'step': p(e.wood ? 'stepw' : 'step'); break;
    case 'wind': break;           /* a big enemy lifting its weapon: seen, not heard */
    default: if (F[e.t]) p(e.t);
  }
};
S.list = Object.keys(F); S.tracks = TR;
})(window);
