// Play against bots: pick a side and a clock, line moves up, and take as much help as you like.
import { Chess } from '../vendor/chess.js';
import { icon } from './icons.js';
import { pieceSvg } from './pieces.js';
import { choose, bookMove, thinkTime, sight } from './brain.js';
import { pass, possible, threat, play as tryMove } from './tactics.js';
import { whyBest } from './host.js';
import { BOT_LINES, CHAT, fresh, say, coach as tip } from './lines.js';
const START = new Chess().fen();
// style: how many hundredths of a pawn a bot will bend its judgement for attacks, trades, queen trips and pawn pushes.
export const BOTS = [
  ['noodle', 'Noodle', 250, 'blunder', /Wayward|Bongcloud|Ware/, { queen: 34, pawns: 14 }], ['biscuit', 'Biscuit', 400, 'good', /Italian|Four Knights/, { trade: 26 }], ['pickle', 'Pickle', 600, 'mistake', /Grob|Polish|Halloween|Barnes/, { attack: 24, pawns: 14 }],
  ['mochi', 'Mochi', 800, 'excellent', /London|Italian/, {}], ['socks', 'Socks', 1000, 'inaccuracy', /Vienna|Scotch|Philidor/, { queen: 18, attack: 12 }], ['waffles', 'Waffles', 1200, 'miss', /Scandinavian|Scotch|Ponziani/, { trade: 34 }],
  ['duchess', 'Duchess', 1400, 'great', /Queen's Gambit|London|Caro-Kann/, {}], ['professor', 'Professor Paws', 1600, 'book', /Ruy Lopez|Queen's Gambit Declined|Nimzo-Indian/, {}], ['midnight', 'Midnight', 1800, 'forced', /English|King's Indian|R.ti/, { trade: -14 }],
  ['pounce', 'Sir Pounce', 2000, 'best', /King's Gambit|Dragon|Evans|Danish/, { attack: 44, trade: -20 }], ['countess', 'The Countess', 2300, 'brilliant', /Catalan|Slav|Najdorf/, {}], ['catastrophe', 'Catastrophe', 3190, 'idle', null, {}],
].map(([id, name, elo, mood, likes, style]) => ({ id, name, elo, mood, likes, style, line: BOT_LINES[id][0] }));
const GROUPS = [['Kittens', 0, 700], ['House cats', 700, 1300], ['Alley cats', 1300, 1900], ['Big cats', 1900, 4000]];
export const TIMES = [['none', 'No clock', 0, 0], ['1', '1 min', 60, 0], ['3+2', '3 min + 2 sec', 180, 2], ['5', '5 min', 300, 0], ['10', '10 min', 600, 0], ['15+10', '15 min + 10 sec', 900, 10]];
export const crownsFor = ({ helped, used }) => (used > 3 ? 1 : used > 0 || helped ? 2 : 3);
export const clockText = (ms) => { const s = Math.max(0, ms) / 1000; return s < 20 ? s.toFixed(1).padStart(4, '0').replace(/^/, '0:') : `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), read = (k, d) => { try { return JSON.parse(localStorage[k]) ?? d; } catch { return d; } };
export function playMode(x) {
  const { $, make, board, talk, sound, voice } = x, g = { c: null, moves: [], ratings: [], at: 0, run: 0, over: false, busy: false, start: START };
  const flag = (k, d) => (localStorage[k] ?? d) === 'on'; let side = localStorage.side ?? 'w', time = localStorage.time ?? 'none', lines = null;
  const help = { coach: flag('coach', 'on'), instant: flag('instant', 'off'), evals: flag('evals', 'off'), threats: flag('threats', 'off') };
  const own = { id: 'custom', name: 'Your own cat', mood: 'wet', style: {}, likes: null, get elo() { return Number(localStorage.ownElo ?? 1100); }, line: "Build me. I'll be as good or as bad as you like." }, shadow = { id: 'shadow', name: 'Shadow', mood: 'tricky', style: {}, likes: null, get elo() { return Number(localStorage.shadowElo ?? 800); }, line: "I'll be exactly as good as you are." };
  const everyone = [...BOTS, shadow, own]; let chosen = everyone.find((b) => b.id === localStorage.bot) ?? BOTS[3];
  const fen = () => g.moves[g.at - 1]?.after ?? g.start, live = () => g.c && !g.over && g.at === g.moves.length, mine = () => live() && !g.busy && g.c.turn() === g.color, crowns = () => read('crowns', Object.fromEntries(read('beaten', []).map((id) => [id, 1])));
  const helped = () => Object.values(help).some(Boolean);
  function headers() { const me = { name: 'You' }, bot = g.bot ? { name: g.bot.name, elo: g.elo } : { name: chosen.name, elo: chosen.elo }, [w, b] = (g.c ? g.color : side === 'b' ? 'b' : 'w') === 'w' ? [me, bot] : [bot, me]; return { White: w.name, Black: b.name, WhiteElo: w.elo, BlackElo: b.elo, clock: g.c && g.clock ? { w: clockText(g.clock.w), b: clockText(g.clock.b) } : null, faces: { [g.c && g.color === 'b' || !g.c && side === 'b' ? 'w' : 'b']: x.picture((g.bot ?? chosen).mood) }, chat: g.chat }; }
  function draw(sounded) {
    const c = new Chess(fen()), last = g.moves[g.at - 1]; board.set(c, last); if (sounded && last) { const k = x.moveSound(last); sound.play(k === 'move' && last.color !== g.color ? 'reply' : k, board.travel * .55); } board.stamp(null); x.players(c, headers());
    const show = help.instant || g.flagged === g.at; board.mark(last, show ? g.ratings[g.at - 1]?.label : undefined, sounded); const bar = help.evals || help.instant; $('evalbar').classList.toggle('flip', board.flipped); $('evalbar').classList.toggle('off', !(bar && g.c)); if (bar && g.c) x.showEval(x.cached(fen()), fen());
    $('playsetup').hidden = !!g.c; $('playstart').hidden = !!g.c; $('playgame').hidden = !g.c; x.showOpening(g.c && g.start === START ? g.moves.slice(0, g.at) : []); if (!g.c) return;
    $('takeback').disabled = g.over || (g.busy && !g.pause) || g.moves.length < (g.moves[0]?.color === g.color ? 1 : 2); $('resign').hidden = g.over; $('playreview').hidden = !g.over || !g.moves.length; $('playagain').hidden = $('rematch').hidden = !g.over; $('coachhint').hidden = !mine();
    const off = g.start.split(' ')[1] === 'b' ? 1 : 0, no = Number(g.start.split(' ')[5]) || 1, cells = off && g.moves.length ? [make('span', `${no}.`), make('span', '…')] : [];
    g.moves.forEach((m, i) => { if ((i + off) % 2 === 0) cells.push(make('span', `${no + Math.floor((i + off) / 2)}.`)); const b = make('button', '', { onclick: () => step(i + 1), className: i + 1 === g.at ? 'on' : '' }), r = (help.instant || g.over) && g.ratings[i]; if (r) { b.innerHTML = icon(r.label); b.title = r.label; } b.append(m.san); cells.push(b); });
    $('playmoves').replaceChildren(...cells); const box = $('playmoves').parentElement; if (g.at === g.moves.length) box.scrollTop = box.scrollHeight;
  }
  const ask = (on) => { $('takeit').hidden = $('keepit').hidden = !on; };
  // Bot chat shows beside its name. It's spoken only when the coach is off, so they never talk over each other.
  function chat(kind, odds = 1) { const list = CHAT[g.bot?.id]?.[kind]; if (!list || Math.random() > odds || (odds < 1 && g.moves.length - (g.spoke ?? -9) < 5)) return; g.spoke = g.moves.length; g.chat = fresh(list); x.players(new Chess(fen()), headers()); if (!help.coach && !help.instant) { voice.say(g.chat); } clearTimeout(g.chatOff); g.chatOff = setTimeout(() => { g.chat = null; if (x.active()) x.players(new Chess(fen()), headers()); }, 6500); }
  async function judge(run) {
    const i = g.moves.length - 1, m = g.moves[i], opts = { depth: 12, multipv: 2 }, before = await x.look(m.before, opts), after = await x.look(m.after, opts); if (run !== g.run || !before || !after) return null;
    return g.ratings[i] = { ...x.rate(g.moves, i, before, after, i ? { ...g.moves[i - 1], loss: g.ratings[i - 1]?.loss ?? 0 } : null), after, before };
  }
  function showRating(r, m) { draw(false); if (['brilliant', 'tricky', 'great', 'blunder'].includes(r.label)) sound.play(r.label); board.mark(m, r.label, true); }
  // --- clock
  let ticking = null, warned = false;
  function tick() {
    if (!g.clock || g.over || g.pause || !g.moves.length) { g.beat = performance.now(); return; } const t = performance.now(), c = g.c.turn(); g.clock[c] -= t - g.beat; g.beat = t;
    const n = document.querySelector(`.clock[data-c="${c}"]`); if (n) { n.textContent = clockText(g.clock[c]); n.classList.toggle('low', g.clock[c] < 20000); } if (c === g.color && g.clock[c] < 15000 && !warned) { warned = true; sound.play('low'); }
    if (g.clock[c] <= 0) { g.clock[c] = 0; g.run++; const bare = g.c.board().flat().filter((p) => p && p.color !== c).length === 1; bare ? finish('drawn', 'Out of time, but there was nothing left to win with') : finish(c === g.color ? 'lose' : 'win', c === g.color ? 'You ran out of time' : `${g.bot.name} ran out of time`); }
  }
  // --- end of the game
  function finish(kind, why) {
    g.over = true; g.busy = false; clearInterval(ticking); board.cancel(); release(false, true); const won = kind === 'win', draw2 = kind === 'drawn', mood = won ? 'dance' : draw2 ? 'good' : 'wet'; g.chat = null;
    if (g.bot.id === 'shadow') localStorage.shadowElo = Math.round(Math.max(250, Math.min(2300, g.elo + (won ? 60 : draw2 ? 0 : -60)))); let n = 0; if (won && !g.goal) { n = crownsFor({ helped: g.helped, used: g.used }); const all = crowns(); all[g.bot.id] = Math.max(all[g.bot.id] ?? 0, n); localStorage.crowns = JSON.stringify(all); }
    draw(false); const line = say(kind); talk(mood, won ? 'You won' : draw2 ? 'A draw' : 'You lost', line, true); if (!help.coach || !g.goal) chat(won ? 'beat' : draw2 ? 'checked' : 'won'); const done = g.goal ? g.goal(kind) : null;
    $('overtitle').textContent = done?.title ?? (won ? 'You won!' : draw2 ? 'Draw' : `${g.bot.name} won`); $('overwhy').textContent = done?.text ?? why; $('overface').src = x.picture(done ? (done.ok ? 'dance' : 'wet') : g.bot.mood); $('overcrowns').innerHTML = won && !g.goal ? '♛'.repeat(n) + `<i>${'♛'.repeat(3 - n)}</i>` : ''; $('overcrowns').title = `${n} of 3 crowns. Play without help to earn all three.`;
    const run = g.run; setTimeout(() => { if (x.active() && g.over && run === g.run && !document.querySelector('dialog[open]')) $('over').showModal(); }, 900);
  }
  function ended() {
    if (!g.c.isGameOver()) return false; if (g.c.isCheckmate()) { const win = g.c.turn() !== g.color; finish(win ? 'win' : 'lose', 'By checkmate'); return true; }
    finish('drawn', g.c.isStalemate() ? 'By stalemate' : g.c.isThreefoldRepetition() ? 'The same position came up three times' : g.c.isInsufficientMaterial() ? 'Not enough pieces left to win' : 'Fifty moves without progress'); return true;
  }
  // --- the coach. It speaks when there's something new, and stays quiet otherwise.
  async function advise(run, title) {
    g.hintStep = 0; const quiet = () => { if (mine() && title) talk('idle', title, '', false); }; if (!help.coach && !help.threats) return quiet();
    const passed = pass(fen())?.fen(), best = await x.look(fen(), { depth: 12, multipv: 2 }), danger = passed ? await x.look(passed, { depth: 10, multipv: 1 }) : null; if (run !== g.run || !mine() || !x.active()) return;
    const t = threat(fen(), danger?.[0]); if (help.threats && t) board.guide(t.show.map(([from, to]) => ({ from, to, color: 'var(--blunder)' }))); if (!help.coach) return quiet();
    const why = whyBest(fen(), best?.[0]), big = why?.key && ['checkmate', 'mating', 'fork', 'skewer', 'pin', 'discovered', 'discoveredCheck', 'free', 'trap', 'mateThreat', 'goodTrade'].includes(why.key) && (best[0].mate > 0 || (best[1] && x.win(best[0]) - x.win(best[1]) >= 6)), turn = g.moves.length, id = t && `${t.key}${t.v.sq ?? t.v.m}`;
    let text = ''; if (t && id !== g.lastThreat) text = tip(t.key, t.v); g.lastThreat = id;
    if (big && why.key !== g.lastNudge) { text += ` ${tip(`n_${why.key}`, why.v)}`; g.lastNudge = why.key; g.lastQuiet = turn; } else if (!text && turn - (g.lastQuiet ?? -6) >= 8) { const k = why?.key && why.key !== g.lastNudge && ['castle', 'develop', 'centre', 'openFile', 'kingActive', 'passed', 'save'].includes(why.key) ? why.key : 'quiet'; text = tip(`n_${k}`); g.lastNudge = k; g.lastQuiet = turn; }
    if (text) talk(t && !big ? 'inaccuracy' : 'idle', title ?? 'Your move', text.trim(), true); else quiet();
  }
  // Hints come in steps: the idea, then the piece, then the move.
  async function hint() {
    if (!mine()) return; const run = g.run, l = (await x.look(fen(), { depth: 12, multipv: 2 }))?.[0]; if (!l || run !== g.run || !mine()) return; const why = whyBest(fen(), l), m = why.move, stage = g.hintStep = (g.hintStep ?? 0) + 1; if (stage === 1) g.used++;
    if (stage === 1) talk('tricky', 'A hint', tip(`n_${why.key && why.key !== 'wins' ? why.key : 'quiet'}`, why.v), true); else if (stage === 2) { talk('tricky', 'Another hint', tip('piece', { p: { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }[m.piece], sq: m.from }), true); board.drawn.set(m.from, { color: 'var(--best)' }); board.draw(); }
    else { talk('best', 'The move', tip('show', { m: m.san }), true); board.guide([x.hint(l.pv[0])]); } $('coachhint').textContent = ['Hint', 'Which piece?', 'Show the move', 'Hint'][Math.min(3, stage)];
  }
  function release(back, silent) { ask(false); const p = g.pause; g.pause = null; if (p && !silent) p(back); else p?.(null); }
  // --- turns
  async function botTurn(run) {
    g.busy = true; draw(false); const f = g.c.fen(), started = performance.now(), ply = g.moves.length, last = g.moves.at(-1), foe = x.foe(); let u = null, seen = null;
    if (g.start === START && g.bot.id !== 'catastrophe') { lines ??= await fetch('data/lines.json').then((r) => r.json()).catch(() => []); const san = bookMove(lines, g.moves.map((m) => m.san), { elo: g.elo, likes: g.bot.likes }); if (san) u = g.c.moves({ verbose: true }).find((m) => m.san === san)?.lan; }
    if (!u) { if (g.elo >= 3000) u = await foe.choose(f, 3190, g.clock ? Math.min(900, g.clock[g.c.turn()] / 40) : 900); else { const s = sight(g.elo); seen = await foe.analyse(f, { depth: s.depth, multipv: s.width }) ?? []; u = choose({ fen: f, lines: seen, elo: g.elo, style: g.bot.style, last, ply }); } }
    if (run !== g.run || g.over) return; const m0 = tryMove(f, u), left = g.clock ? g.clock[g.c.turn()] / 1000 : Infinity, pause = thinkTime({ ply, last, move: m0, lines: seen, elo: g.elo, left, bonus: g.inc }) * 1000; await wait(Math.max(0, pause - (performance.now() - started))); if (run !== g.run || g.over) return;
    tick(); const m = g.c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); if (g.clock) g.clock[m.color] += g.inc * 1000; g.moves.push(m); g.at = g.moves.length; g.busy = false; g.flagged = 0; if (x.active()) draw(true); if (ended()) return;
    if (seen?.[0]) { const v = seen[0].mate === undefined ? seen[0].cp : Math.sign(seen[0].mate) * 900; if (g.bot.id === 'shadow' && Math.abs(v) > 220) g.elo = Math.max(250, Math.min(2300, g.elo - Math.sign(v) * 45)); if (m.san.endsWith('+')) chat('check', .5); else if (m.captured && m.captured !== 'p') chat('took', .6); else if (last?.captured && last.captured !== 'p') chat('lost', .6); else if (last?.san.endsWith('+')) chat('checked', .5); else if (v > 350) chat('ahead', .2); else if (v < -350) chat('behind', .25); }
    if (board.queue.length) { const q = board.take(), ok = g.c.moves({ square: q.from, verbose: true }).find((o) => o.to === q.to); if (ok) { await wait(110); if (run === g.run && !g.over) return perform(q.from, q.to, ok.promotion ? 'q' : undefined); return; } board.cancel(); board.refresh(); sound.play('no'); }
    $('coachhint').textContent = 'Hint'; if (help.instant) { const r = await judge(run); if (r && x.active()) showRating(r, m); } else if (help.evals) { await x.look(fen(), { depth: 12, multipv: 2 }); if (run === g.run && x.active()) x.showEval(x.cached(fen()), fen()); } if (run === g.run) await advise(run, `${g.bot.name} played ${m.san}`);
  }
  async function perform(from, to, promotion) {
    tick(); const run = ++g.run, m = g.c.move({ from, to, promotion }); if (g.clock) g.clock[m.color] += g.inc * 1000; g.moves.push(m); g.at = g.moves.length; g.busy = true; g.flagged = 0; voice.skip(); draw(true); if (ended()) return;
    if (help.coach || help.instant) {
      const r = await judge(run); if (run !== g.run) return; const slip = r && help.coach && ['mistake', 'miss', 'blunder'].includes(r.label), praise = r && help.coach && ['brilliant', 'great'].includes(r.label);
      if (r && x.active() && (help.instant || slip || praise)) { g.flagged = g.at; showRating(r, m); x.say(r, m, g.moves.length, g.ratings); }
      if (slip && !board.queue.length && x.active()) { const back = await new Promise((res) => { g.pause = res; ask(true); $('takeback').disabled = false; }); if (back || run !== g.run) return; } else if (help.instant) await wait(500);
    }
    if (run === g.run) botTurn(run);
  }
  function takeBack() {
    if (!g.moves.length || g.over) return; const paused = !!g.pause, n = paused || g.c.turn() !== g.color ? 1 : 2; g.run++; release(true); board.queue = []; for (let i = 0; i < n && g.moves.length; i++) { g.c.undo(); g.moves.pop(); g.ratings.length = g.moves.length; } g.at = g.moves.length; g.busy = false; g.used++; g.flagged = 0; g.hintStep = 0; g.lastThreat = null; draw(false); talk('wet', 'Taken back', say('undo'), true); if (g.c.turn() !== g.color) botTurn(g.run);
  }
  function begin(bot = chosen, { start = START, color = null, goal = null, title = null, clock = true } = {}) {
    const c = color ?? (side === 'r' ? (Math.random() < .5 ? 'w' : 'b') : side), [, , secs, inc] = TIMES.find((t) => t[0] === time) ?? TIMES[0]; release(false, true); $('over').close?.(); board.queue = []; warned = false; clearInterval(ticking);
    Object.assign(g, { c: new Chess(start), start, bot, elo: bot.elo, color: c, moves: [], ratings: [], at: 0, over: false, busy: false, used: 0, helped: helped(), goal, chat: null, spoke: -9, lastThreat: null, lastNudge: null, lastQuiet: undefined, hintStep: 0, flagged: 0, inc, clock: secs && clock ? { w: secs * 1000, b: secs * 1000 } : null, beat: performance.now(), again: [bot, { start, color: goal ? color : null, goal, title, clock }] }); const run = ++g.run;
    if (g.clock) ticking = setInterval(tick, 100); board.flip(c === 'b'); draw(false); sound.play('start'); $('coachhint').textContent = 'Hint'; $('botname').textContent = title ?? `${bot.name}, about ${bot.elo}`; talk(bot.mood, title ?? bot.name, title ? say('yourMove') : BOT_LINES[bot.id] ? fresh(BOT_LINES[bot.id]) : bot.line, !title); if (g.c.turn() !== c) botTurn(run); else if (start !== START) advise(run, title ?? bot.name);
  }
  function setup() { g.run++; voice.skip(); release(false, true); clearInterval(ticking); $('over').close?.(); board.queue = []; Object.assign(g, { c: null, bot: null, moves: [], ratings: [], at: 0, over: false, busy: false, clock: null, chat: null, start: START, goal: null }); list(); pick(chosen, false); talk('idle', 'Play a bot', say('pickBot'), false); }
  function pick(bot, aloud = true) { chosen = bot; localStorage.bot = bot.id; board.flip(side === 'b'); draw(false); $('botface').src = x.picture(bot.mood); $('botpick').textContent = bot.name; $('botelo').textContent = bot.id === 'shadow' ? `Matches you, now about ${bot.elo}` : `About ${bot.elo}`; $('botline').textContent = bot.line; $('ownbox').hidden = bot.id !== 'custom'; $('ownelo').value = own.elo; document.querySelectorAll('#bots [data-bot]').forEach((n) => n.setAttribute('aria-pressed', n.dataset.bot === bot.id)); if (aloud) { talk(bot.mood, bot.name, BOT_LINES[bot.id] ? fresh(BOT_LINES[bot.id]) : bot.line, true); $('playsetup').scrollTop = 0; } }
  function list() {
    const won = crowns(), tile = (b) => { const n = make('button', '', { onclick: () => pick(b), title: b.name }); n.dataset.bot = b.id; n.append(make('img', '', { src: x.picture(b.mood), alt: '' }), make('b', b.name), make('small', b.id === 'shadow' ? 'Adapts' : b.id === 'custom' ? 'You choose' : String(b.elo))); if (won[b.id]) n.append(make('em', '♛'.repeat(won[b.id]), { title: `${won[b.id]} of 3 crowns` })); return n; };
    $('bots').replaceChildren(...GROUPS.flatMap(([name, lo, hi]) => { const d = make('div', '', { className: 'botgrid' }); d.append(...BOTS.filter((b) => b.elo >= lo && b.elo < hi).map(tile)); return [make('p', name, { className: 'cap' }), d]; }), make('p', 'Special', { className: 'cap' }), (() => { const d = make('div', '', { className: 'botgrid' }); d.append(tile(shadow), tile(own)); return d; })());
  }
  document.querySelectorAll('[data-side]').forEach((b) => { b.innerHTML = b.dataset.side === 'r' ? `<span class="half">${pieceSvg('w', 'k')}${pieceSvg('b', 'k')}</span>` : pieceSvg(b.dataset.side, 'k'); b.setAttribute('aria-pressed', b.dataset.side === side); b.onclick = () => { side = localStorage.side = b.dataset.side; document.querySelectorAll('[data-side]').forEach((o) => o.setAttribute('aria-pressed', o === b)); board.flip(side === 'b'); draw(false); }; });
  $('playtime').append(...TIMES.map(([v, n]) => make('option', n, { value: v }))); $('playtime').value = time; $('playtime').onchange = (e) => { time = localStorage.time = e.target.value; };
  $('ownelo').oninput = (e) => { localStorage.ownElo = e.target.value; $('botelo').textContent = `About ${own.elo}`; draw(false); };
  for (const [id, k] of [['coachOn', 'coach'], ['instantOn', 'instant'], ['evalsOn', 'evals'], ['threatsOn', 'threats']]) { $(id).checked = help[k]; $(id).onchange = async (e) => { help[k] = e.target.checked; localStorage[k] = help[k] ? 'on' : 'off'; if (help[k] && g.c && !g.over) g.helped = true; board.guide([]); draw(false); if (!help[k] || !mine()) { if (!help[k] && k === 'coach') release(false); return; } if (k === 'coach' || k === 'threats') { g.lastThreat = null; g.lastNudge = null; advise(g.run); } else if (g.moves.length && k === 'instant') { if (await judge(g.run)) draw(false); } else { await x.look(fen(), { depth: 12, multipv: 2 }); draw(false); } }; }
  $('playgo').onclick = () => { const text = $('playfen').value.trim(); let start = START; if (text) { try { start = new Chess(text).fen(); if (new Chess(start).isGameOver() || !possible(start)) throw new Error('over'); } catch { $('fenerror').textContent = "That position doesn't work. Paste a full FEN, or clear the box."; return; } } $('fenerror').textContent = ''; begin(chosen, { start }); };
  $('coachhint').onclick = hint; $('takeback').onclick = takeBack; $('takeit').onclick = takeBack; $('keepit').onclick = () => { release(false); talk('idle', 'Your game', '', false); }; $('resign').onclick = () => { g.run++; release(false, true); finish('resign', 'You resigned'); };
  const rematch = () => begin(...g.again), review = () => { $('over').close(); const h = headers(); for (const k of ['White', 'Black', 'WhiteElo', 'BlackElo']) if (h[k]) g.c.setHeader(k, String(h[k])); x.review(g.c.pgn(), 'You'); };
  $('playagain').onclick = $('overnew').onclick = () => { const goal = g.goal; setup(); if (goal) x.enter('train'); }; $('rematch').onclick = $('overagain').onclick = rematch; $('playreview').onclick = $('overreview').onclick = review;
  const step = (i) => { if (!g.c) return; board.queue = []; g.at = Math.max(0, Math.min(g.moves.length, i)); draw(false); };
  return {
    legal: (sq) => (mine() ? g.c.moves({ square: sq, verbose: true }).map((m) => m.to) : []),
    waiting: () => (live() && !g.pause && localStorage.premoves !== 'off' && (g.busy || g.c.turn() !== g.color) ? g.color : null),
    async onMove(from, to) { const opts = g.c.moves({ square: from, verbose: true }).filter((m) => m.to === to), promotion = opts.length > 1 ? (localStorage.autoqueen === 'on' ? 'q' : await x.promote(g.c.turn())) : opts[0].promotion; if ((opts.length > 1 && !promotion) || !mine()) return false; perform(from, to, promotion); return true; },
    enter() { if (!g.c) setup(); else { board.flip(g.color === 'b'); draw(false); if (g.over) talk('idle', 'Game over', say('over'), false); else talk('idle', 'Your game', say(g.busy ? 'thinking' : 'yourMove'), false); } },
    leave() { board.queue = []; if (g.pause) release(false); }, begin, bots: BOTS, redraw: () => draw(false), nav: { first: () => step(0), prev: () => step(g.at - 1), next: () => step(g.at + 1), last: () => step(g.moves.length) }, state: g,
  };
}
