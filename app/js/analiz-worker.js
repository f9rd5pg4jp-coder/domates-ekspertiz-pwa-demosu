import * as ort from '../vendor/ort.wasm.bundle.min.mjs';
import { analizEt, GIRIS, KIRPMA } from './analiz.js';
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = { wasm: new URL('../vendor/ort-wasm-simd-threaded.wasm', import.meta.url).href };
let motor, kontrol;
const al = async (u, tur) => {
  const r = await fetch(new URL('../model/' + u, import.meta.url));
  if (!r.ok) throw new Error('Model dosyası yok: ' + u);
  return r[tur]();
};
async function hazirla() {
  if (motor) return;
  const ses = async u => ort.InferenceSession.create(new Uint8Array(await al(u, 'arrayBuffer')), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  kontrol = await al('curuk-kontrol.json', 'json');
  const T = await ses('domates-tespit.onnx'), O = await ses('olgunluk.onnx');
  motor = {
    tespit: async t => (await T.run({ images: new ort.Tensor('float32', t, [1, 3, GIRIS, GIRIS]) })).output0.data,
    olgunluk: async t => { const r = await O.run({ x: new ort.Tensor('float32', t, [1, 3, KIRPMA, KIRPMA]) }); return { p: Array.from(r.p.data), e: r.e.data }; },
  };
}
onmessage = async ({ data: { px, w, h, mod } }) => {
  try {
    await hazirla();
    const t0 = performance.now();
    const D = await analizEt(motor, { px: new Uint8ClampedArray(px), w, h }, kontrol, mod, v => postMessage({ ilerleme: v }));
    postMessage({ sonuc: D, ms: Math.round(performance.now() - t0) });
  } catch (e) { postMessage({ hata: String(e?.message || e) }); }
};
