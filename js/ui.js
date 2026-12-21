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
    if (q && q.hold) q.hold(true, x, y); if (p.drag) p.drag.drag(x, y, 'down'); if (q && q.fn && !q.hold) ui.pressT[q.id] = ui.t;
    if (!q && ui.onEmpty) ui.onEmpty();
  } else if (type === 'move') {
    ui.mx = x; ui.my = y; const p = ui.ptr.get(pid); if (!p) return; const px = p.x; p.x = x; p.y = y;
    if (p.drag) { p.drag.drag(x, y, 'move'); return; }
    if (p.scroll) { if (Math.abs(x - p.x0) > 10) { p.on = false; p.moved = true; } if (p.moved) { p.scroll.x = p.s0 - (x - p.x0) ; p.scroll.v = p.scroll.v * 0.5 - (x - px) * 30; } }
    else if (p.id) { const q = ui.hits.find(k => k.id === p.id); const inside = q && x >= q.x - 18 && x <= q.x + q.w + 18 && y >= q.y - 18 && y <= q.y + q.h + 18; if (q && q.hold) { const n = find(x, y); if (n && n.hold && n.id !== p.id) { q.hold(false); p.id = n.id; n.hold(true, x, y); } } else p.on = inside; }
  } else {
    L.sound && L.sound.wake(); const p = ui.ptr.get(pid); if (!p) return; ui.ptr.delete(pid); if (p.scroll) p.scroll.grab = null; if (p.drag) { p.drag.drag(x, y, 'up'); return; }
    const q = ui.hits.find(k => k.id === p.id); if (q && q.hold) { q.hold(false); return; } if (type === 'cancel') return;
    if (q && p.on && q.fn) { if (!q.mute) L.sound && L.sound.play(q.snd || 'tap'); q.fn(); }
  }
};
ui.barrier = () => { let n = 0; ui.hits.forEach((q, i) => { if (q.block) n = i; }); return n; };
ui.releaseAll = () => { for (const p of ui.ptr.values()) { const q = ui.hits.find(k => k.id === p.id); if (q && q.hold) q.hold(false); } ui.ptr.clear(); };
ui.block = id => ui.hit(id || 'block', -400, -400, ui.w + 800, ui.h + 800, null, { block: 1 });

/* ---------- drawn pieces ---------- */
const rr = ui.rr = (c, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const grad = (c, y0, y1, cs) => { const g = c.createLinearGradient(0, y0, 0, y1); cs.forEach((q, i) => g.addColorStop(i / (cs.length - 1), q)); return g; };
const panels = new Map();
/* a hanging scroll: cloth behind, paper in front, wooden rollers at the ends */
ui.panel = function (c, x, y, w, h, kind) {
  if (kind === 'cloth' || kind === 'clothh') return cloth(c, x, y, w, h, kind === 'clothh');
  w = Math.round(w); h = Math.round(h); const key = (kind || 'v') + w + 'x' + h; let s = panels.get(key);
  if (!s) {
    const R = Math.min(1.5, Math.max(1.1, A.RES * 0.85)), cv = A.canvas((w + 80) * R, (h + 80) * R), k = cv.getContext('2d'), p = new A.Pen(k), r = L.rng(w * 7 + h); k.scale(R, R); k.translate(40, 40);
    k.save(); k.shadowColor = 'rgba(0,0,0,.55)'; k.shadowBlur = 26; k.shadowOffsetY = 10; k.fillStyle = INK; rr(k, -8, 4, w + 16, h - 8, 8); k.fill(); k.restore();
    const flat = kind === 'card'; if (!flat) { k.fillStyle = INK; k.fillRect(-10, 6, w + 20, h - 12); k.fillStyle = grad(k, 0, h, ['#c93a3f', C.red, C.wine]); k.fillRect(-7, 9, w + 14, h - 18); k.strokeStyle = C.gold; k.lineWidth = 2; k.strokeRect(-2, 13, w + 4, h - 26); }
    const e = flat ? 0 : 9, q = new Path2D(), n = 46, jag = a => (r() - 0.5) * a; q.moveTo(e, e + 4); for (let i = 1; i <= n; i++) q.lineTo(e + (w - e * 2) * i / n, e + 5 + jag(5)); for (let i = 1; i <= n / 2; i++) q.lineTo(w - e + jag(4), e + (h - e * 2) * i / (n / 2)); for (let i = 1; i <= n; i++) q.lineTo(w - e - (w - e * 2) * i / n, h - e - 4 + jag(5)); for (let i = 1; i < n / 2; i++) q.lineTo(e + jag(4), h - e - (h - e * 2) * i / (n / 2)); q.closePath();
    k.strokeStyle = INK; k.lineWidth = flat ? 5 : 3; k.lineJoin = 'round'; k.stroke(q); k.fillStyle = grad(k, 0, h, ['#fdf0cd', C.paper, '#e9cd95', C.paper2]); k.fill(q); k.save(); k.clip(q);
    for (let i = 0; i < w * h / 900; i++) { k.strokeStyle = r() < 0.5 ? 'rgba(140,90,40,' + r() * 0.11 + ')' : 'rgba(255,255,240,' + r() * 0.22 + ')'; k.lineWidth = 0.8 + r(); k.beginPath(); const X = r() * w, Y = r() * h; k.moveTo(X, Y); k.lineTo(X + 8 + r() * 26, Y + jag(4)); k.stroke(); }
    for (let i = 0; i < 7; i++) { const X = r() * w, Y = r() * h, g = k.createRadialGradient(X, Y, 2, X, Y, 60 + r() * 120); g.addColorStop(0, 'rgba(150,95,40,.09)'); g.addColorStop(1, 'rgba(150,95,40,0)'); k.fillStyle = g; k.fillRect(0, 0, w, h); }
    k.strokeStyle = 'rgba(110,60,20,.4)'; k.lineWidth = 16; k.filter = 'none'; k.globalAlpha = 0.5; k.stroke(q); k.globalAlpha = 1; k.restore();
    if (!flat) { if (kind === 'h') for (const X of [-16, w + 16]) { p.range(0, h); p.bar('M' + X + ',-6 L' + X + ',' + (h + 6), '#8a4a26', 16, 3.4); p.l('M' + (X - 4) + ',0 L' + (X - 4) + ',' + h, 'rgba(255,220,170,.45)', 3); for (const Y of [-10, h + 10]) { p.range(Y - 12, Y + 12); p.o(X, Y, 12, 11, C.gold, { sh: 0.5 }); } } else for (const Y of [-4, h + 4]) { p.range(Y - 10, Y + 10); p.bar('M-22,' + Y + ' L' + (w + 22) + ',' + Y, '#8a4a26', 16, 3.4); p.l('M-16,' + (Y - 4) + ' L' + (w + 16) + ',' + (Y - 4), 'rgba(255,220,170,.45)', 3); for (const X of [-28, w + 28]) p.o(X, Y, 11, 12, C.gold, { sh: 0.5 }); } }
    s = { cv, R }; panels.set(key, s); if (panels.size > 12) panels.delete(panels.keys().next().value);
  }
  c.drawImage(s.cv, x - 40, y - 40, w + 80, h + 80);
};
/* a scroll of red cloth: woven, gold-stitched, on lacquered rods */
function cloth(c, x, y, w, h, side) {
  w = Math.round(w); h = Math.round(h); const key = 'cloth' + side + w + 'x' + h; let s = panels.get(key);
  if (!s) {
    const R = Math.min(1.5, Math.max(1.1, A.RES * 0.85)), cv = A.canvas((w + 80) * R, (h + 80) * R), k = cv.getContext('2d'), p = new A.Pen(k), r = L.rng(w * 3 + h); k.scale(R, R); k.translate(40, 40);
    k.save(); k.shadowColor = 'rgba(40,10,0,.6)'; k.shadowBlur = 24; k.shadowOffsetY = 9; k.fillStyle = INK; k.fillRect(-3, 0, w + 6, h); k.restore(); k.fillStyle = side ? (() => { const g = k.createLinearGradient(0, 0, w, 0); ['#7a1420', '#b8282e', '#c8353a', '#b8282e', '#7a1420'].forEach((q, i) => g.addColorStop(i / 4, q)); return g; })() : grad(k, 0, h, ['#7a1420', '#b8282e', '#c8353a', '#b0262e', '#7a1420']); k.fillRect(0, 0, w, h);
    k.save(); k.beginPath(); k.rect(0, 0, w, h); k.clip(); k.globalAlpha = 0.1; for (let i = 0; i < w; i += 5) { k.fillStyle = i % 10 ? '#ffb0a0' : '#2a0008'; k.fillRect(i, 0, 1.4, h); } for (let i = 0; i < h; i += 5) { k.fillStyle = i % 10 ? '#ffb0a0' : '#2a0008'; k.fillRect(0, i, w, 1.4); } k.globalAlpha = 1; for (let i = 0; i < 9; i++) { const X = r() * w, Y = r() * h, g = k.createRadialGradient(X, Y, 4, X, Y, 90 + r() * 160); g.addColorStop(0, i % 2 ? 'rgba(40,0,10,.2)' : 'rgba(255,150,110,.11)'); g.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = g; k.fillRect(0, 0, w, h); }
    k.strokeStyle = 'rgba(255,206,100,.75)'; k.lineWidth = 2.6; if (side) { for (const Y of [11, h - 11]) { k.beginPath(); k.moveTo(0, Y); k.lineTo(w, Y); k.stroke(); } } else for (const X of [11, w - 11]) { k.beginPath(); k.moveTo(X, 0); k.lineTo(X, h); k.stroke(); } k.setLineDash([9, 7]); k.lineWidth = 1.6; k.strokeStyle = 'rgba(255,226,150,.5)'; if (side) { for (const Y of [19, h - 19]) { k.beginPath(); k.moveTo(0, Y); k.lineTo(w, Y); k.stroke(); } } else for (const X of [19, w - 19]) { k.beginPath(); k.moveTo(X, 0); k.lineTo(X, h); k.stroke(); } k.setLineDash([]); k.restore();
    if (side) for (const X of [-5, w + 5]) { p.range(0, h); p.bar('M' + X + ',-12 L' + X + ',' + (h + 12), '#c0302e', 21, 3.6); p.l('M' + (X - 5) + ',-6 L' + (X - 5) + ',' + (h + 6), 'rgba(255,190,150,.6)', 3.4); for (const Y of [-20, h + 20]) { p.range(Y - 12, Y + 12); p.bar('M' + X + ',' + (Y - 5) + ' L' + X + ',' + (Y + 5), C.gold, 14, 3); } }
    else for (const Y of [-5, h + 5]) { p.range(Y - 12, Y + 12); p.bar('M-14,' + Y + ' L' + (w + 14) + ',' + Y, '#c0302e', 21, 3.6); p.l('M-8,' + (Y - 5) + ' L' + (w + 8) + ',' + (Y - 5), 'rgba(255,190,150,.6)', 3.4); for (const X of [-23, w + 23]) p.bar('M' + (X - 5) + ',' + Y + ' L' + (X + 5) + ',' + Y, C.gold, 14, 3); }
    s = { cv, R }; panels.set(key, s); if (panels.size > 12) panels.delete(panels.keys().next().value);
  }
  c.drawImage(s.cv, x - 40, y - 40, w + 80, h + 80);
}
/* the wall behind the menus: old parchment with ink-washed hills, grasses and a dark burnt edge */
let wall = {};
ui.wall = function (c, z) {
  const key = z ? 'z' : 'c'; let s = wall[key];
  if (!s) {
    const R = 0.8, W = 1600, H = 720; s = wall[key] = A.canvas(W * R, H * R); const k = s.getContext('2d'), r = L.rng(z ? 77 : 33); k.scale(R, R); k.fillStyle = grad(k, 0, H, z ? ['#5a4a72', '#8a76a0', '#a08ab0', '#4a3a60'] : ['#c8923e', '#e8c27a', '#efd193', '#b87a34']); k.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const X = r() * W, Y = r() * H, g = k.createRadialGradient(X, Y, 8, X, Y, 80 + r() * 240); g.addColorStop(0, i % 2 ? 'rgba(90,40,10,.13)' : 'rgba(255,240,190,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = g; k.fillRect(0, 0, W, H); }
    const ink = z ? '60,34,90' : '110,58,20'; for (let l = 0; l < 3; l++) for (let i = 0; i < 9; i++) { const X = i * 200 + r() * 120 - 60, w2 = 120 + r() * 110, h2 = 150 + r() * 240 - l * 50, b = 520 + l * 80; k.fillStyle = 'rgba(' + ink + ',' + (0.1 + l * 0.035) + ')'; k.beginPath(); k.moveTo(X - w2, b + 260); k.bezierCurveTo(X - w2 * 0.8, b - h2 * 0.3, X - w2 * 0.5, b - h2, X, b - h2); k.bezierCurveTo(X + w2 * 0.5, b - h2, X + w2 * 0.7, b - h2 * 0.2, X + w2, b + 260); k.fill(); }
    k.lineCap = 'round'; for (let i = 0; i < 70; i++) { const X = r() * W, h2 = 90 + r() * 260, b = r() * 0.5 - 0.25; k.strokeStyle = 'rgba(' + ink + ',' + (0.1 + r() * 0.12) + ')'; k.lineWidth = 2 + r() * 4; k.beginPath(); k.moveTo(X, H + 6); k.quadraticCurveTo(X + b * 40, H - h2 * 0.6, X + b * h2, H - h2); k.stroke(); for (let q = 0; q < 4; q++) { const y0 = H - h2 * (0.5 + q * 0.14), x0 = X + b * h2 * (0.5 + q * 0.14); k.lineWidth = 2; k.beginPath(); k.moveTo(x0, y0); k.quadraticCurveTo(x0 + (q % 2 ? 18 : -18), y0 - 10, x0 + (q % 2 ? 34 : -34), y0 + 4); k.stroke(); } }
    const v = k.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 980); v.addColorStop(0, 'rgba(60,14,4,0)'); v.addColorStop(0.7, z ? 'rgba(30,8,50,.3)' : 'rgba(120,34,8,.26)'); v.addColorStop(1, z ? 'rgba(20,4,36,.86)' : 'rgba(90,14,6,.86)'); k.fillStyle = v; k.fillRect(0, 0, W, H);
  }
  c.drawImage(s, -(1600 - ui.w) / 2, 0, 1600, 720);
};
ui.banner = function (c, text, x, y, w, o) {       /* red cloth title strip */
  o = o || {}; const h = o.h || 58; c.save(); c.translate(x, y); const hw = w / 2, tail = q => { c.beginPath(); c.moveTo(q * (hw - 18), -h / 2 + 12); c.lineTo(q * (hw + 40), -h / 2 + 12); c.lineTo(q * (hw + 22), 6); c.lineTo(q * (hw + 40), h / 2 + 10); c.lineTo(q * (hw - 18), h / 2 + 10); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.fillStyle = o.dark || C.wine; c.fill(); }; tail(-1); tail(1);
  c.beginPath(); c.moveTo(-hw, -h / 2); c.quadraticCurveTo(0, -h / 2 - 8, hw, -h / 2); c.lineTo(hw, h / 2); c.quadraticCurveTo(0, h / 2 - 8, -hw, h / 2); c.closePath(); c.strokeStyle = INK; c.lineWidth = 8; c.stroke(); c.fillStyle = grad(c, -h / 2, h / 2, o.cols || ['#e0484a', C.red, '#8a1c26']); c.fill(); c.strokeStyle = C.gold; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-hw + 6, -h / 2 + 7); c.quadraticCurveTo(0, -h / 2 - 1, hw - 6, -h / 2 + 7); c.moveTo(-hw + 6, h / 2 - 7); c.quadraticCurveTo(0, h / 2 - 15, hw - 6, h / 2 - 7); c.stroke();
  T(c, text, 0, -2, { f: 'brush', size: o.size || 34, ol: 5, od: 3, col: '#fff6dc', max: w - 40 }); c.restore();
};
const BC = { green: ['#a8ec6a', '#4fae2f', '#26691a'], red: ['#ff8a78', '#d0362f', '#7a1220'], blue: ['#8ac0ff', '#2f6fd8', '#173a86'], gold: ['#fff0a0', '#f5b22e', '#a8640e'], grey: ['#c4bfc8', '#8a8490', '#55505e'], brown: ['#d8a06a', '#9a5c32', '#5a3018'], purple: ['#cfa0ff', '#7a3fc0', '#421c78'] };
const press = id => { const d = ui.down(id), q = ui.pressT[id]; return d ? 0.94 : q !== undefined && ui.t - q < 0.22 ? 0.94 + 0.06 * L.outBack((ui.t - q) / 0.22) : 1; };
ui.btn = function (c, id, x, y, w, h, label, fn, o) {     /* x,y is the centre */
  o = o || {}; const cs = BC[o.dis ? 'grey' : o.col || 'blue'], s = press(id), pulse = o.pulse && !o.dis ? 1 + Math.sin(ui.t * 5) * 0.025 : 1; c.save(); c.translate(x, y); c.scale(s * pulse, s * pulse); const r = Math.min(18, h * 0.32);
  c.fillStyle = 'rgba(10,4,16,.4)'; rr(c, -w / 2 - 2, -h / 2 + 4, w + 4, h + 4, r + 3); c.fill(); c.fillStyle = INK; rr(c, -w / 2 - 4, -h / 2 - 4, w + 8, h + 8, r + 4); c.fill(); c.fillStyle = grad(c, -h / 2, h / 2, o.dis ? ['#a8a2ac', '#6a6472'] : ['#fff0b0', '#e6a62e', '#8a5010']); rr(c, -w / 2, -h / 2, w, h, r); c.fill(); c.fillStyle = INK; rr(c, -w / 2 + 4, -h / 2 + 4, w - 8, h - 8, r - 3); c.fill(); c.fillStyle = grad(c, -h / 2, h / 2, cs); rr(c, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, r - 5); c.fill(); c.fillStyle = 'rgba(255,255,255,.24)'; rr(c, -w / 2 + 9, -h / 2 + 8, w - 18, h * 0.3, r - 7); c.fill();
  const fs = o.size || Math.min(34, h * 0.5), isz = o.icon ? (o.isz || h * 0.66) : 0; let tw = 0; if (label) { tw = Math.min(A.measure(c, label, fs, o.f || 'comic'), w - 24 - isz); } const all = tw + (isz && label ? isz + 6 : isz), lx = -all / 2; if (o.icon) A.icon(c, o.icon, lx + isz / 2, 0, isz, o.io); if (label) T(c, label, lx + (isz ? isz + 6 : 0) + tw / 2, o.sub ? -h * 0.12 : 1, { f: o.f || 'comic', size: fs, ol: 3.4, od: 2, col: o.dis ? '#ddd8e0' : '#fffbe8', max: w - 22 - isz }); if (o.sub) T(c, o.sub, lx + (isz ? isz + 6 : 0) + tw / 2, h * 0.24, { size: 17, w: 700, ol: 2.4, col: '#fff3cc', max: w - 24 }); c.restore();
  if (fn && !o.dis) ui.hit(id, x - w / 2, y - h / 2, w, h, fn, { pad: 5, snd: o.snd, mute: o.mute }); else ui.hit(id, x - w / 2, y - h / 2, w, h, o.nofn || null, { snd: 'no' });
};
ui.round = function (c, id, x, y, r, icon, col, fn, o) { o = o || {}; const s = press(id) * (o.pulse ? 1 + Math.sin(ui.t * 5) * 0.04 : 1); c.save(); c.translate(x, y); c.scale(s, s); A.disc(c, icon, 0, 0, r, col, o); c.restore(); if (o.label) T(c, o.label, x, y + r + 13, { size: o.ls || 20, w: 700, ol: 4, col: '#fff6dc' }); if (o.badge) { c.fillStyle = INK; c.beginPath(); c.arc(x + r * 0.72, y - r * 0.7, 16, 0, 7); c.fill(); c.fillStyle = '#e8302a'; c.beginPath(); c.arc(x + r * 0.72, y - r * 0.7, 13, 0, 7); c.fill(); T(c, String(o.badge), x + r * 0.72, y - r * 0.7 + 1, { f: 'comic', size: 18, col: '#fff' }); } if (fn) ui.hit(id, x - r, y - r, r * 2, r * 2, fn, { pad: 8, snd: o.snd }); };
/* coins and gems, top right */
ui.wallet = function (c, x, y, o) {
  const s = L.save; if (ui.seenC === undefined) { ui.seenC = s.coins; ui.seenG = s.gems; } const near = (a, b) => Math.abs(b - a) < 1 ? b : a + (b - a) * 0.16; ui.seenC = near(ui.seenC, s.coins); ui.seenG = near(ui.seenG, s.gems);
  const y0 = y - 4; if (o && o.row) { ui.money(c, 'coin', ui.seenC, x, y0); ui.money(c, 'gem', ui.seenG, x - 172, y0); } else { ui.money(c, 'coin', ui.seenC, x, y0); ui.money(c, 'gem', ui.seenG, x, y0 + 37); }
};
ui.money = function (c, ic, v, x, y, o) { A.icon(c, ic, x - 22, y, 40, o); T(c, typeof v === 'string' ? v : L.fmt(v), x - 47, y + 1, { al: 'right', size: 30, w: 800, ol: 4.6, od: 2, col: '#fffaf0' }); };
ui.count = function (c, ic, v, x, y, w, o) { ui.money(c, ic, v, x + w, y, o); };
/* price: positive coins, negative gems */
ui.price = function (c, cost, x, y, o) { o = o || {}; const s = o.size || 28, txt = cost === null ? 'MAX' : cost === 0 ? 'FREE' : L.fmt(Math.abs(cost)), ok = cost === null || L.canPay(cost), ic = cost === null || cost === 0 ? null : cost > 0 ? 'coin' : 'gem', tw = A.measure(c, txt, s, 'body', 800), w = tw + (ic ? s * 1.3 : 0); if (ic) A.icon(c, ic, x - w / 2 + s * 0.5, y, s * 1.35); T(c, txt, x - w / 2 + (ic ? s * 1.25 : 0) + tw / 2, y + 1, { size: s, w: 800, ol: o.ol === undefined ? 3.4 : o.ol, col: o.col || (cost === null ? '#ffe88a' : ok ? '#fffbe6' : '#ff8a7a') }); };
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
  const arrow = (d, X) => { c.save(); c.translate(X + Math.sin(ui.t * 4) * 3 * d, y + h / 2); c.scale(d, 1); c.beginPath(); c.moveTo(-12, -26); c.lineTo(16, 0); c.lineTo(-12, 26); c.lineTo(-4, 0); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.fillStyle = C.gold; c.fill(); c.restore(); ui.hit(id + (d > 0 ? '>' : '<'), X - 30, y + h / 2 - 50, 60, 100, () => { s.to = clamp(s.x + d * w * 0.7, 0, max); }, { noscroll: 1 }); };
  if (s.x > 8) arrow(-1, x + 4); if (s.x < max - 8) arrow(1, x + w - 4); return s;
};
/* pop-ups sit on top of the screen and swallow presses */
ui.open = m => { m.t = 0; ui.mods.push(m); return m; };
ui.close = m => { const i = m ? ui.mods.indexOf(m) : ui.mods.length - 1; if (i >= 0) ui.mods.splice(i, 1); };
ui.closeAll = () => { ui.mods.length = 0; };
ui.drawMods = function (c, dt) { for (const m of ui.mods.slice()) { m.t += dt; ui.hits.forEach(q => { q.dead = 1; }); ui.block('mod'); c.fillStyle = 'rgba(12,4,22,' + Math.min(0.66, m.t * 5) + ')'; c.fillRect(-2, -2, ui.w + 4, ui.h + 4); const s = 0.7 + 0.3 * L.outBack(m.t * 4.5), n0 = ui.hits.length; c.save(); c.translate(ui.w / 2, ui.h / 2); c.scale(s, s); c.translate(-ui.w / 2, -ui.h / 2); m.draw(c, dt, m); c.restore(); if (m.t < 0.1) for (let i = n0; i < ui.hits.length; i++) ui.hits[i].fn = null; } };
ui.ask = function (title, text, yes, no, fn, o) { o = o || {}; return ui.open({ draw(c, dt, m) { const w = 640, x = ui.w / 2, n = ui.lines(c, text, 27, w - 90).length, h = 210 + n * 32, y = ui.h / 2 - h / 2; ui.panel(c, x - w / 2, y, w, h); ui.banner(c, title, x, y + 6, 420); ui.para(c, text, x, y + 80, w - 90, { size: 27 }); if (no) ui.btn(c, 'ask-no', x - 145, y + h - 58, 230, 66, no, () => { ui.close(m); o.no && o.no(); }, { col: 'red' }); ui.btn(c, 'ask-yes', no ? x + 145 : x, y + h - 58, 230, 66, yes, () => { ui.close(m); fn && fn(); }, { col: 'green' }); } }); };
ui.toast = (text, icon, sub) => { ui.toasts.push({ text, icon, sub, t: 0 }); };
ui.drawToasts = function (c, dt) { const a = ui.toasts[0]; if (!a) return; a.t += dt; const L0 = a.sub ? 3.2 : 2, y = 158, w = Math.min(ui.w - 40, Math.max(300, A.measure(c, a.text, 30, 'comic') + 130, a.sub ? A.measure(c, a.sub, 21, 'body', 600) + 130 : 0)), x = 18 + w / 2 - (w + 60) * (1 - L.outBack(Math.min(1, a.t * 4))) - Math.max(0, a.t - L0) * 2600; c.fillStyle = INK; rr(c, x - w / 2 - 4, y - 40, w + 8, 80, 20); c.fill(); c.fillStyle = grad(c, y - 36, y + 36, ['#3f7fe8', '#1c3f90']); rr(c, x - w / 2, y - 36, w, 72, 17); c.fill(); c.strokeStyle = C.gold; c.lineWidth = 2.6; rr(c, x - w / 2 + 5, y - 31, w - 10, 62, 13); c.stroke(); if (a.icon) A.icon(c, a.icon, x - w / 2 + 46, y, 58); T(c, a.text, x + (a.icon ? 26 : 0), a.sub ? y - 13 : y, { f: 'comic', size: 30, ol: 3.4, col: '#fff6c8', max: w - 110 }); if (a.sub) T(c, a.sub, x + (a.icon ? 26 : 0), y + 16, { size: 21, w: 600, col: '#e8f0ff', max: w - 110 }); if (a.t > L0 + 0.35) ui.toasts.shift(); };

/* ---------- battle HUD ---------- */
const HUD = ui.hud = {};
HUD.tag = function (c, x, y, w, h) { c.save(); c.beginPath(); c.moveTo(x, y + 3); c.lineTo(x + w, y); c.lineTo(x + w - 7, y + h / 2); c.lineTo(x + w, y + h); c.lineTo(x, y + h - 3); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.fillStyle = grad(c, y, y + h, ['#fdf0cd', '#e2c184']); c.fill(); c.restore(); };
const bar = (c, x, y, w, h, q, cs, seen) => { c.fillStyle = INK; rr(c, x - 4, y - 4, w + 8, h + 8, h / 2 + 4); c.fill(); c.fillStyle = '#3a1a28'; rr(c, x, y, w, h, h / 2); c.fill(); c.save(); rr(c, x, y, w, h, h / 2); c.clip(); if (seen > q) { c.fillStyle = '#ffe9a0'; c.fillRect(x, y, w * seen, h); } c.fillStyle = grad(c, y, y + h, cs); c.fillRect(x, y, w * q, h); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, y + 2, w * q, h * 0.26); c.restore(); };
HUD.bar = bar;
ui.food = function (b) { const own = D.CONSLIST.filter(k => b.cons[k] > 0); if (!own.length) return null; if (!own.includes(ui.foodSel)) ui.foodSel = own[0]; return { k: ui.foodSel, own }; };
const LIFE = [['#ffb0a0', '#e8281e', '#7a0a14'], ['#fff0a0', '#f0a828', '#9a5a0c'], ['#c8ff8a', '#5ac02e', '#2a7a1a']];
/* a round button that turns see-through while it is not ready; the shade on it drains as it fills up */
const slot = (c, id, X, Y, R, ready, p, pop, face) => { const s = press(id) * (pop ? 1 + pop * 0.45 : 1); c.save(); c.translate(X, Y); c.scale(s, s); c.save(); if (!ready) c.globalAlpha *= 0.55; face(R); c.restore(); if (!ready) { c.save(); c.beginPath(); c.arc(0, 0, R + 1, 0, 7); c.clip(); c.fillStyle = 'rgba(16,6,26,.52)'; c.fillRect(-R - 2, -R + R * 2 * clamp(p, 0, 1), R * 2 + 4, R * 2 + 4); c.restore(); } else { c.strokeStyle = '#fff8e0'; c.lineWidth = 3.4; c.beginPath(); c.arc(0, 0, R + 2.4, 0, 7); c.stroke(); } c.restore(); };
HUD.draw = function (c, v, dt, act) {
  const b = v.b, w = ui.w, h = b.hero, z = b.mode === 'rising', t = ui.t, S = L.save;
  /* pause, and how much of the wave is beaten */
  ui.btn(c, 'pause', 64, 47, 92, 62, '', act.pause, { col: 'red', icon: 'pause', isz: 42, snd: 'tap' });
  HUD.tag(c, 236, 17, 190, 58); c.fillStyle = INK; rr(c, 268, 26, 130, 40, 7); c.fill(); c.fillStyle = grad(c, 28, 64, ['#f4604e', '#cc2a2c', '#8a141e']); rr(c, 271, 29, 124, 34, 5); c.fill(); T(c, Math.round(clamp(b.killed / b.total, 0, 1) * 100) + '%', 340, 47, { size: 30, w: 800, ol: 4, od: 2, col: '#fffaf0' }); A.icon(c, z ? 'human' : 'zombie', 236, 46, 78);
  /* health: three parts, green, then gold, then red */
  const hx = Math.round(w / 2) + 6, hy = 56, wob = v.vig > 0.2 ? Math.sin(t * 70) * 3 : 0; if (!h.ghost) {
    const q = clamp(h.hp / h.mhp, 0, 1), sn = clamp(v.hpSeen / h.mhp, 0, 1), cs = LIFE[q > 2 / 3 ? 2 : q > 1 / 3 ? 1 : 0], x0 = hx + 40 + wob, W3 = 76; c.fillStyle = INK; rr(c, x0 - 14, hy - 20, W3 * 3 + 36, 40, 9); c.fill(); c.fillStyle = grad(c, hy - 17, hy + 17, ['#fff0b0', '#e0a42c', '#8a5010']); rr(c, x0 - 11, hy - 17, W3 * 3 + 30, 34, 7); c.fill(); c.fillStyle = INK; rr(c, x0 - 8, hy - 13, W3 * 3 + 12, 26, 5); c.fill();
    for (let i = 0; i < 3; i++) { const X = x0 + i * W3, f = clamp(q * 3 - i, 0, 1), g = clamp(sn * 3 - i, 0, 1); c.fillStyle = '#5a5260'; c.fillRect(X, hy - 10, W3 - 3, 20); if (g > f) { c.fillStyle = '#ffe9a0'; c.fillRect(X, hy - 10, (W3 - 3) * g, 20); } c.fillStyle = grad(c, hy - 10, hy + 10, cs); c.fillRect(X, hy - 10, (W3 - 3) * f, 20); c.fillStyle = 'rgba(255,255,255,.32)'; c.fillRect(X, hy - 8, (W3 - 3) * f, 5); }
    A.portrait(c, z ? 'heroZ' : 'hero', hx + wob, hy, 47, { opt: v.heroOpt });
  } else T(c, 'Ghost hero: collect the loot!', w / 2, hy, { f: 'comic', size: 32, ol: 4, col: '#c8f4ff' });
  if (b.cfg.charm) { c.save(); c.translate(hx - 74, hy + 14); c.rotate(-0.2 + Math.sin(t * 2) * 0.07); A.icon(c, b.cfg.charm, 0, 26, 56); c.restore(); }
  /* the gate shows its health once something has hit it */
  const g = b.gate; if (g.hp < g.mhp - 0.5) { const gq = clamp(g.hp / g.mhp, 0, 1); A.icon(c, 'gate', hx + 66, hy + 42, 34, { z }); bar(c, hx + 88, hy + 37, 170, 10, gq, gq < 0.35 ? ['#ffb0a0', '#e8281e'] : z ? ['#e0ff9a', '#5ac02e'] : ['#c8f8ff', '#2a9ae0'], 0); }
  /* everything you own, counting what this battle has dropped */
  ui.money(c, 'coin', S.coins + b.got.coins, w - 16, 28); ui.money(c, 'gem', S.gems + b.got.gems, w - 16, 65);
  const f = ui.food(b); if (f && !b.cfg.bonus) { const at = f.own.indexOf(f.k), X = w - 106, Y = 128; ui.round(c, 'eat', X, Y, 40, f.k, f.k === 'rice' || f.k === 'feast' ? '#3a7a4a' : '#3a7ac0', act.eat, { z, snd: 'none' }); T(c, String(b.cons[f.k]), X + 31, Y + 30, { size: 29, w: 800, ol: 4.4, od: 2, col: '#fffaf0' }); for (const d of [-1, 1]) if (f.own[at + d]) { HUD.arrow(c, X + d * 68, Y, d); ui.hit(d < 0 ? 'f<' : 'f>', X + d * 68 - 28, Y - 40, 60, 80, () => { ui.foodSel = f.own[at + d]; }); } }
  /* leadership */
  const l = b.lead, LD = D.LEAD, cost = LD.cost[l.lv - 1], up = l.lv < 4 && l.pts >= cost - 0.01, ly = 532, by = 561, bx = 122, bw = 262, top = LD.cap[3], px = v2 => bx + 8 + (bw - 12) * v2 / top;
  c.fillStyle = INK; rr(c, bx - 6, by - 19, bw + 10, 38, 7); c.fill(); c.fillStyle = grad(c, by - 16, by + 16, ['#e8544a', '#b8242c', '#6a0e1a']); rr(c, bx - 3, by - 16, bw + 4, 32, 5); c.fill(); c.fillStyle = '#3a0c18'; c.fillRect(bx, by - 9, px(LD.cap[l.lv - 1]) - bx, 18); c.fillStyle = grad(c, by - 9, by + 9, z ? ['#ffd0e4', '#f07aa0', '#a82a5a'] : ['#d4ff9a', '#6acb34', '#2e7a1c']); c.fillRect(bx, by - 9, Math.max(0, px(l.pts) - bx), 18);
  for (let i = l.lv; i < 4; i++) { const x0 = px(LD.cap[i - 1]) + 5, x1 = px(LD.cap[i]) - 1; c.fillStyle = INK; c.fillRect(x0 - 2, by - 11, x1 - x0 + 2, 22); c.fillStyle = grad(c, by - 9, by + 9, ['#e4e2ea', '#9a96a4', '#5e5a68']); c.fillRect(x0, by - 9, x1 - x0 - 2, 18); }
  if (l.lv < 4) { const X = px(cost), k = up ? 2 + Math.abs(Math.sin(t * 7)) * 5 : 0; for (const d of [-1, 1]) { c.save(); c.translate(X, by + d * (17 + k)); c.scale(1, d); c.beginPath(); c.moveTo(0, -3); c.lineTo(13, 16); c.lineTo(-13, 16); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); c.strokeStyle = '#fff6dc'; c.lineWidth = 4.6; c.stroke(); c.fillStyle = up ? '#ffb020' : '#d82a2a'; c.fill(); c.restore(); } }
  const pop = v.pop.lead ? 1 + v.pop.lead * 0.5 : up ? 1 + Math.abs(Math.sin(t * 5)) * 0.06 : 1, dk = z ? '#3a0c26' : '#3a1408'; c.save(); c.translate(80, ly); c.scale(pop, pop); if (up) { c.fillStyle = 'rgba(255,240,150,.5)'; c.beginPath(); c.arc(0, 0, 70, 0, 7); c.fill(); } A.orb(c, 0, 0, 58, z ? '#e87aa8' : '#f4c02c', { rim: ['#ff9a8a', '#c0262e', '#6a0e1a'] }); A.icon(c, z ? 'brain' : 'flag', -34, 2, 60); T(c, 'LVL ' + l.lv, 14, -17, { f: 'comic', size: 27, col: dk }); T(c, Math.floor(l.pts), 15, 16, { f: 'comic', size: 42, col: dk }); c.restore(); ui.hit('lead', 6, ly - 58, bx + bw, 100, act.lead, { snd: 'none' });
  /* allies on the left, abilities on the right, all in one row */
  const R = 46, y2 = 654, sp = Math.min(138, (w - 390) / Math.max(4, b.allies.length));
  b.allies.forEach((a, i) => { const X = 80 + i * sp, can = b.canCall(i), out = b.isOut(i); slot(c, 'al' + i, X, y2, R, can, out ? 0 : l.pts / a.def.lead, v.pop['al' + i], r => A.portrait(c, a.id, 0, 0, r, {})); if (out) T(c, 'OUT', X, y2 + 2, { f: 'comic', size: 30, ol: 4, col: '#fff', rot: -0.2 }); T(c, a.def.lead, X + 36, y2 + 34, { f: 'comic', size: 32, ol: 5, od: 2, col: can ? '#ffe45a' : '#e8c8b8' }); ui.hit('al' + i, X - R, y2 - R, R * 2, R * 2, () => act.call(i), { pad: 8, snd: 'none' }); });
  b.abil.forEach((a, i) => { const X = w - 82 - (b.abil.length - 1 - i) * 138, r = 50, ready = b.canUse(i); slot(c, 'ab' + i, X, y2 - 2, r, ready, 1 - a.cdT / a.def.cd, v.pop['ab' + a.id], q => A.disc(c, a.id, 0, 0, q, A.ABCOL[a.id], {})); ui.hit('ab' + i, X - r, y2 - 2 - r, r * 2, r * 2, () => act.use(i), { pad: 9, snd: 'none' }); });
  if (v.gateMsg > 0 && b.state === 'fight') { const p = 0.6 + 0.4 * Math.sin(t * 12); c.globalAlpha = p; T(c, z ? 'YOUR GRAVE GATE IS UNDER ATTACK!' : 'THE GATE IS UNDER ATTACK!', w / 2, 152, { f: 'comic', size: 38, ol: 5, col: '#fff', g: ['#ffe0a0', '#ff4a2a'] }); c.globalAlpha = 1; }
  /* big slanted announcements */
  for (const q of v.say) { const p = q.t, inn = L.outBack(Math.min(1, p * 4)), out = Math.max(0, p - q.l + 0.3) / 0.3, X = w / 2, cs = q.boss ? ['#ffe0a0', '#ff5a2a', '#a80a14'] : z ? ['#f0d8ff', '#b06aff', '#4a1a8a'] : ['#d4f0ff', '#3f9cf4', '#1546a8']; c.save(); c.globalAlpha = 1 - out; c.translate(X, q.k < 1 ? 196 : 238); c.scale(q.k, q.k); c.rotate(-0.03); if (q.a) T(c, q.a.toUpperCase(), -24 - (1 - inn) * 700, q.b ? -36 : 0, { f: 'comic', size: q.b ? 76 : 108, ol: 9, od: 6, g: cs, skew: -0.2 }); if (q.b) T(c, q.b.toUpperCase(), 10 + (1 - inn) * 700, 48, { f: 'comic', size: 104, ol: 11, od: 7, g: cs, skew: -0.2 }); if (q.c && p > 0.35) T(c, q.c, 0, 148, { f: 'brush', size: 54, ol: 6, od: 3, col: '#ffffff', sc: L.outBack((p - 0.35) * 5) }); c.restore(); }
};
HUD.num = (c, s, x, y, col) => { s = String(s); const w = Math.max(34, A.measure(c, s, 22, 'body', 800) + 18); c.fillStyle = INK; rr(c, x - w / 2, y - 14, w, 28, 14); c.fill(); c.fillStyle = '#4a1c2a'; rr(c, x - w / 2 + 2.5, y - 11.5, w - 5, 23, 11); c.fill(); T(c, s, x, y + 1.5, { size: 22, w: 800, col: col || '#fff2c8' }); };
HUD.arrow = (c, x, y, d) => { c.save(); c.translate(x, y); c.scale(d, 1); c.beginPath(); c.moveTo(-8, -17); c.lineTo(11, 0); c.lineTo(-8, 17); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.fillStyle = C.gold; c.fill(); c.restore(); };
})(window);
