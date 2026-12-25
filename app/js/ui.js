import { sayiOku, girdi } from './sayi.js';
export function h(e, o = {}, ...c) {
  const n = document.createElement(e);
  for (const [k, v] of Object.entries(o || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'class') n.className = v;
    else if (k in n && !['list', 'form', 'type', 'role'].includes(k) && typeof v !== 'string') n[k] = v;
    else if (k === 'value') n.value = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...c.flat(9).filter(x => x != null && x !== false));
  return n;
}
// Canlı bölgeler: veri değişince yalnızca bu düğümler yenilenir (klavye odağı kaybolmaz)
let canlilar = [];
export const canliSifirla = () => (canlilar = []);
export function canli(f) { const n = h('div', { class: 'canli', 'aria-live': 'polite' }); const g = () => n.replaceChildren(...[f()].flat(9).filter(Boolean)); g(); canlilar.push(g); return n; }
export const canliYenile = () => canlilar.forEach(g => g());

export const kart = (b, ...c) => h('section', { class: 'kart' }, b && h('h2', {}, b), ...c);
export const bilgi = (t, tur = '') => h('p', { class: 'bilgi ' + tur }, t);
let no = 0;
export function alan(et, o, k, { tur = 'text', birim, ipucu, degis, ...ek } = {}) {
  const id = 'a' + ++no, s = tur === 'sayi' || tur === 'tam', hata = h('small', { class: 'hata', id: id + 'h' });
  const i = h('input', {
    id, value: s ? girdi(o[k]) : o[k] ?? '', type: s ? 'text' : tur, inputmode: tur === 'sayi' ? 'decimal' : tur === 'tam' ? 'numeric' : null, autocomplete: 'off', 'aria-describedby': id + 'h', ...ek,
    oninput: () => {
      if (s) {
        const v = sayiOku(i.value), y = i.value.trim() !== '' && v == null;
        hata.textContent = y ? 'Geçerli bir sayı girin' : ek.enCok != null && v > ek.enCok ? `En fazla ${ek.enCok} olabilir` : '';
        o[k] = tur === 'tam' && v != null ? Math.round(v) : v;
      } else o[k] = i.value;
      i.toggleAttribute('aria-invalid', !!hata.textContent);
      degis?.(o[k]);
    },
  });
  return h('div', { class: 'alan' }, h('label', { for: id }, et), h('div', { class: 'giris' }, i, birim && h('span', { class: 'birim' }, birim)), hata, ipucu && h('small', {}, ipucu));
}
/** Tek seçimli büyük düğmeler. secenek: [[değer, etiket]] */
export function secim(o, k, secenek, degis, { bos = false, ad } = {}) {
  const d = secenek.map(([v, t]) => h('button', { type: 'button', class: 'sec', onclick: () => { o[k] = bos && o[k] === v ? null : v; ciz(); degis?.(o[k]); } }, t));
  const ciz = () => d.forEach((b, i) => b.setAttribute('aria-pressed', o[k] === secenek[i][0]));
  ciz();
  return h('div', { class: 'secim', role: 'group', 'aria-label': ad }, d);
}
export function notAlani(et, o, k, degis, ph = 'İsteğe bağlı') {
  const id = 'a' + ++no;
  return h('div', { class: 'alan' }, h('label', { for: id }, et), h('textarea', { id, rows: '3', placeholder: ph, value: o[k] || '', oninput: e => { o[k] = e.target.value; degis?.(); } }));
}
/** Çoklu ölçüm listesi (Brix, meyve sayısı, ağırlık): yaz → Ekle; dokun → sil */
export function ornekler(o, k, { et, birim, en = [0, Infinity], yaz, degis }) {
  const id = 'a' + ++no, l = h('div', { class: 'ornekler' }), hata = h('small', { class: 'hata' });
  o[k] ||= [];
  const ciz = () => l.replaceChildren(...o[k].map((v, i) => h('button', { type: 'button', class: 'ornek', 'aria-label': `${girdi(v)} ${birim}, sil`, onclick: () => { o[k].splice(i, 1); ciz(); degis(); } }, `${girdi(v)} ✕`)));
  const ekle = () => {
    const v = sayiOku(i.value);
    if (v == null || v < en[0] || v > en[1]) { hata.textContent = `${girdi(en[0])}–${girdi(en[1])} arasında bir değer girin`; return; }
    hata.textContent = ''; o[k].push(v); i.value = ''; i.focus(); ciz(); degis();
  };
  const i = h('input', { id, type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: yaz, onkeydown: e => e.key === 'Enter' && (e.preventDefault(), ekle()) });
  ciz();
  return h('div', { class: 'alan' }, h('label', { for: id }, et), h('div', { class: 'giris' }, i, h('span', { class: 'birim' }, birim), h('button', { type: 'button', class: 'd ikincil dar', onclick: ekle }, 'Ekle')), hata, l);
}
export function tost(t, hata) {
  document.querySelector('.tost')?.remove();
  const n = h('div', { class: 'tost' + (hata ? ' hatali' : ''), role: hata ? 'alert' : 'status' }, t);
  document.body.append(n); setTimeout(() => n.remove(), hata ? 7000 : 3000);
}
/** Alt pencere. Seçilen değerle çözülür; dışına dokununca null. */
export function pencere(baslik, govde, dugmeler = [['Kapat', null, 'ikincil']]) {
  return new Promise(ok => {
    let s = null;
    const d = h('dialog', { onclick: e => e.target === d && d.close(), onclose: () => { d.remove(); ok(s); } });
    const bitir = v => { s = v; d.close(); };
    d.append(h('div', { class: 'ic' }, h('h2', {}, baslik), typeof govde === 'function' ? govde(bitir) : govde, h('div', { class: 'dugmeler' }, dugmeler.map(([t, v, c]) => h('button', { type: 'button', class: 'd ' + (c || ''), onclick: () => (typeof v === 'function' ? v(bitir) : bitir(v)) }, t)))));
    document.body.append(d); d.showModal();
  });
}
export const onay = (b, m, evet = 'Evet', c = 'tehlike') => pencere(b, h('p', {}, m), [['Vazgeç', null, 'ikincil'], [evet, true, c]]);
export function dosyaVer(blob, ad, baslik, aciklama) {
  // Paylaşım yeni bir dokunuş ister (iOS); bu yüzden dosya hazırlandıktan sonra ayrı düğmelerle sunulur.
  const f = new File([blob], ad, { type: blob.type }), u = URL.createObjectURL(blob);
  const paylas = navigator.canShare?.({ files: [f] });
  return pencere(baslik, h('div', {}, h('p', {}, h('b', {}, ad), ` · ${(blob.size / 1048576).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} MB`), aciklama && h('p', {}, aciklama),
    !paylas && bilgi('Bu tarayıcı dosya paylaşımını desteklemiyor; “İndir” ile kaydedip paylaşabilirsiniz.')), [
    ['Kapat', null, 'ikincil'],
    ['İndir', () => { const a = h('a', { href: u, download: ad }); document.body.append(a); a.click(); a.remove(); }, paylas ? 'ikincil' : ''],
    ...(paylas ? [['Paylaş / Kaydet', () => navigator.share({ files: [f], title: ad }).catch(e => e.name !== 'AbortError' && tost('Paylaşılamadı: ' + e.message, true))]] : []),
  ]).finally(() => setTimeout(() => URL.revokeObjectURL(u), 60000));
}
