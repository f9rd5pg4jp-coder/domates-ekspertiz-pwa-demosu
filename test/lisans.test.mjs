import test from 'node:test'; import a from 'node:assert/strict';
import { ALG, IMZ, b64c, cihazKodu, kodDuzelt, lisansAyikla, lisansUret } from '../app/js/lisans-ortak.js';
const c = await crypto.subtle.generateKey(ALG, true, ['sign', 'verify']), jwk = await crypto.subtle.exportKey('jwk', c.privateKey), kod = await cihazKodu(await crypto.subtle.exportKey('raw', c.publicKey));
const dogru = async m => { const [g, s] = m.slice(5).split('.'); return crypto.subtle.verify(IMZ, c.publicKey, b64c(s), new TextEncoder().encode(g)); };
test('cihaz kodu biçimi', () => { a.match(kod, /^([0-9A-Z]{4}-){3}[0-9A-Z]{4}$/); a.equal(kodDuzelt(kod.toLowerCase().replace(/-/g, ' ')), kod); a.equal(kodDuzelt('123'), null); });
test('imza ve Türkçe ad; değiştirilen lisans geçmez', async () => { const m = await lisansUret(jwk, { ad: 'Şükrü Çağlı', cihaz: kod }); a.ok(await dogru(m)); const g = JSON.parse(new TextDecoder().decode(b64c(m.slice(5).split('.')[0]))); a.equal(g.ad, 'Şükrü Çağlı'); a.equal(g.bitis, null); g.cihaz = '0000-0000-0000-0000'; a.equal(await dogru('DEKS-' + Buffer.from(JSON.stringify(g)).toString('base64url') + '.' + m.split('.')[1]), false); });

test('lisans mesajdan ayıklanır; eksik kopya kabul edilmez', async () => {
  const m = await lisansUret(jwk, { ad: 'Bilal', cihaz: kod });
  for (const x of [m, `Lisansın: ${m} kolay gelsin`, '```\n' + m + '\n```', m.slice(0, 50) + '\n ' + m.slice(50), '\u200e' + m + '\u2060', m.replace('DEKS-', 'Deks\u2013')]) a.equal(lisansAyikla(x), m);
  a.equal(lisansAyikla(m.slice(0, -5)), null); a.equal(lisansAyikla(kod), null);
});
