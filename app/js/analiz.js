// Görüntü işleme çekirdeği: DOM ve ONNX'ten bağımsız. Worker ve Node testleri aynı kodu kullanır.
export const GIRIS = 640, KIRPMA = 160;
export const AYAR = {
  hizli: { parca: 1, esik: 0.25 },   // tüm kare tek geçiş
  detay: { parca: 2, esik: 0.45 },   // tüm kare + 2×2 örtüşen parça: uzak/küçük domatesler
};
const SINIF = ['half_ripe', 'raw', 'ripe', 'rotten'];

/** RGBA kaynaktan bölge kırpıp yeniden boyutlandırır → Float32 RGB (0–1), CHW. Küçültürken alan ortalaması. */
export function olcekle(px, W, H, x0, y0, cw, ch, dw, dh, out, OW = dw, OH = dh, ox = 0, oy = 0) {
  out ||= new Float32Array(3 * OW * OH);
  const eksen = (n, d, off, max) => {
    const o = n / d, L = [];
    for (let i = 0; i < d; i++) {
      const w = [];
      if (o > 1) {
        const a = i * o, b = Math.min(n, a + o);
        for (let j = Math.floor(a); j < b; j++) w.push([Math.min(max, off + j), (Math.min(b, j + 1) - Math.max(a, j)) / o]);
      } else {
        const s = Math.max(0, Math.min(n - 1, (i + 0.5) * o - 0.5)), j = Math.floor(s), f = s - j;
        w.push([Math.min(max, off + j), 1 - f]); if (f > 0) w.push([Math.min(max, off + j + 1), f]);
      }
      L.push(w);
    }
    return L;
  };
  const X = eksen(cw, dw, x0, W - 1), Y = eksen(ch, dh, y0, H - 1), N = OW * OH;
  // Yatay ara sonuç satır bazında önbelleklenir (ayrılabilir filtre)
  const cache = new Map();
  const satir = sy => {
    let r = cache.get(sy);
    if (r) return r;
    r = new Float32Array(dw * 3);
    for (let i = 0; i < dw; i++) for (const [sx, w] of X[i]) {
      const p = (sy * W + sx) * 4;
      r[i * 3] += px[p] * w; r[i * 3 + 1] += px[p + 1] * w; r[i * 3 + 2] += px[p + 2] * w;
    }
    cache.set(sy, r);
    if (cache.size > 64) cache.delete(cache.keys().next().value);
    return r;
  };
  for (let j = 0; j < dh; j++) for (const [sy, wy] of Y[j]) {
    const r = satir(sy);
    for (let i = 0; i < dw; i++) {
      const q = (j + oy) * OW + i + ox, k = wy / 255;
      out[q] += r[i * 3] * k; out[N + q] += r[i * 3 + 1] * k; out[2 * N + q] += r[i * 3 + 2] * k;
    }
  }
  return out;
}

async function bolgeTespit(motor, im, x0, y0, cw, ch, esik) {
  const r = GIRIS / Math.max(cw, ch), nw = Math.round(cw * r), nh = Math.round(ch * r);
  const ox = Math.floor((GIRIS - nw) / 2), oy = Math.floor((GIRIS - nh) / 2);
  const t = new Float32Array(3 * GIRIS * GIRIS).fill(114 / 255);
  for (let c = 0; c < 3; c++) for (let j = 0; j < nh; j++) { const s = c * GIRIS * GIRIS + (j + oy) * GIRIS + ox; t.fill(0, s, s + nw); }
  olcekle(im.px, im.w, im.h, x0, y0, cw, ch, nw, nh, t, GIRIS, GIRIS, ox, oy);
  const o = await motor.tespit(t), n = o.length / 5, B = [];
  for (let i = 0; i < n; i++) {
    const g = o[4 * n + i];
    if (g < esik) continue;
    const cx = o[i], cy = o[n + i], bw = o[2 * n + i], bh = o[3 * n + i];
    B.push({ x1: (cx - bw / 2 - ox) / r, y1: (cy - bh / 2 - oy) / r, x2: (cx + bw / 2 - ox) / r, y2: (cy + bh / 2 - oy) / r, g });
  }
  return B;
}
export function tekille(B, esik = 0.55) {
  const K = [];
  for (const b of [...B].sort((a, c) => c.g - a.g)) {
    const a = (b.x2 - b.x1) * (b.y2 - b.y1);
    if (!K.some(q => {
      const i = Math.max(0, Math.min(b.x2, q.x2) - Math.max(b.x1, q.x1)) * Math.max(0, Math.min(b.y2, q.y2) - Math.max(b.y1, q.y1));
      const qa = (q.x2 - q.x1) * (q.y2 - q.y1);
      return i / (a + qa - i) > esik || i / Math.min(a, qa) > 0.85;
    })) K.push(b);
  }
  return K;
}
/** Kutu içindeki elipste yeşil/turuncu/kırmızı piksel payları (HSV). Gölge ve parlama dışarıda bırakılır. */
export function renkPaylari(im, b) {
  let y = 0, t = 0, k = 0, top = 0;
  const cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2, rx = (b.x2 - b.x1) * 0.4, ry = (b.y2 - b.y1) * 0.4;
  const adim = Math.max(1, Math.floor(Math.max(rx, ry) / 32));
  for (let j = Math.max(0, Math.ceil(cy - ry)); j < Math.min(im.h, cy + ry); j += adim)
    for (let i = Math.max(0, Math.ceil(cx - rx)); i < Math.min(im.w, cx + rx); i += adim) {
      if (((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 > 1) continue;
      const p = (j * im.w + i) * 4, R = im.px[p], G = im.px[p + 1], B = im.px[p + 2];
      const M = Math.max(R, G, B), d = M - Math.min(R, G, B);
      if (M <= 35 || d / M <= 0.18) continue;
      let h = M === R ? ((G - B) / d) * 60 : M === G ? ((B - R) / d) * 60 + 120 : ((R - G) / d) * 60 + 240;
      if (h < 0) h += 360;
      if (h < 18 || h >= 330) k++; else if (h < 48) t++; else if (h < 170) y++; else continue;
      top++;
    }
  return top >= 20 ? { yesil: y / top, turuncu: t / top, kirmizi: k / top } : null;
}
async function siniflandir(motor, im, b, kontrol) {
  const bw = b.x2 - b.x1, bh = b.y2 - b.y1;
  const xa = Math.max(0, Math.floor(b.x1 - 0.1 * bw)), ya = Math.max(0, Math.floor(b.y1 - 0.1 * bh));
  const xb = Math.min(im.w, Math.floor(b.x2 + 0.1 * bw)), yb = Math.min(im.h, Math.floor(b.y2 + 0.1 * bh));
  const { p, e } = await motor.olgunluk(olcekle(im.px, im.w, im.h, xa, ya, xb - xa, yb - ya, KIRPMA, KIRPMA));
  let i = p.indexOf(Math.max(...p)), curuk = false;
  if (SINIF[i] === 'rotten') {
    // İkinci kontrol: gömme vektörü üzerinde lojistik regresyon (koyu kırmızı sağlam domatesleri ayıklar)
    let n = 0, s = 0;
    for (const v of e) n += v * v;
    n = Math.sqrt(n) || 1;
    for (let q = 0; q < e.length; q++) s += (e[q] / n) * kontrol.coef[q];
    curuk = 1 / (1 + Math.exp(-(s + kontrol.b))) >= 0.5;
    const sag = p.map((v, q) => (q === 3 ? -1 : v));
    i = sag.indexOf(Math.max(...sag));
  }
  return { sinif: SINIF[i], curuk, eminlik: curuk ? p[3] : p[i] };
}
/** Ana akış. motor: {tespit(Float32Array)→Float32Array, olgunluk(Float32Array)→{p,e}} */
export async function analizEt(motor, im, kontrol, mod = 'hizli', ilerleme = () => {}) {
  const { parca, esik } = AYAR[mod];
  let B = await bolgeTespit(motor, im, 0, 0, im.w, im.h, esik);
  ilerleme(parca > 1 ? 0.15 : 0.6);
  if (parca > 1) {
    const tw = Math.ceil(im.w / 1.75), th = Math.ceil(im.h / 1.75), e = 3;
    let n = 0;
    for (const y of [0, im.h - th]) for (const x of [0, im.w - tw]) {
      const T = await bolgeTespit(motor, im, x, y, tw, th, esik);
      for (const b of T) {
        // İç kenarda kesilen kutuları at: komşu parça o domatesi bütün görür
        if ((b.x1 <= e && x > 0) || (b.x2 >= tw - e && x + tw < im.w) || (b.y1 <= e && y > 0) || (b.y2 >= th - e && y + th < im.h)) continue;
        B.push({ x1: b.x1 + x, y1: b.y1 + y, x2: b.x2 + x, y2: b.y2 + y, g: b.g });
      }
      ilerleme(0.15 + 0.15 * ++n);
    }
  }
  B = tekille(B).map(b => ({ x1: Math.max(0, b.x1), y1: Math.max(0, b.y1), x2: Math.min(im.w, b.x2), y2: Math.min(im.h, b.y2), g: b.g }))
    .filter(b => b.x2 - b.x1 >= 6 && b.y2 - b.y1 >= 6);
  const D = [];
  for (const [i, b] of B.entries()) {
    const s = await siniflandir(motor, im, b, kontrol), renk = renkPaylari(im, b);
    // Model 3 olgunluk verir; "yarı olgun", ölçülen renk payına göre dönme/turuncu diye ayrılır.
    const olgunluk = s.sinif === 'raw' ? 'yesil' : s.sinif === 'ripe' ? 'kirmizi' : renk && renk.turuncu + renk.kirmizi < 0.5 ? 'donme' : 'turuncu';
    const r = v => Math.round(v * 10) / 10;
    D.push({ id: i + 1, x1: r(b.x1), y1: r(b.y1), x2: r(b.x2), y2: r(b.y2), guven: +b.g.toFixed(3), olgunluk, eminlik: +s.eminlik.toFixed(3), curuk: s.curuk, renk });
    ilerleme(Math.min(1, (parca > 1 ? 0.75 : 0.6) + ((parca > 1 ? 0.25 : 0.4) * (i + 1)) / B.length));
  }
  return D;
}

export const refMmPx = ref => {
  if (!ref?.mm || !ref.a || !ref.b) return null;
  const d = Math.hypot(ref.a[0] - ref.b[0], ref.a[1] - ref.b[1]);
  return d > 10 ? ref.mm / d : null;
};
/**
 * Boyut sınıfı. Referans yoksa SADECE fotoğraf içi göreli sınıf (medyana göre), mm verilmez.
 * Kenarda kesilen domatesler ölçülmez. Elle düzeltme (boyutElle) her zaman önceliklidir.
 */
export function boyutlandir(D, w, h, ref, esik = [55, 75]) {
  const mp = refMmPx(ref), k = Math.max(w, h) * 0.004;
  const cap = D.map(d => (d.x1 <= k || d.y1 <= k || d.x2 >= w - k || d.y2 >= h - k ? null : Math.max(d.x2 - d.x1, d.y2 - d.y1)));
  const s = cap.filter(v => v != null).sort((a, b) => a - b);
  const med = s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null;
  return D.map((d, i) => {
    let boyut = null, mm = null;
    if (cap[i] != null) {
      if (mp) { mm = cap[i] * mp; boyut = mm < esik[0] ? 'kucuk' : mm > esik[1] ? 'buyuk' : 'orta'; }
      else if (s.length >= 3) { const o = cap[i] / med; boyut = o < 0.8 ? 'kucuk' : o > 1.2 ? 'buyuk' : 'orta'; }
    }
    return { ...d, mm, boyut: d.boyutElle || boyut, kenar: cap[i] == null };
  });
}
export function ozetle(D, w, h, ref, esik) {
  const B = boyutlandir(D, w, h, ref, esik);
  const say = (a, f) => Object.fromEntries(a.map(x => [x, B.filter(d => f(d) === x).length]));
  const mm = B.filter(d => d.mm != null).map(d => d.mm), R = B.map(d => d.renk).filter(Boolean);
  const px = B.filter(d => !d.kenar).map(d => Math.max(d.x2 - d.x1, d.y2 - d.y1));
  const ort = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  return {
    kutular: B, toplam: B.length,
    olgunluk: say(['yesil', 'donme', 'turuncu', 'kirmizi'], d => d.olgunluk),
    kalibre: say(['kucuk', 'orta', 'buyuk'], d => d.boyut), olculmeyen: B.filter(d => !d.boyut).length,
    curuk: B.filter(d => d.curuk).length, lekeli: B.filter(d => d.leke?.length || d.lekeElle).length, lekeBakilan: B.filter(d => d.leke != null || d.lekeElle != null).length, ortMm: ort(mm), ortKareYuzde: px.length ? (ort(px) / Math.max(w, h)) * 100 : null,
    renk: R.length ? { yesil: ort(R.map(r => r.yesil)), turuncu: ort(R.map(r => r.turuncu)), kirmizi: ort(R.map(r => r.kirmizi)) } : null,
    duzeltilen: B.filter(d => d.elle || d.boyutElle).length,
  };
}
