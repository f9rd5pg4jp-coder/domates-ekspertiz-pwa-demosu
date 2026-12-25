import * as ort from '../vendor/ort.wasm.bundle.min.mjs';
import { analizEt, GIRIS, KIRPMA } from './analiz.js';
import { domatesLekeleri, yaprakAnalizEt, YAPRAK } from './leke.js';
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = { wasm: new URL('../vendor/ort-wasm-simd-threaded.wasm', import.meta.url).href };
let motor, kontrol, yaprakMotor;
const al = async (u, tur) => {
  const r = await fetch(new URL('../model/' + u, import.meta.url));
  if (!r.ok) throw new Error('Model dosyası yok: ' + u);
  return r[tur]();
};
const ses = async u => ort.InferenceSession.create(new Uint8Array(await al(u, 'arrayBuffer')), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
async function hazirla() {
  if (motor) return;
  kontrol = await al('curuk-kontrol.json', 'json');
  const T = await ses('domates-tespit.onnx'), O = await ses('olgunluk.onnx');
  motor = {
    tespit: async t => (await T.run({ images: new ort.Tensor('float32', t, [1, 3, GIRIS, GIRIS]) })).output0.data,
    olgunluk: async t => { const r = await O.run({ x: new ort.Tensor('float32', t, [1, 3, KIRPMA, KIRPMA]) }); return { p: Array.from(r.p.data), e: r.e.data }; },
  };
}
async function yaprakHazirla() {
  if (yaprakMotor) return;
  const Y = await ses('yaprak.onnx');
  yaprakMotor = { yaprak: async t => Array.from((await Y.run({ x: new ort.Tensor('float32', t, [1, 3, YAPRAK.boy, YAPRAK.boy]) })).p.data) };
}
onmessage = async ({ data: { px, w, h, mod } }) => {
  try {
    const im = { px: new Uint8ClampedArray(px), w, h }, il = v => postMessage({ ilerleme: v });
    await (mod === 'yaprak' ? yaprakHazirla() : hazirla());
    const t0 = performance.now();
    let D;
    if (mod === 'yaprak') D = await yaprakAnalizEt(yaprakMotor, im, il);
    else { D = await analizEt(motor, im, kontrol, mod, il); for (const d of D) d.leke = domatesLekeleri(im, d); }
    postMessage({ sonuc: D, ms: Math.round(performance.now() - t0) });
  } catch (e) { postMessage({ hata: String(e?.message || e) }); }
};
