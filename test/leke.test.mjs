import test from 'node:test'; import a from 'node:assert/strict';
import { domatesLekeleri, yaprakMaskesi, yaprakAnalizEt, yaprakOzet } from '../app/js/leke.js';
import { fotoOzet, topluOzet } from '../app/js/kayit.js';
const tuval = (w, h, f) => { const px = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.set([...f(x, y), 255], (y * w + x) * 4); return { px, w, h }; };
const K = { x1: 0, y1: 0, x2: 200, y2: 200, olgunluk: 'kirmizi' }, KIRMIZI = [200, 40, 30], LEKE = [95, 60, 40];
const daire = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) < r;
test('düz domateste leke yok; kahverengi leke yerinde bulunur', () => {
  a.deepEqual(domatesLekeleri(tuval(200, 200, () => KIRMIZI), K), []);
  const L = domatesLekeleri(tuval(200, 200, (x, y) => (daire(x, y, 120, 90, 14) ? LEKE : KIRMIZI)), K);
  a.equal(L.length, 1); a.ok(L[0].x1 < 120 && L[0].x2 > 120 && L[0].y1 < 90 && L[0].y2 > 90);
});
test('gölge (aynı renk, koyu) ve yeşil çanak leke sayılmaz', () => {
  a.deepEqual(domatesLekeleri(tuval(200, 200, (x, y) => (daire(x, y, 120, 90, 14) ? [100, 20, 15] : KIRMIZI)), K), []);
  a.deepEqual(domatesLekeleri(tuval(200, 200, (x, y) => (daire(x, y, 100, 60, 14) ? [50, 90, 40] : KIRMIZI)), K), []);
});
test('küçük domateste karar verilmez (null), "leke yok" denmez', () => {
  a.equal(domatesLekeleri(tuval(200, 200, () => KIRMIZI), { ...K, x2: 50, y2: 50 }), null);
  const f = { w: 1000, h: 800, isaretler: [], analiz: { kutular: [{ ...K, leke: null, renk: null, curuk: false }, { ...K, x1: 300, x2: 500, leke: [{ x1: 1, y1: 1, x2: 2, y2: 2 }], renk: null, curuk: false }] } };
  const o = fotoOzet(f, [55, 75]); a.equal(o.lekeli, 1); a.equal(o.lekeBakilan, 1); a.equal(topluOzet([f], [55, 75]).lekeli, 1);
});
const YESIL = [70, 130, 50];
test('yaprak maskesi: yaprak içindeki kahverengi sayılır, toprak sayılmaz', () => {
  const M = yaprakMaskesi(tuval(320, 320, (x, y) => (y > 240 ? [120, 85, 60] : daire(x, y, 100, 100, 12) ? [120, 80, 50] : YESIL))), say = v => M.m.reduce((s, q) => s + (q === v), 0);
  a.ok(Math.abs(say(3) - Math.PI * 144) < 60); a.ok(say(1) > 70000);
});
test('yaprak yoksa model çağrılmaz ve sonuç uydurulmaz; emin olunmayan bölge sorun sayılmaz', async () => {
  const yok = await yaprakAnalizEt({ yaprak: () => a.fail('çağrılmamalı') }, tuval(300, 300, () => [120, 120, 125])); a.equal(yaprakOzet(yok).sonuc, 'yok');
  const im = tuval(300, 300, () => YESIL), S = async p => yaprakOzet(await yaprakAnalizEt({ yaprak: async () => p }, im)).sonuc;
  a.equal(await S([0.9, 0.05, 0.05]), 'leke'); a.equal(await S([0.05, 0.9, 0.05]), 'renk'); a.equal(await S([0.5, 0.1, 0.4]), 'saglikli'); a.equal(await S([0.1, 0.1, 0.8]), 'saglikli');
  const B = (n, k) => ({ bolgeler: Array.from({ length: n }, (_, i) => ({ sinif: i < k ? 'leke' : 'saglikli' })) }); a.equal(yaprakOzet(B(4, 1)).sonuc, 'supheli'); a.equal(yaprakOzet(B(4, 2)).sonuc, 'leke');
});
