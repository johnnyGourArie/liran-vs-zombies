/* The interface toolkit: touch and keys, scrolling, panels, buttons, price tags, pop-ups, and the battle HUD.
   Screens redraw every frame and say which areas can be pressed while they draw. */
(function (G) {
'use strict';
const L = G.LVZ, D = L.D, A = L.A, INK = A.INK, PI = Math.PI, T = A.text, clamp = L.clamp;
const C = { paper: '#f6e4b8', paper2: '#dfbf83', text: '#3c1d14', soft: '#7a5236', red: '#b22b31', wine: '#6a1220', blue: '#2c69cf', navy: '#182a5c', gold: '#ffc93f', green: '#4fae2f', grey: '#8a8490' };
const ui = L.ui = { w: 1280, h: 720, t: 0, hits: [], ptr: new Map(), mods: [], toasts: [], scrolls: {}, C, keys: {}, hot: null, pressT: {}, fade: 0 };

/* ---------- pressing ---------- */
ui.begin = () => { ui.hits = []; };
ui.hit = (id, x, y, w, h, fn, o) => { ui.hits.push(Object.assign({ id, x, y, w, h, fn }, o)); };
ui.down = id => { for (const p of ui.ptr.values()) if (p.id === id && p.on) return true; return false; };
const find = (x, y) => { for (let i = ui.hits.length - 1; i >= 0; i--) { const q = ui.hits[i], m = q.pad || 0; if (x >= q.x - m && x <= q.x + q.w + m && y >= q.y - m && y <= q.y + q.h + m) return q; } return null; };
ui.pointer = function (type, pid, x, y) {
  if (type === 'down') {
    L.sound && L.sound.wake(); const q = find(x, y), p = { x, y, x0: x, y0: y, t: ui.t, id: q && q.id, on: true, scroll: null, drag: q && q.drag ? q : null }; ui.ptr.set(pid, p);
    const sc = ui.hits.filter(k => k.scroll && x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h).pop(); if (sc && (!q || !q.noscroll) && ui.hits.indexOf(sc) >= ui.barrier()) { p.scroll = sc.scroll; p.scroll.v = 0; p.scroll.grab = pid; p.s0 = p.scroll.x; }
    if (q && q.field) { p.field = q.field; q.field('down', pid, x, y); return; } if (q && q.hold) q.hold(true, x, y); if (p.drag) p.drag.drag(x, y, 'down'); if (q && q.fn && !q.hold) ui.pressT[q.id] = ui.t;
    if (!q && ui.onEmpty) ui.onEmpty();
  } else if (type === 'move') {
    ui.mx = x; ui.my = y; const p = ui.ptr.get(pid); if (!p) return; const px = p.x; p.x = x; p.y = y; if (p.field) { p.field('move', pid, x, y); return; }
    if (p.drag) { p.drag.drag(x, y, 'move'); return; }
    if (p.scroll) { if (Math.abs(x - p.x0) > 10) { p.on = false; p.moved = true; } if (p.moved) { p.scroll.x = p.s0 - (x - p.x0) ; p.scroll.v = p.scroll.v * 0.5 - (x - px) * 30; } }
    else if (p.id) { const q = ui.hits.find(k => k.id === p.id); const inside = q && x >= q.x - 18 && x <= q.x + q.w + 18 && y >= q.y - 18 && y <= q.y + q.h + 18; if (q && q.hold) { const n = find(x, y); if (n && n.hold && n.id !== p.id) { q.hold(false); p.id = n.id; n.hold(true, x, y); } } else p.on = inside; }
  } else {
    L.sound && L.sound.wake(); const p = ui.ptr.get(pid); if (!p) return; ui.ptr.delete(pid); if (p.field) { p.field(type === 'cancel' ? 'cancel' : 'up', pid, x, y); return; } if (p.scroll) p.scroll.grab = null; if (p.drag) { p.drag.drag(x, y, type === 'cancel' ? 'cancel' : 'up'); return; }
    const q = ui.hits.find(k => k.id === p.id); if (q && q.hold) { q.hold(false); return; } if (type === 'cancel') return;
    if (q && p.on && q.fn) { if (!q.mute) L.sound && L.sound.play(q.snd || 'tap'); q.fn(); }
  }
};
ui.barrier = () => { let n = 0; ui.hits.forEach((q, i) => { if (q.block) n = i; }); return n; };
ui.releaseAll = () => { for (const [pid, p] of ui.ptr) { if (p.field) p.field('cancel', pid, 0, 0); if (p.drag) p.drag.drag(p.x, p.y, 'cancel'); const q = ui.hits.find(k => k.id === p.id); if (q && q.hold) q.hold(false); } ui.ptr.clear(); };
ui.block = id => ui.hit(id || 'block', -400, -400, ui.w + 800, ui.h + 800, null, { block: 1 });

/* ---------- drawn pieces ---------- */
const rr = ui.rr = (c, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const grad = (c, y0, y1, cs) => { const g = c.createLinearGradient(0, y0, 0, y1); cs.forEach((q, i) => g.addColorStop(i / (cs.length - 1), q)); return g; };
const kit = n => A.piece('ui/kit', n), panels = new Map(), tiles = {};
const dusk = () => L.mode && L.mode() === 'rising';
/* repeating textures: paper, silk, wood */
function tile(c, n, s) { let t = tiles[n]; if (!t) { const p = A.piece('ui/tex', n); if (p.none) return '#8a5030'; t = tiles[n] = A.canvas(p.sw, p.sh); t.getContext('2d').drawImage(p.c, p.sx, p.sy, p.sw, p.sh, 0, 0, p.sw, p.sh); } const q = c.createPattern(t, 'repeat'); if (s && q.setTransform) q.setTransform(new DOMMatrix([s, 0, 0, s, 0, 0])); return q; }
/* a framed board: paper by default, silk for 'cloth'. 'card' is a small wooden card without a big frame */
ui.panel = function (c, x, y, w, h, kind) {
  if (kind === 'card') { c.fillStyle = 'rgba(10,4,16,.35)'; rr(c, x + 1, y + 6, w - 2, h, 14); c.fill(); A.nine(c, kit('card'), x, y, w, h, 34, 34, 0.86); return; }
  w = Math.round(w); h = Math.round(h); const z = dusk(), cloth = kind === 'cloth' || kind === 'clothh', key = (cloth ? 'c' : 'p') + (z ? 'z' : '') + w + 'x' + h; let s = panels.get(key);
  if (!s) {
    const R = Math.min(1.6, Math.max(1.1, A.RES * 0.9)), P = 34, cv = A.canvas((w + P * 2) * R, (h + P * 2) * R), k = cv.getContext('2d'); k.scale(R, R); k.translate(P, P); k.imageSmoothingQuality = 'high'; k.save(); k.shadowColor = 'rgba(0,0,0,.6)'; k.shadowBlur = 24 * R; k.shadowOffsetY = 9 * R; k.fillStyle = '#2a1410'; rr(k, -9, -9, w + 18, h + 18, 10); k.fill(); k.restore();
    k.fillStyle = tile(k, cloth ? (z ? 'silkz' : 'silk') : 'paper', cloth ? 0.72 : 1); k.fillRect(0, 0, w, h);
    /* the frame throws its shadow inwards, and paper browns towards the edges */
    const e = cloth ? 'rgba(30,2,12,' : 'rgba(92,46,14,', edge = (x0, y0, x1, y1, d, a) => { const g = k.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, e + a + ')'); g.addColorStop(1, e + '0)'); k.fillStyle = g; k.fillRect(0, 0, w, h); void d; }; edge(0, 0, 0, 34, 0, 0.62); edge(0, h, 0, h - 26, 0, 0.34); edge(0, 0, 26, 0, 0, 0.4); edge(w, 0, w - 26, 0, 0, 0.4); if (!cloth) { edge(0, h, 0, h - 120, 0, 0.13); edge(0, 0, 0, 130, 0, 0.12); } else { const g = k.createRadialGradient(w / 2, h * 0.42, h * 0.2, w / 2, h / 2, w * 0.62); g.addColorStop(0, 'rgba(255,190,140,.13)'); g.addColorStop(1, 'rgba(30,0,16,.42)'); k.fillStyle = g; k.fillRect(0, 0, w, h); }
    A.nine(k, kit(z ? 'frame.z' : 'frame'), -21, -21, w + 42, h + 42, 78, 78, Math.min(0.8, w / 190, h / 190)); s = { cv, P }; panels.set(key, s); if (panels.size > 12) panels.delete(panels.keys().next().value);
  }
  c.drawImage(s.cv, x - s.P, y - s.P, w + s.P * 2, h + s.P * 2);
};
/* the room behind the menus: the shop, with its lamps lit; violet when the dead run it */
let room = null;
ui.wall = function (c, z, dark) {
  const s = A.piece('ui/shop', 'all'); if (s.none) { c.fillStyle = '#4a2818'; c.fillRect(0, 0, ui.w, 720); return; }
  if (z) { if (!room) { room = A.canvas(s.sw * 0.8, s.sh * 0.8); const k = room.getContext('2d'); k.drawImage(s.c, s.sx, s.sy, s.sw, s.sh, 0, 0, room.width, room.height); k.globalCompositeOperation = 'color'; k.globalAlpha = 0.62; k.fillStyle = '#5a3a9a'; k.fillRect(0, 0, room.width, room.height); k.globalCompositeOperation = 'multiply'; k.globalAlpha = 0.5; k.fillStyle = '#8a78c8'; k.fillRect(0, 0, room.width, room.height); } c.drawImage(room, (ui.w - 1600) / 2, 0, 1600, 720); } else c.drawImage(s.c, s.sx, s.sy, s.sw, s.sh, (ui.w - 1600) / 2, 0, 1600, 720);
  c.save(); c.globalCompositeOperation = 'lighter'; for (const q of [[330, 160, 0], [1270, 160, 2]]) { c.globalAlpha = 0.16 + 0.035 * Math.sin(ui.t * 3.1 + q[2]) + 0.02 * Math.sin(ui.t * 11 + q[2]); A.halo(c, q[0] + (ui.w - 1600) / 2, q[1], 210, z ? '#b07aff' : '#ffb04a'); } c.restore(); if (dark) { c.fillStyle = 'rgba(18,6,20,' + dark + ')'; c.fillRect(0, 0, ui.w, 720); }
};
/* a folded silk ribbon with the title of a screen; o.c: red, purple, blue, green */
ui.banner = function (c, text, x, y, w, o) { o = o || {}; const h = o.h || 58, k = h / 60; c.save(); c.translate(x, y); A.nine(c, kit('rb.' + (o.c || 'red')), -w / 2 - 34 * k, -31 * k, w + 68 * k, 76 * k, 64, 38, k); c.fillStyle = grad(c, -30 * k, 30 * k, ['rgba(255,255,255,.12)', 'rgba(255,255,255,0)', 'rgba(20,0,20,.2)']); c.fillRect(-w / 2, -29 * k, w, 58 * k); T(c, text, 0, -1, { f: 'brush', size: o.size || 34, ol: 5, od: 3, col: '#fff6dc', max: w - 46 }); c.restore(); };
const press = id => { const d = ui.down(id), q = ui.pressT[id]; return d ? 0.94 : q !== undefined && ui.t - q < 0.22 ? 0.94 + 0.06 * L.outBack((ui.t - q) / 0.22) : 1; };
ui.press = press;
ui.btn = function (c, id, x, y, w, h, label, fn, o) {     /* x,y is the centre */
  o = o || {}; const s = press(id), pulse = o.pulse && !o.dis ? 1 + Math.sin(ui.t * 5) * 0.025 : 1; c.save(); c.translate(x, y); c.scale(s * pulse, s * pulse); const k = Math.min(1.1, h / 74);
  c.fillStyle = 'rgba(10,4,16,.42)'; rr(c, -w / 2 - 3, -h / 2 + 5, w + 6, h + 4, 20 * k); c.fill(); A.nine(c, kit('b.' + (o.dis ? 'grey' : o.col || 'blue')), -w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 30, 30, k);
  const fs = o.size || Math.min(34, h * 0.5), isz = o.icon ? (o.isz || h * 0.7) : 0; let tw = 0; if (label) { tw = Math.min(A.measure(c, label, fs, o.f || 'comic'), w - 28 - isz); } const all = tw + (isz && label ? isz + 6 : isz), lx = -all / 2; if (o.icon) A.icon(c, o.icon, lx + isz / 2, 0, isz, o.io); if (label) T(c, label, lx + (isz ? isz + 6 : 0) + tw / 2, o.sub ? -h * 0.12 : 1, { f: o.f || 'comic', size: fs, ol: 3.4, od: 2, col: o.dis ? '#ddd8e0' : '#fffbe8', max: w - 26 - isz }); if (o.sub) T(c, o.sub, lx + (isz ? isz + 6 : 0) + tw / 2, h * 0.23, { size: 17, w: 700, ol: 2.4, col: '#fff3cc', max: w - 30 }); if (ui.down(id)) { c.fillStyle = 'rgba(20,4,24,.2)'; rr(c, -w / 2, -h / 2, w, h, 16 * k); c.fill(); } c.restore();
  if (fn && !o.dis) ui.hit(id, x - w / 2, y - h / 2, w, h, fn, { pad: 5, snd: o.snd, mute: o.mute }); else ui.hit(id, x - w / 2, y - h / 2, w, h, o.nofn || null, { snd: 'no' });
};
/* a small round count on the corner of something */
ui.badge = (c, s, x, y, col) => { c.fillStyle = 'rgba(10,4,16,.4)'; c.beginPath(); c.arc(x, y + 2, 17, 0, 7); c.fill(); A.orb(c, x, y, 16, col || '#e8302a'); T(c, String(s), x, y + 1, { f: 'comic', size: 19, ol: 2.4, col: '#fff' }); };
ui.round = function (c, id, x, y, r, icon, col, fn, o) { o = o || {}; const s = press(id) * (o.pulse ? 1 + Math.sin(ui.t * 5) * 0.04 : 1); c.save(); c.translate(x, y); c.scale(s, s); A.disc(c, icon, 0, 0, r, col, o); c.restore(); if (o.label) T(c, o.label, x, y + r + 13, { size: o.ls || 20, w: 700, ol: 4, col: '#fff6dc' }); if (o.badge) ui.badge(c, o.badge, x + r * 0.74, y - r * 0.72); if (fn) ui.hit(id, x - r, y - r, r * 2, r * 2, fn, { pad: 8, snd: o.snd }); };
/* coins and gems, top right */
ui.wallet = function (c, x, y, o) {
  const s = L.save; if (ui.seenC === undefined) { ui.seenC = s.coins; ui.seenG = s.gems; } const near = (a, b) => Math.abs(b - a) < 1 ? b : a + (b - a) * 0.16; ui.seenC = near(ui.seenC, s.coins); ui.seenG = near(ui.seenG, s.gems);
  const y0 = y - 4; if (o && o.row) { ui.money(c, 'coin', ui.seenC, x, y0); ui.money(c, 'gem', ui.seenG, x - 172, y0); } else { ui.money(c, 'coin', ui.seenC, x, y0); ui.money(c, 'gem', ui.seenG, x, y0 + 40); }
};
ui.money = function (c, ic, v, x, y, o) { const s = typeof v === 'string' ? v : L.fmt(v), tw = Math.max(44, A.measure(c, s, 27, 'body', 800)); A.nine(c, kit('bar'), x - 64 - tw, y - 18, tw + 52, 36, 22, 17.6, 0.98); A.icon(c, ic, x - 21, y, 45, o); T(c, s, x - 47, y + 1.5, { al: 'right', size: 27, w: 800, ol: 2.6, col: '#fffaf0' }); };
ui.count = function (c, ic, v, x, y, w, o) { ui.money(c, ic, v, x + w, y, o); };
/* price: positive coins, negative gems. o.tag puts it on a plate */
ui.price = function (c, cost, x, y, o) { o = o || {}; const s = o.size || 28, txt = cost === null ? 'MAX' : cost === 0 ? 'FREE' : L.fmt(Math.abs(cost)), ok = cost === null || L.canPay(cost), ic = cost === null || cost === 0 ? null : cost > 0 ? 'coin' : 'gem', tw = A.measure(c, txt, s, 'body', 800), w = tw + (ic ? s * 1.3 : 0); if (o.tag) A.nine(c, kit(cost === null ? 'b.gold' : ok ? 'b.green' : 'b.grey'), x - Math.max(108, w + 34) / 2, y - 20, Math.max(108, w + 34), 41, 30, 30, 0.55); if (ic) A.icon(c, ic, x - w / 2 + s * 0.5, y, s * 1.4); T(c, txt, x - w / 2 + (ic ? s * 1.25 : 0) + tw / 2, y + 1, { size: s, w: 800, ol: o.ol === undefined ? 3.2 : o.ol, col: o.col || (cost === null ? '#fff6c0' : ok ? '#fffbe6' : '#ffc4b8') }); };
ui.stars = function () {};
/* text that breaks into lines */
const wraps = new Map();
ui.lines = function (c, s, size, w, wt) { const k = s + '|' + size + '|' + w; let q = wraps.get(k); if (q) return q; c.font = (wt || 600) + ' ' + size + 'px ' + A.FONT.body; q = []; let line = ''; for (const word of s.split(' ')) { const n = line ? line + ' ' + word : word; if (c.measureText(n).width > w && line) { q.push(line); line = word; } else line = n; } if (line) q.push(line); q = q.map(t => t.replace(/\u00a0/g, ' ')); wraps.set(k, q); if (wraps.size > 400) wraps.clear(); return q; };
ui.para = function (c, s, x, y, w, o) { o = o || {}; const size = o.size || 24, lh = o.lh || size * 1.16, q = ui.lines(c, s, size, w, o.w); q.forEach((t, i) => T(c, t, x, y + i * lh, Object.assign({ size, w: 600, col: C.text, al: 'center' }, o))); return q.length * lh; };

/* sideways scrolling strip */
ui.scroller = function (c, id, x, y, w, h, full, draw) {
  const s = ui.scrolls[id] || (ui.scrolls[id] = { x: 0, v: 0, grab: null }), max = Math.max(0, full - w); if (s.grab === null) { s.x += s.v * ui.dt; s.v *= Math.pow(0.03, ui.dt); if (s.x < 0) s.x += (0 - s.x) * Math.min(1, ui.dt * 12); if (s.x > max) s.x += (max - s.x) * Math.min(1, ui.dt * 12); } else s.v *= Math.pow(0.001, ui.dt); if (s.to !== undefined) { s.x += (clamp(s.to, 0, max) - s.x) * Math.min(1, ui.dt * 9); if (Math.abs(s.x - clamp(s.to, 0, max)) < 1 || s.grab !== null) delete s.to; }
  ui.hit(id, x, y, w, h, null, { scroll: s }); const n0 = ui.hits.length; c.save(); c.beginPath(); c.rect(x, y - 30, w, h + 60); c.clip(); draw(x - s.x, s.x); c.restore();
  for (let i = n0; i < ui.hits.length; i++) { const q = ui.hits[i]; const a = Math.max(q.x, x), b = Math.min(q.x + q.w, x + w); q.x = a; q.w = Math.max(-1, b - a); q.pad = 0; }
  const arrow = (d, X) => { c.save(); c.translate(X + Math.sin(ui.t * 4) * 3 * d, y + h / 2); c.scale(d, 1); A.put(c, kit('arrow')); c.restore(); ui.hit(id + (d > 0 ? '>' : '<'), X - 30, y + h / 2 - 50, 60, 100, () => { s.to = clamp(s.x + d * w * 0.7, 0, max); }, { noscroll: 1 }); };
  if (s.x > 8) arrow(-1, x + 4); if (s.x < max - 8) arrow(1, x + w - 4); return s;
};
/* pop-ups sit on top of the screen and swallow presses */
ui.open = m => { m.t = 0; ui.mods.push(m); return m; };
ui.close = m => { const i = m ? ui.mods.indexOf(m) : ui.mods.length - 1; if (i >= 0) ui.mods.splice(i, 1); };
ui.closeAll = () => { ui.mods.length = 0; };
ui.drawMods = function (c, dt) { for (const m of ui.mods.slice()) { m.t += dt; ui.hits.forEach(q => { q.dead = 1; }); ui.block('mod'); c.fillStyle = 'rgba(12,4,22,' + Math.min(0.66, m.t * 5) + ')'; c.fillRect(-2, -2, ui.w + 4, ui.h + 4); const s = 0.7 + 0.3 * L.outBack(m.t * 4.5), n0 = ui.hits.length; c.save(); c.translate(ui.w / 2, ui.h / 2); c.scale(s, s); c.translate(-ui.w / 2, -ui.h / 2); m.draw(c, dt, m); c.restore(); if (m.t < 0.1) for (let i = n0; i < ui.hits.length; i++) ui.hits[i].fn = null; } };
ui.ask = function (title, text, yes, no, fn, o) { o = o || {}; return ui.open({ draw(c, dt, m) { const w = 640, x = ui.w / 2, n = ui.lines(c, text, 27, w - 90).length, h = 210 + n * 32, y = ui.h / 2 - h / 2; ui.panel(c, x - w / 2, y, w, h); ui.banner(c, title, x, y + 6, 420); ui.para(c, text, x, y + 80, w - 90, { size: 27 }); if (no) ui.btn(c, 'ask-no', x - 145, y + h - 58, 230, 66, no, () => { ui.close(m); o.no && o.no(); }, { col: 'red' }); ui.btn(c, 'ask-yes', no ? x + 145 : x, y + h - 58, 230, 66, yes, () => { ui.close(m); fn && fn(); }, { col: 'green' }); } }); };
ui.toast = (text, icon, sub) => { ui.toasts.push({ text, icon, sub, t: 0 }); };
ui.drawToasts = function (c, dt) { const a = ui.toasts[0]; if (!a) return; a.t += dt; const L0 = a.sub ? 3.2 : 2, y = 158, w = Math.min(ui.w - 40, Math.max(300, A.measure(c, a.text, 30, 'comic') + 130, a.sub ? A.measure(c, a.sub, 21, 'body', 600) + 130 : 0)), x = 18 + w / 2 - (w + 60) * (1 - L.outBack(Math.min(1, a.t * 4))) - Math.max(0, a.t - L0) * 2600; c.fillStyle = 'rgba(10,4,16,.4)'; rr(c, x - w / 2 - 2, y - 32, w + 4, 78, 18); c.fill(); A.nine(c, kit('b.blue'), x - w / 2 - 4, y - 40, w + 8, 80, 30, 30, 1); if (a.icon) A.icon(c, a.icon, x - w / 2 + 46, y, 58); T(c, a.text, x + (a.icon ? 26 : 0), a.sub ? y - 13 : y, { f: 'comic', size: 30, ol: 3.4, col: '#fff6c8', max: w - 110 }); if (a.sub) T(c, a.sub, x + (a.icon ? 26 : 0), y + 16, { size: 21, w: 600, col: '#e8f0ff', max: w - 110 }); if (a.t > L0 + 0.35) ui.toasts.shift(); };

/* ---------- battle HUD ---------- */
const HUD = ui.hud = {};
/* a paper label, and a bar: colour poured into a metal frame */
HUD.tag = function (c, x, y, w, h) { c.fillStyle = 'rgba(10,4,16,.35)'; rr(c, x + 1, y + 5, w - 2, h, 10); c.fill(); A.nine(c, kit('card'), x, y, w, h, 34, 34, Math.min(0.7, h / 74)); };
const bar = (c, x, y, w, h, q, cs, seen, steel) => { const k = Math.min(1, (h + 14) / 38), e = 8.6 * k; A.nine(c, kit(steel ? 'bar.steel' : 'bar'), x - e, y - e, w + e * 2, h + e * 2, 24, 18, k); c.save(); rr(c, x, y, w, h, Math.min(h / 2, 6)); c.clip(); if (seen > q) { c.fillStyle = '#ffe9a0'; c.fillRect(x, y, w * seen, h); } if (q > 0) { c.fillStyle = grad(c, y, y + h, cs); c.fillRect(x, y, w * q, h); c.fillStyle = 'rgba(255,255,255,.34)'; c.fillRect(x, y + h * 0.12, w * q, h * 0.24); c.fillStyle = 'rgba(255,255,255,.75)'; if (q < 1) c.fillRect(x + w * q - 2, y, 2, h); } c.restore(); };
HUD.bar = bar;
ui.food = function (b) { const own = D.CONSLIST.filter(k => b.cons[k] > 0); if (!own.length) return null; if (!own.includes(ui.foodSel)) ui.foodSel = own[0]; return { k: ui.foodSel, own }; };
const LIFE = [['#ffb0a0', '#e8281e', '#7a0a14'], ['#fff0a0', '#f0a828', '#9a5a0c'], ['#c8ff8a', '#5ac02e', '#2a7a1a']];
/* a round button that turns see-through while it is not ready; the shade on it drains as it fills up */
const slot = (c, id, X, Y, R, ready, p, pop, face) => { const s = press(id) * (pop ? 1 + pop * 0.45 : 1); c.save(); c.translate(X, Y); c.scale(s, s); if (ready) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.34 + 0.1 * Math.sin(ui.t * 4 + X); A.halo(c, 0, 0, R * 1.5, '#ffd86a'); c.restore(); } face(R); if (!ready) { c.save(); c.beginPath(); c.arc(0, 0, R * 0.98, 0, 7); c.clip(); c.fillStyle = 'rgba(16,6,26,.34)'; c.fillRect(-R - 2, -R - 2, R * 2 + 4, R * 2 + 4); const a0 = -PI / 2 + PI * 2 * clamp(p, 0, 1); c.fillStyle = 'rgba(16,6,26,.5)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R + 2, a0, PI * 1.5); c.fill(); if (p > 0.01 && p < 1) { c.strokeStyle = 'rgba(255,240,190,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a0) * R, Math.sin(a0) * R); c.stroke(); } c.restore(); } c.restore(); };
/* a pennant on a pole. red: the last one, down: beaten, so it lies on its side */
HUD.flag = (c, x, y, k, red, down, wv) => { c.save(); c.translate(x, y); c.rotate(down ? 1.05 : 0); c.scale(k, k); c.lineJoin = 'round'; c.lineCap = 'round'; const P = () => { c.beginPath(); c.moveTo(0, -30); c.quadraticCurveTo(9, -33 + wv, 21, -23 + wv); c.quadraticCurveTo(9, -20 - wv * 0.4, 0, -13); c.closePath(); }; c.strokeStyle = INK; c.lineWidth = 6.5; P(); c.stroke(); c.beginPath(); c.moveTo(0, 15); c.lineTo(0, -31); c.stroke(); c.strokeStyle = down ? '#8a7a80' : '#ffe0a0'; c.lineWidth = 2.6; c.stroke(); c.fillStyle = down ? '#7a6c74' : red ? '#ff3a1a' : '#ff8a1a'; P(); c.fill(); c.restore(); };
HUD.draw = function (c, v, dt, act) {
  const b = v.b, w = ui.w, h = b.hero, z = b.mode === 'rising', t = ui.t, S = L.save, ring = z ? 'bone' : '';
  /* the edges darken a little so the controls stand out from the scene */
  { const e = edges(); c.drawImage(e, 0, 0, 4, 28, 0, 0, w, 112); c.drawImage(e, 0, 120, 4, 60, 0, 480, w, 240); }
  /* pause, and how much of the wave is beaten */
  ui.round(c, 'pause', 52, 50, 36, 'pause', '#c0322e', act.pause, { snd: 'tap', ring });
  const q0 = clamp(b.killed / b.total, 0, 1), px0 = 162, bw0 = Math.min(270, w / 2 - 280); bar(c, px0 + 16, 34, bw0, 24, q0, ['#ff9a7a', '#dc2e2a', '#7a0e1a'], 0);
  /* a flag for every big attack: it waves while the attack is on and lies down once it is beaten */
  for (const m of b.marks || []) { const on = b.raid === m; if (on) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6; A.halo(c, px0 + 22 + bw0 * m.f, 25, 40, '#ff5a2a'); c.restore(); } HUD.flag(c, px0 + 16 + bw0 * m.f, 37, on ? 1.35 + Math.sin(t * 9) * 0.1 : m.last || m.k === 'boss' ? 1.12 : 0.95, m.last || m.k === 'boss', m.done, Math.sin(t * (on ? 11 : 3) + m.f * 40) * (on ? 3 : 1.4)); }
  T(c, Math.round(q0 * 100) + '%', px0 + 16 + bw0 / 2, 47.5, { size: 25, w: 800, ol: 3.6, col: '#fffaf0' }); A.icon(c, z ? 'human' : 'zombie', px0 - 4, 46, 78);
  /* whoever leads them right now, with all of their health */
  { let u = null; for (const o of b.units) if (o.team === 1 && o.alive && (o.boss || o.cap) && (!u || (o.boss ? 1 : 0) > (u.boss ? 1 : 0) || (!!o.boss === !!u.boss && o.mhp > u.mhp))) u = o; const f = ui.foe = ui.foe || { k: 0 }; if (u) { if (f.uid !== u.uid) { f.uid = u.uid; f.s = 1; } f.name = u.name; f.q = clamp(u.hp / u.mhp, 0, 1); f.boss = u.boss; f.tr = u.elite; } else f.q = 0; f.k = clamp(f.k + (u ? dt * 4 : -dt * 1.6), 0, 1); f.s = Math.max(f.q, (f.s || 0) - dt * 0.45); /* it makes room as soon as the gate shows its own bar */ f.d = clamp((f.d || 0) + (b.gate.hp < b.gate.mhp - 0.5 ? dt * 5 : -dt * 5), 0, 1); if (f.k > 0 && f.name) { const W4 = Math.min(480, w * 0.34), X = w / 2 - W4 / 2, Y = 128 + 24 * f.d; c.save(); c.globalAlpha = f.k; bar(c, X, Y, W4, 17, f.q, f.boss ? ['#ffb0ff', '#c02ae0', '#5a0a7a'] : ['#ffc08a', '#f05a1a', '#8a1a06'], f.s); T(c, (f.boss ? '' : 'CAPTAIN ') + f.name.toUpperCase(), w / 2, Y - 13, { f: 'comic', size: 28, ol: 4, col: f.boss ? '#ffc8ff' : '#ffe0a0', max: W4 }); c.restore(); } }
  /* health: three parts, green, then gold, then red */
  const hx = Math.round(w / 2) + 6, hy = 54, gx = Math.max(w / 2, px0 + bw0 + 268), wob = v.vig > 0.2 ? Math.sin(t * 70) * 3 : 0; if (!h.ghost) {
    const q = clamp(h.hp / h.mhp, 0, 1), sn = clamp(v.hpSeen / h.mhp, 0, 1), cs = LIFE[q > 2 / 3 ? 2 : q > 1 / 3 ? 1 : 0], x0 = hx + 40 + wob, W3 = 236; bar(c, x0, hy - 12, W3, 25, q, cs, sn); c.fillStyle = 'rgba(30,8,20,.75)'; for (const i of [1, 2]) c.fillRect(x0 + W3 * i / 3 - 1.5, hy - 12, 3, 25);
    A.portrait(c, z ? 'heroZ' : 'hero', hx + wob, hy, 49, { opt: v.heroOpt, ring });
  } else T(c, 'Ghost hero: collect the loot!', gx, hy, { f: 'comic', size: 32, ol: 4, col: '#c8f4ff' });
  if (b.cfg.charm) { c.save(); c.translate(h.ghost ? gx - 212 : hx - 76, h.ghost ? hy - 22 : hy + 4); c.rotate(-0.12 + Math.sin(t * 2) * 0.07); A.icon(c, b.cfg.charm, 0, 26, 66); c.restore(); }
  /* the gate shows its health once something has hit it */
  const g = b.gate; if (g.hp < g.mhp - 0.5) { const gq = clamp(g.hp / g.mhp, 0, 1); bar(c, hx + 90, hy + 36, 170, 11, gq, gq < 0.35 ? ['#ffb0a0', '#e8281e'] : z ? ['#e0ff9a', '#5ac02e'] : ['#c8f8ff', '#2a9ae0'], 0, 1); A.icon(c, 'gate', hx + 70, hy + 41, 42, { z }); }
  /* everything you own, counting what this battle has dropped */
  ui.money(c, 'coin', S.coins + b.got.coins, w - 12, 28); ui.money(c, 'gem', S.gems + b.got.gems, w - 12, 68);
  const f = ui.food(b); if (f && !b.cfg.bonus) { const at = f.own.indexOf(f.k), X = w - 100, Y = 136; ui.round(c, 'eat', X, Y, 40, f.k, f.k === 'rice' || f.k === 'feast' ? '#3a7a4a' : '#3a7ac0', act.eat, { z, snd: 'none', ring }); HUD.num(c, b.cons[f.k], X + 32, Y + 30); for (const d of [-1, 1]) if (f.own[at + d]) { HUD.arrow(c, X + d * 66, Y, d); ui.hit(d < 0 ? 'f<' : 'f>', X + d * 68 - 28, Y - 40, 60, 80, () => { ui.foodSel = f.own[at + d]; }); } }
  /* leadership */
  const l = b.lead, LD = D.LEAD, cost = LD.cost[l.lv - 1], up = l.lv < 4 && l.pts >= cost - 0.01, ly = 540, by = 556, bx = 128, bw = 250, top = LD.cap[3], px = v2 => bx + bw * v2 / top;
  { const k = 1, e = 8.6; A.nine(c, kit('bar'), bx - 20, by - 10 - e, bw + 20 + e, 20 + e * 2, 24, 18, k); const x1 = px(LD.cap[l.lv - 1]), xp = px(l.pts); c.save(); rr(c, bx, by - 10, bw, 20, 5); c.clip(); c.fillStyle = grad(c, by - 10, by + 10, z ? ['#ffd0e4', '#f07aa0', '#a82a5a'] : ['#fff0a0', '#ffc02e', '#c8740e']); c.fillRect(bx, by - 10, Math.max(0, xp - bx), 20); c.fillStyle = 'rgba(255,255,255,.34)'; c.fillRect(bx, by - 8, Math.max(0, xp - bx), 5); if (l.lv < 4) { c.fillStyle = 'rgba(120,112,130,.85)'; c.fillRect(x1, by - 10, bx + bw - x1, 20); c.fillStyle = 'rgba(255,255,255,.14)'; for (let i = x1 - 20; i < bx + bw; i += 13) { c.beginPath(); c.moveTo(i, by + 10); c.lineTo(i + 6, by + 10); c.lineTo(i + 18, by - 10); c.lineTo(i + 12, by - 10); c.fill(); } } c.restore(); c.fillStyle = 'rgba(30,8,20,.8)'; for (let i = l.lv; i < 4; i++) c.fillRect(px(LD.cap[i - 1]) - 1.5, by - 10, 3, 20); }
  /* enough points for the next level: a red plate drops in above the bar and stays until it is used */
  { HUD.up = clamp((HUD.up || 0) + (up ? dt * 3.4 : -dt * 6), 0, 1); if (HUD.up > 0) { const k = up ? L.outBack(HUD.up) : HUD.up, X = bx + 148, Y = by - 66 - (1 - k) * 120, s = press('leadp') * (1 + (HUD.up === 1 ? Math.sin(t * 6) * 0.025 : 0)); c.save(); c.globalAlpha = Math.min(1, HUD.up * 3); c.translate(X, Y); c.rotate(-0.035); c.scale(s, s); c.fillStyle = 'rgba(10,4,16,.42)'; rr(c, -96, -20, 192, 48, 14); c.fill(); A.nine(c, kit(z ? 'b.purple' : 'b.red'), -98, -26, 196, 52, 30, 30, 0.7); T(c, z ? 'MORE BRAINS!' : 'LEVEL UP!', 0, 1, { f: 'comic', size: 31, ol: 3.6, od: 2, col: '#fff2b0', max: 172 }); c.restore(); if (up) ui.hit('leadp', X - 98, Y - 28, 196, 56, act.lead, { snd: 'none' }); } }
  if (l.lv < 4) { const X = px(cost), k = up ? 2 + Math.abs(Math.sin(t * 7)) * 5 : 0; for (const d of [-1, 1]) { c.save(); c.translate(X, by + d * (20 + k)); c.scale(1, d); c.beginPath(); c.moveTo(0, -3); c.lineTo(11, 14); c.lineTo(-11, 14); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.fillStyle = up ? '#ffd83a' : '#e8402e'; c.fill(); c.restore(); } }
  const pop = v.pop.lead ? 1 + v.pop.lead * 0.5 : up ? 1 + Math.abs(Math.sin(t * 5)) * 0.06 : 1; c.save(); c.translate(76, ly); c.scale(pop, pop); if (up) { c.save(); c.globalCompositeOperation = 'lighter'; A.halo(c, 0, 0, 100, '#ffd84a'); c.restore(); } A.orb(c, 0, 0, 58, z ? '#c84a80' : '#2f62c0', { ring: z ? 'purple' : 'red' }); A.icon(c, z ? 'brain' : 'flag', -22, -6, 66); T(c, 'LVL ' + l.lv, 17, -19, { f: 'comic', size: 23, ol: 3, col: '#ffe88a' }); T(c, Math.floor(l.pts), 17, 13, { f: 'comic', size: 42, ol: 4, od: 2, col: '#fff' }); c.restore(); ui.hit('lead', 6, ly - 58, bx + bw, 100, act.lead, { snd: 'none' });
  /* allies on the left, abilities on the right, all in one row */
  const R = 47, y2 = 656, sp = Math.min(138, (w - 390) / Math.max(4, b.allies.length));
  b.allies.forEach((a, i) => { const X = 76 + i * sp, can = b.canCall(i), out = b.isOut(i); slot(c, 'al' + i, X, y2, R, can, out ? 0 : Math.min(l.pts / a.def.lead, 1 - a.cdT / D.waitOf(a.def)), v.pop['al' + i], r => A.portrait(c, a.id, 0, 0, r, { ring: can ? ring : 'steel' })); if (out) T(c, 'OUT', X, y2 + 2, { f: 'comic', size: 30, ol: 4, col: '#fff', rot: -0.2 }); HUD.num(c, a.def.lead, X + 35, y2 + 35, can ? '#ffe45a' : '#e8c8b8', z ? 'brain' : 'flag'); ui.hit('al' + i, X - R, y2 - R, R * 2, R * 2, () => act.call(i), { pad: 8, snd: 'none' }); });
  b.abil.forEach((a, i) => { const X = w - 78 - (b.abil.length - 1 - i) * 134, r = 53, ready = b.canUse(i); slot(c, 'ab' + i, X, y2 - 4, r, ready, 1 - a.cdT / a.def.cd, v.pop['ab' + a.id], q => A.disc(c, a.id, 0, 0, q, A.ABCOL[a.id], { ring: ready ? ring : 'steel' })); if (!ready && a.cdT > 0.5) T(c, String(Math.ceil(a.cdT)), X, y2 - 2, { f: 'comic', size: 40, ol: 5, col: '#fff' }); ui.hit('ab' + i, X - r, y2 - 2 - r, r * 2, r * 2, () => act.use(i), { pad: 9, snd: 'none' }); });
  if (v.gateMsg > 0 && b.state === 'fight' && !v.say.length) { const p = 0.6 + 0.4 * Math.sin(t * 12); c.globalAlpha = p; T(c, z ? 'YOUR GRAVE GATE IS UNDER ATTACK!' : 'THE GATE IS UNDER ATTACK!', w / 2, ui.foe && ui.foe.k > 0 ? 176 + 24 * (ui.foe.d || 0) : 152, { f: 'comic', size: 38, ol: 5, col: '#fff', g: ['#ffe0a0', '#ff4a2a'] }); c.globalAlpha = 1; }
  /* big slanted announcements */
  for (const q of v.say) { const p = q.t, inn = L.outBack(Math.min(1, p * 4)), out = Math.max(0, p - q.l + 0.3) / 0.3, X = v.three && q.c ? w * 0.71 : w / 2, cs = q.boss || q.kind === 'raid' ? ['#ffe0a0', '#ff5a2a', '#a80a14'] : q.kind === 'good' ? ['#f4ffd0', '#8ae04a', '#2a9a3a'] : z ? ['#f0d8ff', '#b06aff', '#4a1a8a'] : ['#fff8c0', '#ffc22e', '#f0761a']; c.save(); c.globalAlpha = 1 - out; c.translate(X, q.k < 1 ? (v.three ? 178 : 196) : v.three && q.c ? 262 : 238); c.scale(q.k, q.k); c.rotate(-0.03); if (q.a) T(c, q.a.toUpperCase(), -24 - (1 - inn) * 700, q.b ? -36 : 0, { f: 'comic', size: q.b ? 76 : 108, ol: 9, od: 6, g: cs, skew: -0.2 }); if (q.b) T(c, q.b.toUpperCase(), 10 + (1 - inn) * 700, 48, { f: 'comic', size: 104, ol: 11, od: 7, g: cs, skew: -0.2 }); if (q.c && p > 0.35) T(c, q.c, 0, 148, { f: 'brush', size: 54, ol: 6, od: 3, col: '#ffffff', sc: L.outBack((p - 0.35) * 5) }); c.restore(); }
};
let edge = null; function edges() { if (edge) return edge; edge = A.canvas(4, 180); const k = edge.getContext('2d'), g = k.createLinearGradient(0, 0, 0, 180); g.addColorStop(0, 'rgba(14,4,26,.5)'); g.addColorStop(0.16, 'rgba(14,4,26,0)'); g.addColorStop(0.66, 'rgba(14,4,26,0)'); g.addColorStop(1, 'rgba(14,4,26,.55)'); k.fillStyle = g; k.fillRect(0, 0, 4, 180); return edge; }
/* a small number on a metal plate, with a picture in front of it if asked */
HUD.num = (c, s, x, y, col, ic) => { s = String(s); const tw = A.measure(c, s, 21, 'body', 800), w = Math.max(38, tw + 20 + (ic ? 16 : 0)); A.nine(c, kit('plate'), x - w / 2, y - 14.5, w, 29, 14, 14, 0.94); if (ic) A.icon(c, ic, x - w / 2 + 12, y - 2, 27); T(c, s, x + (ic ? 7 : 0), y + 1.5, { size: 21, w: 800, col: col || '#fff2c8' }); };
HUD.arrow = (c, x, y, d) => { const s = kit('arrow'); c.save(); c.translate(x, y); c.scale(d * 0.62, 0.62); A.put(c, s); c.restore(); };
})(window);
