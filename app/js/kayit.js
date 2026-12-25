// Kayıt modeli, sabit listeler ve özet fonksiyonları
import { yuzdele } from './sayi.js';
import { ozetle } from './analiz.js';
export const KONTROL = {
  yaprak: { ad: 'Yaprak', soru: 'Yaprakta gördüklerinizi işaretleyin', maddeler: ['Sararma', 'Lekelenme', 'Kuruma', 'Kıvrılma', 'Yaprak kaybı'] },
  govde: { ad: 'Gövde', soru: 'Gövdede gördüklerinizi işaretleyin', maddeler: ['Çatlak', 'Yara', 'Kararma', 'Yumuşama', 'Çürüme'] },
  meyve: { ad: 'Meyve', soru: 'Meyvede gördüklerinizi işaretleyin', maddeler: ['Çatlama', 'Yumuşama', 'Çökük lekeler', 'Çürüme', 'Güneş yanığı', 'Düzensiz olgunlaşma', 'Renk bozukluğu'] },
  ic: { ad: 'İç kalite', soru: 'Kestiğiniz örnekte gördüklerinizi işaretleyin', maddeler: ['İç çürüme', 'İç boşluk', 'Yumuşama', 'Renk bozukluğu', 'Anormal doku', 'Koku'] },
};
export const SIDDET = [['hafif', 'Hafif'], ['orta', 'Orta'], ['agir', 'Ağır']];
export const FOTO_TUR = { yaprak: 'Yaprak', govde: 'Gövde', meyve: 'Domates', sera: 'Sera genel', ic: 'İç kesit' };
export const ANALIZLI = ['meyve', 'sera'];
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
  tonaj: { meyveOrnek: [], meyveOrt: null, agirlikOrnek: [], agirlikOrt: null, uygunOran: null, fire: null, gercekTartim: null },
  fiyat: { istenen: null, teklif: null, satis: null, nakliye: { v: null, b: 'toplam' }, iscilik: { v: null, b: 'toplam' }, diger: { v: null, b: 'toplam' }, hedef: { v: null, b: 'yuzde' }, esas: 'tartilan', dusuk: 20, yuksek: 20 },
  not: '',
});
export const fotoOzet = (f, esik) => (f.analiz ? ozetle(f.analiz.kutular, f.w, f.h, f.ref, esik) : null);
export function topluOzet(fotolar, esik) {
  const O = fotolar.map(f => fotoOzet(f, esik)).filter(Boolean);
  if (!O.length) return null;
  const t = (a, k) => Object.fromEntries(a.map(([x]) => [x, O.reduce((s, o) => s + o[k][x], 0)]));
  return { foto: O.length, toplam: O.reduce((s, o) => s + o.toplam, 0), curuk: O.reduce((s, o) => s + o.curuk, 0), olgunluk: t(OLGUNLUK, 'olgunluk'), kalibre: t(KALIBRE, 'kalibre') };
}
/** Geçerli dağılım: elle girildiyse o (toplam 100 olmalı), değilse fotoğraf analizinden. */
export function dagilim(k, alan, toplu) {
  if (k[alan].kaynak === 'elle') return Object.values(k[alan].elle).reduce((a, b) => a + b, 0) === 100 ? { yuzde: k[alan].elle, kaynak: 'Uzman girişi' } : null;
  const y = toplu && yuzdele(toplu[alan]);
  return y ? { yuzde: y, kaynak: `Fotoğraf analizi (${toplu.foto} fotoğraf)` } : null;
}
