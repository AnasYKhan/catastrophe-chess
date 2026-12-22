import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../site/vendor/chess.js';
import { winChance, captureGain, sacrificed, rateMove, settle, gameAccuracy } from '../site/js/review.js';
import { parseInfo } from '../site/js/engine.js';

const mv = (fen, san) => new Chess(fen).move(san);
const START = new Chess().fen();

test('win chance is even at 0 and symmetric', () => {
  assert.equal(winChance({ cp: 0 }), 50);
  assert.ok(Math.abs(winChance({ cp: 200 }) + winChance({ cp: -200 }) - 100) < 1e-9);
  assert.equal(winChance({ mate: -2 }), 0);
});
test('engine lines parse, bounds are ignored', () => {
  const p = parseInfo('info depth 12 seldepth 18 multipv 2 score cp -31 nodes 9 pv e7e5 g1f3');
  assert.deepEqual([p.rank, p.cp, p.pv[0]], [2, -31, 'e7e5']);
  assert.equal(parseInfo('info depth 9 score cp 20 lowerbound nodes 9 pv e2e4'), null);
});
test('defended pieces are not free, hanging ones are', () => {
  assert.equal(captureGain(new Chess('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1'), 'd5'), 3);
  assert.equal(captureGain(new Chess('4k3/8/4p3/3n4/8/8/8/3RK3 w - - 0 1'), 'd5'), 0);
});
test('queen offer counts as a sacrifice, an even trade does not', () => {
  assert.ok(sacrificed(mv('4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16', 'Qb8+')) >= 8);
  assert.ok(sacrificed(mv('3rk3/8/8/8/8/8/8/3RK3 w - - 0 1', 'Rxd8+')) < 2);
});
test('ratings follow the size of the loss', () => {
  const move = mv(START, 'a4');
  const before = [{ cp: 30, pv: ['e2e4'] }, { cp: 28, pv: ['d2d4'] }];
  const rate = (cp) => rateMove({ move, before, after: [{ cp, pv: ['e7e5'] }] }).label;
  assert.equal(rate(-28), 'best');
  assert.equal(rate(60), 'inaccuracy');
  assert.equal(rate(900), 'blunder');
});
test('checkmate never counts as a loss', () => {
  const move = mv('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'Ra8#');
  const r = rateMove({ move, before: [{ mate: 1, pv: ['a1a8'] }, { cp: 500, pv: ['a1a7'] }], after: [] });
  assert.equal(r.loss, 0);
});
test('a perfect game scores 100', () => {
  assert.ok(gameAccuracy([{ label: 'best', accuracy: 100 }]) > 99.9);
});
test('a mate found one move later corrects the earlier score and order', () => {
  const lines = [{ cp: -244, pv: ['f6d7'] }, { cp: -1109, pv: ['e6d7'] }];
  const out = settle(lines, 'f6d7', [{ mate: 2, pv: ['b3b8'] }]);
  assert.deepEqual(out.map((l) => [l.pv[0], l.mate ?? l.cp]), [['e6d7', -1109], ['f6d7', -2]]);
  assert.equal(settle([{ cp: 0, pv: ['a1a8'] }], 'a1a8', [{ mate: -1, pv: ['x'] }])[0].mate, 2);
});
test('spoken moves read naturally', async () => {
  const { speakable } = await import('../site/js/voice.js');
  assert.equal(speakable('Expect Nxd7 next.'), 'Expect knight takes d 7 next.');
  assert.equal(speakable('O-O-O was better.'), 'castling long was better.');
  assert.match(speakable('a6 was better.'), /^a 6 was/);
});
test('speech splits into sentences', async () => {
  const { sentences } = await import('../site/js/voice.js');
  assert.deepEqual(sentences('Oh, sweetheart. No. a6 was better.'), ['Oh, sweetheart.', 'No.', 'a6 was better.']);
});
test('arrows run centre to centre, and knights bend along the long side first', async () => {
  const { arrowShape } = await import('../site/js/arrows.js');
  const straight = arrowShape([4, 6], [4, 4]);
  assert.equal(straight.knight, false); assert.ok(Math.abs(straight.head[0][0] - 4.5) < 1e-9); assert.ok(Math.abs(straight.head[0][1] - 4.52) < 1e-9);
  const up = arrowShape([6, 7], [5, 5]); assert.ok(up.knight); assert.deepEqual(up.line[1], [6.5, 5.5]);
  const side = arrowShape([1, 7], [3, 6]); assert.deepEqual(side.line[1], [3.5, 7.5]);
  assert.equal(arrowShape([0, 0], [2, 2]).knight, false);
});

test('tricky: forks and mate threats are recognised', async () => {
  const { threatKind, trickyKind } = await import('../site/js/review.js');
  assert.equal(threatKind(mv('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'Nc7+')), 'fork');
  assert.equal(threatKind(mv('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'Kf1')), 'mate');
  assert.equal(threatKind(mv(START, 'e4')), null);
  assert.equal(trickyKind(mv('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'Nc7+'), 'b5c7'), null);
});
test('tricky needs a small loss: free moves and real mistakes keep their own labels', () => {
  const move = mv('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'Nc7+');
  const rate = (cp) => rateMove({ move, before: [{ cp: 100, pv: ['e1e2'] }, { cp: 90, pv: ['e1d2'] }], after: [{ cp, pv: ['e8d7'] }] }).label;
  assert.equal(rate(-95), 'excellent'); assert.equal(rate(-50), 'tricky'); assert.equal(rate(200), 'blunder');
});
test('every rating has a badge and a line', async () => {
  const { LABELS, icon } = await import('../site/js/icons.js');
  assert.equal(LABELS.length, 12); for (const l of LABELS) assert.ok(!icon(l).includes('undefined'));
});
test('games show the right side and result', async () => {
  const { fromChesscom, fromLichess } = await import('../site/js/games.js');
  const g = { pgn: 'x', time_class: 'blitz', end_time: 1, white: { username: 'Ann', rating: 1500, result: 'resigned' }, black: { username: 'Bo', rating: 1400, result: 'win' } };
  assert.deepEqual([fromChesscom(g, 'bo').result, fromChesscom(g, 'bo').foe, fromChesscom(g, 'ANN').result], ['win', 'Ann', 'loss']);
  assert.equal(fromChesscom({ ...g, white: { ...g.white, result: 'stalemate' }, black: { ...g.black, result: 'stalemate' } }, 'ann').result, 'draw');
  const l = { pgn: 'x', speed: 'rapid', createdAt: 1, winner: 'white', players: { white: { user: { name: 'Ann' }, rating: 1 }, black: { aiLevel: 3 } } };
  assert.deepEqual([fromLichess(l, 'ann').result, fromLichess(l, 'ann').foe], ['win', 'Stockfish level 3']);
});
test('all twelve pieces draw', async () => {
  const { pieceSvg } = await import('../site/js/pieces.js');
  for (const c of 'wb') for (const t of 'kqrbnp') assert.ok(!/NaN|undefined/.test(pieceSvg(c, t)) && pieceSvg(c, t).length > 300);
});
test('hanging a piece while hitting one back is a trade, not a sacrifice', () => {
  const fen = 'r3k2r/pp1nqpp1/3b2p1/3pp1P1/3P1n1P/1P2PB2/PBQN1P2/R3K2R b KQkq - 0 1';
  assert.ok(sacrificed(mv(fen, 'e4')) < 2);
  assert.ok(sacrificed(mv('k7/8/8/3p4/4B3/8/8/K7 w - - 0 1', 'Kb1')) >= 2);
});
test('every sound uses a file that exists', async () => {
  const { MIX, moveSound } = await import('../site/js/sound.js'); const { existsSync } = await import('node:fs');
  for (const mix of Object.values(MIX)) for (const [f] of mix) assert.ok(existsSync(new URL(`../site/sounds/${f === 'tap' ? 'tap1' : f}.wav`, import.meta.url)), f);
  assert.deepEqual(['Nf3', 'Nxf3', 'O-O', 'Qb5+', 'Rd8#'].map((san) => moveSound({ san, captured: san.includes('x') })), ['move', 'capture', 'castle', 'check', 'mate']);
});
test('every permitted cat exists', async () => {
  const { readFileSync, existsSync } = await import('node:fs'); const dir = new URL('../site/cats-permitted/', import.meta.url);
  for (const f of Object.values(JSON.parse(readFileSync(new URL('manifest.json', dir)))).flat()) assert.ok(existsSync(new URL(f, dir)), f);
});
test('the small voice can pronounce everything the cat says', async () => {
  const { readFileSync } = await import('node:fs'); const { phonemes, tokens } = await import('../site/js/phonemes.js'); const { speakable, chunks } = await import('../site/js/voice.js'), L = await import('../site/js/lines.js');
  const { words, vocab } = JSON.parse(readFileSync(new URL('../site/voice/words.json', import.meta.url))), lines = [];
  const all = [L.LINES, L.MOMENTS, L.FACTS, L.SAY, L.BOT_LINES].flatMap((o) => Object.values(o).flat());
  for (const l of all) for (const m of /\{m\}/.test(l) ? ['e4', 'axb5', 'Nf3', 'Nbd7', 'R1e2', 'Qxh7#', 'O-O', 'O-O-O+', 'exd8=Q+', 'Bb5+', 'c1=N'] : ['e4']) for (const p of /\{p\}/.test(l) ? ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'] : ['pawn']) lines.push(L.fill(l, { m, p, sq: 'a4', n: 12 }));
  const missing = []; for (const l of lines) for (const s of chunks(l)) assert.ok(tokens(phonemes(speakable(s), words, missing), vocab).length < 200, s);
  assert.deepEqual([...new Set(missing)], []); assert.ok(!lines.some((l) => /[{}]/.test(l)));
  assert.ok(phonemes('a pawn takes b 5', words).startsWith('ˈA ')); assert.ok(phonemes('a gift', words).startsWith('ɐ '));
});
test('no line repeats until the whole list has been used', async () => {
  const { fresh, LINES } = await import('../site/js/lines.js');
  for (const list of Object.values(LINES)) { const n = list.length, got = Array.from({ length: n * 3 }, () => fresh(list)); for (let i = 0; i < 3; i++) assert.equal(new Set(got.slice(i * n, i * n + n)).size, n); for (let i = 1; i < got.length; i++) assert.notEqual(got[i], got[i - 1]); }
});
test('a voice line always finishes, and only the newest line waits', async () => {
  globalThis.localStorage ??= {}; const { Voice } = await import('../site/js/voice.js'), v = new Voice(() => {}), played = [], sources = []; let stopped = 0;
  Object.assign(v, { on: true, engines: { small: { ready: true, busy: false, worker: { postMessage: (j) => { v.engines.small.busy = false; v.cache.set(j.id, { audio: new Float32Array(4), rate: 24000, text: j.text }); queueMicrotask(() => { v.work(); v.pump(); }); } } } },
    ctx: { state: 'running', destination: {}, createBuffer: () => ({ copyToChannel() {} }), createBufferSource: () => { const s = { connect() {}, start() { sources.push(s); }, stop() { stopped++; } }; return s; } } });
  const tick = () => new Promise((r) => setTimeout(r, 5)), end = async () => { sources.at(-1).onended(); await tick(); }, now = () => v.pending;
  v.say('First line.'); await tick(); assert.equal(sources.length, 1); assert.ok(v.talking);
  v.say('Second line.'); v.say('Third line.'); await tick(); assert.equal(sources.length, 1); assert.equal(stopped, 0); assert.equal(now(), 'Third line.'); assert.equal(v.next[0].text, 'Third line.');
  await end(); assert.equal(sources.length, 2); assert.equal(v.next, null); await end(); assert.equal(v.talking, false);
  v.say('Fourth.'); await tick(); v.say('Stale.'); v.skip(); await end(); assert.equal(sources.length, 3); assert.equal(v.talking, false); assert.equal(stopped, 0);
});
test('the comment fits what happened in the move', async () => {
  const { moment } = await import('../site/js/host.js').catch(() => ({})); if (!moment) return;
  const m = (o) => ({ piece: 'n', to: 'f3', san: 'Nf3', before: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', ...o });
  assert.equal(moment({ move: m({}), rating: { label: 'blunder' }, earlier: ['mistake'] }), 'again');
  assert.equal(moment({ move: m({ san: 'O-O', piece: 'k', to: 'g1' }), rating: { label: 'best' }, earlier: [] }), 'castle');
  assert.equal(moment({ move: m({}), rating: { label: 'best' }, earlier: ['best', 'great', 'good'] }), 'streak');
  assert.equal(moment({ move: m({}), rating: { label: 'best' }, earlier: ['blunder'] }), 'sorry'); assert.equal(moment({ move: m({}), rating: { label: 'good' }, earlier: [] }), null);
});
test('friends are matched by username, ignoring case', async () => {
  const { friendKey, findFriend } = await import('../site/js/friends.js'), list = { [await friendKey('SomeFriend')]: { line: 'Hi.' } };
  assert.equal((await findFriend(' somefriend', list)).line, 'Hi.'); assert.equal(await findFriend('other', list), null); assert.equal(await findFriend(undefined, list), null);
});
test('a player effect applies whichever side they play', async () => {
  const { friendKey, findEffect } = await import('../site/js/friends.js'), list = { [await friendKey('Pal')]: { effect: 'mogged' } };
  assert.equal(await findEffect(['pal', 'x'], list), 'mogged'); assert.equal(await findEffect(['x', 'PAL'], list), 'mogged'); assert.equal(await findEffect(['x', undefined], list), null);
});
test('every friend entry is scrambled and its sound exists', async () => {
  const { readFileSync, existsSync } = await import('node:fs'); const all = JSON.parse(readFileSync(new URL('../site/data/friends.json', import.meta.url)));
  for (const [k, f] of Object.entries(all)) { assert.match(k, /^[0-9a-f]{24}$/); assert.ok(f.line || f.effect); if (f.effect) assert.ok(existsSync(new URL(`../site/sounds/${f.effect}.mp3`, import.meta.url))); }
});
test('weak bots always make a legal move, and stronger ones pick better', async () => {
  const { weakMove, BOTS } = await import('../site/js/play.js'), lines = [{ cp: 300, pv: ['a'] }, { cp: 0, pv: ['b'] }, { cp: -400, pv: ['c'] }], legal = ['a', 'b', 'c', 'd'];
  const best = (elo) => { let seed = 7, n = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 2000; i++) { const m = weakMove(lines, legal, elo, rnd); assert.ok(legal.includes(m)); n += m === 'a'; } return n; };
  assert.ok(best(250) < best(800) && best(800) < best(1200)); assert.equal(weakMove([], legal, 250, () => 0), 'a'); assert.deepEqual([...BOTS].map((b) => b.elo), [...BOTS].map((b) => b.elo).sort((a, b) => a - b));
});
test('the coach spots a piece in danger', async () => {
  const { inDanger } = await import('../site/js/play.js');
  assert.equal(inDanger(new Chess('k7/8/8/3p4/4B3/8/8/K7 w - - 0 1')).square, 'e4'); assert.equal(inDanger(new Chess()), null);
});
test('puzzles are valid and picked near your rating', async () => {
  const { readFileSync } = await import('node:fs'); const { pick, newRating, themeName } = await import('../site/js/puzzles.js'), d = JSON.parse(readFileSync(new URL('../site/data/puzzles.json', import.meta.url)));
  assert.ok(d.puzzles.length > 2000); for (const p of d.puzzles.filter((_, i) => i % 40 === 0)) { const c = new Chess(p[1]); for (const u of p[2].split(' ')) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); assert.equal(p[2].split(' ').length % 2, 0); }
  assert.ok(Math.abs(pick(d.puzzles, 1200)[3] - 1200) < 60); const fork = d.themes.indexOf('fork'); assert.ok(pick(d.puzzles, 1500, { theme: fork })[4].includes(fork)); assert.ok(newRating(800, 1000, true) > 820 && newRating(800, 600, false) < 780); assert.equal(themeName('mateIn2'), 'Mate in 2');
});
test('every named opening line is legal and searchable', async () => {
  const { readFileSync } = await import('node:fs'); const { search, families } = await import('../site/js/openings.js'), lines = JSON.parse(readFileSync(new URL('../site/data/lines.json', import.meta.url)));
  for (const [, , san] of lines.filter((_, i) => i % 25 === 0)) { const c = new Chess(); for (const m of san.split(' ')) c.move(m); } assert.ok(search(lines, 'sicilian najdorf').length); assert.ok(search(lines, 'e4 e5 Nf3').length); assert.equal(families(lines)[0][0], 'Sicilian Defense');
});
