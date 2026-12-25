// Lisans verme sayfası (uygulama sahibi için). Özel anahtar koda gömülü DEĞİLDİR; elle girilir ve istenirse yalnızca bu sekmede tutulur.
import { h, alan, notAlani, kart, bilgi, tost } from './ui.js';
import { lisansUret, b64c } from './lisans-ortak.js';
import { ACIK_ANAHTAR } from './lisans-anahtari.js';
const o = { ozel: '', ad: '', cihaz: '', bitis: '' }, sonuc = h('div');
document.getElementById('uygulama').append(h('header', { class: 'ust' }, h('div', {}, h('h1', {}, 'Lisans verme'), h('small', {}, 'Yalnızca uygulama sahibi için'))), h('main', {},
  kart('Lisans bilgileri', alan('Özel anahtarınız', o, 'ozel', { tur: 'password', placeholder: 'DEKSOZEL-…', ipucu: 'Bu sayfa anahtarı kaydetmez ve hiçbir yere göndermez.' }), alan('Kişinin adı', o, 'ad'), alan('Cihaz kodu', o, 'cihaz', { placeholder: 'AB12-CD34-EF56-GH78' }), alan('Bitiş tarihi', o, 'bitis', { tur: 'date', ipucu: 'Boş bırakılırsa süresizdir.' }),
    h('button', { class: 'd', type: 'button', onclick: async () => {
      try {
        const s = o.ozel.trim(); if (!s.startsWith('DEKSOZEL-')) throw new Error('Özel anahtar "DEKSOZEL-" ile başlamalı.');
        let j; try { j = JSON.parse(new TextDecoder().decode(b64c(s.slice(9)))); } catch { throw new Error('Özel anahtar eksik kopyalanmış.'); }
        if (j.x !== ACIK_ANAHTAR.x) throw new Error('Bu özel anahtar bu uygulamaya ait değil.');
        const c = { v: await lisansUret(j, { ad: o.ad, cihaz: o.cihaz, bitis: o.bitis || null }) };
        sonuc.replaceChildren(kart('Lisans anahtarı', notAlani('Bu metni kişiye gönderin', c, 'v'), h('button', { class: 'd', type: 'button', onclick: async () => { if (navigator.share) await navigator.share({ text: c.v }).catch(() => {}); else { await navigator.clipboard.writeText(c.v); tost('Kopyalandı'); } } }, 'Gönder / kopyala')));
        sonuc.scrollIntoView({ behavior: 'smooth' });
      } catch (e) { tost(e.message, true); }
    } }, 'Lisans oluştur')), sonuc, bilgi('Lisans yalnızca bu cihaz kodunda çalışır. Kişi telefon değiştirirse yeni cihaz kodu için yeniden lisans verin.')));
