import { Chess } from '../vendor/chess.js';
import { Engine } from './engine.js';
import { rateMove, settle, gameAccuracy, winChance } from './review.js';
import { Board } from './board.js';
import { pieceSvg } from './pieces.js';
import { icon, LABELS } from './icons.js';
import { Cat, comment, toSan, pictures } from './host.js';
import { say } from './lines.js';
import { gameSource } from './games.js';
import { Sound, moveSound } from './sound.js';
import { findFriend, findEffect } from './friends.js';
import { Voice, VOICES } from './voice.js';
import { playMode } from './play.js';
import { puzzleMode } from './puzzles.js';
import { openingMode } from './openings.js';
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
  legal: (sq) => mode !== 'review' ? modes[mode].legal(sq) : new Chess(fen()).moves({ square: sq, verbose: true }).map((m) => m.to),
  onMove: async (from, to) => {
    if (mode !== 'review') return modes[mode].onMove(from, to);
    const c = new Chess(fen()), options = c.moves({ square: from, verbose: true }).filter((m) => m.to === to);
    const promotion = options.length > 1 ? await promote(c.turn()) : options[0].promotion;
    if (options.length > 1 && !promotion) return false;
    const m = c.move({ from, to, promotion });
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
function go(i) { s.at = Math.max(0, Math.min(s.game.length, i)); s.extra = []; s.extraRatings = []; render(true); }
function back() { if (s.extra.length) { s.extra.pop(); s.extraRatings.length = s.extra.length; render(true); } else go(s.at - 1); }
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
  s.look?.abort(); if (mode !== 'review') return; const ctl = s.look = new AbortController();
  const moves = path(), last = moves.at(-1), f = fen(), extra = s.extra.length > 0;
  const now = new Chess(f), mogged = effect === 'mogged' && now.isCheckmate(); sound.stopClip();
  board.set(now, last); if (aloud && last) { if (mogged) sound.clip('mogged.mp3'); else sound.play(moveSound(last)); }
  board.stamp(mogged ? now.findPiece({ type: 'k', color: now.turn() })[0] : null, 'MOGGED', !!aloud); $('evalbar').classList.toggle('flip', board.flipped);
  $('backgame').hidden = !extra; $('whatif').hidden = !extra; $('retry').hidden = $('showbest').hidden = true;
  $('whatif').textContent = extra ? `What if: ${s.extra.map((m) => m.san).join(' ')}` : '';
  $('opening').textContent = s.start === START ? moves.map((m) => openings[bookKey(m.after)]).filter(Boolean).at(-1) ?? '' : '';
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
    r = rate(moves, moves.length - 1, before, after, moves.at(-2)); r.after = after;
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
const lineFor = (r, move, n, ratings = []) => said.get(r) ?? said.set(r, comment({ move, rating: r, after: r.after, ply: n, earlier: [n - 3, n - 5, n - 7].map((i) => ratings[i]?.label) })).get(r);
function verdict(r, move, aloud) {
  board.mark(move, r.label, aloud); const badge = icon(r.label);
  if (!['best', 'great', 'brilliant', 'book', 'forced'].includes(r.label) && r.best !== move.lan) board.guide([hint(r.best)]);
  const mogged = !!board.stamped; if (aloud && !mogged && ['brilliant', 'tricky', 'great', 'blunder'].includes(r.label)) sound.play(r.label);
  const text = lineFor(r, move, path().length, [...s.ratings.slice(0, s.at), ...s.extraRatings]);
  talk(new Chess(move.after).isCheckmate() ? 'dance' : r.label, `${move.san} · ${r.label}`, text, aloud && !mogged); if (mogged) voice.stop();
  $('verdict').insertAdjacentHTML('afterbegin', badge); $('verdict').style.setProperty('--tone', `var(--${r.label})`);
  if (aloud && !s.extra.length && s.ratings[s.at]) voice.prepare(lineFor(s.ratings[s.at], s.game[s.at], s.at + 1, s.ratings));
  const bad = ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(r.label); $('retry').hidden = $('showbest').hidden = !bad;
  $('showbest').onclick = () => { board.set(new Chess(move.before)); board.mark(null); board.guide([hint(r.best)]); setTimeout(() => { if (fen() === move.after) { board.set(new Chess(move.after), move); board.mark(move, r.label, false); if (r.best !== move.lan) board.guide([hint(r.best)]); } }, 1800); };
  $('retry').onclick = () => { if (s.extra.length) { s.extra.pop(); s.extraRatings.length = s.extra.length; } else s.at--; render(false); talk('wet', 'Again, then.', say('retry'), true); };
}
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
  for (const p of ['Opening', 'Middlegame', 'Endgame']) if (s.game.some((m, i) => phase(m, i) === p)) row(p, pct(side('w', (m, i) => phase(m, i) === p)), pct(side('b', (m, i) => phase(m, i) === p)));
  for (const l of LABELS) { const [a, b] = ['w', 'b'].map((c) => side(c).filter((r) => r.label === l).length); if (a + b) { const td = row(l, a, b).firstChild; td.style.color = `var(--${l})`; td.insertAdjacentHTML('afterbegin', icon(l)); } }
  const key = s.ratings.map((r, i) => [r, i]).filter(([r]) => r && ['brilliant', 'tricky', 'great', 'miss', 'mistake', 'blunder'].includes(r.label)).sort((a, b) => (b[0].label === 'brilliant') - (a[0].label === 'brilliant') || b[0].loss - a[0].loss).slice(0, 6).sort((a, b) => a[1] - b[1]);
  const keys = make('div', '', { className: 'row' }); for (const [r, i] of key) { const b = make('button', s.game[i].san, { onclick: () => go(i + 1), title: r.label }); b.insertAdjacentHTML('afterbegin', icon(r.label)); keys.append(b); }
  $('summary').replaceChildren(t, ...(key.length ? [make('p', 'Key moments'), keys] : []));
}
const FULL = { p: 8, n: 2, b: 2, r: 2, q: 1 }, WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9 };
function player(el, color, chess, headers = s.headers) {
  const [n, e] = color === 'w' ? ['White', 'WhiteElo'] : ['Black', 'BlackElo'], name = headers[n] ?? n, foe = color === 'w' ? 'b' : 'w';
  const pieces = chess.board().flat().filter(Boolean), count = (c, t) => pieces.filter((p) => p.color === c && p.type === t).length;
  const total = (c) => Object.keys(WORTH).reduce((sum, t) => sum + WORTH[t] * count(c, t), 0), lead = total(color) - total(foe);
  const avatar = make('span', name[0].toUpperCase(), { className: `avatar ${color}` }), who = make('div', '', { className: 'who' }), taken = make('div', '', { className: 'taken' });
  who.append(make('b', name)); if (headers[e] && headers[e] !== '?') who.append(make('small', String(headers[e])));
  for (const t of 'pnbrq') { const k = Math.max(0, FULL[t] - count(foe, t)); if (k) taken.append(make('span', '', { innerHTML: pieceSvg(foe, t).repeat(k) })); }
  if (lead > 0) taken.append(make('small', `+${lead}`));
  el.replaceChildren(avatar, who, taken, make('span', chess.turn() === color && !chess.isGameOver() ? 'To move' : '', { className: 'turn' }));
}
const players = (c, h) => { player($('topPlayer'), board.flipped ? 'w' : 'b', c, h); player($('bottomPlayer'), board.flipped ? 'b' : 'w', c, h); };
const names = () => { if (mode === 'review') players(new Chess(fen()), s.headers); };
async function load(pgn, me) {
  friend = await findFriend(me, friends);
  const c = new Chess(); c.loadPgn(pgn); const game = c.history({ verbose: true }); if (!game.length) throw new Error('There are no moves in that PGN.');
  effect = await findEffect([c.getHeaders().White, c.getHeaders().Black], friends); if (effect === 'mogged') sound.preload('mogged.mp3');
  const run = ++s.run; Object.assign(s, { me, game, ratings: [], headers: c.getHeaders(), at: 0, extra: [], extraRatings: [], start: game[0].before }); cache.clear();
  if (mode !== 'review') await enter('review', false);
  board.flip(!!me && s.headers.Black?.toLowerCase() === me.toLowerCase()); names(); $('loader').close(); $('summary').replaceChildren(make('p', 'Reviewing every move', { className: 'empty' })); drawMoves(); render(false);
  const bar = $('progress'); bar.hidden = false; bar.value = 0; const opts = { depth: 14, multipv: 2 };
  let before = await look(reviewer, s.start, opts);
  for (let i = 0; i < game.length; i++) {
    const after = await look(reviewer, game[i].after, opts); if (run !== s.run) return;
    const previous = i ? { ...game[i - 1], loss: s.ratings[i - 1].loss } : null;
    s.ratings[i] = { ...rate(game, i, before, after, previous), after }; before = after; bar.value = (i + 1) / game.length; drawMoves(); drawGraph();
  }
  for (let i = game.length - 1; i >= 0; i--) {
    const e = cache.get(i ? game[i - 1].after : s.start), child = cache.get(game[i].after);
    if (e && child) e.lines = settle(e.lines, game[i].lan, child.lines);
  }
  const linesAt = (f) => cache.get(f)?.lines ?? [];
  game.forEach((m, i) => {
    const after = linesAt(m.after), previous = i ? { ...game[i - 1], loss: s.ratings[i - 1].loss } : null;
    s.ratings[i] = { ...rate(game, i, linesAt(i ? game[i - 1].after : s.start), after, previous), after };
  });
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
  if (!['review', 'play', 'puzzles', 'openings'].includes(next)) next = 'review'; autoplay(false); s.look?.abort(); voice.stop(); sound.stopClip(); modes[mode]?.leave?.(); mode = next; history.replaceState(null, '', `#${next}`);
  document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-current', b.dataset.mode === next ? 'page' : 'false')); document.querySelectorAll('[data-pane]').forEach((n) => { n.hidden = n.dataset.pane !== next; });
  $('evalbar').classList.remove('off'); board.stamp(null); board.guide([]); for (const id of ['retry', 'showbest', 'backgame']) $(id).hidden = true;
  if (next !== 'review') return modes[next].enter(); board.flip(!!s.me && s.headers.Black?.toLowerCase() === s.me.toLowerCase()); names(); render(false); if (open && !s.game.length) openLoader();
}
const ctx = (name) => ({ $, make, board, talk, sound, voice, moveSound, promote, players, showEval, hint, rate, openings: () => openings, active: () => mode === name, picture: (m) => pictures(m)[0], cached: (f) => cache.get(f)?.lines[0], look: (f, opts) => look(live, f, opts), foe: () => (foe ??= new Engine()), review: (pgn, me) => start(pgn, me),
  say: (r, m, n, ratings) => { talk(r.label, `${m.san} · ${r.label}`, lineFor(r, m, n, ratings), true); $('verdict').insertAdjacentHTML('afterbegin', icon(r.label)); $('verdict').style.setProperty('--tone', `var(--${r.label})`); } });
Object.assign(modes, { play: playMode(ctx('play')), puzzles: puzzleMode(ctx('puzzles')), openings: openingMode(ctx('openings')) });
document.querySelectorAll('[data-mode]').forEach((b) => { b.onclick = () => { if (b.dataset.mode !== mode) enter(b.dataset.mode); }; });
$('newgame').onclick = () => { if (mode !== 'review') enter('review', false); openLoader(); };
window.app = { s, cache, voice, board, sound, modes, enter, get mode() { return mode; } }; enter(location.hash.slice(1) || 'review');
