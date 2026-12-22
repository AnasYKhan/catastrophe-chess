// The cat: what it says about a move (the lines are in lines.js), and the squash-and-spring picture swap.
import { Chess } from '../vendor/chess.js';
import { ideas, trouble, follow, haul, play, NAME } from './tactics.js';
import { LINES, MOMENTS, FACTS, SAY, fresh, fill } from './lines.js';
export function toSan(fen, moves, count = 1) {
  const c = new Chess(fen), out = [];
  for (const u of moves.slice(0, count)) { try { out.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { break; } }
  return out;
}
const BAD = ['inaccuracy', 'mistake', 'miss', 'blunder'], STRONG = ['best', 'great', 'brilliant'];
// What stands out about this move, most interesting first. "earlier" is the same player's previous badges, latest first.
export function moment({ move, rating, ply = 99, earlier = [] }) {
  const bad = BAD.includes(rating.label), file = move.to[0];
  if (bad) return ['mistake', 'blunder'].includes(rating.label) && ['mistake', 'blunder'].includes(earlier[0]) ? 'again' : move.piece === 'q' && ply <= 8 && !move.captured ? 'queenOut' : move.piece === 'k' && ply <= 24 && !/O-O/.test(move.san) && !new Chess(move.before).isCheck() ? 'kingWalk' : null;
  if (['brilliant', 'tricky', 'forced'].includes(rating.label)) return null;
  if (move.promotion) return 'promote'; if (move.captured === 'q') return move.piece === 'q' ? 'queenTrade' : 'tookQueen'; if (/O-O/.test(move.san)) return 'castle';
  if (STRONG.includes(rating.label) && ['mistake', 'blunder'].includes(earlier[0])) return 'sorry'; if (STRONG.includes(rating.label) && STRONG.includes(earlier[0]) && STRONG.includes(earlier[1]) && !STRONG.includes(earlier[2])) return 'streak';
  if (move.san.endsWith('+')) return 'check'; if (move.piece === 'q' && ply <= 8 && !move.captured) return 'queenOut'; if (move.piece === 'n' && 'ah'.includes(file) && ply <= 24 && !move.captured && !STRONG.includes(rating.label)) return 'rim';
  return null;
}
const RARE = ['promote', 'queenTrade', 'tookQueen', 'again', 'streak', 'kingWalk'];
const TACTIC = ['checkmate', 'fork', 'skewer', 'pin', 'discovered', 'discoveredCheck', 'free', 'goodTrade', 'mateThreat', 'trap'];
// The most useful true thing to say about the engine's move, or null.
export function whyBest(fen, line) {
  const m = line && play(fen, line.pv[0]); if (!m) return null; const best = ideas(m)[0], f = follow(fen, line.pv), v = { ...best?.v, m: best?.key === 'mateThreat' ? m.san : m.san };
  if (best?.key === 'checkmate') return { key: 'checkmate', v: { m: m.san }, move: m, show: [] }; if (line.mate === 1) return { key: 'checkmate', v: { m: m.san }, move: m, show: [] }; if (line.mate > 0) return { key: 'mating', v: { m: m.san, n: line.mate }, move: m, show: [] };
  if (best && (TACTIC.includes(best.key) || best.key === 'save')) return { key: best.key, v, move: m, show: best.show };
  if (f.gain >= 2 && haul(f)) return { key: 'wins', v: { m: m.san, w: haul(f) }, move: m, show: [] }; return best ? { key: best.key, v, move: m, show: best.show } : { key: null, v: { m: m.san }, move: m, show: [] };
}
// Everything known about a move, for the words and for the "Show me why" button.
export function explain({ move, rating, after, before }) {
  const reply = after?.[0], out = { trouble: null, best: null, idea: null, reply };
  if (BAD.includes(rating.label)) { out.trouble = trouble(move, reply); out.best = whyBest(move.before, before?.[0]?.pv[0] === rating.best ? before[0] : { pv: [rating.best], cp: 0 }); } else out.idea = ideas(move)[0] ?? null;
  return out;
}
export function comment({ move, rating, after, before, ply, earlier }, random = Math.random) {
  const c = new Chess(move.after), label = rating.label, reply = after?.[0], has = (k) => k in FACTS, fact = (k, v) => fill(fresh(FACTS[k]), v);
  if (c.isCheckmate()) return fresh(SAY.mateNow); if (c.isDraw()) return fresh(SAY.drawNow);
  const m = moment({ move, rating, ply, earlier }), out = [fresh(m && (RARE.includes(m) || random() < .6) ? MOMENTS[m] : LINES[label])], why = explain({ move, rating, after, before });
  if (BAD.includes(label)) {
    const t = why.trouble, b = why.best; if (t?.key && (t.key !== 'passive' || label !== 'miss') && !(label === 'miss' && b?.key && TACTIC.concat('wins', 'mating').includes(b.key) && t.key === 'loses')) out.push(fact(t.key, t.v));
    if (b) out.push(b.key && has(`b_${b.key}`) ? fact(`b_${b.key}`, b.v) : fact('better', b.v));
  } else if (label === 'tricky') { if (has(rating.kind)) out.push(fact(rating.kind)); }
  else if (label === 'brilliant') { const hit = reply && play(move.after, reply.pv[0]); if (hit?.captured) out.push(fact('bait', { a: NAME[hit.captured], sq: hit.to })); else if (why.idea && has(`g_${why.idea.key}`)) out.push(fact(`g_${why.idea.key}`, why.idea.v)); }
  else if (reply?.mate < 0) out.push(fact('g_mating', { n: -reply.mate }));
  else if (!['book', 'forced'].includes(label)) {
    const i = why.idea, next = reply && toSan(move.after, reply.pv)[0]; if (i && has(`g_${i.key}`) && !(m === 'castle') && (i.weight >= 30 || random() < .55)) out.push(fact(`g_${i.key}`, i.v)); else if (next && random() < .22) out.push(fact('expect', { m: next }));
  }
  return out.join(' ');
}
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
