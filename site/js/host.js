// The cat: original lines, and the squash-and-spring picture swap.
import { Chess } from '../vendor/chess.js';
import { VALUE, captureGain } from './review.js';
const LINES = {
  brilliant: ['You gave something away on purpose. I felt a purr coming on.', 'A sacrifice that works. I may let you use the good chair.'],
  tricky: ['Not the best move. Much worse for their nerves, though.', 'Sly. I approve of the intent, if not the arithmetic.'],
  great: ['The only move that held it together. You found it. Hm.', 'That was a good move. I am as surprised as you are.'],
  best: ['Correct. I had a sigh prepared and everything.', 'The best move. Do not let it go to your head.'],
  excellent: ['Very nearly perfect, like a cardboard box.', 'Lovely. I will knock over only one glass tonight.'],
  good: ['Perfectly fine. So is dry food.', 'It works. Nobody will write songs about it.'],
  book: ['Someone else thought of this long ago. Wake me when you begin.', 'Theory. I shall rest my eyes.'],
  inaccuracy: ['Mm. I watched you choose that.', 'A small slip. I have filed it away forever.'],
  mistake: ['Oh, sweetheart. No.', 'I am damp with disappointment.'],
  miss: ['There was a gift on the floor and you stepped over it.', 'They slipped, and you politely looked away.'],
  blunder: ['I screamed. The neighbours heard it.', 'How generous. They did not even have to ask.'],
  forced: ['You had one legal move. Well done for locating it.', 'No choice at all. My favourite kind of freedom.'],
};
const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const pick = (list, seed) => list[seed % list.length];
export function toSan(fen, moves, count = 1) {
  const c = new Chess(fen), out = [];
  for (const u of moves.slice(0, count)) { try { out.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { break; } }
  return out;
}
export function explain({ move, rating, after }) {
  const c = new Chess(move.after), out = [];
  if (c.isCheckmate()) return 'That is checkmate. Goodnight.';
  if (c.isDraw()) return 'And that makes it a draw.';
  const bad = ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(rating.label), reply = after?.[0];
  if (reply?.mate > 0) out.push(`It allows mate in ${reply.mate}.`);
  else if (reply?.mate < 0) out.push(`It forces mate in ${-reply.mate}.`);
  const hanging = c.board().flat().filter((p) => p && p.color === move.color && p.type !== 'k').map((p) => [captureGain(c, p.square), p]).sort((a, b) => b[0] - a[0])[0];
  if (hanging?.[0] >= 1 && (bad || rating.label === 'brilliant') && reply?.pv[0].slice(2, 4) === hanging[1].square) out.push(`It leaves the ${NAME[hanging[1].type]} on ${hanging[1].square} to be taken.`);
  else if (move.captured && VALUE[move.captured] >= 3 && !bad) out.push(`It takes the ${NAME[move.captured]} on ${move.to}.`);
  if (rating.label === 'tricky') out.push({ sacrifice: 'It offers material and dares them to take it.', mate: 'It threatens mate next move.', fork: 'It attacks two things at once.' }[rating.kind]);
  if (bad || rating.label === 'tricky') { const b = toSan(move.before, [rating.best])[0]; if (b) out.push(`${b} was better.`); }
  if (reply && !(reply.mate < 0)) { const r = toSan(move.after, reply.pv)[0]; if (r) out.push(`Expect ${r} next.`); }
  return out.join(' ');
}
export const quip = (label, seed) => pick(LINES[label], seed);
// Later folders win: open-licence cats, then cats used with permission, then private ones (cats-local/, git-ignored).
const manifest = (dir) => fetch(`${dir}/manifest.json`).then((r) => (r.ok ? r.json() : {})).then((m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, [v].flat().map((f) => `${dir}/${f}`)]))).catch(() => ({}));
const local = Object.assign({}, ...(await Promise.all([manifest('cats-permitted'), manifest('cats-local')])));
// A mood can hold one picture or a list that takes turns. "dance" plays on checkmate and may be a GIF.
const FALLBACK = { dance: 'brilliant', tricky: 'inaccuracy' };
const turns = {};
export const pictures = (mood) => (local[mood] ? local[mood] : FALLBACK[mood] ? pictures(FALLBACK[mood]) : [`cats/${mood}.webp`]);
const picture = (mood) => { const all = pictures(mood); turns[mood] = (turns[mood] ?? -1) + 1; return all[turns[mood] % all.length]; };
export class Cat {
  constructor(img) { this.img = img; this.mood = null; this.turn = 0; for (const m of [...Object.keys(LINES), 'idle', 'wet']) for (const p of pictures(m)) new Image().src = p; }
  async show(mood) {
    if (mood === this.mood && pictures(mood).length === 1) return;
    this.img.classList.toggle('dance', mood === 'dance' && !local.dance);
    this.mood = mood; const turn = ++this.turn, src = picture(mood);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !this.img.src) { this.img.src = src; return; }
    this.img.getAnimations().forEach((a) => a.cancel());
    this.img.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.35,.12)' }], { duration: 110, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
    // A timer, not the animation's own event: that can stall when the page is in the background.
    await new Promise((r) => setTimeout(r, 115));
    if (turn !== this.turn) return;
    this.img.src = src; await Promise.race([this.img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 250))]);
    if (turn !== this.turn) return;
    this.img.getAnimations().forEach((a) => a.cancel());
    this.img.animate([{ transform: 'scale(1.35,.12)' }, { transform: 'scale(.84,1.2)', offset: .4 }, { transform: 'scale(1.09,.91)', offset: .65 }, { transform: 'scale(.97,1.04)', offset: .84 }, { transform: 'scale(1,1)' }], { duration: 330, easing: 'ease-out' });
  }
}
