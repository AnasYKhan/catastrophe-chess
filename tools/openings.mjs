// Builds site/data/openings.json (position -> opening name) from lichess-org/chess-openings (CC0).
import { writeFile } from 'node:fs/promises';
import { Chess } from '../site/vendor/chess.js';
const base = 'https://raw.githubusercontent.com/lichess-org/chess-openings/master/';
const files = await Promise.all([...'abcde'].map(async (f) => {
  const r = await fetch(`${base}${f}.tsv`);
  if (!r.ok) throw new Error(`${f}.tsv ${r.status}`);
  return r.text();
}));
const names = {}, book = new Set(), lines = [];
const key = (fen) => fen.split(' ').slice(0, 3).join(' ');
for (const row of files.flatMap((t) => t.trim().split('\n').slice(1))) {
  const [eco, name, pgn] = row.split('\t'); lines.push([eco, name, pgn.replace(/\d+\.\s*/g, '').trim()]);
  const c = new Chess();
  for (const san of pgn.replace(/\d+\.\s*/g, '').trim().split(/\s+/)) { c.move(san); book.add(key(c.fen())); }
  names[key(c.fen())] = name;
}
const out = Object.fromEntries([...book].map((k) => [k, names[k] ?? '']));
await writeFile(new URL('../site/data/openings.json', import.meta.url), JSON.stringify(out));
console.log(Object.keys(names).length, 'openings,', book.size, 'book positions');
await writeFile(new URL('../site/data/lines.json', import.meta.url), JSON.stringify(lines));
console.log(lines.length, 'named lines');
