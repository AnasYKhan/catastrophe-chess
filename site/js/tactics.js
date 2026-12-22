// Works out why a move is good or bad, in words a person would use: forks, pins, skewers, loose pieces and so on.
// Own code. The definitions follow common chess usage and were checked against how Lichess describes its puzzle themes.
import { Chess } from '../vendor/chess.js';
import { VALUE, captureGain } from './review.js';
export const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const other = (c) => (c === 'w' ? 'b' : 'w'), worth = (t) => (t === 'k' ? 99 : VALUE[t]);
const F = 'abcdefgh', at = (x, y) => (x >= 0 && x < 8 && y >= 1 && y <= 8 ? F[x] + y : null), xy = (s) => [F.indexOf(s[0]), Number(s[1])];
const RAYS = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] }; RAYS.q = [...RAYS.b, ...RAYS.r];
export const pieces = (c, color) => c.board().flat().filter((p) => p && (!color || p.color === color));
// The same position with the other side to move, or null when that isn't possible.
export function pass(fen) { const p = fen.split(' '); p[1] = other(p[1]); p[3] = '-'; try { const c = new Chess(p.join(' ')); return new Chess(fen).isCheck() ? null : c; } catch { return null; } }
// The side that just moved can't be in check. The engine hangs on positions like that.
export function possible(fen) { try { const p = fen.split(' '); new Chess(fen); p[1] = other(p[1]); p[3] = '-'; return !new Chess(p.join(' ')).isCheck(); } catch { return false; } }
// What the other side could win on a square if it were their turn.
export function loose(c, sq) { const p = c.get(sq); if (!p || p.type === 'k') return 0; if (c.turn() !== p.color) return captureGain(c, sq); const q = pass(c.fen()); return q ? captureGain(q, sq) : 0; }
export const inBadSpot = (c, sq) => loose(c, sq) >= 1;
function ray(c, sq, [dx, dy]) { const out = []; let [x, y] = xy(sq); for (;;) { x += dx; y += dy; const s = at(x, y); if (!s) return out; const p = c.get(s); if (p) { out.push({ ...p, square: s }); if (out.length === 2) return out; } } }
// Plays a line out and reports what changes hands. Stops at a quiet moment so half-finished trades don't count.
export function follow(fen, pv, max = 10) {
  const c = new Chess(fen), me = c.turn(), moves = []; let gain = 0, quiet = 0, won = [], lost = [], best = { gain: 0, plies: 0, won: [], lost: [] };
  for (const u of pv.slice(0, max)) {
    let m; try { m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; } moves.push(m);
    if (m.captured) { (m.color === me ? won : lost).push(m.captured); gain += (m.color === me ? 1 : -1) * VALUE[m.captured]; quiet = 0; } else quiet++;
    if (m.promotion) gain += (m.color === me ? 1 : -1) * (VALUE[m.promotion] - 1);
    if (c.isCheckmate()) return { moves, gain, won, lost, plies: moves.length, mate: m.color === me };
    if (!m.captured && !c.isCheck() || moves.length === Math.min(max, pv.length)) { best = { gain, plies: moves.length, won: [...won], lost: [...lost] }; if (quiet >= 2 && moves.length >= 4) break; }
  }
  return { moves, ...best, mate: null };
}
// The heaviest piece that actually changed hands once equal trades are cancelled out.
export function haul(f) {
  const left = [...f.won], paid = [...f.lost]; for (const t of [...left]) { const i = paid.findIndex((p) => VALUE[p] === VALUE[t]); if (i >= 0) { paid.splice(i, 1); left.splice(left.indexOf(t), 1); } }
  if (f.gain < 1) return null; const top = left.sort((a, b) => VALUE[b] - VALUE[a])[0]; if (!top) return null;
  if (top === 'r' && f.gain === 2) return 'the exchange'; if (f.gain >= VALUE[top] - 1 && f.gain <= VALUE[top] + 1) return `a ${NAME[top]}`; return f.gain >= 3 ? 'a lot of material' : f.gain >= 2 ? 'a couple of pawns' : 'a pawn';
}
const HOME = { w: '1', b: '8' }, piece = (p) => `${NAME[p.type]} on ${p.square}`;
// Everything one move does, most important first. Each idea is { key, v (words for the line), show (arrows) }.
export function ideas(move) {
  const c = new Chess(move.after), was = new Chess(move.before), me = move.color, foe = other(me), out = [], to = move.to, add = (key, weight, v = {}, show = []) => out.push({ key, weight, v, show });
  if (c.isCheckmate()) return [{ key: 'checkmate', weight: 100, v: {}, show: [] }];
  const type = move.promotion ?? move.piece, safe = !(captureGain(c, to) >= 1), theirs = pieces(c, foe), hits = theirs.filter((p) => c.attackers(p.square, me).includes(to));
  const juicy = hits.filter((p) => p.type !== 'p' && (p.type === 'k' || worth(p.type) > worth(type) || !c.attackers(p.square, foe).length));
  if (safe && juicy.length >= 2) { const [a, b] = juicy.sort((x, y) => worth(y.type) - worth(x.type)); add('fork', 60 + worth(b.type), { p: NAME[type], a: NAME[a.type], b: NAME[b.type] }, juicy.map((p) => [to, p.square])); }
  if (RAYS[type] && safe) for (const d of RAYS[type]) {
    const [a, b] = ray(c, to, d); if (!a || !b || a.color !== foe || b.color !== foe) continue; const before = was.get(move.from) && RAYS[move.piece]?.some((e) => { const r = ray(was, move.from, e); return r[0]?.square === a.square && r[1]?.square === b.square; }); if (before) continue;
    if (worth(a.type) > worth(b.type) && worth(a.type) > worth(type) && b.type !== 'p' && (worth(b.type) >= worth(type) || !c.attackers(b.square, foe).length)) add('skewer', 55 + worth(b.type), { p: NAME[type], a: NAME[a.type], b: NAME[b.type] }, [[to, b.square]]);
    else if (worth(b.type) > worth(a.type) && a.type !== 'p' && (b.type === 'k' || worth(b.type) > worth(type))) add('pin', 30 + worth(a.type), { p: NAME[type], a: NAME[a.type], b: NAME[b.type] }, [[to, b.square]]);
  }
  // A slider behind the piece that moved now sees something new.
  for (const p of pieces(c, me)) if (p.square !== to && RAYS[p.type]) for (const d of RAYS[p.type]) {
    const now = ray(c, p.square, d)[0]; if (!now || now.color !== foe || was.attackers(now.square, me).includes(p.square)) continue; const [x, y] = xy(p.square), [mx, my] = xy(move.from); if (Math.sign(mx - x) !== d[0] || Math.sign(my - y) !== d[1]) continue;
    if (now.type === 'k') add('discoveredCheck', 58, { p: NAME[p.type] }, [[p.square, now.square]]); else if (now.type !== 'p' && (worth(now.type) > worth(p.type) || !c.attackers(now.square, foe).length)) add('discovered', 45 + worth(now.type), { p: NAME[p.type], a: NAME[now.type] }, [[p.square, now.square]]);
  }
  if (move.captured) { const free = captureGain(was, to); if (free >= VALUE[move.captured] && VALUE[move.captured] >= 1) add('free', 40 + 2 * worth(move.captured), { a: NAME[move.captured], sq: to }); else if (VALUE[move.captured] > VALUE[move.piece]) add('goodTrade', 42, { a: NAME[move.captured], p: NAME[move.piece] }); else if (safe || VALUE[move.captured] === VALUE[move.piece]) add('trade', 8, { a: NAME[move.captured], p: NAME[move.piece] }); }
  const again = pass(move.after);
  if (again) {
    const mate = again.moves({ verbose: true }).find((m) => m.san.endsWith('#')); if (mate) add('mateThreat', 70, { m: mate.san }, [[mate.from, mate.to]]);
    const old = was.turn() === me ? was : null;
    for (const p of theirs) if (!['p', 'k'].includes(p.type)) {
      const g = captureGain(again, p.square); const before = was.attackers(p.square, me), fresh = c.attackers(p.square, me).filter((s) => s === to || !before.includes(s)); if (g < 1 || !fresh.length || (old && captureGain(old, p.square) >= 1)) continue; const by = fresh[0], exits = c.moves({ square: p.square, verbose: true });
      const stuck = !exits.some((m) => (m.captured && VALUE[m.captured] >= VALUE[p.type]) || !inBadSpot(new Chess(m.after), m.to)); if (stuck && !c.isCheck()) add('trap', 48 + worth(p.type), { a: NAME[p.type], sq: p.square }, [[by, p.square]]); else if (!juicy.length || juicy.length === 1) add('attack', 18 + worth(p.type), { a: NAME[p.type], sq: p.square }, [[by, p.square]]);
    }
  }
  const saved = pieces(was, me).filter((p) => p.type !== 'k' && p.type !== 'p').map((p) => [loose(was, p.square), p]).filter(([g, p]) => g >= 2 && !inBadSpot(c, p.square === move.from ? to : p.square) && c.get(p.square === move.from ? to : p.square)?.color === me).sort((a, b) => b[0] - a[0])[0]; if (saved && !move.captured) add('save', 35 + saved[0], { a: NAME[saved[1].type], sq: saved[1].square });
  if (/^O-O/.test(move.san)) add('castle', 34); if (move.promotion) add('promote', 65, { a: NAME[move.promotion] });
  const ply = (Number(move.before.split(' ')[5]) - 1) * 2, open = ply < 24, heavy = pieces(c).filter((p) => 'nbrq'.includes(p.type)).length;
  if (open && 'nb'.includes(move.piece) && move.from[1] === HOME[me] && !move.captured) add('develop', 16, { p: NAME[move.piece] });
  if (open && move.piece === 'p' && ['d4', 'e4', 'd5', 'e5'].includes(to)) add('centre', 15);
  const file = pieces(c).filter((p) => p.type === 'p' && p.square[0] === to[0]); if (move.piece === 'r' && !file.length && !move.captured && move.from[0] !== to[0]) add('openFile', 14, { f: to[0] });
  if (move.piece === 'p') { const [x, y] = xy(to), dir = me === 'w' ? 1 : -1; if (!pieces(c, foe).some((p) => p.type === 'p' && Math.abs(xy(p.square)[0] - x) <= 1 && (xy(p.square)[1] - y) * dir > 0) && (me === 'w' ? y >= 5 : y <= 4)) add('passed', 22 + (me === 'w' ? y : 9 - y), { sq: to }); }
  if (move.piece === 'k' && heavy <= 4 && !/^O-O/.test(move.san)) { const mid = (s) => Math.max(Math.abs(xy(s)[0] - 3.5), Math.abs(xy(s)[1] - 4.5)); if (mid(to) < mid(move.from)) add('kingActive', 13); }
  return out.sort((a, b) => b.weight - a.weight);
}
export const play = (fen, u) => { try { return new Chess(fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { return null; } };
// Why a move was wrong. "reply" is the engine's best line for the other side after it.
export function trouble(move, reply) {
  const line = reply?.pv?.length ? follow(move.after, reply.pv) : null, hit = line?.moves[0], c = new Chess(move.after), was = new Chess(move.before), me = move.color, out = { line, hit, key: null, v: {}, show: hit ? [[hit.from, hit.to]] : [] };
  if (!hit) return out; const m = hit.san, prize = haul(line), set = (key, v = {}) => Object.assign(out, { key, v: { m, ...v } });
  if (reply.mate > 0) return set(reply.mate === 1 ? 'mated1' : 'mated', { n: reply.mate });
  if (hit.captured && captureGain(c, hit.to) >= 1 && !(prize && line.gain >= VALUE[hit.captured] + 2 && VALUE[hit.captured] < 5)) {
    const victim = { type: hit.captured, square: hit.to }, a = NAME[victim.type], sq = victim.square;
    if (hit.to === move.to) return set(move.captured ? 'badCapture' : 'walkedInto', { a, sq });
    if (was.attackers(sq, me).includes(move.from) && !(loose(was, sq) >= 1)) return set('unguarded', { a, sq, p: NAME[move.piece] });
    if (loose(was, sq) >= 1) return set('ignored', { a, sq }); return set('hangs', { a, sq });
  }
  const best = ideas(hit)[0]; if (best && ['fork', 'skewer', 'pin', 'discovered', 'discoveredCheck', 'trap', 'mateThreat'].includes(best.key)) { out.show.push(...best.show); return set(`allows_${best.key}`, { ...best.v, m, w: prize ?? '' }); }
  if (prize) return set('loses', { w: prize }); return set('passive');
}
// What the other side would do if you did nothing. Needs an engine line for the passed position.
export function threat(fen, line) {
  if (!line?.pv?.length) return null; const p = pass(fen); if (!p) return null; const f = follow(p.fen(), line.pv, 6), m = f.moves[0]; if (!m) return null;
  if (line.mate > 0 && line.mate <= 4) return { key: 't_mate', v: { m: m.san, n: line.mate }, show: [[m.from, m.to]], size: 99 };
  const gain = m.captured ? captureGain(p, m.to) : f.gain; if (gain < 1) return null; const best = ideas(m)[0];
  if (m.captured && captureGain(p, m.to) >= 1) return { key: 't_take', v: { m: m.san, a: NAME[m.captured], sq: m.to }, show: [[m.from, m.to]], size: gain };
  if (best?.key === 'fork') return { key: 't_fork', v: { ...best.v, m: m.san }, show: [[m.from, m.to], ...best.show], size: gain };
  return gain >= 2 ? { key: 't_win', v: { m: m.san, w: haul(f) ?? 'material' }, show: [[m.from, m.to]], size: gain } : null;
}
