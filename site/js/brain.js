// How the bots choose a move. Real players don't pick at random: they follow openings they know, like natural
// looking moves, and lose games by not noticing things. Stockfish supplies the truth; this decides how much of it a bot sees.
import { Chess } from '../vendor/chess.js';
import { VALUE, captureGain } from './review.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), F = 'abcdefgh', cp = (l) => (l.mate === undefined ? clamp(l.cp, -1500, 1500) : l.mate > 0 ? 3000 - l.mate * 20 : -3000 - l.mate * 20);
const bell = (random) => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
// What to ask the engine for, and how clearly the bot sees, at a given rating. Tuned by tools/ladder.mjs.
export const sight = (elo) => {
  const t = clamp((elo - 250) / 2050, 0, 1);
  if (elo > 2300) { const u = clamp((elo - 2300) / 800, 0, 1); return { depth: Math.round(11 + u * 5), width: 5, noise: 8 * (1 - u), blind: .008 * (1 - u), taste: .3 * (1 - u) }; }
  return { depth: Math.round(4 + t * 7), width: Math.round(28 - t * 16), noise: 190 * (1 - t) ** 1.6 + 8, blind: .5 * (1 - t) ** 1.45 + .008, taste: 1.15 - .85 * t };
};
// How tempting a move looks before any calculation, in hundredths of a pawn.
export function appeal(m, c, { ply = 0, last = null, style = {} } = {}) {
  let v = 0; const home = m.color === 'w' ? '1' : '8', y = Number(m.to[1]) - Number(m.from[1]), fwd = (m.color === 'w' ? y : -y), king = c.findPiece({ type: 'k', color: m.color === 'w' ? 'b' : 'w' })[0];
  if (m.captured) v += 25 + 6 * VALUE[m.captured] + (style.trade ?? 0); if (last?.captured && last.to === m.to) v += 60;
  if (/[+#]$/.test(m.san)) v += 22 + (style.attack ?? 0); if (/^O-O/.test(m.san)) v += 55; if (m.promotion) v += m.promotion === 'q' ? 90 : -120;
  if (fwd < 0 && !m.captured) v -= 18; if (m.piece === 'k' && !/^O-O/.test(m.san) && ply < 40) v -= 45;
  if (ply < 20) { if ('nb'.includes(m.piece) && m.from[1] === home) v += 28; if (m.piece === 'q' && !m.captured) v += -16 + (style.queen ?? 0); if (m.piece === 'p' && 'de'.includes(m.to[0])) v += 14; if (m.piece === 'p' && 'ah'.includes(m.to[0])) v += -14 + (style.pawns ?? 0); if (m.piece === 'n' && 'ah'.includes(m.to[0])) v -= 20; }
  if (king && m.piece !== 'p') { const d = Math.max(Math.abs(F.indexOf(king[0]) - F.indexOf(m.to[0])), Math.abs(king[1] - m.to[1])); v += (style.attack ?? 0) * (4 - d) / 6; } if (m.piece === 'p') v += (style.pawns ?? 0) / 2; return v;
}
// Moves people overlook: long diagonals and sideways or backwards retreats. Near the last move, they look.
const hidden = (m, last) => { const dx = Math.abs(F.indexOf(m.from[0]) - F.indexOf(m.to[0])), dy = Number(m.to[1]) - Number(m.from[1]), back = m.color === 'w' ? dy < 0 : dy > 0; return (dx > 3 ? 1.35 : 1) * (back ? 1.45 : 1) * (last && last.to === m.to ? .35 : 1); };
export function choose({ fen, lines, elo, style = {}, last = null, ply = 0, random = Math.random }) {
  const c = new Chess(fen), all = c.moves({ verbose: true }), see = sight(elo), by = new Map(lines.map((l) => [l.pv[0], cp(l)])); if (all.length === 1 || !by.size) return all[Math.floor(random() * all.length)].lan;
  const top = Math.max(...by.values()), floor = Math.min(...by.values()) - 60, now = [...by.values()].sort((a, b) => b - a)[0]; let best = null;
  for (const m of all) {
    let v = by.get(m.lan) ?? floor;
    // Overlooked: the bot judges by what it can see at a glance, so it misses the reply that punishes the move, or the point of a good one.
    if (random() < see.blind * hidden(m, last)) {
      const glance = now - 25 + (m.captured ? VALUE[m.captured] * 100 * (random() < clamp(elo / 1500, .15, .9) && c.attackers(m.to, m.color === 'w' ? 'b' : 'w').length ? .2 : .8) : 0);
      if (!m.san.endsWith('#') || random() < .25) v = v > glance ? glance : v + (glance - v) * clamp(1.1 - elo / 2600, .3, 1);
    }
    // Winning or losing by a lot, a person stops caring about small differences.
    v += bell(random) * see.noise * (1 + Math.min(2, Math.abs(top) / 600)) + appeal(m, c, { ply, last, style }) * see.taste * (Math.abs(top) > 900 ? .4 : 1); if (!best || v > best.v) best = { v, u: m.lan };
  }
  return best.u;
}
// Opening knowledge: named lines the bot likes, chosen by how often a move leads somewhere it knows.
export function bookMove(lines, played, { elo, likes, random = Math.random }) {
  const ply = played.length, knows = 2 + elo / 130; if (ply >= knows || random() > .97) return null; const pool = new Map();
  for (const [, name, san] of lines) { const m = san.split(' '); if (m.length <= ply || played.some((p, i) => m[i] !== p)) continue; const w = (likes?.test(name) ? 12 : 1) / (1 + m.length / 8); pool.set(m[ply], (pool.get(m[ply]) ?? 0) + w); }
  if (!pool.size) return null; const list = [...pool].map(([m, w]) => [m, w ** 1.25]).sort((a, b) => b[1] - a[1]).slice(0, 5); let r = random() * list.reduce((t, [, w]) => t + w, 0); for (const [m, w] of list) if ((r -= w) <= 0) return m; return list[0][0];
}
// Seconds a person would take: quick in the opening and on recaptures, slower when it's hard.
export function thinkTime({ ply, last, move, lines, elo, left = Infinity, bonus = 0, random = Math.random }) {
  if (last?.captured && last.to === move.to) return .45 + random() * .4; let t = ply < 10 ? .5 + random() * .7 : .7 + random() * 1.5; const [a, b] = lines ?? []; if (a && b && Math.abs(cp(a) - cp(b)) < 40) t *= 1.5; if (elo < 700) t *= .8;
  return left === Infinity ? Math.min(t, 2.6) : Math.min(t * clamp(left / 90, .12, 2.2) , left / 12 + bonus * .7);
}
