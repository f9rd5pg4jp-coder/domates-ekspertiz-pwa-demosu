// Sunucusuz, cihaza bağlı lisans. Cihaz anahtarı dışa aktarılamaz üretilir; lisans, cihaz koduna ECDSA P-256 ile imzalanır.
import { ayarOku, ayarYaz } from './db.js';
import { ACIK_ANAHTAR } from './lisans-anahtari.js';
import { b64c, b64y, cihazKodu, ALG, IMZ, ON_EK } from './lisans-ortak.js';
async function cihaz() {
  let c = await ayarOku('cihaz');
  if (!c) { c = await crypto.subtle.generateKey(ALG, false, ['sign', 'verify']); await ayarYaz('cihaz', c); }
  return { ...c, privateKey: c.privateKey, publicKey: c.publicKey, kod: await cihazKodu(await crypto.subtle.exportKey('raw', c.publicKey)) };
}
export const kodum = async () => (await cihaz()).kod;
export async function lisansDogrula(metin) {
  const c = await cihaz(), m = String(metin || '').replace(/\s/g, '');
  if (!m.startsWith(ON_EK)) throw new Error('Lisans anahtarı "DEKS-" ile başlamalı. Mesajın tamamını kopyalayın.');
  const [g, s] = m.slice(ON_EK.length).split('.');
  let v, gecerli = false;
  try {
    const a = await crypto.subtle.importKey('jwk', ACIK_ANAHTAR, ALG, false, ['verify']);
    gecerli = await crypto.subtle.verify(IMZ, a, b64c(s), new TextEncoder().encode(g));
    v = JSON.parse(new TextDecoder().decode(b64c(g)));
  } catch { gecerli = false; }
  if (!gecerli) throw new Error('Lisans anahtarı geçersiz veya eksik kopyalanmış.');
  if (v.cihaz !== c.kod) throw new Error('Bu lisans başka bir cihaz için verilmiş.');
  if (v.bitis && v.bitis < new Date().toISOString().slice(0, 10)) throw new Error('Lisans süresi dolmuş.');
  // Cihaz anahtarına gerçekten sahip olunduğunu kanıtla
  const r = crypto.getRandomValues(new Uint8Array(32));
  if (!(await crypto.subtle.verify(IMZ, c.publicKey, await crypto.subtle.sign(IMZ, c.privateKey, r), r))) throw new Error('Cihaz anahtarı doğrulanamadı.');
  return v;
}
export async function lisansEtkinlestir(m) { const v = await lisansDogrula(m); await ayarYaz('lisans', m.replace(/\s/g, '')); return v; }
export async function lisansDurumu() {
  const m = await ayarOku('lisans');
  if (!m) return null;
  try { return await lisansDogrula(m); } catch (e) { return { hata: e.message }; }
}
