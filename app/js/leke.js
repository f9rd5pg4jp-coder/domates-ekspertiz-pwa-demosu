// Leke arama (klasik görüntü işleme). DOM'dan bağımsız; test ve ölçüm aynı kodu kullanır.
import { olcekle } from './analiz.js';
const HSV = (r, g, b) => { const M = Math.max(r, g, b), d = M - Math.min(r, g, b); let h = !d ? 0 : M === r ? ((g - b) / d) * 60 : M === g ? ((b - r) / d) * 60 + 120 : ((r - g) / d) * 60 + 240; if (h < 0) h += 360; return [h, M ? d / M : 0, M]; };
function bulanik(a, m, N, r) { // maskeli kutu ortalaması (tümlev görüntü)
  const I = new Float64Array((N + 1) ** 2), J = new Float64Array((N + 1) ** 2), o = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = (y + 1) * (N + 1) + x + 1, q = y * N + x; I[p] = I[p - 1] + I[p - N - 1] - I[p - N - 2] + a[q] * m[q]; J[p] = J[p - 1] + J[p - N - 1] - J[p - N - 2] + m[q]; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const x0 = Math.max(0, x - r), y0 = Math.max(0, y - r), x1 = Math.min(N, x + r + 1), y1 = Math.min(N, y + r + 1), t = T => T[y1 * (N + 1) + x1] - T[y0 * (N + 1) + x1] - T[y1 * (N + 1) + x0] + T[y0 * (N + 1) + x0]; o[y * N + x] = t(I) / Math.max(1, t(J)); }
  return o;
}
export function bilesenler(m, W, H) {
  const g = new Uint8Array(W * H), L = [];
  for (let s = 0; s < W * H; s++) if (m[s] && !g[s]) {
    const y = [s], P = []; g[s] = 1;
    while (y.length) { const p = y.pop(); P.push(p); const x = p % W; for (const q of [x ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) if (q >= 0 && q < W * H && m[q] && !g[q]) { g[q] = 1; y.push(q); } }
    const X = P.map(p => p % W), Y = P.map(p => (p / W) | 0); L.push({ P, alan: P.length, x1: Math.min(...X), y1: Math.min(...Y), x2: Math.max(...X) + 1, y2: Math.max(...Y) + 1 });
  }
  return L;
}
export const LEKE = { koyu: 0.78, doy: 0.95, enAz: 0.006, enCok: 0.25, dolu: 0.45 };
/**
 * Domates yüzeyinde çevresinden belirgin koyu VE daha soluk/kahverengi, derli toplu bölgeler.
 * Gölge rengi doygun bırakır, bu yüzden doygunluk düşüşü de aranır. Sap ve çanak yeşili sayılmaz.
 */
export function domatesLekeleri(im, b, A = LEKE) {
  const N = 96, bw = b.x2 - b.x1, bh = b.y2 - b.y1;
  if (Math.min(bw, bh) < 60) return null; // çok küçük: karar verilmez
  const t = olcekle(im.px, im.w, im.h, Math.floor(b.x1), Math.floor(b.y1), Math.max(1, Math.floor(bw)), Math.max(1, Math.floor(bh)), N, N), n = N * N;
  const ic = new Float32Array(n), par = new Float32Array(n), doy = new Float32Array(n), ton = new Float32Array(n); let top = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = y * N + x, r = Math.hypot(x - 47.5, y - 47.5) / 48; if (r > 0.8) continue; const [h, s, v] = HSV(t[p], t[n + p], t[2 * n + p]); ic[p] = 1; par[p] = v; doy[p] = s; ton[p] = h; top++; }
  const yesilTen = b.olgunluk === 'yesil', bp = bulanik(par, ic, N, 15), bd = bulanik(doy, ic, N, 15), m = new Uint8Array(n);
  for (let p = 0; p < n; p++) if (ic[p]) { const h = ton[p], yes = h > 52 && h < 190 && doy[p] > 0.15; if (!yes && par[p] < A.koyu * bp[p] && (yesilTen ? h < 52 || h >= 330 || doy[p] < 0.2 : doy[p] < A.doy * bd[p])) m[p] = 1; }
  return bilesenler(m, N, N).filter(c => {
    const w = c.x2 - c.x1, h = c.y2 - c.y1;
    if (c.alan < A.enAz * top || c.alan > A.enCok * top || c.alan / (w * h) < A.dolu || Math.max(w, h) / Math.min(w, h) > 3) return false;
    return c.P.filter(p => Math.hypot((p % N) - 47.5, ((p / N) | 0) - 47.5) > 0.77 * 48).length < 0.1 * c.alan; // kenardaki gölge değil
  }).map(c => ({ x1: b.x1 + (c.x1 / N) * bw, y1: b.y1 + (c.y1 / N) * bh, x2: b.x1 + (c.x2 / N) * bw, y2: b.y1 + (c.y2 / N) * bh, oran: c.alan / top }));
}

/** Yaprak pikselleri: 1 yeşil, 2 sarı, 3 kahverengi/kuru (yalnızca yaprakla çevriliyse). Küçük ölçekte çalışır. */
export function yaprakMaskesi(im) {
  const o = Math.min(1, 320 / Math.max(im.w, im.h)), W = Math.max(8, Math.round(im.w * o)), H = Math.max(8, Math.round(im.h * o)), n = W * H;
  const t = olcekle(im.px, im.w, im.h, 0, 0, im.w, im.h, W, H), m = new Uint8Array(n), kahve = new Uint8Array(n);
  for (let p = 0; p < n; p++) { const [h, s, v] = HSV(t[p], t[n + p], t[2 * n + p]); if (h >= 60 && h < 175 && s > 0.15 && v > 0.12) m[p] = 1; else if (h >= 42 && h < 60 && s > 0.35 && v > 0.35) m[p] = 2; else if ((h < 42 || h >= 335) && s > 0.18 && s < 0.8 && v > 0.12 && v < 0.75) kahve[p] = 1; }
  const L = bilesenler(kahve, W, H).filter(c => {
    if (c.alan < 6 || c.alan > 0.08 * n) return false;
    let ic = 0, top = 0; // çevresinin çoğu yaprak olmalı: toprak, sap ve arka plan elenir
    const gor = new Set(c.P);
    for (const p of c.P) { const x = p % W; for (const q of [x > 1 ? p - 2 : -1, x < W - 2 ? p + 2 : -1, p - 2 * W, p + 2 * W]) if (!gor.has(q)) { top++; if (q >= 0 && q < n && m[q]) ic++; } }
    return top > 0 && ic / top > 0.7;
  });
  for (const c of L) for (const p of c.P) m[p] = 3;
  return { m, W, H, o };
}
export const YAPRAK = { boy: 224, yaprakPay: 0.45, esik: 0.8, oran: 0.34 };
/** Modelin çıktı sırası: leke, renk (sararma/kıvrılma), sağlıklı. Sorunlu denmesi için ikisinin toplamı eşiği geçmeli. */
/** Kareyi örtüşen pencerelere böler; yaprakla dolu pencereleri eğitilmiş modele sorar. */
export async function yaprakAnalizEt(motor, im, ilerleme = () => {}, A = YAPRAK) {
  const M = yaprakMaskesi(im), s = Math.round(Math.min(im.w, im.h) * 0.6), ek = n => { const k = Math.max(2, Math.ceil((n - s) / (s * 0.65)) + 1); return Array.from({ length: k }, (_, i) => Math.round(((n - s) * i) / (k - 1))); };
  const P = [];
  for (const y of ek(im.h)) for (const x of ek(im.w)) {
    let d = 0, t = 0;
    for (let j = Math.floor(y * M.o); j < Math.min(M.H, (y + s) * M.o); j++) for (let i = Math.floor(x * M.o); i < Math.min(M.W, (x + s) * M.o); i++) { t++; if (M.m[j * M.W + i]) d++; }
    if (d / t >= A.yaprakPay) P.push({ x1: x, y1: y, x2: x + s, y2: y + s, pay: +(d / t).toFixed(2) });
  }
  const B = [];
  for (const [i, b] of P.entries()) { const p = await motor.yaprak(olcekle(im.px, im.w, im.h, b.x1, b.y1, s, s, A.boy, A.boy)); B.push({ ...b, p: p.map(v => +v.toFixed(3)) }); ilerleme((i + 1) / P.length); }
  return { bolgeler: B.map(b => { const s = 1 - b.p[2]; return { ...b, sinif: s < A.esik ? 'saglikli' : b.p[0] >= b.p[1] ? 'leke' : 'renk', eminlik: s }; }) };
}
export function yaprakOzet(a) {
  const n = a.bolgeler.length, leke = a.bolgeler.filter(b => b.sinif === 'leke').length, renk = a.bolgeler.filter(b => b.sinif === 'renk').length;
  return { n, leke, renk, saglikli: n - leke - renk, sonuc: !n ? 'yok' : leke + renk && (leke + renk) / n < YAPRAK.oran ? 'supheli' : leke && leke >= renk ? 'leke' : renk ? 'renk' : 'saglikli' };
}
