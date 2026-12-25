// Tonaj ve fiyat hesapları — saf fonksiyonlar, test/hesap.test.mjs ile sınanır.
import { dagilim } from './kayit.js';
export const ortalama = a => {
  const g = (a || []).filter(x => typeof x === 'number' && Number.isFinite(x));
  return g.length ? g.reduce((x, y) => x + y, 0) / g.length : null;
};
const dolu = (...x) => x.every(v => typeof v === 'number' && Number.isFinite(v) && v >= 0);
const oran = v => v >= 0 && v <= 100;

/**
 * Hesaba giren dört değer ve kaynağı ('foto' | 'uzman'). Fotoğraf kipinde uzmanın yazdığı değer önceliklidir.
 * kaynak alanı olmayan eski kayıtlar elle giriş sayılır.
 */
export function degerler(k) {
  const t = k.tonaj, F = t.kaynak === 'foto' ? t.foto : null, d = (el, foto) => (el != null ? { v: el, k: 'uzman' } : foto != null ? { v: foto, k: 'foto' } : { v: null, k: null });
  if (t.kaynak !== 'foto') return { meyve: d(ortalama(t.meyveOrnek) ?? t.meyveOrt), agirlik: d(ortalama(t.agirlikOrnek) ?? t.agirlikOrt), uygun: d(t.uygunOran), fire: d(t.fire) };
  const o = dagilim(k, 'olgunluk', F);
  return { meyve: d(t.meyveDuz, F?.meyve), agirlik: d(t.agirlikDuz, F?.agirlik), uygun: d(t.uygunOran, o && t.uygunSinif.reduce((a, s) => a + o.yuzde[s], 0)), fire: d(t.fire, F?.toplam ? Math.round((F.curuk / F.toplam) * 1000) / 10 : null) };
}

export function tonajEksik(k) {
  const e = [], d = degerler(k), f = k.tonaj.kaynak === 'foto';
  if (!(k.toplamBitki > 0)) e.push('Toplam bitki sayısı');
  if (!(d.meyve.v > 0)) e.push('Bitki başına meyve sayısı' + (f ? ' (tek bitki fotoğrafı çekin veya yazın)' : ''));
  if (!(d.agirlik.v > 0)) e.push('Ortalama meyve ağırlığı' + (f ? ' (referans ölçülü fotoğraf çekin veya yazın)' : ''));
  if (d.uygun.v == null || !oran(d.uygun.v)) e.push('Hasada uygun oran (0–100)');
  if (d.fire.v == null || !oran(d.fire.v)) e.push('Fire oranı (0–100)');
  return e;
}
export function tonajHesapla(k) {
  if (tonajEksik(k).length) return null;
  const d = degerler(k);
  const meyveAdet = k.toplamBitki * d.meyve.v;
  const toplamKg = (meyveAdet * d.agirlik.v) / 1000;
  const uygunKg = (toplamKg * d.uygun.v) / 100;
  const fireKg = (uygunKg * d.fire.v) / 100;
  const satilabilirKg = uygunKg - fireKg;
  return { meyveAdet, toplamKg, uygunKg, fireKg, satilabilirKg, tonaj: toplamKg / 1000, satilabilirTon: satilabilirKg / 1000 };
}

// Gider: {v, b} → b: 'toplam' (₺) veya 'kg' (alınan kg başına ₺)
const giderTL = (g, kg) => (g?.v == null ? 0 : g.b === 'kg' ? g.v * kg : g.v);

export function fiyatEksik(k) {
  const e = tonajEksik(k).length ? ['Tonaj bilgileri'] : [];
  if (k.fiyat.teklif == null) e.push('Teklif edilen alım fiyatı');
  if (k.fiyat.satis == null) e.push('Beklenen satış fiyatı');
  return e;
}
/** Tek senaryo. uygunKg: hasat edilip tartılan miktar. fiyat: BÜTÜN ürün için tek ₺/kg. */
export function senaryo(f, fireOran, uygunKg, fiyat = f.teklif) {
  const fireKg = (uygunKg * fireOran) / 100;
  const satilabilirKg = uygunKg - fireKg;
  const odenenKg = f.esas === 'satilabilir' ? satilabilirKg : uygunKg;
  const alim = odenenKg * fiyat;
  const nakliye = giderTL(f.nakliye, uygunKg), iscilik = giderTL(f.iscilik, uygunKg), diger = giderTL(f.diger, uygunKg);
  const gider = nakliye + iscilik + diger;
  const gelir = satilabilirKg * f.satis;
  const maliyet = alim + gider;
  const kar = gelir - maliyet;
  const h = f.hedef?.v ?? 0;
  // Hedef ₺ ise: alım ≤ gelir − gider − hedef. Hedef % ise (maliyet üzerinden): maliyet ≤ gelir / (1 + %).
  const azamiAlim = f.hedef?.b === 'yuzde' ? gelir / (1 + h / 100) - gider : gelir - gider - h;
  const azamiFiyat = odenenKg > 0 ? azamiAlim / odenenKg : null;
  const basabas = odenenKg > 0 ? (gelir - gider) / odenenKg : null;
  return { uygunKg, fireKg, satilabilirKg, odenenKg, fiyat, alim, nakliye, iscilik, diger, gider, maliyet, gelir, kar, karYuzde: maliyet > 0 ? (kar / maliyet) * 100 : null, azamiFiyat, basabas };
}
export function fiyatHesapla(k) {
  if (fiyatEksik(k).length) return null;
  const t = tonajHesapla(k), f = k.fiyat;
  const c = o => senaryo(f, degerler(k).fire.v, t.uygunKg * o);
  return { dusuk: c(1 - (f.dusuk ?? 20) / 100), normal: c(1), yuksek: c(1 + (f.yuksek ?? 20) / 100) };
}
export function gercekSapma(k) {
  const t = tonajHesapla(k), g = k.tonaj.gercekTartim;
  return t && dolu(g) && g > 0 && t.uygunKg > 0 ? { gercek: g, fark: g - t.uygunKg, yuzde: ((g - t.uygunKg) / t.uygunKg) * 100 } : null;
}
