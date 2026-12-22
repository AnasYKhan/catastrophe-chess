// Talks UCI to the Stockfish worker. Searches run one at a time.
export class Engine {
  constructor(url = 'vendor/stockfish-19-lite-single.js') {
    this.worker = new Worker(url);
    this.waiters = [];
    this.queue = Promise.resolve();
    this.worker.onmessage = (e) => {
      const line = String(e.data);
      for (const w of [...this.waiters]) w(line);
    };
    this.ready = this.command('uci', (l) => l === 'uciok');
  }
  command(cmd, done, onLine) {
    return new Promise((resolve) => {
      const w = (line) => {
        onLine?.(line);
        if (done(line)) { this.waiters.splice(this.waiters.indexOf(w), 1); resolve(line); }
      };
      this.waiters.push(w);
      this.worker.postMessage(cmd);
    });
  }
  // The engine's own choice of move, used for bots that play below full strength.
  choose(fen, elo, ms = 350) {
    const run = async () => {
      await this.ready; for (const [k, v] of [['MultiPV', 1], ['UCI_LimitStrength', elo < 3100], ['UCI_Elo', Math.max(1320, Math.min(3190, elo))]]) this.worker.postMessage(`setoption name ${k} value ${v}`);
      this.worker.postMessage(`position fen ${fen}`); const l = await this.command(`go movetime ${ms}`, (x) => x.startsWith('bestmove')); this.worker.postMessage('setoption name UCI_LimitStrength value false'); return l.split(' ')[1];
    };
    const result = this.queue.then(run); this.queue = result.catch(() => {}); return result;
  }
  // Resolves to lines sorted best first; scores are from the side to move.
  analyse(fen, { depth = 14, multipv = 2, signal } = {}) {
    const run = async () => {
      await this.ready;
      if (signal?.aborted) return null;
      this.worker.postMessage(`setoption name MultiPV value ${multipv}`);
      this.worker.postMessage(`position fen ${fen}`);
      const lines = [];
      const stop = () => this.worker.postMessage('stop');
      signal?.addEventListener('abort', stop, { once: true });
      await this.command(`go depth ${depth}`, (l) => l.startsWith('bestmove'), (l) => {
        const p = parseInfo(l);
        if (p) lines[p.rank - 1] = p;
      });
      signal?.removeEventListener('abort', stop);
      return signal?.aborted ? null : lines.filter(Boolean);
    };
    const result = this.queue.then(run);
    this.queue = result.catch(() => {});
    return result;
  }
}

export function parseInfo(line) {
  if (!line.startsWith('info') || / (upper|lower)bound /.test(line)) return null;
  const s = line.match(/ score (cp|mate) (-?\d+)/);
  const pv = line.match(/ pv (.+)$/);
  if (!s || !pv) return null;
  return {
    rank: Number(line.match(/ multipv (\d+)/)?.[1] ?? 1),
    depth: Number(line.match(/ depth (\d+)/)?.[1] ?? 0),
    [s[1]]: Number(s[2]),
    pv: pv[1].trim().split(/\s+/),
  };
}
