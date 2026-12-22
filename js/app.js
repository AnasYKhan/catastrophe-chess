import { Chess } from '../vendor/chess.js';
import { Engine } from './engine.js';
import { rateMove, settle, gameAccuracy, winChance, sharpness, gameRating } from './review.js';
import { Board } from './board.js';
import { pieceSvg } from './pieces.js';
import { icon, LABELS } from './icons.js';
import { Cat, comment, explain, toSan, pictures } from './host.js';
import { say } from './lines.js';
import { gameSource } from './games.js';
import { Sound, moveSound } from './sound.js';
import { findFriend, findEffect } from './friends.js';
import { Voice, VOICES } from './voice.js';
import { playMode } from './play.js';
import { puzzleMode } from './puzzles.js';
import { openingMode } from './openings.js';
import { trainMode } from './train.js';
const $ = (id) => document.getElementById(id), START = new Chess().fen();
const make = (tag, text, props = {}) => Object.assign(document.createElement(tag), { textContent: text ?? '', ...props });
const reviewer = new Engine(), live = new Engine(), cache = new Map();
const cat = new Cat(document.querySelector('#cat img')), voice = new Voice((t) => { $('voiceState').textContent = t; });
const sound = new Sound();
const s = { game: [], ratings: [], headers: {}, at: 0, extra: [], extraRatings: [], start: START, run: 0, look: null };
let mode = 'review'; const modes = {};
let openings = {}, friends = {}, friend = null, effect = null;
const bookKey = (fen) => fen.split(' ').slice(0, 3).join(' ');
const path = () => [...s.game.slice(0, s.at), ...s.extra];
const fen = () => path().at(-1)?.after ?? s.start;
const over = (f) => new Chess(f).isGameOver();
async function look(engine, f, opts) {
  if (over(f)) return [];
  const hit = cache.get(f); if (hit && hit.depth >= opts.depth && hit.multipv >= opts.multipv) return hit.lines;
  const lines = await engine.analyse(f, opts); if (lines) cache.set(f, { ...opts, lines }); return lines;
}
const inBook = (moves, i) => s.start === START && moves.slice(0, i + 1).every((m) => bookKey(m.after) in openings);
function rate(moves, i, before, after, previous) {
  const r = rateMove({ move: moves[i], before, after, previous });
  if (inBook(moves, i) && r.loss < 10) r.label = 'book';
  return r;
}
const board = new Board($('board'), {
  waiting: () => (mode === 'play' ? modes.play?.waiting() ?? null : null),
  legal: (sq) => mode !== 'review' ? modes[mode].legal(sq) : new Chess(fen()).moves({ square: sq, verbose: true }).map((m) => m.to),
  onMove: async (from, to) => {
    if (mode !== 'review') return modes[mode].onMove(from, to);
    const c = new Chess(fen()), options = c.moves({ square: from, verbose: true }).filter((m) => m.to === to);
    const promotion = options.length > 1 ? (localStorage.autoqueen === 'on' ? 'q' : await promote(c.turn())) : options[0].promotion;
    if (options.length > 1 && !promotion) return false;
    const m = c.move({ from, to, promotion });
    if (s.learn) return attempt(m);
    if (!s.extra.length && s.game[s.at]?.lan === m.lan) return go(s.at + 1);
    s.extra.push(m); render(true);
  },
});
function promote(color) {
  return new Promise((res) => {
    const row = $('promo').querySelector('.row'); row.replaceChildren(); let done = null;
    for (const t of 'qrbn') { const b = make('button', '', { type: 'button', innerHTML: pieceSvg(color, t), onclick: () => { done = t; $('promo').close(); } }); b.setAttribute('aria-label', t); row.append(b); }
    $('promo').onclose = () => res(done); $('promo').showModal();
  });
}
function go(i) { endLearn(); s.at = Math.max(0, Math.min(s.game.length, i)); s.extra = []; s.extraRatings = []; render(true); }
function back() { endLearn(); if (s.extra.length) { s.extra.pop(); s.extraRatings.length = s.extra.length; render(true); } else go(s.at - 1); }
function talk(mood, title, text, aloud) { cat.show(mood); $('verdict').style.removeProperty('--tone'); $('verdict').textContent = title; $('speech').textContent = text; if (aloud && text) voice.say(text); else voice.skip(text); }
function showEval(line, f) {
  let w = 50, t = '0.0'; const c = new Chess(f);
  if (c.isCheckmate()) { w = c.turn() === 'w' ? 0 : 100; t = '#'; }
  else if (line) { const sign = c.turn() === 'w' ? 1 : -1; w = sign > 0 ? winChance(line) : 100 - winChance(line); t = line.mate !== undefined ? `M${Math.abs(line.mate)}` : (sign * line.cp / 100).toFixed(1); }
  $('evalbar').firstElementChild.style.height = `${w}%`; $('evalbar').lastElementChild.textContent = t;
}
// Keep the current move in view inside the panel, without moving the page itself.
function followMove() {
  const on = document.querySelector('#moves .on'), box = document.querySelector('.scroll'); if (!on || $('movelist').hidden || box.scrollHeight <= box.clientHeight) return;
  const a = on.getBoundingClientRect(), b = box.getBoundingClientRect();
  if (a.top < b.top + 8 || a.bottom > b.bottom - 8) box.scrollTop += a.top - b.top - b.height / 2;
}
async function render(aloud) {
  s.look?.abort(); demoTurn++; if (mode !== 'review') return; const ctl = s.look = new AbortController();
  const moves = path(), last = moves.at(-1), f = fen(), extra = s.extra.length > 0;
  const now = new Chess(f), mogged = effect === 'mogged' && now.isCheckmate(); sound.stopClip();
  board.set(now, last); if (aloud && last) { if (mogged) sound.clip('mogged.mp3'); else sound.play(moveSound(last), board.travel * .55); }
  board.stamp(mogged ? now.findPiece({ type: 'k', color: now.turn() })[0] : null, 'MOGGED', !!aloud); $('evalbar').classList.toggle('flip', board.flipped);
  $('backgame').hidden = !extra; $('whatif').hidden = !extra; $('retry').hidden = $('showbest').hidden = $('why').hidden = true;
  $('whatif').textContent = extra ? `What if: ${s.extra.map((m) => m.san).join(' ')}` : '';
  showOpening(s.start === START ? moves : []);
  document.querySelectorAll('#moves button').forEach((b) => b.classList.toggle('on', !extra && Number(b.dataset.i) === s.at));
  followMove();
  names(); drawGraph(); board.mark(last);
  let r = extra ? s.extraRatings[s.extra.length - 1] : s.ratings[s.at - 1];
  if (!last && friend?.line) talk(friend.mood, "Oh. It's you.", friend.line, aloud);
  else if (!last) talk('idle', 'Well, well.', say('hello'), aloud);
  else if (r) verdict(r, last, aloud);
  else talk('idle', last.san, say('looking'), false);
  if (last && !r) {
    const before = await look(live, last.before, { depth: 14, multipv: 2, signal: ctl.signal }); if (!before || ctl.signal.aborted) return;
    const after = await look(live, f, { depth: 14, multipv: 2, signal: ctl.signal }); if (!after || ctl.signal.aborted) return;
    r = rate(moves, moves.length - 1, before, after, moves.at(-2)); r.after = after; r.before = before;
    if (extra) s.extraRatings[s.extra.length - 1] = r;
    verdict(r, last, aloud);
  }
  showEval(cache.get(f)?.lines[0], f);
  const lines = await look(live, f, { depth: 16, multipv: 3, signal: ctl.signal }); if (!lines || ctl.signal.aborted) return;
  showEval(lines[0], f); $('lines').replaceChildren(...lines.map((l) => {
    const d = make('div'), sign = new Chess(f).turn() === 'w' ? 1 : -1, c = new Chess(f), steps = [];
    d.append(make('b', l.mate !== undefined ? `M${sign * l.mate}` : (sign * l.cp / 100 > 0 ? '+' : '') + (sign * l.cp / 100).toFixed(2)));
    for (const u of l.pv.slice(0, 8)) { let m; try { m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; } steps.push(m); const upto = [...steps]; d.append(make('button', m.san, { onclick: () => { s.extra.push(...upto); render(true); } })); }
    return d;
  }));
}
const hint = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), color: 'var(--best)' });
// A move keeps its line once it has one, so what was prepared ahead is what gets said.
const said = new WeakMap();
const lineFor = (r, move, n, ratings = []) => said.get(r) ?? said.set(r, comment({ move, rating: r, after: r.after, before: r.before, ply: n, earlier: [n - 3, n - 5, n - 7].map((i) => ratings[i]?.label) })).get(r);
function verdict(r, move, aloud) {
  board.mark(move, r.label, aloud); const badge = icon(r.label);
  if (!['best', 'great', 'brilliant', 'book', 'forced'].includes(r.label) && r.best !== move.lan) board.guide([hint(r.best)]);
  const mogged = !!board.stamped; if (aloud && !mogged && ['brilliant', 'tricky', 'great', 'blunder'].includes(r.label)) sound.play(r.label);
  const text = lineFor(r, move, path().length, [...s.ratings.slice(0, s.at), ...s.extraRatings]);
  talk(new Chess(move.after).isCheckmate() ? 'dance' : r.label, `${move.san} · ${r.label}`, text, aloud && !mogged); if (mogged) voice.stop();
  $('verdict').insertAdjacentHTML('afterbegin', badge); $('verdict').style.setProperty('--tone', `var(--${r.label})`);
  if (aloud && !s.extra.length && s.ratings[s.at]) voice.prepare(lineFor(s.ratings[s.at], s.game[s.at], s.at + 1, s.ratings));
  const bad = ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(r.label), line = bad ? explain({ move, rating: r, after: r.after, before: r.before }).trouble?.line : null; $('retry').hidden = $('showbest').hidden = !bad; $('why').hidden = !line?.moves.length; $('why').onclick = () => demo(line.moves.slice(0, Math.max(1, line.plies)));
  $('showbest').onclick = () => { board.set(new Chess(move.before)); board.mark(null); board.guide([hint(r.best)]); setTimeout(() => { if (fen() === move.after) { board.set(new Chess(move.after), move); board.mark(move, r.label, false); if (r.best !== move.lan) board.guide([hint(r.best)]); } }, 1800); };
  $('retry').onclick = () => { if (s.extra.length) { s.extra.pop(); s.extraRatings.length = s.extra.length; } else s.at--; render(false); talk('wet', 'Again, then.', say('retry'), true); };
}
// The opening's name, updated move by move. It stays on the last known name once the game leaves the book.
function showOpening(moves) {
  let at = -1; moves.forEach((m, i) => { if (openings[bookKey(m.after)]) at = i; }); const n = $('nowopening'); n.hidden = at < 0; if (at < 0) return; const name = openings[bookKey(moves[at].after)], left = moves.length - 1 - at;
  n.querySelector('span').textContent = name; n.querySelector('small').textContent = left ? `left the book on move ${Math.floor((at + 1) / 2) + 1}` : 'in the book'; n.onclick = () => { const line = moves.slice(0, at + 1).map((m) => m.san).join(' '); enter('openings', false); modes.openings.open(line); };
}
// Plays a line out on the board, then puts everything back.
let demoTurn = 0;
async function demo(moves) {
  const turn = ++demoTurn, pause = (ms) => new Promise((r) => setTimeout(r, ms)); for (const m of moves) { board.set(new Chess(m.after), m); board.mark(m); board.guide([{ from: m.from, to: m.to, color: 'var(--blunder)' }]); sound.play(moveSound(m), board.travel * .55); await pause(950); if (turn !== demoTurn) return; }
  await pause(900); if (turn === demoTurn) render(false);
}
// --- learn from your mistakes: put the board back to each slip and find something better.
function startLearn() {
  const color = s.me && s.headers.Black?.toLowerCase() === s.me.toLowerCase() ? 'b' : s.me && s.headers.White?.toLowerCase() === s.me.toLowerCase() ? 'w' : board.flipped ? 'b' : 'w', list = s.ratings.map((r, i) => [r, i]).filter(([r, i]) => s.game[i].color === color && ['mistake', 'miss', 'blunder'].includes(r?.label)).map(([, i]) => i);
  if (!list.length) return talk('great', 'No mistakes', say('noMistakes'), true); board.flip(color === 'b'); s.learn = { list, k: 0 }; learnAsk();
}
function learnAsk() { const l = s.learn, i = l.list[l.k]; Object.assign(s, { at: i, extra: [], extraRatings: [] }); l.lock = false; render(false); board.mark(s.game[i - 1]); board.guide([]); for (const id of ['retry', 'showbest', 'why']) $(id).hidden = true; $('learnrow').hidden = false; $('learnnext').hidden = true; $('learnshow').hidden = false; talk('idle', `Slip ${l.k + 1} of ${l.list.length}: you played ${s.game[i].san}`, say('learnAsk'), true); }
function endLearn() { if (!s.learn) return; s.learn = null; $('learnrow').hidden = true; }
async function attempt(m) {
  const l = s.learn, k = l.k; if (l.lock) return false; l.lock = true; board.set(new Chess(m.after), m); sound.play(moveSound(m), board.travel * .55); const opts = { depth: 14, multipv: 2 }, before = await look(live, m.before, opts), after = await look(live, m.after, opts); if (s.learn !== l || l.k !== k || !before || !after) return;
  const r = rateMove({ move: m, before, after }); if (r.loss < 3) { board.mark(m, r.label, true); sound.play('right'); learnGood(`${m.san} · solved`, say('solved')); return; }
  board.mark(m, 'miss', true); sound.play('no'); talk('mistake', `Not ${m.san}`, say('wrong'), true); setTimeout(() => { if (s.learn === l && l.k === k) { board.set(new Chess(fen())); board.mark(s.game[s.at - 1]); l.lock = false; } }, 900);
}
function learnGood(title, text) { talk('best', title, text, true); $('learnnext').hidden = false; $('learnnext').textContent = s.learn.k + 1 < s.learn.list.length ? 'Next slip' : 'Finish'; $('learnshow').hidden = true; }
$('learnnext').onclick = () => { const l = s.learn; if (!l) return; if (++l.k < l.list.length) return learnAsk(); endLearn(); render(false); talk('brilliant', 'All done', say('learnDone'), true); };
$('learnshow').onclick = () => { const l = s.learn, m = l && s.ratings[l.list[l.k]]; if (!m || l.lock) return; l.lock = true; const c = new Chess(fen()), b = c.move({ from: m.best.slice(0, 2), to: m.best.slice(2, 4), promotion: m.best[4] }); board.set(c, b); board.mark(b, 'best', true); sound.play(moveSound(b), board.travel * .55); learnGood(`It was ${b.san}`, say('answer')); };
$('learnstop').onclick = () => { endLearn(); render(false); };
function drawGraph() {
  const g = $('graph'), n = s.game.length; if (!n) return;
  const pts = [s.start, ...s.game.map((m) => m.after)].map((f, i) => {
    const c = new Chess(f), l = cache.get(f)?.lines[0]; if (!l && !c.isCheckmate()) return null;
    const w = c.isCheckmate() ? (c.turn() === 'w' ? 0 : 100) : c.turn() === 'w' ? winChance(l) : 100 - winChance(l); return [i / n * 100, 24 - w * .24];
  }).filter(Boolean);
  if (!pts.length) return;
  $('dots').replaceChildren(...s.ratings.map((r, i) => { if (!r || !['brilliant', 'tricky', 'great', 'mistake', 'miss', 'blunder'].includes(r.label)) return null; const p = pts.find((q) => Math.abs(q[0] - (i + 1) / n * 100) < 1e-6); if (!p) return null; const d = make('i'); d.style.cssText = `left:${p[0]}%;top:${p[1] / 24 * 100}%;background:var(--${r.label})`; return d; }).filter(Boolean));
  g.innerHTML = `<path d="M${pts[0][0]},24 L${pts.map((p) => p.join()).join(' L')} L${pts.at(-1)[0]},24Z" fill="var(--foreground)"/><path d="M${s.at / n * 100},0V24" stroke="var(--primary)" stroke-width="1.500" vector-effect="non-scaling-stroke"/>`;
}
function phase(m, i) {
  if (i < 20) return 'Opening'; const heavy = new Chess(m.before).board().flat().reduce((t, p) => t + (p ? { n: 3, b: 3, r: 5, q: 9 }[p.type] ?? 0 : 0), 0);
  return heavy <= 26 ? 'Endgame' : 'Middlegame';
}
function drawMoves() {
  const out = []; const first = s.game[0]?.color === 'b' ? 1 : 0;
  s.game.forEach((m, i) => {
    if (i === 0 || (i + first) % 2 === 0) { out.push(make('span', `${Math.floor((i + first) / 2) + 1}.`)); if (i === 0 && first) out.push(make('span', '…')); }
    const b = make('button', '', { onclick: () => go(i + 1) }); b.dataset.i = i + 1; const r = s.ratings[i];
    if (r) { b.innerHTML = icon(r.label); b.title = r.label; } b.append(m.san); out.push(b);
  });
  $('moves').replaceChildren(...out);
}
function drawSummary() {
  const side = (c, test = () => true) => s.ratings.filter((r, i) => r && s.game[i].color === c && test(s.game[i], i)), t = make('table');
  const row = (name, a, b, cls = '') => { const tr = make('tr', '', { className: cls }); tr.append(make('td', name), make('td', a), make('td', b)); t.append(tr); return tr; };
  const pct = (x) => { const a = gameAccuracy(x); return a === null ? '–' : a.toFixed(1); };
  row('', s.headers.White ?? 'White', s.headers.Black ?? 'Black'); row('Accuracy', pct(side('w')), pct(side('b')), 'acc');
  const lost = (c) => s.ratings.map((r, i) => [r, i]).filter(([r, i]) => r && s.game[i].color === c && !['book', 'forced'].includes(r.label)).map(([r]) => r.cpLoss), est = ['w', 'b'].map((c) => gameRating(lost(c), Number(s.headers[c === 'w' ? 'WhiteElo' : 'BlackElo']) || 0)); if (est.some(Boolean)) row('Game rating', est[0] ?? '–', est[1] ?? '–').title = 'A rough estimate of how strongly each side played this one game';
  for (const p of ['Opening', 'Middlegame', 'Endgame']) if (s.game.some((m, i) => phase(m, i) === p)) row(p, pct(side('w', (m, i) => phase(m, i) === p)), pct(side('b', (m, i) => phase(m, i) === p)));
  for (const l of LABELS) { const [a, b] = ['w', 'b'].map((c) => side(c).filter((r) => r.label === l).length); if (a + b) { const td = row(l, a, b).firstChild; td.style.color = `var(--${l})`; td.insertAdjacentHTML('afterbegin', icon(l)); } }
  const key = s.ratings.map((r, i) => [r, i]).filter(([r]) => r && ['brilliant', 'tricky', 'great', 'miss', 'mistake', 'blunder'].includes(r.label)).sort((a, b) => (b[0].label === 'brilliant') - (a[0].label === 'brilliant') || b[0].loss - a[0].loss).slice(0, 6).sort((a, b) => a[1] - b[1]);
  const keys = make('div', '', { className: 'row' }); for (const [r, i] of key) { const b = make('button', s.game[i].san, { onclick: () => go(i + 1), title: r.label }); b.insertAdjacentHTML('afterbegin', icon(r.label)); keys.append(b); }
  const slips = make('button', 'Learn from your mistakes', { className: 'primary wide', onclick: startLearn }); remember(side);
  $('summary').replaceChildren(t, slips, ...(key.length ? [make('p', 'Key moments'), keys] : []));
}
// Keeps a few numbers from each of your own games on this device, for the Train page.
function remember(side) {
  const c = s.me && ['White', 'Black'].find((k) => s.headers[k]?.toLowerCase() === s.me.toLowerCase()); if (!c || !s.game.length || s.me === 'You') return; const k = c[0].toLowerCase(), acc = (f) => gameAccuracy(side(k, f)), count = (l) => side(k).filter((r) => r.label === l).length, id = `${s.headers.White}|${s.headers.Black}|${s.game.length}|${s.game.at(-1).after}`; let list = []; try { list = JSON.parse(localStorage.history) ?? []; } catch { /* first game */ }
  if (acc() === null || list.some((g) => g.id === id)) return; localStorage.history = JSON.stringify([...list, { id, accuracy: acc(), phases: Object.fromEntries(['Opening', 'Middlegame', 'Endgame'].map((p) => [p, acc((m, i) => phase(m, i) === p)])), blunders: count('blunder'), mistakes: count('mistake'), misses: count('miss') }].slice(-200));
}
const FULL = { p: 8, n: 2, b: 2, r: 2, q: 1 }, WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9 };
function player(el, color, chess, headers = s.headers) {
  const [n, e] = color === 'w' ? ['White', 'WhiteElo'] : ['Black', 'BlackElo'], name = headers[n] ?? n, foe = color === 'w' ? 'b' : 'w';
  const pieces = chess.board().flat().filter(Boolean), count = (c, t) => pieces.filter((p) => p.color === c && p.type === t).length;
  const total = (c) => Object.keys(WORTH).reduce((sum, t) => sum + WORTH[t] * count(c, t), 0), lead = total(color) - total(foe);
  const face = headers.faces?.[color], avatar = face ? make('img', '', { src: face, alt: '', className: 'avatar face' }) : make('span', name[0].toUpperCase(), { className: `avatar ${color}` }), who = make('div', '', { className: 'who' }), taken = make('div', '', { className: 'taken' });
  who.append(make('b', name)); if (headers[e] && headers[e] !== '?') who.append(make('small', String(headers[e])));
  for (const t of 'pnbrq') { const k = Math.max(0, FULL[t] - count(foe, t)); if (k) taken.append(make('span', '', { innerHTML: pieceSvg(foe, t).repeat(k) })); }
  if (lead > 0) taken.append(make('small', `+${lead}`));
  const chat = face && headers.chat ? [make('span', headers.chat, { className: 'chat' })] : [], end = headers.clock ? make('span', headers.clock[color], { className: `clock${chess.turn() === color ? ' on' : ''}` }) : make('span', chess.turn() === color && !chess.isGameOver() ? 'To move' : '', { className: 'turn' }); if (headers.clock) end.dataset.c = color;
  el.replaceChildren(avatar, who, ...(chat.length ? chat : [taken]), end);
}
const players = (c, h) => { player($('topPlayer'), board.flipped ? 'w' : 'b', c, h); player($('bottomPlayer'), board.flipped ? 'b' : 'w', c, h); };
const names = () => { if (mode === 'review') players(new Chess(fen()), s.headers); };
async function load(pgn, me) {
  friend = await findFriend(me, friends);
  const c = new Chess(); c.loadPgn(pgn); const game = c.history({ verbose: true }); if (!game.length) throw new Error('There are no moves in that PGN.');
  effect = await findEffect([c.getHeaders().White, c.getHeaders().Black], friends); if (effect === 'mogged') sound.preload('mogged.mp3');
  const run = ++s.run; endLearn(); Object.assign(s, { me, pgn, game, ratings: [], headers: c.getHeaders(), at: 0, extra: [], extraRatings: [], start: game[0].before }); cache.clear();
  if (mode !== 'review') await enter('review', false);
  board.flip(!!me && s.headers.Black?.toLowerCase() === me.toLowerCase()); names(); $('loader').close(); $('summary').replaceChildren(make('p', 'Reviewing every move', { className: 'empty' })); drawMoves(); render(false);
  const bar = $('progress'); bar.hidden = false; bar.value = 0; const opts = { depth: 14, multipv: 2 };
  let before = await look(reviewer, s.start, opts);
  for (let i = 0; i < game.length; i++) {
    const after = await look(reviewer, game[i].after, opts); if (run !== s.run) return;
    const previous = i ? { ...game[i - 1], loss: s.ratings[i - 1].loss } : null;
    s.ratings[i] = { ...rate(game, i, before, after, previous), after, before }; before = after; bar.value = (i + 1) / game.length; drawMoves(); drawGraph();
  }
  for (let i = game.length - 1; i >= 0; i--) {
    const e = cache.get(i ? game[i - 1].after : s.start), child = cache.get(game[i].after);
    if (e && child) e.lines = settle(e.lines, game[i].lan, child.lines);
  }
  const linesAt = (f) => cache.get(f)?.lines ?? [];
  game.forEach((m, i) => {
    const after = linesAt(m.after), previous = i ? { ...game[i - 1], loss: s.ratings[i - 1].loss } : null;
    const before = linesAt(i ? game[i - 1].after : s.start); s.ratings[i] = { ...rate(game, i, before, after, previous), after, before };
  });
  const wins = [s.start, ...game.map((m) => m.after)].map((f) => { const c = new Chess(f), l = linesAt(f)[0]; if (c.isCheckmate()) return c.turn() === 'w' ? 0 : 100; if (!l) return 50; return c.turn() === 'w' ? winChance(l) : 100 - winChance(l); }); sharpness(wins).forEach((w, i) => { s.ratings[i].weight = w; });
  drawMoves(); bar.hidden = true; drawSummary(); render(false); document.body.dataset.reviewed = 'yes';
}
let source = null;
async function find() {
  const user = $('user').value.trim(), site = $('site').value; if (!user) return $('user').focus();
  const mine = source = gameSource(site, user); $('loadError').textContent = ''; $('more').hidden = true; $('games').replaceChildren(make('li', 'Fetching games', { className: 'muted' }));
  if (await more(mine, user, true)) { localStorage.user = user; localStorage.site = site; }
}
async function more(mine, user, first) {
  $('more').disabled = true;
  try {
    const list = await mine(); if (mine !== source) return false;
    if (first) $('games').replaceChildren();
    if (first && !list.length) $('games').append(make('li', 'This player has no standard games yet.', { className: 'muted' }));
    for (const g of list) {
      const li = make('li'), b = make('button', '', { type: 'button', onclick: () => start(g.pgn, user) }), who = make('span', '', { className: 'gwho' }), when = new Date(g.when);
      who.append(make('b', `vs ${g.foe}${g.foeRating ? ` (${g.foeRating})` : ''}`), make('small', `${g.speed} · ${when.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`));
      b.append(make('i', '', { className: `side ${g.color}`, title: `Played ${g.color}` }), who, make('em', { win: 'Won', loss: 'Lost', draw: 'Draw' }[g.result], { className: g.result })); li.append(b); $('games').append(li);
    }
    $('more').hidden = list.length < 20; $('more').onclick = () => more(mine, user, false); return list.length > 0;
  } catch (e) { if (mine === source) { if (first) $('games').replaceChildren(); $('loadError').textContent = e.message; } return false; } finally { $('more').disabled = false; }
}
function openLoader() { $('loader').showModal(); if (!$('user').value && localStorage.user) { $('user').value = localStorage.user; $('site').value = localStorage.site ?? 'chesscom'; find(); } }
const start = (pgn, me) => load(pgn, me).catch((e) => { $('loadError').textContent = `That game could not be read. ${e.message}`; if (!$('loader').open) $('loader').showModal(); });
$('find').onclick = find; $('user').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); find(); } };
$('usePgn').onclick = () => start($('pgn').value); $('site').onchange = () => { if ($('user').value.trim()) find(); };
$('flip').onclick = () => { board.flip(); if (mode === 'review') { names(); render(false); } else modes[mode].redraw(); }; $('backgame').onclick = () => go(s.at);
let timer = null;
// Plays on every 1.4 seconds, or once the cat has finished talking.
let movedAt = 0;
const autoplay = (on = !timer) => { clearInterval(timer); movedAt = performance.now(); timer = on ? setInterval(() => { const t = performance.now() - movedAt; if (t < 1400 || (voice.talking && t < 20000)) return; if (s.extra.length || s.at >= s.game.length) return autoplay(false); movedAt = performance.now(); go(s.at + 1); }, 100) : null; $('play').classList.toggle('on', !!timer); $('play').setAttribute('aria-label', timer ? 'Pause' : 'Play'); };
$('play').onclick = () => autoplay();
document.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { document.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-selected', x === b)); for (const t of ['overview', 'movelist']) $(t).hidden = t !== b.dataset.tab; followMove(); }; });
$('soundOn').checked = sound.on; $('soundOn').onchange = (e) => sound.toggle(e.target.checked); addEventListener('pointerdown', () => sound.wake(), { once: true });
const nav = { first: () => go(0), prev: back, next: () => { if (!s.extra.length) go(s.at + 1); }, last: () => go(s.game.length) };
document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = nav[b.dataset.go]; });
document.querySelectorAll('[data-step]').forEach((b) => { b.onclick = () => modes[mode].nav[b.dataset.step]?.(); });
addEventListener('keydown', (e) => { if (document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const a = { ArrowLeft: 'prev', ArrowRight: 'next', Home: 'first', End: 'last' }[e.key]; if (a) { e.preventDefault(); (mode === 'review' ? nav : modes[mode].nav)[a]?.(); } else if (e.key === ' ' && mode === 'review' && e.target.tagName !== 'BUTTON') { e.preventDefault(); autoplay(); } else if (e.key === 'f' && !e.metaKey && !e.ctrlKey) $('flip').click(); });
$('graph').parentElement.onclick = (e) => { const b = $('graph').getBoundingClientRect(); if (s.game.length) go(Math.round((e.clientX - b.left) / b.width * s.game.length)); };
for (const [kind, title] of [['small', 'Quick to load (13 MB)'], ['large', 'Bigger download (90 MB)']]) { const g = make('optgroup', '', { label: title }); g.append(...VOICES[kind].map(([v, n]) => make('option', n, { value: v }))); $('voicePick').append(g); }
$('voicePick').value = voice.voice; const hear = () => voice.say(s.game.length ? $('speech').textContent : say('test'));
$('voicePick').onchange = (e) => { voice.pickVoice(e.target.value); hear(); }; $('voiceOn').onchange = (e) => { voice.enable(e.target.checked); if (e.target.checked) hear(); };
// Board look and behaviour.
const THEMES = { green: ['#ebecd0', '#739552'], wood: ['#f0d9b5', '#b58863'], sea: ['#e4ebf0', '#6f93ad'], slate: ['#d9d9d6', '#8a8984'], plum: ['#efe6f2', '#94719f'], night: ['#b9b7b1', '#595752'] };
function applyLook() {
  const [l, d] = THEMES[localStorage.theme] ?? THEMES.green, ms = Number(localStorage.moveMs ?? 200), r = document.documentElement.style; r.setProperty('--light', l); r.setProperty('--dark', d); board.speed = ms; board.el.style.setProperty('--ms', `${ms}ms`);
  board.el.classList.toggle('nolabels', localStorage.labels === 'off'); board.el.classList.toggle('nodots', localStorage.dots === 'off'); document.querySelectorAll('#themes button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.t === (localStorage.theme ?? 'green')));
}
$('themes').append(...Object.entries(THEMES).map(([t, [l, d]]) => { const b = make('button', '', { type: 'button', title: t, onclick: () => { localStorage.theme = t; applyLook(); } }); b.dataset.t = t; b.setAttribute('aria-label', `${t} board`); b.style.background = `conic-gradient(${d} 25%,${l} 0 50%,${d} 0 75%,${l} 0)`; return b; }));
$('moveMs').value = localStorage.moveMs ?? '200'; $('moveMs').onchange = (e) => { localStorage.moveMs = e.target.value; applyLook(); };
for (const [id, key, on] of [['labelsOn', 'labels', true], ['dotsOn', 'dots', true], ['premovesOn', 'premoves', true], ['autoqueenOn', 'autoqueen', false]]) { $(id).checked = (localStorage[key] ?? (on ? 'on' : 'off')) === 'on'; $(id).onchange = (e) => { localStorage[key] = e.target.checked ? 'on' : 'off'; applyLook(); }; }
applyLook();
const copy = async (b, text) => { const was = b.textContent; try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { b.textContent = 'Copy failed'; } setTimeout(() => { b.textContent = was; }, 1200); };
$('copypgn').onclick = (e) => copy(e.currentTarget, s.pgn ?? ''); $('copyfen').onclick = (e) => copy(e.currentTarget, fen()); $('playhere').onclick = () => { const f = fen(); if (new Chess(f).isGameOver()) return; enter('play', false); modes.play.begin(undefined, { start: f, color: f.split(' ')[1] }); };
// Load early for people who use the voice, or as soon as someone opens Settings.
if (localStorage.voice === 'on') { $('voiceOn').checked = true; voice.on = true; voice.warm(); for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => voice.wake(), { once: true }); }
// On wide screens Settings opens beside the sidebar.
$('settings').addEventListener('beforetoggle', () => { const r = document.querySelector('.rail').getBoundingClientRect(); $('settings').style.inset = innerWidth > 900 ? `auto auto ${Math.max(12, innerHeight - r.bottom)}px ${r.right + 10}px` : ''; });
$('settings').addEventListener('toggle', (e) => { if (e.newState === 'open' && !VOICES.large.some(([v]) => v === voice.voice)) voice.warm(); });
fetch('cats/credits.json').then((r) => r.json()).then((list) => $('credits').replaceChildren(...list.map((c) => { const li = make('li'); li.append(make('a', c.title, { href: c.source, target: '_blank', rel: 'noopener' }), ` by ${c.author}, ${c.license}. ${c.changes}.`); return li; }))).catch(() => {});
friends = await fetch('data/friends.json').then((r) => r.json()).catch(() => ({}));
openings = await fetch('data/openings.json').then((r) => r.json()).catch(() => ({}));
let foe = null;
function enter(next, open = true) {
  if (!['review', 'play', 'puzzles', 'openings', 'train'].includes(next)) next = 'review'; autoplay(false); s.look?.abort(); voice.stop(); sound.stopClip(); modes[mode]?.leave?.(); endLearn(); demoTurn++; mode = next; history.replaceState(null, '', `#${next}`);
  document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-current', b.dataset.mode === next ? 'page' : 'false')); document.querySelectorAll('[data-pane]').forEach((n) => { n.hidden = n.dataset.pane !== next; });
  $('evalbar').classList.remove('off'); board.stamp(null); board.guide([]); $('nowopening').hidden = true; for (const id of ['retry', 'showbest', 'why', 'takeit', 'keepit', 'backgame']) $(id).hidden = true;
  if (next !== 'review') return modes[next].enter(); board.flip(!!s.me && s.headers.Black?.toLowerCase() === s.me.toLowerCase()); names(); render(false); if (open && !s.game.length) openLoader();
}
const ctx = (name) => ({ enter: (n, open) => enter(n, open), modes, showOpening, win: winChance, $, make, board, talk, sound, voice, moveSound, promote, players, showEval, hint, rate, openings: () => openings, active: () => mode === name, picture: (m) => pictures(m)[0], cached: (f) => cache.get(f)?.lines[0], look: (f, opts) => look(live, f, opts), foe: () => (foe ??= new Engine()), review: (pgn, me) => start(pgn, me),
  say: (r, m, n, ratings) => { talk(r.label, `${m.san} · ${r.label}`, lineFor(r, m, n, ratings), true); $('verdict').insertAdjacentHTML('afterbegin', icon(r.label)); $('verdict').style.setProperty('--tone', `var(--${r.label})`); } });
Object.assign(modes, { play: playMode(ctx('play')), puzzles: puzzleMode(ctx('puzzles')), openings: openingMode(ctx('openings')), train: trainMode(ctx('train')) });
document.querySelectorAll('[data-mode]').forEach((b) => { b.onclick = () => { if (b.dataset.mode !== mode) enter(b.dataset.mode); }; });
$('newgame').onclick = () => { if (mode !== 'review') enter('review', false); openLoader(); };
window.app = { s, cache, voice, board, sound, modes, enter, get mode() { return mode; } }; enter(location.hash.slice(1) || 'review');
