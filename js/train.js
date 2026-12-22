// Training: endgames against full strength, a coordinates drill, and what your reviewed games say about you.
import { Chess } from '../vendor/chess.js';
import { say } from './lines.js';
export const ENDGAMES = [
  ['queen', 'Queen checkmate', 'Win', '8/8/8/4k3/8/8/8/1Q2K3 w - - 0 1'], ['rooks', 'Two rook ladder', 'Win', '8/8/8/4k3/8/8/8/R3K2R w - - 0 1'], ['rook', 'Rook checkmate', 'Win', '8/8/8/4k3/8/8/8/R3K3 w - - 0 1'],
  ['pawn', 'King and pawn', 'Win', '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1'], ['opposition', 'Hold with your king', 'Draw', '4k3/8/8/4K3/4P3/8/8/8 b - - 0 1'], ['breakthrough', 'Pawn breakthrough', 'Win', '7k/ppp5/8/PPP5/8/8/8/7K w - - 0 1'],
  ['lucena', 'Rook and pawn: build a bridge', 'Win', '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1'], ['philidor', 'Rook and pawn: hold the line', 'Draw', '4k3/R7/8/3KP3/8/1r6/8/8 b - - 0 1'], ['queenpawn', 'Queen against a pawn', 'Win', 'K7/8/8/3Q4/8/8/3pk3/8 w - - 0 1'],
  ['bishops', 'Two bishops', 'Win', '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1'], ['queenrook', 'Queen against rook', 'Win', '8/3kr3/8/3KQ3/8/8/8/8 w - - 0 1'], ['bishopknight', 'Bishop and knight', 'Win', '8/8/8/4k3/8/8/8/2B1K1N1 w - - 0 1'],
].map(([id, name, goal, fen]) => ({ id, name, goal, fen }));
const read = (k, d) => { try { return JSON.parse(localStorage[k]) ?? d; } catch { return d; } }, avg = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
export function summary(games) {
  if (!games.length) return null; const phases = ['Opening', 'Middlegame', 'Endgame'].map((p) => [p, avg(games.map((g) => g.phases?.[p]).filter((v) => v != null))]).filter(([, v]) => v !== null), slips = games.reduce((t, g) => t + g.blunders + g.mistakes + g.misses, 0) / games.length;
  return { games: games.length, accuracy: avg(games.map((g) => g.accuracy)), recent: avg(games.slice(-5).map((g) => g.accuracy)), slips, best: phases.length > 1 ? [...phases].sort((a, b) => b[1] - a[1])[0] : null, worst: phases.length > 1 ? [...phases].sort((a, b) => a[1] - b[1])[0] : null };
}
export function trainMode(x) {
  const { $, make, board, talk, sound } = x; let t = null, clock = null;
  const draw = () => { const c = new Chess(); board.set(c); board.mark(null); board.stamp(null); x.players(c, { White: 'White', Black: 'Black' }); $('evalbar').classList.add('off'); };
  function menu() {
    clearInterval(clock); t = null; board.onTap = null; board.el.classList.remove('blind'); $('target').hidden = true; board.flip(false); draw(); const done = read('endgames', []), s = summary(read('history', []));
    $('endgames').replaceChildren(...ENDGAMES.map((e) => { const b = make('button', '', { onclick: () => start(e) }); b.append(make('b', e.name), make('small', e.goal === 'Win' ? 'Win it' : 'Hold the draw')); if (done.includes(e.id)) b.append(make('em', 'Done')); return b; })); $('coordbest').textContent = localStorage.coordBest ? `Best ${localStorage.coordBest}` : '';
    const row = (a, b) => { const d = make('div', '', { className: 'stat' }); d.append(make('span', a), make('b', b)); return d; };
    $('stats').replaceChildren(...(s ? [row('Games reviewed', String(s.games)), row('Average accuracy', s.accuracy.toFixed(1)), row('Last five games', s.recent.toFixed(1)), row('Slips per game', s.slips.toFixed(1)), ...(s.best && s.best[0] !== s.worst[0] ? [row('Strongest part', s.best[0]), row('Needs work', s.worst[0])] : [])] : [make('p', 'Review games under your username and your numbers show up here.', { className: 'cap' })]));
  }
  function start(e) {
    x.enter('play', false); const bot = x.modes.play.bots.at(-1);
    x.modes.play.begin(bot, { start: e.fen, color: e.fen.split(' ')[1], clock: false, title: `${e.name}: ${e.goal === 'Win' ? 'win it' : 'hold the draw'}`, goal: (kind) => { const ok = kind === 'win' || (e.goal === 'Draw' && kind === 'drawn'); if (ok) localStorage.endgames = JSON.stringify([...new Set([...read('endgames', []), e.id])]); return { ok, title: ok ? 'Drill complete' : 'Not this time', text: ok ? `${e.name} is done.` : e.goal === 'Win' ? 'This one can be won. Have another go.' : 'This one can be held. Have another go.' }; } });
  }
  function coords() {
    t = { score: 0, misses: 0, left: 30, want: null }; board.flip($('coordside').value === 'b' || ($('coordside').value === 'r' && Math.random() < .5)); draw(); board.el.classList.add('blind'); $('target').hidden = false;
    const ask = () => { let s; do s = 'abcdefgh'[Math.floor(Math.random() * 8)] + Math.ceil(Math.random() * 8); while (s === t.want); t.want = s; $('target').textContent = s; }, tell = () => talk('idle', `${t.left} seconds`, `${t.score} right${t.misses ? `, ${t.misses} wrong` : ''}`, false);
    ask(); tell(); board.onTap = (sq) => { if (!t) return; const ok = sq === t.want; board.flash(sq, ok); if (ok) { t.score++; sound.play('right'); ask(); } else { t.misses++; sound.play('no'); } tell(); };
    clearInterval(clock); clock = setInterval(() => { if (--t.left > 0) return tell(); const n = t.score, best = Number(localStorage.coordBest ?? 0); if (n > best) localStorage.coordBest = n; menu(); talk(n > best ? 'brilliant' : 'good', `${n} squares`, say(n > best ? 'record' : 'time'), true); }, 1000);
  }
  $('coordgo').onclick = coords;
  return { legal: () => [], onMove: () => false, enter() { menu(); talk('idle', 'Training', say('train'), false); }, leave() { clearInterval(clock); t = null; board.onTap = null; board.el.classList.remove('blind'); $('target').hidden = true; }, redraw: () => { if (!t) draw(); }, nav: {} };
}
