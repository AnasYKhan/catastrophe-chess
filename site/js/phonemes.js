// Turns the cat's sentences into the sound symbols the small voice reads, using a short word list (tools/words.mjs).
const LETTER = { a: 'ˈA', b: 'bˈi', c: 'sˈi', d: 'dˈi', e: 'ˈi', f: 'ˈɛf', g: 'ʤˈi', h: 'ˈAʧ' };
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const number = (n) => (n < 20 ? ONES[n] : n < 100 ? TENS[n / 10 | 0] + (n % 10 ? ` ${ONES[n % 10]}` : '') : [...String(n)].map((d) => ONES[d]).join(' '));
export const split = (text) => text.toLowerCase().replace(/’/g, "'").replace(/\d+/g, (d) => ` ${number(+d)} `).match(/[a-z']+|[.,!?;:]/g) ?? [];
export function phonemes(text, words, missing = []) {
  const t = split(text), digits = new Set(ONES); let out = '';
  t.forEach((w, i) => {
    if (/[.,!?;:]/.test(w)) { out += w; return; }
    const next = t[i + 1] ?? '', letter = w.length === 1 && LETTER[w] && (digits.has(next) || (next === 'pawn' && t[i + 2] === 'takes'));
    let p = letter ? LETTER[w] : words[w];
    if (!p) { missing.push(w); p = [...w].map((c) => LETTER[c] ?? words[c] ?? '').join(' '); }
    const vowel = /^[ˈˌ]?[AIOWYQaeiouæɑɔəɛɜɪʊʌɐ]/.test(digits.has(next) || words[next] ? words[next] ?? '' : '');
    if (w === 'the' && vowel) p = 'ði'; if (w === 'to' && vowel) p = 'tʊ';
    out += (out ? ' ' : '') + p;
  });
  return out;
}
export const tokens = (ps, vocab) => [0, ...[...ps].map((c) => vocab[c]).filter((n) => n !== undefined), 10, 0];
