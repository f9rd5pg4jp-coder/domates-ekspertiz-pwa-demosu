// Yerel veritabanı (IndexedDB). Veriler telefondan dışarı çıkmaz.
let vt;
const ac = () => (vt ||= new Promise((ok, no) => {
  const r = indexedDB.open('domates-ekspertiz', 1);
  r.onupgradeneeded = () => {
    const d = r.result;
    d.createObjectStore('kayitlar', { keyPath: 'id' });
    d.createObjectStore('fotolar', { keyPath: 'id' }).createIndex('kayitId', 'kayitId');
    d.createObjectStore('ayar');
  };
  r.onsuccess = () => { r.result.onclose = () => (vt = null); r.result.onversionchange = () => { r.result.close(); vt = null; }; ok(r.result); };
  r.onerror = () => { vt = null; no(r.error); };
}));
async function islem(depolar, mod, f) {
  const d = await ac();
  return new Promise((ok, no) => {
    const t = d.transaction(depolar, mod);
    let s;
    const q = f(...[].concat(depolar).map(x => t.objectStore(x)));
    if (q instanceof IDBRequest) q.onsuccess = () => (s = q.result);
    t.oncomplete = () => ok(s);
    t.onabort = t.onerror = () => no(t.error?.name === 'QuotaExceededError' ? new Error('Telefonda yer kalmadı. Yedek alıp eski kayıtları silin.') : t.error);
  });
}
export const ayarOku = k => islem('ayar', 'readonly', a => a.get(k));
export const ayarYaz = (k, v) => islem('ayar', 'readwrite', a => a.put(v, k));
export const kayitOku = id => islem('kayitlar', 'readonly', a => a.get(id));
export const kayitYaz = k => islem('kayitlar', 'readwrite', a => a.put(structuredClone(k)));
export const kayitlar = async () => (await islem('kayitlar', 'readonly', a => a.getAll())).filter(k => k.id !== 'hizli')
  .sort((a, b) => (b.tarih || '').localeCompare(a.tarih || '') || b.guncelleme - a.guncelleme);
export const fotolar = async kid => (await islem('fotolar', 'readonly', a => a.index('kayitId').getAll(kid))).sort((a, b) => a.tarih - b.tarih);
export const fotoOku = id => islem('fotolar', 'readonly', a => a.get(id));
export const fotoYaz = f => islem('fotolar', 'readwrite', a => a.put(f));
export const fotoSil = id => islem('fotolar', 'readwrite', a => a.delete(id));
export const kayitSil = id => islem(['kayitlar', 'fotolar'], 'readwrite', (k, f) => {
  k.delete(id);
  f.index('kayitId').openKeyCursor(IDBKeyRange.only(id)).onsuccess = e => { const c = e.target.result; if (c) { f.delete(c.primaryKey); c.continue(); } };
});
/** Hızlı araç taslağını kalıcı kayda taşır (fotoğraflarıyla). */
export const tasi = (yeni, eskiId) => islem(['kayitlar', 'fotolar'], 'readwrite', (k, f) => {
  k.put(structuredClone(yeni)); k.delete(eskiId);
  f.index('kayitId').openCursor(IDBKeyRange.only(eskiId)).onsuccess = e => { const c = e.target.result; if (c) { c.update({ ...c.value, kayitId: yeni.id }); c.continue(); } };
});
/** Geri yükleme tek işlemde: ya hepsi yazılır ya hiçbiri. */
export const topluYaz = (K, F) => islem(['kayitlar', 'fotolar'], 'readwrite', (k, f) => { K.forEach(x => k.put(x)); F.forEach(x => f.put(x)); });
