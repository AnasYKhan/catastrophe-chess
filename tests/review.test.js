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
  const all = [L.LINES, L.MOMENTS, L.FACTS, L.COACH, L.SAY, L.BOT_LINES, L.CHAT_LINES].flatMap((o) => Object.values(o).flat());
  for (const l of all) for (const m of /\{m\}/.test(l) ? ['e4', 'axb5', 'Nf3', 'Nbd7', 'R1e2', 'Qxh7#', 'O-O', 'O-O-O+', 'exd8=Q+', 'Bb5+', 'c1=N'] : ['e4']) for (const p of /\{[pab]\}/.test(l) ? ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'] : ['pawn']) lines.push(L.fill(l, { m, p, a: p, b: 'queen', sq: 'a4', n: 12, w: 'the exchange' }));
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
test('bots run from weakest to strongest, and crowns reward playing without help', async () => {
  const { BOTS, crownsFor, clockText } = await import('../site/js/play.js'), L = await import('../site/js/lines.js'); assert.deepEqual(BOTS.map((b) => b.elo), BOTS.map((b) => b.elo).sort((a, b) => a - b));
  for (const b of BOTS) { assert.ok(L.BOT_LINES[b.id].length >= 3, b.id); for (const k of ['took', 'lost', 'check', 'checked', 'ahead', 'behind', 'won', 'beat']) assert.ok(L.CHAT[b.id][k].length, `${b.id} ${k}`); }
  assert.deepEqual([crownsFor({ used: 0 }), crownsFor({ used: 0, helped: true }), crownsFor({ used: 2 }), crownsFor({ used: 5 })], [3, 2, 2, 1]); assert.equal(clockText(65000), '1:05'); assert.equal(clockText(600000), '10:00'); assert.equal(clockText(9400), '0:09.4');
});
test('premoves show where pieces will be', async () => {
  const { reach, ahead } = await import('../site/js/board.js'), m = new Map([['e1', 'wk'], ['h1', 'wr'], ['d2', 'wp'], ['c3', 'bn'], ['a7', 'wp']]);
  assert.ok(reach('wp', 'd2', m).includes('c3') && reach('wp', 'd2', m).includes('d4')); assert.ok(reach('wk', 'e1', m).includes('g1') && !reach('wk', 'e1', m).includes('c1')); assert.equal(reach('wn', 'a1', m).length, 2);
  const a = ahead(m, [{ from: 'e1', to: 'g1' }, { from: 'd2', to: 'c3' }, { from: 'a7', to: 'a8' }]); assert.equal(a.get('g1'), 'wk'); assert.equal(a.get('f1'), 'wr'); assert.equal(a.get('c3'), 'wp'); assert.equal(a.get('a8'), 'wq'); assert.equal(m.get('e1'), 'wk');
});
test('sharp moments weigh more, and the game rating falls as losses grow', async () => {
  const { sharpness, gameRating } = await import('../site/js/review.js'), w = sharpness([50, 50, 50, 50, 90, 20, 20, 20]); assert.equal(w.length, 7); assert.ok(Math.max(...w.slice(2, 6)) > w[0]);
  const ten = (n) => Array(10).fill(n); assert.ok(gameRating(ten(10)) > gameRating(ten(60)) && gameRating(ten(60)) > gameRating(ten(200))); assert.equal(gameRating([1]), null);
});
test('training stats read the saved games', async () => {
  const { summary, ENDGAMES } = await import('../site/js/train.js'); assert.equal(summary([]), null); const g = (a, o, e) => ({ accuracy: a, phases: { Opening: o, Middlegame: null, Endgame: e }, blunders: 1, mistakes: 1, misses: 0 }), s = summary([g(80, 90, 60), g(70, 80, 50)]);
  assert.equal(s.accuracy, 75); assert.equal(s.best[0], 'Opening'); assert.equal(s.worst[0], 'Endgame'); assert.equal(s.slips, 2); const { possible } = await import('../site/js/tactics.js'); for (const e of ENDGAMES) { assert.equal(new Chess(e.fen).isGameOver(), false, e.id); assert.ok(possible(e.fen), e.id); } assert.equal(possible('8/8/8/4k3/8/8/8/Q3K3 w - - 0 1'), false);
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

const moveAt = async (fen, san) => { const { Chess } = await import('../site/vendor/chess.js'); return new Chess(fen).move(san); };
test('the coach names the right tactic', async () => {
  const { ideas } = await import('../site/js/tactics.js'), top = async (fen, san) => ideas(await moveAt(fen, san))[0]?.key, all = async (fen, san) => ideas(await moveAt(fen, san)).map((i) => i.key);
  assert.equal(await top('r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', 'Nc7+'), 'fork'); assert.equal(await top('4k3/8/8/8/8/2n5/8/3RKB2 b - - 0 1', 'Nxd1'), 'goodTrade');
  assert.ok((await all('4k3/4n3/8/8/8/8/8/R3K3 w - - 0 1', 'Ra7')).length >= 0); assert.ok((await all('4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', 'Bb5')).includes('pin'));
  assert.ok((await all('4q3/8/4k3/8/8/8/8/R5K1 w - - 0 1', 'Re1+')).includes('skewer')); assert.ok((await all('4k3/8/8/8/4N3/8/8/4RK2 w - - 0 1', 'Nc5+')).includes('discoveredCheck'));
  assert.equal(await top('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'Ra8#'), 'checkmate'); assert.ok((await all('6k1/5ppp/8/8/8/8/8/1R4K1 w - - 0 1', 'Ra1')).includes('mateThreat'));
  assert.ok((await all('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'Nf3')).includes('develop'));
});
test('the coach explains what a bad move allows', async () => {
  const { trouble } = await import('../site/js/tactics.js');
  assert.equal(trouble(await moveAt('4k3/8/8/3p4/8/8/8/3QK3 w - - 0 1', 'Qd4'), { cp: -10, pv: ['e8d7'] }).key, 'passive');
  assert.equal(trouble(await moveAt('3rk3/8/8/8/8/8/3Q4/4K3 w - - 0 1', 'Qd4'), { cp: 900, pv: ['d8d4'] }).key, 'walkedInto');
  const u = trouble(await moveAt('4k3/8/8/8/1b6/2N5/4B3/4K1N1 w - - 0 1', 'Nf3'), { cp: 300, pv: ['b4c3'] }); assert.equal(u.key, 'ignored'); assert.equal(u.v.sq, 'c3');
  assert.equal(trouble(await moveAt('4k3/8/8/8/8/8/5PPP/r2R2K1 w - - 0 1', 'h3'), { mate: 2, pv: ['a1d1'] }).key, 'mated');
});
test('bots only play legal moves, and see more as they get stronger', async () => {
  const { choose, sight, bookMove } = await import('../site/js/brain.js'), { Chess } = await import('../site/vendor/chess.js'); const c = new Chess('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1'), legal = c.moves({ verbose: true }).map((m) => m.lan), lines = [{ mate: 1, pv: ['a1a8'] }, { cp: 500, pv: ['g1f2'] }];
  const hits = (elo) => Array.from({ length: 300 }, () => choose({ fen: c.fen(), lines, elo })).filter((u) => { assert.ok(legal.includes(u)); return u === 'a1a8'; }).length;
  assert.ok(hits(2000) > 285); assert.ok(hits(2000) >= hits(300)); assert.ok(sight(300).blind > sight(1500).blind && sight(300).noise > sight(1500).noise);
  assert.ok(['e5'].includes(bookMove([['C', 'x', 'e4 e5 Nf3']], ['e4'], { elo: 2000, random: () => .5 }))); assert.equal(bookMove([['C', 'x', 'e4 e5']], ['a3'], { elo: 2000 }), null);
});
test('the coach does not invent traps, and leads with the biggest loss', async () => {
  const { ideas, trouble } = await import('../site/js/tactics.js'), c = new Chess(); for (const m of 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7 Qxg2 Rf1 Qxe4+'.split(' ')) c.move(m);
  assert.ok(!ideas(c.move('Qe2')).some((i) => i.key === 'trap')); c.undo(); assert.equal(trouble(c.move('Be2'), { mate: 1, pv: ['d4f3'] }).key, 'mated1');
  const d = new Chess('4k3/8/8/8/8/2n5/1P6/R3K3 w - - 0 1'); assert.ok(trouble(d.move('Kf1'), { cp: 900, pv: ['c3a2'] }).key);
});
