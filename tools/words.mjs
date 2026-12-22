// Builds site/voice/words.json: how to say every word the cat can use.
// Usage: node tools/words.mjs us_gold.json cmu_misaki_us.json vocab.json   (misaki and Kitten TTS 2, both Apache-2.0)
import { readFileSync, writeFileSync } from 'node:fs';
import { split } from '../site/js/phonemes.js';
import * as spoken from '../site/js/lines.js';
const read = (f) => JSON.parse(readFileSync(f)), [gold, cmu, vocab] = process.argv.slice(2, 5).map(read), root = new URL('../site/', import.meta.url);
const source = ['js/host.js', 'js/voice.js', 'js/tactics.js'].map((f) => readFileSync(new URL(f, root), 'utf8')).join('\n'), lines = ['LINES', 'MOMENTS', 'FACTS', 'COACH', 'SAY', 'BOT_LINES', 'CHAT_LINES'].flatMap((k) => Object.values(spoken[k]).flat()).map((l) => l.replace(/\{\w+\}/g, ' ')), friends = Object.values(read(new URL('data/friends.json', root))).map((f) => f.line ?? '');
const text = [...source.matchAll(/'([^'\n]*)'|`([^`\n]*)`/g)].map((m) => (m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, ' ')).concat(friends, lines, [...Array(100).keys()].map(String)).join(' . ');
const OWN = { the: 'ðə', a: 'ɐ', an: 'ən', to: 'tə', i: 'ˌI', 'i\'ll': 'ˌIl', b: 'bˈi', c: 'sˈi', d: 'dˈi', e: 'ˈi', f: 'ˈɛf', g: 'ʤˈi', h: 'ˈAʧ' };
const sound = (w) => { const g = gold[w] ?? gold[w[0].toUpperCase() + w.slice(1)]; return OWN[w] ?? (typeof g === 'object' ? g.DEFAULT : g) ?? cmu[w]; };
const words = {}, unknown = [];
for (const w of new Set(split(text).filter((w) => /[a-z]/.test(w)))) { const p = sound(w) ?? (w.endsWith("'s") && sound(w.slice(0, -2)) ? sound(w.slice(0, -2)) + (/[ptkfθ]$/.test(sound(w.slice(0, -2))) ? 's' : /[szʃʒʧʤ]$/.test(sound(w.slice(0, -2))) ? 'ᵻz' : 'z') : null); if (p) words[w] = [...p].map((c) => ({ ɾ: 'T', ʔ: 't' }[c] ?? c)).join(''); else unknown.push(w); }
writeFileSync(new URL('voice/words.json', root), JSON.stringify({ vocab, words }));
console.log(Object.keys(words).length, 'words. No pronunciation for:', unknown.join(' '));
if (split([...friends, ...lines].join(' ')).some((w) => unknown.includes(w))) { console.error('A line uses a word with no pronunciation. Reword it.'); process.exit(1); }
