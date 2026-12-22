"""Builds site/js/pieces.js from rows 3 and 4 of "Chess symbols.svg" (Joaopaulo1511, Wikimedia Commons, CC BY-SA 4.0).
Usage: python3 -I tools/pieces.py "Chess symbols.svg" """
import re, sys, json, pathlib, xml.etree.ElementTree as ET
N = {'M': 2, 'L': 2, 'H': 1, 'V': 1, 'C': 6, 'S': 4, 'Z': 0}
def subpaths(d):
    tok = re.findall(r'[A-Za-z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?', d); i = 0; cmd = ''; x = y = sx = sy = 0; ctrl = None; cur = []; out = []
    while i < len(tok):
        if tok[i].isalpha(): cmd = tok[i]; i += 1
        C = cmd.upper(); assert C in N, cmd; n = N[C]; v = [float(t) for t in tok[i:i+n]]; i += n; rel = cmd.islower()
        if C == 'Z':
            out.append(cur); cur = []; x, y = sx, sy; ctrl = None; continue
        if C == 'H': v = [v[0] + (x if rel else 0), y]
        elif C == 'V': v = [x, v[0] + (y if rel else 0)]
        elif rel: v = [a + (y if k % 2 else x) for k, a in enumerate(v)]
        if C == 'M':
            if cur: out.append(cur)
            cur = [('M', v)]; sx, sy = v; cmd = 'l' if rel else 'L'; ctrl = None
        else:
            if not cur: cur = [('M', [x, y])]
            if C == 'S': v = ([2*x-ctrl[0], 2*y-ctrl[1]] if ctrl else [x, y]) + v; C = 'C'
            cur.append(('C' if C == 'C' else 'L', v)); ctrl = v[2:4] if C == 'C' else None
        x, y = v[-2:]
    if cur: out.append(cur)
    return out
def box(s):
    p = [q for _, v in s for q in zip(v[::2], v[1::2])]; return min(a for a, _ in p), min(b for _, b in p), max(a for a, _ in p), max(b for _, b in p)
root = ET.parse(sys.argv[1]).getroot()
subs = [(s, box(s)) for n in root.iter() if n.tag.endswith('path') for s in subpaths(n.attrib['d']) if len(s) > 1]
cols = dict(zip('kqrbnp', (50, 198, 346, 494, 641, 789))); rows = {'w': (315, 400), 'b': (435, 522)}; res = {}
for c, (y0, y1) in rows.items():
    for t, cx in cols.items():
        g = [(s, b) for s, b in subs if y0 <= b[1] and b[3] <= y1 and abs((b[0]+b[2])/2 - cx) < 55]; assert g, (c, t)
        X0, Y0, X1, Y1 = (f(b[k] for _, b in g) for k, f in enumerate((min, min, max, max))); k = 38 / 68; mx = (X0+X1)/2
        def path(items): return ''.join(''.join(op + ' '.join(f'{((a-mx)*k+24) if j % 2 == 0 else ((a-Y1)*k+43):.2f}'.rstrip('0').rstrip('.') for j, a in enumerate(v)) for op, v in s) + 'Z' for s, _ in items)
        inside = lambda b, o: b is not o and o[0] <= b[0] and o[1] <= b[1] and o[2] >= b[2] and o[3] >= b[3]
        res[c+t] = [path([q for q in g if not any(inside(q[1], o[1]) for o in g)]), path(g)]
        print(c+t, len(g), 'shapes', f'{(X1-X0)*k:.1f} x {(Y1-Y0)*k:.1f}')
js = '''// Piece shapes: rows 3 and 4 of "Chess symbols.svg" by Joaopaulo1511 (Wikimedia Commons), CC BY-SA 4.0.
// https://commons.wikimedia.org/wiki/File:Chess_symbols.svg  Changes: split, scaled, recoloured. Built by tools/pieces.py.
// Each entry is [outline, drawing].
const SHAPE = %s;
export function pieceSvg(color, type) {
  const [outline, drawing] = SHAPE[color + type], [back, ink, edge] = color === 'w' ? ['#ffffff', '#2a2f3e', '#2a2f3e'] : ['#eef1f7', '#232734', '#eef1f7'];
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${outline}" fill="${back}" stroke="${edge}" stroke-width="${color === 'w' ? .5 : 1.3}" stroke-linejoin="round"/><path d="${drawing}" fill="${ink}" fill-rule="evenodd"/></svg>`;
}
''' % json.dumps(res, indent=1)
pathlib.Path(__file__).parent.parent.joinpath('site/js/pieces.js').write_text(js)
