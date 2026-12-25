/* Writes pins.h: every pin exactly where js/pachinko.js has it. Run it with node after changing the table, then bake the board again (./build.sh ui). */
const fs = require('fs'), path = require('path'), vm = require('vm'), g = { Math, console }; g.globalThis = g; const cx = vm.createContext(g);
for (const f of ['data', 'core', 'pachinko']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../../js', f + '.js'), 'utf8'), cx);
const pins = new g.LVZ.Pachi().pins, f = v => (+v).toFixed(1) + 'f';
fs.writeFileSync(path.join(__dirname, 'pins.h'), '// made by pins.js from the table in js/pachinko.js: do not edit\nstatic const float PINS[][2] = {' + pins.map(p => '{' + p.map(f).join(',') + '}').join(',') + '};\nstatic const int NPIN = ' + pins.length + ';\n'); console.log(pins.length + ' pins');
