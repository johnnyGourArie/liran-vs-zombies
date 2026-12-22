/* Loads the painted pictures in art/ and hands out pieces of them.
   Every picture belongs to a group (u: characters, s: stages, ui: interface) and art/list.js says where each piece sits in it. */
(function (G) {
'use strict';
const L = G.LVZ, A = L.A = L.A || {}, LIST = G.LVZ_ART || {};
const pics = new Map(), NONE = { c: null, sx: 0, sy: 0, sw: 0, sh: 0, ox: 0, oy: 0, w: 0, h: 0, none: 1 };
const info = key => { const i = key.indexOf('/'), g = LIST[key.slice(0, i)]; return g && g[key.slice(i + 1)]; };
A.artNames = g => Object.keys(LIST[g] || {});

/* A plain <img> may be unpacked again on every frame, which is slow for pictures this large. So each one is turned into something ready to draw:
   the cast into a canvas, smaller on phones where it is shown smaller; everything else into a bitmap that can be thrown away at once. */
A.ARTRES = 3;
function shrink(P, k) { const c = document.createElement('canvas'); c.width = Math.ceil(P.i.w * k); c.height = Math.ceil(P.i.h * k); const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(P.img, 0, 0, P.i.w * k, P.i.h * k); return c; }
async function settle(P) {
  P.k = 1; if (P.key[0] === 'u' && P.key[1] === '/') { const k = Math.min(1, A.ARTRES / (P.i.r || 3)); P.k = k > 0.85 ? 1 : k; P.src = shrink(P, P.k); P.img = null; return; }
  /* a stage is cut up: of the whole lane only the part in view then has to be in the graphics memory */
  if (G.createImageBitmap && P.key[0] === 's') try { const b = {}; for (const n in P.i.p) { const q = P.i.p[n]; b[n] = await createImageBitmap(P.img, q[0], q[1], q[2], q[3]); } P.bits = b; P.img = null; return; } catch (e) { P.bits = null; }
  if (G.createImageBitmap) try { P.src = await createImageBitmap(P.img); P.img = null; return; } catch (e) { /* older browsers: fall through */ } P.src = shrink(P, 1); P.img = null;
}
function get(key) {
  let P = pics.get(key); if (P) { P.used = ++tick; return P; } const i = info(key); if (!i) return null;
  P = { key, i, st: 0, parts: {}, used: ++tick }; pics.set(key, P);
  P.wait = new Promise(done => { let tries = 0; const go = () => { const m = new Image(); m.decoding = 'async'; const ok = async () => { P.img = m; try { await settle(P); } catch (e) { P.k = 1; P.src = m; } P.st = 1; if (P.gone) drop(P); done(true); }; m.onload = ok; m.onerror = () => { if (++tries < 3) setTimeout(go, 400 * tries); else { P.st = -1; done(false); } }; m.src = 'art/' + key + '.webp' + (tries ? '?r=' + tries : ''); }; go(); });
  return P;
}
const drop = P => { P.gone = 1; for (const b of [P.src].concat(Object.values(P.bits || {}))) if (b && b.close) b.close(); P.src = P.img = P.bits = null; };
let tick = 0;
A.artReady = key => { const P = pics.get(key); return !!P && P.st !== 0 || !info(key); };
/* asks for pictures; resolves when all of them are here (or have failed for good) */
A.need = function (keys, step) { const list = [...new Set(keys)].filter(k => info(k)); let n = 0; return Promise.all(list.map(k => get(k).wait.then(() => { n++; step && step(n / list.length); }))); };
/* one piece. Until its picture has arrived this is an empty piece that draws nothing */
A.piece = function (key, name) {
  const P = get(key); if (!P) return NONE; let s = P.parts[name]; if (s) return s; const q = P.i.p[name]; if (!q || P.st !== 1) return NONE; const k = P.k;
  if (P.bits) return P.parts[name] = { c: P.bits[name], sx: 0, sy: 0, sw: q[2], sh: q[3], ox: q[4], oy: q[5], w: q[6], h: q[7] };
  return P.parts[name] = { c: P.src, sx: q[0] * k, sy: q[1] * k, sw: q[2] * k, sh: q[3] * k, ox: q[4], oy: q[5], w: q[6], h: q[7] };
};
A.hasPiece = (key, name) => { const i = info(key); return !!(i && i.p[name]); };
/* stages are big: only the last few stay in memory */
A.forget = function (group, keep) { const l = [...pics.values()].filter(P => P.key.startsWith(group + '/') && P.st).sort((a, b) => b.used - a.used); for (const P of l.slice(keep)) { pics.delete(P.key); drop(P); } };
/* lets go of every picture whose name starts like this */
A.free = function (start) { for (const P of [...pics.values()]) if (P.key.startsWith(start) && P.st) { pics.delete(P.key); drop(P); } };
/* fetches the rest quietly, a few at a time, while the player is on the first screens */
A.fetchRest = function (keys) { const q = keys.filter(k => info(k) && !pics.has(k)); const next = () => { const k = q.shift(); if (k) get(k).wait.then(next); }; for (let i = 0; i < 3; i++) next(); };
A.waiting = () => [...pics.values()].filter(P => P.st === 0).length;
})(window);
