// Kayıt modeli, sabit listeler ve özet fonksiyonları
import { yuzdele } from './sayi.js';
import { ozetle, refMmPx } from './analiz.js';
export const KONTROL = {
  yaprak: { ad: 'Yaprak', soru: 'Yaprakta gördüklerinizi işaretleyin', maddeler: ['Sararma', 'Lekelenme', 'Kuruma', 'Kıvrılma', 'Yaprak kaybı'] },
  govde: { ad: 'Gövde', soru: 'Gövdede gördüklerinizi işaretleyin', maddeler: ['Çatlak', 'Yara', 'Kararma', 'Yumuşama', 'Çürüme'] },
  meyve: { ad: 'Meyve', soru: 'Meyvede gördüklerinizi işaretleyin', maddeler: ['Çatlama', 'Yumuşama', 'Çökük lekeler', 'Çürüme', 'Güneş yanığı', 'Düzensiz olgunlaşma', 'Renk bozukluğu'] },
  ic: { ad: 'İç kalite', soru: 'Kestiğiniz örnekte gördüklerinizi işaretleyin', maddeler: ['İç çürüme', 'İç boşluk', 'Yumuşama', 'Renk bozukluğu', 'Anormal doku', 'Koku'] },
};
export const SIDDET = [['hafif', 'Hafif'], ['orta', 'Orta'], ['agir', 'Ağır']];
export const FOTO_TUR = { yaprak: 'Yaprak', govde: 'Gövde', meyve: 'Domates', sera: 'Sera genel', bitki: 'Tek bitki', ic: 'İç kesit' };
export const ANALIZLI = ['meyve', 'sera', 'bitki'];
export const YAPRAK_SONUC = { leke: 'Leke belirtisi var', renk: 'Sararma / renk veya kıvrılma belirtisi var', supheli: 'Küçük bir bölgede şüphe var', saglikli: 'Belirgin sorun görülmedi', yok: 'Yaprak bulunamadı' };
export const OLGUNLUK = [['yesil', 'Yeşil'], ['donme', 'Dönmeye başlamış'], ['turuncu', 'Turuncu'], ['kirmizi', 'Kırmızı']];
export const KALIBRE = [['kucuk', 'Küçük'], ['orta', 'Orta'], ['buyuk', 'Büyük']];
export const BELIRTI = ['Çatlak', 'Leke', 'Çürüme'];
export const TESHIS = 'Görsel belirtiler kesin hastalık teşhisi değildir. Kesin teşhis için ziraat mühendisi veya laboratuvar incelemesi gerekir.';
export const TEMSIL = 'Bu bir tahmindir: örneklenen bitkilerin bütün serayı temsil ettiği varsayılır. Örnekleri seranın farklı sıralarından ve noktalarından alın. Kesin miktar ancak tartımla bilinir.';
const bugun = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
export const kimlik = () => (crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2));
export const yeniKayit = (id = kimlik(), uzman = '') => ({
  id, olusturma: Date.now(), guncelleme: Date.now(), uretici: '', telefon: '', konum: '', gps: null, buyukluk: null, buyuklukBirim: 'dekar', toplamBitki: null, incelenenBitki: null, tarih: bugun(), uzman,
  kontrol: Object.fromEntries(Object.keys(KONTROL).map(k => [k, { durum: null, belirti: {}, not: '' }])),
  olgunluk: { kaynak: 'foto', elle: { yesil: 0, donme: 0, turuncu: 0, kirmizi: 0 } }, kalibre: { kaynak: 'foto', elle: { kucuk: 0, orta: 0, buyuk: 0 } },
  brix: { durum: null, ornek: [] },
  tonaj: { kaynak: 'foto', uygunSinif: ['donme', 'turuncu', 'kirmizi'], meyveDuz: null, agirlikDuz: null, foto: null, meyveOrnek: [], meyveOrt: null, agirlikOrnek: [], agirlikOrt: null, uygunOran: null, fire: null, gercekTartim: null },
  fiyat: { istenen: null, teklif: null, satis: null, nakliye: { v: null, b: 'toplam' }, iscilik: { v: null, b: 'toplam' }, diger: { v: null, b: 'toplam' }, hedef: { v: null, b: 'yuzde' }, esas: 'tartilan', dusuk: 20, yuksek: 20 },
  not: '',
});
export const fotoOzet = (f, esik) => (f.analiz ? ozetle(f.analiz.kutular, f.w, f.h, f.ref, esik) : null);
export function topluOzet(fotolar, esik) {
  const O = fotolar.map(f => fotoOzet(f, esik)).filter(Boolean);
  if (!O.length) return null;
  const t = (a, k) => Object.fromEntries(a.map(([x]) => [x, O.reduce((s, o) => s + o[k][x], 0)]));
  return { foto: O.length, toplam: O.reduce((s, o) => s + o.toplam, 0), curuk: O.reduce((s, o) => s + o.curuk, 0), lekeli: O.reduce((s, o) => s + o.lekeli, 0), lekeBakilan: O.reduce((s, o) => s + o.lekeBakilan, 0), olgunluk: t(OLGUNLUK, 'olgunluk'), kalibre: t(KALIBRE, 'kalibre') };
}
/** Yaklaşık ağırlık (g): kutunun iki kenarından elipsoit hacmi × 0,97 g/cm³. Etiketli tartımla DOĞRULANMADI. */
export const agirlikTahmin = (enMm, boyMm) => 0.97 * (Math.PI / 6) * Math.pow((enMm * boyMm) / 100, 1.5);
/**
 * Fotoğraflardan tonaj girdileri. Yalnızca kaç bitki göründüğü bilinen fotoğraflar meyve sayısına girer.
 * Uzman görünmeyen (arkadaki) domatesleri yazdıysa eklenir; toplam / görünen oranı, yazılmayan fotoğraflara da uygulanır.
 */
export function fotoTonaj(fotolar, esik) {
  const T = topluOzet(fotolar, esik);
  if (!T) return null;
  const B = fotolar.filter(f => f.analiz && f.tur !== 'meyve' && f.bitkiSay > 0).map(f => ({ gor: f.analiz.kutular.length, bitki: f.bitkiSay, el: f.arkada != null ? f.analiz.kutular.length + f.arkada : null }));
  const E = B.filter(b => b.el != null && b.gor > 0), top = (L, k) => L.reduce((a, b) => a + b[k], 0);
  const katsayi = E.length ? top(E, 'el') / top(E, 'gor') : null, bitki = top(B, 'bitki');
  const g = fotolar.flatMap(f => { const m = refMmPx(f.ref); return m && f.analiz ? fotoOzet(f, esik).kutular.filter(d => d.mm != null).map(d => agirlikTahmin((d.x2 - d.x1) * m, (d.y2 - d.y1) * m)) : []; });
  return { ...T, bitki, bitkiFoto: B.length, gorunen: top(B, 'gor'), katsayi, meyve: bitki ? B.reduce((a, b) => a + (b.el ?? b.gor * (katsayi ?? 1)), 0) / bitki : null, agirlik: g.length ? g.reduce((a, b) => a + b, 0) / g.length : null, agirlikAdet: g.length };
}
/** Geçerli dağılım: elle girildiyse o (toplam 100 olmalı), değilse fotoğraf analizinden. */
export function dagilim(k, alan, toplu) {
  if (k[alan].kaynak === 'elle') return Object.values(k[alan].elle).reduce((a, b) => a + b, 0) === 100 ? { yuzde: k[alan].elle, kaynak: 'Uzman girişi' } : null;
  const y = toplu && yuzdele(toplu[alan]);
  return y ? { yuzde: y, kaynak: `Fotoğraf analizi (${toplu.foto} fotoğraf)` } : null;
}
