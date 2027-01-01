/* The music of a game that is being played: the same live track as in the app (improvise in src/strudel.js).
   Nothing here knows the evaluation. While you play, the music may only tell what the board already shows:
   moves, captures, checks and how long a player thinks */
import {
  loadStrudel,
  plug,
  hit,
  improvise,
  OUTRO,
  limiter,
  beat,
  retune,
  real,
  instruments,
} from './src/strudel.js';
import { orchestra } from './orchestra.js';
import { read } from './moves.js';

const AHEAD = 0.15,
  /* how long the beat waits for the next page of Lichess */
  GRACE = 4000,
  /* and how long the silent player waits for the next game */
  IDLE = 60000;

let A,
  out,
  port,
  leave,
  idle,
  set = {} /* the genre, the volume and the knobs, as the panel sent them */,
  game = null /* { color, san, over } as the page last told it */,
  ply = [] /* moves that already sound */,
  queue = [] /* moves that wait for their beat */,
  jam = null,
  bar = null,
  ended = null /* the bar of the last move */,
  playing = false,
  starting = false,
  step = 0,
  when = 0;

const tell = (state) => port?.postMessage({ state });

function rig() {
  A = new AudioContext();
  out = A.createGain();
  out.gain.value = 0;
  out.connect(limiter(A));
}
const loud = (v, slow = 0.03) => out?.gain.setTargetAtTime(v / 100, A.currentTime, slow);

/* Classical plays recordings */
let band, wanted;
const players = async () =>
  instruments(await (band ||= orchestra(A).catch((e) => ((band = null), Promise.reject(e)))));
/* another genre, maybe in the middle of a game: the old one plays on until the new one is ready */
async function change(next) {
  wanted = next;
  if (playing && next.genre !== set.genre && real(next.genre)) {
    tell('loading');
    try {
      await players();
    } catch (e) {
      console.error(e);
      return tell('error');
    }
    if (wanted !== next) return;
    if (playing) tell('playing');
  }
  if (next.genre !== set.genre) jam = bar = null;
  set = next;
  beat(set, set.genre);
  /* the notes already written get the new places of the knobs */
  if (bar) retune([...bar.values()].flat());
  if (playing) loud(set.vol);
}

async function start() {
  if (playing || starting) return;
  clearTimeout(idle);
  starting = true;
  tell('loading');
  try {
    if (!A) rig();
    await A.resume();
    await loadStrudel();
    await plug(A, out);
    if (real(set.genre)) await players();
    beat(set, set.genre);
    /* the game may have ended, or the page may have gone, while the library was loading */
    if (!game || game.over || !port) return;
    step = 0;
    jam = bar = ended = null;
    when = A.currentTime + 0.1;
    playing = true;
    loud(set.vol);
    tell('playing');
  } catch (e) {
    console.error(e);
    tell('error');
  } finally {
    starting = false;
    if (!playing) rest();
  }
}
function rest() {
  clearTimeout(idle);
  idle = setTimeout(() => window.close(), IDLE);
}
function stop() {
  if (!playing) return;
  playing = false;
  rest();
  loud(0, 0.08);
  setTimeout(() => playing || starting || A.suspend(), 600);
}

/* the page sends the whole list of moves every time; what is new in it waits for a beat */
function take(g) {
  const old = game,
    known = [...ply, ...queue].map((p) => p.san),
    grows = old && !old.over && known.every((s, i) => s === g.san[i]),
    all = read(g.san);
  game = g;
  if (old?.over && g.over) return;
  if (grows) queue.push(...all.slice(known.length));
  else {
    const back = old && !old.over && g.san.every((s, i) => s === known[i]);
    ply = all;
    queue = [];
    bar = ended = null;
    if (back) jam?.recall(ply);
    else jam = null;
  }
  if (!g.over) start();
}

function tick() {
  while (playing && when < A.currentTime + AHEAD) {
    if (ended != null && step >= (ended + OUTRO) * 16) {
      stop();
      tell('over');
      return;
    }
    const s16 = 15 / set.bpm;
    let q = null,
      over = false;
    jam ||= improvise(game.color, ply, set.genre);
    if (step % 4 === 0 && queue.length) {
      q = queue.shift();
      ply.push(q);
      over = q.mate || (game.over && !queue.length);
    } else if (step % 16 === 0 && game.over && ended == null) {
      /* resigned, drawn or out of time: the last move once more, and the track plays out */
      if (!ply.length) {
        stop();
        tell('over');
        return;
      }
      q = { ...ply[ply.length - 1], cap: undefined, chk: false };
      over = true;
    }
    if (over && ended == null) ended = step >> 4;
    if (q || !bar || step % 16 === 0) bar = jam.bar(step >> 4, step % 16, q, { wait: true, over });
    for (const n of bar.get(step) || []) hit(n, when + (n.s - step) * s16, s16);
    step++;
    when += s16;
  }
}
new Worker('clock.js').onmessage = tick;

chrome.runtime.onConnect.addListener((p) => {
  if (p.name !== 'music') return;
  /* one game sounds at a time, the newest */
  if (port) {
    tell('taken');
    port.disconnect();
  }
  clearTimeout(leave);
  port = p;
  if (playing) tell('playing');
  p.onMessage.addListener((m) => {
    if (p !== port) return;
    if (m.set) {
      change(m.set);
    }
    if (m.game) take(m.game);
    if (m.stop) {
      stop();
      game = null;
    }
  });
  p.onDisconnect.addListener(() => {
    if (p !== port) return;
    port = null;
    leave = setTimeout(() => {
      stop();
      game = null;
    }, GRACE);
  });
});
