// Play against bots, with an optional coach and optional instant ratings.
import { Chess } from '../vendor/chess.js';
import { captureGain } from './review.js';
import { icon } from './icons.js';
export const BOTS = [
  ['noodle', 'Noodle', 250, 'blunder', 'I know how the horse moves. Mostly.'], ['biscuit', 'Biscuit', 400, 'good', 'I like the round ones best.'], ['pickle', 'Pickle', 600, 'mistake', 'I have a plan. It is a bad one.'],
  ['mochi', 'Mochi', 800, 'excellent', 'Please be gentle with my pawns.'], ['socks', 'Socks', 1000, 'inaccuracy', 'I have watched people play this.'], ['waffles', 'Waffles', 1200, 'miss', 'I will take anything you leave out.'],
  ['duchess', 'Duchess', 1400, 'great', 'Do sit up straight. We are beginning.'], ['professor', 'Professor Paws', 1600, 'book', 'I have read about you. It was brief.'], ['midnight', 'Midnight', 1800, 'forced', 'You will not hear me coming.'],
  ['pounce', 'Sir Pounce', 2000, 'best', 'I only ever attack.'], ['countess', 'The Countess', 2300, 'brilliant', 'How brave of you to come.'], ['catastrophe', 'Catastrophe', 3190, 'idle', 'I have already seen how this ends.'],
].map(([id, name, elo, mood, line]) => ({ id, name, elo, mood, line }));
export const LINES = ['Your move.', 'I am thinking. Hush.', 'Checkmate. You won. I am telling everyone.', 'Checkmate. You lost. We will not speak of it.', 'A draw. How polite.', 'You resigned. I would have, too.', 'Something of yours is in danger.', 'Look for a checkmate.', 'Pick someone to play. I will be judging you both.', 'Let us pretend that did not happen.',
  ...['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'].map((p) => `Look for a move with your ${p}.`), ...['pawn', 'knight', 'bishop', 'rook', 'queen'].map((p) => `Your ${p} is in danger.`)];
const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Below 1320 the engine can't aim lower, so weak bots pick loosely among good moves and sometimes just move something.
export function weakMove(lines, legal, elo, random = Math.random) {
  const slip = Math.max(0, Math.min(.5, (1300 - elo) / 2100)); if (!lines.length || random() < slip) return legal[Math.floor(random() * legal.length)];
  const heat = 25 + Math.max(0, 1320 - elo) * .22, score = (l) => (l.mate === undefined ? l.cp : l.mate > 0 ? 3000 : -3000), top = Math.max(...lines.map(score)), weight = lines.map((l) => Math.exp((score(l) - top) / heat));
  let r = random() * weight.reduce((a, b) => a + b, 0); for (let i = 0; i < lines.length; i++) if ((r -= weight[i]) <= 0) return lines[i].pv[0]; return lines[0].pv[0];
}
// The most valuable piece the other side could win right now, if any.
export function inDanger(chess) {
  if (chess.isCheck()) return null; const f = chess.fen().split(' '), me = f[1]; f[1] = me === 'w' ? 'b' : 'w'; f[3] = '-'; let c; try { c = new Chess(f.join(' ')); } catch { return null; }
  const worst = c.board().flat().filter((p) => p && p.color === me && p.type !== 'k').map((p) => [captureGain(c, p.square), p]).sort((a, b) => b[0] - a[0])[0]; return worst?.[0] >= 1 ? worst[1] : null;
}
export function playMode(x) {
  const { $, make, board, talk, sound, voice } = x, g = { c: null, moves: [], ratings: [], at: 0, run: 0, over: false, busy: false }; let color = 'w', coach = localStorage.coach !== 'off', instant = localStorage.instant === 'on';
  const fen = () => g.moves[g.at - 1]?.after ?? new Chess().fen(), live = () => g.c && !g.over && g.at === g.moves.length, mine = () => live() && !g.busy && g.c.turn() === g.color;
  const won = () => JSON.parse(localStorage.beaten ?? '[]');
  function headers() { const me = { name: 'You' }, bot = g.bot ? { name: g.bot.name, elo: g.bot.elo } : { name: 'Bot' }, [w, b] = (g.color ?? 'w') === 'w' ? [me, bot] : [bot, me]; return { White: w.name, Black: b.name, WhiteElo: w.elo, BlackElo: b.elo }; }
  function draw(sounded) {
    const c = new Chess(fen()), last = g.moves[g.at - 1]; board.set(c, last); if (sounded && last) sound.play(x.moveSound(last)); board.stamp(null); x.players(c, headers());
    board.mark(last, instant ? g.ratings[g.at - 1]?.label : undefined, sounded); $('evalbar').classList.toggle('flip', board.flipped); $('evalbar').classList.toggle('off', !(instant && g.c)); if (instant && g.c) x.showEval(x.cached(fen()), fen());
    $('playsetup').hidden = !!g.c; $('playgame').hidden = !g.c; if (!g.c) return;
    $('takeback').disabled = g.over || g.busy || g.moves.length < (g.color === 'w' ? 1 : 2); $('resign').hidden = g.over; $('playreview').hidden = !g.over || !g.moves.length; $('playagain').hidden = !g.over; $('coachhint').hidden = !coach || !mine();
    $('playmoves').replaceChildren(...g.moves.flatMap((m, i) => { const b = make('button', '', { onclick: () => { g.at = i + 1; draw(false); }, className: i + 1 === g.at ? 'on' : '' }), r = instant && g.ratings[i]; if (r) { b.innerHTML = icon(r.label); b.title = r.label; } b.append(m.san); return i % 2 ? [b] : [make('span', `${i / 2 + 1}.`), b]; }));
    const box = $('playmoves').parentElement; if (g.at === g.moves.length) box.scrollTop = box.scrollHeight;
  }
  async function judge(run) {
    const i = g.moves.length - 1, m = g.moves[i], opts = { depth: 12, multipv: 2 }, before = await x.look(m.before, opts), after = await x.look(m.after, opts); if (run !== g.run || !before || !after || !instant) return;
    const r = g.ratings[i] = { ...x.rate(g.moves, i, before, after, i ? { ...g.moves[i - 1], loss: g.ratings[i - 1]?.loss ?? 0 } : null), after }; if (g.at !== i + 1 || !x.active()) return r; draw(false);
    if (['brilliant', 'tricky', 'great', 'blunder'].includes(r.label)) sound.play(r.label); board.mark(m, r.label, true); return r;
  }
  function finish(text, mood) { g.over = true; g.busy = false; draw(false); talk(mood, 'Game over', text, true); }
  function ended() {
    if (!g.c.isGameOver()) return false;
    if (g.c.isCheckmate()) { const win = g.c.turn() !== g.color; if (win && !won().includes(g.bot.id)) localStorage.beaten = JSON.stringify([...won(), g.bot.id]); finish(LINES[win ? 2 : 3], win ? 'dance' : 'wet'); } else finish(LINES[4], 'good'); return true;
  }
  async function advise(run, title) {
    if (!coach || !mine()) { if (mine() && title && !instant) talk('idle', title, LINES[0], false); return; }
    const l = (await x.look(fen(), { depth: 12, multipv: 2 }))?.[0]; if (!l || run !== g.run || !mine() || !x.active()) return;
    const risk = inDanger(g.c), piece = g.c.get(l.pv[0].slice(0, 2)); g.hint = l.pv[0]; talk('idle', title ?? 'Your move', [risk && `Your ${NAME[risk.type]} is in danger.`, l.mate > 0 ? LINES[7] : `Look for a move with your ${NAME[piece.type]}.`].filter(Boolean).join(' '), true);
  }
  async function botTurn(run) {
    g.busy = true; draw(false); const f = g.c.fen(), legal = g.c.moves({ verbose: true }).map((m) => m.lan), started = performance.now(); let u;
    if (g.bot.elo >= 1320) u = await x.foe().choose(f, g.bot.elo); else u = weakMove(await x.foe().analyse(f, { depth: g.bot.elo < 700 ? 4 : 7, multipv: 8 }) ?? [], legal, g.bot.elo);
    await wait(Math.max(0, 550 - (performance.now() - started))); if (run !== g.run || g.over) return;
    const m = g.c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); g.moves.push(m); g.at = g.moves.length; g.busy = false; if (x.active()) draw(true);
    if (ended()) return; if (instant) await judge(run); if (run === g.run) await advise(run, `${g.bot.name} played ${m.san}`);
  }
  function begin(bot) {
    const c = color === 'r' ? (Math.random() < .5 ? 'w' : 'b') : color; Object.assign(g, { c: new Chess(), bot, color: c, moves: [], ratings: [], at: 0, over: false, busy: false, hint: null }); const run = ++g.run;
    board.flip(c === 'b'); draw(false); $('botname').textContent = `${bot.name}, about ${bot.elo}`; talk(bot.mood, bot.name, bot.line, true); if (c === 'b') botTurn(run);
  }
  function setup() { g.run++; voice.stop(); Object.assign(g, { c: null, moves: [], ratings: [], at: 0, over: false, busy: false }); board.flip(false); list(); draw(false); talk('idle', 'Play a bot', LINES[8], false); }
  function list() {
    $('bots').replaceChildren(...BOTS.map((b) => { const n = make('button', '', { onclick: () => begin(b) }), t = make('span', '', { className: 'gwho' }), img = make('img', '', { src: x.picture(b.mood), alt: '' }); t.append(make('b', b.name), make('small', b.line)); n.append(img, t, make('em', String(b.elo))); if (won().includes(b.id)) { n.classList.add('beaten'); n.title = 'You have beaten this one'; } return n; }));
  }
  document.querySelectorAll('[data-side]').forEach((b) => { b.onclick = () => { color = b.dataset.side; document.querySelectorAll('[data-side]').forEach((o) => o.setAttribute('aria-pressed', o === b)); }; });
  for (const [id, get, set] of [['coachOn', () => coach, (v) => { coach = v; localStorage.coach = v ? 'on' : 'off'; if (v) advise(g.run); }], ['instantOn', () => instant, (v) => { instant = v; localStorage.instant = v ? 'on' : 'off'; if (v && g.moves.length && !g.busy) judge(g.run); }]]) { $(id).checked = get(); $(id).onchange = (e) => { set(e.target.checked); board.guide([]); draw(false); }; }
  $('coachhint').onclick = async () => { const run = g.run, l = (await x.look(fen(), { depth: 12, multipv: 2 }))?.[0]; if (l && run === g.run && mine()) board.guide([x.hint(l.pv[0])]); };
  $('takeback').onclick = () => { const n = g.c.turn() === g.color ? 2 : 1; for (let i = 0; i < n && g.moves.length; i++) { g.c.undo(); g.moves.pop(); g.ratings.length = g.moves.length; } g.at = g.moves.length; g.run++; g.over = false; draw(false); talk('wet', 'Taken back', LINES[9], true); };
  $('resign').onclick = () => { g.run++; finish(LINES[5], 'wet'); }; $('playagain').onclick = setup;
  $('playreview').onclick = () => { const h = headers(); for (const k of ['White', 'Black', 'WhiteElo', 'BlackElo']) if (h[k]) g.c.setHeader(k, String(h[k])); x.review(g.c.pgn(), 'You'); };
  const step = (i) => { if (!g.c) return; g.at = Math.max(0, Math.min(g.moves.length, i)); draw(false); };
  return {
    legal: (sq) => (mine() ? g.c.moves({ square: sq, verbose: true }).map((m) => m.to) : []),
    async onMove(from, to) {
      const opts = g.c.moves({ square: from, verbose: true }).filter((m) => m.to === to), promotion = opts.length > 1 ? await x.promote(g.c.turn()) : opts[0].promotion; if (opts.length > 1 && !promotion) return false;
      const run = ++g.run, m = g.c.move({ from, to, promotion }); g.moves.push(m); g.at = g.moves.length; g.busy = true; voice.stop(); draw(true); if (ended()) return;
      if (instant) { const r = await judge(run); if (run !== g.run) return; if (r && x.active()) { x.say(r, m, g.moves.length); await wait(1100); } } if (run === g.run) botTurn(run);
    },
    enter() { if (!g.c) setup(); else { board.flip(g.color === 'b'); draw(false); if (g.over) talk('idle', 'Game over', 'Review it, or start another.', false); else talk('idle', 'Your game', g.busy ? LINES[1] : LINES[0], false); } }, redraw: () => draw(false), nav: { first: () => step(0), prev: () => step(g.at - 1), next: () => step(g.at + 1), last: () => step(g.moves.length) }, state: g,
  };
}
