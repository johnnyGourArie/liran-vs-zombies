/* The battle rules. No drawing and no sound in here: the battle only keeps a list of
   things that happened (this.ev), which the renderer and the sound player read. */
(function (G) {
'use strict';
const L = G.LVZ, D = L.D;

const W = L.WORLD = { len: 3400, left: -560, gate: 300, front: 400, bell: 484, bridge: [700, 1170], towers: [-204, 634], reach: [855, 1312], towerY: 238, heroMin: -120, heroMax: 3270, spawn: 3490, bowR: 470, swordR: 160 };
/* How the hero fights. Left alone he cuts and shoots by himself, once every BEAT seconds, each blow OWN times as strong as one of the player's. In the player's hands the sword does far more:
   a tap is a cut, and well-timed taps chain into four: chop, backhand, spin, and a leaping finisher. The next one has to come on the beat (BEATS): too early and he
   loses his footing, too late and the chain is over, right on it and the cut bites far deeper. A swipe is a move that costs one of three charges:
   sideways he dashes through everyone, up he throws them into the air and goes up after them (cuts then carry on up there), down he slams the ground. A cut begun just before a blow lands turns it aside.
   hit: when it lands, free: when the next may follow, end: when he is at rest again, main: what the target takes, more: what others in reach take, push/pop: how far and how high they fly. */
const CUTS = L.CUTS = [
  { hit: 0.18, free: 0.27, end: 0.46, main: 1.1, more: 0.45, push: 34, pop: 0, stop: 0.05 }, { hit: 0.13, free: 0.25, end: 0.42, main: 1, more: 0.65, push: 40, pop: 150, stop: 0.05 },
  { hit: 0.16, free: 0.31, end: 0.46, main: 1, more: 0.85, push: 56, pop: 0, stop: 0.06, round: 1 }, { hit: 0.3, free: 0.5, end: 0.7, main: 2.4, more: 1.5, push: 96, pop: 330, stop: 0.11, smash: 1, round: 1, r: 196 }
];
const MOVES = L.MOVES = { dash: { end: 0.34, free: 0.2, main: 1.5, go: 250 }, rise: { hit: 0.12, end: 0.46, free: 0.26, main: 1.4, pop: 640 }, slam: { hit: 0.16, end: 0.56, free: 0.36, main: 1.8, pop: 270, r: 210 } };
const DRAW = L.DRAW = { hit: 0.3, end: 0.58 }, BEAT = 1, OWN = 0.69, SWORDX = 1.7, BOWX = 2.75, REEL = 0.36, RUN = L.RUN = 330, PARRY = L.PARRY = 0.2, FALL = 1700;
/* at: when, after a cut began, the next one is due. soon, late: how far off a tap may be and still chain. sweet: how close it has to be to be perfect */
const BEATS = L.BEATS = { at: [0.41, 0.39, 0.48], soon: 0.13, late: 0.22, sweet: 0.075 };
/* An ability is acted out: down, a leap, and he hangs in the air. all: how long that takes, small: the same for the quick bite of the undead Liran, strike: when it takes effect, free: from when on running ends it */
const CAST = L.CAST = { all: 1.1, small: 0.6, strike: 0.16, free: 0.5 };
/* how many of his cuts they take before they have had enough and strike back, by build */
const GRIT = L.GRIT = { light: 4, armed: 3, heavy: 2 };
/* What monsters can do besides hitting what is in front of them. Every one of these is announced: they crouch, roar or raise an arm for `wind` seconds, and the ground shows where it will land.
   min, max: how far away the target has to be, cd: seconds between two, dmg: times their normal blow, r: how wide */
const ACT = L.ACT = {
  sh0: [{ k: 'leap', min: 85, max: 210, cd: 6, wind: 0.5, dmg: 1.4 }], shA: [{ k: 'throw', min: 150, max: 380, cd: 6.5, wind: 0.5, dmg: 0.9, what: 'axe' }], shS: [{ k: 'guard', min: 0, max: 150, cd: 5, dur: 1.5 }], shH: [{ k: 'pound', min: 0, max: 100, cd: 5.5, wind: 0.62, dmg: 1.25, r: 105 }], shP: [{ k: 'lunge', min: 110, max: 235, cd: 5, wind: 0.42, dmg: 1.3 }], shB: [{ k: 'rain', min: 150, max: 440, cd: 9, wind: 0.95, dmg: 1.4, r: 66 }],
  brA: [{ k: 'charge', min: 150, max: 460, cd: 8, wind: 0.62, dmg: 1.4, sp: 440 }], brS: [{ k: 'guard', min: 0, max: 150, cd: 6, dur: 1.7 }, { k: 'charge', min: 170, max: 420, cd: 10, wind: 0.62, dmg: 1.3, sp: 420 }], brH: [{ k: 'pound', min: 0, max: 130, cd: 6, wind: 0.72, dmg: 1.4, r: 150 }, { k: 'charge', min: 190, max: 420, cd: 11, wind: 0.7, dmg: 1.3, sp: 400 }], brP: [{ k: 'charge', min: 180, max: 500, cd: 8, wind: 0.6, dmg: 1.4, sp: 470 }], brB: [{ k: 'rain', min: 150, max: 470, cd: 8, wind: 0.95, dmg: 1.5, r: 78, n: 3 }],
  bat: [{ k: 'dive', min: 0, max: 260, cd: 4.5, wind: 0.35, dmg: 1.3 }], batE: [{ k: 'dive', min: 0, max: 300, cd: 3.6, wind: 0.32, dmg: 1.3 }], grider: [{ k: 'charge', min: 200, max: 680, cd: 6.5, wind: 0.5, dmg: 1.5, sp: 600 }], hag: [{ k: 'hex', min: 80, max: 520, cd: 5.5, wind: 0.6, dmg: 0.6, n: 3 }, { k: 'summon', min: 0, max: 900, cd: 15, wind: 0.8, id: 'sh0', n: 2 }],
  oniS: [{ k: 'jump', min: 120, max: 400, cd: 7, wind: 0.5, dmg: 1.4, r: 108 }], oniB: [{ k: 'quake', min: 60, max: 520, cd: 7, wind: 0.85, dmg: 0.75, go: 620 }, { k: 'jump', min: 170, max: 460, cd: 11, wind: 0.6, dmg: 1.1, r: 165 }], whW: [{ k: 'roll', min: 130, max: 700, cd: 7, wind: 0.7, dmg: 0.9, sp: 520 }], whF: [{ k: 'roll', min: 130, max: 700, cd: 6.5, wind: 0.65, dmg: 0.9, sp: 560 }], whS: [{ k: 'roll', min: 130, max: 700, cd: 6, wind: 0.6, dmg: 0.9, sp: 600 }],
  ten: [{ k: 'blink', min: 90, max: 460, cd: 7, wind: 0.42, dmg: 1.2 }, { k: 'fan', min: 130, max: 430, cd: 8, wind: 0.5, dmg: 0.45, n: 3 }], tenF: [{ k: 'fan', min: 60, max: 430, cd: 5, wind: 0.5, dmg: 0.5, n: 3 }, { k: 'dive', min: 0, max: 300, cd: 6, wind: 0.4, dmg: 1.2 }],
  spid: [{ k: 'web', min: 120, max: 560, cd: 6, wind: 0.5, dmg: 0.4 }, { k: 'jump', min: 170, max: 480, cd: 9, wind: 0.55, dmg: 1, r: 140 }, { k: 'summon', min: 0, max: 900, cd: 13, wind: 0.6, id: 'spidling', n: 2 }], shog: [{ k: 'crescent', min: 120, max: 700, cd: 6, wind: 0.65, dmg: 0.6, go: 760 }, { k: 'jump', min: 200, max: 620, cd: 11, wind: 0.6, dmg: 0.8, r: 180 }, { k: 'storm', min: 0, max: 800, cd: 13, wind: 1, dmg: 0.5, r: 74, n: 4 }],
  tIron: [{ k: 'pound', min: 0, max: 130, cd: 6, wind: 0.65, dmg: 1.2, r: 140 }], tFarm: [{ k: 'leap', min: 85, max: 250, cd: 4.5, wind: 0.36, dmg: 1.3 }], tNight: [{ k: 'blink', min: 80, max: 480, cd: 5, wind: 0.36, dmg: 1.4 }], tGen: [{ k: 'charge', min: 160, max: 560, cd: 8, wind: 0.6, dmg: 1.2, sp: 480 }, { k: 'pound', min: 0, max: 140, cd: 7, wind: 0.65, dmg: 1.2, r: 160 }], tFrost: [{ k: 'rain', min: 150, max: 460, cd: 7.5, wind: 0.9, dmg: 1.1, r: 80, ice: 1 }], tGun: [{ k: 'aim', min: 150, max: 560, cd: 7, wind: 1.1, dmg: 1.5 }], tRider: [{ k: 'charge', min: 200, max: 700, cd: 8, wind: 0.5, dmg: 1, sp: 620 }, { k: 'storm', min: 0, max: 700, cd: 11, wind: 0.95, dmg: 0.5, r: 74, n: 3 }],
  gIron: [{ k: 'quake', min: 60, max: 620, cd: 7, wind: 0.9, dmg: 0.55, go: 720 }, { k: 'pound', min: 0, max: 220, cd: 9, wind: 0.8, dmg: 0.9, r: 240 }], gFarm: [{ k: 'quake', min: 60, max: 620, cd: 6.5, wind: 0.85, dmg: 0.55, go: 720 }, { k: 'jump', min: 220, max: 600, cd: 11, wind: 0.6, dmg: 0.7, r: 210 }],
  hKn: [{ k: 'throw', min: 130, max: 340, cd: 6, wind: 0.42, dmg: 0.8, what: 'knife' }], hSw: [{ k: 'guard', min: 0, max: 140, cd: 5.5, dur: 1.3 }], hBl: [{ k: 'guard', min: 0, max: 150, cd: 4.5, dur: 1.6 }], hAr: [{ k: 'rain', min: 150, max: 440, cd: 9, wind: 0.95, dmg: 1.5, r: 66 }], hGu: [{ k: 'aim', min: 150, max: 540, cd: 8, wind: 1.1, dmg: 1.4 }], hPi: [{ k: 'lunge', min: 110, max: 240, cd: 5, wind: 0.42, dmg: 1.3 }], hIr: [{ k: 'pound', min: 0, max: 130, cd: 6, wind: 0.65, dmg: 1.2, r: 135 }], hMo: [{ k: 'hex', min: 80, max: 480, cd: 6, wind: 0.6, dmg: 0.55, n: 2 }],
  hGe: [{ k: 'charge', min: 160, max: 520, cd: 9, wind: 0.6, dmg: 1.2, sp: 460 }, { k: 'pound', min: 0, max: 140, cd: 7, wind: 0.65, dmg: 1.2, r: 150 }], hLa: [{ k: 'charge', min: 200, max: 680, cd: 6.5, wind: 0.5, dmg: 1.4, sp: 600 }], hTa: [{ k: 'pound', min: 0, max: 100, cd: 5.5, wind: 0.6, dmg: 1.3, r: 95 }], hS1: [{ k: 'charge', min: 120, max: 320, cd: 7, wind: 0.5, dmg: 1.2, sp: 380 }], hS2: [{ k: 'charge', min: 120, max: 340, cd: 7, wind: 0.5, dmg: 1.2, sp: 400 }], hS3: [{ k: 'charge', min: 120, max: 360, cd: 6.5, wind: 0.5, dmg: 1.2, sp: 420 }],
  hFr: [{ k: 'rain', min: 150, max: 450, cd: 8, wind: 0.9, dmg: 1, r: 78, ice: 1 }], hNi: [{ k: 'blink', min: 80, max: 460, cd: 6, wind: 0.4, dmg: 1.3 }], hRi: [{ k: 'charge', min: 200, max: 700, cd: 8, wind: 0.5, dmg: 1, sp: 600 }, { k: 'storm', min: 0, max: 700, cd: 11, wind: 0.95, dmg: 0.5, r: 74, n: 3 }], hGF: [{ k: 'quake', min: 60, max: 560, cd: 7, wind: 0.85, dmg: 0.6, go: 640 }], hGI: [{ k: 'quake', min: 60, max: 620, cd: 7, wind: 0.9, dmg: 0.55, go: 700 }, { k: 'pound', min: 0, max: 200, cd: 9, wind: 0.8, dmg: 0.9, r: 220 }]
};
const RAGE = { brA: 1, brS: 1, brH: 1, brP: 1, oniS: 1, oniB: 1, tFarm: 1, tGen: 1, hGe: 1, ten: 1, shog: 1, gFarm: 1 };       /* these lose their temper when they are nearly beaten */
const CRAWL = { sh0: 0.24, shA: 0.2, shS: 0.16, shP: 0.16, shB: 0.12 };
const TRAITS = L.TRAITS = ['swift', 'stone', 'leech', 'burst'];
const along = (a, w) => { let i = 0; while (i < a.length - 2 && w > a[i + 1][0]) i++; const [w0, k0] = a[i], [w1, k1] = a[i + 1]; return L.lerp(k0, k1, L.clamp((w - w0) / (w1 - w0), 0, 1)); };
/* How hard it is.
   hard: everything at once, 1.2 is a fifth harder. wave: how strong monsters are in each wave compared with their entry in the list (found by letting a pretend player of middling skill play every wave many times), sting: how much of that goes into their blows. boss: the same for the bosses' health, fang: and for the blows of a boss that would be too tame, court: how much weaker the others are in a boss wave.
   hero: extra weight of their big attacks on him, ally and gate: how much of those the others take, wall: how much of a normal blow the gate takes, busy: every so many waves one more of them may be up to something at the same time, cd: seconds between two such attacks,
   crawl: how often what is left of them crawls on, most: how many may be on the field, elite: how often one is special, cap: how tough a captain is, rest: seconds of peace after a big attack, mend: how much of the gate is repaired then, blade: charges he gets back per second, runner: how many of the light ones run past him */
const TUNE = L.TUNE = {
  hard: { classic: 1.03, rising: 1.09 },
  wave: {
    classic: [1.48, 1.78, 2.64, 3.65, 2.03, 2.36, 2.86, 2.13, 0.97, 1.71, 2.06, 2.29, 2.5, 2.04, 3.24, 1.07, 1, 1.15, 1.17, 1.08, 1.23, 0.83, 1.21, 1.06, 1.27, 1.14, 0.98, 0.98, 1.05, 1.44, 1.82, 2.58, 1.4, 1.27, 1.91, 1.86, 1.64, 1.73, 1.51, 1.7, 1.46, 1.33, 1.76, 1.6, 2.35, 1.71, 2.22, 2.09, 3.09, 2.15, 2.95, 5.84, 2.44, 4.62, 5.41, 4.28, 4.06, 3.16, 2.85, 2.41, 3.93, 5.01, 4.21, 1.6, 1.98, 3.13, 3.6, 2.71, 2.05, 2.79],
    rising: [1.42, 1.77, 2.69, 3.4, 4.2, 3.7, 2.88, 1.43, 1.54, 1.48, 1.87, 3.1, 1.37, 0.9, 1.98, 1.29, 1.44, 1.88, 1.67, 1.46, 1.18, 1.81, 1.69, 1.45, 1.58, 1.28, 2.26, 2.28, 2.13, 2.2]
  },
  sting: 0.8,
  boss: { classic: { 10: 0.57, 20: 3.6, 30: 2.69, 40: 3.6, 50: 1.25, 60: 3.46, 63: 0.68, 65: 0.5, 70: 0.57 }, rising: { 10: 1.7, 20: 2.4, 30: 0.62 } }, fang: { classic: { 40: 2.4 }, rising: {} }, court: 0.85,
  hero: 1.3, ally: 0.2, gate: 0.15, wall: 0.5, busy: 18, cd: 1.2, crawl: 1, most: 26, elite: 1.5, cap: 3.2, rest: 4.5, mend: 0.1, blade: 0.13, runner: 0.25
};
L.tough = (mode, w, ease) => { const k = (TUNE.wave[mode][w - 1] || 1) * TUNE.hard[mode] * (w > 10 && (D.BOSS[mode] || {})[w] ? TUNE.court : 1) * (1 - (ease || 0)); return { hp: k, dmg: 1 + (k - 1) * TUNE.sting }; };
/* whoever loses the same wave again and again gets a little help: from the third time on its monsters are a bit weaker each time, by a quarter at most */
L.mercy = (side, w) => side.lost && side.lost.w === w ? L.clamp((side.lost.n - 2) * 0.05, 0, 0.25) : 0;
/* how far behind them something may be for them still to hit it */
const BACK = 30;
/* and how much room two comrades leave between them */
const ROOM = 66, FRIENDS = 20;
/* a bomb that dies: r: how wide, dmg: how much of its own strength the others take, back: how fast the sword sends it off */
const BLAST = L.BLAST = { r: 140, dmg: 1.5, back: 460 };
const SUPPORT = { heal: 1, buff: 1, smith: 1, gunsmith: 1, necro: 1 };
/* some of the light ones do not stop for the hero: they run past him to the gate, unless he hits them */
const light = u => u.d.pts <= 4 && !u.d.k && !u.fly && !u.heavy && !u.stiff && !u.big && !u.d.horse && !u.elite, passes = u => u.runner;
/* healers mend whoever needs it most, and every so many seconds everyone within r at once */
const HEALRING = L.HEALRING = { every: 11, r: 150 };

/* ---------- what a wave is made of ---------- */
/* how much may come in one wave, in the points of data.js. The middle waves hold dear monsters, so there are a few less of them */
const MASS = { classic: [[1, 1], [12, 1], [16, 0.88], [20, 0.74], [26, 0.72], [32, 0.9], [45, 1], [70, 1.05]], rising: [[1, 1], [10, 1], [15, 0.76], [20, 0.95], [30, 1.05]] };
L.waveBudget = function (mode, w) {
  return (mode === 'rising' ? 36 + 10 * w + 0.3 * w * w : 35 + 6.4 * w + 0.21 * w * w) * along(MASS[mode], w);
};
/* Where in a wave its big attacks come, as parts of the whole. The first waves have one, the last ones four, and no two waves in a row have them in the same places. */
const ATTACKS = [
  [[0.5], [0.4], [0.6]], [[1 / 3, 2 / 3], [0.5], [0.28, 0.6], [0.4, 0.7]], [[0.25, 0.55], [1 / 3, 2 / 3], [0.22, 0.45, 0.7], [0.4, 0.68]],
  [[0.25, 0.5, 0.75], [1 / 3, 2 / 3], [0.2, 0.45, 0.7], [0.3, 0.5, 0.72]], [[0.2, 0.4, 0.6, 0.78], [0.25, 0.5, 0.75], [0.18, 0.36, 0.56, 0.76], [1 / 3, 0.55, 0.76]]
];
/* From wave 40 on the bosses do not wait for the end. This is where in the wave each of them walks in; everybody else, big attacks too, keeps coming around him, and a last stand ends the wave */
const EARLY = L.EARLY = { classic: { 40: [0.12], 50: [0.1], 60: [0.3], 63: [0.2], 65: [0.4], 70: [0.25, 0.5] }, rising: {} };
L.attacksOf = function (mode, w) {
  const q = mode === 'rising' ? w * 2 + 2 : w, t = ATTACKS[q < 5 ? 0 : q < 12 ? 1 : q < 28 ? 2 : q < 48 ? 3 : 4], a = t[(w - 1) % t.length], early = EARLY[mode][w]; if (!early) return (D.BOSS[mode][w] ? a.filter(f => f < 0.7) : a).slice();
  /* a big attack keeps its distance from the moment a boss comes in */ const out = []; for (let f of a) { for (const e of early) if (Math.abs(f - e) < 0.1) f = f >= e || e <= 0.25 ? e + 0.11 : e - 0.11; if (f < 0.84 && !early.some(e => Math.abs(e - f) < 0.1) && !out.some(o => Math.abs(o - f) < 0.1)) out.push(f); } return out;
};
/* What a big attack is made of. need: only in waves that hold such monsters, like: how much each kind is wanted, gap: seconds between two of them, run: how much faster than usual they come */
const KIND = L.KIND = {
  horde: { a: 'a horde', b: 'breaks loose!', z: ['a mob', 'storms in!'], like: e => e.pts <= 2.4 ? 5 : e.pts < 8 ? 0.6 : 0.1, gap: 0.3, run: 1.15 },
  grave: { a: 'the ground', b: 'is moving!', z: ['ambush!', 'behind you!'], like: e => e.pts <= 6 && !e.horse && !e.fly && e.k !== 'bomb' ? 4 : 0, gap: 0.35, run: 1.05, under: 1 },
  heavy: { a: 'the big ones', b: 'are coming!', z: ['the big ones', 'are coming!'], need: e => e.pts >= 5 && !e.horse && e.k !== 'bomb', like: e => e.pts >= 5 && e.pts < 30 ? 5 : e.pts <= 2 ? 1.2 : 0.3, gap: 0.7, run: 1.1 },
  sky: { a: 'look up!', b: 'they fly!', z: ['look up!', 'they fly!'], need: e => e.fly, like: e => e.fly ? 9 : e.pts <= 2 ? 1 : 0.1, gap: 0.45, run: 1.08 },
  riders: { a: 'hoofbeats!', b: 'riders!', z: ['hoofbeats!', 'riders!'], need: e => e.horse && e.pts < 20, like: e => e.horse && e.pts < 20 ? 8 : e.pts <= 2 ? 1 : 0.1, gap: 0.8, run: 1.03 },
  fire: { a: 'fire', b: 'in the dark!', z: ['powder', 'incoming!'], need: e => e.k === 'bomb', like: e => e.k === 'bomb' ? 5 : e.pts <= 2.4 ? 3 : 0.4, gap: 0.6, run: 1 },
  arrows: { a: 'arrows', b: 'incoming!', z: ['arrows', 'incoming!'], need: e => e.k === 'shoot', like: e => e.k === 'shoot' ? 6 : e.shield || e.heavy ? 1.6 : e.pts <= 2.4 ? 1 : 0.2, gap: 0.4, run: 1.1 }
};
const FOOT = { classic: [['shA', 'shS'], ['shS', 'shH']], rising: [['hKn', 'hSw'], ['hSw', 'hNi']] };
const lead = id => { const e = D.EN[id]; return !SUPPORT[e.k] && e.k !== 'bomb' && e.k !== 'rush' && !e.fly && !e.big && e.pts < 26; };
/* who comes in a wave. Later on some of them send their big sisters */
L.foesOf = (mode, w) => D.WAVES[mode][w - 1].map(id => mode !== 'classic' ? id : id === 'bat' && w >= 25 ? 'batE' : id === 'drum' && w > 50 ? 'drumE' : id === 'pipe' && w > 50 ? 'pipeE' : id);
/* A wave: quiet stretches in which they come in small groups, big attacks led by a captain, and at the end a boss or a last stand.
   Each entry: t (seconds), id, atk (which big attack it belongs to), cap (it is the captain), boss. out.marks: where the big attacks begin */
const TRIO = 0.42; /* seconds between the riders of one group */
L.buildWave = function (mode, w, lv, rnd) {
  const ids = L.foesOf(mode, w);
  const boss = (D.BOSS[mode][w] || []).slice(), early = EARLY[mode][w], E = id => D.EN[id], total = L.waveBudget(mode, w), out = [], marks = out.marks = [];
  const norm = ids.filter(id => !E(id).boss && !(boss.includes(id) && E(id).pts > 20 && w <= 40)), core = norm.filter(id => !SUPPORT[E(id).k]), help = norm.filter(id => SUPPORT[E(id).k]);
  /* picks monsters until the budget is spent, cheap ones more often than dear ones */
  const draw = (budget, like, most) => { const a = []; let left = budget; const W0 = core.map(id => Math.pow(E(id).pts, -0.62) * like(E(id))), sum = W0.reduce((p, q) => p + q, 0); if (!sum) return a; for (let n = 0; n < 240 && left > 0 && a.length < most; n++) { let r = rnd() * sum, i = 0; while (i < core.length - 1 && r > W0[i]) r -= W0[i++]; const p = E(core[i]).pts; if (p > left * 1.5 && (a.length || n < 60)) continue; a.push(core[i]); left -= p; } return a; };
  const plan = L.attacksOf(mode, w), N = plan.length, last = boss.length && !early ? 0.12 : 0.16, each = Math.min(0.28, 0.5 / N), most = Math.round(L.clamp(10 + w * 0.4, 10, 24));
  /* the quiet part: at least one of everything this wave is known for */
  const calm = core.slice(), used = calm.reduce((s, id) => s + E(id).pts, 0); calm.push(...draw(Math.max(total * 0.12, total * (1 - last - each * N) - boss.reduce((s, b) => s + E(b).pts * 0.3, 0) - used), () => 1, 90)); for (const id of help) for (let i = 0; i < 1 + Math.floor(w / 16); i++) calm.push(id);
  const small = core.filter(id => E(id).pts <= 2.4 && E(id).k !== 'bomb'), few = small.length ? small : core.slice().sort((a, b) => E(a).pts - E(b).pts).slice(0, 2);
  /* the attacks: a different kind each time, as far as this wave allows */
  const can = Object.keys(KIND).filter(k => !KIND[k].need || core.some(id => KIND[k].need(E(id)))).filter(k => k !== 'grave' || w > 3), kinds = []; for (let i = 0; i < N; i++) { const rest = can.filter(k => !kinds.includes(k) && (k !== 'horde' || rnd() < 0.5 || can.length < 3)); kinds.push((rest.length ? rest : can)[Math.floor(rnd() * (rest.length || can.length))]); }
  const heads = core.filter(lead).sort((a, b) => E(b).pts - E(a).pts), head = () => heads.length ? heads[Math.floor(rnd() * Math.min(heads.length, 3))] : null;
  const wings = kinds.map(k => { const a = draw(total * each, KIND[k].like, most); return a.length ? a : draw(total * each, () => 1, most); }), end = draw(total * last, e => e.pts < 12 ? 1.5 : 0.7, most);
  /* a big attack has to look like one: where dear monsters used up the budget, foot soldiers run along */
  { const foot = core.filter(id => E(id).pts <= 4 && !E(id).k && !E(id).fly), run = foot.length ? foot : FOOT[mode][w > 20 ? 1 : 0], least = Math.round(L.clamp(8 + w * 0.08, 8, 13)); for (const a of wings.concat([end])) { const n = a === end ? least - 3 : least; while (a.length < n) a.push(run[Math.floor(rnd() * run.length)]); } }
  { const need = Math.round((wings.reduce((s, a) => s + a.length + 1, 0) + end.length) * L.clamp(1.15 + w * 0.05, 1.2, 1.55)); while (calm.length < need) calm.push(few[Math.floor(rnd() * few.length)]); }
  /* light ones lead, heavy ones build up through the wave */
  const flow = calm.map(id => { const p = E(id).pts, late = Math.min(0.42, p / 60); return { id, k: late + rnd() * (1 - late * 0.75) }; }).sort((a, b) => a.k - b.k).map(q => q.id);
  /* riders keep together: three in a row, partly hiding each other */ const horse = id => E(id).horse && E(id).pts < 20; { const at = flow.map((id, i) => horse(id) ? i : -1).filter(i => i >= 0); while (at.length > 2) { const p = at.splice(-3), id = flow[p[1]]; flow.splice(p[2], 1); flow.splice(p[0], 1); flow[p[1] - 1] = [flow[p[1] - 1], id, id]; } }
  /* bombs come five at a time, close enough to set each other off */ { const at = flow.map((id, i) => !id.pop && E(id).k === 'bomb' && !E(id).stiff ? i : -1).filter(i => i >= 0); while (at.length > 1) { const p = at.splice(-5), five = p.map(i => flow[i]); for (const i of p.slice(1).reverse()) flow.splice(i, 1); flow[p[0]] = five; } }
  let left = flow.length; for (const q of flow) if (q.pop) left += q.length - 1;
  const all = left + wings.reduce((s, a) => s + a.length + 1, 0) + end.length + (early ? boss.length + 1 : boss.length || 1), size = Math.round(L.clamp(3 + w / 16, 3, 6)), rest = L.clamp(8.6 - w * 0.035, 6.6, 8.6); let t = 1.5;
  const rank = id => { const e = E(id); return SUPPORT[e.k] ? 4 : e.k === 'shoot' ? 3 : e.r > 120 ? 2 : e.shield || e.heavy ? 0 : 1; };
  const quiet = n => { const a = []; while (n > 0 && flow.length) { const q = flow.shift(), k = q.pop ? q.length : 1; a.push(q); n -= k; left -= k; } const one = q => q.pop ? q[0] : q; for (let i = 0; i < a.length; i += size) { let u = t; a.slice(i, i + size).sort((p, q) => rank(one(p)) - rank(one(q))).forEach(q => { const step = E(one(q)).k === 'bomb' ? 0.3 : TRIO; if (q.pop) for (let j = 0; j < q.length; j++) out.push({ t: u + j * step, id: q[j] }); else out.push({ t: u, id: q }); u += 0.45 + rnd() * 0.75 + (q.pop ? (q.length - 1) * step : 0); }); t = Math.max(u - 0.4, t + rest * (0.8 + rnd() * 0.4)); } };
  const storm = (k, list, cap, q) => { const K = KIND[k] || KIND.horde, n = marks.length; marks.push(Object.assign({ at: out.length, n: list.length + (cap ? 1 : 0), k, f: out.length / all }, q)); t += 2; const mid = Math.min(list.length, 2 + Math.floor(rnd() * 2)); let row = 0, owed = 0; list.sort((a, b) => rank(a) - rank(b)); for (let i = 0; i <= list.length; i++) { if (cap && i === mid) { out.push({ t, id: cap, atk: n, cap: 1 }); t += K.gap * 1.5; } if (i < list.length) { out.push({ t, id: list[i], atk: n }); const g = K.gap * (0.6 + rnd() * 0.8); if (horse(list[i])) { row++; if (row % 3 && i + 1 < list.length && horse(list[i + 1])) { t += TRIO; owed += g - TRIO; continue; } } t += g + owed; owed = 0; } } t += 3; };
  const enter = i => { marks.push({ at: out.length, n: 1, k: 'boss', f: out.length / all, early: 1 }); t += 1.5; out.push({ t, id: boss[i], boss: 1, first: i === 0, atk: marks.length - 1 }); t += 2.5; };
  /* i below zero: a boss walks in */ const steps = plan.map((f, i) => [f, i]).concat((early || []).map((f, i) => [f, -1 - i])).sort((a, b) => a[0] - b[0]);
  steps.forEach(([f, i], n) => { quiet(Math.max(n ? 2 : 3, Math.min(left - (steps.length - n) * 2, Math.round(f * all) - out.length))); if (i < 0) enter(-1 - i); else storm(kinds[i], wings[i], head()); });
  quiet(left);
  if (boss.length && !early) { marks.push({ at: out.length, n: boss.length + end.length, k: 'boss', f: out.length / all }); const n = marks.length - 1; t += 2; boss.forEach((id, i) => { out.push({ t, id, boss: 1, first: i === 0, atk: n }); t += 2.2; }); end.forEach(id => { t += 1.6 + rnd() * 2.4; out.push({ t, id, atk: n }); }); }
  else storm('last', end, head(), { last: 1 });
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
      anim: 'idle', at: 0, atkT: -1, atk: '', cdT: 0, swT: 0, bwT: 0, vx: 0, seq: 0, calm: 9, flash: 0, safe: 0, slowT: 0, ghost: !!cfg.bonus, alive: true, hitDone: false, combo: 0, moving: 0,
      man: false, beat: null, chain: 0, sour: 0, sweet: false, keen: 0, tapT: -9, want: null, move: '', mv: 0, kv: 0, air: 0, sky: 0, skyV: 0, dive: 0, airHits: 0, blade: 3, fury: 0, hits: 0, hitsT: 0, best: 0, slide: 0, slideT: 0, reelT: 0, castT: 0, castAll: 1
    };
    this.gate = { hp: cfg.gate, mhp: cfg.gate, x: W.gate, flash: 0, touched: false, calm: 9 };
    this.lead = { lv: cfg.lead, pts: 0, spent: 0 }; this.lastIn = 0;
    this.abil = cfg.abil.map(a => ({ id: a.id, lv: a.lv, def: D.AB[this.mode][a.id], cdT: D.AB[this.mode][a.id].cd }));
    this.allies = cfg.allies.map(a => ({ id: a.id, lv: a.lv, def: D.AL[this.mode][a.id], cdT: 0 }));
    this.cons = Object.assign({ rice: 0, feast: 0, cup: 0, pot: 0 }, cfg.cons);
    this.used = { rice: 0, feast: 0, cup: 0, pot: 0, revives: 0 };
    this.got = { coins: 0, gems: 0, balls: 0, presents: [] };
    this.stat = { swordK: 0, cutK: 0, lan: 0, oni: 0, spider: 0, shogun: 0, called: 0, calledIds: {}, heroHits: 0, parry: 0, moves: 0, finish: 0, armedF: 0, armedA: 0, killed: 0, raids: 0, caps: 0, sweet: 0, soon: 0, behind: 0, flyK: 0 };
    this.script = cfg.script || L.buildWave(this.mode, this.wave, this.lv, this.rnd);
    this.next = 0; this.total = this.script.length; this.killed = 0; this.marks = (this.script.marks || []).map(q => Object.assign({ call: 0, go: 0, done: 0, wait: 0, t: 0 }, q)); this.raid = null; this.storm = 0; this.rest = 0;
    this.totalPts = this.script.reduce((s, e) => s + D.EN[e.id].pts, 0) || 1;
    /* prize: what winning pays. loot(): the rest of what the wave is worth */
    this.purse = D.waveCoins(this.mode, this.wave, this.lv) * (cfg.bonus ? 0.5 : 1); this.share = cfg.bonus ? D.BONUSSHARE : along(D.SHARE, this.wave); this.prize = this.purse * D.PAY * this.share;
    this.drowseT = 0; this.deathlessT = 0; this.archT = [0.6, 1.2]; this.bellT = 5; this.legionT = 14; this.skyT = 20;
    const wv = this.wave - 1, rl = this.lv - 1, tg = L.tough(this.mode, this.wave, cfg.ease); this.stopT = 0;
    this.eHp = (this.mode === 'rising' ? 1 + 0.017 * wv : 1 + 0.004 * wv) * (1 + 0.13 * rl) * (cfg.bonus ? 1 : tg.hp);
    this.eDmg = (this.mode === 'rising' ? 1 + 0.015 * wv : 1) * (1 + 0.09 * rl) * (this.fxc.peace ? 0.5 : 1) * (cfg.bonus ? 1 : tg.dmg);
    if (this.fxc.giant) this.addGiant(this.fxc.giant); (cfg.own || []).forEach((id, i) => this.addAlly(id, (cfg.allies.find(a => a.id === id) || { lv: 4 }).lv, 620 + i * 90));
    if (this.fxc.horde) for (let i = 0; i < 9; i++) { const u = this.addAlly(i % 3 === 0 ? 'ghost' : 'zed', this.sideLv('zed', 4)); u.x = 520 + i * 34; }
    if (this.fxc.peace) for (let i = 0; i < 5; i++) this.addChicken(480 + i * 70);
    this.say(this.mode === 'rising' ? 'the living' : 'here they', this.mode === 'rising' ? 'attack!' : 'come!', cfg.bonus ? cfg.title || 'BONUS WAVE' : 'WAVE ' + this.wave + (this.lv > 1 ? '–' + this.lv : ''));
  }
  sideLv(id, least) { const a = this.cfg.levels && this.cfg.levels[id]; return Math.max(least, a || 1); }
  say(a, b, c, boss, kind) { this.ev.push({ t: 'say', a, b, c, boss, kind }); }
  e(t, o) { o = o || {}; o.t = t; this.ev.push(o); }

  /* ---------- making units ---------- */
  base(id, team, d, hp, dmg) {
    const rnd = this.rnd;
    return {
      uid: UID++, id, team, d, name: d.name, x: 0, z: (rnd() - 0.5) * 54, y: d.fly || 0, hp, mhp: hp, dmg, r: d.r * (0.86 + rnd() * 0.2), r2: d.r2 || 0,
      cd: d.cd, cdT: rnd() * 0.3, sp: d.sp * (0.93 + rnd() * 0.14), k: d.k || '', fly: d.fly || 0, low: d.low, tall: d.tall, stiff: d.stiff, heavy: d.heavy, area: d.area, kb: d.kb || 0, big: d.big, boss: d.boss,
      shield: d.shield || 0, freeze: d.freeze || 0, slow: d.slow || 0, gun: d.gun, multi: d.multi || 1, split: d.split || 0, one: d.one, horse: d.horse, buff: d.buff || 0,
      face: team ? -1 : 1, scale: 1, anim: 'walk', at: rnd() * 2, atkT: -1, atkD: 0, wind: 0, hits: 0, tgt: null, ranged: false,
      slowT: 0, slowF: 1, frozen: 0, frostSafe: 0, burnT: 0, burnD: 0, root: 0, kv: 0, stun: 0, flash: 0, alive: true, dieT: 0, boost: 0, armed: 0, born: 0, pts: d.pts || 0, thinkT: 0,
      h: 0, vy: 0, act: null, actT: 1 + rnd() * 3, brk: 0, poise: 0, rage: 0, elite: '', grit: 0, jug: 0, cap: 0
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
    if (this.wave > 50 && id === 'brB') u.sp *= 1.25;
    u.x = x || W.spawn + this.rnd() * 30;
    if (isBoss) { const k = (TUNE.boss[this.mode] || {})[this.wave] || 1; u.hp = u.mhp = u.hp * k; u.dmg *= (k < 1 ? Math.sqrt(k) : 1 + (k - 1) * 0.12) * ((TUNE.fang[this.mode] || {})[this.wave] || 1); if (!d.boss) { u.scale = 1.22; u.boss = 1; } } if (d.boss) u.scale = 1;
    /* now and then one of them is something special */
    if (!isBoss && !d.boss && !SUPPORT[d.k] && d.k !== 'bomb' && d.k !== 'rush' && d.pts >= 1 && d.pts < 32 && this.wave > 3 && !this.cfg.bonus && this.rnd() < TUNE.elite * L.clamp(0.03 + (this.wave - 4) * 0.004, 0, 0.13)) {
      u.elite = TRAITS[Math.floor(this.rnd() * TRAITS.length)]; u.hp = u.mhp = u.hp * (u.elite === 'stone' ? 2.3 : 1.8); u.dmg *= 1.2; u.scale *= 1.13; u.pts *= 1.6; if (u.elite === 'swift') { u.sp *= 1.35; u.cd *= 0.7; }
    }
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
    for (const u of this.units) if (u.alive) { u.px = u.x; this.stepUnit(u, dt); }
    this.spread(dt); /* whoever has to wait stands still */ for (const u of this.units) if (u.alive && u.anim === 'walk' && Math.abs(u.x - u.px) < u.sp * dt * 0.12) u.anim = 'idle';
    this.stepShots(dt); this.stepFx(dt); this.stepDrops(dt);
    for (let i = this.units.length - 1; i >= 0; i--) { const u = this.units[i]; if (!u.alive) { u.dieT += dt; if (u.dieT > 0.9) this.units.splice(i, 1); } }
    /* a bonus wave can end in a draw, say farmhands against bats: then daylight finishes off what is left */
    if (this.cfg.bonus && this.state === 'fight' && this.next >= this.script.length && this.time - Math.max(this.lastK || 0, this.lastIn) > 14) { this.lastK = this.time - 13; for (const u of this.units) if (u.team === 1 && u.alive) this.hurt(u, u.mhp * 0.26, { by: 'bell' }); }
    if (this.state === 'fight' && this.next >= this.script.length && !this.units.some(u => u.team === 1 && u.alive)) this.win();
  }
  win() { this.state = 'won'; this.wonT = 6.5; this.shots.length = 0; this.e('won'); }
  /* Brings them on. A big attack waits until the field is nearly clear, blows its horn, and a moment later they all come at once */
  spawn(dt) {
    /* once a boss who came early is in, the wave goes on around him */ { const r = this.raid; if (r && r.early && r.go && this.next >= r.at + r.n) this.raid = null; }
    const sc = this.script, z = this.mode === 'rising'; let foes = 0, mine = 0, cap = false; for (const u of this.units) if (u.team === 1 && u.alive) { foes++; if (this.raid && u.atk === this.raid.i) { mine++; if (u.cap) cap = true; } }
    this.storm += ((this.raid ? 1 : 0) - this.storm) * Math.min(1, dt * 1.6);
    { const r = this.raid; if (r && r.go && r.k !== 'boss' && this.next >= r.at + r.n && !cap && this.time - (this.capT || -9) > 1.1 && mine <= Math.floor(r.n * 0.12) && !r.last) { r.done = 1; this.raid = null; this.rest = TUNE.rest; const h = this.hero, g = this.gate; if (h.hp > 0) h.hp = Math.min(h.mhp, h.hp + h.mhp * 0.12); g.hp = Math.min(g.mhp, g.hp + g.mhp * TUNE.mend); this.lead.pts = Math.min(D.LEAD.cap[this.lead.lv - 1], this.lead.pts + 10); this.stat.raids++; this.e('raidover', { i: r.i, x: h.x }); this.say('attack', 'broken!', '', false, 'good'); for (let i = 0; i < 4; i++) this.drop('ball', { x: h.x + 60 + i * 26, y: 60 }, 1); } }
    if (this.rest > 0) { this.rest -= dt; return; } const nx = sc[this.next];
    /* nobody new comes while a big attack is still being fought, unless it drags on */ { const r = this.raid; if (r && r.go && !r.last && r.k !== 'boss' && this.next >= r.at + r.n && (r.held = (r.held || 0) + dt) < 22) return; }
    if (nx && nx.atk !== undefined && !this.marks[nx.atk].go) {
      const m = this.marks[nx.atk]; if (!m.call) { m.wait += dt; if (foes > 2 + this.wave / 20 && m.wait < (m.early ? 2 : 13)) return; m.call = 1; if (this.raid) this.raid.done = 1; m.i = nx.atk; m.t = m.k === 'boss' ? 2.6 : 3; this.raid = m; const K = KIND[m.k]; if (m.k === 'boss') this.say('big trouble', 'ahead!', '', true); else if (m.last) this.say('last stand', 'hold the gate!', '', false, 'raid'); else this.say(z ? K.z[0] : K.a, z ? K.z[1] : K.b, '', false, 'raid'); this.e('horn', { k: m.k, x: W.spawn }); return; }
      if ((m.t -= dt) > 0) return; m.go = 1; this.clock = nx.t; this.e('charge', { k: m.k });
    }
    if (foes >= TUNE.most) return; this.clock = (this.clock || 0) + dt;
    if (!foes && nx && nx.t - this.clock > 1.2 && this.clock > 2) this.clock = nx.t - 1.2;
    while (this.next < sc.length && sc[this.next].t <= this.clock) {
      const s = sc[this.next]; if (s.atk !== undefined && !this.marks[s.atk].go) break; this.next++; const u = this.addEnemy(s.id, 0, s.boss); if (!s.cap && !s.boss && this.wave > 2 && !this.cfg.bonus && light(u) && this.rnd() < TUNE.runner) { u.runner = 1; u.sp *= 1.2; } this.lastIn = this.time;      /* once nobody new arrives, enemy healing slowly fades, so every battle ends */
      if (s.atk === undefined) continue; const m = this.marks[s.atk], K = KIND[m.k] || KIND.horde; u.atk = s.atk; if (!s.boss && m.k !== 'boss') u.sp *= K.run; if (s.cap) this.crown(u, m);
      if (K.under && !s.cap && !u.fly) { const h = this.hero, side = this.rnd() < 0.5 ? -1 : 1; u.x = L.clamp(h.x + side * (170 + this.rnd() * 420), W.front + 300, W.heroMax); u.rise = 0.9; u.stun = 0.9; this.e(z ? 'vanish' : 'rise', { x: u.x, in: 1 }); }
    }
  }
  /* the captain of a big attack: bigger, tougher, with a gift of his own, and his people lose heart when he falls */
  crown(u, m) { u.cap = 1; u.elite = u.elite || TRAITS[Math.floor(this.rnd() * TRAITS.length)]; const k = TUNE.cap * (0.62 + 0.38 * Math.min(1, this.wave / 12)) * Math.pow(9 / (u.pts + 4), 0.28) * (m.last ? 1.15 : 1); u.hp = u.mhp = u.d.hp * this.eHp * k; u.dmg = u.d.dmg * this.eDmg * 1.25; u.scale = 1.3; u.r *= 1.12; u.heavy = 1; u.pts = u.d.pts * 2.4; u.actT = 1.5; if (u.elite === 'swift') u.sp *= 1.15; m.head = u.uid; this.e('captain', { x: u.x, uid: u.uid, name: u.name }); }
  points(dt) {
    const l = this.lead, cap = D.LEAD.cap[l.lv - 1];
    if (this.state !== 'fight') return;
    if (l.pts < cap) l.pts = Math.min(cap, l.pts + D.LEAD.rate[l.lv - 1] * dt);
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
        if (near.length) { this.bellT = 8; this.e('bell', { x: W.bell }); near.forEach(u => this.hurt(u, C.bell, { by: 'bell' })); }
        else this.bellT = 0.4;
      }
    }
    if (C.legion) { this.legionT -= dt; if (this.legionT <= 0) { this.legionT = 27; this.say('grave', 'legion!', ''); for (let i = 0; i < C.legion; i++) { const u = this.addAlly(i % 3 === 2 ? 'zpike' : 'zed', this.sideLv('zed', 1), L.clamp(this.hero.x - 160 + i * 55, W.gate + 40, W.heroMax)); u.rise = 0.7; u.stun = 0.7; } } }
    if (C.sky) { this.skyT -= dt; if (this.skyT <= 0) { this.skyT = 31; this.say('sky', 'terror!', ''); for (let i = 0; i < C.sky; i++) this.addFlock(C.skyLv > 1 && i === 0 ? 'tenF' : 'bat', W.gate - 60 - i * 46); } }
    if (C.undeath) { for (const u of this.units) if (u.team === 0 && u.alive && u.hp < u.mhp) u.hp = Math.min(u.mhp, u.hp + C.undeath * dt); const h = this.hero; if (h.hp > 0 && h.hp < h.mhp) h.hp = Math.min(h.mhp, h.hp + C.undeath * 0.5 * dt); }
  }

  /* ---------- the hero ---------- */
  canAct() { const h = this.hero; return this.state === 'fight' && h.hp > 0 && !h.ghost && h.reelT <= 0; }
  /* A tap: the next cut of the chain if it comes on the beat, else the first one. dir: -1, 1, or 0 for whoever is nearest. age: how long ago the finger came down */
  cut(dir, age) {
    const h = this.hero; if (!this.canAct()) return false; dir = dir || 0; age = Math.min(0.2, age || 0); const hurry = this.time - h.tapT < 0.3; h.tapT = this.time; if (h.sour > 0) return false;
    if (h.beat) {
      const d = h.beat.t - age - BEATS.at[h.beat.k]; if (d < -BEATS.soon) return this.stumble(); const sweet = Math.abs(d) <= BEATS.sweet;
      if (h.atkT >= 0 && h.atkT < CUTS[h.combo].free) { h.want = { k: 'cut', dir, t: 0.3, sweet, next: h.beat.k + 1 }; return true; } this.startCut(dir, h.beat.k + 1, sweet); return true;
    }
    if (h.atkT >= 0 && h.atk !== 'bow' && h.atkT < (h.move ? MOVES[h.move].free : CUTS[h.combo].free)) { if (h.move || h.atkT > CUTS[h.combo].free - 0.2 || !h.man) h.want = { k: 'cut', dir, t: 0.36, next: 0 }; return true; }
    this.startCut(dir, 0, false); h.fresh = !hurry; return true;
  }
  /* hammering away gets him nowhere: he overreaches and has to find his feet again */
  stumble() { const h = this.hero; h.sour = (h.atkT >= 0 ? Math.max(0, CUTS[h.combo].end - h.atkT) : 0) + 0.2; h.beat = null; h.want = null; h.keen = 0; this.stat.soon++; this.e('soon', { x: h.x }); return false; }
  /* a swipe: 'dash' (dir -1 or 1), 'rise' or 'slam' */
  special(k, dir) {
    const h = this.hero; if (!this.canAct() || !MOVES[k]) return false; if (h.blade < 1) { this.e('noblade', { x: h.x }); return false; }
    if (h.atkT >= 0 && h.move && h.atkT < MOVES[h.move].free) { h.want = { k, dir, t: 0.3 }; return true; }
    h.castT = 0; h.blade -= 1; const was = h.move; h.move = k; h.man = true; h.atk = 'sword'; h.atkT = 0; h.at = 0; h.hitDone = false; h.anim = 'atk'; h.want = null; h.mv = 0; h.hitSet = {}; h.fresh = true; h.vx = 0; h.slideT = 0; h.beat = null; h.sour = 0; h.keen = 0; h.once = 0; if (dir) h.face = dir; else this.turnTo(170);
    if (k !== 'dash') this.step2(k === 'rise' ? 130 : 90, MOVES[k].hit); if (k === 'dash') h.safe = Math.max(h.safe, 0.3); h.plunge = k === 'slam' && (h.sky > 12 || was === 'rise'); h.dive = 0; if (k === 'dash' && h.sky > 12) h.skyV = Math.max(h.skyV, 330); this.stat.moves++; this.e('move', { k, x: h.x, dir: h.face, plunge: h.plunge }); return true;
  }
  /* is this one at a height his blade can reach? In the air he fights what is up there with him */
  level(u) { const s = this.hero.sky; return s > 18 ? Math.abs((u.fly ? u.y - 20 : u.h) - s) < 105 : !(u.fly && u.y > 95) && u.h < 120; }
  /* back on the ground, softly or not */
  touch() { const h = this.hero; h.sky = 0; h.skyV = 0; h.airHits = 0; if (!h.dive) { if (h.atkT < 0) this.e('land', { x: h.x }); return; } h.dive = 0; if (h.atkT >= 0 && !h.hitDone) { h.hitDone = true; if (h.move === 'slam') this.slamHit(MOVES.slam); else { h.atkT = Math.max(h.atkT, CUTS[3].hit); this.heroSword(); } } }
  /* down he comes, and everyone up there with him */
  plungeDown() { const h = this.hero; h.dive = 1; h.skyV = -1500; for (const u of this.units) if (u.team === 1 && u.alive && u.h > 24 && Math.abs(u.x - h.x - h.face * 40) < 165) { u.vy = -1500; u.kv = 0; } }
  /* a step towards whoever he is facing, so that a blow that looks like a hit is one */
  step2(most, time) { const h = this.hero; let gap = 0, bd = 280; for (const u of this.units) if (u.team === 1 && u.alive && !(u.fly && u.y > 95)) { const d = (u.x - h.x) * h.face - (u.big ? 34 : 0); if (d > -20 && d < bd) { bd = d; gap = d - 92; } } h.slideT = time; h.slide = h.face * L.clamp(gap, 0, most) / time; }
  /* looks at the nearest one in reach */
  turnTo(r) { const h = this.hero; let t = null, bd = r; for (const u of this.units) if (u.team === 1 && u.alive && !(u.fly && u.y > 95)) { const d = Math.abs(u.x - h.x) - (u.big ? 34 : 0) + ((u.x - h.x) * h.face < 0 ? 26 : 0); if (d < bd) { bd = d; t = u; } } if (t) h.face = t.x >= h.x ? 1 : -1; return t; }
  startCut(dir, next, sweet) {
    const h = this.hero; h.fresh = !next; h.combo = next || 0; h.sweet = !!sweet; h.keen = sweet ? h.keen + 1 : next ? h.keen : 0; h.dive = 0; if (h.sky > 12 && h.airHits > 2) h.combo = 3; h.beat = h.combo < 3 ? { k: h.combo, t: 0 } : null; if (sweet) { this.stat.sweet++; h.blade = Math.min(3, h.blade + 0.2); this.e('sweet', { x: h.x, n: h.keen }); } if (dir) h.face = dir; let t = null, bd = 260; for (const u of this.units) if (u.team === 1 && u.alive && this.level(u)) { const d = (u.x - h.x) * (dir || 1), a = dir ? d - (u.big ? 34 : 0) : Math.abs(u.x - h.x) - (u.big ? 34 : 0) + ((u.x - h.x) * h.face < 0 ? 30 : 0); if ((!dir || d > -20) && a < bd) { bd = a; t = u; } } if (t && !dir) h.face = t.x >= h.x ? 1 : -1;
    h.castT = 0; h.tgt = t; h.man = true; h.move = ''; h.atk = 'sword'; h.atkT = 0; h.at = 0; h.hitDone = false; h.anim = 'atk'; h.want = null; h.swT = BEAT; const q = CUTS[h.combo], gap = t ? Math.abs(t.x - h.x) - (t.big ? 112 : 94) : 26; h.slideT = q.hit; h.slide = h.face * L.clamp(gap, -8, h.combo === 3 ? 150 : 105) / q.hit; this.e('swing', { x: h.x, k: h.combo, man: 1, sweet: h.sweet });
  }
  stepHero(dt) {
    const h = this.hero; h.at += dt; h.calm += dt;
    for (const k of ['flash', 'safe', 'slowT', 'swT', 'bwT', 'sour', 'reelT', 'castT']) if (h[k] > 0) h[k] -= dt; if (h.castT > 0 && this.dir && h.castAll - h.castT > CAST.free) h.castT = 0; if (h.beat && (h.beat.t += dt) > BEATS.at[h.beat.k] + BEATS.late) { h.beat = null; h.keen = 0; }
    if (h.hitsT > 0) { h.hitsT -= dt; if (h.hitsT <= 0) h.hits = 0; } if (h.want) { h.want.t -= dt; if (h.want.t <= 0) h.want = null; }
    if (h.blade < 3 && this.state === 'fight') h.blade = Math.min(3, h.blade + dt * TUNE.blade);
    /* his wounds close all the time, also in the middle of a fight */ if (h.hp > 0 && h.hp < h.mhp) h.hp = Math.min(h.mhp, h.hp + h.mhp * (this.cfg.hero.mend || 2) / 100 * dt);
    const slow = h.slowT > 0 ? 0.55 : 1, go = v => { h.x = L.clamp(h.x + v, W.heroMin, W.heroMax); }; if (h.kv) { go(h.kv * dt); const s = Math.sign(h.kv); h.kv -= s * 900 * dt; if (Math.sign(h.kv) !== s) h.kv = 0; }
    if (h.sky > 0 || h.skyV > 0) { if (!h.dive) h.skyV -= FALL * dt; h.sky += h.skyV * dt; if (h.sky <= 0) this.touch(); }
    if (h.reelT > 0) { h.anim = 'hit'; h.dive = 0; h.atkT = -1; h.move = ''; h.vx = 0; h.beat = null; return; }
    if (h.atkT >= 0 && (h.man || h.move)) return this.stepBlade(dt, go);
    h.air = h.sky; h.dive = 0;
    /* he is at full speed in a tenth of a second and stops with a short skid */
    { const want = this.dir * RUN * slow, k = (this.dir ? 3000 : 3400) * dt; h.vx += L.clamp(want - h.vx, -k, k); if (h.vx) go(h.vx * dt); }
    if (h.want) { const w = h.want; h.want = null; if (w.k === 'cut') this.startCut(w.dir, w.next, w.sweet); else this.special(w.k, w.dir); return; }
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
    if (h.sky > 0 || h.castT > 0.12 || h.swT > 0 && h.bwT > 0) return;
    /* flyers are for the bow; whatever is in reach is for the sword; everything else gets an arrow */
    let fly = null, fd = W.bowR, near = null, nd = W.swordR, far = null, rd = W.bowR, back = null, bd = W.bowR * 0.8, crowd = 0, sides = 0;
    for (const u of this.units) {
      if (u.team !== 1 || !u.alive) continue;
      const dx = u.x - h.x, ad = Math.abs(dx);
      if (u.fly && u.y > 95) { if (ad < fd) { fd = ad; fly = u; } }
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
    h.face = t.x >= h.x ? 1 : -1; h.tgt = t; h.hitDone = false; h.atkT = 0; h.at = 0; h.anim = 'atk'; h.man = false; h.move = '';
    if (sw) { h.atk = 'sword'; h.swT = BEAT; h.combo = sides === 3 || crowd > 2 ? 2 : h.seq++ % 3; this.e('swing', { x: h.x, k: h.combo }); }
    else { h.atk = 'bow'; h.bwT = BEAT; }
  }
  /* cuts and moves the player asked for */
  stepBlade(dt, go) {
    const h = this.hero, mv = h.move, q = mv ? MOVES[mv] : CUTS[h.combo], t0 = h.atkT; h.atkT += dt; const t = h.atkT; h.anim = 'atk';
    if (mv === 'dash') {
      const e = x => 1 - Math.pow(1 - L.clamp((x - 0.05) / 0.19, 0, 1), 2), x0 = h.x; go(h.face * q.go * (e(t) - e(t0))); const a = Math.min(x0, h.x) - 60, b = Math.max(x0, h.x) + 60;
      if (t > 0.04 && t < 0.27) for (const u of this.units) if (u.team === 1 && u.alive && !h.hitSet[u.uid] && u.y < 120 && u.x > a - (u.big ? 30 : 0) && u.x < b + (u.big ? 30 : 0)) { h.hitSet[u.uid] = 1; if (!h.once) { h.once = 1; this.score(); } this.blow(u, q.main, { kb: 46, pop: 190, dirn: h.face, stop: 0.045, poise: 16 }); }
      if (t > 0.04 && t < 0.27) this.clearShots(h.x, 90);
    } else {
      if (h.slideT > 0) { h.slideT -= dt; go(h.slide * dt); } h.air = mv === 'rise' ? Math.max(0, Math.sin(L.clamp((t - 0.06) / 0.42, 0, 1) * Math.PI)) * 74 : !mv && h.combo === 3 ? Math.max(0, Math.sin(L.clamp((t - 0.07) / 0.24, 0, 1) * Math.PI)) * 58 : 0; h.air = Math.max(h.air, h.sky);
      if (h.sky > 12 && !h.dive && !h.hitDone) { const k = mv === 'slam' ? 0.1 : !mv && h.combo === 3 ? 0.2 : 9; if (t >= k) this.plungeDown(); else if (k < 9) h.skyV = Math.max(h.skyV, 40); }
      if (!h.hitDone && t >= q.hit && !(h.dive && h.sky > 0)) { h.hitDone = true; if (mv === 'rise') this.riseHit(q); else if (mv === 'slam') this.slamHit(q); else this.heroSword(); }
    }
    if (h.want && t >= q.free) { const w = h.want; h.want = null; if (w.k === 'cut') return this.startCut(w.dir, w.next, w.sweet); h.move = ''; return void this.special(w.k, w.dir); }
    if (this.dir && t >= q.free) { this.endBlade(); return; }
    if (t >= q.end) this.endBlade();
  }
  endBlade() { const h = this.hero; h.atkT = -1; h.man = false; h.move = ''; h.anim = 'idle'; h.air = 0; h.slideT = 0; h.bwT = Math.max(h.bwT, 0.25); h.swT = Math.max(h.swT, 0.5); }
  crit(team, base) { return this.rnd() < base + (team === 0 && this.fxc.power ? 0.32 : 0); }
  /* one more on the counter for every stroke that lands, however many it hits; two for a perfect one */
  score(sweet) { const h = this.hero; h.hits += sweet ? 2 : 1; h.hitsT = 1.9; h.best = Math.max(h.best, h.hits); }
  /* one stroke of the player's sword on one enemy. k: strength, o.side: it was not the one he aimed at */
  blow(u, k, o) {
    const h = this.hero, C = this.cfg.hero, crit = this.crit(0, 0.08), fire = C.swordLv >= 6, sweet = h.sweet && !h.move; h.fury = Math.min(100, h.fury + (o.side ? 0.6 : 2 + k) + (sweet && !o.side ? 2 : 0)); this.stat.heroHits++; this.stopT = Math.max(this.stopT, (o.stop || 0.05) + (sweet ? 0.03 : 0));
    this.hurt(u, C.sword * SWORDX * k * (1 + Math.min(0.6, h.hits * 0.02)) * (sweet ? 1.45 : 1) * (crit ? 2 : 1), { by: 'sword', crit: crit || o.crit, kb: o.kb * (C.swordLv >= 4 ? 1.2 : 1), pop: o.pop, reel: (o.reel || REEL) * (sweet ? 1.45 : o.side ? 0.75 : 1), dirn: o.dirn, burn: fire ? C.sword * 0.18 : 0, smash: o.smash, poise: (o.poise || 9) * (sweet ? 1.5 : 1), man: 1, sweet });
    if (!u.alive || u.lit > 0) { h.blade = Math.min(3, h.blade + 0.1); h.fury = Math.min(100, h.fury + 2.5); }
  }
  heroSword() {
    const h = this.hero, C = this.cfg.hero, q = CUTS[h.combo], fire = C.swordLv >= 6, hit = [];
    for (const u of this.units) { if (u.team !== 1 || !u.alive || !this.level(u)) continue; const d = (u.x - h.x) * h.face, r = (q.r || W.swordR + 22) + (u.big ? 34 : 0); if (q.round ? Math.abs(d) < r : d > -28 && d < r) hit.push([u === h.tgt ? -1 : Math.abs(d), u]); }
    if (h.combo === 0) this.e('stomp', { x: h.x + h.face * 26 });
    if (h.combo === 3) { this.e('smash', { x: h.x + h.face * 60, r: q.r }); this.stat.finish++; if (h.fury >= 100) { h.fury = 0; this.e('fury', { x: h.x }); this.fx.push({ k: 'cut', x: h.x, x0: h.x, dir: h.face, v: C.sword * SWORDX * 3.2, t: 0, hit: {}, big: 1 }); } }
    if (h.man) this.clearShots(h.x + h.face * 50, 95); if (!hit.length) return; hit.sort((a, b) => a[0] - b[0]);
    if (h.man) this.score(h.sweet); if (h.man && h.sky > 18) { h.airHits++; h.skyV = Math.max(h.skyV, 235); hit.forEach(([, u], i) => this.blow(u, i ? Math.max(0.7, q.more) : q.main, { kb: u.h > 10 ? 7 : 20, pop: 250, dirn: h.face, stop: q.stop + 0.01, poise: 12, side: i })); return; }
    if (h.man) { const top = q.smash && h.keen > 2 ? 1.3 : 1; if (top > 1) this.e('flawless', { x: h.x }); hit.forEach(([, u], i) => this.blow(u, (i ? q.more : q.main) * top, { kb: q.push * (i ? 0.8 : 1), pop: q.pop || (u.h > 10 ? 260 : 0), dirn: q.round ? (u.x >= h.x ? 1 : -1) : h.face, stop: q.stop, smash: q.smash, poise: q.smash ? 42 : 9, reel: q.smash ? 0.8 : 0, side: i })); return; }
    this.stat.heroHits++; const crit = this.crit(0, 0.08), push = C.swordLv >= 4 ? 108 : 88, A = [[1.25, 0.35], [1, 0.55], [0.9, 0.75]][h.combo].map(v => v * OWN);      /* a better blade knocks them further */
    this.stopT = Math.max(this.stopT, 0.03); hit.forEach(([, u], i) => this.hurt(u, C.sword * SWORDX * (i ? A[1] : A[0] * (crit ? 2 : 1)), { by: 'sword', crit: crit && !i, kb: push * (i ? 0.75 : 1), reel: REEL, dirn: q.round ? (u.x >= h.x ? 1 : -1) : h.face, burn: fire ? C.sword * (i ? 0.15 : 0.22) : 0 }));
  }
  riseHit(q) { const h = this.hero; let up = 0, n = 0; for (const u of this.units) { if (u.team !== 1 || !u.alive || u.y > 170) continue; const d = (u.x - h.x) * h.face; if (d > -40 && d < 184 + (u.big ? 34 : 0)) { if (!n++) this.score(); this.blow(u, q.main, { kb: 5, pop: q.pop, dirn: h.face, stop: 0.07, smash: 1, poise: 26 }); if (u.vy > 300 || u.fly) up = 1; } } if (up) { h.skyV = 575; h.sky = Math.max(h.sky, 1); h.airHits = 0; } this.clearShots(h.x + h.face * 50, 110); }
  slamHit(q) { const h = this.hero, r = h.plunge ? q.r * 1.3 : q.r, k = q.main * (h.plunge ? 1.45 : 1); this.e('smash', { x: h.x + h.face * 34, r, slam: 1 }); let n = 0; for (const u of this.units) { if (u.team !== 1 || !u.alive || (u.fly && u.y > 95)) continue; if (Math.abs(u.x - h.x - h.face * 30) < r + (u.big ? 30 : 0) && (n++ || this.score() || 1)) this.blow(u, k, { kb: 40, pop: q.pop, reel: 1.05, dirn: u.x >= h.x ? 1 : -1, stop: 0.1, smash: 1, poise: 36 }); } }
  /* a moving blade knocks things out of the air */
  clearShots(x, r) { for (let i = this.shots.length - 1; i >= 0; i--) { const s = this.shots[i]; if (s.team !== 1 || s.gate || Math.abs(s.x - x) > r || s.y > 190) continue; this.shots.splice(i, 1); this.e('ting', { x: s.x, y: s.y, kind: s.kind }); this.hero.fury = Math.min(100, this.hero.fury + 3); } }
  /* did he start a cut just in time? Then the blow is his to give back */
  parried(u, src) {
    const h = this.hero; if (!(h.man && h.atkT >= 0 && h.atkT < (h.fresh ? PARRY : 0.09)) || h.move === 'dash' || src && src.zone) return false;      /* a cut in the middle of a chain hardly ever does it: this takes timing, not hammering */ const s = src && src.shot; h.blade = Math.min(3, h.blade + 1); h.fury = Math.min(100, h.fury + 14); h.safe = Math.max(h.safe, 0.4); this.score(1); this.stat.parry++; this.stopT = 0.13; this.e('parry', { x: h.x + h.face * 40, y: 84, shot: !!s });
    if (s && s.from && s.from.alive && s.kind !== 'skull') this.shoot({ x: h.x + h.face * 40, y: 84, team: 0, dmg: s.dmg * 2 + this.cfg.hero.sword, tgt: s.from, kind: s.kind === 'web' ? 'arrow' : s.kind, sp: 1000, by: 'bow' });
    else if (!s && u && u.alive !== undefined && u.alive) { u.atkT = -1; u.act = null; u.actT = Math.max(u.actT, 2.5); u.stun = u.boss ? 0.7 : u.big ? 1.1 : 1.5; u.brk = u.stun + 0.3; u.kv = (u.x >= h.x ? 1 : -1) * (u.big || u.boss ? 120 : 260); u.anim = 'stun'; }
    return true;
  }
  heroBow() {
    const h = this.hero, C = this.cfg.hero, t = h.tgt; if (!t || !t.alive) return;
    const crit = this.crit(0, 0.08);
    this.shoot({ x: h.x + h.face * 34, y: 92, team: 0, dmg: C.bow * BOWX * OWN * (crit ? 2 : 1), crit, tgt: t, kind: C.bowLv >= 6 ? 'fire' : 'arrow', boom: C.bowLv >= 6 ? 88 : 0, sp: 900, by: 'bow' });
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
    if (u.rage) r *= 1.32;
    return r;
  }
  stepUnit(u, dt) {
    u.born += dt; if (u.team && !u.act) u.face = -1; if (u.lit > 0) { u.x = L.clamp(u.x + u.kv * dt, W.front - 40, W.spawn + 40); u.at += dt * 2; u.anim = 'hit'; u.lit -= dt; u.h = u.toss * Math.sin(L.clamp(1 - u.lit / u.lit0, 0, 1) * Math.PI); if (u.lit <= 0) this.goOff(u); return; }
    if (u.flash > 0) u.flash -= dt;
    if (u.rise > 0) u.rise -= dt;
    if (u.burnT > 0) { u.burnT -= dt; u.burnAcc = (u.burnAcc || 0) + u.burnD * dt; if (u.burnAcc >= 1) { const q = Math.floor(u.burnAcc); u.burnAcc -= q; this.hurt(u, q, { by: 'burn', quiet: 1 }); if (!u.alive) return; } }
    if (u.frozen > 0) { u.frozen -= dt; if (u.frozen <= 0) { u.slowT = Math.max(u.slowT, 1.2); u.slowF = 0.5; } }
    if (u.frostSafe > 0) u.frostSafe -= dt;
    if (u.slowT > 0) u.slowT -= dt;
    if (u.kv) { u.x += u.kv * dt; const s = Math.sign(u.kv); u.kv -= s * 620 * dt; if (Math.sign(u.kv) !== s) u.kv = 0; u.x = L.clamp(u.x, W.front - 40, W.spawn + 40); }
    if (u.brk > 0) u.brk -= dt; if (u.poise > 0) u.poise = Math.max(0, u.poise - dt * 7); if (u.grit > 0) u.grit = Math.max(0, u.grit - dt * 0.9);
    /* thrown into the air: helpless until it lands */
    if (u.h > 0 || u.vy > 0) { u.vy -= FALL * dt; u.h += u.vy * dt; if (u.h <= 0) { u.h = 0; if (u.vy < -430) { this.e('thud', { x: u.x, big: u.big }); u.vy *= -0.26; u.stun = Math.max(u.stun, 0.3); } else { u.vy = 0; u.stun = Math.max(u.stun, 0.22); u.jug = 0; } } u.at += dt; u.anim = 'hit'; return; }
    if (u.stun > 0) { u.stun -= dt; u.at += dt; u.anim = u.brk > 0 ? 'stun' : 'hit'; return; }
    if (!u.rage && u.hp < u.mhp * 0.35 && RAGE[u.id] && u.team === 1) { u.rage = 1; this.e('rage', { x: u.x, uid: u.uid }); }
    const rate = this.rate(u); u.at += dt * rate;
    if (rate === 0) return;
    if (u.cdT > 0) u.cdT -= dt * rate;
    if (u.act) return this.stepAct(u, dt * rate);
    if (u.atkT >= 0) return this.swing(u, dt * rate);
    if (u.root > 0) u.root -= dt;
    if (u.team === 1 && ACT[u.id]) { u.actT -= dt * rate; if (u.actT <= 0 && this.plan(u)) return; }
    if (u.k === 'bomb') return this.stepBomb(u, dt * rate);
    if (u.k === 'rush') return this.stepRush(u, dt * rate);
    if (u.sup && this.units.some(o => o !== u && o.team === u.team && o.alive && !o.sup && !SUPPORT[o.k] && o.k !== 'bomb' && o.k !== 'rush')) { u.r = u.sup.r; u.k = u.sup.k; u.dmg = u.sup.dmg; u.sup = null; }
    if (SUPPORT[u.k]) return this.stepSupport(u, dt * rate);
    this.fight(u, dt * rate);
  }
  /* Comrades keep about half a body between each other: whoever comes later waits behind. Archers, healers and drummers stand still far back, so they only keep clear of each other.
     Big ones, riders, flyers, bombs and whoever is in the middle of a leap do not wait */
  spread(dt) {
    for (const team of [0, 1]) for (const back of [0, 1]) {
      const V = this.units.filter(u => u.team === team && u.alive && (u.k === 'shoot' || SUPPORT[u.k] ? 1 : 0) === back && !u.fly && !u.horse && !u.big && !u.boss && u.k !== 'bomb' && u.k !== 'rush' && !(u.h > 0) && !(u.rise > 0) && !(u.act && u.act.p === 1)).sort((a, b) => team ? a.x - b.x : b.x - a.x);
      for (let i = 1; i < V.length; i++) for (let j = i - 1; j >= 0 && j >= i - 3; j--) { const a = V[j], b = V[i], d = team ? b.x - a.x : a.x - b.x, room = Math.abs(a.z - b.z) > 26 ? ROOM * 0.6 : ROOM; if (d < room) b.x += (team ? 1 : -1) * Math.min(room - d, 260 * dt); }
    }
  }
  /* The nearest opponent this unit is able to hit; dist is measured forward. Zombies look at the gate and nowhere else: whoever is behind them is safe from them */
  seek(u, reach) {
    const back = u.team ? 14 : 90; let best = null, bd = reach;
    const d = u.team ? -1 : 1, fav = u.k === 'shoot' && u.team === 0;
    for (const t of this.units) {
      if (t.team === u.team || !t.alive || !this.canHit(u, t)) continue;
      const f = (t.x - u.x) * d - (t.big ? 26 : 0); if (f < -back || f > reach) continue;
      const s = (fav && t.fly && !t.low) ? f - 900 : f < 0 ? -f * 0.5 : f;
      if (s < bd) { bd = s; best = t; }
    }
    if (u.team === 1 && !passes(u)) { const h = this.hero; if (h.hp > 0 && !h.ghost) { const f = (h.x - u.x) * d; if (f >= -back && f < bd) best = h; } }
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
    if (u.team) u.face = -1; else if (t) u.face = Math.abs(t.x - u.x) > 6 ? (t.x > u.x ? 1 : -1) : u.face;
    if (u.cdT > 0) return;
    u.tgt = t; u.atkT = 0; u.hits = 0; u.at = 0; u.anim = 'atk';
    const big = u.big || u.giant || u.area;
    u.wind = shooter ? 0.42 : u.multi > 1 ? 0.4 : big ? 0.55 : u.heavy ? 0.44 : 0.3;
    u.wind = Math.min(u.wind, u.cd * 0.6);
    u.atkD = u.multi > 1 ? 1.15 : u.wind + (big ? 0.42 : 0.28);
    u.cdT = u.ranged ? u.cd * 1.7 : u.cd;
    /* the big ones lift what they carry for a whole second, and leave it on the ground for half of one. Whoever stands behind them by then is safe */
    if (u.team === 1 && u.big && !shooter && u.multi < 2 && u.cd >= 1.9) { u.wind = 1; u.atkD = 2; u.slowly = 1; }
    if (big && u.team === 1) this.e('wind', { x: u.x, uid: u.uid, long: u.slowly });
  }
  walk(u, dt) {
    if (u.root > 0) { u.anim = 'idle'; return; }
    const d = u.team ? -1 : 1; u.anim = 'walk'; u.face = d; const nx = u.x + d * u.sp * dt;
    u.x = u.team ? L.clamp(nx, W.front + 8, W.spawn + 30) : Math.min(W.len - 150, nx);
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
      if (!t || (!t.hero && !t.alive) || u.team && t.x > u.x + BACK) t = this.seek(u, u.r2 || u.r);
      if (t) { this.shoot({ x: u.x + d * 26 * u.scale, y: 74 * u.scale + u.y, team: u.team, dmg: u.ranged ? dmg * 0.8 : dmg, crit, tgt: t, from: u, kind: u.gun || u.armed ? 'bullet' : u.ranged ? 'knife' : u.freeze ? 'ice' : 'arrow', freeze: u.freeze, sp: u.gun || u.armed ? 1300 : u.ranged ? 760 : 640, by: 'ally' }); this.e(u.gun || u.armed ? 'bang' : 'twang', { x: u.x, soft: 1 }); }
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
    if (u.team === 1 && u.x - W.front <= Math.max(30, u.r * 0.68)) { if (!any || u.area) { this.hurtGate(this.power(u) * TUNE.wall); any = true; } }
    if (u.big || u.giant) this.e('slam', { x: u.x + d * u.r * 0.6, big: 1 }); else if (any) this.e('clash', { x: u.x + d * u.r * 0.7, team: u.team });
  }
  hitHero(u, dmg, reach, back, d) {
    const h = this.hero; if (h.ghost || h.hp <= 0) return false;
    const f = (h.x - u.x) * d; if (u.slowly && f < -back && f > -reach) { this.stat.behind++; this.e('whiff', { x: h.x, uid: u.uid }); } if (f < -back || f > reach) return false; if (h.sky > 55 && !u.big && !u.boss && !u.fly && !u.ranged) return false;      /* he is over their heads */
    this.hurtHero(dmg, u, { melee: 1 }); return true;
  }
  stepBomb(u, dt) {
    if (u.team === 1) {
      if (u.x <= W.front + 34) return this.explode(u);
      return this.walk(u, dt);
    }
    const t = this.seek(u, 48); if (t) return this.explode(u);
    this.walk(u, dt); if (u.x >= W.len - 151) this.explode(u);
  }
  /* A bomb that is cut, shot or struck goes off right there. The sword sends it flying back first, so it can be sent into their own crowd. It tears into every zombie near it and lights the next bomb, and Liran and his people stay unhurt */
  goOff(u) {
    u.alive = false; u.hp = 0; u.dieT = 0.6; const dmg = this.power(u) * BLAST.dmg; this.e('boom', { x: u.x, y: 44 + (u.h || 0), r: BLAST.r, big: u.dmg > 150, bomb: 1 }); if (u.id === 'lan' || u.id === 'lanE') this.stat.lan++; this.stat.killed++;
    for (const o of this.units) if (o !== u && o.team === u.team && o.alive && !(o.fly && o.y > 95) && Math.abs(o.x - u.x) < BLAST.r + (o.big ? 26 : 0)) this.hurt(o, dmg * (o.big || o.boss ? 0.6 : 1), { by: 'boom', kb: 50, pop: 260, smash: 1, dirn: o.x >= u.x ? 1 : -1 });
    this.countKill(u, true);
  }
  explode(u) {
    const R = 128; u.alive = false; u.hp = 0; u.dieT = 0.6; this.e('boom', { x: u.x, y: 40, r: R, big: u.dmg > 150, bomb: 1 });
    const dmg = this.power(u);
    for (const o of this.units) if (o.team !== u.team && o.alive && Math.abs(o.x - u.x) < R) this.hurt(o, dmg * (o === u.tgt ? 1 : 0.8), { by: 'ally', kb: 70, dirn: Math.sign(o.x - u.x) || 1 });
    if (u.team === 1) { if (Math.abs(this.hero.x - u.x) < R) this.hurtHero(dmg * 0.6, u); if (u.x < W.front + 90) this.hurtGate(dmg * TUNE.wall); this.countKill(u, false); }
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
      u.sup = { r: u.r, k: u.k, dmg: u.dmg }; u.r = 105; u.k = ''; u.dmg = Math.max(8, 6 + this.wave * 0.7) * this.eDmg;
      return this.fight(u, dt);
    }
    const want = alone ? W.gate + 170 : front - d * (u.k === 'buff' ? 130 : 160);
    const gap = (want - u.x) * d;
    if (gap > 14 && !(u.root > 0)) { u.x += d * u.sp * Math.min(1.25, 0.6 + gap / 200) * dt; u.anim = 'walk'; u.face = d; }
    else if (gap < -60 && !(u.root > 0) && !u.team) { u.x -= d * u.sp * 0.8 * dt; u.anim = 'walk'; u.face = -d; }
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
      if (best) { const q = this.power(u) * (u.team === 1 ? L.clamp(1.7 - (this.time - this.lastIn) / 90, 0.1, 1) : 1); const mend = o => { o.hp = Math.min(o.mhp, o.hp + q); this.e('heal', { x: o.x, y: (o.y || 0) + 60, bad: u.team === 1, from: u.x }); }; mend(best); u.cdT = u.cd; u.at = 0; u.anim = 'cast';
        /* every so often he does it for everyone around him at once */ if (this.time - (u.ringT || -99) > HEALRING.every && best !== this.gate) { u.ringT = this.time; for (const o of this.units) if (o !== best && o.team === u.team && o.alive && o.hp < o.mhp && Math.abs(o.x - u.x) < HEALRING.r) mend(o); const h = this.hero; if (u.team === 0 && h !== best && h.hp > 0 && h.hp < h.mhp && Math.abs(h.x - u.x) < HEALRING.r) mend(h); this.e('healring', { x: u.x, r: HEALRING.r, id: u.id, bad: u.team === 1 }); } } else u.cdT = 0.3;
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

  /* ---------- what monsters do besides hitting ---------- */
  /* everyone on the hero's side within r of x takes this */
  blast(x, r, dmg, o) {
    for (const u of this.units) if (u.team === 0 && u.alive && !(u.fly && !u.low) && Math.abs(u.x - x) < r + (u.big ? 26 : 0)) this.hurt(u, dmg * TUNE.ally, { by: 'blast', kb: 44, pop: o.hard ? 260 : 0, dirn: u.x >= x ? 1 : -1, freeze: o.ice });
    const h = this.hero; if (h.hp > 0 && !h.ghost && Math.abs(h.x - x) < r && h.air < 40) this.hurtHero(dmg, { freeze: o.ice, x }, { hard: o.hard, dirn: h.x >= x ? 1 : -1, zone: 1 }); if (x - r < W.front && this.gate.hp > 0) this.hurtGate(dmg * TUNE.gate);
  }
  /* picks one of its attacks if someone is at the right distance. Only a few may be up to something at the same moment */
  plan(u) {
    u.actT = 0.35 + this.rnd() * 0.4; if (this.state !== 'fight' || u.x > W.len - 90 || u.root > 0) return false; let n = 0; for (const o of this.units) if (o.act && o.alive && o.act.d.k !== 'guard') n++; if (n > Math.floor(1.4 + this.wave / TUNE.busy)) return false;
    if (u.x < W.front + 130 && Math.abs(this.hero.x - u.x) > 220) return false; const h = this.hero, list = ACT[u.id], say = []; let t = null, bd = 1e9; for (const o of this.units) if (o.team === 0 && o.alive && !o.fly) { const d = u.x - o.x; if (d > -BACK && d < bd) { bd = d; t = o; } } const hd = Math.abs(u.x - h.x), hero = h.hp > 0 && !h.ghost && h.x < u.x + BACK && !passes(u);
    for (const d of list) { if ((u['cd_' + d.k] || 0) > this.time) continue; let q = null; if (hero && hd >= d.min && hd <= d.max && (!t || this.rnd() < 0.7 || hd < bd)) q = h; else if (t && bd >= d.min && bd <= d.max) q = t; if (q) say.push([d, q]); } if (!say.length || this.rnd() < 0.25) return false;
    const [d, q] = say[Math.floor(this.rnd() * say.length)]; u.act = { d, t: 0, p: 0, tgt: q, x: q.x, hit: {}, dir: -1 }; u.atkT = -1; u.at = 0; u.face = -1; u['cd_' + d.k] = this.time + d.cd * TUNE.cd * (1 + Math.max(0, 9 - this.wave) * 0.12) * (0.8 + this.rnd() * 0.5); if (d.k === 'aim' || d.k === 'rain') u.act.x = q.x; this.e('tell', { uid: u.uid, k: d.k, x: u.x, big: u.big }); return true;
  }
  /* Once he has slipped past them they strike where they last saw him */
  stepAct(u, dt) {
    const a = u.act, d = a.d, q = a.tgt, ahead = q && q.x < u.x + BACK, h = this.hero, dmg = this.power(u) * (d.dmg || 1); a.t += dt; const end = (cool) => { u.act = null; u.actT = (1.2 + this.rnd() * 1.6) * TUNE.cd; u.cdT = Math.max(u.cdT, cool || 0.5); u.anim = 'idle'; u.face = -1; u.y = u.fly || 0; u.h = 0; }, next = () => { a.p++; a.t = 0; u.at = 0; }, live = q && (q.hero ? h.hp > 0 : q.alive);
    if (d.k === 'guard') { u.anim = 'block'; u.face = -1; if (a.t > d.dur) end(0.1); return; }
    if (a.p === 0) {      /* the warning */
      u.anim = { leap: 'crouch', jump: 'crouch', charge: 'roar', roll: 'roar', lunge: 'crouch', blink: 'crouch', dive: 'crouch', quake: 'heft', pound: 'heft', crescent: 'heft', throw: 'throw', fan: 'throw', web: 'throw' }[d.k] || 'cast'; if (live && ahead && a.t < d.wind * 0.72 && d.k !== 'rain' && d.k !== 'storm') a.x = q.x;
      if (d.k === 'aim') { u.anim = 'aim'; } if (a.t < d.wind) return; next();
      if (d.k === 'rain') { for (let i = 0; i < (d.n || 1); i++) this.fx.push({ k: 'zone', what: 'volley', x: L.clamp(a.x + (i ? (i % 2 ? 1 : -1) * 95 * Math.ceil(i / 2) : 0), W.front, W.heroMax), r: d.r, dmg, ice: d.ice ? 1.1 : 0, t: 0, wait: 0.75 + i * 0.12, all: 0.75 + i * 0.12 }); this.e('twang', { x: u.x }); return end(0.8); }
      if (d.k === 'storm') { for (let i = 0; i < d.n; i++) this.fx.push({ k: 'zone', what: 'zap', x: L.clamp((h.hp > 0 && i < 2 ? h.x : a.x) + (this.rnd() - 0.5) * 60 + (i ? (i % 2 ? 1 : -1) * 130 * Math.ceil(i / 2) : 0), W.front, W.heroMax), r: d.r, dmg, t: 0, wait: 0.8 + i * 0.22, all: 0.8 + i * 0.22 }); return end(0.8); }
      if (d.k === 'quake' || d.k === 'crescent') { this.e(d.k === 'quake' ? 'slam' : 'swoosh', { x: u.x + a.dir * 70 * u.scale, big: 1, k: d.k }); this.fx.push({ k: d.k, x: u.x + a.dir * 80, x0: u.x, dir: a.dir, sp: d.k === 'quake' ? 470 : 640, go: d.go, dmg, from: u, t: 0, hit: {} }); if (d.k === 'quake') this.blast(u.x + a.dir * 60, 90, dmg, { hard: 1 }); return; }
      if (d.k === 'pound') { this.e('slam', { x: u.x + a.dir * 50 * u.scale, big: u.big, r: d.r }); this.e('smash', { x: u.x + a.dir * 50 * u.scale, r: d.r, foe: 1 }); this.blast(u.x + a.dir * 44, d.r, dmg, { hard: 1 }); return; }
      if (d.k === 'throw' || d.k === 'web') { if (live) this.shoot({ x: u.x + a.dir * 30, y: 96 * u.scale, at: ahead ? q.x : a.x, team: 1, dmg, tgt: q, from: u, kind: d.k === 'web' ? 'web' : d.what, sp: d.k === 'web' ? 520 : 480 }); this.e('swoosh', { x: u.x }); return; }
      if (d.k === 'fan') { if (live) for (let i = 0; i < d.n; i++) this.shoot({ x: u.x + a.dir * 26, y: 90 + u.y, at: (ahead ? q.x : a.x) + (i - (d.n - 1) / 2) * 74, team: 1, dmg, tgt: q, from: u, kind: 'feather', sp: 620 }); this.e('swoosh', { x: u.x }); return; }
      if (d.k === 'hex') { if (live) for (let i = 0; i < d.n; i++) this.shoot({ x: u.x + a.dir * (20 - i * 26), y: 120 + i * 24, at: (ahead ? q.x : a.x) + (i - 1) * 40, team: 1, dmg, tgt: q, from: u, kind: 'skull', sp: 250 + i * 34 }); this.e('hex', { x: u.x }); return end(1); }
      if (d.k === 'summon') { for (let i = 0; i < d.n; i++) { const c = this.addEnemy(d.id, L.clamp(u.x - 50 + i * 80, W.front + 60, W.spawn)); c.extra = 1; c.rise = 0.7; c.stun = 0.7; this.e('rise', { x: c.x }); } return end(1); }
      if (d.k === 'aim') { this.e('bang', { x: u.x, big: 1 }); this.e('beam', { x: u.x, x2: a.x, y: 70 }); if (q && q.hero ? Math.abs(h.x - a.x) < 46 : false) this.hurtHero(dmg, u, { shot: { dmg, kind: 'bullet', from: u }, dirn: a.dir, hard: 1 }); else if (q && !q.hero && q.alive) this.hurt(q, dmg, { by: 'blast', shot: 1, dirn: a.dir }); return end(0.9); }
      if (d.k === 'blink') { if (!ahead) return end(0.4); this.e('vanish', { x: u.x }); if (live) { u.x = L.clamp(q.x + (q.hero ? -h.face : -1) * 74, W.front + 10, W.spawn); u.face = q.x >= u.x ? 1 : -1; a.dir = u.face; } this.e('vanish', { x: u.x, in: 1 }); return; }
      a.x0 = u.x; a.far = L.clamp(a.x - a.dir * (d.k === 'leap' || d.k === 'jump' ? 24 : 0), W.front + 8, W.spawn); if (d.k === 'charge' || d.k === 'roll') this.e('rush', { x: u.x, uid: u.uid }); return;
    }
    if (a.p === 1) {      /* the deed */
      if (d.k === 'leap' || d.k === 'jump') { const T = d.k === 'jump' ? 0.72 : 0.44, H = d.k === 'jump' ? 250 : 105, p = Math.min(1, a.t / T); u.anim = 'leap'; u.x = L.lerp(a.x0, a.far, p); u.y = (u.fly || 0) + Math.sin(p * Math.PI) * H; if (p < 1) return; u.y = u.fly || 0; if (d.k === 'jump') { this.e('slam', { x: u.x, big: 1 }); this.e('smash', { x: u.x, r: d.r, foe: 1 }); this.blast(u.x, d.r, dmg, { hard: 1 }); } else { this.e('land', { x: u.x }); if (h.hp > 0 && !h.ghost && Math.abs(h.x - u.x) < 62) this.hurtHero(dmg, u, { melee: 1, dirn: a.dir }); else { let t = null; for (const o of this.units) if (o.team === 0 && o.alive && !o.fly && Math.abs(o.x - u.x) < 66) { t = o; break; } if (t) this.hurt(t, dmg, { by: 'blast', kb: 30, dirn: a.dir }); } } if (u.act) next(); return; }
      if (d.k === 'charge' || d.k === 'roll' || d.k === 'lunge') {
        const sp = d.k === 'lunge' ? 620 : d.sp, v = a.dir * sp * dt; u.anim = d.k === 'lunge' ? 'thrust' : 'charge'; const x0 = u.x; u.x = L.clamp(u.x + v, W.front + 6, W.spawn + 20); const w = d.k === 'lunge' ? 78 : u.big || d.k === 'roll' ? 74 : 56;
        if (h.hp > 0 && !h.ghost && !a.hit.h && Math.abs(h.x - u.x) < w) { a.hit.h = 1; this.hurtHero(dmg, u, { melee: 1, hard: 1, dirn: a.dir }); if (!u.act) return; if (d.k === 'lunge') return next(); } for (const o of this.units) if (o.team === 0 && o.alive && !o.fly && !a.hit[o.uid] && Math.abs(o.x - u.x) < w) { a.hit[o.uid] = 1; this.hurt(o, dmg * TUNE.ally, { by: 'blast', kb: 60, pop: 240, dirn: a.dir }); }
        const gone = Math.abs(u.x - a.x0), stop = d.k === 'roll' ? Math.max(420, Math.abs(a.far - a.x0) + 260) : d.k === 'lunge' ? d.go || 130 : Math.abs(a.far - a.x0) + 70; if (a.dir < 0 && u.x <= W.front + 8) { this.hurtGate(dmg * TUNE.gate); this.e('slam', { x: u.x, big: u.big }); return next(); } if (gone > stop || a.t > 1.6 || Math.abs(u.x - x0) < 0.01) next(); return;
      }
      if (d.k === 'dive') { const T = 0.42, p = Math.min(1, a.t / T); u.anim = 'atk'; u.wind = T; u.atkD = T * 2; u.x = L.lerp(a.x0, a.far, p); u.y = L.lerp(u.fly, 34, L.ease(p)); if (p < 1) return; if (h.hp > 0 && !h.ghost && Math.abs(h.x - u.x) < 56) this.hurtHero(dmg, u, { melee: 1, dirn: a.dir }); else for (const o of this.units) if (o.team === 0 && o.alive && Math.abs(o.x - u.x) < 56) { this.hurt(o, dmg, { by: 'blast', kb: 20, dirn: a.dir }); break; } if (u.act) next(); return; }
      if (d.k === 'blink') { u.anim = 'atk'; u.wind = 0.34; u.atkD = 0.62; u.at = a.t; a.swing = a.t; if (a.t < 0.34) return; if (!a.done) { a.done = 1; this.e('clash', { x: u.x + u.face * 50, team: 1 }); if (h.hp > 0 && !h.ghost && Math.abs(h.x - u.x) < 104 && (h.x - u.x) * u.face > -30) this.hurtHero(dmg, u, { melee: 1, hard: 1, dirn: u.face }); else if (q && !q.hero && q.alive && Math.abs(q.x - u.x) < 104) this.hurt(q, dmg, { by: 'blast', kb: 20, dirn: u.face }); } if (u.act && a.t > 0.62) end(0.9); return; }
      /* what is thrown or slammed leaves them open for a moment */ u.anim = d.k === 'throw' || d.k === 'fan' || d.k === 'web' ? 'throw' : 'heft'; if (a.t > 0.55) end(0.7); return;
    }
    /* getting their breath back: this is when to strike */
    if (d.k === 'dive') { u.anim = 'walk'; u.y = Math.min(u.fly, u.y + dt * 190); if (u.y >= u.fly) end(0.4); return; }
    u.anim = d.k === 'charge' || d.k === 'roll' ? 'pant' : 'land'; if (a.t > (d.k === 'charge' || d.k === 'roll' ? 0.85 : d.k === 'jump' ? 0.8 : 0.38)) end(0.3);
  }

  /* He has been cut often enough: he shakes it off and crouches. If Liran stands before him he goes for him; if the cuts come from behind he does not turn round, he leaps away towards the gate. Only a heavy blow stops him now */
  bite(u) { const h = this.hero, off = h.x > u.x + BACK; u.grit = -3; u.stun = 0; u.kv = 0; u.atkT = -1; u.at = 0; u.face = -1; u.act = { d: off ? { k: 'lunge', wind: 0.2, dmg: 1, bite: 1, go: 230 } : { k: 'lunge', wind: u.heavy || u.stiff ? 0.5 : 0.42, dmg: 1.25, bite: 1 }, t: 0, p: 0, tgt: off ? null : h, x: off ? u.x - 230 : h.x, hit: {}, dir: -1 }; if (!off) this.e('bite', { uid: u.uid, x: u.x, k: 'lunge', big: u.big }); }
  /* ---------- damage ---------- */
  hurt(u, dmg, src) {
    if (!u.alive || u.lit > 0) return;
    if (u.shield && src.shot) { dmg *= 1 - u.shield; this.e('block', { x: u.x, y: 60 }); }
    if (u.elite === 'stone' && src.shot) dmg *= 0.55;
    if (u.runner && (src.by === 'sword' || src.by === 'bow' || src.by === 'cut')) u.runner = 0;
    if (src.man) { if (!u.act && !src.smash && !(u.brk > 0) && !(u.h > 10) && !(u.frozen > 0) && (src.dirn || 1) * u.face < 0) { const g = (ACT[u.id] || []).find(d => d.k === 'guard'); if (g && (u.cd_guard || 0) < this.time && this.rnd() < 0.5) { u.cd_guard = this.time + g.cd; u.stun = 0; u.atkT = -1; u.act = { d: g, t: 0, p: 0, tgt: this.hero, x: u.x, hit: {}, dir: u.face }; } } }      /* those with a shield or a blade put it in the way */
    /* a raised guard stops everything from the front except the heavy blows */
    if (u.act && u.act.d.k === 'guard' && src.by !== 'burn') { const front = (src.dirn || 1) * u.face < 0; if (src.smash || src.by === 'cut' || src.by === 'thunder') { u.act = null; u.actT = 3; u.stun = 1.2; u.brk = 1.3; this.e('break', { x: u.x, uid: u.uid }); } else if (front) { dmg *= 0.12; src = Object.assign({}, src, { kb: Math.min(10, src.kb || 0), pop: 0, reel: 0 }); this.e('block', { x: u.x, y: 66, uid: u.uid }); if (src.man) { this.hero.kv = -this.hero.face * 170; } } }
    if (u.brk > 0) dmg *= 1.5; if (u.h > 24 && src.by === 'sword') dmg *= 1.25;
    /* armour gives way when it is hit hard enough, often enough */
    if (src.poise && u.alive && !(u.brk > 0)) { u.poise += src.poise; const need = u.boss ? 190 : u.big ? 120 : u.stiff || u.heavy ? 64 : 1e9; if (u.poise >= need) { u.poise = 0; u.act = null; u.actT = Math.max(u.actT, 2); u.atkT = -1; u.stun = u.boss ? 1.4 : 1.7; u.brk = u.stun + 0.2; this.e('break', { x: u.x, uid: u.uid, big: u.big }); } }
    if (u.team === 0 && this.deathlessT > 0 && u.hp - dmg < 1) dmg = Math.max(0, u.hp - 1);
    u.hp -= dmg;
    if (!src.quiet) { u.flash = 0.13; this.e('hit', { x: u.x, y: u.y + (u.h || 0) + 62 * u.scale, dmg, crit: src.crit, team: u.team, by: src.by, uid: u.uid, shot: src.shot ? 1 : 0, dirn: src.dirn || 0 }); }
    if (src.burn) { u.burnD = u.burnT > 0 ? Math.max(u.burnD, src.burn) : src.burn; u.burnT = 3; }
    if (src.slow && !u.boss) { u.slowT = Math.max(u.slowT, src.slow); u.slowF = 0.5; }
    if (src.freeze && u.frostSafe <= 0) {
      if (u.boss || u.big) { u.slowT = Math.max(u.slowT, src.freeze + 0.6); u.slowF = 0.6; } else { u.frozen = src.freeze; u.frostSafe = src.freeze + 1.7; }
      this.e('ice', { x: u.x, y: u.y + 50 });
    }
    if (src.pop && u.alive) { let k = u.boss || u.giant || u.big ? 0 : u.brk > 0 ? 0.8 : u.stiff ? 0 : u.heavy ? 0.4 : 1; if (src.man && u.h > 10) { u.jug++; k *= Math.max(0, 1 - u.jug * 0.27); } if (k && !u.fly) {      /* each blow in the air lifts them less than the one before */ u.vy = Math.max(u.vy, src.pop * k); u.h = Math.max(u.h, 1); u.atkT = -1; if (u.act && src.smash) { u.act = null; u.actT = Math.max(u.actT, 1.6); } } }
    if (u.act && src.smash && !u.big && !u.boss && u.act.p === 0) { u.act = null; u.actT = Math.max(u.actT, 1.6); }
    if (src.man && !src.smash && !src.sweet && u.alive && !u.act && !u.boss && !(u.brk > 0) && !(u.h > 10) && u.team === 1) { u.grit++; if (u.grit >= (u.big ? 5 : u.heavy || u.stiff ? GRIT.heavy : u.d.pts >= 2 ? GRIT.armed : GRIT.light) && u.hp > 0) this.bite(u); }
    if (src.kb && !u.stiff && !u.boss && !u.giant && !(u.act && (u.act.p === 1 || u.act.d.bite) && !src.smash)) {
      const k = src.kb * (u.heavy ? 0.45 : 1); u.kv = (src.dirn || (u.team ? 1 : -1)) * Math.sqrt(2 * 620 * k);
      if (k > 16) { u.stun = Math.max(u.h > 10 ? u.stun : 0, (src.reel || 0.2) * (u.heavy ? 0.7 : 1)); if (u.atkT >= 0 && u.hits < u.multi) { u.atkT = -1; } }
    }
    if (u.hp <= 0) this.kill(u, src);
  }
  hurtHero(dmg, u, src) {
    const h = this.hero; if (h.ghost || h.hp <= 0 || this.state !== 'fight') return; if (h.safe > 0) { if (h.move === 'dash') this.e('dodge', { x: h.x }); return; }
    if (this.parried(u, src)) return; if (src && (src.hard || src.zone)) dmg *= TUNE.hero;
    if (this.deathlessT > 0) dmg = Math.min(dmg, h.hp - 1);
    h.hp -= dmg; h.calm = 0; h.flash = 0.16; const hard = !!(src && src.hard) || dmg > h.mhp * 0.17; this.e('ouch', { x: h.x, dmg, y: 80, hard }); if (hard) { h.hits = 0; h.hitsT = 0; } else h.hits = Math.floor(h.hits / 2);
    if (hard && !(h.man && h.atkT >= 0 && h.combo === 3)) { const d = src && src.dirn || (u && u.x !== undefined ? (h.x >= u.x ? 1 : -1) : -h.face); h.kv = d * 420; h.castT = 0; h.reelT = 0.34; h.at = 0; h.safe = 0.75; h.want = null; h.beat = null; h.keen = 0; }
    if (u && u.elite === 'leech' && u.alive) { u.hp = Math.min(u.mhp, u.hp + dmg * 1.5); this.e('heal', { x: u.x, y: 60, bad: 1 }); }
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
    if (u.k === 'bomb' && u.team === 1) { if (u.lit > 0) return; /* its last moment: long enough to see it fly */ const cut = src.by === 'sword' || src.by === 'cut'; if (cut) this.stat[src.by === 'cut' ? 'cutK' : 'swordK']++; u.hp = 0; u.lit = u.lit0 = cut ? 0.26 : src.by === 'boom' ? 0.14 : 0.05; u.toss = u.stiff ? 0 : cut ? 52 : src.by === 'boom' ? 24 : 0; u.kv = cut && !u.stiff ? (src.dirn || 1) * BLAST.back : u.kv * 0.5; return; }
    u.alive = false; u.hp = 0; u.dieT = 0; u.anim = 'die';
    this.e('die', { x: u.x, y: u.y + u.h, id: u.id, uid: u.uid, team: u.team, big: u.big, by: src.by, z: u.z, face: u.face, scale: u.scale, hard: !!(src.smash || src.by === 'revive' || src.by === 'thunder'), dirn: src.dirn || (u.team ? 1 : -1), kb: src.kb || 0, elite: u.elite, lead: u.team ? 0 : u.d.lead || 0, free: u.minion || u.giant ? 1 : 0 }); u.act = null;
    if (u.team !== 1) return;
    if (u.cap) { this.stat.caps++; this.capT = this.time; this.e('capdown', { x: u.x, name: u.name }); for (const o of this.units) if (o.team === 1 && o.alive && !o.boss && Math.abs(o.x - u.x) < 720) { o.act = null; o.atkT = -1; o.actT = Math.max(o.actT, 2); if (!(o.h > 0)) { o.stun = Math.max(o.stun, 1.1); o.brk = Math.max(o.brk, 1.1); } o.dmg *= 0.8; } this.drop('present', u, this.wave > 30 && this.rnd() < 0.4 ? 'blue' : 'red'); this.drop('flag', u, 6); }
    if (u.elite === 'burst') this.fx.push({ k: 'mine', x: u.x, t: 0, wait: 0.55, r: 120, dmg: u.dmg * 1.3, uid: u.uid });
    /* not every zombie stays down: what is left of it crawls on, unless it was burnt or smashed */
    if (this.mode === 'classic' && CRAWL[u.id] && this.wave > 1 && !src.smash && !src.burn && src.by !== 'burn' && !u.elite && this.rnd() < CRAWL[u.id] * TUNE.crawl) { const c = this.addEnemy('crawl', u.x); c.hp = c.mhp = Math.max(8, u.mhp * 0.32); c.dmg = u.dmg * 0.7; c.z = u.z; c.stun = 0.85; c.rise = 0.85; c.extra = 1; c.kv = 0; }
    /* the stilts break, but not the man on them: he drops to the ground and goes on without them */
    if (u.id === 'hTa') { const c = this.addEnemy('hSt', u.x); c.hp = c.mhp = Math.max(12, u.mhp * 0.55); c.dmg = u.dmg * 0.8; c.z = u.z; c.h = 84; c.vy = 60; c.extra = 1; c.elite = ''; c.scale = 1; }
    const s = this.stat; s.killed++; if (u.fly) s.flyK++; if (u.boss && u.atk !== undefined && this.marks[u.atk] && this.marks[u.atk].early) this.marks[u.atk].done = 1;
    if (src.by === 'sword') s.swordK++;
    if (src.by === 'cut') s.cutK++;
    if (u.id === 'oniS' || u.id === 'oniB') s.oni++;
    if (u.id === 'spid') s.spider++;
    if (u.id === 'shog') s.shogun++;
    if (u.split) for (let i = 0; i < u.split; i++) { const c = this.addEnemy('spidling', u.x - 30 + i * 30); c.hp = c.mhp = c.hp * (1 + this.wave * 0.02); c.kv = -160 + i * 160; c.extra = 1; }
    this.countKill(u, true);
  }
  countKill(u, loot) {
    this.lastK = this.time;
    if (!u.extra) this.killed++;
    if (loot && !u.extra) this.loot(u);
  }

  /* ---------- loot ---------- */
  loot(u) {
    const r = this.rnd, share = u.pts / this.totalPts, k = this.fxc.luck ? 2 : 1;
    if (r() < 0.78) { const n = u.pts >= 20 ? 4 : u.pts >= 5 ? 2 : 1, v = this.purse * D.PAY * (1 - this.share) * share / 0.78 * (0.7 + r() * 0.6) * k; for (let i = 0; i < n; i++) this.drop('coin', u, Math.max(1, Math.round(v / n))); }
    const roll = e => { const q = e * share * k; return Math.floor(q) + (r() < q % 1 ? 1 : 0); };
    const g = roll(1.6 + this.wave * 0.025); for (let i = 0; i < Math.min(g, 5); i++) this.drop('gem', u, 1);
    const b = roll(9 + this.wave * 0.2); for (let i = 0; i < Math.min(b, 6); i++) this.drop('ball', u, 1);
    if (r() < 0.075 * k) this.drop('flag', u, 3);
    /* the last boss of a wave always leaves a big golden one */ if (u.boss) { if (!this.units.some(o => o !== u && o.boss && o.team === 1 && o.alive) && !this.script.some((q, i) => q.boss && i >= this.next)) this.drop('present', u, 'gold', 1); }
    else if (r() < 0.55 * share * k) { const q = r() - (this.wave > 30 ? 0.05 : 0); this.drop('present', u, q < 0.66 ? 'red' : q < 0.92 ? 'blue' : 'gold'); }
  }
  drop(type, u, v, big) {
    const r = this.rnd;
    this.drops.push({ type, v, x: L.clamp(u.x + (r() - 0.5) * 30, W.front, W.heroMax + 30), y: 50 + (u.y || 0) * 0.7, vx: (r() - 0.5) * 150, vy: 210 + r() * 130, z: (r() - 0.5) * 50, t: 0, life: big ? 60 : 24, uid: UID++, big });
  }
  stepDrops(dt) {
    const h = this.hero, mag = this.fxc.wealth;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]; d.t += dt;
      if (d.type === 'flag' && d.t > 0.42) { d.vy = 0; d.y += (112 - d.y) * Math.min(1, dt * 7); }
      else if (d.y > 0 || d.vy > 0) { d.vy -= 760 * dt; d.y += d.vy * dt; d.x += d.vx * dt; if (d.y <= 0) { d.y = 0; if (Math.abs(d.vy) > 120) { d.vy = -d.vy * 0.36; d.vx *= 0.5; } else { d.vy = 0; d.vx = 0; } } }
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
    const t = o.tgt; o.sx = o.x; o.sy = o.y; o.uid = UID++;
    const tx = o.gate ? W.front - 20 : o.at !== undefined ? o.at : t.x, ty = o.ty0 !== undefined ? o.ty0 : o.gate ? 90 : (t.fly ? t.y + 40 : t.tall ? 150 : 56 * (t.scale || 1));
    o.tx = tx; o.ty = ty; o.p = 0; const dist = Math.abs(tx - o.x) + 1; o.dur = Math.max(0.09, dist / o.sp);
    o.arc = o.kind === 'bullet' || o.kind === 'knife' || o.kind === 'feather' ? 4 : o.kind === 'axe' || o.kind === 'web' ? Math.min(110, dist * 0.26) : Math.min(74, dist * 0.13); o.dirn = tx >= o.x ? 1 : -1;
    this.shots.push(o);
  }
  stepShots(dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i]; s.p += dt / s.dur;
      const t = s.tgt;
      if (s.kind === 'skull' && t && t.hero) { s.tx += L.clamp(t.x - s.tx, -190 * dt, 190 * dt); }      /* cursed skulls turn after him, slowly */
      if (t && !s.gate && (t.hero ? s.p < 0.45 : t.alive)) { s.tx = t.hero ? s.tx : t.x; if (t.fly) s.ty = t.y + 40; }   /* arrows follow units, but the hero can step out of the way */
      const p = Math.min(1, s.p); s.x = L.lerp(s.sx, s.tx, p); s.y = L.lerp(s.sy, s.ty, p) + Math.sin(p * Math.PI) * s.arc;
      s.ang = Math.atan2(-(s.ty - s.sy + Math.cos(p * Math.PI) * Math.PI * s.arc), s.tx - s.sx);
      if (s.p < 1) continue;
      this.shots.splice(i, 1);
      if (s.gate) { this.hurtGate(s.dmg * TUNE.wall); continue; }
      if (!t) { this.e('stick', { x: s.tx, kind: s.kind, dirn: s.dirn }); continue; }
      if (t.hero) { if (Math.abs(this.hero.x - s.tx) < 44) { this.hurtHero(s.dmg, { freeze: s.freeze }, { shot: s, dirn: s.dirn }); if (s.kind === 'web' && !(this.hero.safe > 0)) { this.hero.slowT = 2.2; this.e('webbed', { x: this.hero.x }); } } else this.e('stick', { x: s.tx, kind: s.kind, dirn: s.dirn }); continue; }
      if (t.alive) { if (s.by === 'bow') this.stat.heroHits++; this.hurt(t, s.dmg, { by: s.by || 'tower', crit: s.crit, shot: 1, freeze: s.freeze, kb: s.by === 'bow' ? 14 : 0, dirn: s.dirn }); }
      else this.e('stick', { x: s.tx, kind: s.kind, dirn: s.dirn });
      if (s.boom) { this.e('boom', { x: s.tx, y: s.ty, r: s.boom, small: 1, by: s.by }); for (const o of this.units) if (o !== t && o.team === 1 && o.alive && Math.abs(o.x - s.tx) < s.boom && Math.abs((o.fly || 0) - (t.fly || 0)) < 120) this.hurt(o, s.dmg * 0.55, { by: 'bow', kb: 8, dirn: Math.sign(o.x - s.tx) || 1 }); }
    }
  }

  /* ---------- buttons ---------- */
  canCall(i) {
    const a = this.allies[i]; if (!a || this.state !== 'fight' || a.cdT > 0) return false;
    if (this.lead.pts < a.def.lead) return false;
    if (a.def.one && this.units.some(u => u.team === 0 && u.alive && u.id === a.id && !u.giant)) return false;
    return !this.full();
  }
  /* no more than this many friends at a time: they stand in line now, and the last ones would only watch */
  full() { let n = 0; for (const u of this.units) if (u.team === 0 && u.alive) n++; return n >= FRIENDS; }
  isOut(i) { const a = this.allies[i]; return !!a && a.def.one && this.units.some(u => u.team === 0 && u.alive && u.id === a.id && !u.giant); }
  call(i) {
    if (!this.canCall(i)) return false;
    const a = this.allies[i]; this.lead.pts -= a.def.lead; a.cdT = D.waitOf(a.def); this.addAlly(a.id, a.lv);
    this.stat.called++; this.stat.calledIds[a.id] = 1; this.e('call', { x: W.gate + 20, id: a.id }); return true;
  }
  canUse(i) { const a = this.abil[i]; return !!a && this.state === 'fight' && a.cdT <= 0 && this.hero.hp > 0; }
  use(i) {
    if (!this.canUse(i)) return false;
    const a = this.abil[i], h = this.hero, bite = a.id === 'drain'; if (bite && !this.prey(h.face)) { a.cdT = 0.25; return false; }
    a.cdT = a.def.cd; h.at = 0; h.castT = h.castAll = bite ? CAST.small : CAST.all; if (h.atkT >= 0 && !h.man && !h.move) h.atkT = -1; this.fx.push({ k: 'cast', a, dir: h.face, wait: bite ? 0.05 : CAST.strike }); this.e('ability', { id: a.id, x: h.x, dir: h.face }); return true;
  }
  /* whom his bite would reach */
  prey(f) { const h = this.hero; let t = null, bd = 190; for (const u of this.units) { if (u.team !== 1 || !u.alive || u.fly) continue; const d = (u.x - h.x) * f; if (d > -50 && Math.abs(d) < bd) { bd = Math.abs(d); t = u; } } return t; }
  /* what the ability does, once he is up in the air */
  cast(a, f) {
    const v = D.valueAt(a.def, a.lv), h = this.hero, foes = this.units.filter(u => u.team === 1 && u.alive), ix = Math.min(a.lv, 10) - 1;
    if (a.id === 'cut') { this.fx.push({ k: 'cut', x: h.x, x0: h.x, dir: f, v, t: 0, hit: {} }); }
    else if (a.id === 'thunder' || a.id === 'graves') {
      const gr = a.id === 'graves', near = foes.filter(u => { const d = (u.x - h.x) * f; return d > -40 && d < 560 && !(gr && u.fly); });
      near.forEach((u, n) => this.fx.push({ k: 'bolt', gr, u, v, burn: a.def.burn[ix], dur: a.def.dur[ix], wait: n * 0.05 + 0.08 }));
      if (!near.length) this.e('fizz', { x: h.x + f * 200 });
    }
    else if (a.id === 'drowse') { this.drowseT = v; this.e('drowse', {}); }
    else if (a.id === 'prayer' || a.id === 'again') {
      const pool = this.allies.filter(q => !q.def.one && q.def.lead <= D.LEAD.cap[this.lead.lv - 1] + 10), who = [];
      if (this.rnd() * 100 < v && pool.length) for (let n = 1 + Math.floor(this.rnd() * 3); n > 0; n--) who.push(pool[Math.floor(this.rnd() * pool.length)]);
      this.fx.push({ k: 'grace', x: L.clamp(h.x + f * 100, W.gate + 30, W.heroMax), dir: f, who, t: 0, wait: 0.95 });
    }
    else if (a.id === 'wind') this.fx.push({ k: 'wind', x: h.x + f * 60, x0: h.x, dir: f, v, t: 0, tick: 0, took: {} });
    else if (a.id === 'stampede' || a.id === 'dragon') { this.fx.push({ k: a.id, x: W.gate - 160, dir: 1, v, left: v, t: 0, hit: {} }); }
    else if (a.id === 'drain') {
      const t = this.prey(f); if (!t) return;
      const took = Math.min(t.hp, v); this.hurt(t, v, { by: 'cut', kb: 40, dirn: Math.sign(t.x - h.x) || 1 }); h.hp = Math.min(h.mhp, h.hp + took * 0.8); this.e('drain', { x: t.x, x2: h.x });
    }
    else if (a.id === 'deathless') { this.deathlessT = v; this.e('deathless', {}); }
    this.stat.heroHits += a.id === 'cut' || a.id === 'drain' ? 1 : 0;
  }
  stepFx(dt) {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i]; f.t = (f.t || 0) + dt; let done = false;
      if (f.k === 'cast') { if ((f.wait -= dt) <= 0) { done = true; if (this.state === 'fight') this.cast(f.a, f.dir); } }
      else if (f.k === 'grace') { if (f.t >= f.wait && !f.did) { f.did = 1; f.who.forEach((q, k) => { const u = this.addAlly(q.id, q.lv, L.clamp(f.x + f.dir * (k - (f.who.length - 1) / 2) * 46, W.gate, W.heroMax)); u.stun = 0.35; }); if (!f.who.length) this.addChicken(f.x); this.e('pray', { x: f.x, ok: f.who.length ? 1 : 0, n: f.who.length }); } done = f.t > f.wait + 0.6; }
      else if (f.k === 'mine') { f.wait -= dt; if (f.wait <= 0) { done = true; this.e('boom', { x: f.x, y: 40, r: f.r }); this.blast(f.x, f.r, f.dmg, { hard: 1 }); for (const u of this.units) if (u.team === 1 && u.alive && Math.abs(u.x - f.x) < f.r) this.hurt(u, f.dmg * 2.2, { by: 'boom', kb: 60, pop: 300, dirn: u.x >= f.x ? 1 : -1 }); } }
      else if (f.k === 'quake' || f.k === 'crescent') {      /* a wave along the ground, or a flying sickle. Jump over the first, cut through the second */
        const x0 = f.x; f.x += f.dir * f.sp * dt; const h = this.hero; if (!f.did && (h.x - x0) * f.dir > -30 && (h.x - f.x) * f.dir < 30) { if (f.k === 'quake' && h.air > 24) { f.did = 1; this.e('dodge', { x: h.x }); } else { f.did = 1; this.hurtHero(f.dmg, f.from, { hard: 1, dirn: f.dir }); } }
        for (const u of this.units) if (u.team === 0 && u.alive && !f.hit[u.uid] && !u.fly && (u.x - x0) * f.dir > -20 && (u.x - f.x) * f.dir < 20) { f.hit[u.uid] = 1; this.hurt(u, f.dmg * TUNE.ally, { by: 'quake', kb: 40, pop: 240, dirn: f.dir }); }
        if (this.gate.hp > 0 && f.x < W.front && !f.gate) { f.gate = 1; this.hurtGate(f.dmg * TUNE.gate); } done = Math.abs(f.x - f.x0) > f.go || f.x < W.gate - 60;
      } else if (f.k === 'zone') { f.wait -= dt; if (f.wait <= 0) { done = true; this.e(f.what, { x: f.x, y: 0, r: f.r, foe: 1 }); this.blast(f.x, f.r, f.dmg, { ice: f.ice, dirn: 0, hard: f.what === 'zap', shot: f.what !== 'zap' }); } }
      else if (f.k === 'cut') {
        f.x += f.dir * (f.big ? 1150 : 940) * dt;
        for (const u of this.units) if (u.team === 1 && u.alive && !f.hit[u.uid] && (u.x - f.x0) * f.dir > -50 && (u.x - f.x) * f.dir < 26 && u.y < 190) { f.hit[u.uid] = 1; this.hurt(u, f.v, { by: 'cut', kb: 90, pop: f.big ? 280 : 0, dirn: f.dir, smash: f.big, poise: 40 }); }
        done = Math.abs(f.x - f.x0) > (f.big ? 720 : 460); if (!done) this.clearShots(f.x, 70);
      } else if (f.k === 'bolt') {
        f.wait -= dt;
        if (f.wait <= 0) { done = true; if (f.u.alive) { this.e(f.gr ? 'hands' : 'zap', { x: f.u.x, y: f.u.y, uid: f.u.uid }); if (f.gr) f.u.root = Math.max(f.u.root, f.u.big ? f.dur * 0.4 : f.dur); else if (!f.u.stiff) f.u.stun = 0.35; const u = f.u; u.burnD = u.burnT > 0 ? Math.max(u.burnD, f.burn) : f.burn; u.burnT = Math.max(u.burnT, f.dur); this.hurt(u, f.v, { by: 'thunder', crit: f.v > 60 }); } }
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
    mode, wave, lv: L.waveLv(mode, wave), hero: { hp: v('hero'), mend: D.mendOf(mode, s.up.hero), sword: v('sword'), bow: v('bow'), swordLv: s.up.sword, bowLv: s.up.bow },
    lead: v('lead'), gate: v('gate'), allies: load.allies.map(id => ({ id, lv: s.al[id] })), abil: load.abil.map(id => ({ id, lv: s.ab[id] })), charm: load.charm,
    cons: Object.assign({}, L.save.cons), dbl: L.save.dbl, levels: s.al, ease: L.mercy(s, wave), seed: (Date.now() ^ (wave * 7919)) >>> 0
  };
  if (mode === 'classic') { if (L.upOpen(mode, 'archers')) { cfg.archers = v('archers'); cfg.archersLv = s.up.archers; } if (L.upOpen(mode, 'bell')) cfg.bell = v('bell'); }
  else { cfg.legion = v('legion'); cfg.sky = v('sky'); cfg.skyLv = s.up.sky; cfg.undeath = v('undeath'); }
  return Object.assign(cfg, opt || {});
};

/* Bonus waves: a ghost hero, a borrowed army and nothing to lose. Fourteen little shows, each of them about something else.
   say: what it is about, a: the borrowed allies, b: abilities, c: charm, own: who is there from the start, foes: [who, how many, from which part of the show on, until which part] */
const SHOWS = L.SHOWS = [
  { name: 'Pitchfork Party', say: 'A crowd of plain zombies against farmhands and the smith who gives them swords.', a: ['farm', 'smith'], b: ['prayer', 'cut'], c: 'haste', foes: [['sh0', 64, 0, 1], ['shA', 22, 0.35, 1]] },
  { name: 'Arrow Weather', say: 'Archers on both sides. Whoever has the shields in front wins.', a: ['blade', 'archer', 'gunsmith'], b: ['prayer', 'thunder'], c: 'power', foes: [['shB', 24, 0, 1], ['shS', 14, 0.05, 1], ['brB', 5, 0.5, 1]] },
  { name: 'Small against Big', say: 'Nothing but brutes today, and only quick, light people to stop them.', a: ['night', 'pike', 'farm'], b: ['wind', 'cut'], c: 'luck', foes: [['brA', 20, 0, 1], ['brS', 13, 0.2, 1], ['brH', 9, 0.45, 1]] },
  { name: 'Full of Wings', say: 'Everything flies. Only what shoots can reach it.', a: ['archer', 'frost', 'gunsmith'], b: ['wind', 'thunder'], c: 'wealth', foes: [['bat', 34, 0, 0.8], ['batE', 16, 0.3, 1], ['tenF', 3, 0.55, 1]] },
  { name: 'The Long Spears', say: 'Grave riders gallop straight into a wall of pikes.', a: ['pike', 'iron', 'monk'], b: ['drowse', 'cut'], c: 'haste', foes: [['grider', 16, 0, 1], ['shP', 16, 0.1, 0.9]] },
  { name: 'Rolling Thunder', say: 'Bombs on legs and burning wheels. Send something cheap to set them off early.', a: ['farm', 'blade', 'frost'], b: ['wind', 'thunder'], c: 'power', foes: [['lan', 52, 0, 1], ['whW', 5, 0.2, 0.85], ['lanE', 14, 0.4, 1]] },
  { name: 'The Dead Parade', say: 'Drummers and pipers drive them on. Get to the musicians.', a: ['night', 'archer', 'general'], b: ['stampede', 'thunder'], c: 'luck', foes: [['shS', 52, 0, 1], ['shH', 28, 0.15, 1], ['drum', 8, 0.05, 0.95], ['pipe', 7, 0.25, 0.95]] },
  { name: 'Riders against Riders', say: 'Horses on both sides, and nobody can stop in time.', a: ['lancer', 'rider'], b: ['stampede', 'wind'], c: 'haste', own: ['lancer', 'lancer', 'lancer'], foes: [['grider', 60, 0, 1]] },
  { name: 'The Nest', say: 'Spiders, more spiders, and two queens.', a: ['iron', 'monk', 'frost'], b: ['cut', 'thunder'], c: 'wealth', foes: [['spidling', 60, 0, 1], ['spid', 2, 0.4, 0.8]] },
  { name: 'Masks in the Wind', say: 'Nobody but tengu, on foot and in the air.', a: ['archer', 'gunsmith', 'general', 'monk'], b: ['drowse', 'wind'], c: 'power', foes: [['ten', 15, 0, 1], ['tenF', 13, 0.1, 1]] },
  { name: 'One Shining Giant', say: 'A golden giant fights on your side. The rest of the valley is against him.', a: ['farm', 'monk'], b: ['prayer', 'stampede'], c: 'gIron', foes: [['shH', 22, 0, 1], ['brA', 12, 0.1, 1], ['shB', 12, 0.2, 1], ['brS', 10, 0.3, 1], ['brH', 8, 0.45, 1], ['oniS', 5, 0.6, 1]] },
  { name: 'Old Friends', say: 'Everyone who once fought for you and was bitten.', a: ['iron', 'farm', 'night', 'archer'], b: ['prayer', 'cut'], c: 'peace', foes: [['tFarm', 24, 0, 1], ['tNight', 14, 0.15, 1], ['tFrost', 6, 0.25, 1], ['tIron', 4, 0.3, 1], ['tGun', 4, 0.5, 1]] },
  { name: 'Night of the Clubs', say: 'Oni of every size. Nobody wants to stand in front of them.', a: ['general', 'lancer', 'monk'], b: ['drowse', 'stampede'], c: 'luck', foes: [['oniS', 18, 0, 1], ['oniB', 4, 0.25, 0.85]] },
  { name: 'Everybody', say: 'Everything that walks, rolls or flies, and everyone you know.', a: ['general', 'rider', 'iron', 'archer', 'monk'], b: ['stampede', 'thunder'], c: 'gFarm', foes: [['sh0', 20, 0, 0.7], ['shS', 18, 0.05, 1], ['batE', 16, 0.15, 1], ['brS', 13, 0.2, 1], ['grider', 13, 0.3, 1], ['lanE', 8, 0.35, 1], ['drumE', 3, 0.4, 0.85], ['oniS', 8, 0.5, 1], ['ten', 6, 0.6, 1], ['tGen', 1, 0.85, 0.9]] }
];
L.showOf = wave => SHOWS[L.clamp(Math.floor(wave / 5) - 1, 0, SHOWS.length - 1)];
/* They come in pulses, so that there is time to look and to choose in between */
const SHOWTIME = 100, PULSE = 8;
L.bonusCfg = function (wave) {
  const i = Math.floor(wave / 5) - 1, q = L.showOf(wave), lv = L.clamp(4 + Math.floor(i / 2), 4, 10), rnd = L.rng(777 + wave), w = Math.min(70, wave), all = [];
  for (const [id, n, from, to] of q.foes) for (let k = 0; k < n; k++) { const at = 2 + SHOWTIME * (from + (to - from) * (k + rnd()) / n); all.push({ t: Math.floor(at / PULSE) * PULSE + 1.5 + rnd() * 3.4, id }); } all.sort((a, b) => a.t - b.t);
  /* riders of one pulse come three in a row */ { let p = -1, k = 0, t0 = 0; for (const e of all) if (D.EN[e.id].horse && D.EN[e.id].pts < 20) { const q = Math.floor((e.t - 1.4) / PULSE); if (q !== p) { p = q; k = 0; t0 = e.t; } e.t = t0 + Math.floor(k / 3) * 2.1 + k % 3 * TRIO; k++; } } all.sort((a, b) => a.t - b.t);
  return {
    mode: 'classic', wave: w, lv: 1, bonus: true, title: q.name, hero: { hp: 999, sword: 0, bow: 0, swordLv: 1, bowLv: 1 }, lead: 2, gate: 10000, archers: 21, archersLv: 6, bell: 30,
    allies: q.a.map(id => ({ id, lv: Math.min(lv, D.AL.classic[id].hp.length) })), abil: q.b.map(id => ({ id, lv: Math.min(lv, 6) })), charm: q.c, own: q.own, cons: {}, dbl: L.save.dbl, script: all, seed: 5000 + wave, bonusAt: wave
  };
};

/* how much of the winner's reward a battle has earned so far, from 0 to 1 */
L.progress = b => L.clamp(b.killed / Math.max(1, b.total), 0, 1);
/* Pays out after a battle. Returns what to show on the results screen. A battle that was not won (lost or given up) pays the part of the reward that matches how far it got, and everything picked up in it is gone. */
L.settle = function (b) {
  const s = L.save, c = b.cfg, side = s[c.mode], won = b.state === 'over' || b.state === 'won', got = won ? b.got : { coins: 0, gems: 0, balls: 0, presents: [] }, out = { won, bonus: c.bonus, wave: c.wave, mode: c.mode, coins: got.coins, gems: got.gems, balls: got.balls, presents: [], extra: [], opened: [] };
  s.coins += got.coins; s.gems += got.gems; s.balls += got.balls;
  if (!won) { out.lost = b.got; out.part = L.progress(b); out.reward = Math.round(b.prize * out.part) * (c.dbl ? 2 : 1); s.coins += out.reward; }
  if (!c.bonus) { for (const k of D.CONSLIST) s.cons[k] = Math.max(0, s.cons[k] - b.used[k]); }
  /* presents */
  for (const col of got.presents) {
    const rank = { red: 0, blue: 1, gold: 2 }[col], find = Object.keys(D.AL[c.mode]).filter(id => { const f = D.AL[c.mode][id].find; return f && { red: 0, blue: 1, gold: 2 }[f] <= rank && !side.found[id]; });
    if (find.length && Math.random() < D.FIND[col]) { const id = L.pick(find); side.found[id] = 1; out.presents.push({ col, get: [['find:' + id, 1]] }); continue; }
    let g = Object.assign({}, L.pick(D.PRESENT[col]));
    if (g.coins) g.coins = Math.round(g.coins * D.waveCoins(c.mode, c.wave, 1) * 0.35 / 10) * 10;
    if (c.mode === 'rising') for (const k in g) if (D.CH[k] && D.CH[k].mode === 'classic') { g = { gOni: 1 }; break; }
    out.presents.push({ col, get: L.give(g, c.mode) });
  }
  if (!c.bonus) { if (won) side.lost = null; else if (b.state === 'down') side.lost = { w: c.wave, n: (side.lost && side.lost.w === c.wave ? side.lost.n : 0) + 1 }; }
  if (won) {
    out.reward = Math.round(b.prize) * (c.dbl ? 2 : 1); s.coins += out.reward;
    if (c.bonus) { side.bonus[c.bonusAt] = 1; s.packs++; out.extra.push(['packs', 1]); s.balls += 40; out.extra.push(['balls', 40]); }
    else {
      const balls = D.WINBALLS(c.wave), gems = D.WINGEMS(c.wave); s.balls += balls; s.gems += gems; out.rewardBalls = balls; out.rewardGems = gems;
      const first = c.wave === side.wave;
      if (first) {
        const m = D.MILESTONE[c.mode][c.wave]; if (m) { s.gems += m; out.extra.push(['gems', m]); }
        const prize = D.PRIZE[c.mode][c.wave]; if (prize) out.extra.push(...L.give(Object.assign({}, prize), c.mode));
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
  const t = b.stat; out.best = b.hero.best; out.sweet = t.sweet; out.parry = t.parry; out.caps = t.caps;
  if (t.swordK) L.bump('sword250', t.swordK); if (t.cutK && c.mode === 'classic') L.bump('cut100', t.cutK); if (t.lan) L.bump('lan50', t.lan); if (t.oni) L.bump('oni50', t.oni);
  if (t.spider) L.bump('spider'); if (t.shogun) L.bump('shogun'); if (t.armedF) L.bump('smith25', t.armedF); if (t.armedA) L.bump('gun25', t.armedA);
  if (b.used.revives) L.bump('revive');
  if (c.mode === 'classic' && !c.bonus) { const ca = s.st.callIds = s.st.callIds || {}; for (const id in t.calledIds) ca[id] = 1; if (Object.keys(D.AL.classic).every(id => ca[id])) L.bump('all'); }
  if (s.coins >= 15000) L.bump('coins15');
  L.store(true);
  return out;
};
})(typeof window !== 'undefined' ? window : globalThis);
