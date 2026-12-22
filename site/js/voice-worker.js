import { KokoroTTS } from '../vendor/kokoro.web.js';
let tts;
self.onmessage = async ({ data }) => {
  try {
    if (data.load) {
      tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'wasm', progress_callback: (p) => p.status === 'progress' && p.file?.endsWith('.onnx') && self.postMessage({ progress: p.progress }) });
      self.postMessage({ ready: true }); return;
    }
    const a = await tts.generate(data.text, { voice: data.voice, speed: data.speed });
    self.postMessage({ id: data.id, audio: a.audio, rate: a.sampling_rate }, [a.audio.buffer]);
  } catch (e) { self.postMessage({ id: data.id, error: String(e?.message ?? e) }); }
};
