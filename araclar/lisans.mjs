// node araclar/lisans.mjs anahtar            → anahtar çifti üretir (bir kez)
// node araclar/lisans.mjs ver "Ad" CIHAZKODU [YYYY-AA-GG]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { ALG, lisansUret, b64y } from '../app/js/lisans-ortak.js';
const G = new URL('../gizli/', import.meta.url), O = new URL('ozel-anahtar.txt', G), [, , k, ...a] = process.argv;
if (k === 'anahtar') {
  if (existsSync(O)) { console.error('gizli/ozel-anahtar.txt zaten var. Değişirse verilmiş lisanslar geçersiz olur.'); process.exit(1); }
  const c = await crypto.subtle.generateKey(ALG, true, ['sign', 'verify']);
  const { kty, crv, x, y } = await crypto.subtle.exportKey('jwk', c.publicKey);
  mkdirSync(G, { recursive: true });
  writeFileSync(O, 'DEKSOZEL-' + b64y(new TextEncoder().encode(JSON.stringify(await crypto.subtle.exportKey('jwk', c.privateKey)))) + '\n', { mode: 0o600 });
  writeFileSync(new URL('../app/js/lisans-anahtari.js', import.meta.url), `// Açık anahtar (gizli değildir). Özel anahtar yalnızca gizli/ klasöründedir.\nexport const ACIK_ANAHTAR = ${JSON.stringify({ kty, crv, x, y })};\n`);
  console.log('Anahtarlar üretildi. gizli/ozel-anahtar.txt dosyasını yedekleyin ve kimseyle paylaşmayın.');
} else if (k === 'ver') {
  const jwk = JSON.parse(Buffer.from(readFileSync(O, 'utf8').trim().slice(9), 'base64url'));
  console.log(await lisansUret(jwk, { ad: a[0], cihaz: a[1], bitis: a[2] || null }));
} else { console.log('Kullanım: anahtar | ver "Ad Soyad" CIHAZ-KODU [bitiş tarihi]'); }
