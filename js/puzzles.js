// Puzzles: rated, by theme, a three-minute rush, survival, and the Lichess daily puzzle. All from Lichess (CC0).
import { Chess } from '../vendor/chess.js';
export const LINES = ['Find the best move.', 'Yes. Keep going.', 'Solved. I am mildly impressed.', 'Correct. I will allow a small celebration.', 'No. Try again.', 'That was not it.', 'Watch closely. This is how it goes.', 'Start with this piece.', 'Three mistakes. That is the end.', 'Time is up.', 'Choose a kind of puzzle.', 'The daily puzzle did not load. Try again later.'];
export const newRating = (mine, theirs, solved) => Math.max(300, Math.round(mine + 32 * ((solved ? 1 : 0) - 1 / (1 + 10 ** ((theirs - mine) / 400)))));
export function pick(all, rating, { theme = -1, seen = new Set(), random = Math.random } = {}) {
  const pool = theme < 0 ? all : all.filter((p) => p[4].includes(theme)), fresh = pool.filter((p) => !seen.has(p[0])), from = fresh.length ? fresh : pool; if (!from.length) return null;
  const near = [...from].sort((a, b) => Math.abs(a[3] - rating) - Math.abs(b[3] - rating)).slice(0, 25); return near[Math.floor(random() * near.length)];
}
export const themeName = (t) => t.replace(/In(\d)/, ' in $1').replace(/([A-Z])/g, ' $1').toLowerCase().trim().replace(/^./, (c) => c.toUpperCase());
export function puzzleMode(x) {
  const { $, make, board, talk, sound } = x, p = { c: null, moves: [], i: 0, turn: 0, kind: null }; let data = null, clock = null;
  const rating = () => Number(localStorage.puzzleRating ?? 800), seen = () => JSON.parse(localStorage.puzzlesSeen ?? '[]'), later = (ms, fn) => { const t = p.turn; setTimeout(() => { if (t === p.turn && x.active()) fn(); }, ms); };
  const ready = async () => (data ??= await fetch('data/puzzles.json').then((r) => { if (!r.ok) throw new Error('no puzzles'); return r.json(); }));
  function draw() {
    const c = p.c ?? new Chess(); board.set(c, p.last); board.mark(p.last); board.stamp(null); x.players(c, { White: p.c ? (p.side === 'w' ? 'You' : 'Puzzle') : 'White', Black: p.c ? (p.side === 'b' ? 'You' : 'Puzzle') : 'Black' }); $('evalbar').classList.add('off');
    const running = ['rush', 'survival'].includes(p.kind); $('puzmenu').hidden = !!p.kind; $('puzgame').hidden = !p.kind; $('puzscore').hidden = !running; $('puzhint').hidden = $('puzsolve').hidden = running || !p.c || p.done; $('puznext').hidden = !p.done || running || p.kind === 'daily'; $('puzrating').textContent = rating();
    $('puzinfo').textContent = !p.c ? '' : `${p.side === 'w' ? 'White' : 'Black'} to move${p.done || running ? ` · rated ${p.rating}` : ''}${p.done && p.themes?.length ? ` · ${p.themes.join(', ')}` : ''}`;
    if (running) { $('puzscore').replaceChildren(make('b', String(p.score)), make('span', '×'.repeat(p.strikes), { className: 'strikes' }), make('small', p.kind === 'rush' ? `${Math.floor(p.left / 60)}:${String(p.left % 60).padStart(2, '0')}` : 'No clock')); }
    for (const k of ['rush', 'survival']) $(`${k}best`).textContent = localStorage[`${k}Best`] ? `Best ${localStorage[`${k}Best`]}` : 'Not tried yet';
  }
  function play(u, sounded = true) { const m = p.c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); p.last = m; p.i++; draw(); if (sounded) sound.play(x.moveSound(m)); return m; }
  function load({ fen, moves, rating: r, themes, lead }) { p.turn++; Object.assign(p, { c: new Chess(fen), moves, i: 0, last: null, done: false, failed: false, hinted: false, open: !lead, rating: r, themes }); p.side = lead ? (p.c.turn() === 'w' ? 'b' : 'w') : p.c.turn(); board.flip(p.side === 'b'); draw(); if (lead) later(550, () => { play(moves[0]); p.open = true; }); }
  async function next() {
    const t = ++p.turn; try { await ready(); } catch { return talk('blunder', 'Puzzles did not load', 'Check your connection and try again.', false); } if (t !== p.turn) return;
    const running = p.kind !== 'rated', want = running ? 450 + p.score * 45 : rating(), q = pick(data.puzzles, want, { theme: running ? -1 : Number($('puztheme').value), seen: new Set(seen()) }); localStorage.puzzlesSeen = JSON.stringify([...seen(), q[0]].slice(-400));
    load({ fen: q[1], moves: q[2].split(' '), rating: q[3], themes: q[4].map((i) => themeName(data.themes[i])), lead: true }); if (!running || !p.score) talk('idle', 'Your move', LINES[0], !running);
  }
  function settle(ok) { if (p.kind !== 'rated' || p.failed || p.hinted) return ''; const was = rating(), now = localStorage.puzzleRating = newRating(was, p.rating, ok); return ` (${now >= was ? '+' : ''}${now - was})`; }
  function solved() {
    p.done = true; const change = settle(true); if (['rush', 'survival'].includes(p.kind)) { p.score++; draw(); board.mark(p.last, 'best', true); return later(450, next); }
    draw(); board.mark(p.last, p.failed ? 'good' : 'brilliant', true); sound.play('brilliant'); talk(p.failed ? 'good' : 'brilliant', `Solved${change}`, LINES[p.failed ? 3 : 2], true);
  }
  function stop(text) { clearInterval(clock); p.turn++; p.open = false; p.done = true; const key = `${p.kind}Best`; if (p.score > Number(localStorage[key] ?? 0)) localStorage[key] = p.score; draw(); talk('wet', `Score ${p.score}`, text, true); $('puzagain').hidden = false; }
  function run(kind) { Object.assign(p, { kind, score: 0, strikes: 0, left: 180, c: null }); $('puzagain').hidden = true; clearInterval(clock); if (kind === 'rush') clock = setInterval(() => { if (--p.left <= 0) stop(LINES[9]); else draw2(); }, 1000); next(); }
  const draw2 = () => { const s = $('puzscore').querySelector('small'); if (s) s.textContent = `${Math.floor(p.left / 60)}:${String(p.left % 60).padStart(2, '0')}`; };
  function menu() { clearInterval(clock); p.turn++; Object.assign(p, { kind: null, c: null, last: null, done: false }); $('puzagain').hidden = true; board.flip(false); draw(); talk('idle', 'Puzzles', LINES[10], false); ready().then(() => { if (!$('puztheme').options.length) $('puztheme').append(make('option', 'Any theme', { value: -1 }), ...data.themes.map((t, i) => make('option', themeName(t), { value: i }))); }).catch(() => {}); }
  async function daily() {
    p.kind = 'daily'; const t = ++p.turn; draw(); talk('idle', 'Daily puzzle', LINES[0], false);
    try { const d = await fetch('https://lichess.org/api/puzzle/daily').then((r) => { if (!r.ok) throw new Error('daily'); return r.json(); }); if (t !== p.turn) return; const c = new Chess(); for (const san of d.game.pgn.split(' ')) c.move(san); load({ fen: c.fen(), moves: d.puzzle.solution, rating: d.puzzle.rating, themes: [], lead: false }); } catch { if (t === p.turn) { menu(); talk('blunder', 'Daily puzzle', LINES[11], false); } }
  }
  $('puzrated').onclick = () => { p.kind = 'rated'; next(); }; $('puzrush').onclick = () => run('rush'); $('puzsurvival').onclick = () => run('survival'); $('puzdaily').onclick = daily; $('puznext').onclick = next; $('puzagain').onclick = () => run(p.kind); $('puzback').onclick = menu;
  $('puzhint').onclick = () => { if (!p.open) return; p.hinted = true; const u = p.moves[p.i]; board.drawn.set(u.slice(0, 2), { color: 'var(--best)' }); board.draw(); talk('tricky', 'A hint', LINES[7], true); };
  $('puzsolve').onclick = () => { if (!p.open) return; settle(false); p.failed = true; p.open = false; const t = p.turn; talk('forced', 'The answer', LINES[6], true); const go = () => { if (t !== p.turn || !x.active()) return; if (p.i >= p.moves.length) { p.done = true; return draw(); } play(p.moves[p.i]); setTimeout(go, 800); }; go(); };
  return {
    legal: (sq) => (p.c && p.open && !p.done && p.c.turn() === p.side ? p.c.moves({ square: sq, verbose: true }).map((m) => m.to) : []),
    async onMove(from, to) {
      const opts = p.c.moves({ square: from, verbose: true }).filter((m) => m.to === to), promotion = opts.length > 1 ? await x.promote(p.side) : opts[0].promotion; if (opts.length > 1 && !promotion) return false;
      const want = p.moves[p.i], m = p.c.move({ from, to, promotion }), last = p.last; p.last = m;
      if (m.lan === want || p.c.isCheckmate()) { p.i++; draw(); sound.play(x.moveSound(m)); if (p.i >= p.moves.length || p.c.isCheckmate()) return solved(); board.mark(m, 'best', true); if (!['rush', 'survival'].includes(p.kind)) talk('best', 'Correct', LINES[1], false); p.open = false; return later(450, () => { play(p.moves[p.i]); p.open = true; }); }
      p.open = false; draw(); sound.play('blunder'); board.mark(m, 'miss', true); if (['rush', 'survival'].includes(p.kind)) { p.strikes++; if (p.strikes >= 3) return later(500, () => stop(LINES[8])); return later(650, next); }
      const change = settle(false); p.failed = true; talk('mistake', `Not quite${change}`, LINES[5], true); later(800, () => { p.c.undo(); p.last = last; p.open = true; draw(); });
    },
    enter() { menu(); }, leave() { clearInterval(clock); p.turn++; }, redraw: draw, nav: {}, state: p,
  };
}
