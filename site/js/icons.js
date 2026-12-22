// Original rating badges: a cat's head with the verdict on its forehead.
const HEAD = 'M4.500 14.500V4.300c0-1.500 1.500-2.200 2.700-1.400l5 3.400c2.400-.6 5.200-.6 7.600 0l5-3.400c1.200-.8 2.700-.1 2.700 1.400v10.200c0 9-4.500 14.500-11.500 14.500S4.500 23.500 4.500 14.500z';
const dot = (x, y = 23.500) => `<circle cx="${x}" cy="${y}" r="1.700" fill="currentColor" stroke="none"/>`;
const bang = (x) => `<path d="M${x} 12v7"/>${dot(x)}`;
const ask = (x) => `<path d="M${x - 2.6} 14q.2-3 2.800-3 2.700 0 2.600 2.600 0 1.600-1.600 2.600-1.200.8-1.200 2.800"/>${dot(x)}`;
const MARK = {
  brilliant: bang(12.500) + bang(19.500),
  tricky: bang(11.800) + ask(20),
  great: bang(16),
  best: '<path d="M16 24.500q-6.500-4.200-6.500-8.300 0-3 3-3 2.300 0 3.500 2.300 1.200-2.300 3.500-2.300 3 0 3 3 0 4.100-6.500 8.300z" fill="currentColor"/>',
  excellent: '<path d="m10 18.500 4.200 4.200L22 13.500"/>',
  good: '<path d="M16 12.500v11M10.500 18h11"/>',
  book: '<path d="M16 14.500q-3-2-6.500-1.500v9.500q3.500-.5 6.500 1.500 3-2 6.500-1.500V13q-3.500-.5-6.500 1.500zV24"/>',
  inaccuracy: ask(12) + bang(20.500),
  mistake: ask(16),
  miss: '<path d="m11.500 13.500 9 9M20.500 13.500l-9 9"/>',
  blunder: ask(11.800) + ask(20.200),
  forced: '<path d="M10 18h11M17 13.500l4.500 4.500-4.500 4.500"/>',
};
export const icon = (label) => `<svg class="icon" viewBox="0 0 32 32" aria-hidden="true"><path d="${HEAD}" style="fill:var(--${label})"/><path d="M7 7.500v5l4-3.200zM25 7.500v5l-4-3.200z" fill="#fff" opacity=".28"/><g fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round">${MARK[label]}</g></svg>`;
export const LABELS = Object.keys(MARK);
