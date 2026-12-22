// Plays the bots against each other and against Stockfish's own rating limit, to check the ratings mean something.
// Usage: node tools/ladder.mjs <stockfish .cjs> <games per pair> <pairs like 400:800 or 1300:sf1320>
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { Chess } from '../site/vendor/chess.js';
import { parseInfo } from '../site/js/engine.js';
import { choose, bookMove, sight } from '../site/js/brain.js';
const [path, count, ...pairs] = process.argv.slice(2), book = JSON.parse(readFileSync(new URL('../site/data/lines.json', import.meta.url)));
class Uci {
  constructor() { this.p = spawn('node', [path], { stdio: ['pipe', 'pipe', 'ignore'] }); this.buf = ''; this.on = () => {}; this.p.stdout.on('data', (d) => { this.buf += d; const l = this.buf.split('\n'); this.buf = l.pop(); l.forEach((x) => this.on(x.trim())); }); }
  ask(cmds, done) { return new Promise((r) => { const lines = []; this.on = (l) => { const i = parseInfo(l); if (i) lines[i.rank - 1] = i; if (l.startsWith(done)) r({ l, lines: lines.filter(Boolean) }); }; this.p.stdin.write(`${cmds.join('\n')}\n`); }); }
}
const engine = new Uci(); await engine.ask(['uci'], 'uciok');
async function move(who, c, moves) {
  const f = c.fen(), sf = /^sf(\d+)$/.exec(who);
  if (sf) return (await engine.ask(['setoption name MultiPV value 1', 'setoption name UCI_LimitStrength value true', `setoption name UCI_Elo value ${sf[1]}`, `position fen ${f}`, 'go movetime 60'], 'bestmove')).l.split(' ')[1];
  const elo = Number(who), san = bookMove(book, moves.map((m) => m.san), { elo }); if (san) return c.moves({ verbose: true }).find((m) => m.san === san).lan; const s = sight(elo);
  const { lines } = await engine.ask(['setoption name UCI_LimitStrength value false', `setoption name MultiPV value ${s.width}`, `position fen ${f}`, `go depth ${s.depth}`], 'bestmove'); return choose({ fen: f, lines, elo, last: moves.at(-1), ply: moves.length });
}
for (const pair of pairs) {
  const [a, b] = pair.split(':'); let score = 0, loss = 0, plies = 0; const n = Number(count), t0 = Date.now();
  for (let g = 0; g < n; g++) {
    const c = new Chess(), moves = [], white = g % 2 ? b : a;
    while (!c.isGameOver() && moves.length < 200) { const who = (c.turn() === 'w') === (white === a) ? a : b, u = await move(who, c, moves); moves.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })); }
    plies += moves.length; if (c.isCheckmate()) { if ((c.turn() === 'b') === (white === a)) score++; } else score += .5;
  }
  const p = Math.min(.99, Math.max(.01, score / n)); console.log(`${pair}  ${score}/${n}  gap ${Math.round(400 * Math.log10(p / (1 - p)))}  ${Math.round(plies / n)} plies  ${Math.round((Date.now() - t0) / 1000)}s`);
}
engine.p.kill();
