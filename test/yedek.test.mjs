import test from 'node:test'; import a from 'node:assert/strict';
import { yedekPaketle, yedekAc } from '../app/js/yedek.js';
const F = [1, 2].map(i => ({ id: 'f' + i, kayitId: 'k', tur: 'meyve', blob: new Blob([new Uint8Array(1000 * i).fill(i)], { type: 'image/jpeg' }) }));
const y = yedekPaketle([{ id: 'k', uretici: 'Çiğdem Öztürk' }], F);
test('yedek gidiş-dönüş bayt bayt aynı', async () => { const g = await yedekAc(y); a.equal(g.kayitlar[0].uretici, 'Çiğdem Öztürk'); for (const i of [0, 1]) { a.deepEqual(new Uint8Array(await g.fotolar[i].blob.arrayBuffer()), new Uint8Array(await F[i].blob.arrayBuffer())); a.equal(g.fotolar[i].blob.type, 'image/jpeg'); a.ok(!('_yer' in g.fotolar[i])); } });
test('yarım veya yabancı dosya reddedilir', async () => { await a.rejects(yedekAc(y.slice(0, y.size - 10)), /eksik/); await a.rejects(yedekAc(new Blob(['merhaba dünya, bu yedek değil'])), /yedeği değil/); });
