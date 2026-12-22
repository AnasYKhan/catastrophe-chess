// Kitten TTS 2 Nano, run live on this device. About 13 MB in all, kept in the browser after the first visit.
import * as ort from '../vendor/ort.wasm.min.mjs';
import { phonemes, tokens } from './phonemes.js';
const KEEP = 'voice-1', base = new URL('../voice/', import.meta.url);
let words, vocab, session; const styles = {};
async function load(name, onBytes) {
  const url = new URL(name, base).href, store = await caches.open(KEEP).catch(() => null), hit = await store?.match(url); if (hit) { const b = await hit.arrayBuffer(); onBytes?.(b.byteLength); return b; }
  const r = await fetch(url); if (!r.ok) throw new Error(`${name} did not load (${r.status})`);
  const parts = []; for (const reader = r.body.getReader(); ;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); onBytes?.(value.length); }
  const blob = new Blob(parts); await store?.put(url, new Response(blob)).catch(() => {}); return blob.arrayBuffer();
}
const unzip = (b) => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
const style = async (voice) => (styles[voice] ??= new Float32Array(await load(`${voice}.bin`)));
async function start(voice) {
  let got = 0; const total = (await (await fetch(new URL('size.json', base))).json()).bytes, seen = (n) => { got += n; self.postMessage({ progress: Math.min(100, got / total * 100) }); };
  const [wasm, model, list] = await Promise.all([load('ort.wasm.gz', seen).then(unzip), load('kitten-nano-en.onnx', seen), fetch(new URL('words.json', base)).then((r) => r.json()), style(voice)]);
  ({ words, vocab } = list);
  ort.env.wasm.wasmBinary = wasm; ort.env.wasm.wasmPaths = new URL('../vendor/', import.meta.url).href; ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)) : 1;
  session = await ort.InferenceSession.create(new Uint8Array(model), { executionProviders: ['wasm'] });
}
async function speak({ text, voice, speed }) {
  const ids = tokens(phonemes(text, words), vocab), pack = await style(voice), row = Math.min(ids.length - 1, pack.length / 256 - 1);
  const out = await session.run({ input_ids: new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]), style: new ort.Tensor('float32', pack.slice(row * 256, row * 256 + 256), [1, 256]), speed: new ort.Tensor('float32', [speed], [1]) });
  const [wave, dur] = session.outputNames.map((n) => out[n].data), frames = Array.from(dur, Number), per = Math.max(1, Math.round(wave.length / frames.reduce((a, b) => a + b, 0)));
  // Trim most of the silence before and after, then fade the edges so nothing clicks.
  const audio = Float32Array.from(wave.subarray(Math.max(0, frames[0] - 2) * per, wave.length - Math.max(0, frames.at(-1) - 1) * per), (v) => Math.max(-1, Math.min(1, v)));
  for (let i = 0; i < 120 && i < audio.length; i++) { audio[i] *= i / 120; audio[audio.length - 1 - i] *= i / 120; }
  return audio;
}
self.onmessage = async ({ data }) => {
  try {
    if (data.load) { await start(data.voice); await speak({ text: 'Well.', voice: data.voice, speed: 1 }); return self.postMessage({ ready: true }); }
    const audio = await speak(data); self.postMessage({ id: data.id, audio, rate: 24000 }, [audio.buffer]);
  } catch (e) { self.postMessage({ id: data.id, error: String(e?.message ?? e) }); }
};
