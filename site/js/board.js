import { pieceSvg } from './pieces.js';
import { icon } from './icons.js';
import { arrowSvg } from './arrows.js';
const FILES = 'abcdefgh';
const PEN = (e) => (e.shiftKey ? 'var(--miss)' : e.altKey ? 'var(--great)' : e.metaKey || e.ctrlKey ? 'var(--brilliant)' : 'var(--accent)');
export class Board {
  constructor(el, { legal, onMove }) {
    Object.assign(this, { el, legal, onMove, flipped: false, pieces: new Map(), sel: null, guides: [], drawn: new Map(), preview: null });
    this.squares = {};
    for (const f of FILES) for (let r = 1; r <= 8; r++) {
      const d = document.createElement('div');
      d.className = `sq ${(FILES.indexOf(f) + r) % 2 ? 'd' : 'l'}`; d.innerHTML = '<b class="file"></b><b class="rank"></b>';
      this.squares[f + r] = el.appendChild(d);
    }
    el.insertAdjacentHTML('beforeend', '<svg id="arrows" viewBox="0 0 8 8"></svg>');
    this.arrows = el.querySelector('#arrows');
    el.addEventListener('pointerdown', (e) => (e.button === 2 ? this.pen(e) : e.button === 0 && this.down(e)));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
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
  set(chess, last) {
    const want = new Map();
    for (const row of chess.board()) for (const p of row) if (p) want.set(p.square, p.color + p.type);
    const spare = [], next = new Map();
    for (const [s, p] of this.pieces) want.get(s) === p.id ? next.set(s, p) : spare.push([s, p]);
    for (const [s, id] of want) {
      if (next.has(s)) continue;
      let i = spare.findIndex(([o, p]) => p.id === id && last && (o === last.from || o === last.to));
      if (i < 0) i = spare.findIndex(([, p]) => p.id === id);
      let p;
      if (i >= 0) { p = spare.splice(i, 1)[0][1]; this.place(p.node, s); }
      else {
        const node = document.createElement('div'); node.className = 'piece'; node.innerHTML = pieceSvg(id[0], id[1]);
        this.el.append(node); p = { id, node }; this.jump(node, s);
      }
      next.set(s, p);
    }
    for (const [, p] of spare) { p.node.classList.add('gone'); setTimeout(() => p.node.remove(), 150); }
    this.pieces = next; this.drawn.clear(); this.guides = []; this.select(null); this.draw();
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
      n.style.setProperty('--mark', label ? `var(--${label})` : 'var(--accent)');
    }
    if (!move || !label) return;
    const b = document.createElement('div'), [x, y] = this.xy(move.to);
    b.className = `badge${pop ? ' pop' : ''}`; b.innerHTML = icon(label);
    b.style.left = `${Math.min(94, (x + 1) * 12.5 - 3.4)}%`; b.style.top = `${Math.max(.4, y * 12.5 - 2.6)}%`;
    this.el.append(b);
  }
  guide(list) { this.guides = list; this.draw(); }
  draw() {
    const user = [...this.drawn.values()];
    for (const [s, n] of Object.entries(this.squares)) { const c = this.drawn.get(s)?.color; n.classList.toggle('ink', !!c); n.style.setProperty('--ink-c', c ?? ''); }
    this.arrows.innerHTML = [...this.guides.map((g) => ({ ...g, cls: 'guide' })), ...user.filter((d) => d.to), ...(this.preview ? [{ ...this.preview, cls: 'preview' }] : [])]
      .map((d) => arrowSvg(this.xy(d.from), this.xy(d.to), d.color, d.cls)).join('');
  }
  // Right-drag draws an arrow, right-click tints a square; repeating the same mark removes it.
  pen(e) {
    const from = this.at(e), color = PEN(e); if (!from) return; e.preventDefault();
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
    for (const [s, n] of Object.entries(this.squares)) { n.classList.toggle('sel', s === sq); n.classList.toggle('hint', to.includes(s)); n.classList.toggle('take', to.includes(s) && this.pieces.has(s)); n.classList.remove('over'); }
    return to;
  }
  down(e) {
    const sq = this.at(e); if (!sq) return;
    if (this.drawn.size) { this.drawn.clear(); this.draw(); }
    if (this.sel && this.sel !== sq && this.legal(this.sel).includes(sq)) { const from = this.sel; this.select(null); this.onMove(from, sq); return; }
    const again = this.sel === sq; if (!this.select(sq).length) { this.select(null); return; }
    const p = this.pieces.get(sq); let moved = false, over = null;
    const follow = (ev) => { const b = this.el.getBoundingClientRect(), u = b.width / 8; p.node.style.transform = `translate(${((ev.clientX - b.left) / u - .5) * 100}%,${((ev.clientY - b.top) / u - .5) * 100}%) scale(1.12)`; };
    const move = (ev) => {
      if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 4) return;
      moved = true; p.node.classList.add('drag'); follow(ev);
      const now = this.at(ev); if (now !== over) { this.squares[over]?.classList.remove('over'); over = now; this.squares[over]?.classList.add('over'); }
    };
    const end = (ev) => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
      if (!moved) { if (again) this.select(null); return; }
      const to = this.at(ev), ok = ev.type === 'pointerup' && this.legal(sq).includes(to);
      this.squares[over]?.classList.remove('over');
      if (ok) { this.jump(p.node, to); p.node.classList.remove('drag'); this.select(null); Promise.resolve(this.onMove(sq, to)).then((done) => { if (done === false) this.place(p.node, sq); }); }
      else { p.node.classList.remove('drag'); this.place(p.node, sq); }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
}
