// Uygulamadaki GERÇEK analiz kodunu (analiz.js + ONNX WASM) etiketli görüntülerde çalıştırır.
// node degerlendir.mjs <liste.json> <mod> — liste: [{px: ham RGBA dosyası, w, h, kutular:[[x1,y1,x2,y2,sınıf]]}]
import { readFileSync } from 'node:fs';
import * as ort from '../app/vendor/ort.wasm.bundle.min.mjs';
import { analizEt, GIRIS, KIRPMA } from '../app/js/analiz.js';
const M = new URL('../app/model/', import.meta.url); ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = readFileSync(new URL('../app/vendor/ort-wasm-simd-threaded.wasm', import.meta.url));
const T = await ort.InferenceSession.create(new Uint8Array(readFileSync(new URL('domates-tespit.onnx', M)))), O = await ort.InferenceSession.create(new Uint8Array(readFileSync(new URL('olgunluk.onnx', M)))), kon = JSON.parse(readFileSync(new URL('curuk-kontrol.json', M)));
const motor = { tespit: async t => (await T.run({ images: new ort.Tensor('float32', t, [1, 3, GIRIS, GIRIS]) })).output0.data, olgunluk: async t => { const r = await O.run({ x: new ort.Tensor('float32', t, [1, 3, KIRPMA, KIRPMA]) }); return { p: Array.from(r.p.data), e: r.e.data }; } };
const L = JSON.parse(readFileSync(process.argv[2])), mod = process.argv[3] || 'hizli', C = {};
let tp = 0, fp = 0, fn = 0, sap = 0, ms = 0, curuk = 0;
for (const g of L) {
  const t0 = performance.now(), D = await analizEt(motor, { px: new Uint8ClampedArray(readFileSync(g.px)), w: g.w, h: g.h }, kon, mod); ms += performance.now() - t0;
  const kul = new Set(); sap += Math.abs(D.length - g.kutular.length); curuk += D.filter(d => d.curuk).length;
  for (const d of [...D].sort((a, b) => b.guven - a.guven)) {
    let e = 0.5, j = -1;
    g.kutular.forEach((k, i) => { if (kul.has(i)) return; const is = Math.max(0, Math.min(d.x2, k[2]) - Math.max(d.x1, k[0])) * Math.max(0, Math.min(d.y2, k[3]) - Math.max(d.y1, k[1])), u = is / ((d.x2 - d.x1) * (d.y2 - d.y1) + (k[2] - k[0]) * (k[3] - k[1]) - is); if (u >= e) { e = u; j = i; } });
    if (j < 0) fp++; else { kul.add(j); tp++; const s = `${g.kutular[j][4]} → ${d.olgunluk}`; C[s] = (C[s] || 0) + 1; }
  }
  fn += g.kutular.length - kul.size;
}
console.log(JSON.stringify({ mod, foto: L.length, gercek: tp + fn, bulunan: tp + fp, kesinlik: +(tp / (tp + fp)).toFixed(3), yakalama: +(tp / (tp + fn)).toFixed(3), fotoBasiSapma: +(sap / L.length).toFixed(2), curukIsareti: curuk, msFoto: Math.round(ms / L.length), siniflar: C }, null, 1));
