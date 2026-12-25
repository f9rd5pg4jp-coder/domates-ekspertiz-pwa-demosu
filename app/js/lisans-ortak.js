export const ALG = { name: 'ECDSA', namedCurve: 'P-256' }, IMZ = { name: 'ECDSA', hash: 'SHA-256' }, ON_EK = 'DEKS-';
export const b64y = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const b64c = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
/** Mesajdan lisansı ayıklar: başındaki/sonundaki yazı, tırnak, satır sonu ve görünmez karakterler sorun olmasın */
export const lisansAyikla = m => { const s = String(m || '').replace(/[\s\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\u00ad]/g, '').replace(/[\u2010-\u2015\u2212]/g, '-'), r = s.match(/DEKS-([\w-]+\.[\w-]{86})/i); return r ? ON_EK + r[1] : null; };
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // I, L, O, U yok: telefonda okurken karışmasın
export async function cihazKodu(ham) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', ham));
  let s = '', b = 0, n = 0;
  for (const x of h) { b = ((b << 8) | x) & 0xffff; n += 8; while (n >= 5 && s.length < 16) { n -= 5; s += ABC[(b >> n) & 31]; } }
  return s.match(/.{4}/g).join('-');
}
export const kodDuzelt = k => { const s = String(k).toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); return /^[0-9A-HJKMNP-TV-Z]{16}$/.test(s) ? s.match(/.{4}/g).join('-') : null; };
export async function lisansUret(ozelJwk, { ad, cihaz, bitis = null }) {
  const kod = kodDuzelt(cihaz);
  if (!kod) throw new Error('Cihaz kodu 16 karakter olmalı (örnek: AB12-CD34-EF56-GH78).');
  if (!ad?.trim()) throw new Error('Kişi adı gerekli.');
  const k = await crypto.subtle.importKey('jwk', ozelJwk, ALG, false, ['sign']);
  const g = b64y(new TextEncoder().encode(JSON.stringify({ v: 1, ad: ad.trim(), cihaz: kod, tarih: new Date().toISOString().slice(0, 10), bitis })));
  return ON_EK + g + '.' + b64y(await crypto.subtle.sign(IMZ, k, new TextEncoder().encode(g)));
}
