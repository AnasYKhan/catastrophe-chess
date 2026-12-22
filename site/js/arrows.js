// Arrow geometry in board units (one square = 1), from square centre to square centre.
export function arrowShape([ax, ay], [bx, by]) {
  const a = [ax + .5, ay + .5], b = [bx + .5, by + .5], dx = Math.abs(bx - ax), dy = Math.abs(by - ay);
  const knight = (dx === 1 && dy === 2) || (dx === 2 && dy === 1);
  const pts = knight ? [a, dx > dy ? [b[0], a[1]] : [a[0], b[1]], b] : [a, b];
  const toward = (p, q, d) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) / l * d, p[1] + (q[1] - p[1]) / l * d]; };
  const prev = pts.at(-2), t = Math.atan2(b[1] - prev[1], b[0] - prev[0]);
  const at = (back, side) => [b[0] - back * Math.cos(t) - side * Math.sin(t), b[1] - back * Math.sin(t) + side * Math.cos(t)];
  const line = [toward(a, pts[1], .3), ...pts.slice(1, -1), at(.36, 0)];
  return { knight, line, head: [at(.02, 0), at(.42, .23), at(.42, -.23)] };
}
const fmt = (p) => p.map((n) => +n.toFixed(3)).join(',');
export function arrowSvg(from, to, color, cls = '') {
  const s = arrowShape(from, to);
  return `<g class="arrow ${cls}" style="--c:${color}"><path d="M${s.line.map(fmt).join('L')}"/><path class="head" d="M${s.head.map(fmt).join('L')}Z"/></g>`;
}
