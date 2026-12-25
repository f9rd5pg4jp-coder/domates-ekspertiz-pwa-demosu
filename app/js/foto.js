// Fotoğraf: okuma, küçültme, model indirme, analiz çağrısı ve işaretli çizim
import { boyutlandir } from './analiz.js';
import { BUYUK } from './surum.js';
const EN_UZUN = 2048;
export const imgYukle = blob => new Promise((ok, no) => {
  const u = URL.createObjectURL(blob), i = new Image();
  i.onload = () => { ok(i); setTimeout(() => URL.revokeObjectURL(u), 1000); };
  i.onerror = () => { URL.revokeObjectURL(u); no(new Error('Fotoğraf okunamadı. JPEG veya PNG deneyin.')); };
  i.src = u;
});
const tuval = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
export async function fotoKucult(dosya, enUzun = EN_UZUN, kalite = 0.86) {
  const i = await imgYukle(dosya), o = Math.min(1, enUzun / Math.max(i.naturalWidth, i.naturalHeight));
  const c = tuval(Math.round(i.naturalWidth * o), Math.round(i.naturalHeight * o));
  c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', kalite));
  const s = { blob, w: c.width, h: c.height };
  c.width = c.height = 0; // iOS tuval belleğini bırak
  if (!blob) throw new Error('Fotoğraf dönüştürülemedi (bellek yetersiz olabilir).');
  return s;
}

// ---- Büyük dosyalar (model + çalışma motoru): ayrı önbellek, ilerleme göstergeli
const kok = new URL('../', import.meta.url);
export async function modelDurumu() {
  if (!('caches' in window)) return { hazir: false, desteksiz: true };
  const c = await caches.open(BUYUK.onbellek);
  const v = await Promise.all(BUYUK.dosyalar.map(d => c.match(new URL(d.yol, kok).href)));
  return { hazir: v.every(Boolean), eksik: BUYUK.dosyalar.filter((_, i) => !v[i]) };
}
let indirme;
export function modelIndir(ilerleme = () => {}) {
  return (indirme ||= (async () => {
    const { eksik = [], desteksiz } = await modelDurumu();
    if (desteksiz) throw new Error('Tarayıcı çevrimdışı önbelleği desteklemiyor.');
    const c = await caches.open(BUYUK.onbellek), top = BUYUK.dosyalar.reduce((a, d) => a + d.boyut, 0);
    let inen = top - eksik.reduce((a, d) => a + d.boyut, 0);
    ilerleme(inen / top);
    for (const d of eksik) {
      const u = new URL(d.yol, kok).href, r = await fetch(u, { cache: 'no-cache' });
      if (!r.ok) throw new Error(`İndirilemedi: ${d.yol} (${r.status})`);
      const oku = r.body.getReader(), p = [];
      let n = 0;
      for (;;) { const { done, value } = await oku.read(); if (done) break; p.push(value); n += value.length; ilerleme((inen + n) / top); }
      if (n !== d.boyut) throw new Error('Dosya eksik indi: ' + d.yol);
      inen += n;
      await c.put(u, new Response(new Blob(p), { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream', 'Content-Length': String(n) } }));
    }
  })().finally(() => (indirme = null)));
}

let isci, bosta, sira = Promise.resolve();
export function fotoAnaliz(foto, mod, ilerleme) {
  const is = () => calistir(foto, mod, ilerleme);
  return (sira = sira.then(is, is));
}
async function calistir(foto, mod, ilerleme) {
  clearTimeout(bosta);
  const i = await imgYukle(foto.blob), c = tuval(foto.w, foto.h), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(i, 0, 0, foto.w, foto.h);
  const px = x.getImageData(0, 0, foto.w, foto.h).data.buffer;
  c.width = c.height = 0;
  isci ||= new Worker(new URL('./analiz-worker.js', import.meta.url), { type: 'module' });
  const kapat = () => { isci?.terminate(); isci = null; };
  try {
    return await new Promise((ok, no) => {
      isci.onmessage = ({ data: d }) => (d.hata ? no(new Error(d.hata)) : d.sonuc ? ok(d) : ilerleme?.(d.ilerleme));
      isci.onerror = e => { e.preventDefault?.(); no(new Error('Analiz motoru başlatılamadı. ' + (e.message || ''))); };
      isci.postMessage({ px, w: foto.w, h: foto.h, mod }, [px]);
    });
  } catch (e) { kapat(); throw e; } finally { if (isci) bosta = setTimeout(kapat, 60000); }
}

export const RENK = { yesil: '#2e9e44', donme: '#c2b100', turuncu: '#f08a00', kirmizi: '#dc2626' };
/** Fotoğrafı ve analiz işaretlerini çizer. Ekranda ve PDF'te aynı fonksiyon kullanılır. */
export async function fotoCiz(c, f, { esik, enUzun = 2048, secili, img } = {}) {
  img ||= await imgYukle(f.blob);
  const o = Math.min(1, enUzun / Math.max(f.w, f.h)), x = c.getContext('2d');
  c.width = Math.round(f.w * o); c.height = Math.round(f.h * o);
  x.drawImage(img, 0, 0, c.width, c.height);
  const u = Math.max(c.width, c.height) / 1000;
  x.font = `600 ${17 * u}px system-ui, sans-serif`; x.textBaseline = 'middle';
  const etiket = (t, px, py, renk) => {
    const g = x.measureText(t).width + 8 * u, y = Math.max(0, Math.min(c.height - 22 * u, py)), q = Math.max(0, Math.min(c.width - g, px));
    x.fillStyle = renk; x.fillRect(q, y, g, 22 * u); x.fillStyle = '#fff'; x.fillText(t, q + 4 * u, y + 11.5 * u);
  };
  if (f.analiz) for (const [i, d] of boyutlandir(f.analiz.kutular, f.w, f.h, f.ref, esik).entries()) {
    const r = d.curuk ? '#7e22ce' : RENK[d.olgunluk], X = d.x1 * o, Y = d.y1 * o, W = (d.x2 - d.x1) * o, H = (d.y2 - d.y1) * o;
    x.lineWidth = (secili === i ? 8 : 5) * u; x.strokeStyle = 'rgba(255,255,255,.85)'; x.strokeRect(X, Y, W, H);
    x.lineWidth = (secili === i ? 5 : 3) * u; x.strokeStyle = r; x.strokeRect(X, Y, W, H);
    const b = { kucuk: 'K', orta: 'O', buyuk: 'B' }[d.boyut] || '';
    etiket(`${i + 1}${b && ' ' + b}${d.mm ? ' ' + Math.round(d.mm) + 'mm' : ''}`, X, Y - 22 * u, r);
  }
  for (const d of f.analiz?.kutular || []) for (const l of d.lekeElle === false ? [] : d.leke || []) {
    const X = l.x1 * o - 3 * u, Y = l.y1 * o - 3 * u, W = (l.x2 - l.x1) * o + 6 * u, H = (l.y2 - l.y1) * o + 6 * u;
    for (const [r, w] of [['#fff', 4.5], ['#c026d3', 2.5]]) { x.strokeStyle = r; x.lineWidth = w * u; x.strokeRect(X, Y, W, H); }
  }
  const Y = f.yaprak?.bolgeler || []; // her bölge şüpheliyse etiket bilgi taşımaz, çizilmez
  if (Y.some(b => b.sinif === 'saglikli')) for (const b of Y) if (b.sinif !== 'saglikli') {
    const r = b.sinif === 'leke' ? '#c2410c' : '#a16207', X = ((b.x1 + b.x2) / 2) * o, Y = ((b.y1 + b.y2) / 2) * o;
    etiket(b.sinif === 'leke' ? 'Leke' : 'Renk', X - 14 * u, Y, r); // bölgenin ortası; yaprağı kapatmasın diye çerçeve çizilmez
  }
  for (const m of f.isaretler || []) {
    const X = m.x * o, Y = m.y * o;
    for (const [r, w] of [['#fff', 7], ['#111', 3.5]]) { x.strokeStyle = r; x.lineWidth = w * u; x.beginPath(); x.arc(X, Y, 22 * u, 0, 7); x.stroke(); }
    etiket(m.tur, X + 24 * u, Y - 11 * u, '#111');
  }
  if (f.ref?.a) {
    const n = [f.ref.a, f.ref.b].filter(Boolean).map(p => p.map(v => v * o));
    for (const [r, w] of [['#fff', 8], ['#0ea5e9', 4]]) {
      x.strokeStyle = r; x.lineWidth = w * u; x.beginPath();
      n.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke();
      n.forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 9 * u, 0, 7); x.stroke(); });
    }
    if (n[1]) etiket(`${String(f.ref.mm).replace('.', ',')} mm`, (n[0][0] + n[1][0]) / 2, (n[0][1] + n[1][1]) / 2 + 8 * u, '#0369a1');
  }
}
