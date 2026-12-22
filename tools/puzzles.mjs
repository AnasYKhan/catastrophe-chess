// Builds site/data/puzzles.json from part of the Lichess puzzle database (CC0): node tools/puzzles.mjs puzzles.csv
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from '../site/vendor/chess.js';
const THEMES = ['mateIn1', 'mateIn2', 'mateIn3', 'fork', 'pin', 'skewer', 'discoveredAttack', 'doubleCheck', 'hangingPiece', 'sacrifice', 'deflection', 'attraction', 'trappedPiece', 'backRankMate', 'smotheredMate', 'promotion', 'quietMove', 'zugzwang', 'opening', 'middlegame', 'endgame'];
const PER_BAND = 220, count = {}, themed = {}, out = [];
const rows = readFileSync(process.argv[2], 'utf8').split('\n').slice(1, -1).map((l) => l.split(',')).filter((r) => r.length >= 9 && +r[4] < 90 && +r[5] >= 90 && +r[6] >= 500);
for (const [id, fen, moves, rating, , , , themes] of rows) {
  const band = Math.floor(Math.min(2799, +rating) / 200), mine = themes.split(' ').filter((t) => THEMES.includes(t)), rare = mine.some((t) => (themed[t] ?? 0) < 60);
  if ((count[band] ?? 0) >= PER_BAND && !rare) continue;
  const c = new Chess(fen); try { for (const u of moves.split(' ')) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { continue; }
  count[band] = (count[band] ?? 0) + 1; for (const t of mine) themed[t] = (themed[t] ?? 0) + 1;
  out.push([id, fen, moves, +rating, mine.map((t) => THEMES.indexOf(t))]);
}
out.sort((a, b) => a[3] - b[3]);
writeFileSync(new URL('../site/data/puzzles.json', import.meta.url), JSON.stringify({ themes: THEMES, puzzles: out }));
console.log(out.length, 'puzzles', out[0][3], 'to', out.at(-1)[3], themed);
