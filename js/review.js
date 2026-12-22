// Move ratings. These are this project's own rules, so they won't always agree with other sites.
import { Chess } from '../vendor/chess.js';

export const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

// Winning chance 0-100 for the side the score belongs to (Lichess's published curve).
export function winChance(line) {
  if (line.mate !== undefined) return line.mate > 0 ? 100 : 0;
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * line.cp)) - 1);
}

// Lichess's published per-move accuracy curve.
export const moveAccuracy = (loss) =>
  Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));

// Material the side to move wins by capturing on a square, with both sides trading sensibly.
export function captureGain(chess, square) {
  const target = chess.get(square);
  if (!target) return 0;
  const takes = chess.moves({ verbose: true }).filter((m) => m.to === square && m.captured);
  if (!takes.length) return 0;
  takes.sort((a, b) => VALUE[a.piece] - VALUE[b.piece]);
  chess.move(takes[0]);
  const gain = VALUE[target.type] - captureGain(chess, square);
  chess.undo();
  return Math.max(0, gain);
}

// Net material offered by a move, minus what it just took. A piece left hanging elsewhere only counts
// if the mover can't win the material back on another square.
export function sacrificed(move) {
  const chess = new Chess(move.after);
  const mine = chess.board().flat().filter((p) => p && p.color === move.color && p.type !== 'p' && p.type !== 'k');
  const bestElsewhere = (square) => Math.max(0, ...chess.board().flat().filter((p) => p && p.color !== move.color && p.type !== 'k' && p.square !== square).map((p) => captureGain(chess, p.square)));
  let most = 0;
  for (const p of mine) {
    if (p.square === move.to) { most = Math.max(most, captureGain(chess, p.square)); continue; }
    for (const take of chess.moves({ verbose: true }).filter((m) => m.to === p.square)) {
      chess.move(take); most = Math.max(most, VALUE[p.type] - captureGain(chess, p.square) - bestElsewhere(p.square)); chess.undo();
    }
  }
  return most - (move.captured ? VALUE[move.captured] : 0);
}

// The search after a move sees one move further, so its verdict replaces the earlier guess for that move.
export function settle(lines, played, child) {
  if (!child?.length) return lines;
  const c = child[0];
  const fixed = lines.map((l) => {
    if (l.pv[0] !== played) return l;
    const { cp, mate, ...rest } = l;
    return c.mate !== undefined ? { ...rest, mate: c.mate > 0 ? -c.mate : 1 - c.mate } : { ...rest, cp: -c.cp };
  });
  const rank = (l) => (l.mate === undefined ? l.cp : l.mate > 0 ? 1e6 - l.mate : -1e6 - l.mate);
  return fixed.sort((a, b) => rank(b) - rank(a));
}

const passTurn = (fen, color) => { const p = fen.split(' '); p[1] = color; p[3] = '-'; return p.join(' '); };

// The kind of problem a move sets: a sacrifice, a mate threat, a fork, or null.
export function threatKind(move) {
  if (sacrificed(move) >= 2) return 'sacrifice';
  const now = new Chess(move.after), foe = move.color === 'w' ? 'b' : 'w';
  const targets = now.board().flat().filter((p) => p && p.color === foe && p.type !== 'p' && now.attackers(p.square, move.color).includes(move.to)
    && (p.type === 'k' || VALUE[p.type] > VALUE[move.piece] || !now.attackers(p.square, foe).length));
  if (targets.length >= 2) return 'fork';
  if (now.isCheck()) return null;
  try {
    const next = new Chess(passTurn(move.after, move.color));
    if (next.moves().some((san) => san.endsWith('#'))) return 'mate';
  } catch { /* the position can't be passed */ }
  return null;
}
// Not the best move, but a problem to face, and the best move wasn't the same kind of problem.
export function trickyKind(move, bestUci) {
  const kind = threatKind(move); if (!kind) return null;
  const best = new Chess(move.before).move({ from: bestUci.slice(0, 2), to: bestUci.slice(2, 4), promotion: bestUci[4] });
  return threatKind(best) === kind ? null : kind;
}

const uci = (m) => m.from + m.to + (m.promotion ?? '');

// before/after are engine lines for the positions around the move, each from its own side to move.
export function rateMove({ move, before, after, previous }) {
  const pos = new Chess(move.after);
  const best = before[0];
  const bestWin = winChance(best);
  const isBest = best.pv[0] === uci(move);
  const playedWin = pos.isCheckmate() ? 100 : pos.isDraw() ? 50
    : isBest ? bestWin : 100 - winChance(after[0]);
  const loss = pos.isCheckmate() ? 0 : Math.max(0, bestWin - playedWin);
  const second = before[1] ? winChance(before[1]) : null;
  const recapture = previous?.captured && previous.to === move.to;

  let label, kind = null;
  if (second === null) label = 'forced';
  else if (loss <= 2 && playedWin >= 50 && second < 97 && sacrificed(move) >= 2) label = 'brilliant';
  else if (pos.isCheckmate()) label = 'best';
  else if (isBest && !recapture && bestWin - second >= 12 && playedWin >= 45) label = 'great';
  else if (isBest || loss < 0.2) label = 'best';
  else if (loss < 2) label = 'excellent';
  else if (loss < 10 && playedWin >= 35 && (kind = trickyKind(move, best.pv[0]))) label = 'tricky';
  else if (loss < 5) label = 'good';
  else if (loss >= 10 && previous?.loss >= 10 && bestWin >= 60) label = 'miss';
  else if (loss < 10) label = 'inaccuracy';
  else if (loss < 20) label = 'mistake';
  else label = 'blunder';
  return { label, kind, loss, playedWin, bestWin, best: best.pv[0], accuracy: moveAccuracy(loss) };
}

export function gameAccuracy(ratings) {
  const a = ratings.filter((r) => r.label !== 'forced').map((r) => r.accuracy);
  if (!a.length) return null;
  const mean = a.reduce((x, y) => x + y, 0) / a.length;
  const harmonic = a.length / a.reduce((x, y) => x + 1 / Math.max(y, 1), 0);
  return (mean + harmonic) / 2;
}
