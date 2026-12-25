// Yayından önce çalıştırın: dosya özetlerinden sürüm üretir, sw.js ve js/surum.js'i günceller.
import { readFileSync as oku, writeFileSync as yaz, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
const A = new URL('../app/', import.meta.url), ozet = L => { const h = createHash('sha256'); L.forEach(f => h.update(f).update(oku(new URL(f, A)))); return h.digest('hex').slice(0, 10); };
const gez = (d = '') => readdirSync(new URL(d || './', A), { withFileTypes: true }).flatMap(e => (e.name.startsWith('.') ? [] : e.isDirectory() ? gez(d + e.name + '/') : [d + e.name])).sort();
const buyuk = f => f.startsWith('model/') || f.endsWith('.wasm');
const T = gez().filter(f => !['sw.js', '_headers'].includes(f)), B = T.filter(buyuk), bo = ozet(B);
const pk = JSON.parse(oku(new URL('../package.json', import.meta.url)));
const mod = `export const SURUM = '${pk.version}';\nexport const BUYUK = ${JSON.stringify({ onbellek: 'buyuk-' + bo, model: 'yolo26s-' + bo, dosyalar: B.map(f => ({ yol: f, boyut: statSync(new URL(f, A)).size })) }, null, 1)};\n`;
yaz(new URL('js/surum.js', A), mod);
const L = [...new Set([...T, 'js/surum.js'])].filter(f => !buyuk(f) && f !== 'index.html' && f !== 'yonetici.html' && !f.endsWith('.txt')).sort(), s = ozet(['index.html', ...L]);
let sw = oku(new URL('sw.js', A), 'utf8');
sw = sw.replace(/^const SURUM = .*$/m, `const SURUM = '${pk.version}-${s}';`).replace(/^const BUYUK = .*$/m, `const BUYUK = 'buyuk-${bo}';`).replace(/^const LISTE = .*$/m, `const LISTE = ${JSON.stringify(['./', ...L])};`);
yaz(new URL('sw.js', A), sw);
console.log(`Sürüm ${pk.version}-${s} · ${L.length + 1} çekirdek dosya · ${(B.reduce((a, f) => a + statSync(new URL(f, A)).size, 0) / 1048576).toFixed(1)} MB model`);
