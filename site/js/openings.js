// Openings: browse 3,800 named lines, see what masters play from any position, and practise a line.
import { Chess } from '../vendor/chess.js';
export const LINES = ['Pick an opening, or just move the pieces.', 'You have left the book. Good luck.', 'That is the book move.', 'Not the line. Look at the arrow.', 'You know this one now. I am almost proud.', 'Your turn. Play the next book move.'];
const key = (fen) => fen.split(' ').slice(0, 3).join(' '), START = new Chess().fen();
export const search = (lines, text, max = 60) => { const words = text.toLowerCase().split(/\s+/).filter(Boolean); return lines.filter(([eco, name, san]) => { const h = `${eco} ${name} ${san}`.toLowerCase(); return words.every((w) => h.includes(w)); }).slice(0, max); };
export const families = (lines) => { const n = new Map(); for (const [, name] of lines) { const f = name.split(':')[0]; n.set(f, (n.get(f) ?? 0) + 1); } return [...n].sort((a, b) => b[1] - a[1]); };
export function openingMode(x) {
  const { $, make, board, talk, sound } = x, o = { moves: [], at: 0, turn: 0, drill: null }; let lines = null; const stats = new Map();
  const fen = () => o.moves[o.at - 1]?.after ?? START, names = () => x.openings(), nameAt = (n) => o.moves.slice(0, n).map((m) => names()[key(m.after)]).filter(Boolean).at(-1);
  async function draw(sounded) {
    const f = fen(), c = new Chess(f), last = o.moves[o.at - 1], turn = ++o.turn; board.set(c, last); board.mark(last); board.stamp(null); x.players(c, {}); if (sounded && last) sound.play(x.moveSound(last)); $('evalbar').classList.remove('off'); $('evalbar').classList.toggle('flip', board.flipped);
    $('opname').textContent = nameAt(o.at) ?? (o.at ? 'Not a named opening' : 'Starting position'); $('oppath').textContent = o.moves.slice(0, o.at).map((m, i) => (i % 2 ? '' : `${i / 2 + 1}. `) + m.san).join(' '); $('opdrill').hidden = !!o.drill || o.at < 2; $('opstop').hidden = !o.drill; $('opnext').hidden = !!o.drill; $('oplist').hidden = !!o.drill; $('opsearch').hidden = !!o.drill;
    x.showEval(x.cached(f), f); x.look(f, { depth: 12, multipv: 1 }).then((l) => { if (l && turn === o.turn && x.active()) x.showEval(l[0], f); }); if (o.drill) return;
    const book = c.moves({ verbose: true }).filter((m) => key(m.after) in names()).map((m) => ({ san: m.san, lan: m.lan, name: names()[key(m.after)] })); rows(book, null);
    if (!stats.has(f)) { await new Promise((r) => setTimeout(r, 220)); if (turn !== o.turn || !x.active()) return; try { const r = await fetch(`https://explorer.lichess.ovh/masters?topGames=0&moves=10&fen=${encodeURIComponent(f)}`); if (r.ok) stats.set(f, await r.json()); } catch { /* the book moves above still show */ } } if (turn !== o.turn) return;
    const d = stats.get(f); if (d?.moves?.length) { const legal = c.moves({ verbose: true }), seen = d.moves.map((m) => ({ ...m, move: legal.find((l) => l.san === m.san) })).filter((m) => m.move).map((m) => ({ san: m.san, lan: m.move.lan, name: names()[key(m.move.after)], n: m.white + m.draws + m.black, w: m.white, d: m.draws, b: m.black })); rows([...seen, ...book.filter((b) => !seen.some((s) => s.san === b.san))], d.white + d.draws + d.black); }
  }
  function rows(list, total) {
    $('opnext').replaceChildren(...(list.length ? [make('p', total ? `What masters play here (${total.toLocaleString()} games)` : 'Book moves', { className: 'cap' })] : [make('p', LINES[1], { className: 'cap' })]), ...list.map((m) => { const b = make('button', '', { onclick: () => push(m.lan) }); b.append(make('b', m.san), make('span', m.name || '')); if (m.n) { const bar = make('i', '', { className: 'wdl', title: `White wins ${Math.round(m.w / m.n * 100)}%, draws ${Math.round(m.d / m.n * 100)}%, Black wins ${Math.round(m.b / m.n * 100)}%` }); for (const k of 'wdb') { const s = make('u', m[k] / m.n > .16 ? `${Math.round(m[k] / m.n * 100)}%` : '', { className: k }); s.style.flex = m[k] / m.n; bar.append(s); } b.append(make('small', m.n / total < .005 ? '<1%' : `${Math.round(m.n / total * 100)}%`), bar); } return b; }));
  }
  function push(u) { const c = new Chess(fen()), m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); o.moves = [...o.moves.slice(0, o.at), m]; o.at++; draw(true); return m; }
  function open(san) { const c = new Chess(); for (const m of san.split(' ')) c.move(m); o.moves = c.history({ verbose: true }); o.at = o.moves.length; draw(true); const box = $('opname').closest('.scroll'); box.scrollTop = 0; talk('book', nameAt(o.at) ?? 'Opening', '', false); }
  function show(text = '') {
    if (!lines) return; const box = $('oplist'); if (!text.trim()) return box.replaceChildren(make('p', 'Openings by family', { className: 'cap' }), ...families(lines).slice(0, 60).map(([f, n]) => { const b = make('button', '', { onclick: () => { $('opsearch').value = f; show(f); } }); b.append(make('b', f), make('small', `${n} line${n > 1 ? 's' : ''}`)); return b; }));
    const hits = search(lines, text); box.replaceChildren(make('p', hits.length ? `${hits.length === 60 ? 'First 60' : hits.length} matching lines` : 'Nothing matches that.', { className: 'cap' }), ...hits.map(([eco, name, san]) => { const b = make('button', '', { onclick: () => open(san) }); b.append(make('b', name), make('small', `${eco} · ${san}`)); return b; }));
  }
  // Practice: replay the line on the board, with you playing the side at the bottom.
  function drill() { o.drill = { line: o.moves.slice(0, o.at).map((m) => m.lan), side: board.flipped ? 'b' : 'w', slips: 0 }; o.moves = []; o.at = 0; draw(false); talk('book', 'Practice', LINES[5], true); reply(); }
  function reply() { const d = o.drill, c = new Chess(fen()); if (!d) return; if (o.at >= d.line.length) { o.drill = null; draw(false); sound.play('brilliant'); return talk('brilliant', d.slips ? `Finished, ${d.slips} slip${d.slips > 1 ? 's' : ''}` : 'Perfect', LINES[4], true); } if (c.turn() !== d.side) setTimeout(() => { if (o.drill === d && x.active()) { push(d.line[o.at]); reply(); } }, 480); }
  $('opsearch').oninput = (e) => show(e.target.value); $('opdrill').onclick = drill; $('opstop').onclick = () => { o.drill = null; draw(false); }; $('opreset').onclick = () => { o.drill = null; o.moves = []; o.at = 0; draw(false); };
  const step = (i) => { if (o.drill) return; o.at = Math.max(0, Math.min(o.moves.length, i)); draw(true); };
  return {
    legal: (sq) => { const c = new Chess(fen()); return o.drill && c.turn() !== o.drill.side ? [] : c.moves({ square: sq, verbose: true }).map((m) => m.to); },
    async onMove(from, to) {
      const c = new Chess(fen()), opts = c.moves({ square: from, verbose: true }).filter((m) => m.to === to), promotion = opts.length > 1 ? await x.promote(c.turn()) : opts[0].promotion; if (opts.length > 1 && !promotion) return false; const u = from + to + (promotion ?? '');
      if (!o.drill) return void push(u); const want = o.drill.line[o.at]; if (u !== want) { o.drill.slips++; sound.play('blunder'); talk('mistake', 'Not this line', LINES[3], true); board.guide([x.hint(want)]); return false; }
      const m = push(u); board.mark(m, 'book', true); talk('book', m.san, LINES[2], false); reply();
    },
    async enter() { board.flip(false); draw(false); talk('book', 'Openings', LINES[0], false); if (!lines) { lines = await fetch('data/lines.json').then((r) => r.json()).catch(() => []); show($('opsearch').value); } },
    leave() { o.turn++; o.drill = null; }, redraw: () => draw(false), nav: { first: () => step(0), prev: () => step(o.at - 1), next: () => step(o.at + 1), last: () => step(o.moves.length) }, state: o,
  };
}
