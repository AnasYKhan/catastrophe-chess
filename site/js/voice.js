// Two engines, both running live on this device with stock voices. No real performer is imitated.
// "small" (Kitten TTS 2 Nano) is about 13 MB, "large" (Kokoro) about 90 MB.
export const VOICES = {
  small: [['iris', 'Iris, hushed'], ['edith', 'Edith, elderly and soft'], ['eleanor', 'Eleanor, somber'], ['serena', 'Serena, gentle'], ['grace', 'Grace, soothing'], ['martha', 'Martha, weathered'], ['vincent', 'Vincent, hushed'], ['otis', 'Otis, rumbling'], ['danny', 'Danny, cheerful'], ['max', 'Max, sports announcer']],
  large: [['af_nicole', 'Nicole, whispery'], ['bf_emma', 'Emma, British'], ['bf_isabella', 'Isabella, British'], ['bf_lily', 'Lily, British'], ['af_heart', 'Heart, warm'], ['af_bella', 'Bella, bright'], ['bm_george', 'George, British'], ['bm_fable', 'Fable, British'], ['am_michael', 'Michael, American'], ['am_fenrir', 'Fenrir, deep']],
};
const FILE = { small: 'js/voice-small.js', large: 'js/voice-worker.js' }, SIZE = { small: 13, large: 90 };
const engineOf = (v) => (VOICES.large.some(([id]) => id === v) ? 'large' : 'small');
const known = (v) => [...VOICES.small, ...VOICES.large].some(([id]) => id === v);
const PIECE = { N: 'knight', B: 'bishop', R: 'rook', Q: 'queen', K: 'king' };
export const speakable = (t) => t.replace(/O-O-O[+#]?/g, 'castling long').replace(/O-O[+#]?/g, 'castling short')
  .replace(/\b([NBRQK])?([a-h]?[1-8]?)(x?)([a-h][1-8])(=[NBRQ])?([+#])?(?![\w])/g, (m, p, d, x, sq, pr, c) => {
    if (!p && !x && !pr && !c) return sq.split('').join(' ');
    return [p ? PIECE[p] : d ? `${d} pawn` : 'pawn', x ? 'takes' : p ? 'to' : '', sq.split('').join(' '), pr ? `becoming a ${PIECE[pr[1]]}` : '', c === '#' ? 'checkmate' : c ? 'check' : ''].filter(Boolean).join(' ');
  });
export const sentences = (t) => t.split(/(?<=[.!?])\s+/).filter(Boolean);
// Short sentences are spoken in one breath, which sounds far less choppy than one clip each.
export const chunks = (t, max = 110) => sentences(t).reduce((out, s) => { if (out.length && out.at(-1).length + s.length < max) out[out.length - 1] += ` ${s}`; else out.push(s); return out; }, []);
export class Voice {
  constructor(onState) { Object.assign(this, { onState, on: false, voice: known(localStorage.voicePick) ? localStorage.voicePick : 'iris', cache: new Map(), jobs: [], script: [], next: null, started: false, playing: null, pending: '', engines: {} }); }
  key(text) { return `${this.voice}|${text}`; }
  get engine() { return this.engines[engineOf(this.voice)]; }
  get ready() { return !!this.engine?.ready; }
  get busy() { return !!this.engine?.busy; }
  // Starts loading without speaking, so the voice is ready by the time it's wanted.
  warm() {
    const kind = engineOf(this.voice); if (this.engines[kind]) return;
    const e = this.engines[kind] = { ready: false, busy: false, worker: new Worker(FILE[kind], { type: 'module' }) }, tell = (t) => { if (this.on && this.engine === e) this.onState(t); };
    const fail = (m) => { tell(`Voice failed: ${m}`); if (!e.ready) { e.worker.terminate(); delete this.engines[kind]; } };
    e.status = `Loading the voice (about ${SIZE[kind]} MB, first time only)`; tell(e.status);
    e.worker.onerror = (x) => fail(x.message ?? 'it could not start');
    e.worker.onmessage = ({ data }) => {
      if (data.progress) return tell(e.status = data.progress < 100 ? `Loading the voice ${Math.round(data.progress)}%` : 'Waking the voice');
      if (data.ready) { e.ready = true; e.status = ''; tell(''); if (this.engine === e && this.on) { if (this.pending) this.say(this.pending); else this.work(); } return; }
      e.busy = false; if (data.error) { this.stop(); return fail(data.error); }
      if (data.audio) { this.cache.set(data.id, data); if (this.cache.size > 200) this.cache.delete(this.cache.keys().next().value); }
      this.work(); this.pump();
    };
    e.worker.postMessage({ load: true, voice: this.voice });
  }
  enable(on) {
    this.on = on; localStorage.voice = on ? 'on' : 'off'; if (!on) { this.stop(); return this.onState(''); }
    this.wake(); this.warm(); this.onState(this.engine?.status ?? '');
  }
  wake() { this.ctx ??= new AudioContext(); if (this.ctx.state === 'running') this.pump(); else this.ctx.resume().then(() => this.pump()).catch(() => {}); }
  pickVoice(v) { this.stop(); this.voice = localStorage.voicePick = v; if (this.on) this.enable(true); }
  // One sentence is generated at a time; what is being said now goes before lines prepared for later.
  work() {
    if (!this.ready || this.busy || !this.on) return;
    let job; do job = this.jobs.shift(); while (job && this.cache.has(job.id));
    if (!job) return;
    this.engine.busy = true; this.engine.worker.postMessage(job);
  }
  order(text) { return chunks(text).map((t) => ({ id: this.key(t), text: speakable(t), voice: this.voice, speed: engineOf(this.voice) === 'large' ? .85 : .92 })); }
  // A line that has started is always finished. Only the newest line waits behind it, so the cat never falls behind the board.
  say(text) {
    this.pending = text; if (!this.on) return;
    if (!this.ready) return; const line = this.order(text);
    if (this.started) this.next = line; else { this.script = line; this.next = null; }
    this.jobs = [...this.script, ...(this.next ?? [])]; this.work(); this.pump();
  }
  // True while a line is being said or is about to be.
  get talking() { return !!(this.on && this.ready && (this.playing || this.script.length || this.next)); }
  // The moment has passed: drop any line still waiting, unless it's this one, but let the current one finish.
  skip(text) {
    if (text === this.pending) return; this.pending = ''; this.next = null;
    if (!this.started) this.script = [];
  }
  prepare(text) { if (this.on && this.ready) { this.jobs.push(...this.order(text)); this.work(); } }
  pump() {
    if (this.playing || !this.on || this.ctx?.state !== 'running') return;
    if (!this.script.length) { this.started = false; if (!this.next) return; this.script = this.next; this.next = null; }
    const clip = this.cache.get(this.script[0].id); if (!clip) return;
    this.started = true; this.script.shift(); const b = this.ctx.createBuffer(1, clip.audio.length, clip.rate); b.copyToChannel(clip.audio, 0);
    const src = this.playing = this.ctx.createBufferSource(); src.buffer = b; src.connect(this.ctx.destination);
    src.onended = () => { if (this.playing === src) { this.playing = null; this.pump(); } };
    src.start(); this.played = (this.played ?? 0) + 1;
  }
  stop() { const p = this.playing; this.playing = null; this.script = []; this.next = null; this.started = false; this.pending = ''; this.jobs = []; try { p?.stop(); } catch {} }
}
