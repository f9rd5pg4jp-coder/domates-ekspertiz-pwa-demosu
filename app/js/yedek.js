// Yedek: "DEKSYDK1" + 4 bayt JSON uzunluğu + JSON + ardışık JPEG'ler. Bellekte büyük metin oluşturmaz.
const IMZA = 'DEKSYDK1';
export function yedekPaketle(kayitlar, fotolar) {
  let yer = 0;
  const f = fotolar.map(({ blob, ...m }) => { const y = { ...m, _yer: yer, _boy: blob.size, _tip: blob.type }; yer += blob.size; return y; });
  const j = new TextEncoder().encode(JSON.stringify({ surum: 1, tarih: new Date().toISOString(), kayitlar, fotolar: f }));
  const u = new Uint8Array(4); new DataView(u.buffer).setUint32(0, j.length);
  return new Blob([IMZA, u, j, ...fotolar.map(x => x.blob)], { type: 'application/octet-stream' });
}
export async function yedekAc(dosya) {
  const bas = new Uint8Array(await dosya.slice(0, 12).arrayBuffer());
  if (bas.length < 12 || new TextDecoder().decode(bas.slice(0, 8)) !== IMZA) throw new Error('Bu dosya bir Domates Ekspertiz yedeği değil.');
  const n = new DataView(bas.buffer).getUint32(8);
  let j;
  try { j = JSON.parse(await dosya.slice(12, 12 + n).text()); } catch { throw new Error('Yedek dosyası bozuk veya eksik.'); }
  if (j.surum !== 1 || !Array.isArray(j.kayitlar) || !Array.isArray(j.fotolar)) throw new Error('Yedek sürümü tanınmadı.');
  const govde = 12 + n, son = j.fotolar.reduce((a, f) => Math.max(a, f._yer + f._boy), 0);
  if (dosya.size !== govde + son) throw new Error('Yedek dosyası eksik (yarım kopyalanmış olabilir). Hiçbir şey değiştirilmedi.');
  const fotolar = [];
  for (const { _yer, _boy, _tip, ...m } of j.fotolar)
    fotolar.push({ ...m, blob: new Blob([await dosya.slice(govde + _yer, govde + _yer + _boy).arrayBuffer()], { type: _tip }) });
  return { tarih: j.tarih, kayitlar: j.kayitlar, fotolar };
}
