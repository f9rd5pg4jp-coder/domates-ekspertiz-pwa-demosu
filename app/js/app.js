import { h, canli, canliSifirla, canliYenile, kart, bilgi, alan, secim, notAlani, ornekler, tost, pencere, onay, dosyaVer } from './ui.js';
import * as db from './db.js';
import { KONTROL, SIDDET, FOTO_TUR, ANALIZLI, OLGUNLUK, KALIBRE, BELIRTI, TESHIS, TEMSIL, YAPRAK_SONUC, yeniKayit, kimlik, fotoOzet, topluOzet, fotoTonaj, dagilim } from './kayit.js';
import { sayi, para, tarihYaz, girdi, yuzdele, sayiOku } from './sayi.js';
import * as H from './hesap.js';
import { fotoKucult, imgYukle, modelDurumu, modelIndir, fotoAnaliz, fotoCiz, RENK } from './foto.js';
import { refMmPx } from './analiz.js';
import { yaprakOzet } from './leke.js';
import { yedekPaketle, yedekAc } from './yedek.js';
import { kodum, lisansDurumu, lisansEtkinlestir } from './lisans.js';
import { SURUM, BUYUK } from './surum.js';

const kok = document.getElementById('uygulama');
const git = y => (location.hash = y);
const mesaj = e => tost(e?.message || String(e), true);
let lisans, ayarlar = { uzman: '', esik: [55, 75] }, K, F = [], urls = [], modelHazir = false;

/* ---------- Kayıt durumu ---------- */
let zaman, bekleyen;
function degisti() { K.guncelleme = Date.now(); bekleyen = K; clearTimeout(zaman); zaman = setTimeout(kaydet, 400); canliYenile(); }
let fotoBekleyen, fotoZaman;
const fotoDegisti = f => { fotoBekleyen = f; clearTimeout(fotoZaman); fotoZaman = setTimeout(fotoKaydet, 400); };
async function fotoKaydet() { clearTimeout(fotoZaman); const f = fotoBekleyen; fotoBekleyen = null; if (f) try { await db.fotoYaz(f); } catch (e) { mesaj(e); } }
async function kaydet() {
  clearTimeout(zaman);
  await fotoKaydet();
  const k = bekleyen; bekleyen = null;
  if (k) try { await db.kayitYaz(k); } catch (e) { bekleyen ||= k; mesaj(e); }
}
addEventListener('pagehide', kaydet);
document.addEventListener('visibilitychange', () => document.hidden && kaydet());
async function kayitAc(id) {
  if (K?.id !== id) { await kaydet(); K = (await db.kayitOku(id)) || (id === 'hizli' ? yeniKayit('hizli', ayarlar.uzman) : null); }
  if (!K) throw new Error('Kayıt bulunamadı.');
  F = await db.fotolar(id);
  // Fotoğraftan gelen tonaj değerleri kayıtta da tutulur: liste ve raporlar fotoğrafları açmadan hesaplar
  const t = fotoTonaj(F, ayarlar.esik);
  if (JSON.stringify(t) !== JSON.stringify(K.tonaj.foto ?? null)) { K.tonaj.foto = t; if (K.id !== 'hizli' || F.length) await db.kayitYaz(K); }
}
const fotoUrl = f => { const u = URL.createObjectURL(f.blob); urls.push(u); return u; };

/* ---------- Ortak parçalar ---------- */
const IK = {
  yeni: 'M12 5v14M5 12h14', foto: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', tonaj: 'M5 20h14l-2-11H7zM12 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  fiyat: 'M9 4v16M9 20c6 0 9-3 9-8M5 11l9-4M5 15l9-4', gecmis: 'M12 21a9 9 0 1 0-9-9M3 5v7h7M12 7v5l4 2', rapor: 'M6 3h8l4 4v14H6zM9 12h6M9 16h6', buyut: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L21 21M7.5 10.5h6M10.5 7.5v6',
};
const ikon = k => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(s.namespaceURI, 'path'); for (const [a, b] of Object.entries({ d: IK[k], fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) p.setAttribute(a, b); s.append(p); return s; };
const ust = (b, alt, geri = '#/', sag) => h('header', { class: 'ust' }, geri && h('button', { 'aria-label': 'Geri', onclick: () => git(geri) }, '‹'), h('div', {}, h('h1', {}, b), alt && h('small', {}, alt)), sag);
const satir = (a, b, c) => h('div', { class: 'satir' }, h('span', {}, a), h('b', { class: c }, b));
const dugme = (t, f, c = '') => h('button', { type: 'button', class: 'd ' + c, onclick: async e => { const d = e.currentTarget; d.disabled = true; try { await f(d); } catch (x) { mesaj(x); } finally { d.disabled = false; } } }, t);
const eksikler = e => bilgi('Hesap için gerekli: ' + e.join(', '), 'uyari');
const RENKLER = { ...RENK, kucuk: '#7fb2e5', orta: '#3b7dc4', buyuk: '#174a82' };
const dagilimCiz = (L, y) => [h('div', { class: 'yigin', 'aria-hidden': 'true' }, L.map(([k]) => y[k] > 0 && h('i', { style: `flex:${y[k]};background:${RENKLER[k]}` }))), h('div', { class: 'gosterge' }, L.map(([k, t]) => h('span', { style: `--c:${RENKLER[k]}` }, `${t} %${y[k]}`)))];

/** Dosya girişi: kamera=true → arka kamera doğrudan açılır */
const cekici = (et, tur, kamera, c = '') => h('label', { class: 'dosya ' + c }, et, h('input', {
  type: 'file', class: 'gizli', accept: 'image/*', capture: kamera ? 'environment' : null, multiple: !kamera,
  onchange: async e => {
    const D = [...e.target.files]; e.target.value = '';
    if (!D.length) return;
    tost('Fotoğraf kaydediliyor…');
    try {
      bekleyen = K; await kaydet();
      let son;
      for (const d of D) { son = { id: kimlik(), kayitId: K.id, tur, tarih: Date.now(), not: '', isaretler: [], bitkiSay: tur === 'bitki' ? 1 : null, arkada: null, ...(await fotoKucult(d)) }; await db.fotoYaz(son); F.push(son); }
      tost(D.length > 1 ? `${D.length} fotoğraf kaydedildi` : 'Fotoğraf kaydedildi');
      if (D.length === 1 && (ANALIZLI.includes(tur) || tur === 'yaprak')) git(`#/foto/${son.id}`); else ciz();
    } catch (x) { mesaj(x); }
  },
}));
const fotoIzgara = L => L.length ? h('div', { class: 'fotolar' }, L.map(f => h('button', { type: 'button', 'aria-label': `${FOTO_TUR[f.tur]} fotoğrafını aç`, onclick: () => git(`#/foto/${f.id}`) }, h('img', { src: fotoUrl(f), alt: '' }), h('span', {}, FOTO_TUR[f.tur] + (f.yaprak ? ` · ${{ leke: 'leke var', renk: 'renk sorunu', supheli: 'şüpheli', saglikli: 'sorun yok', yok: 'yaprak yok' }[yaprakOzet(f.yaprak).sonuc]}` : f.analiz ? ` · ${f.analiz.kutular.length} domates` : ANALIZLI.includes(f.tur) ? ' · analiz yok' : ''))))) : null;

/* ---------- Ekspertiz adımları ---------- */
function kontrolAdimi(a) {
  const t = KONTROL[a], o = K.kontrol[a];
  const temizMetin = a === 'ic' ? 'Kesildi, sorun yok' : 'Sorun görülmedi';
  const madde = m => {
    const n = h('div', { class: 'madde' }), ciz = () => {
      const s = o.belirti[m];
      n.className = 'madde' + (s ? ' var' : '');
      n.replaceChildren(h('button', { type: 'button', role: 'checkbox', 'aria-checked': String(!!s), onclick: () => { if (s) delete o.belirti[m]; else { o.belirti[m] = 'hafif'; if (o.durum !== 'var') { o.durum = 'var'; ust2.replaceWith((ust2 = durum())); } } ciz(); degisti(); } }, m), ...(s ? [secim(o.belirti, m, SIDDET, degisti, { ad: m + ' şiddeti' })] : []));
    };
    ciz(); return n;
  };
  const durum = () => secim(o, 'durum', [['temiz', temizMetin], ...(a === 'ic' ? [['yok', 'Kesilmedi']] : [])], v => { if (v) { o.belirti = {}; } degisti(); liste.replaceChildren(...t.maddeler.map(madde)); }, { bos: true, ad: 'Durum' });
  let ust2 = durum();
  const liste = h('div', {}, t.maddeler.map(madde));
  return [kart(`${t.ad} kontrolü`, h('p', {}, t.soru + '. Yoksa aşağıdaki düğmeye basıp geçin.'), ust2, liste, notAlani('Açıklama', o, 'not', degisti)),
    kart(`${t.ad} fotoğrafları`, h('div', { class: 'cekim' }, cekici('📷 Fotoğraf çek', a, true), cekici('Galeriden seç', a, false, 'ikincil')), fotoIzgara(F.filter(f => f.tur === a))), bilgi(TESHIS, 'uyari')];
}
function bilgiAdimi() {
  const gps = canli(() => K.gps && h('small', {}, `GPS: ${K.gps.enlem.toFixed(5)}, ${K.gps.boylam.toFixed(5)} (±${Math.round(K.gps.dogruluk)} m)`));
  const d = { degis: degisti };
  return [kart('Üretici', alan('Üretici adı', K, 'uretici', { ...d, autocapitalize: 'words' }), alan('Telefon numarası', K, 'telefon', { ...d, tur: 'tel' })),
    kart('Sera', alan('Sera konumu', K, 'konum', { ...d, placeholder: 'Köy / mevki / ilçe' }),
      dugme('📍 Bulunduğum konumu ekle', () => new Promise(ok => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => { K.gps = { enlem: p.coords.latitude, boylam: p.coords.longitude, dogruluk: p.coords.accuracy }; degisti(); ok(); }, e => { tost(e.code === 1 ? 'Konum izni verilmedi.' : 'Konum alınamadı. Açık alanda yeniden deneyin.', true); ok(); }, { enableHighAccuracy: true, timeout: 20000 }) : (tost('Konum desteklenmiyor.', true), ok())), 'ikincil'), gps, h('br'),
      alan('Sera büyüklüğü', K, 'buyukluk', { ...d, tur: 'sayi' }), secim(K, 'buyuklukBirim', [['dekar', 'Dekar (dönüm)'], ['m²', 'm²']], degisti, { ad: 'Büyüklük birimi' }),
      h('div', { class: 'iki' }, alan('Toplam bitki', K, 'toplamBitki', { ...d, tur: 'tam' }), alan('İncelenen bitki', K, 'incelenenBitki', { ...d, tur: 'tam' })),
      canli(() => K.toplamBitki && K.incelenenBitki > K.toplamBitki && bilgi('İncelenen bitki, toplam bitkiden fazla olamaz.', 'kotu'))),
    kart('Ekspertiz', alan('Ekspertiz tarihi', K, 'tarih', { ...d, tur: 'date' }), alan('Uzman adı', K, 'uzman', { ...d, degis: v => { ayarlar.uzman = v; db.ayarYaz('ayarlar', ayarlar); degisti(); } }))];
}
const modelKartiGerekirse = () => (K.tonaj.kaynak === 'foto' ? modelKarti() : null);
const modelKarti = () => {
  if (modelHazir) return null;
  const c = h('i', { style: 'width:0' }), y = h('small', {}, `Bir kez indirilir (${sayi(BUYUK.dosyalar.reduce((a, d) => a + d.boyut, 0) / 1048576)} MB). Sonra internetsiz çalışır.`);
  return kart('Fotoğraf analizi modeli eksik', h('div', { class: 'cubuk' }, c), y, dugme('Modeli indir', async () => { await modelIndir(p => { c.style.width = p * 100 + '%'; y.textContent = `İndiriliyor… %${Math.floor(p * 100)}`; }); modelHazir = true; tost('Model hazır'); ciz(); }));
};
function fotoAdimi() {
  return [modelKarti(), kart('Fotoğraf çek', h('div', { class: 'cekim' }, cekici('📷 Domates', 'meyve', true), cekici('📷 Sera genel', 'sera', true), cekici('📷 Tek bitki', 'bitki', true), cekici('📷 Yaprak', 'yaprak', true), cekici('📷 Gövde', 'govde', true)), h('details', {}, h('summary', {}, 'Galeriden ekle'), h('div', { class: 'cekim' }, ['meyve', 'sera', 'bitki', 'yaprak', 'govde'].map(t => cekici(FOTO_TUR[t], t, false, 'ikincil')))),
    h('small', {}, 'Domates, sera ve tek bitki fotoğrafları analiz edilir; “tek bitki” fotoğrafları tonaj hesabında kullanılır. Yaprak fotoğraflarında leke ve renk sorunu aranır. Gövde fotoğrafları yalnızca saklanır.')),
    kart(`Fotoğraflar (${F.length})`, F.length ? fotoIzgara(F) : h('p', {}, 'Henüz fotoğraf yok.')), analizKarti()];
}
function analizKarti() {
  const t = topluOzet(F, ayarlar.esik);
  if (!t) return null;
  return kart('Fotoğraf analizi toplamı', satir('Analiz edilen fotoğraf', sayi(t.foto)), satir('Görünen domates', sayi(t.toplam)), satir('Çürük şüphesi', sayi(t.curuk)), satir('Leke şüphesi', t.lekeBakilan ? sayi(t.lekeli) : 'Bakılmadı'),
    h('br'), bilgi('Aynı domates birden çok fotoğrafta görünüyorsa tekrar sayılır; bu toplam seradaki domates sayısı değildir, yalnızca oranlar için kullanılır.', 'uyari'));
}
function dagilimKarti(a, baslik, L) {
  const o = K[a];
  const toplu = topluOzet(F, ayarlar.esik), oto = toplu && yuzdele(toplu[a]);
  const g = h('div');
  const ic = () => {
    if (o.kaynak === 'foto') return g.replaceChildren(...(oto ? [...dagilimCiz(L, oto), h('small', {}, `${toplu.foto} fotoğraftaki ${sayi(Object.values(toplu[a]).reduce((x, y) => x + y, 0))} domatesten.` + (a === 'kalibre' ? ' Referanssız fotoğraflarda boyut, fotoğraf içindeki domateslere göre görelidir.' : '')), dugme('Sonucu elle düzelt', () => { o.elle = { ...oto }; o.kaynak = 'elle'; degisti(); ciz(); }, 'ikincil')] : [bilgi('Analiz edilmiş fotoğraf yok. Fotoğraf çekin veya “Elle gir”i seçin.')]));
    const top = () => Object.values(o.elle).reduce((x, y) => x + y, 0);
    g.replaceChildren(...L.map(([k, t]) => {
      const c = h('output', {}, '%' + o.elle[k]), v = d => { o.elle[k] = Math.max(0, Math.min(100, o.elle[k] + d)); c.textContent = '%' + o.elle[k]; degisti(); };
      return h('div', { class: 'adet' }, h('span', {}, t), h('button', { type: 'button', 'aria-label': t + ' azalt', onclick: () => v(-5) }, '−'), c, h('button', { type: 'button', 'aria-label': t + ' artır', onclick: () => v(5) }, '+'), h('button', { type: 'button', 'aria-label': t + ' için kalanı ver', style: 'font-size:.8rem', onclick: () => v(100 - top()) }, 'kalan'));
    }), canli(() => { const t = top(); return t === 100 ? dagilimCiz(L, o.elle) : bilgi(`Toplam %${t}. Rapora girmesi için %100 olmalı.`, 'uyari'); }));
  };
  ic();
  return kart(baslik, secim(o, 'kaynak', [['foto', 'Fotoğraftan'], ['elle', 'Elle gir']], () => { degisti(); ic(); }, { ad: baslik + ' kaynağı' }), g);
}
function brixAdimi() {
  const b = K.brix, g = canli(() => { const o = H.ortalama(b.ornek); return o != null && b.durum !== 'yok' && h('div', { class: 'buyuk' }, 'Ortalama Brix', h('b', {}, '°' + sayi(o, 1)), `${b.ornek.length} örnek · en düşük ${sayi(Math.min(...b.ornek), 1)} · en yüksek ${sayi(Math.max(...b.ornek), 1)}`); });
  const giris = h('div', { hidden: b.durum === 'yok' }, ornekler(b, 'ornek', { et: 'Refraktometre değeri', birim: '°Brix', en: [0.1, 30], yaz: 'ör. 4,8', degis: degisti }));
  return [kart('Brix (şeker) ölçümü', secim(b, 'durum', [['yok', 'Ölçüm yapılmadı']], v => { giris.hidden = v === 'yok'; degisti(); }, { bos: true, ad: 'Ölçüm durumu' }), giris, g), bilgi('Brix yalnızca refraktometre ile ölçülür. Kamera ile ölçülemez.')];
}
const yuzdeAlan = (et, o, k, L, ipucu) => { const n = alan(et, o, k, { tur: 'sayi', birim: '%', enCok: 100, degis: degisti, ipucu }); return h('div', {}, n, h('div', { class: 'secim' }, L.map(v => h('button', { type: 'button', class: 'sec', onclick: () => { const i = n.querySelector('input'); i.value = girdi(v); i.dispatchEvent(new Event('input')); } }, '%' + v)))); };
const ortVeyaOrnek = (o, ork, ortk, et, birim, yaz, en) => h('div', {}, ornekler(o, ork, { et: et + ' – örnekler', birim, yaz, en, degis: degisti }), canli(() => o[ork].length ? h('p', {}, `Ortalama: `, h('b', {}, `${sayi(H.ortalama(o[ork]), 1)} ${birim}`), ` (${o[ork].length} örnek)`) : null), h('details', { open: o[ortk] != null }, h('summary', {}, 'Ortalamayı biliyorum, doğrudan gireceğim'), alan('Ortalama ' + et.toLocaleLowerCase('tr'), o, ortk, { tur: 'sayi', birim, degis: degisti, ipucu: 'Yukarıda örnek varsa örneklerin ortalaması kullanılır.' })));
const tonajSonuc = () => {
  const e = H.tonajEksik(K); if (e.length) return eksikler(e);
  const t = H.tonajHesapla(K);
  return [h('div', { class: 'buyuk' }, 'Tahmini satılabilir ürün', h('b', {}, `${sayi(t.satilabilirTon, 2)} ton`), `${sayi(t.satilabilirKg)} kg`),
    satir('Tahmini toplam meyve', sayi(t.meyveAdet) + ' adet'), satir('Tahmini toplam ürün', sayi(t.toplamKg) + ' kg'), satir('Tahmini toplam tonaj', sayi(t.tonaj, 2) + ' ton'), satir('Hasada uygun', sayi(t.uygunKg) + ' kg'), satir(`Fire (%${sayi(H.degerler(K).fire.v, 1)}${H.degerler(K).fire.k === 'foto' ? ', fotoğraftan' : ''})`, sayi(t.fireKg) + ' kg'), satir('Satılabilir', sayi(t.satilabilirKg) + ' kg'),
    K.incelenenBitki > 0 && K.toplamBitki && h('small', {}, `Örnekleme oranı: %${sayi((K.incelenenBitki / K.toplamBitki) * 100, 2)} (${sayi(K.incelenenBitki)} / ${sayi(K.toplamBitki)} bitki)`)];
};
function bitkiSayisi() {
  const d = { tur: 'tam', degis: degisti }, n = h('div', { class: 'iki' }, alan('Toplam bitki', K, 'toplamBitki', d), alan('Örneklenen bitki', K, 'incelenenBitki', d));
  const carp = () => { if (K.siraSayisi > 0 && K.siraBitki > 0) { const i = n.querySelector('input'); i.value = String(K.siraSayisi * K.siraBitki); i.dispatchEvent(new Event('input')); } else degisti(); };
  return h('div', {}, n, h('details', {}, h('summary', {}, 'Toplamı bilmiyorum, sıralardan hesapla'), h('div', { class: 'iki' }, alan('Sıra sayısı', K, 'siraSayisi', { tur: 'tam', degis: carp }), alan('Bir sıradaki bitki', K, 'siraBitki', { tur: 'tam', degis: carp }))));
}
/** Fotoğraftan gelen değer + uzmanın üstüne yazabileceği alan */
function fotoDeger(ad, anahtar, alanAd, birim, yok, aciklama, ek = {}) {
  return h('div', {}, canli(() => { const d = H.degerler(K)[anahtar]; const y = birim === '%' ? '%' + sayi(d.v, 1) : `${sayi(d.v, 1)} ${birim}`; return d.v == null ? bilgi(`${ad}: ${yok}`, 'uyari') : [satir(ad, y), h('small', {}, d.k === 'uzman' ? 'Uzman girişi (fotoğraf değerinin yerine kullanılıyor)' : 'Fotoğraftan tahmin. ' + aciklama())]; }),
    h('details', { open: K.tonaj[alanAd] != null }, h('summary', {}, 'Değiştir'), alan(ad + ' (elle)', K.tonaj, alanAd, { tur: 'sayi', birim, degis: degisti, ipucu: 'Boş bırakırsanız fotoğraftaki değer kullanılır.', ...ek })));
}
function tonajGirdi(fire = true) {
  const t = K.tonaj; t.kaynak ||= 'elle'; t.uygunSinif ||= ['donme', 'turuncu', 'kirmizi'];
  const once = t.kaynak, cek = cekici('📷 Tek bitki çek', 'bitki', true);
  // Zaten seçiliyken “Fotoğraftan”a basmak kamerayı açar
  const sec = secim(t, 'kaynak', [['foto', '📷 Fotoğraftan'], ['elle', '✍ Elle gir']], v => { if (v === 'foto' && once === 'foto') return cek.querySelector('input').click(); degisti(); ciz(); }, { ad: 'Tonaj kaynağı' });
  if (t.kaynak === 'elle') return [sec, bitkiSayisi(), ortVeyaOrnek(t, 'meyveOrnek', 'meyveOrt', 'Bitki başına meyve', 'adet', 'Bir bitkideki meyve', [0, 1000]), h('br'), ortVeyaOrnek(t, 'agirlikOrnek', 'agirlikOrt', 'Meyve ağırlığı', 'gram', 'Bir meyvenin ağırlığı', [1, 2000]), h('br'),
    yuzdeAlan('Hasada uygun ürün', t, 'uygunOran', [50, 70, 80, 90, 100]), fire && yuzdeAlan('Fire', t, 'fire', [3, 5, 8, 10, 15], 'Fiyat hesabında da bu fire oranı kullanılır.')];
  const f = t.foto, B = F.filter(x => x.tur === 'bitki');
  const sinif = h('div', { class: 'secim', role: 'group', 'aria-label': 'Hasada uygun sayılan olgunluklar' }, OLGUNLUK.map(([k, ad]) => { const b = h('button', { type: 'button', class: 'sec', 'aria-pressed': String(t.uygunSinif.includes(k)), onclick: () => { t.uygunSinif = t.uygunSinif.includes(k) ? t.uygunSinif.filter(x => x !== k) : [...t.uygunSinif, k]; b.setAttribute('aria-pressed', String(t.uygunSinif.includes(k))); degisti(); } }, ad); return b; }));
  return [sec, h('p', {}, 'Seranın farklı yerlerinden birkaç bitkiyi tek tek, baştan aşağı görünecek şekilde çekin ve analiz edin. Yanlarına banka kartı veya cetvel koyarsanız ağırlık da tahmin edilir.'), h('div', { class: 'cekim' }, cek, cekici('Galeriden seç', 'bitki', false, 'ikincil')), fotoIzgara(B), h('br'), bitkiSayisi(),
    fotoDeger('Bitki başına meyve', 'meyve', 'meyveDuz', 'adet', 'analiz edilmiş tek bitki fotoğrafı gerekli.', () => `${f.bitkiFoto} fotoğraf, ${sayi(f.bitki)} bitki, ${sayi(f.gorunen)} görünen domates.` + (f.katsayi != null ? ` Arkada kalanlar eklendi (×${sayi(f.katsayi, 2)}).` : '')),
    f?.meyve != null && f.katsayi == null && canli(() => t.meyveDuz == null && bilgi('Yaprak arkasındaki domatesler sayılmadı; tonaj gerçekten düşük çıkabilir. Bitki fotoğrafını açıp arkada kalan domates sayısını yazın.', 'uyari')),
    fotoDeger('Meyve ağırlığı', 'agirlik', 'agirlikDuz', 'gram', 'kart veya cetvelle ölçülmüş fotoğraf gerekli.', () => `Referans ölçülü ${sayi(f.agirlikAdet)} domatesin boyutundan yaklaşık hesap. Birkaç domates tartıp karşılaştırın; uzun tiplerde hata büyür.`),
    fotoDeger('Hasada uygun ürün', 'uygun', 'uygunOran', '%', 'analiz edilmiş fotoğraf gerekli.', () => 'Aşağıda seçili olgunluktaki domateslerin oranı.', { enCok: 100 }), sinif,
    fire && [fotoDeger('Fire', 'fire', 'fire', '%', 'analiz edilmiş fotoğraf gerekli.', () => 'Yalnızca görünen çürük şüphesi.', { enCok: 100 }), canli(() => H.degerler(K).fire.k === 'foto' && bilgi('Nakliye, seçme ve ezilme firesi fotoğraftan bilinemez. “Değiştir”e basıp gerçekçi oranı yazın; yoksa kâr olduğundan yüksek görünür.', 'uyari'))]];
}
function tonajAdimi() {
  const t = K.tonaj;
  return [modelKartiGerekirse(), kart('Tonaj hesabı', tonajGirdi()),
    kart('Tahmini sonuç', canli(tonajSonuc), h('br'), bilgi(TEMSIL, 'uyari')),
    kart('Gerçek tartım', h('p', {}, 'Hasat sonrası kantar sonucunu buraya girin. Tahminden ayrı tutulur ve hesabı değiştirmez.'), alan('Tartılan miktar', t, 'gercekTartim', { tur: 'sayi', birim: 'kg', degis: degisti }), canli(() => { const g = H.gercekSapma(K); return g && satir('Hasada uygun tahmine göre fark', `${g.fark > 0 ? '+' : g.fark < 0 ? '−' : ''}${sayi(Math.abs(g.fark))} kg (%${sayi(Math.abs(g.yuzde), 1)})`); }))];
}
const giderAlan = (et, o) => h('div', {}, alan(et, o, 'v', { tur: 'sayi', birim: '₺', degis: degisti }), secim(o, 'b', [['toplam', 'Toplam ₺'], ['kg', '₺ / kg']], degisti, { ad: et + ' birimi' }));
function fiyatSonuc() {
  const e = H.fiyatEksik(K); if (e.length) return eksikler(e);
  const s = H.fiyatHesapla(K), n = s.normal, f = K.fiyat, eksi = v => (v < 0 ? 'eksi' : '');
  const r = (t, g, c) => h('tr', {}, h('td', {}, t), ['dusuk', 'normal', 'yuksek'].map(x => h('td', { class: c?.(s[x]) }, g(s[x]))));
  return [h('div', { class: 'buyuk ' + eksi(n.kar) }, n.kar < 0 ? 'Tahmini net zarar' : 'Tahmini net kâr', h('b', {}, para(n.kar)), n.karYuzde != null && `Maliyetin %${sayi(n.karYuzde, 1)}’i`),
    h('div', { class: 'buyuk ' + (n.azamiFiyat <= 0 || f.teklif > n.azamiFiyat ? 'eksi' : '') }, f.hedef.v ? 'Hedef kâr için azami alım fiyatı' : 'Zarar etmemek için azami alım fiyatı', h('b', {}, n.azamiFiyat > 0 ? para(n.azamiFiyat, 2) + ' / kg' : 'Mümkün değil'),
      n.azamiFiyat <= 0 ? 'Giderler ve hedef, satış gelirini aşıyor.' : f.teklif > n.azamiFiyat ? `Teklifiniz bu sınırın ${para(f.teklif - n.azamiFiyat, 2)} üstünde.` : 'Teklifiniz bu sınırın içinde.', f.istenen != null && n.azamiFiyat > 0 && h('div', {}, f.istenen > n.azamiFiyat ? `Üreticinin istediği fiyat sınırın ${para(f.istenen - n.azamiFiyat, 2)} üstünde.` : 'Üreticinin istediği fiyat da sınırın içinde.')),
    satir('Tahmini satılabilir miktar', sayi(n.satilabilirKg) + ' kg'), satir('Toplam alım maliyeti', para(n.alim)), satir('Toplam gider', para(n.gider)), satir('Alım + gider', para(n.maliyet)), satir('Tahmini satış geliri', para(n.gelir)),
    h('h3', {}, 'Miktar senaryoları'), h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', {}, 'Düşük', h('br'), `(−%${girdi(f.dusuk ?? 20)})`), h('th', {}, 'Normal'), h('th', {}, 'Yüksek', h('br'), `(+%${girdi(f.yuksek ?? 20)})`))), h('tbody', {},
      r('Tek alım fiyatı', x => para(x.fiyat, 2)), r('Satılabilir kg', x => sayi(x.satilabilirKg)), r('Alım', x => para(x.alim)), r('Gider', x => para(x.gider)), r('Gelir', x => para(x.gelir)), r('Kâr / zarar', x => para(x.kar), x => eksi(x.kar)), r('Azami fiyat', x => (x.azamiFiyat > 0 ? para(x.azamiFiyat, 2) : '—')))),
    h('small', {}, 'Üç senaryoda da aynı tek alım fiyatı kullanılır; yalnızca miktar değişir.')];
}
function fiyatAdimi() {
  const f = K.fiyat, p = { tur: 'sayi', birim: '₺/kg', degis: degisti };
  const tf = K.id === 'hizli' || H.tonajEksik(K).length ? h('details', { open: K.id === 'hizli' }, h('summary', {}, 'Tonaj bilgileri'), tonajGirdi(false)) : null, foto = K.tonaj.kaynak === 'foto';
  return [kart('Fiyat', bilgi('Seradaki bütün ürün tek kilogram fiyatından alınır. Kalibreye göre ayrı fiyat yoktur.'), tf, alan('Üreticinin istediği fiyat', f, 'istenen', p), alan('Teklif ettiğim tek alım fiyatı', f, 'teklif', p), alan('Beklenen satış fiyatı', f, 'satis', p),
    h('h3', {}, 'Ödeme hangi kilo üzerinden?'), secim(f, 'esas', [['tartilan', 'Tartılan (fire dahil)'], ['satilabilir', 'Fire düşülmüş']], degisti, { ad: 'Ödeme esası' })),
    kart('Giderler ve hedef', giderAlan('Nakliye', f.nakliye), giderAlan('İşçilik', f.iscilik), giderAlan('Diğer giderler', f.diger), yuzdeAlan('Fire', K.tonaj, 'fire', [3, 5, 8, 10, 15], 'Tonaj adımındaki fire ile aynıdır.' + (foto ? ' Boşsa fotoğraftaki çürük şüphesi oranı kullanılır; bu, gerçek firenin altında kalabilir.' : '')),
      alan('Hedeflenen kâr', f.hedef, 'v', { tur: 'sayi', degis: degisti }), secim(f.hedef, 'b', [['yuzde', '% (maliyete göre)'], ['toplam', 'Toplam ₺']], degisti, { ad: 'Hedef birimi' }),
      h('details', {}, h('summary', {}, 'Senaryo aralığını değiştir'), h('div', { class: 'iki' }, alan('Düşük', f, 'dusuk', { tur: 'sayi', birim: '−%', enCok: 100, degis: degisti }), alan('Yüksek', f, 'yuksek', { tur: 'sayi', birim: '+%', degis: degisti })))),
    kart('Tahmini sonuç', canli(fiyatSonuc), h('br'), bilgi('Kâr ve maliyet, tahmini tonaja dayanır. Gerçek tartım ve satış fiyatı sonucu değiştirir.', 'uyari'))];
}
const belirtiMetni = a => { const o = K.kontrol[a], b = Object.entries(o.belirti); return b.length ? b.map(([m, s]) => `${m} (${SIDDET.find(x => x[0] === s)[1].toLocaleLowerCase('tr')})`).join(', ') : o.durum === 'temiz' ? 'Sorun görülmedi' : o.durum === 'yok' ? 'Kesilmedi' : 'Değerlendirilmedi'; };
async function pdfVer(d) {
  await kaydet();
  const e = d?.textContent; if (d) d.textContent = 'PDF hazırlanıyor…';
  try {
    const { pdfOlustur } = await import('./pdf.js');
    const b = await pdfOlustur(K, F, { esik: ayarlar.esik });
    const ad = `Ekspertiz_${(K.uretici || 'isimsiz').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')}_${K.tarih || ''}.pdf`;
    await dosyaVer(b, ad, 'PDF raporu hazır', 'iPhone’da “Paylaş / Kaydet” ile Dosyalar’a kaydedebilir veya WhatsApp’tan gönderebilirsiniz.');
  } finally { if (d) d.textContent = e; }
}
function ozetAdimi() {
  const t = H.tonajHesapla(K), f = H.fiyatHesapla(K), b = H.ortalama(K.brix.ornek), T = topluOzet(F, ayarlar.esik), ol = dagilim(K, 'olgunluk', T), ka = dagilim(K, 'kalibre', T);
  const y = (d, L) => d ? L.filter(([k]) => d.yuzde[k]).map(([k, a]) => `${a} %${d.yuzde[k]}`).join(', ') : 'Girilmedi';
  return [kart('Özet', satir('Üretici', K.uretici || '—'), ...Object.keys(KONTROL).map(a => satir(KONTROL[a].ad, belirtiMetni(a))), satir('Olgunluk', y(ol, OLGUNLUK)), satir('Kalibre', y(ka, KALIBRE)), satir('Brix', K.brix.durum === 'yok' ? 'Ölçüm yapılmadı' : b != null ? '°' + sayi(b, 1) : 'Girilmedi'), satir('Fotoğraf', sayi(F.length)), satir('Satılabilir (tahmin)', t ? sayi(t.satilabilirKg) + ' kg' : 'Eksik bilgi'), satir('Tek alım fiyatı', K.fiyat.teklif != null ? para(K.fiyat.teklif, 2) + ' / kg' : 'Girilmedi'), satir('Tahmini kâr / zarar', f ? para(f.normal.kar) : 'Eksik bilgi', f?.normal.kar < 0 ? 'eksi' : '')),
    kart('Uzman notları', notAlani('Raporda görünecek not', K, 'not', degisti)), dugme('📄 PDF raporu oluştur', pdfVer), h('br'), h('br'),
    dugme('Bu kaydı sil', async () => { if (await onay('Kayıt silinsin mi?', 'Ekspertiz ve bütün fotoğrafları kalıcı olarak silinir.', 'Sil')) { clearTimeout(zaman); bekleyen = null; await db.kayitSil(K.id); K = null; git('#/gecmis'); } }, 'tehlike')];
}
const ADIM = [['bilgi', 'Bilgiler', bilgiAdimi], ['yaprak', 'Yaprak', () => kontrolAdimi('yaprak')], ['govde', 'Gövde', () => kontrolAdimi('govde')], ['meyve', 'Meyve', () => kontrolAdimi('meyve')], ['foto', 'Fotoğraf analizi', fotoAdimi],
  ['olgunluk', 'Olgunluk ve kalibre', () => [dagilimKarti('olgunluk', 'Olgunluk', OLGUNLUK), dagilimKarti('kalibre', 'Kalibre', KALIBRE)]], ['brix', 'Brix', brixAdimi], ['ic', 'İç kalite', () => kontrolAdimi('ic')], ['tonaj', 'Tonaj', tonajAdimi], ['fiyat', 'Fiyat', fiyatAdimi], ['ozet', 'Özet ve rapor', ozetAdimi]];

/* ---------- Ekranlar ---------- */
async function anaEkran() {
  const m = (i, t, f) => h('button', { type: 'button', onclick: f }, ikon(i), t);
  return [ust('Domates Ekspertiz', lisans.ad + ' adına lisanslı', null, h('button', { 'aria-label': 'Ayarlar', onclick: () => git('#/ayarlar') }, '⚙')), h('main', {},
    h('div', { class: 'menu' }, m('yeni', 'Yeni Ekspertiz', async () => { await kaydet(); K = yeniKayit(undefined, ayarlar.uzman); await db.kayitYaz(K); git(`#/kayit/${K.id}/bilgi`); }), m('foto', 'Fotoğraf Analizi', () => git('#/arac/foto')), m('tonaj', 'Tonaj Hesaplama', () => git('#/arac/tonaj')), m('fiyat', 'Alım Fiyatı Hesaplama', () => git('#/arac/fiyat')), m('gecmis', 'Geçmiş Kayıtlar', () => git('#/gecmis')), m('rapor', 'Raporlar', () => git('#/raporlar'))),
    h('br'), hazirlikKarti())];
}
function hazirlikKarti() {
  const n = h('div');
  (async () => {
    const sw = !!navigator.serviceWorker?.controller, m = await modelDurumu(); modelHazir = m.hazir;
    const yukle = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (sw && m.hazir) n.replaceChildren(bilgi('✓ İnternetsiz kullanıma hazır (fotoğraf analizi dahil).'));
    else n.replaceChildren(...[!sw && bilgi('Uygulama henüz çevrimdışı kullanıma hazırlanıyor. İnternet açıkken birkaç saniye bekleyip uygulamayı yeniden açın.', 'uyari'), modelKarti()].filter(Boolean));
    if (!yukle) n.append(kart('Ana ekrana ekleyin', h('p', {}, /iphone|ipad/i.test(navigator.userAgent) ? 'Safari’de Paylaş → “Ana Ekrana Ekle”. Sonra uygulamayı ana ekrandaki simgeden açıp modeli orada indirin; Safari ile ana ekran uygulamasının kayıtları ayrıdır.' : 'Chrome menüsü (⋮) → “Ana ekrana ekle” veya “Uygulamayı yükle”.')));
  })().catch(mesaj);
  return n;
}
async function kayitEkrani(id, ad) {
  await kayitAc(id);
  const i = Math.max(0, ADIM.findIndex(a => a[0] === ad)), g = j => git(`#/kayit/${id}/${ADIM[j][0]}`);
  const nav = h('nav', { class: 'adimlar', 'aria-label': 'Adımlar' }, ADIM.map((a, j) => h('button', { type: 'button', 'aria-current': j === i ? 'step' : null, onclick: () => g(j) }, `${j + 1}. ${a[1]}`)));
  requestAnimationFrame(() => { const s = nav.children[i]; nav.scrollLeft = s.offsetLeft - nav.clientWidth / 2 + s.offsetWidth / 2; });
  return [ust(K.uretici || 'Yeni ekspertiz', `${tarihYaz(K.tarih)} · otomatik kaydedilir`), nav, h('main', {}, ADIM[i][2]()), h('div', { class: 'alt' }, i > 0 && h('button', { class: 'd ikincil', onclick: () => g(i - 1) }, '‹ Geri'), i < ADIM.length - 1 ? h('button', { class: 'd', onclick: () => g(i + 1) }, 'İleri ›') : h('button', { class: 'd', onclick: () => git('#/') }, 'Bitir'))];
}
async function aracEkrani(a) {
  await kayitAc('hizli');
  const [, t, f] = ADIM.find(x => x[0] === a);
  return [ust(t, 'Hızlı araç – ayrı bir taslakta çalışır'), h('main', {}, f(), a === 'foto' && F.length > 0 && [dagilimKarti('olgunluk', 'Olgunluk', OLGUNLUK), dagilimKarti('kalibre', 'Kalibre', KALIBRE)],
    dugme('Ekspertiz kaydı olarak sakla', async () => { await kaydet(); const y = { ...K, id: kimlik(), olusturma: Date.now(), guncelleme: Date.now(), tarih: yeniKayit().tarih }; await db.tasi(y, 'hizli'); K = null; git(`#/kayit/${y.id}/bilgi`); }),
    dugme('Taslağı temizle', async () => { if (await onay('Taslak temizlensin mi?', 'Hızlı araçlardaki değerler ve fotoğraflar silinir. Kayıtlı ekspertizler etkilenmez.', 'Temizle')) { clearTimeout(zaman); bekleyen = null; await db.kayitSil('hizli'); K = null; ciz(); } }, 'ikincil'))];
}
async function listeEkrani(rapor) {
  await kaydet();
  const L = await db.kayitlar(), s = { ad: '', bas: '', son: '' }, liste = h('div'), n = t => t.toLocaleLowerCase('tr');
  const ara = () => {
    const S = L.filter(k => n(k.uretici).includes(n(s.ad.trim())) && (!s.bas || k.tarih >= s.bas) && (!s.son || k.tarih <= s.son));
    liste.replaceChildren(h('p', {}, `${S.length} kayıt`), ...S.map(k => {
      const f = H.fiyatHesapla(k), t = H.tonajHesapla(k);
      return h('button', { type: 'button', class: 'kayit', onclick: rapor ? async () => { try { tost('PDF hazırlanıyor…'); await kayitAc(k.id); await pdfVer(); } catch (e) { mesaj(e); } } : () => git(`#/kayit/${k.id}/bilgi`) },
        h('span', {}, h('b', {}, k.uretici || 'İsimsiz üretici'), `${tarihYaz(k.tarih)}${k.konum ? ' · ' + k.konum : ''}`, h('small', {}, [t && `${sayi(t.satilabilirTon, 1)} ton`, k.fiyat.teklif != null && `${para(k.fiyat.teklif, 2)}/kg`, f && `${f.normal.kar < 0 ? 'zarar' : 'kâr'} ${para(Math.abs(f.normal.kar))}`].filter(Boolean).join(' · ') || 'Hesaplar tamamlanmadı')), h('span', { style: 'flex:none;font-weight:700' }, rapor ? 'PDF' : '›'));
    }));
  };
  ara();
  return [ust(rapor ? 'Raporlar' : 'Geçmiş Kayıtlar', rapor && 'PDF için kayda dokunun'), h('main', {}, kart(null, alan('Üretici adı ara', s, 'ad', { degis: ara, tur: 'search' }), h('div', { class: 'iki' }, alan('Başlangıç', s, 'bas', { tur: 'date', degis: ara }), alan('Bitiş', s, 'son', { tur: 'date', degis: ara }))), liste)];
}

/* ---------- Fotoğraf ekranı ---------- */
async function fotoEkrani(id) {
  const f0 = await db.fotoOku(id); if (!f0) throw new Error('Fotoğraf bulunamadı.');
  await kayitAc(f0.kayitId);
  const f = F.find(x => x.id === id), analizli = ANALIZLI.includes(f.tur), img = await imgYukle(f.blob);
  const c = h('canvas', { role: 'img', 'aria-label': 'Fotoğraf ve analiz işaretleri' }), kap = h('div', { class: 'tuvalkap' }, c), yon = h('p', { class: 'bilgi uyari', hidden: true }), sonuc = h('div');
  let kip = null, secili = null;
  const yaz = async () => { await db.fotoYaz(f); await tazele(); };
  const kipSec = (k, t) => { kip = k; yon.textContent = t || ''; yon.hidden = !k; kap.classList.toggle('nisan', !!k); if (k) yon.scrollIntoView({ block: 'nearest' }); };
  async function tazele() { await fotoCiz(c, f, { esik: ayarlar.esik, secili, img }); sonuc.replaceChildren(...sonucCiz().flat(9).filter(Boolean)); }
  c.addEventListener('click', async e => {
    try {
      const r = c.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * f.w, y = ((e.clientY - r.top) / r.height) * f.h;
      if (kip?.tur === 'ref') {
        if (!f.ref?.a || f.ref.b) f.ref = { mm: kip.mm, a: [x, y] };
        else { f.ref.b = [x, y]; if (!refMmPx(f.ref)) { f.ref = null; tost('İki nokta çok yakın. Yeniden deneyin.', true); } kipSec(null); }
        return await yaz();
      }
      if (kip?.tur === 'isaret') { f.isaretler.push({ tur: kip.ad, x, y }); kipSec(null); return await yaz(); }
      if (kip?.tur === 'ekle') {
        const K2 = f.analiz.kutular, s = K2.map(d => Math.max(d.x2 - d.x1, d.y2 - d.y1)).sort((a, b) => a - b), q = (s[s.length >> 1] || Math.max(f.w, f.h) * 0.08) / 2;
        K2.push({ id: K2.reduce((m, d) => Math.max(m, d.id), 0) + 1, x1: Math.max(0, x - q), y1: Math.max(0, y - q), x2: Math.min(f.w, x + q), y2: Math.min(f.h, y + q), guven: null, olgunluk: 'kirmizi', curuk: false, renk: null, elle: true, boyutElle: 'orta' });
        kipSec(null); await yaz(); return await kutuDuzenle(K2.length - 1);
      }
      const m = f.isaretler.findIndex(q => Math.hypot(q.x - x, q.y - y) < Math.max(f.w, f.h) * 0.03);
      if (m >= 0) { if (await onay('İşaret silinsin mi?', f.isaretler[m].tur, 'Sil')) { f.isaretler.splice(m, 1); await yaz(); } return; }
      const i = (f.analiz?.kutular || []).map((d, j) => ({ d, j })).filter(({ d }) => x >= d.x1 && x <= d.x2 && y >= d.y1 && y <= d.y2).sort((a, b) => (a.d.x2 - a.d.x1) * (a.d.y2 - a.d.y1) - (b.d.x2 - b.d.x1) * (b.d.y2 - b.d.y1))[0];
      if (i) await kutuDuzenle(i.j);
    } catch (x) { mesaj(x); }
  });
  async function kutuDuzenle(j) {
    const d = f.analiz.kutular[j], b = fotoOzet(f, ayarlar.esik).kutular[j], t = { boyutElle: d.boyutElle ?? b.boyut, leke: d.lekeElle ?? !!d.leke?.length };
    secili = j; await tazele();
    const isle = () => { d.elle = true; };
    const s = await pencere(`Domates ${j + 1}`, h('div', {}, h('p', {}, [d.guven != null ? `Model güveni %${Math.round(d.guven * 100)}` : 'Elle eklendi', b.mm && `yaklaşık ${Math.round(b.mm)} mm`, b.kenar && 'kenarda kesik, ölçülmedi'].filter(Boolean).join(' · ')), h('h3', {}, 'Olgunluk'), secim(d, 'olgunluk', OLGUNLUK, isle, { ad: 'Olgunluk' }), h('h3', {}, 'Boyut'), secim(t, 'boyutElle', KALIBRE, v => { d.boyutElle = v; }, { ad: 'Boyut' }), h('h3', {}, 'Çürük şüphesi'), secim(d, 'curuk', [[false, 'Yok'], [true, 'Var']], isle, { ad: 'Çürük şüphesi' }), h('h3', {}, 'Leke şüphesi'), secim(t, 'leke', [[false, 'Yok'], [true, 'Var']], v => { d.lekeElle = v; if (!v) d.leke = []; isle(); }, { ad: 'Leke şüphesi' })), [['Domates değil, sil', 'sil', 'tehlike'], ['Tamam', 'ok']]);
    if (s === 'sil') f.analiz.kutular.splice(j, 1), f.analiz.silinen = (f.analiz.silinen || 0) + 1;
    secili = null; await yaz();
  }
  async function analiz(mod) {
    if (mod !== 'yaprak' && f.analiz && !(await onay('Yeniden analiz edilsin mi?', 'Elle yaptığınız düzeltmeler silinir.', 'Yeniden analiz et', ''))) return;
    const cb = h('i', { style: 'width:0' }), y = h('p', {}, 'Hazırlanıyor…'), ilk = sonuc.firstChild;
    sonuc.replaceChildren(kart('Analiz ediliyor', h('div', { class: 'cubuk' }, cb), y));
    try {
      if (!(await modelDurumu()).hazir) { await modelIndir(p => { cb.style.width = p * 100 + '%'; y.textContent = `Model indiriliyor… %${Math.floor(p * 100)}`; }); modelHazir = true; }
      y.textContent = mod === 'yaprak' ? 'Yaprak inceleniyor…' : 'Domatesler aranıyor…'; cb.style.width = '5%';
      const r = await fotoAnaliz(f, mod, p => (cb.style.width = p * 100 + '%'));
      if (mod === 'yaprak') f.yaprak = { ...r.sonuc, ms: r.ms, tarih: Date.now(), model: BUYUK.model };
      else f.analiz = { kutular: r.sonuc, mod, ms: r.ms, tarih: Date.now(), model: BUYUK.model };
      await db.fotoYaz(f);
    } catch (e) { mesaj(new Error(navigator.onLine ? 'Analiz yapılamadı: ' + e.message : 'Analiz yapılamadı. Model indirilmemişse bir kez internet gerekir. ' + e.message)); }
    await tazele();
  }
  const refSec = async () => {
    const o = { mm: null, ozel: null };
    const s = await pencere('Referans ölçü', bitir => h('div', {}, h('p', {}, 'Fotoğrafta domatesle aynı uzaklıkta duran, ölçüsü bilinen bir cisim seçin. Sonra iki ucuna dokunun.'), [['Banka / kimlik kartı uzun kenarı (85,6 mm)', 85.6], ['Cetvelde 10 cm', 100], ['Cetvelde 5 cm', 50]].map(([t, v]) => h('button', { type: 'button', class: 'd ikincil', onclick: () => bitir(v) }, t)), h('br'), h('br'), alan('Başka ölçü', o, 'ozel', { tur: 'sayi', birim: 'mm' })), [['Vazgeç', null, 'ikincil'], ['Bu ölçüyü kullan', b => (o.ozel > 0 ? b(o.ozel) : tost('Ölçüyü mm olarak girin', true))]]);
    if (s) { f.ref = null; kipSec({ tur: 'ref', mm: s }, `Referansın iki ucuna sırayla dokunun (${girdi(s)} mm).`); await tazele(); }
  };
  function sonucCiz() {
    const o = fotoOzet(f, ayarlar.esik), R = [];
    if (f.tur === 'yaprak') R.push(yaprakSonuc());
    if (analizli && !o) R.push(kart('Analiz', dugme('Domatesleri analiz et', () => analiz('hizli')), dugme('Detaylı analiz (uzak / küçük domatesler, daha yavaş)', () => analiz('detay'), 'ikincil')));
    if (o) R.push(kart('Analiz sonucu', h('div', { class: 'buyuk' }, 'Görünen domates', h('b', {}, sayi(o.toplam)), o.toplam ? 'Yalnızca fotoğrafta görünenler. Yaprak arkasındaki veya üst üste binenler sayılmaz.' : 'Domates bulunamadı. Daha yakından, aydınlık ortamda tekrar çekin.'),
      o.toplam > 0 && [h('h3', {}, 'Olgunluk'), dagilimCiz(OLGUNLUK, yuzdele(o.olgunluk)), h('small', {}, OLGUNLUK.map(([k, t]) => `${t}: ${o.olgunluk[k]}`).join(' · ')),
        o.renk && satir('Yüzey rengi (yeşil / turuncu / kırmızı)', ['yesil', 'turuncu', 'kirmizi'].map(k => '%' + yuzdele(o.renk)[k]).join(' / ')),
        h('h3', {}, 'Boyut'), yuzdele(o.kalibre) ? dagilimCiz(KALIBRE, yuzdele(o.kalibre)) : bilgi('Boyut sınıflaması için en az 3 tam görünen domates veya referans ölçü gerekir.'), h('small', {}, KALIBRE.map(([k, t]) => `${t}: ${o.kalibre[k]}`).join(' · ') + (o.olculmeyen ? ` · Ölçülmeyen: ${o.olculmeyen}` : '')),
        o.ortMm ? satir('Ortalama çap (yaklaşık)', `${sayi(o.ortMm)} mm`) : o.ortKareYuzde && satir('Ortalama büyüklük', `fotoğraf uzun kenarının %${sayi(o.ortKareYuzde, 1)}’i`),
        bilgi(o.ortMm ? 'Yaklaşık ölçüm: kamera açısı, perspektif ve referansın domatese uzaklığı sonucu değiştirir. Referanstan yakın veya uzak domatesler hatalı ölçülür.' : 'Referans ölçü yok: boyutlar mm değil, bu fotoğraftaki domateslere göre göreli tahmindir. Kameraya yakın olan daha büyük görünür.', 'uyari'),
        satir('Çürük şüphesi (mor kutu)', sayi(o.curuk)), satir('Leke şüphesi (pembe kutu)', o.lekeBakilan ? `${sayi(o.lekeli)} domates` : 'Bakılmadı'), o.lekeBakilan < o.toplam && h('small', {}, `${sayi(o.toplam - o.lekeBakilan)} domates leke araması için çok küçük veya eski sürümde analiz edilmiş.`), o.lekeli > 0 && [bilgi('Leke şüphesi, çevresinden koyu ve soluk bölgelerdir. Kuru çanak, sap veya kir de işaretlenmiş olabilir; gözle kontrol edin.', 'uyari'), dugme('Meyve kontrolüne “Çökük lekeler” ekle', () => kontroleEkle('meyve', 'Çökük lekeler'), 'ikincil')], o.duzeltilen > 0 && satir('Elle düzeltilen', sayi(o.duzeltilen))],
      h('details', {}, h('summary', {}, 'Model hakkında'), h('p', {}, `YOLO26s domates tespiti + olgunluk sınıflandırıcı, telefonda çalıştı (${sayi(f.analiz.ms / 1000, 1)} sn, ${f.analiz.mod === 'detay' ? 'detaylı' : 'hızlı'} mod). Yaklaşık 100 domatesten 15’ini kaçırabilir, 10 kutudan 1’i yanlış olabilir. Prototiptir; sonucu gözle kontrol edin.`)),
      dugme('Yeniden analiz: hızlı', () => analiz('hizli'), 'ikincil'), dugme('Yeniden analiz: detaylı', () => analiz('detay'), 'ikincil')));
    if (o && f.tur !== 'meyve') R.unshift(kart('Tonaj hesabı için', alan('Bu fotoğrafta kaç bitki var?', f, 'bitkiSay', { tur: 'tam', birim: 'bitki', degis: () => fotoDegisti(f), ipucu: f.tur === 'sera' ? 'Bitkileri sayabiliyorsanız yazın. Boş bırakırsanız bu fotoğraf tonaja girmez.' : 'Arkadaki veya yandaki bitkilerin domatesleri de kutulandıysa o kutuları silin.' }),
      canli(() => h('div', { class: 'buyuk' }, 'Bu fotoğraftaki toplam', h('b', {}, sayi(o.toplam + (f.arkada || 0)) + ' domates'), `${sayi(o.toplam)} görünen + ${sayi(f.arkada || 0)} arkada kalan`)), alan('Arkada kalan, fotoğrafta görünmeyen domates', f, 'arkada', { tur: 'tam', birim: 'adet', degis: () => { fotoDegisti(f); canliYenile(); }, ipucu: 'Bitkinin arkasına ve yaprakların altına bakıp yazın. Yazmadığınız bitkilerde uygulama, yazdıklarınızın oranını kullanır. Hiç yoksa 0 yazın.' })));
    R.push(kart('Düzelt ve işaretle', o?.toplam > 0 && h('p', {}, 'Bir domatesi düzeltmek için kutusuna dokunun.'),
      o && dugme('+ Kaçırılan domatesi ekle', () => kipSec({ tur: 'ekle' }, 'Eklenecek domatesin ortasına dokunun.'), 'ikincil'),
      analizli && dugme(f.ref?.b ? `Referans: ${girdi(f.ref.mm)} mm – değiştir` : 'Referans ölçü gir (cetvel / kart)', refSec, 'ikincil'), f.ref && dugme('Referansı kaldır', async () => { f.ref = null; kipSec(null); await yaz(); }, 'ikincil'),
      h('h3', {}, 'Belirti işaretle'), h('div', { class: 'secim' }, BELIRTI.map(b => h('button', { type: 'button', class: 'sec', onclick: () => kipSec({ tur: 'isaret', ad: b }, `${b} görünen noktaya dokunun.`) }, b))),
      h('small', {}, 'Çatlak otomatik bulunmaz; elle işaretleyin. İşaretler hastalık teşhisi değildir.')),
      kart('Not', notAlani('Fotoğraf açıklaması', f, 'not', () => fotoDegisti(f))),
      dugme('Fotoğrafı sil', async () => { if (await onay('Fotoğraf silinsin mi?', 'Analiz sonucu da silinir.', 'Sil')) { clearTimeout(fotoZaman); fotoBekleyen = null; await db.fotoSil(id); git(geri); } }, 'tehlike'));
    return R;
  }
  function kontroleEkle(a, m) { const q = K.kontrol[a]; q.durum = 'var'; q.belirti[m] ||= 'hafif'; degisti(); tost(`${KONTROL[a].ad} kontrolüne eklendi: ${m}`); }
  function yaprakSonuc() {
    if (!f.yaprak) return kart('Yaprak analizi', h('p', {}, 'Tek yaprağı veya küçük bir yaprak grubunu yakından, net ve aydınlıkta çekin.'), dugme('Yaprağı analiz et', () => analiz('yaprak')));
    const a = f.yaprak, o = yaprakOzet(a);
    return kart('Yaprak analizi', h('div', { class: 'buyuk ' + (['leke', 'renk'].includes(o.sonuc) ? 'eksi' : '') }, 'Sonuç', h('b', {}, YAPRAK_SONUC[o.sonuc]), o.n ? o.sonuc === 'supheli' ? 'İşaretli bölgeyi yakından yeniden çekin.' : `${o.n} bölgenin ${o.leke} tanesinde leke, ${o.renk} tanesinde renk sorunu şüphesi` : 'Daha yakından, yaprak kareyi dolduracak şekilde çekin.'),
      o.leke + o.renk > 0 && o.saglikli > 0 && h('small', {}, 'Fotoğraftaki etiketler şüpheli bölgelerin ortasını gösterir, tek tek lekeleri değil.'), h('br'),
      o.leke > 0 && dugme('Yaprak kontrolüne “Lekelenme” ekle', () => kontroleEkle('yaprak', 'Lekelenme'), 'ikincil'), o.renk > 0 && dugme('Yaprak kontrolüne “Sararma” ekle', () => kontroleEkle('yaprak', 'Sararma'), 'ikincil'),
      dugme('Yeniden analiz et', () => analiz('yaprak'), 'ikincil'), h('br'), h('br'), bilgi('Deneme aşamasındadır. Uzaktan çekilen, sap ve domates dolu karelerde sık yanılır; yaprağı yakından çekin. ' + TESHIS, 'uyari'));
  }
  const geri = f.tur === 'yaprak' && K.id !== 'hizli' ? `#/kayit/${K.id}/yaprak` : f.tur === 'bitki' ? (K.id === 'hizli' ? '#/arac/tonaj' : `#/kayit/${K.id}/tonaj`) : K.id === 'hizli' ? '#/arac/foto' : `#/kayit/${K.id}/${f.tur === 'ic' ? 'ic' : analizli ? 'foto' : f.tur}`;
  await tazele();
  return [ust(FOTO_TUR[f.tur] + ' fotoğrafı', K.uretici, geri, h('button', { 'aria-label': 'Yakınlaştır', onclick: () => kap.classList.toggle('yakin') }, ikon('buyut'))), h('main', {}, yon, kap, sonuc)];
}

/* ---------- Ayarlar, yedek, lisans ---------- */
async function ayarEkrani() {
  const tah = await navigator.storage?.estimate?.().catch(() => null), e = { a: ayarlar.esik[0], b: ayarlar.esik[1] }, sonY = await db.ayarOku('sonYedek');
  const es = () => { if (e.a > 0 && e.b > e.a) { ayarlar.esik = [e.a, e.b]; db.ayarYaz('ayarlar', ayarlar); } canliYenile(); };
  return [ust('Ayarlar ve yedek'), h('main', {}, kart('Yedekleme', h('p', {}, sonY ? `Son yedek: ${new Date(sonY).toLocaleString('tr-TR')}` : 'Henüz yedek alınmadı.'), h('p', {}, 'Kayıtlar yalnızca bu telefondadır. Telefon kaybolursa veya uygulama silinirse geri gelmez; düzenli yedek alın.'),
    dugme('Yedek al (kayıtlar + fotoğraflar)', async () => { await kaydet(); const L = await db.kayitlar(), P = []; for (const k of L) P.push(...(await db.fotolar(k.id))); await dosyaVer(yedekPaketle(L, P), `domates-yedek_${yeniKayit().tarih}.deksyedek`, 'Yedek hazır', `${L.length} kayıt, ${P.length} fotoğraf. Dosyayı telefon dışında bir yerde saklayın. Üretici bilgileri şifresizdir.`); await db.ayarYaz('sonYedek', Date.now()); }),
    h('label', { class: 'dosya ikincil', style: 'margin-top:8px' }, 'Yedekten geri yükle', h('input', { type: 'file', class: 'gizli', onchange: async x => { const d = x.target.files[0]; x.target.value = ''; if (!d) return; try { const y = await yedekAc(d); if (!(await onay('Geri yüklensin mi?', `${new Date(y.tarih).toLocaleString('tr-TR')} tarihli yedek: ${y.kayitlar.length} kayıt, ${y.fotolar.length} fotoğraf. Aynı kayıtlar yedekteki haliyle değiştirilir, diğer kayıtlar kalır.`, 'Geri yükle', ''))) return; await kaydet(); await db.topluYaz(y.kayitlar, y.fotolar); K = null; tost('Yedek geri yüklendi'); git('#/gecmis'); } catch (q) { mesaj(q); } } }))),
    kart('Kalibre sınırları (mm)', h('p', {}, 'Yalnızca referans ölçülü fotoğraflarda kullanılır.'), h('div', { class: 'iki' }, alan('Küçük: altı', e, 'a', { tur: 'sayi', degis: es }), alan('Büyük: üstü', e, 'b', { tur: 'sayi', degis: es })), canli(() => !(e.a > 0 && e.b > e.a) && bilgi('Büyük sınırı, küçük sınırından fazla olmalı.', 'kotu'))),
    kart('Çevrimdışı durum', hazirlikKarti(), h('p', {}, 'İnternet yalnızca ilk kurulum, model indirme ve güncelleme için gerekir. Paylaşma, seçtiğiniz uygulamanın bağlantısını kullanır.'), tah && satir('Kullanılan alan', `${sayi(tah.usage / 1048576)} MB`)),
    kart('Lisans', satir('Lisans sahibi', lisans.ad), satir('Süre', lisans.bitis ? tarihYaz(lisans.bitis) : 'Süresiz'), satir('Cihaz kodu', lisans.cihaz), satir('Sürüm', SURUM)),
    kart('Hakkında', h('p', {}, 'Fotoğraf analizi: ParsaVictor / tomato-ripeness-detection (YOLO26, AGPL-3.0; veri CC BY 4.0). Çalışma motoru: ONNX Runtime Web (MIT). PDF: jsPDF (MIT). Yazı tipi: Fira Sans (OFL).'), h('p', {}, 'Fotoğraflar ve kayıtlar hiçbir sunucuya gönderilmez.')))];
}
async function lisansEkrani(hata) {
  const kod = await kodum(), o = { m: '' };
  const metin = `Domates Ekspertiz cihaz kodum: ${kod}`;
  return [ust('Domates Ekspertiz', 'Lisans etkinleştirme', null), h('main', {}, hata && bilgi(hata, 'kotu'),
    kart('1. Cihaz kodunuzu gönderin', h('p', { class: 'kod' }, kod), dugme('Kodu gönder', async () => { if (navigator.share) await navigator.share({ text: metin }).catch(() => {}); else { await navigator.clipboard.writeText(metin); tost('Kod kopyalandı'); } }), h('small', {}, 'Önce uygulamayı ana ekrana ekleyin ve oradaki simgeden açın. Tarayıcıdaki kod, simgeden açılınca görünen koddan farklı olabilir.')),
    kart('2. Lisans anahtarını yapıştırın', notAlani('Lisans anahtarı', o, 'm', null, 'DEKS-…'), dugme('Etkinleştir', async () => { lisans = await lisansEtkinlestir(o.m); navigator.storage?.persist?.(); tost(`Hoş geldiniz, ${lisans.ad}`); git('#/'); ciz(); })), bilgi('Etkinleştirme internet gerektirmez. Lisans yalnızca bu cihazda çalışır.'))];
}

/* ---------- Yönlendirme ---------- */
let cizim = 0, sonHash;
async function ciz() {
  const no = ++cizim, eski = urls, y = scrollY, ayni = sonHash === location.hash;
  urls = []; canliSifirla();
  const [, r, a, b] = location.hash.split('/');
  let n;
  try {
    n = !lisans || lisans.hata ? await lisansEkrani(lisans?.hata) : r === 'kayit' ? await kayitEkrani(a, b) : r === 'arac' && ['foto', 'tonaj', 'fiyat'].includes(a) ? await aracEkrani(a) : r === 'gecmis' ? await listeEkrani(false) : r === 'raporlar' ? await listeEkrani(true) : r === 'foto' ? await fotoEkrani(a) : r === 'ayarlar' ? await ayarEkrani() : await anaEkran();
  } catch (e) { console.error(e); n = [ust('Bir sorun oluştu'), h('main', {}, bilgi(e.message || String(e), 'kotu'), dugme('Ana ekrana dön', () => git('#/')))]; }
  if (no !== cizim) return;
  document.querySelectorAll('dialog').forEach(d => d.close());
  kok.replaceChildren(...n.flat(9).filter(Boolean)); eski.forEach(u => URL.revokeObjectURL(u));
  sonHash = location.hash; scrollTo(0, ayni ? y : 0);
}
addEventListener('hashchange', async () => { await kaydet(); ciz(); });
addEventListener('unhandledrejection', e => mesaj(e.reason));
(async () => {
  try {
    if (!globalThis.crypto?.subtle) throw new Error('Uygulama güvenli bağlantı (https://) ile açılmalı.');
    Object.assign(ayarlar, await db.ayarOku('ayarlar')); lisans = await lisansDurumu();
    modelHazir = (await modelDurumu()).hazir;
  } catch (e) { kok.replaceChildren(ust('Domates Ekspertiz', null, null), h('main', {}, bilgi('Uygulama başlatılamadı: ' + (e.message || e) + ' Gizli sekme kullanıyorsanız normal sekmede açın.', 'kotu'))); return; }
  await ciz();
  if ('serviceWorker' in navigator) {
    const vardi = !!navigator.serviceWorker.controller;
    let yenilendi;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!vardi) return void (lisans && !lisans.hata && ['', '#/', '#/ayarlar'].includes(location.hash) && ciz()); if (yenilendi) location.reload(); });
    const r = await navigator.serviceWorker.register('sw.js').catch(e => mesaj(new Error('Çevrimdışı kurulum başarısız: ' + e.message)));
    const sor = async w => { if (vardi && (await onay('Yeni sürüm hazır', 'Kayıtlarınız korunur.', 'Şimdi güncelle', ''))) { await kaydet(); yenilendi = true; w.postMessage('gec'); } };
    if (r?.waiting) sor(r.waiting);
    r?.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => w.state === 'installed' && sor(w)); });
  }
})();
