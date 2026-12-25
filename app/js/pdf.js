// PDF raporu (jsPDF, tamamen cihazda). Türkçe harfler için gömülü Fira Sans.
import { KONTROL, SIDDET, FOTO_TUR, OLGUNLUK, KALIBRE, TESHIS, TEMSIL, YAPRAK_SONUC, fotoOzet, topluOzet, dagilim } from './kayit.js';
import { sayi, para, tarihYaz, girdi } from './sayi.js';
import * as H from './hesap.js';
import { fotoCiz } from './foto.js';
import { yaprakOzet } from './leke.js';
const b64 = b => new Promise(r => { const o = new FileReader(); o.onload = () => r(o.result.split(',')[1]); o.readAsDataURL(b); });
async function yukle() {
  if (!window.jspdf) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('../vendor/jspdf.umd.min.js', import.meta.url).href; s.onload = ok; s.onerror = () => no(new Error('PDF bileşeni yüklenemedi.')); document.head.append(s); });
  return Promise.all(['Regular', 'SemiBold'].map(async k => b64(await (await fetch(new URL(`../font/FiraSans-${k}.ttf`, import.meta.url))).blob())));
}
const YESIL = [28, 107, 58], YAZI = [23, 35, 26], SOLUK = [85, 99, 90], CIZGI = [213, 220, 210];
const temiz = s => String(s ?? '').replace(/[^\u0020-\u017F\n‐-•…₺−≈≤≥²×]/gu, ''); // fontta olmayan simgeler (emoji vb.)
export async function pdfOlustur(k, fotolar, { esik }) {
  const [n, b] = await yukle();
  const d = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
  d.addFileToVFS('n.ttf', n); d.addFont('n.ttf', 'F', 'normal'); d.addFileToVFS('b.ttf', b); d.addFont('b.ttf', 'F', 'bold');
  d.setProperties({ title: `Domates ekspertiz raporu – ${k.uretici || ''}`, creator: 'Domates Ekspertiz' });
  const S = 15, G = 180, ALT = 280;
  let y = 0;
  const yaz = (t, x, yy, { b = false, p = 10, r = YAZI, a = 'left', g } = {}) => { d.setFont('F', b ? 'bold' : 'normal').setFontSize(p).setTextColor(...r); const L = g ? d.splitTextToSize(temiz(t), g) : [temiz(t)]; d.text(L, x, yy, { align: a, lineHeightFactor: 1.3 }); return L.length * p * 0.3528 * 1.3; };
  const boy = (t, p, g, b) => { d.setFont('F', b ? 'bold' : 'normal').setFontSize(p); return d.splitTextToSize(temiz(t), g).length * p * 0.3528 * 1.3; };
  const yer = h => { if (y + h > ALT) { d.addPage(); y = 18; } };
  const bolum = (t, h = 22) => { yer(h); y += 4; d.setFillColor(...YESIL).rect(S, y - 4.2, 1.6, 6, 'F'); yaz(t, S + 4, y, { b: true, p: 12.5, r: YESIL }); y += 7; };
  const satir = (e, v, o = {}) => { const h = Math.max(6.2, boy(v, 10, 108, o.b) + 2.2); yer(h); yaz(e, S, y, { r: SOLUK }); yaz(v, S + 70, y, { g: 108, ...o }); d.setDrawColor(...CIZGI).setLineWidth(0.15).line(S, y + h - 4.2, S + G, y + h - 4.2); y += h; };
  const paragraf = (t, o = {}) => { const p = o.p || 9; for (const s of d.setFont('F', 'normal').setFontSize(p).splitTextToSize(temiz(t), G)) { yer(5); yaz(s, S, y, { p, r: SOLUK, ...o, g: undefined }); y += p * 0.3528 * 1.35; } y += 2; };

  d.setFillColor(...YESIL).rect(0, 0, 210, 32, 'F');
  yaz('DOMATES EKSPERTİZ RAPORU', S, 15, { b: true, p: 18, r: [255, 255, 255] });
  yaz(`Ekspertiz tarihi: ${tarihYaz(k.tarih)}    Uzman: ${k.uzman || '—'}`, S, 24, { p: 10.5, r: [255, 255, 255] });
  y = 42;
  const T = topluOzet(fotolar, esik), t = H.tonajHesapla(k), f = H.fiyatHesapla(k), bx = H.ortalama(k.brix.ornek);
  // Öne çıkan üç değer
  const kutu = (i, e, v, r = YAZI) => { const x = S + i * 61; d.setDrawColor(...CIZGI).setFillColor(244, 246, 241).roundedRect(x, y - 4, 58, 20, 2, 2, 'FD'); yaz(e, x + 4, y + 2, { p: 8.5, r: SOLUK }); yaz(v, x + 4, y + 11, { b: true, p: 14, r }); };
  kutu(0, 'Satılabilir ürün (tahmin)', t ? `${sayi(t.satilabilirTon, 2)} ton` : 'Eksik bilgi'); kutu(1, 'Tek alım fiyatı', k.fiyat.teklif != null ? `${para(k.fiyat.teklif, 2)} / kg` : 'Girilmedi');
  kutu(2, f && f.normal.kar < 0 ? 'Net zarar (tahmin)' : 'Net kâr (tahmin)', f ? para(f.normal.kar) : 'Eksik bilgi', f && f.normal.kar < 0 ? [185, 28, 28] : YAZI);
  y += 23;

  bolum('Üretici ve sera');
  satir('Üretici', k.uretici || '—', { b: true }); satir('Telefon', k.telefon || '—');
  satir('Sera konumu', [k.konum, k.gps && `GPS ${k.gps.enlem.toFixed(5)}, ${k.gps.boylam.toFixed(5)} (±${Math.round(k.gps.dogruluk)} m)`].filter(Boolean).join('\n') || '—');
  satir('Sera büyüklüğü', k.buyukluk != null ? `${sayi(k.buyukluk, 2)} ${k.buyuklukBirim}` : '—'); satir('Toplam / incelenen bitki', `${sayi(k.toplamBitki)} / ${sayi(k.incelenenBitki)}`);

  bolum('Yaprak, gövde, meyve ve iç kalite');
  for (const [a, o] of Object.entries(KONTROL)) {
    const q = k.kontrol[a], v = Object.entries(q.belirti).map(([m, s]) => `${m} (${SIDDET.find(x => x[0] === s)[1].toLocaleLowerCase('tr')})`).join(', ');
    satir(o.ad, [v || { temiz: 'Sorun görülmedi', yok: 'Örnek kesilmedi' }[q.durum] || 'Değerlendirilmedi', q.not].filter(Boolean).join('\n'));
  }
  y += 1; paragraf(TESHIS, { p: 8.5 });

  bolum('Olgunluk, kalibre ve Brix', 40);
  for (const [a, e, L, R] of [['olgunluk', 'Olgunluk', OLGUNLUK, [[46, 158, 68], [194, 177, 0], [240, 138, 0], [220, 38, 38]]], ['kalibre', 'Kalibre', KALIBRE, [[127, 178, 229], [59, 125, 196], [23, 74, 130]]]]) {
    const g = dagilim(k, a, T);
    if (!g) { satir(e, 'Girilmedi'); continue; }
    yer(18); yaz(e, S, y, { b: true }); yaz('Kaynak: ' + g.kaynak, S + G, y, { a: 'right', p: 8.5, r: SOLUK }); y += 2.5;
    let x = S; L.forEach(([q], i) => { const w = (G * g.yuzde[q]) / 100; if (w) d.setFillColor(...R[i]).rect(x, y, w, 5, 'F'); x += w; }); y += 9.5;
    x = S; L.forEach(([q, ad], i) => { d.setFillColor(...R[i]).rect(x, y - 2.6, 3, 3, 'F'); const s = `${ad} %${g.yuzde[q]}`; yaz(s, x + 4.5, y, { p: 9 }); x += 4.5 + d.getTextWidth(s) + 7; }); y += 8;
  }
  satir('Brix', k.brix.durum === 'yok' ? 'Ölçüm yapılmadı' : bx != null ? `Ortalama °${sayi(bx, 1)}  (${k.brix.ornek.length} örnek: ${k.brix.ornek.map(girdi).join(' – ')})` : 'Girilmedi');

  bolum('Tahmini miktar');
  const dg = H.degerler(k), fk = k.tonaj.kaynak === 'foto', ft = k.tonaj.foto, kay = x => (x.k === 'foto' ? 'fotoğraftan tahmin' : 'uzman girişi');
  if (t) {
    satir('Hesap yöntemi', fk ? 'Fotoğraftan (uzman düzeltmesiyle)' : 'Elle giriş');
    satir('Bitki başına ortalama meyve', `${sayi(dg.meyve.v, 1)} adet` + (fk ? ` (${kay(dg.meyve)}${dg.meyve.k === 'foto' ? `: ${sayi(ft.bitki)} bitki, ${sayi(ft.gorunen)} görünen domates; ${ft.katsayi != null ? `uzmanın bildirdiği görünmeyenler eklendi, ×${sayi(ft.katsayi, 2)}` : 'yaprak arkası düzeltmesi YOK, gerçek sayı daha yüksek olabilir'}` : ''})` : k.tonaj.meyveOrnek.length ? ` (${k.tonaj.meyveOrnek.length} örnek)` : ''));
    satir('Ortalama meyve ağırlığı', `${sayi(dg.agirlik.v, 1)} g` + (fk ? ` (${kay(dg.agirlik)}${dg.agirlik.k === 'foto' ? `: ${sayi(ft.agirlikAdet)} domatesin boyutundan yaklaşık` : ''})` : k.tonaj.agirlikOrnek.length ? ` (${k.tonaj.agirlikOrnek.length} örnek)` : ''));
    satir('Tahmini toplam meyve', `${sayi(t.meyveAdet)} adet`); satir('Tahmini toplam ürün', `${sayi(t.toplamKg)} kg  (${sayi(t.tonaj, 2)} ton)`); satir(`Hasada uygun (%${sayi(dg.uygun.v, 1)})`, `${sayi(t.uygunKg)} kg` + (fk ? ` (${kay(dg.uygun)})` : '')); satir(`Fire (%${sayi(dg.fire.v, 1)})`, `${sayi(t.fireKg)} kg` + (fk ? ` (${dg.fire.k === 'foto' ? 'yalnızca görünen çürük şüphesi' : 'uzman girişi'})` : '')); satir('Satılabilir', `${sayi(t.satilabilirKg)} kg`, { b: true });
  } else satir('Tonaj', 'Hesaplanmadı. Eksik: ' + H.tonajEksik(k).join(', '));
  const gs = H.gercekSapma(k);
  if (k.tonaj.gercekTartim != null) satir('Gerçek tartım (kantar)', `${sayi(k.tonaj.gercekTartim)} kg` + (gs ? `  (hasada uygun tahmine göre ${gs.fark < 0 ? '−' : '+'}%${sayi(Math.abs(gs.yuzde), 1)})` : ''), { b: true });
  y += 1; paragraf(TEMSIL, { p: 8.5 });

  bolum('Alım fiyatı, maliyet ve kâr');
  const F = k.fiyat;
  satir('Üreticinin istediği fiyat', F.istenen != null ? `${para(F.istenen, 2)} / kg` : '—'); satir('Teklif edilen TEK alım fiyatı', F.teklif != null ? `${para(F.teklif, 2)} / kg (bütün ürün için)` : '—', { b: true }); satir('Beklenen satış fiyatı', F.satis != null ? `${para(F.satis, 2)} / kg` : '—');
  if (f) {
    satir('Ödeme esası', F.esas === 'satilabilir' ? 'Fire düşülmüş kilo' : 'Tartılan kilo (fire dahil)'); satir('Hedeflenen kâr', F.hedef.v == null ? '—' : F.hedef.b === 'yuzde' ? `Maliyetin %${girdi(F.hedef.v)}’i` : para(F.hedef.v));
    const R = [['Tek alım fiyatı (₺/kg)', x => para(x.fiyat, 2)], ['Satılabilir miktar', x => sayi(x.satilabilirKg) + ' kg'], ['Alım maliyeti', x => para(x.alim)], ['Nakliye', x => para(x.nakliye)], ['İşçilik', x => para(x.iscilik)], ['Diğer giderler', x => para(x.diger)], ['Toplam maliyet', x => para(x.maliyet)], ['Satış geliri', x => para(x.gelir)], ['Net kâr / zarar', x => para(x.kar), 1], ['Azami alım fiyatı', x => (x.azamiFiyat > 0 ? para(x.azamiFiyat, 2) : 'Mümkün değil'), 1]];
    yer(12 + R.length * 6.4); y += 3;
    d.setFillColor(...YESIL).rect(S, y - 4.5, G, 7, 'F');
    ['Miktar senaryosu', `Düşük (−%${girdi(F.dusuk ?? 20)})`, 'Normal', `Yüksek (+%${girdi(F.yuksek ?? 20)})`].forEach((s, i) => yaz(s, i ? S + 70 + i * 36 : S + 2, y, { b: true, p: 9.5, r: [255, 255, 255], a: i ? 'right' : 'left' })); y += 7;
    for (const [e, g, kalin] of R) { yaz(e, S + 2, y, { b: !!kalin, p: 9.5 }); [f.dusuk, f.normal, f.yuksek].forEach((x, i) => yaz(g(x), S + 106 + i * 36, y, { a: 'right', b: !!kalin, p: 9.5, r: e.startsWith('Net') && x.kar < 0 ? [185, 28, 28] : YAZI })); d.setDrawColor(...CIZGI).line(S, y + 2, S + G, y + 2); y += 6.4; }
    y += 1; paragraf('Üç senaryoda da aynı tek alım fiyatı kullanılmıştır. Azami alım fiyatı hedeflenen kâra göre hesaplanır. Sonuçlar tahmini tonaja dayanır.', { p: 8.5 });
  } else satir('Kâr hesabı', 'Hesaplanmadı. Eksik: ' + H.fiyatEksik(k).join(', '));

  bolum('Uzman notları'); paragraf(k.not || 'Not girilmedi.', { p: 10, r: YAZI });

  if (fotolar.length) {
    const sira = ['sera', 'bitki', 'meyve', 'yaprak', 'govde', 'ic'];
    fotolar = [...fotolar].sort((a, b) => sira.indexOf(a.tur) - sira.indexOf(b.tur) || a.tarih - b.tarih);
    if (T) { bolum('Fotoğraf analizi özeti', 40); satir('Analiz edilen fotoğraf', sayi(T.foto)); satir('Görünen domates (toplam)', sayi(T.toplam)); satir('Çürük şüphesi', sayi(T.curuk)); satir('Leke şüphesi', T.lekeBakilan ? `${sayi(T.lekeli)} (${sayi(T.lekeBakilan)} domateste bakıldı)` : 'Bakılmadı');
      y += 1; paragraf('Yapay zekâ analizi prototiptir ve yalnızca görünen domatesleri sayar; kapanmış domatesler sayılmaz. Aynı domates birden çok fotoğrafta tekrar sayılmış olabilir. Boyutlar yaklaşıktır; referans ölçü yoksa mm değil, göreli sınıftır. Fotoğraf açısı ve perspektif ölçümü etkiler. K: küçük, O: orta, B: büyük; mor kutu: çürük şüphesi; pembe kutu: leke şüphesi. Şüpheler kesin teşhis değildir.', { p: 8.5 }); }
    bolum('Fotoğraflar', 110);
    const c = document.createElement('canvas'), gw = 87, gh = 82;
    for (let i = 0; i < fotolar.length; i += 2) {
      const cift = fotolar.slice(i, i + 2);
      const alt = cift.map(q => { const o = fotoOzet(q, esik); return [`${i + 1 + cift.indexOf(q)}. ${FOTO_TUR[q.tur]}`, [o && `Görünen ${o.toplam} domates. ` + OLGUNLUK.filter(([z]) => o.olgunluk[z]).map(([z, a]) => `${a} ${o.olgunluk[z]}`).join(', ') + '. ' + KALIBRE.filter(([z]) => o.kalibre[z]).map(([z, a]) => `${a} ${o.kalibre[z]}`).join(', ') + (o.ortMm ? `. Ortalama yaklaşık ${sayi(o.ortMm)} mm` : '') + (o.curuk ? `. Çürük şüphesi ${o.curuk}` : '') + (o.lekeli ? `. Leke şüphesi ${o.lekeli}` : '') + (o.duzeltilen ? `. Elle düzeltilen ${o.duzeltilen}` : '') + (q.arkada != null ? `. Görünmeyen (uzman) ${q.arkada}` : ''), q.yaprak && `Yaprak analizi (deneme): ${YAPRAK_SONUC[yaprakOzet(q.yaprak).sonuc]}`, q.isaretler?.length && 'Uzman işareti: ' + q.isaretler.map(m => m.tur).join(', '), q.not].filter(Boolean).join('\n')]; });
      const ah = Math.max(...alt.map(a => 6 + (a[1] ? boy(a[1], 8.5, gw) : 0)));
      yer(gh + ah + 6);
      for (const [j, q] of cift.entries()) {
        await fotoCiz(c, q, { esik, enUzun: 1100 });
        const o = Math.min(gw / c.width, gh / c.height), w = c.width * o, hh = c.height * o, x = S + j * 93;
        d.setFillColor(244, 246, 241).rect(x, y - 3, gw, gh, 'F'); d.addImage(c.toDataURL('image/jpeg', 0.8), 'JPEG', x + (gw - w) / 2, y - 3 + (gh - hh) / 2, w, hh);
        yaz(alt[j][0], x, y + gh + 2, { b: true, p: 9.5 }); if (alt[j][1]) yaz(alt[j][1], x, y + gh + 6.5, { p: 8.5, r: SOLUK, g: gw });
      }
      y += gh + ah + 6;
    }
    c.width = c.height = 0;
  }
  const N = d.getNumberOfPages();
  for (let i = 1; i <= N; i++) { d.setPage(i); yaz('Bu rapordaki miktar ve kâr değerleri tahmindir; kesin miktar tartımla belirlenir.', S, 290, { p: 8, r: SOLUK }); yaz(`${i} / ${N}`, S + G, 290, { p: 8, r: SOLUK, a: 'right' }); }
  return d.output('blob');
}
