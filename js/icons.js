// Rating badges: a bold disc with cat ears, carrying the usual chess symbol for each rating.
const text = (t, size = 17) => `<text x="16" y="${17.8 + size * .36}" text-anchor="middle" font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900" font-size="${size}" letter-spacing="-.5" fill="#fff">${t}</text>`;
const line = (d, w = 3.4) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const MARK = {
  brilliant: text('!!', 19), tricky: text('!?', 17), great: text('!', 20),
  best: '<path d="m16 9.300 2.600 5.500 6 .8-4.400 4.200 1.100 6L16 22.900l-5.300 2.900 1.100-6-4.400-4.200 6-.8z" fill="#fff"/>',
  excellent: '<path d="M8.300 17h3.200v8.200H8.300zM13 17.200l3.300-7.300c1.900 0 2.800 1.300 2.400 3.200l-.5 2.500h4.300c1.500 0 2.400 1.200 2 2.600l-1.400 5.200c-.3 1.100-1.200 1.800-2.300 1.800H13z" fill="#fff"/>',
  good: line('m10 18.400 4.200 4.200 7.900-8.600'),
  book: '<path d="M15.300 13.300c-2-1.500-4.700-1.900-7.500-1.600v11c2.800-.3 5.500.1 7.500 1.600zM16.700 13.300c2-1.500 4.700-1.900 7.500-1.600v11c-2.800-.3-5.500.1-7.500 1.600z" fill="#fff"/>',
  inaccuracy: text('?!', 17), mistake: text('?', 20), miss: line('m11.300 13.300 9.400 9.400M20.700 13.300l-9.400 9.400', 3.8), blunder: text('??', 17),
  forced: line('M9.500 18h12.500M17.200 13l5 5-5 5'),
};
export const icon = (label) => `<svg class="icon" viewBox="0 0 32 32" aria-hidden="true"><g style="fill:var(--${label})"><path d="M4.200 13 4.800 3.600c.1-1.100 1.300-1.700 2.200-1L14 7.800zM27.800 13l-.6-9.400c-.1-1.100-1.300-1.700-2.200-1L18 7.800z"/><circle cx="16" cy="18" r="13"/></g>${MARK[label]}</svg>`;
export const LABELS = Object.keys(MARK);
