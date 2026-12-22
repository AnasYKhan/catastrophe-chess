import { pieceSvg } from './pieces.js';
import { icon } from './icons.js';
import { arrowSvg } from './arrows.js';
const FILES = 'abcdefgh';
// Where a piece could go if the board were clear, for moves lined up while the other side thinks. Own pieces count, since they may be taken first.
export function reach(id, from, at) {
  const [c, t] = id, x = FILES.indexOf(from[0]), y = Number(from[1]), out = [], add = (a, b) => { if (a >= 0 && a < 8 && b >= 1 && b <= 8) out.push(FILES[a] + b); };
  if (t === 'n') for (const [a, b] of [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]) add(x + a, y + b);
  if (t === 'k') { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (a || b) add(x + a, y + b); const r = c === 'w' ? '1' : '8'; if (from === `e${r}`) { if (at.get(`h${r}`) === `${c}r`) out.push(`g${r}`); if (at.get(`a${r}`) === `${c}r`) out.push(`c${r}`); } }
  if (t === 'p') { const d = c === 'w' ? 1 : -1; add(x, y + d); if (y === (c === 'w' ? 2 : 7)) add(x, y + 2 * d); add(x - 1, y + d); add(x + 1, y + d); }
  if ('brq'.includes(t)) for (const [a, b] of [...(t === 'r' ? [] : [[1, 1], [1, -1], [-1, 1], [-1, -1]]), ...(t === 'b' ? [] : [[1, 0], [-1, 0], [0, 1], [0, -1]])]) for (let i = 1; i < 8; i++) add(x + a * i, y + b * i);
  return out;
}
// The board as it would look with the lined-up moves already played.
export function ahead(map, queue) {
  const m = new Map(map); for (const { from, to } of queue) { const id = m.get(from); if (!id) continue; m.delete(from); const r = to[1]; if (id[1] === 'k' && from[0] === 'e' && 'gc'.includes(to[0]) && from[1] === r) { const [a, b] = to[0] === 'g' ? ['h', 'f'] : ['a', 'd']; if (m.get(a + r) === `${id[0]}r`) { m.delete(a + r); m.set(b + r, `${id[0]}r`); } } m.set(to, id[1] === 'p' && '18'.includes(r) ? `${id[0]}q` : id); } return m;
}
const PEN = (e) => (e.shiftKey ? 'var(--miss)' : e.altKey ? 'var(--great)' : e.metaKey || e.ctrlKey ? 'var(--brilliant)' : 'var(--accent)');
export class Board {
  constructor(el, { legal, onMove, waiting = () => null }) {
    // waiting() gives the colour that may line moves up right now, or null.
    Object.assign(this, { el, rules: legal, play: onMove, waiting, queue: [], real: new Map(), speed: 200, travel: 0, held: null, flipped: false, pieces: new Map(), sel: null, guides: [], drawn: new Map(), preview: null });
    this.squares = {};
    for (const f of FILES) for (let r = 1; r <= 8; r++) {
      const d = document.createElement('div');
      d.className = `sq ${(FILES.indexOf(f) + r) % 2 ? 'd' : 'l'}`; d.innerHTML = '<b class="file"></b><b class="rank"></b>';
      this.squares[f + r] = el.appendChild(d);
    }
    el.insertAdjacentHTML('beforeend', '<svg id="arrows" viewBox="0 0 8 8"></svg>');
    this.arrows = el.querySelector('#arrows');
    el.addEventListener('pointerdown', (e) => (e.button === 2 ? this.pen(e) : e.button === 0 && this.down(e)));
    el.addEventListener('contextmenu', (e) => e.preventDefault()); el.style.setProperty('--ms', '200ms');
    addEventListener('keydown', (e) => { if (e.key === 'Escape') this.cancel(); });
    this.layout();
  }
  xy(sq) { const x = FILES.indexOf(sq[0]), y = 8 - sq[1]; return this.flipped ? [7 - x, 7 - y] : [x, y]; }
  place(node, sq) { const [x, y] = this.xy(sq); node.style.transform = `translate(${x * 100}%,${y * 100}%)`; }
  layout() {
    for (const [s, n] of Object.entries(this.squares)) {
      this.place(n, s); const [x, y] = this.xy(s);
      n.firstChild.textContent = y === 7 ? s[0] : ''; n.lastChild.textContent = x === 0 ? s[1] : '';
    }
    for (const [s, p] of this.pieces) this.jump(p.node, s);
    if (this.marked) this.mark(...this.marked, false);
    if (this.stamped) this.stamp(...this.stamped, false);
    this.draw();
  }
  jump(node, sq) { node.style.transition = 'none'; this.place(node, sq); node.offsetWidth; node.style.transition = ''; }
  flip(v = !this.flipped) { this.flipped = v; this.layout(); }
  at(e) {
    const b = this.el.getBoundingClientRect();
    let x = Math.floor((e.clientX - b.left) / b.width * 8), y = Math.floor((e.clientY - b.top) / b.height * 8);
    if (x < 0 || y < 0 || x > 7 || y > 7) return null;
    if (this.flipped) { x = 7 - x; y = 7 - y; }
    return FILES[x] + (8 - y);
  }
  // King onto its own rook also castles.
  legal(sq) {
    const id = this.pieces.get(sq)?.id; if (id && this.waiting() === id[0]) return reach(id, sq, new Map([...this.pieces].map(([s, p]) => [s, p.id])));
    const to = this.rules(sq); if (id?.[1] === 'k' && sq[0] === 'e') for (const [g, h] of [['g', 'h'], ['c', 'a']]) if (to.includes(g + sq[1]) && this.pieces.get(h + sq[1])?.id === `${id[0]}r`) to.push(h + sq[1]); return to;
  }
  onMove(from, to) {
    const id = this.pieces.get(from)?.id, other = this.pieces.get(to)?.id; if (id?.[1] === 'k' && other === `${id[0]}r` && from[0] === 'e' && from[1] === to[1] && 'ah'.includes(to[0])) to = (to[0] === 'h' ? 'g' : 'c') + to[1];
    if (id && this.waiting() === id[0]) { this.queue.push({ from, to }); this.refresh(); this.onQueue?.(); return true; }
    return this.play(from, to);
  }
  // Takes the next lined-up move. The caller checks that it's still legal.
  take() { const m = this.queue.shift(); this.paintQueue(); return m; }
  cancel() { if (!this.queue.length) return false; this.queue = []; this.refresh(); return true; }
  refresh() { if (this.chess) this.set(this.chess, this.last); }
  paintQueue() { const on = new Set(this.queue.flatMap((m) => [m.from, m.to])); for (const [s, n] of Object.entries(this.squares)) n.classList.toggle('pre', on.has(s)); }
  set(chess, last) {
    this.chess = chess; this.last = last; this.real = new Map(); for (const row of chess.board()) for (const p of row) if (p) this.real.set(p.square, p.color + p.type);
    const want = ahead(this.real, this.queue), king = chess.isCheck() ? chess.findPiece({ type: 'k', color: chess.turn() })[0] : null, held = this.held; this.travel = 0;
    for (const [s, n] of Object.entries(this.squares)) n.classList.toggle('check', s === king); this.paintQueue();
    const spare = [], next = new Map();
    for (const [s, p] of this.pieces) want.get(s) === p.id ? next.set(s, p) : spare.push([s, p]);
    for (const [s, id] of want) {
      if (next.has(s)) continue;
      let i = spare.findIndex(([o, p]) => p.id === id && last && (o === last.from || o === last.to));
      if (i < 0) i = spare.findIndex(([, p]) => p.id === id);
      let p;
      if (i >= 0) { p = spare.splice(i, 1)[0][1]; if (p !== held?.p) { p.node.classList.add('moving'); setTimeout(() => p.node.classList.remove('moving'), this.speed + 40); this.place(p.node, s); this.travel = this.speed / 1000; } }
      else {
        const node = document.createElement('div'); node.className = 'piece'; node.innerHTML = pieceSvg(id[0], id[1]);
        this.el.append(node); p = { id, node }; this.jump(node, s);
      }
      next.set(s, p);
    }
    for (const [, p] of spare) { p.node.style.transitionDelay = `${this.travel * .55}s`; p.node.classList.add('gone'); setTimeout(() => p.node.remove(), 150 + this.speed); }
    this.pieces = next; this.drawn.clear(); this.guides = [];
    if (held && next.get(held.sq) === held.p) this.select(held.sq); else { this.held = null; this.select(null); } this.draw();
  }
  // A bar across one square, such as the king that was just checkmated.
  stamp(sq, text = '', pop = true) {
    this.el.querySelector('.stamp')?.remove(); this.stamped = sq ? [sq, text] : null; if (!sq) return;
    const [x, y] = this.xy(sq), n = document.createElement('div'); n.className = `stamp${pop ? ' pop' : ''}`; n.textContent = text;
    n.style.left = `${Math.max(15.5, Math.min(84.5, (x + .5) * 12.5))}%`; n.style.top = `${(y + .5) * 12.5}%`; this.el.append(n);
  }
  mark(move, label, pop = true) {
    this.marked = [move, label]; this.el.querySelector('.badge')?.remove();
    for (const [s, n] of Object.entries(this.squares)) {
      n.classList.toggle('last', !!move && (s === move.from || s === move.to));
      n.style.setProperty('--mark', label ? `var(--${label})` : '');
    }
    if (!move || !label) return;
    const b = document.createElement('div'), [x, y] = this.xy(move.to);
    b.className = `badge${pop ? ' pop' : ''}`; b.innerHTML = icon(label);
    b.style.left = `${Math.min(94, (x + 1) * 12.5 - 3.4)}%`; b.style.top = `${Math.max(.4, y * 12.5 - 2.6)}%`;
    this.el.append(b);
  }
  flash(sq, ok) { const n = this.squares[sq]; n.animate([{ boxShadow: `inset 0 0 0 99px ${ok ? '#81b64ccc' : '#fa412dcc'}` }, { boxShadow: 'inset 0 0 0 99px #0000' }], 320); }
  guide(list) { this.guides = list; this.draw(); }
  draw() {
    const user = [...this.drawn.values()];
    for (const [s, n] of Object.entries(this.squares)) { const c = this.drawn.get(s)?.color; n.classList.toggle('ink', !!c); n.style.setProperty('--ink-c', c ?? ''); }
    this.arrows.innerHTML = [...this.guides.map((g) => ({ ...g, cls: 'guide' })), ...user.filter((d) => d.to), ...(this.preview ? [{ ...this.preview, cls: 'preview' }] : [])]
      .map((d) => arrowSvg(this.xy(d.from), this.xy(d.to), d.color, d.cls)).join('');
  }
  // Right-drag draws an arrow, right-click tints a square; repeating the same mark removes it.
  pen(e) {
    const from = this.at(e), color = PEN(e); if (!from) return; e.preventDefault(); if (this.cancel()) return;
    const move = (ev) => { const to = this.at(ev); const p = to && to !== from ? { from, to, color } : null; if (p?.to !== this.preview?.to) { this.preview = p; this.draw(); } };
    const end = (ev) => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
      this.preview = null; const to = ev.type === 'pointerup' ? this.at(ev) : null;
      if (to) { const key = to === from ? from : from + to; this.drawn.get(key)?.color === color ? this.drawn.delete(key) : this.drawn.set(key, to === from ? { color } : { from, to, color }); }
      this.draw();
    };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
  select(sq) {
    this.sel = sq; const to = sq ? this.legal(sq) : [];
    for (const [s, n] of Object.entries(this.squares)) { n.classList.toggle('sel', s === sq); n.classList.toggle('hint', to.includes(s)); n.classList.toggle('take', to.includes(s) && this.pieces.has(s)); n.classList.toggle('soon', !!sq && this.waiting() === this.pieces.get(sq)?.id[0]); n.classList.remove('over'); }
    return to;
  }
  down(e) {
    const sq = this.at(e); if (!sq) return; if (this.onTap) { this.onTap(sq); return; }
    if (this.drawn.size) { this.drawn.clear(); this.draw(); }
    if (this.sel && this.sel !== sq && this.legal(this.sel).includes(sq)) { const from = this.sel; this.select(null); this.onMove(from, sq); return; }
    const again = this.sel === sq; if (!this.select(sq).length) { this.select(null); this.cancel(); return; }
    const p = this.pieces.get(sq); let moved = false, over = null, frame = 0, spot = e; this.held = { sq, p }; leaveGhost(this, p, sq);
    const follow = () => { frame = 0; const ev = spot, b = this.el.getBoundingClientRect(), u = b.width / 8; p.node.style.transform = `translate(${((ev.clientX - b.left) / u - .5) * 100}%,${((ev.clientY - b.top) / u - .5) * 100}%) scale(1.12)`; };
    const move = (ev) => {
      if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 3) return;
      moved = true; this.ghost?.classList.add('on'); p.node.classList.add('drag'); spot = ev; frame ||= requestAnimationFrame(follow);
      const now = this.at(ev); if (now !== over) { this.squares[over]?.classList.remove('over'); over = now; this.squares[over]?.classList.add('over'); }
    };
    const end = (ev) => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
      cancelAnimationFrame(frame); this.ghost?.remove(); const lost = this.held?.p !== p; this.held = null; if (lost) { p.node.classList.remove('drag'); this.refresh(); return; }
      if (!moved) { if (again) this.select(null); return; }
      const to = this.at(ev), ok = ev.type === 'pointerup' && this.legal(sq).includes(to);
      this.squares[over]?.classList.remove('over');
      if (ok) { this.jump(p.node, to); p.node.classList.remove('drag'); this.select(null); Promise.resolve(this.onMove(sq, to)).then((done) => { if (done === false) this.place(p.node, sq); }); }
      else { p.node.classList.remove('drag'); this.place(p.node, sq); }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
}
// A faint copy left on the starting square while a piece is carried.
function leaveGhost(board, p, sq) { board.ghost?.remove(); const g = board.ghost = document.createElement('div'); g.className = 'piece ghost'; g.innerHTML = p.node.innerHTML; board.el.append(g); board.jump(g, sq); }
