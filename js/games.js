// Real games from the public Chess.com and Lichess APIs. No keys, no accounts.
const DRAWS = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];
export function fromChesscom(g, user) {
  const mine = g.black.username.toLowerCase() === user.toLowerCase() ? 'black' : 'white', me = g[mine], foe = g[mine === 'white' ? 'black' : 'white'];
  return { pgn: g.pgn, color: mine, me: me.username, foe: foe.username, foeRating: foe.rating, speed: g.time_class, when: g.end_time * 1000, result: me.result === 'win' ? 'win' : DRAWS.includes(me.result) ? 'draw' : 'loss' };
}
export function fromLichess(g, user) {
  const name = (p) => p.user?.name ?? (p.aiLevel ? `Stockfish level ${p.aiLevel}` : 'Anonymous');
  const mine = g.players.black.user?.name.toLowerCase() === user.toLowerCase() ? 'black' : 'white', foe = g.players[mine === 'white' ? 'black' : 'white'];
  return { pgn: g.pgn, color: mine, me: name(g.players[mine]), foe: name(foe), foeRating: foe.rating, speed: g.speed, when: g.createdAt, result: !g.winner ? 'draw' : g.winner === mine ? 'win' : 'loss' };
}
async function get(url, headers) {
  let r; try { r = await fetch(url, { headers }); } catch { throw new Error('Could not reach the site. Check your connection and try again.'); }
  if (r.ok) return r;
  throw new Error(r.status === 404 ? 'No player by that name.' : r.status === 429 ? 'Too many requests. Wait a minute, then try again.' : `The site answered with an error (${r.status}).`);
}
// Returns a function that gives the next batch, newest first, and an empty list at the end.
export function gameSource(site, user, size = 20) {
  const u = encodeURIComponent(user.toLowerCase());
  if (site === 'lichess') {
    let until = null, done = false;
    return async () => {
      if (done) return [];
      const r = await get(`https://lichess.org/api/games/user/${u}?max=${size}&pgnInJson=true&perfType=ultraBullet,bullet,blitz,rapid,classical,correspondence${until ? `&until=${until}` : ''}`, { Accept: 'application/x-ndjson' });
      const raw = (await r.text()).trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
      if (raw.length < size) done = true; if (raw.length) until = raw.at(-1).createdAt - 1;
      return raw.filter((g) => g.pgn).map((g) => fromLichess(g, user));
    };
  }
  let months = null, spare = [];
  return async () => {
    months ??= (await (await get(`https://api.chess.com/pub/player/${u}/games/archives`)).json()).archives;
    while (spare.length < size && months.length) spare.push(...(await (await get(months.pop())).json()).games.filter((g) => g.rules === 'chess' && g.pgn).reverse().map((g) => fromChesscom(g, user)));
    return spare.splice(0, size);
  };
}
