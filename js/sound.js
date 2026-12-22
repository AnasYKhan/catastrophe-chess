// Real recordings from Kenney's Impact Sounds (CC0): wood knocks, a plank and a bell. Nothing here is synthesized.
const FILES = ['tap1', 'tap2', 'tap3', 'knock', 'bell', 'thud'];
// [file, delay in seconds, playback rate, volume]; "tap" takes turns between the three light knocks.
export const MIX = {
  move: [['tap', 0, 1, .8]],
  capture: [['knock', 0, 1.12, .95], ['tap', .018, 1.2, .5]],
  castle: [['tap', 0, 1, .75], ['tap', .11, .92, .8]],
  check: [['tap', 0, 1.06, .8], ['bell', .03, 1.9, .16]],
  mate: [['knock', 0, .9, .95], ['bell', .06, 1, .26], ['bell', .2, 1.5, .18]],
  brilliant: [['bell', .1, 1.5, .15], ['bell', .19, 1.89, .15], ['bell', .28, 2.25, .15], ['bell', .37, 3, .14]],
  great: [['bell', .1, 1.5, .15], ['bell', .2, 2.25, .15]],
  tricky: [['bell', .1, 1.68, .14], ['bell', .2, 2, .14], ['bell', .3, 1.78, .14]],
  blunder: [['thud', .09, .8, .8]],
};
export class Sound {
  constructor() { this.on = localStorage.sound !== 'off'; this.turn = 0; this.clips = {}; }
  toggle(on) { this.on = on; if (!on) this.stopClip(); localStorage.sound = on ? 'on' : 'off'; if (on) this.play('move'); }
  wake() {
    this.ctx ??= new AudioContext({ latencyHint: 'interactive' }); if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.loading ??= Promise.all(FILES.map(async (f) => { this.clips[f] = await this.ctx.decodeAudioData(await (await fetch(`sounds/${f}.wav`)).arrayBuffer()); })).catch(() => { this.loading = null; });
  }
  // One longer clip at a time; it stops as soon as you move on.
  async clip(file) {
    this.stopClip(); if (!this.on) return; const turn = this.clipTurn; await this.wake();
    const bytes = await this.preload(file), b = bytes && ((this.decoded ??= {})[file] ??= await this.ctx.decodeAudioData(bytes.slice(0)).catch(() => null));
    if (!b || turn !== this.clipTurn || !this.on) return;
    const src = this.clipNode = this.ctx.createBufferSource(), gain = this.ctx.createGain(); src.buffer = b; gain.gain.value = 1.3; src.connect(gain).connect(this.ctx.destination); src.start(); this.played = file;
  }
  // Fetches a long clip ahead of time so it lands on the move.
  preload(file) { return ((this.long ??= {})[file] ??= fetch(`sounds/${file}`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => { delete this.long[file]; return null; })); }
  stopClip() { this.clipTurn = (this.clipTurn ?? 0) + 1; try { this.clipNode?.stop(); } catch {} this.clipNode = null; }
  async play(kind) {
    if (!this.on || !MIX[kind]) return; await this.wake();
    for (const [name, delay, rate, volume] of MIX[kind]) {
      const clip = this.clips[name === 'tap' ? `tap${this.turn++ % 3 + 1}` : name]; if (!clip) continue;
      const src = this.ctx.createBufferSource(), gain = this.ctx.createGain();
      src.buffer = clip; src.playbackRate.value = rate * (name === 'bell' ? 1 : .98 + Math.random() * .04); gain.gain.value = volume;
      src.connect(gain).connect(this.ctx.destination); src.start(this.ctx.currentTime + delay);
    }
    this.played = kind;
  }
}
export const moveSound = (m) => (m.san.endsWith('#') ? 'mate' : m.san.endsWith('+') ? 'check' : m.captured ? 'capture' : /^O-O/.test(m.san) ? 'castle' : 'move');
