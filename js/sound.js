// Real recordings from Kenney's Impact Sounds (CC0): wood knocks, a plank and a bell. Nothing here is synthesized.
// Each move layers a sharp tap for the click with a quiet low thud for weight.
const FILES = ['tap1', 'tap2', 'tap3', 'knock', 'bell', 'thud'];
// [file, delay in seconds, playback rate, volume]; "tap" takes turns between the three light knocks.
export const MIX = {
  move: [['tap', 0, .94, .85], ['thud', 0, 1.9, .2]],
  reply: [['tap', 0, .84, .75], ['thud', 0, 1.7, .22]],
  capture: [['tap', 0, 1.3, .55], ['knock', .012, 1.05, .95], ['thud', .012, 1.5, .4]],
  castle: [['tap', 0, .96, .8], ['thud', 0, 1.8, .2], ['tap', .12, .84, .9], ['thud', .12, 1.6, .28]],
  check: [['tap', 0, 1, .85], ['thud', 0, 1.7, .25], ['bell', .035, 1.9, .15]],
  promote: [['tap', 0, .94, .8], ['bell', .05, 1.5, .13], ['bell', .13, 2.25, .13]],
  mate: [['knock', 0, .86, .95], ['thud', 0, 1.1, .6], ['bell', .08, 1, .24], ['bell', .22, 1.5, .17]],
  premove: [['tap', 0, 1.5, .32]],
  start: [['tap', 0, .84, .7], ['knock', .1, 1, .6], ['thud', .1, 1.5, .3]],
  low: [['tap', 0, 1.7, .5], ['tap', .14, 1.7, .5]],
  no: [['thud', 0, 1.4, .35]],
  right: [['bell', 0, 1.5, .13], ['bell', .08, 2.25, .12]],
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
  async play(kind, wait = 0) {
    if (!this.on || !MIX[kind]) return; await this.wake();
    for (const [name, delay, rate, volume] of MIX[kind]) {
      const clip = this.clips[name === 'tap' ? `tap${this.turn++ % 3 + 1}` : name]; if (!clip) continue;
      const src = this.ctx.createBufferSource(), gain = this.ctx.createGain();
      src.buffer = clip; src.playbackRate.value = rate * (name === 'bell' ? 1 : .98 + Math.random() * .04); gain.gain.value = volume;
      src.connect(gain).connect(this.ctx.destination); src.start(this.ctx.currentTime + wait + delay, .0045);
    }
    this.played = kind;
  }
}
export const moveSound = (m) => (m.san.endsWith('#') ? 'mate' : m.san.endsWith('+') ? 'check' : m.promotion ? 'promote' : m.captured ? 'capture' : /^O-O/.test(m.san) ? 'castle' : 'move');
