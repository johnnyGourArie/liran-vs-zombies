/* Writes pins.h: every pin and lamp exactly where js/pachinko.js has them. Run it with node after changing the table, then bake the board again (./build.sh ui). */
const fs = require('fs'), path = require('path'), vm = require('vm'), g = { Math, console }; g.globalThis = g; const cx = vm.createContext(g);
for (const f of ['data', 'core', 'pachinko']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../../js', f + '.js'), 'utf8'), cx);
const { Pachi, pachi } = g.LVZ, { outer, CX, CY } = pachi, pins = new Pachi(1).pins, f = v => (+v).toFixed(1) + 'f', pt = [];
/* lamps: evenly spaced along the opening, 30 outside it */
for (let i = 0; i <= 2000; i++) { const a = Math.PI * 0.8 + i / 2000 * Math.PI * 1.4, c = Math.cos(a), s = Math.sin(a); let lo = 0, hi = 900; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (outer(CX + c * m, CY + s * m) < 30) lo = m; else hi = m; } pt.push([CX + c * lo, CY + s * lo]); }
let l = 0; const d = pt.map((q, i) => i ? l += Math.hypot(q[0] - pt[i - 1][0], q[1] - pt[i - 1][1]) : 0), n = Math.round(l / 47), lamps = []; for (let k = 0, i = 0; k <= n; k++) { while (i < pt.length - 1 && d[i] < l * k / n - 1e-6) i++; lamps.push(pt[i]); }
const list = (name, a) => 'static const float ' + name + '[][' + a[0].length + '] = {' + a.map(p => '{' + p.map(f).join(',') + '}').join(',') + '};\n';
fs.writeFileSync(path.join(__dirname, 'pins.h'), '// made by pins.js from the table in js/pachinko.js: do not edit\n' + list('PINS', pins) + 'static const int NPIN = ' + pins.length + ';\n' + list('LAMPS', lamps) + 'static const int NLAMP = ' + lamps.length + ';\n'); console.log(pins.length + ' pins, ' + lamps.length + ' lamps');
