/* Somebody else's game on Lichess, by its link: https://lichess.org/api#tag/Games
   No key and no account. The browser asks Lichess itself; Lichess holds the last 3 moves back,
   so that nobody can be helped with it */
const HOST = 'https://lichess.org/',
  QUIET = { referrerPolicy: 'no-referrer', credentials: 'omit' };

/* what a link leads to: { id, black, own } or { tv: channel }, null when it is not a game.
   12 characters instead of 8 is the address only the player sees: `own` */
export function address(text) {
  const path = /^(?:https?:\/\/)?(?:www\.)?lichess\.org\/([^?#\s]*)(?:[?#]\S*)?$/i.exec(text.trim())?.[1];
  if (path == null) return null;
  const tv = /^tv(?:\/([a-z]+))?\/?$/i.exec(path);
  if (tv) return { tv: tv[1] || 'best' };
  const m = /^(?:embed\/(?:game\/)?|game\/(?:export\/)?)?(\w{8})(\w{4})?(?:\/(white|black))?\/?$/.exec(path);
  return m && { id: m[1], own: !!m[2], black: m[3] === 'black' };
}
async function get(path, accept) {
  let r;
  try {
    r = await fetch(HOST + path, { ...QUIET, headers: { Accept: accept } });
  } catch {
    throw Error('Lichess does not answer. Check the connection and try again.');
  }
  if (r.status === 404) throw Error('There is no such game on Lichess.');
  if (r.status === 429) throw Error('Too many requests to Lichess. Try again in a minute.');
  if (!r.ok) throw Error('Lichess does not answer now. Try again later.');
  return r;
}
/* the game Lichess TV shows now */
export async function onTv(channel) {
  const all = await (await get('api/tv/channels', 'application/json')).json(),
    k = Object.keys(all).find((x) => x.toLowerCase() === channel.toLowerCase());
  if (!k) throw Error('There is no such channel on Lichess TV.');
  return all[k].gameId;
}
/* the game as it is now, in PGN with clocks */
export const pgnOf = async (id) =>
  (await get(`game/export/${id}?evals=false&literate=false&clocks=true`, 'application/x-chess-pgn')).text();

/* follows a game to its end. move({ n, fen, clock }): the position after n half-moves, from the first one on
   every connection, so known ones come again; end({ winner, status }); link(ok): the connection is lost or back */
export function follow(id, { move, end, link }) {
  let ctl,
    timer,
    fails = 0,
    done = false;
  const line = (o) => {
    if (o.status) {
      done = true;
      return end({ winner: o.winner, status: o.status.name });
    }
    if (!o.fen || o.id) return;
    const f = o.fen.split(' '),
      n = (f[5] - 1) * 2 + (f[1] === 'b');
    move({ n, fen: f[0], clock: f[1] === 'b' ? o.wc : o.bc });
  };
  async function run() {
    clearTimeout(timer);
    ctl?.abort();
    const c = (ctl = new AbortController());
    try {
      const r = await fetch(HOST + 'api/stream/game/' + id, { ...QUIET, signal: c.signal });
      if (!r.ok) throw Error(r.status);
      const from = r.body.getReader(),
        text = new TextDecoder();
      let rest = '';
      for (;;) {
        const { value, done: last } = await from.read();
        if (c !== ctl || done) return;
        if (last) break;
        const rows = (rest + text.decode(value, { stream: true })).split('\n');
        rest = rows.pop();
        if (fails) link(true);
        fails = 0;
        for (const s of rows) if (s.trim() && !done) line(JSON.parse(s));
      }
    } catch {}
    if (c !== ctl || done) return;
    if (++fails === 2) link(false);
    timer = setTimeout(run, Math.min(60, 2 ** fails) * 1000);
  }
  /* a sleeping phone or a lost network can leave a dead connection that looks alive */
  let hid = 0;
  const back = () => !done && run(),
    seen = () => {
      if (document.hidden) hid = Date.now();
      else if (hid && Date.now() - hid > 3e4) back();
    };
  addEventListener('online', back);
  document.addEventListener('visibilitychange', seen);
  run();
  return () => {
    done = true;
    clearTimeout(timer);
    ctl?.abort();
    removeEventListener('online', back);
    document.removeEventListener('visibilitychange', seen);
  };
}
