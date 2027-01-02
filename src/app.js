import { LINKS } from './links.js';
import { Chess } from '../vendor/chess.js';
import EVALS from './evals.js';
import { PORTRAITS, PLAIN, compose as portray } from './portrait.js';
import { VIEWS, strip, dress } from './viz.js';
import { BOARDS, SETS, LOOK, BOARD, SET, pieceFile, wear } from './look.js';
import { address, onTv, pgnOf, follow } from './lichess.js';
import { GAMES, PLAYERS, SHELF, SLUG } from './games.js';
import { codeHtml, roll as pianoroll, scope } from './code.js';
import {
  compose as track,
  beat,
  codeOf,
  notesOf,
  WAVE,
  wave,
  improvise,
  instruments,
  isStrudel,
  real,
  preset,
  retune,
  roles,
  OUTRO,
  loadStrudel,
  plug,
  render,
  limiter,
  hit,
} from './strudel.js';
const $ = (i) => document.getElementById(i),
  /* colours of the six pieces, filled in by the theme */
  COL = {};
const still = matchMedia('(prefers-reduced-motion:reduce)');
const SHAPE = {
  p: '<circle cx="20" cy="12" r="6"/><path d="M15 18h10l3 13H12z"/><path d="M9 31h22v5H9z"/>',
  n: '<path d="M11 31c0-8 7-10 6-15l-6 4-4-4 8-10 2-4 3 3c8 1 12 9 10 26z"/><path d="M9 31h23v5H9z"/><circle cx="17" cy="11" r="1"/>',
  b: '<circle cx="20" cy="5" r="2.5"/><path d="M20 8c8 6 9 12 4 18h-8c-5-6-4-12 4-18z"/><path d="M20 13v8M16.500 17h7" /><path d="M14 26h12l3 5H11zM9 31h22v5H9z"/>',
  r: '<path d="M10 5h5v4h3V5h4v4h3V5h5v9l-3 3v14H13V17l-3-3z"/><path d="M8 31h24v5H8z"/>',
  q: '<path d="M6 11l7 8 1-12 6 10 6-10 1 12 7-8-4 20H10z"/><circle cx="6" cy="9" r="2.200"/><circle cx="14" cy="6" r="2.200"/><circle cx="26" cy="6" r="2.200"/><circle cx="34" cy="9" r="2.200"/><path d="M9 31h22v5H9z"/>',
  k: '<path d="M18.500 2h3v3h3v3h-3v4h-3V8h-3V5h3z"/><path d="M20 12c4-4 14-2 13 5-1 5-4 8-5 14H12c-1-6-4-9-5-14-1-7 9-9 13-5z"/><path d="M9 31h22v5H9z"/>',
};
const svg = (p, c) =>
  `<svg viewBox="0 0 40 40" class="${c}" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">${SHAPE[p]}</svg>`;
const NAME = { p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King' };
const LINE = { p: 'highs', n: 'percussion', b: 'acid', r: 'bass', q: 'lead', k: 'harmony' };
/* from dark to bright, one tonic */
const MAJ = [0, 2, 4, 5, 7, 9, 11],
  MODES = [[0, 2, 3, 5, 7, 8, 11], [0, 2, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 9, 10], MAJ, MAJ];
/* Classical is written in Strudel now, as the other genres (genres.js). This was its old engine: a theme
   with rules of its own (score(), orch(), soundCl() and doStep() below). Nothing plays through it while every genre is in KITS */
const CL = () => S.gen === 'Classical' && !isStrudel(S.gen);
const mode = (l) => (CL() && l === 2 ? MAJ : MODES[l]);
const KEY = (l) =>
  'A ' +
  (CL()
    ? ['harmonic minor', 'minor', 'calm major', 'major', 'major, full orchestra']
    : ['harmonic minor', 'minor', 'Dorian', 'major', 'major, full beat'])[l];
const MOOD = ['Sinking', 'Worse', 'Even', 'Better', 'Winning'];
const GEN = {
  Techno: {
    bpm: 130,
    len: 16,
    hat: '..x...x...x...x.',
    bass: '..x...x...x...x.',
  },
  'Drum & Bass': {
    bpm: 172,
    len: 16,
    hat: 'x.x.x.x.x.x.x.x.',
    bass: 'x.....x...x.....',
  },
  Synthwave: {
    bpm: 104,
    len: 16,
    hat: 'x.x.x.x.x.x.x.x.',
    bass: 'x.x.x.x.x.x.x.x.',
  },
  Club: {
    bpm: 132,
    len: 16,
    hat: '..x...x...x...x.',
    bass: '..x...x...x...x.',
  },
  Portrait: {
    bpm: 88,
    len: 16,
    hat: '................',
    bass: 'x.......x.......',
  },
  Classical: {
    bpm: 96,
    len: 16,
    hat: '................',
    bass: 'x.......x.......',
  },
  Ambient: {
    bpm: 80,
    len: 16,
    hat: '................',
    bass: 'x...............',
  },
};
/* ---------- game -> score ---------- */
const xy = (s) => [s.charCodeAt(0) - 97, +s[1] - 1],
  VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
function path(m) {
  const [x, y] = xy(m.from),
    [X, Y] = xy(m.to),
    dx = X - x,
    dy = Y - y;
  if (m.piece === 'n') return [[x, y], Math.abs(dx) > 1 ? [X, y] : [x, Y], [X, Y]];
  const n = Math.max(Math.abs(dx), Math.abs(dy));
  return Array.from({ length: n + 1 }, (_, i) => [x + (dx / n) * i, y + (dy / n) * i]);
}
/* genres that are switched off for now: not in the lists, saved ones and links open in HOME instead.
   Empty the list to bring them back */
const HIDDEN = ['Portrait'],
  HOME = HIDDEN.includes('Portrait') ? 'Club' : 'Portrait',
  STYLES = Object.keys(GEN).filter((g) => !HIDDEN.includes(g)),
  home = () => ({ gen: HOME, bpm: GEN[HOME].bpm, len: GEN[HOME].len, ...preset(HOME) });
const S = {
  game: 0,
  /* how many legendary games there were when `game` was saved: the user's own are counted after them */
  known: 6,
  own: null,
  ply: 0,
  gen: 'Portrait',
  pov: 'w',
  bpm: 88,
  len: 8,
  vol: 80,
  /* the knobs of the beat, in %; see beat() in strudel.js */
  tuned: 0 /* 2: the knobs stand on the scale of the genres, those of the effects too; 3: Classical has them as well */,
  swing: 0,
  kick: 100,
  snare: 100,
  hats: 100,
  /* the knobs of the effects; see effects() in strudel.js */
  dist: 0,
  filt: 0,
  crush: 0,
  echo: 100,
  verb: 100,
  clk: false,
  mute: '',
  react: 30,
  live: '',
  on: 0,
  /* the Lichess game we are watching */
  watch: '',
  /* the game that was going on when the page was left: { live: its moves, pov } or { watch: its id, pov } */
  wait: null,
  lvl: 1,
  whole: false,
  pt: 0,
  pmute: '',
  viz: 'terrain',
  /* the code instead of the picture, in the genres made with Strudel */
  code: true,
  /* 1: has seen the abstract picture */
  pulse: 0,
  /* the add-on is on */
  vis: true,
  /* the evaluation beside the board */
  bar: true,
  flip: false,
  board: BOARD,
  men: SET,
};
/* genres made with Strudel: in a finished game the whole track is written before it plays */
const RV = () => isStrudel(S.gen) && !G?.live,
  PT = () => (S.gen === 'Portrait' || isStrudel(S.gen)) && !G?.live,
  /* in a live game it is written bar by bar while we play */
  LC = () => isStrudel(S.gen) && !!G?.live;
/* ranks count from the side we play for, so attacking climbs in pitch */
const degree = ([x, y]) => x + 2 * (S.pov === 'w' ? y : 7 - y);
const material = (fen) =>
  [...fen.split(' ')[0]].reduce(
    (s, c) => s + (VAL[c.toLowerCase()] || 0) * (c < 'a' ? 100 : -100) * (/[a-z]/i.test(c) ? 1 : 0),
    0,
  );
const plyOf = (m) => ({
  san: m.san,
  from: m.from,
  to: m.to,
  uci: m.from + m.to + (m.promotion || ''),
  piece: m.piece,
  color: m.color,
  cap: m.captured,
  chk: /[+#]/.test(m.san),
  mate: m.san.includes('#'),
  castle: m.san.startsWith('O-O'),
  promo: m.promotion,
  path: path(m),
  fen: m.after,
  mob: new Chess(m.after).moves().length,
});
function read(pgn) {
  const c = new Chess();
  c.loadPgn(pgn);
  const H = c.getHeaders(),
    h = c.history({ verbose: true });
  if (!h.length) throw Error('empty');
  const com = new Map(c.getComments().map((o) => [o.fen, o.comment])),
    inc = +(H.TimeControl || '').split('+')[1] || 0;
  const ply = h.map(plyOf);
  return clocks({
    H,
    ply,
    start: h[0].before,
    ev: [],
    med: 0,
    clocks: h
      .map((m) => /%clk\s+(\d+):(\d+):([\d.]+)/.exec(com.get(m.after) || ''))
      .map((t) => (t ? t[1] * 3600 + t[2] * 60 + +t[3] : null)),
    inc,
  });
}
function clocks(G) {
  const T = [];
  G.ply.forEach((p, i) => {
    const a = G.clocks[i - 2],
      b = G.clocks[i];
    p.think = a != null && b != null ? Math.max(0, a - b + G.inc) : null;
    if (p.think != null) T.push(p.think);
  });
  T.sort((a, b) => a - b);
  G.med = T.length > 4 ? Math.max(1, T[T.length >> 1]) : 0;
  return G;
}

/* evaluation: ev[i] = [centipawns for White, gap best/second in win%, best move] of position i */
const win = (cp) => 2 / (1 + Math.exp(-0.00368 * cp)) - 1;
const cpAt = (i) => (G.ev[i] ? G.ev[i][0] : material(i ? G.ply[i - 1].fen : G.start));
function judge() {
  G.ply.forEach((p, i) => {
    p.tag = '';
    const a = G.ev[i],
      b = G.ev[i + 1];
    if (p.mate) {
      p.tag = 'good';
      return;
    }
    if (!a || !b) return;
    const sg = p.color === 'w' ? 1 : -1,
      loss = sg * (win(a[0]) - win(b[0])),
      pr = G.ply[i - 1],
      nx = G.ply[i + 1],
      best = a[2] === p.uci;
    if (loss >= 0.28) {
      p.tag = 'bad';
      return;
    }
    const retake = pr?.cap && p.cap && pr.to === p.to;
    const sac =
      (best || loss < 0.05) &&
      !retake &&
      (nx ? nx.cap && nx.to === p.to : p.hang) &&
      VAL[p.piece] > VAL[p.cap || 'k'] + 1 &&
      sg * win(b[0]) > -0.1;
    if (sac || (best && a[1] >= 30 && !retake && !pr?.chk)) p.tag = 'good';
  });
}

/* one tempo from the first move to the last. false brings back what used to bend it: the clock of
   the game (with its checkbox in the settings), the sections of a portrait */
const STEADY = true;
let G,
  at = [],
  total = 0;
/* 16-step loop from the squares a piece crossed */
const PULSE = [3, 3, 4, 5, 6, 7, 9, 11];
function loop(p) {
  const n = p.path.length - 1,
    k = p.piece === 'n' ? 5 : PULSE[n],
    rot = p.piece === 'r' ? 0 : p.path[n][0] % 4,
    a = Array(16).fill(null);
  let j = 0;
  for (let i = 0; i < 16; i++) if ((i * k) % 16 < k) a[(i + rot) % 16] = degree(p.path[j++ % (n + 1)]);
  return a;
}
function layout() {
  let s = 0;
  if (!G.live)
    at = G.ply.map((p) => {
      const o = s;
      let k = 1;
      p.tf = 1;
      if (!STEADY && S.clk && G.med && p.think != null) {
        const r = p.think / G.med;
        k = r >= 1.8 ? 2 : 1;
        const w = G.ply
          .slice(Math.max(0, G.ply.indexOf(p) - 3))
          .filter((q, i) => i < 4 && q.think != null && G.ply.indexOf(q) <= G.ply.indexOf(p));
        p.tf = pace(
          w.map((q) => q.think),
          G.med,
        );
      }
      p.d = Math.max(2, S.len * k);
      s += p.d;
      return o;
    });
  if (!G.live) total = s;
  judge();
  const P = GEN[S.gen],
    none = () => Array(16).fill(null);
  let L = {
      p: [...P.hat].map((c) => (c === 'x' ? -1 : null)),
      n: none(),
      b: none(),
      r: [...P.bass].map((c) => (c === 'x' ? 0 : null)),
      q: none(),
      k: none().fill(0, 0, 1),
    },
    age = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
    prog = 0,
    /* the mood and the tension of the music do not know the evaluation: it is only for the eyes */
    lvl = 2,
    e = 0;
  const alive = (fen) =>
    [...'pnbrqk'].filter((c) => fen.split(' ')[0].includes(S.pov === 'w' ? c.toUpperCase() : c)).join('');
  G.v0 = { L, age, prog, lvl, e, alive: 'pnbrqk' };
  G.ply.forEach((p, i) => {
    p.mine = p.color === S.pov;
    if (p.mine) {
      age = Object.fromEntries(Object.entries(age).map(([k, v]) => [k, v + 1]));
      age[p.piece] = 0;
      if (p.piece === 'k' || p.castle) prog = p.path[p.path.length - 1][0] % 4;
      if (p.piece !== 'k') L = { ...L, [p.piece]: loop(p) };
      if (p.promo) L = { ...L, [p.promo]: loop({ ...p, piece: p.promo }) };
    }
    p.v = { L, age, prog, lvl, e, alive: alive(p.fen) };
  });
  if (PT()) {
    G.P = (S.game < GAMES.length && PORTRAITS[S.game]) || PLAIN;
    /* without the evaluation and the marks of good and bad moves */
    const g = G.ply.map((p) => ({ ...p, e: 0, tag: '', give: false })),
      res = { '1-0': 'w', '0-1': 'b' }[G.H.Result];
    G.M = RV()
      ? track(g, S.whole ? 'a' : S.pov, S.gen, res)
      : portray(g, S.whole ? 'a' : S.pov, G.P, playing ? G.M?.d : null);
    at = G.M.seg.map((x) => x.s);
    total = G.M.total;
    G.ply.forEach((p, i) => (p.d = G.M.d[i]));
  }
  if (STEADY) {
    tf = want(0);
    tempo();
  }
}
let SC = MODES[2];
/* fast moves push the tempo up, long thinks pull it down */
const pace = (ts, med) =>
  ts.length
    ? Math.min(
        1.35,
        Math.max(
          0.72,
          2 ** ((-0.25 * ts.reduce((s, t) => s + Math.log2(Math.max(0.25, t / med)), 0)) / ts.length),
        ),
      )
    : 1;
function want(i) {
  if (STEADY) return (PT() && G.M.pulse) || 1;
  if (PT()) return G.M.seg[Math.max(0, i)].tempo;
  if (!S.clk) return 1;
  if (!G.live) return G.ply[i]?.tf || 1;
  const mine = G.times.filter((t, j) => t > 0 && G.ply[j]?.color === S.pov),
    o = [...mine].sort((a, b) => a - b),
    med = o.length > 4 ? Math.min(20, Math.max(3, o[o.length >> 1])) : 8,
    w = mine.slice(-3);
  if (G.turn && G.t0) {
    const e = (performance.now() - G.t0) / 1000;
    if (e > med) return pace([e, e, ...w.slice(-1)], med);
  }
  return pace(w, med);
}
let tf = 1;
/* one sixteenth in seconds */
const unit = () => 15 / (S.bpm * tf);
const stepLen = (i) => {
  if (STEADY) tf = want(i);
  else tf += (want(i) - tf) * (PT() ? 0.2 : 0.08);
  return unit();
};
const midi = (d, base) => {
    const o = Math.floor(d / 7);
    return base + 12 * o + SC[((d % 7) + 7) % 7];
  },
  hz = (m) => 440 * 2 ** ((m - 69) / 12);
function figure(p) {
  const n = p.path.length,
    D = 4;
  if (p.piece === 'n') return [0, 1.5, 3];
  let g = 1;
  while (g * n > D) g /= 2;
  return p.path.map((_, i) => i * g);
}

/* ---------- what sounded, for the pictures ----------
   a portrait is written in advance; other styles are improvised, so their notes are logged as they are played */
let LOG = [],
  NOW = { s: 0, t: 0, d: 1 },
  WHO = 'acc';
function mark(row, m, t, dur, v) {
  if (!playing || PT() || A instanceof OfflineAudioContext) return;
  LOG.push({
    row,
    m,
    s: NOW.s + Math.max(0, t - NOW.t) / NOW.d,
    len: Math.max(0.5, dur / NOW.d),
    v: Math.min(1, v),
  });
}

/* ---------- synths ---------- */
let A,
  out,
  B = {},
  noise;
function rig(ctx) {
  A = ctx;
  const g = (v, to) => {
    const n = A.createGain();
    n.gain.value = v;
    n.connect(to);
    return n;
  };
  const lim = limiter(A);
  /* the abstract picture listens here */
  B.ear = A.createAnalyser();
  B.ear.fftSize = 2048;
  B.ear.smoothingTimeConstant = 0.6;
  lim.connect(B.ear);
  B.ch = {};
  out = g(S.vol / 100, lim);
  B.drum = g(0.62, out);
  B.tone = A.createBiquadFilter();
  B.tone.type = 'lowpass';
  B.tone.frequency.value = 6500;
  B.tone.Q.value = 0.8;
  B.tone.connect(out);
  B.duck = g(0.8, B.tone);
  B.pad = g(0.55, B.duck);
  B.lead = g(0.72, B.duck);
  const len = A.sampleRate * 2.6,
    ir = A.createBuffer(2, len, A.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  }
  const cv = A.createConvolver();
  cv.buffer = ir;
  cv.connect(g(0.35, B.duck));
  B.verb = g(1, cv);
  const dl = A.createDelay(2),
    fb = g(0.42, dl),
    hp = A.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 500;
  B.dl = dl;
  B.dly = g(1, dl);
  dl.connect(hp);
  hp.connect(fb);
  hp.connect(g(0.5, B.duck));
  noise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  tempo();
}
function tempo() {
  if (A) B.dl.delayTime.setTargetAtTime(unit() * 3, A.currentTime, 0.02);
}
const osc = (type, f, t, end, to, det = 0) => {
  const o = A.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.detune.value = det;
  o.connect(to);
  o.start(t);
  o.stop(end);
  return o;
};
function amp(t, a, peak, dec, to) {
  peak = Math.max(0.001, peak * EV);
  const g = A.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0008, t + a + dec);
  g.connect(to);
  return g;
}
function filt(type, f, q, to) {
  const n = A.createBiquadFilter();
  n.type = type;
  try {
    n.frequency.automationRate = 'k-rate';
    n.Q.automationRate = 'k-rate';
  } catch {}
  n.frequency.value = f;
  n.Q.value = q;
  n.connect(to);
  return n;
}
function hiss(t, dur, peak, type, f, q, to) {
  const s = A.createBufferSource();
  s.buffer = noise;
  s.connect(filt(type, f, q, amp(t, 0.002, peak, dur, to)));
  s.start(t, Math.random());
  s.stop(t + dur + 0.05);
}
function chan(pan, wet, echo) {
  const id = [pan, wet, echo].join();
  return (B.ch[id] ||= mkchan(pan, wet, echo));
}
function mkchan(pan, wet, echo) {
  const p = A.createStereoPanner();
  p.pan.value = pan;
  p.connect(B.lead);
  if (wet) {
    const g = A.createGain();
    g.gain.value = wet;
    p.connect(g);
    g.connect(B.verb);
  }
  if (echo) {
    const g = A.createGain();
    g.gain.value = echo;
    p.connect(g);
    g.connect(B.dly);
  }
  return p;
}
function kick(t) {
  mark('acc', 36, t, 0.15, 0.8);
  const o = osc('sine', 165, t, t + 0.36, amp(t, 0.001, 1, 0.32, B.drum));
  o.frequency.exponentialRampToValueAtTime(46, t + 0.09);
  hiss(t, 0.015, 0.3, 'highpass', 2000, 0.5, B.drum);
  const g = B.duck.gain;
  g.setValueAtTime(0.25, t);
  g.linearRampToValueAtTime(0.8, t + 0.22);
}
const snap = (d, c) => {
  for (const x of [0, 1, -1, 2, -2]) if ([0, 2, 4].includes((((d + x - c) % 7) + 7) % 7)) return d + x;
  return d;
};
const theme = (title, by, st) => ({ title, by, st });
/* the composer: contour comes from the squares our pieces crossed */
function compose(g) {
  const own = g.ply.filter((p) => p.color === S.pov).slice(-6),
    C = own.flatMap((p) => p.path.map(degree));
  if (C.length < 4) C.push(0, 2, 4, 7, 5, 4);
  const R = [
      [
        [8, 4, 4],
        [6, 2, 8],
      ],
      [
        [6, 2, 4, 4],
        [4, 4, 8],
      ],
      [
        [4, 4, 4, 4],
        [6, 2, 8],
      ],
      [
        [2, 2, 4, 4, 4],
        [6, 2, 8],
      ],
      [
        [2, 2, 2, 2, 4, 4],
        [4, 4, 8],
      ],
    ],
    CH = [
      [0, 3, 4, 0],
      [0, 5, 3, 4],
      [0, 5, 3, 4],
      [0, 4, 5, 3],
      [0, 3, 4, 0],
    ],
    mid = [1, 2, 4, 6, 8];
  return theme(
    'Theme built from the moves of the game',
    '',
    R.map((r, l) => {
      const mel = [];
      let j = 0,
        d = mid[l];
      for (let b = 0; b < 4; b++) {
        let s = b * 16;
        const c = CH[l][b];
        r[b % 2].forEach((len, i) => {
          const step = Math.max(-2, Math.min(2, C[(j + 1) % C.length] - C[j % C.length]));
          j++;
          d += step || (d > mid[l] ? -1 : 1);
          if (Math.abs(d - mid[l]) > 4) d = mid[l] + Math.sign(d - mid[l]) * 2;
          if (s % 8 === 0 || len >= 8) d = snap(d, c);
          mel.push({ s, d, len });
          s += len;
        });
      }
      return { ch: CH[l], mel };
    }),
  );
}
let TH;
function chooseTheme(g) {
  TH = compose(g);
  $('tht').textContent = TH.title;
}

/* ---------- orchestra ---------- */
const SMP = {
    violin: 'G3 C4 G4 C5 G5 C6 E6',
    cello: 'C2 G2 D3 A3 E4 B4',
    flute: 'C4 A4 E5 A5 E6',
    contrabass: 'G1 C2 E2 A2',
    harp: 'F2 C3 G3 D4 A4 E5 B5 F6',
    piano: 'C2 G2 D3 A3 E4 B4 Fs5 C6 G6',
    'french-horn': 'G2 D3 A3 C4 D5',
  },
  BUF = {};
let loading;
const n2m = (n) =>
  ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[n[0]] + (n[1] === 's' ? 1 : 0) + 12 * (+n.slice(-1) + 1);
function orchestra() {
  return (loading ||= (async () => {
    const all = Object.entries(SMP).flatMap(([i, s]) => s.split(' ').map((n) => [i, n]));
    let k = 0;
    await Promise.all(
      all.map(async ([i, n]) => {
        const a = await (await fetch(`./orch/${i}-${n}.mp3`)).arrayBuffer(),
          b = await new Promise((y, x) => A.decodeAudioData(a, y, x)),
          d = b.getChannelData(0);
        let pk = 0;
        for (let j = 0; j < d.length; j++) pk = Math.max(pk, Math.abs(d[j]));
        let on = 0;
        while (on < d.length && Math.abs(d[on]) < pk * 0.04) on++;
        let q = 0,
          e = Math.min(d.length, on + b.sampleRate);
        for (let j = on; j < e; j++) q += d[j] * d[j];
        (BUF[i] ||= []).push({
          m: n2m(n),
          b,
          on: Math.max(0, on / b.sampleRate - 0.005),
          g: Math.min(0.12 / Math.sqrt(q / (e - on)), (1 / pk) * 1.4),
        });
        $('who').textContent = `Instruments: ${++k} of ${all.length}`;
      }),
    );
    $('who').textContent = '';
  })().catch((e) => {
    loading = null;
    $('who').textContent = 'The instruments did not load';
    throw e;
  }));
}
const BOW = {
    violin: 0.07,
    cello: 0.06,
    contrabass: 0.04,
    flute: 0.04,
    'french-horn': 0.05,
    piano: 0.002,
    harp: 0.002,
  },
  LEV = { violin: 0.8, cello: 0.9, contrabass: 1.1, flute: 0.6, 'french-horn': 0.8, piano: 1.25, harp: 1 };
function inst(i, m, t, dur, vel, pan = 0, trem) {
  const L = BUF[i],
    g = A.createGain(),
    at = Math.min(BOW[i], dur * 0.4),
    pl = i === 'piano' || i === 'harp',
    rel = pl ? 0.35 : 0.16;
  mark(WHO, m, t, dur, vel * 1.3);
  t = Math.max(A.currentTime, t + (Math.random() - 0.5) * 0.012);
  vel *= LEV[i] * 1.3 * EV;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vel, t + at);
  g.gain.setValueAtTime(vel, t + Math.max(at, dur));
  g.gain.linearRampToValueAtTime(0, t + Math.max(at, dur) + rel);
  g.connect(chan(pan, 0.7, 0));
  let dst = g;
  if (trem) {
    dst = A.createGain();
    dst.gain.value = 0.65;
    const o = osc(
      'sine',
      7.5,
      t,
      t + dur + rel,
      (() => {
        const d = A.createGain();
        d.gain.value = 0.35;
        d.connect(dst.gain);
        return d;
      })(),
    );
    dst.connect(g);
  }
  if (!L) {
    osc('triangle', hz(m), t, t + dur + rel, filt('lowpass', 1800, 0.5, dst));
    return;
  }
  const s = L.reduce((a, b) => (Math.abs(b.m - m) < Math.abs(a.m - m) ? b : a)),
    n = A.createBufferSource(),
    v = A.createGain();
  v.gain.value = s.g;
  n.buffer = s.b;
  n.playbackRate.value = 2 ** ((m - s.m) / 12);
  n.connect(v);
  v.connect(dst);
  n.start(t, s.on);
  n.stop(t + dur + rel + 0.05);
}
const PLAYER = { p: 'piano', n: 'flute', b: 'cello', r: 'french-horn', q: 'violin', k: 'violin' },
  SOLO = { p: 69, n: 69, b: 57, r: 57, q: 69, k: 69 },
  SEAT = { p: -0.1, n: 0.25, b: 0.35, r: 0.15, q: -0.35, k: -0.3 };
/* one bar of the score: line -> notes {s,d,len,o:base}, in sixteenths */
let carrier = '';
function score(bar, V, live) {
  const l = V.lvl,
    st = TH.st[l],
    b = bar % 4,
    c = st.ch[b],
    lo = c > 3 ? c - 7 : c,
    al = V.alive,
    O = {},
    put = (p, s, d, len, v = 1, o) => (O[p] ||= []).push({ s, d, len, v, o });
  const pick1 = [...'qnbrpk'].filter((p) => al.includes(p)).sort((x, y) => V.age[x] - V.age[y])[0] || 'k',
    lead = live && bar % 4 && al.includes(carrier) ? carrier : pick1,
    mel = st.mel.filter((m) => m.s >> 4 === b).map((m) => ({ ...m, s: m.s % 16 }));
  if (live) carrier = lead;
  for (const m of mel) put(lead, m.s, m.d, m.len, 1.25, 'solo');
  for (const x of [0, 2, 4]) put('k', 0, (c + x) % 7, 16, l ? 0.42 : 0.36, 'pad');
  if (al.includes('p'))
    ({
      0: () => [4, 12].forEach((s) => [0, 2, 4].forEach((x) => put('p', s, lo + x, 3, 0.4, 'acc'))),
      1: () => [0, 2, 4, 2].forEach((x, i) => put('p', i * 4, lo + x, 4, 0.5, 'acc')),
      2: () =>
        [0, 4, 2, 4, 0, 4, 2, 4].forEach((x, i) => put('p', i * 2, lo + x, 2, i % 4 ? 0.42 : 0.6, 'acc')),
      3: () =>
        [0, 4, 7, 9, 7, 4, 2, 4].forEach((x, i) => put('p', i * 2, lo + x, 2, i % 4 ? 0.45 : 0.65, 'acc')),
      4: () =>
        [0, 2, 4, 7, 9, 7, 4, 2, 0, 2, 4, 7, 9, 11, 9, 7].forEach((x, i) =>
          put('p', i, lo + x, 1.6, i % 4 ? 0.42 : 0.65, 'acc'),
        ),
    })[l]();
  if (al.includes('r') && lead !== 'r')
    (l === 4
      ? [
          [0, 0, 4],
          [4, 2, 4],
          [8, 4, 4],
          [12, 2, 4],
        ]
      : l === 0
        ? [
            [0, 0, 3],
            [6, 0, 2],
            [8, 0, 6],
          ]
        : [
            [0, 0, 8],
            [8, 4, 8],
          ]
    ).forEach(([s, x, n]) => put('r', s, lo + x, n, 0.8, 'bass'));
  if (al.includes('b') && lead !== 'b')
    (l === 4
      ? [
          [0, 2, 4],
          [4, 4, 4],
          [8, 7, 8],
        ]
      : l === 0
        ? [[0, 0, 16]]
        : [
            [0, 2, 8],
            [8, 4, 8],
          ]
    ).forEach(([s, x, n]) => put('b', s, lo + x, n, 0.5, 'mid'));
  if (al.includes('n') && lead !== 'n' && b % 2)
    (l > 1
      ? [
          [10, 7, 2],
          [12, 9, 2],
          [14, 7, 2],
        ]
      : [[8, 4, 8]]
    ).forEach(([s, x, n]) => put('n', s, lo + x, n, 0.45, 'solo'));
  if (al.includes('q') && lead !== 'q') {
    if (l > 2) for (const m of mel) put('q', m.s, m.d + (l === 4 ? 7 : -2), m.len, 0.45, 'solo');
    else put('q', 0, c + (c > 2 ? 0 : 4), 16, 0.28, 'solo');
  }
  return O;
}
let LV,
  barO,
  barN = -1;
function orch(s, t, s16, V, quiet) {
  const k = s % 16;
  if (!LV || k === 0) {
    LV = V;
    if (s % 64 === 0) TH = compose({ ply: G.ply.slice(0, Math.max(4, cur + 1)) });
  }
  SC = mode(LV.lvl);
  if (k === 0 || barN !== s >> 4 || !barO) {
    barO = score(s >> 4, LV, 1);
    barN = s >> 4;
  }
  const l = LV.lvl;
  for (const p in barO) {
    if (S.mute.includes(p) || (quiet && p !== 'k')) continue;
    for (const n of barO[p])
      if (n.s === k) {
        const dur = n.len * s16 * (n.o === 'solo' ? 0.97 : 0.92),
          v = n.v * (0.78 + (0.32 * (V.e + 1)) / 2) * (k % 8 ? 0.92 : 1);
        WHO = n.o === 'pad' ? 'stage' : n.o === 'solo' ? S.pov : 'acc';
        if (n.o === 'pad') {
          inst('violin', midi(n.d, 57), t, dur, v, SEAT.k, !l);
          if (l > 2 || (p === 'k' && n.d < 3)) inst('cello', midi(n.d, 45), t, dur, v * 0.8, 0.3);
        } else if (n.o === 'acc') inst('piano', midi(n.d, 57) - (n.d > 9 ? 12 : 0), t, dur + 0.12, v, SEAT.p);
        else if (n.o === 'bass') inst('contrabass', midi(n.d, 33) + (n.d < 0 ? 12 : 0), t, dur, v, 0.4);
        else if (n.o === 'mid') inst('cello', midi(n.d, 45), t, dur, v, SEAT.b);
        else {
          const m = midi(n.d, SOLO[p]) - (p === 'b' && n.d > 6 ? 12 : p === 'r' && n.d > 7 ? 12 : 0);
          inst(PLAYER[p], m, t, dur, v, SEAT[p]);
          if (p === 'k') inst('cello', m - 24, t, dur, v * 0.6, 0.3);
        }
      }
  }
  WHO = 'acc';
  if (l === 4 && k === 0 && (s >> 4) % 2 === 0) timp(t, midi(TH.st[4].ch[(s >> 4) % 4] % 7, 33), 0.4);
}
function timp(t, m, v) {
  mark('stage', m, t, 0.4, v);
  const f = hz(m < 40 ? m + 12 : m),
    o = osc('sine', f * 1.25, t, t + 1.1, amp(t, 0.004, v, 0.95, B.drum));
  o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
  osc('sine', f * 1.5, t, t + 0.5, amp(t, 0.003, v * 0.3, 0.4, B.drum));
  hiss(t, 0.05, v * 0.3, 'lowpass', 500, 0.7, B.drum);
}
function tutti(t, tones, dur, v) {
  tones.forEach((m, i) => {
    inst('violin', m + (i ? 0 : 12), t, dur, v, -0.3);
    inst('cello', m - 12, t, dur, v, 0.3);
    inst('french-horn', m - 12, t, dur, v * 0.8, 0.1);
  });
  inst('contrabass', tones[0] - 24, t, dur, v * 1.2, 0.4);
}
const triad = (c, b = 57) => [0, 2, 4].map((x) => midi(c + x, b));
function soundCl(p, t, s16, solo) {
  const mine = p.mine ?? true,
    l = p.v?.lvl ?? 2,
    i = solo || mine ? PLAYER[p.piece] : 'harp',
    d = p.path.map(degree).map((x) => (x > 9 ? x - 7 : x)),
    gap = s16 * (d.length > 4 ? 0.5 : 1);
  if (solo || !S.mute.includes(p.piece)) {
    const c = TH.st[l].ch[barN >= 0 ? barN % 4 : 0];
    d[d.length - 1] = snap(d[d.length - 1], c);
    d.forEach((x, j) =>
      inst(
        i,
        midi(x, SOLO[p.piece]) - (p.piece === 'b' || p.piece === 'r' ? (x > 5 ? 12 : 0) : 0),
        t + j * gap,
        gap * (j === d.length - 1 ? 4 : 1.1),
        solo ? 1 : mine ? 0.4 : 0.6,
        mine ? -0.4 : 0.6,
      ),
    );
  }
  if (solo) return;
  const dim = [56, 59, 62, 65];
  if (p.mate) {
    const w = mine;
    SC = w ? MAJ : MODES[0];
    tutti(t, triad(4), s16 * 7, 0.7);
    timp(t, 40, 0.7);
    for (let j = 0; j < 8; j++) timp(t + j * s16, 40, 0.15 + j * 0.06);
    tutti(t + s16 * 8, triad(0), 3.2, 0.8);
    timp(t + s16 * 8, 33, 0.9);
    if (w) for (let j = 0; j < 8; j++) inst('harp', midi(j * 2, 57), t + s16 * 8 + j * 0.05, 1.5, 0.6, 0.2);
    return;
  }
  if (p.cap) timp(t, p.cap === 'q' ? 33 : p.cap === 'r' ? 35 : 40, 0.3 + VAL[p.cap] * 0.05);
  if (p.castle)
    [0, 2, 4, 7, 9, 11].forEach((x, j) => inst('harp', midi(x, 57), t + j * s16 * 0.75, 1.4, 0.7, 0.2));
  if (p.promo) for (let j = 0; j < 10; j++) inst('harp', midi(j, 69), t + (j * s16) / 2, 0.8, 0.7, 0.2);
  if (p.chk) tutti(t, [midi(4, 57), midi(6, 57)], s16 * 1.5, mine ? 0.4 : 0.5);
  if (p.tag === 'good') {
    if (mine) {
      tutti(t, triad(0), s16 * 6, 0.65);
      timp(t, 33, 0.8);
      hiss(t, 1.6, 0.1, 'highpass', 5000, 0.5, B.drum);
      for (let j = 0; j < 8; j++) inst('harp', midi(j * 2, 57), t + j * 0.045, 1.2, 0.6, 0.2);
    } else {
      tutti(t, dim, s16 * 5, 0.5);
      timp(t, 39, 0.7);
    }
  }
  if (p.tag === 'bad') {
    if (mine) {
      tutti(t, dim, s16 * 6, 0.55);
      timp(t, 39, 0.8);
      for (let j = 0; j < 6; j++) inst('cello', midi(7 - j, 45), t + (2 + j) * s16, s16 * 1.5, 0.6, 0.3);
    } else for (let j = 0; j < 8; j++) inst('flute', midi(j, 69), t + (j * s16) / 2, s16 * 0.7, 0.5, 0.25);
  }
}
/* everything that happens on one sixteenth; i = index of the current ply */
let H = null,
  EV = 1;
const sharp = () => S.react >= 60,
  glow = (e) => 750 * 24 ** ((e + 1) / 2);
function hear(V, s) {
  if (!H || s % 32 === 0) {
    const l = H ? H.lvl + Math.sign(V.lvl - H.lvl) : V.lvl;
    H = { ...V, lvl: l, pos: V.lvl };
    vis.push({ t: when, heard: H });
  } else H.e = V.e;
  return H;
}
/* a move is a light touch over the texture; mate always sounds in full */
function touch(p, t, s16) {
  EV = p.mate ? 1 : Math.min(1, (S.react / 100) * (p.tag ? 1.6 : 1));
  WHO = p.color;
  if (EV > 0.02) soundCl(p, t, s16);
  WHO = 'acc';
  EV = 1;
}
/* synth voices of the 2020 portrait */
const NET = {
  pluck(t, m, d, v, p) {
    const o = chan(p, 0.18, 0.3),
      f = hz(m),
      l = filt('lowpass', 900, 4, amp(t, 0.003, 0.3 * v, Math.max(0.16, d * 1.1), o));
    l.frequency.setValueAtTime(900 + 4200 * v, t);
    l.frequency.exponentialRampToValueAtTime(700, t + 0.18);
    osc('sawtooth', f, t, t + d * 1.2 + 0.2, l, -6);
    osc('square', f, t, t + d * 1.2 + 0.2, l, 6);
  },
  glass(t, m, d, v, p) {
    const o = chan(p, 0.4, 0.12),
      f = hz(m),
      a = amp(t, 0.006, 0.62 * v, Math.max(0.5, d * 1.6), o),
      c = osc('sine', f, t, t + d * 1.6 + 0.6, a),
      g = A.createGain();
    g.gain.setValueAtTime(f * 1.4 * v, t);
    g.gain.exponentialRampToValueAtTime(f * 0.08, t + 0.5);
    g.connect(c.frequency);
    osc('sine', f * 2, t, t + d * 1.6 + 0.6, g);
    osc('triangle', f, t, t + d * 1.6 + 0.6, amp(t, 0.02, 0.2 * v, Math.max(0.4, d * 1.4), o));
  },
  sub(t, m, d, v) {
    const f = hz(m),
      l = filt('lowpass', 420, 3, amp(t, 0.005, 0.62 * v, d + 0.06, B.duck));
    osc('sawtooth', f * 2, t, t + d + 0.12, l);
    osc('sine', f, t, t + d + 0.12, l);
  },
  synpad(t, m, d, v, p) {
    const g = A.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.13 * v, t + d * 0.25);
    g.gain.setValueAtTime(0.13 * v, t + d * 0.8);
    g.gain.linearRampToValueAtTime(0, t + d * 1.15);
    g.connect(B.pad);
    g.connect(B.verb);
    const l = filt('lowpass', 1300, 0.8, g);
    for (const x of [-11, 11]) osc('sawtooth', hz(m), t, t + d * 1.2, l, x);
  },
  kick(t) {
    kick(t);
  },
  clap(t, m, d, v) {
    hiss(t, 0.15, 0.7 * v, 'bandpass', 1700, 0.9, B.drum);
    hiss(t + 0.012, 0.1, 0.4 * v, 'bandpass', 2400, 0.9, B.drum);
  },
  hat(t, m, d, v) {
    hiss(t, 0.04, 0.4 * v, 'highpass', 8500, 0.7, B.drum);
  },
  hit(t, m, d, v) {
    const o = osc('triangle', 300, t, t + 0.4, amp(t, 0.002, v, 0.3, B.drum));
    o.frequency.exponentialRampToValueAtTime(50, t + 0.28);
    hiss(t, 0.2, v * 0.6, 'bandpass', 2200, 0.8, B.drum);
  },
};
/* portrait: the piece is already written, just play its notes */
function playNotes(L, t, s16, base) {
  B.tone.frequency.setTargetAtTime(18000, t, 0.05);
  for (const n of L) {
    if (S.pmute.includes(n.row[0])) continue;
    const x = t + (n.s - base) * s16;
    if (n.val) hit(n, x, s16);
    else if (n.i === 'timp') timp(x, n.m, n.v);
    else if (NET[n.i])
      NET[n.i](x, n.m, Math.max(0.05, n.len * s16), n.v, Math.max(-0.9, Math.min(0.9, n.pan)));
    else inst(n.i, n.m, x, Math.max(0.09, n.len * s16), n.v * 1.5, Math.max(-0.9, Math.min(0.9, n.pan)));
  }
}
function improStep(s, t, s16, i) {
  const p = G.ply[i],
    first = p && at[i] === s,
    C = (G.jam ||= improvise(S.pov, G.ply.slice(0, first ? i : i + 1), S.gen));
  if (first || s % 16 === 0 || !G.bar) {
    G.bar = C.bar(s >> 4, s % 16, first ? p : null, {
      wait: G.turn || (!!G.watch && !G.watch.queue.length),
      over: G.over && i === G.ply.length - 1,
      res: G.watch?.res && ({ '1-0': 'w', '0-1': 'b' }[G.watch.res] ?? ''),
    });
    vis.push({ t, code: G.bar.ctx, ply: i + 1 });
  }
  const L = G.bar.get(s) || [];
  for (const n of L) hit(n, t + (n.s - s) * s16, s16);
  LOG.push(...L);
}
function doStep(s, t, s16, i) {
  NOW = { s, t, d: s16 };
  if (LC()) return improStep(s, t, s16, i);
  if (PT()) {
    playNotes(G.M.by.get(s) || [], t, s16, s);
    return;
  }
  const p = G.ply[i],
    first = p && at[i] === s;
  if (first && p.mate) H = null;
  const V = hear(p ? p.v : G.v0, s);
  SC = mode(V.lvl);
  B.tone.frequency.setTargetAtTime(18000, t, 0.1);
  const n = G.ply[i + 1],
    sw = sharp() && n?.tag === 'good' && n.color === S.pov && at[i + 1] - s === 4;
  if (sw) {
    for (let j = 0; j < 8; j++) timp(t + (j * s16) / 2, 40, 0.08 + j * 0.05);
    hiss(t, s16 * 4, 0.05, 'highpass', 6000, 0.5, B.drum);
  }
  if (!(p?.mate && !first))
    orch(s, t, s16, V, p?.mate || (sharp() && p?.tag === 'bad' && p.color === S.pov && s - at[i] < 6));
  if (first) touch(p, t, s16);
}

/* ---------- transport ---------- */
let playing = false,
  step = 0,
  when = 0,
  cur = 0,
  timer,
  vis = [];
/* phones put audio to sleep in the background and may never wake it: then build a fresh context */
let stale = false,
  hidAt = 0,
  snag = 0;
function fresh() {
  const o = A;
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch {}
  rig(new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }));
  stale = false;
  try {
    o?.close()?.catch(() => {});
  } catch {}
}
const rouse = () =>
  Promise.race([Promise.resolve(A.resume()).catch(() => {}), new Promise((r) => setTimeout(r, 600))]);
async function wake() {
  if (!A || stale || A.state === 'closed' || A.state === 'interrupted') fresh();
  if (A.state !== 'running') await rouse();
  if (A.state !== 'running') {
    fresh();
    await rouse();
  }
  if (A.state !== 'running') {
    say('The browser blocked the sound. Press again.');
    throw Error('audio');
  }
  say(S.vol ? '' : 'The volume is at zero');
}
const say = (t) => {
  $('snd').textContent = t;
  $('snd').hidden = !t;
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hidAt = Date.now();
  else if (A && !playing && Date.now() - hidAt > 3e4) stale = true;
});
function tick() {
  const ahead = document.hidden ? 1.6 : 0.2;
  while (playing && when < A.currentTime + ahead) {
    const s16 = stepLen(cur);
    if (step >= total) {
      const w = when,
        p = G.ply[cur];
      if (CL() && !p?.mate) {
        tutti(w, triad(0), 2.8, 0.6);
        timp(w, 33, 0.6);
      }
      vis.push({ t: w, end: 1 });
      playing = false;
      clearInterval(timer);
      break;
    }
    while (cur < at.length - 1 && at[cur + 1] <= step) cur++;
    doStep(step, when, s16, cur);
    vis.push({ t: when, col: step % 16, bar: step >> 4, step, d: s16 });
    if (PT() && step % 16 === 0) vis.push({ t: when, pbar: step >> 4 });
    if (at[cur] === step) vis.push({ t: when, ply: cur + 1, s16 });
    step++;
    when += s16;
  }
}
/* everything the genre needs to sound: the library, the recorded instruments, the way to our mixer */
async function gear(gen = S.gen) {
  if (!isStrudel(gen)) return orchestra();
  const late = await loadStrudel();
  if (real(gen)) {
    await orchestra();
    instruments(BUF);
  }
  await plug(A, out);
  /* the page opened without the library, so its track is still silent */
  if (late && !G.live) layout();
}
let starting = false;
async function play() {
  if (starting || playing) return;
  menu('');
  starting = true;
  try {
    await begin();
  } finally {
    starting = false;
  }
}
async function begin() {
  if (saving) {
    label(2);
    await saving.catch(() => {});
  }
  try {
    await wake();
  } catch {
    return;
  }
  if (CL() || PT() || LC()) {
    label(2);
    try {
      await gear();
    } catch (e) {
      console.error(e);
      label(0);
      say(
        real(S.gen)
          ? 'The instruments did not load. Check your connection and press Play again.'
          : 'Strudel did not start in this browser. Pick another genre.',
      );
      return;
    }
    label(0);
  }
  H = null;
  LV = null;
  barO = null;
  if (playing) return;
  if (G.live) {
    cur = -1;
    while (cur < at.length - 1 && at[cur + 1] < step) cur++;
  } else {
    if (S.ply >= G.ply.length) show(0);
    cur = S.ply;
    step = at[cur] || 0;
  }
  when = A.currentTime + 0.08;
  out.gain.cancelScheduledValues(0);
  out.gain.setValueAtTime(S.vol / 100, A.currentTime);
  vis = [];
  LOG = LOG.filter((n) => n.s < step).slice(-6000);
  beatAt = null;
  playing = true;
  timer = setInterval(tick, 25);
  tick();
  label(1);
  if (G.live) kickoff();
}
function stop() {
  if (A && playing) {
    out.gain.setTargetAtTime(0, A.currentTime, 0.03);
  }
  playing = false;
  clearInterval(timer);
  vis = [];
  HV = null;
  label(0);
  head(-1);
  G?.watch?.wake?.();
}
/* a pause. A move of a live game that is already written but not heard yet comes to the board at once:
   its step is behind us, and without it the turn would never come back to the player */
function pause() {
  const due = G.live ? vis.filter((v) => v.ply && !v.code) : [];
  stop();
  for (const { ply } of due) {
    show(ply);
    turn(ply);
    if (ply === G.ply.length) finale(1400);
  }
}
const label = (on) => {
  $('play').lastElementChild.textContent = +on === 2 ? 'Loading…' : 'Play';
  $('play').dataset.on = +on;
  if (on) $('hold').dataset.on = 0;
  /* the computer has White: it begins when the music does */
  if (G?.live && !G.watch && !G.ply.length && S.pov === 'b')
    $('now').children[0].textContent = +on ? 'You play Black' : 'Press Play';
};
async function hop(i) {
  if (G.live) return;
  const was = playing;
  stop();
  i = Math.max(0, Math.min(G.ply.length, i));
  const fwd = i === S.ply + 1;
  show(i, fwd ? unit() : 0);
  if (was) play();
  else if (fwd && !saving) {
    await wake();
    if (CL() || PT())
      try {
        await gear();
      } catch {}
    out.gain.cancelScheduledValues(0);
    out.gain.setValueAtTime(S.vol / 100, A.currentTime);
    B.tone.frequency.setTargetAtTime(glow(G.ply[i - 1].v.e), A.currentTime, 0.02);
    if (PT()) {
      const g = G.M.seg[i - 1],
        w = Math.min(16, g.d),
        c = G.ply[i - 1].color;
      playNotes(
        G.M.notes.filter((n) => n.s >= g.s && n.s < g.s + w && (n.row === c || n.row === 'stage')),
        A.currentTime + 0.05,
        unit(),
        g.s,
      );
      return;
    }
    ((SC = mode(G.ply[i - 1].v.lvl)), soundCl(G.ply[i - 1], A.currentTime + 0.03, unit()));
  }
}
function frame() {
  if (A) {
    if (playing && A.state !== 'running' && !document.hidden) {
      snag ||= Date.now();
      if (Date.now() - snag > 800) {
        snag = 0;
        stale = true;
        pause();
        say('The sound was interrupted. Press the button to continue.');
      }
    } else snag = 0;
    const lat = A.outputLatency || 0;
    while (vis.length && vis[0].t + lat <= A.currentTime) {
      const v = vis.shift();
      if (v.end) {
        HV = null;
        label(0);
        if (G.live) finish();
        save();
      } else if (v.code) codeShow(v.code, v.ply);
      else if (v.pbar != null) rowsShow(v.pbar);
      else if (v.heard) {
        HV = v.heard;
        lines();
      } else if (v.col != null) {
        beatAt = v;
        head(v.col);
        if (v.col === 0 && CL()) {
          gridBar = v.bar;
          lines();
        }
      } else {
        show(v.ply, v.s16);
        if (G.live) turn(v.ply);
        if (v.ply === G.ply.length) finale(1400);
      }
    }
  }
  paint();
  requestAnimationFrame(frame);
}

/* ---------- drawing ---------- */
const cells = {};
let side = '';
const OTHER = { w: 'b', b: 'w' };
/* whose side of the board is at the bottom. In a game that is going on it can be turned without a change of our side */
const view = () => (G.live && S.flip ? OTHER[S.pov] : S.pov);
function board() {
  $('turn').ariaChecked = view() === 'w';
  document.body.classList.toggle('turned', view() === 'b');
  if (side === view()) return;
  side = view();
  $('board').dataset.me = side;
  $('board').innerHTML = Array.from({ length: 64 }, (_, i) => {
    const w = side === 'w',
      x = w ? i % 8 : 7 - (i % 8),
      y = w ? 7 - (i >> 3) : i >> 3;
    return `<div data-s="${'abcdefgh'[x]}${y + 1}" class="${(x + y) % 2 ? '' : 'd'}" style="--o:${(i * 137) % 480}px ${(i * 71) % 480}px"${x === (w ? 0 : 7) ? ` data-r="${y + 1}"` : ''}${y === (w ? 0 : 7) ? ' data-f' : ''}><i></i><u></u>${y === (w ? 0 : 7) ? `<em>${'abcdefgh'[x]}</em>` : ''}</div>`;
  }).join('');
  document.querySelectorAll('#board div').forEach((e) => (cells[e.dataset.s] = e));
}
/* a PGN writes 'Carlsen, Magnus' */
const natural = (n) => n.replace(/^([^,]+),\s*([^,]+)$/, '$2 $1');
const COLOUR = { w: 'White', b: 'Black' };
/* the last name for the small windows at the board: with its particles (van Foreest), without "Jr.".
   Programs (Deep Blue, Stockfish 16) and nicknames stay whole, of two partners both are named */
const surname = (n) => {
  if (/\d|deep blue/i.test(n)) return n;
  const last = (x) => {
    x = x.replace(/^(W?(GM|IM|FM|CM|NM)|LM|BOT)\s+/, '').replace(/,?\s+(jr|sr|i{2,3}|iv)\.?$/i, '');
    /* Ding Liren, Hou Yifan: the last name comes first */
    const first = x.match(/^(Ding|Wei|Hou|Ju|Wang|Yu|Lei|Bu|Ni)\s/);
    return first
      ? first[1]
      : x.match(/(?:\b(?:van|von|de|der|den|di|da|du|dos|del|la|le|el|al|ter|ten)\s+)*\S+$/i)?.[0] || x;
  };
  return n.split(/ and /).map(last).join(' & ');
};
/* who plays: the side at the bottom of the board is the near one */
function players() {
  const known = (n) => (n && !/^\?+$/.test(n) ? natural(n) : ''),
    name = (c) => {
      if (G.watch) return G.watch.names[c];
      if (G.live) return S.pov === c ? 'You' : 'Computer';
      const q = PLAYERS[S.game];
      return q
        ? q[+(c === 'b')]
        : [G.H?.[COLOUR[c] + 'Title'], known(G.H?.[COLOUR[c]])].filter(known).join(' ') || COLOUR[c];
    },
    rating = (c) => {
      const r = G.watch
        ? G.watch.H[COLOUR[c] + 'Elo']
        : G.live
          ? ''
          : PLAYERS[S.game]
            ? PLAYERS[S.game][c === 'w' ? 2 : 3]
            : G.H?.[COLOUR[c] + 'Elo'];
      return +r ? r : '';
    };
  for (const [id, c] of [
    ['near', view()],
    ['far', OTHER[view()]],
  ]) {
    const e = $(id);
    const [tag, text, elo] = e.children,
      full = name(c),
      n = (text.textContent = surname(full));
    e.className = 'who ' + c;
    e.title = full;
    elo.textContent = rating(c);
    /* long names get smaller letters, very long ones two lines; where the window is short, the rating gives way */
    e.style.setProperty('--len', n.length);
    e.style.setProperty('--elo', rating(c) ? 43 : 0);
    e.classList.toggle('long', n.length > 24);
    e.classList.toggle('tight', n.length > 12);
    tag.ariaLabel = COLOUR[c];
  }
  seats();
}
/* ---------- the track as a file ----------
   Written faster than it plays, into an MP3: Spotify takes it on every device. Playback waits meanwhile,
   the two would fight for the same instruments */
let saving = null;
async function record(tags, tell) {
  let r;
  if (RV()) {
    if (!A) fresh();
    await gear();
    r = await render(
      G.M.notes.filter((n) => n.val && !S.pmute.includes(n.row[0])),
      unit(),
      total * unit() + 2,
      (k) => tell(k * 0.85),
    );
  } else r = await window.renderTrack(total * unit() + 4, 0, tell);
  const cover = await fetch('./icon-512.png')
      .then(async (x) => (x.ok ? new Uint8Array(await x.arrayBuffer()) : null))
      .catch(() => null),
    w = new Worker('./src/mp3.js', { type: 'module' });
  try {
    return await new Promise((ok, no) => {
      w.onerror = no;
      w.onmessage = ({ data }) => (data.file ? ok(data.file) : tell(0.85 + data.part * 0.15));
      const left = r.getChannelData(0),
        right = r.getChannelData(1);
      w.postMessage({ left, right, rate: r.sampleRate, tags, cover });
    });
  } finally {
    w.terminate();
  }
}
$('rsave').onclick = async () => {
  if (saving) return;
  /* a game that has just ended is first put on record, then its track is written */
  if (G.live) finish();
  else stop();
  const b = $('rsave'),
    say = (t) => (b.textContent = t),
    game = GAMES[S.game]?.[0] ?? own[S.game - GAMES.length].name,
    title = `${game} (${S.gen})`;
  say('Saving…');
  b.disabled = true;
  saving = record(
    { title, artist: 'Chess Sequencer', album: 'Chess Sequencer', year: `${new Date().getFullYear()}` },
    (k) => say(`Saving ${Math.round(k * 100)}%`),
  );
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await saving);
    a.download = title.replace(/[\\/:*?"<>|]/g, '-') + '.mp3';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
    say('Saved');
  } catch (e) {
    console.error(e);
    say('Could not save');
  }
  saving = null;
  b.disabled = false;
};
/* '1-0', '0-1' or '1/2-1/2' when the last position of a finished game is on the board */
function outcome() {
  const p = G.ply[S.ply - 1];
  if (!p || S.ply !== G.ply.length || (G.live && !G.over)) return null;
  const res = p.mate ? (p.color === 'w' ? '1-0' : '0-1') : G.live ? (G.watch?.res ?? '1/2-1/2') : G.H?.Result;
  return /^(1-0|0-1|1\/2-1\/2)$/.test(res) ? res : null;
}
/* ---------- the window at the end of a game: who won and how ----------
   It opens when playback reaches the last move, a little later, so that the move is seen first.
   G.told: 1 it was shown, 2 it was closed by hand and does not come back */
const HOW = {
  checkmate: (n) => `Checkmate on move ${n}`,
  resignation: (n, lost) => `${lost} resigned on move ${n}`,
  time: (n, lost) =>
    lost ? `${lost} ran out of time on move ${n}` : 'Time ran out, but the other side could not checkmate',
  left: (n, lost) => `${lost} left the game on move ${n}`,
  stalemate: (n) => `Stalemate on move ${n}: no legal moves, but no check`,
  repetition: () => 'The same position came up three times',
  'insufficient material': () => 'Not enough pieces left to checkmate',
  'fifty-move rule': () => 'Fifty moves without a capture or a pawn move',
  agreement: (n) => `The players agreed to a draw on move ${n}`,
};
/* what the board itself says about the end: a word of HOW or '' */
function onBoard(c) {
  if (c.isCheckmate()) return 'checkmate';
  if (c.isStalemate()) return 'stalemate';
  if (c.isInsufficientMaterial()) return 'insufficient material';
  if (c.isThreefoldRepetition()) return 'repetition';
  return c.isDraw() ? 'fifty-move rule' : '';
}
/* a word of HOW for the game that has just ended, or '' when it is not known */
function ending(g) {
  const seen = onBoard(g.c),
    how = g.watch?.how;
  if (seen === 'checkmate' || !how) return seen;
  return how === 'agreement' ? seen || how : how;
}
/* the same for a recorded game. Only the PGN can tell a resignation, the board cannot */
function recorded(g) {
  const why = g.H?.Termination || '',
    c = new Chess(g.start);
  if (HOW[why]) return why;
  for (const p of g.ply) c.move(p.san);
  const seen = onBoard(c);
  if (seen === 'checkmate') return seen;
  if (/time/i.test(why)) return 'time';
  if (/resign/i.test(why)) return 'resignation';
  if (/abandon/i.test(why)) return 'left';
  if (seen) return seen;
  if (/agree/i.test(why)) return 'agreement';
  /* Lichess writes "Normal" for everything else: without mate it is a resignation or an agreement */
  if (why === 'Normal' && /lichess/.test(g.H.Site))
    return g.H.Result === '1/2-1/2' ? 'agreement' : 'resignation';
  return PLAYERS[S.game]?.[4] || '';
}
let soon = 0;
function hush() {
  clearTimeout(soon);
  $('result').hidden = true;
}
function finale(ms) {
  const g = G;
  hush();
  if (!outcome() || g.told === 2) return;
  soon = setTimeout(() => {
    const res = g === G && outcome();
    if (!res) return;
    g.told = 1;
    const won = res === '1-0' ? 'w' : res === '0-1' ? 'b' : '',
      name = won && ($('near').classList.contains(won) ? $('near') : $('far')).title,
      how = HOW[g.live ? ending(g) : recorded(g)],
      n = Math.ceil(g.ply.length / 2),
      mine = g.live ? !g.watch : g.H?.Event === 'Live game';
    $('rwho').textContent = won ? `${name} ${name === 'You' || / and /.test(name) ? 'win' : 'wins'}` : 'Draw';
    $('rhow').textContent = how
      ? how(n, won && COLOUR[won === 'w' ? 'b' : 'w'])
      : `${n} ${n === 1 ? 'move' : 'moves'}`;
    if (!saving) $('rsave').textContent = 'Save track';
    $('rking').hidden = !won;
    if (won) $('rking').src = pieceFile(men, won === 'w' ? 'K' : 'k');
    $('rnext').textContent = mine ? 'New game' : 'Menu';
    $('rnext').onclick = () => {
      dismiss();
      menu(mine ? 'new' : 'main', true);
      $('menu').scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
    };
    $('result').hidden = false;
  }, ms);
}
function dismiss() {
  G.told = 2;
  hush();
}
$('rshut').onclick = dismiss;
$('ragain').onclick = () => {
  if (G.live) finish();
  else stop();
  show(0);
  play();
};
/* beside each name: the lead in material, and a lamp for the side to move or the points when the game is over */
function seats() {
  const p = G.ply[S.ply - 1],
    fen = p?.fen || G.start,
    lead = Math.round(material(fen) / 100),
    points = outcome()?.split('-');
  for (const id of ['near', 'far']) {
    const e = $(id),
      w = e.classList.contains('w'),
      [, , , more, lamp] = e.children,
      n = w ? lead : -lead,
      point = points?.[+!w];
    more.textContent = n > 0 && !points ? '+' + n : '';
    lamp.textContent = point === '1/2' ? '½' : point || '';
    e.classList.toggle('next', !points && (fen.split(' ')[1] === 'w') === w);
  }
}
$('seq').innerHTML = [...'pnbrqk']
  .map(
    (p) =>
      `<div data-l="${p}" style="--c:var(--${p})"><button class="hit" data-p="${p}" style="background:var(--${p})" aria-label="Listen: ${NAME[p]}, ${LINE[p]}">${svg(p, '').replace('class=""', 'fill="var(--well)"')}</button><p>${'<s></s>'.repeat(16)}</p><button class="m" data-p="${p}" aria-pressed="false" aria-label="Mute: ${NAME[p]}">M</button></div>`,
  )
  .join('');
const rows = Object.fromEntries([...'pnbrqk'].map((p) => [p, document.querySelector(`[data-l=${p}]`)])),
  cols = Array.from({ length: 16 }, (_, i) => [...document.querySelectorAll(`#seq s:nth-child(${i + 1})`)]);
let hc = -1,
  gridBar = 0;
function head(c) {
  pcols.forEach((L, i) => L.forEach((e) => e.classList.toggle('now', i === c)));
  if (c % 8 === 0) $('bpmo').textContent = Math.round(S.bpm * tf);
  if (hc >= 0) cols[hc].forEach((e) => e.classList.remove('now'));
  hc = c;
  if (c >= 0) cols[c].forEach((e) => e.classList.add('now'));
}
$('mood').innerHTML = MOOD.map((m) => `<b>${m}</b>`).join('');
const ROW = ['w', 'b', 'acc', 'stage'],
  pcols = Array.from({ length: 16 }, () => []),
  RC = { w: 'var(--sw)', b: 'var(--sb)', acc: 'var(--b)', stage: 'var(--q)' };
$('prow').innerHTML = ROW.map(
  (k) =>
    `<div data-r="${k}" style="--c:${RC[k]}"><span></span><p>${'<s></s>'.repeat(16)}</p><button class="m" data-k="${k[0]}" aria-pressed="false">M</button></div>`,
).join('');
document.querySelectorAll('#prow p').forEach((p) => [...p.children].forEach((e, i) => pcols[i].push(e)));
$('prow').onclick = (e) => {
  const k = e.target.dataset.k;
  if (!k) return;
  S.pmute = S.pmute.includes(k) ? S.pmute.replace(k, '') : S.pmute + k;
  sync();
  save();
};
/* the code panel: ctx is the bar as strudel.js made it, n the move that sounds in it */
let shown = null,
  codeN = 0,
  /* pictures between its lines */
  inl = [];
/* the device has a screen for the code and another one for the picture, other themes one for both */
const DEV = () => document.documentElement.classList.contains('unit'),
  codeOn = () => DEV() || (S.code && isStrudel(S.gen));
function codeShow(ctx, n, prev = shown) {
  shown = ctx;
  codeN = n;
  inl = [];
  if (!codeOn() || !isStrudel(S.gen)) return;
  if (!ctx) {
    $('code').innerHTML = '<p>// Press Play: the code of every bar appears here</p>';
    return;
  }
  const p = G.ply[n - 1];
  $('code').innerHTML = codeHtml(codeOf(ctx), prev && codeOf(prev), {
    title: `bar ${ctx.x + 1}` + (p ? `, ${Math.ceil(n / 2)}${n % 2 ? '.' : '…'} ${p.san}` : ''),
    sync: 3 * unit(),
    mute: G.live ? '' : S.pmute,
  });
  const all = [...(prev && prev.x === ctx.x - 1 ? notesOf(prev) : []), ...notesOf(ctx)];
  inl = [...$('code').querySelectorAll('canvas')].map((el) => ({
    el,
    x: ctx.x * 16,
    color: getComputedStyle(el).color,
    notes: all.filter((n) => n.name === el.dataset.n).map((n) => ({ ...n, s: n.s - ctx.x * 16 })),
  }));
  dirty = true;
}
function tabs() {
  $('swap').hidden = DEV() || !isStrudel(S.gen);
  $('code').hidden = !codeOn();
  if (codeOn() && !isStrudel(S.gen)) {
    inl = [];
    $('code').innerHTML = `<p>// ${S.gen} has no code: recorded instruments play it</p>`;
  }
  $('swap').textContent = S.code ? 'Picture' : 'Code';
  $('swap').ariaLabel = $('swap').title = S.code ? 'Show the picture' : 'Show the Strudel code';
}
$('swap').onclick = () => {
  S.code = !S.code;
  screens();
  save();
};
let barNow = 0;
function screens() {
  tabs();
  if (RV()) rowsShow(barNow);
  else codeShow(shown, G.ply.length, null);
  dirty = true;
}
function rowsShow(bar) {
  barNow = bar;
  if (RV()) codeShow(G.M.ctx[bar], Math.min(bar + 1, G.ply.length), G.M.ctx[bar - 1]);
  const on = {};
  G.M.notes.forEach((n) => {
    if (n.s >= bar * 16 - 0.01 && n.s < bar * 16 + 15.99)
      (on[n.row] ||= new Set()).add(Math.floor(n.s - bar * 16 + 0.01));
  });
  ROW.forEach((k, j) => pcols.forEach((L, i) => L[j].classList.toggle('on', !!on[k]?.has(i))));
}
/* dress the page for the current theme and board */
let worn = '',
  men = '';
const man = (c) =>
  !c || !men
    ? ''
    : `<img src="${pieceFile(men, c)}" class="${SETS[men].up ? 'up ' : ''}${c < 'a' ? 'w' : 'bl'}" alt="" />`;
function skin() {
  const want = [S.board, S.men].join('/');
  $('bar').checked = $('evsw').ariaChecked = S.bar;
  document.body.classList.toggle('nobar', !S.bar);
  if (worn === want) return;
  worn = want;
  const { key, set, pal } = wear(LOOK, S.board, S.men, COL);
  dress(pal);
  inl.forEach((r) => (r.color = getComputedStyle(r.el).color));
  if (set !== men) {
    men = set;
    document.querySelectorAll('#board u').forEach((u) => (u.innerHTML = man(u.dataset.c)));
  }
  $('pcsn').textContent = SETS[set].name;
  $('pcsby').textContent = SETS[set].by || '';
  [...$('pcs').children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.p === set));
  $('brdn').textContent = BOARDS[key].name;
  [...$('brd').children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.b === key));
  dirty = true;
}
$('brd').innerHTML = Object.entries(BOARDS)
  .map(
    ([k, b]) =>
      `<button data-b="${k}" title="${b.name}" aria-label="Board: ${b.name}" style="--l:${b.l};--d:${b.d};--pw:${b.w[0]};--pb:${b.b[0]};--pws:${b.w[1]};--pbs:${b.b[1]}"><i></i><i></i><i></i><i></i></button>`,
  )
  .join('');
$('pcs').innerHTML = Object.entries(SETS)
  .map(([k, s]) => `<button data-p="${k}" title="${s.name}" aria-label="Pieces: ${s.name}"></button>`)
  .join('');
/* the samples are loaded when the panel is first opened */
function samples() {
  [...$('pcs').children].forEach((b) => {
    const k = b.dataset.p;
    if (!b.innerHTML) b.innerHTML = `<img src="${pieceFile(k, 'N')}" alt="" />`;
  });
}
$('pcs').onclick = (e) => {
  const k = e.target.closest('button')?.dataset.p;
  if (!k) return;
  S.men = k;
  show(S.ply);
  save();
};
function gauge(on) {
  S.bar = on;
  skin();
  save();
}
$('bar').onchange = (e) => gauge(e.target.checked);
/* a toggle switch on the case: a click flips it, and the lever can be pulled too, up is on */
function lever(el, on, set) {
  let y = null,
    done = false;
  el.onpointerdown = (e) => {
    done = false;
    if (e.button) return;
    y = e.clientY;
    el.setPointerCapture(e.pointerId);
  };
  el.onpointerup = (e) => {
    if (y === null) return;
    const d = e.clientY - y;
    y = null;
    if (Math.abs(d) < 8) return;
    done = true;
    if (on() !== d < 0) set(d < 0);
  };
  el.onpointercancel = () => (y = null);
  /* the click that ends a pull is not one more flip; a click from the keyboard always is */
  el.onclick = (e) => {
    if (!done || !e.detail) set(!on());
    done = false;
  };
}
lever($('evsw'), () => S.bar, gauge);
/* the other one turns the board. A finished game is then also heard from that side; in a game that is going on only the view turns */
lever(
  $('turn'),
  () => view() === 'w',
  (white) => {
    const c = white ? 'w' : 'b';
    if (!G.live) return regrid(() => Object.assign(S, { whole: false, pov: c }));
    S.flip = S.pov !== c;
    show(S.ply);
    players();
    save();
  },
);
$('brd').onclick = (e) => {
  const k = e.target.closest('button')?.dataset.b;
  if (!k) return;
  S.board = k;
  skin();
  save();
};
/* what the portrait is doing right now, in words */
function portUi() {
  skin();
  const pt = PT();
  document.body.classList.toggle('pt', pt || LC());
  $('port').hidden = !pt;
  if (!pt) $('pform').hidden = true;
  const ab = pt && !RV() && G.P?.about;
  $('lib').hidden = !RV() && !LC();
  tabs();
  if (LC() && !playing) codeShow(G.bar?.ctx, G.ply.length, null);
  $('who2').hidden = !ab;
  $('pov').className = 'gen' + (G?.live ? '' : ' three');
  const N =
    pt && G.P.w.name
      ? ['As ' + G.P.w.who, 'As ' + G.P.b.who]
      : G?.live
        ? ['Play as White', 'Play as Black']
        : ['As White', 'As Black'];
  [...$('pov').children].slice(0, 2).forEach((b, i) => (b.textContent = N[i]));
  if (!pt || !G.M) return;
  const P = G.P,
    F = RV() ? G.M.form : P.form,
    f = F.filter((x) => x[0] <= Math.max(1, S.ply)).pop();
  $('pface').replaceChildren(
    ...['w', 'b'].map((c) => {
      const f = document.createElement('figure'),
        cap = document.createElement('figcaption'),
        q = P[c],
        on = S.whole ? S.ply && G.ply[S.ply - 1].color === c : S.pov === c;
      if (q.photo) {
        const i = document.createElement('img');
        i.src = q.photo;
        i.alt = '';
        f.append(i);
      } else {
        const i = document.createElement('span');
        i.textContent = (q.name || '?')[0];
        f.append(i);
      }
      cap.textContent = q.name || '';
      f.append(cap);
      f.className = on ? 'on' : '';
      return f;
    }),
  );
  $('pface').hidden = !P.w.photo && !P.b.photo;
  if ($('pform').dataset.n !== [S.game, S.gen, F.length, total].join()) {
    $('pform').dataset.n = [S.game, S.gen, F.length, total].join();
    $('pform').replaceChildren(
      ...F.map((x, i) => {
        const b = document.createElement('button'),
          e = F[i + 1] ? at[F[i + 1][0] - 1] : total;
        b.style.flexGrow = e - at[x[0] - 1];
        b.textContent = x[1];
        b.title = b.ariaLabel = 'Listen from section: ' + x[1];
        b.onclick = () => hop(x[0] - 1);
        return b;
      }),
    );
    if (ab)
      $('pabout').innerHTML = ab
        .map(
          ([h, a, b, l, im]) =>
            `<div><dt>${h}</dt><dd><b>What we know</b>${a}</dd><dd><b>What you hear</b>${b}</dd>${im ? `<dd class="src">Image: ${im}</dd>` : ''}<dd class="src">${l.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(', ')}</dd></div>`,
        )
        .join('');
  }
  $('pform').hidden = !F.length;
  [...$('pform').children].forEach((b, i) => b.classList.toggle('on', F[i] === f));
  const h = document.createElement('b');
  h.textContent = f ? f[1] : 'No portrait of this game yet';
  $('psay').replaceChildren(
    h,
    f
      ? f[2]
      : 'The voices are generic for now: White is a violin, Black is a flute. Biographies and the era are ready for the Morphy game and for Nakamura vs Carlsen.',
  );
  const nm = RV()
    ? {
        w: `${P.w.name || 'White'}: ${roles(S.gen).w}`,
        b: `${P.b.name || 'Black'}: ${roles(S.gen).b}`,
        acc: roles(S.gen).acc,
        stage: 'Pad, noise, hits',
      }
    : {
        w: P.w.row || 'White: violin',
        b: P.b.row || 'Black: flute',
        acc: P.bed || 'Accompaniment',
        stage: P.back || (P.w.name ? 'The stage behind: strings, timpani' : 'Background: strings, timpani'),
      };
  document.querySelectorAll('#prow>div').forEach((e) => {
    const k = e.dataset.r,
      m = S.pmute.includes(k[0]);
    e.children[0].textContent = nm[k];
    e.children[2].setAttribute('aria-pressed', m);
    e.children[2].ariaLabel = 'Mute: ' + nm[k];
  });
  if (!playing) rowsShow(S.ply ? G.M.seg[S.ply - 1].s >> 4 : 0);
}
let HV = null;
function lines() {
  const V = HV || (S.ply ? G.ply[S.ply - 1].v : G.v0);
  $('key').textContent = KEY(V.lvl);
  const O = CL() ? score(gridBar, V) : null;
  for (const p in rows) {
    const r = rows[p];
    r.className = V.alive.includes(p) ? '' : 'off';
    [...r.children[1].children].forEach((e, i) =>
      e.classList.toggle('on', O ? !!O[p]?.some((n) => Math.floor(n.s) === i) : V.L[p][i] != null),
    );
  }
  [...$('mood').children].forEach(
    (e, i) => (e.className = i === (V.pos ?? V.lvl) ? (i < 2 ? 'on lo' : 'on') : ''),
  );
}
function show(n, s16 = 0) {
  board();
  skin();
  S.ply = n;
  if (n !== G.ply.length) hush();
  seats();
  crest();
  lines();
  const p = G.ply[n - 1],
    fen = (p ? p.fen : G.start).split(' ')[0];
  fen.split('/').forEach((r, j) => {
    let x = 0;
    for (const c of r) {
      if (+c) {
        for (let k = 0; k < +c; k++) put(x++, 7 - j, '');
      } else put(x++, 7 - j, c);
    }
  });
  const pre = document.querySelectorAll('#board i');
  pre.forEach((e) => {
    e.getAnimations().forEach((a) => a.cancel());
    e.style.opacity = 0;
  });
  const b = $('now').children;
  if (p) {
    const c = `var(--${p.piece})`,
      len = p.path.length - 1;
    p.path.forEach(([x, y], i) => {
      const e = cells['abcdefgh'[x] + (y + 1)].firstChild;
      e.style.background = c;
      const rest = i === 0 || i === len || (p.piece === 'n' && i === 2) ? 0.7 : 0.24;
      e.style.opacity = rest;
      if (s16 && !still.matches)
        e.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: rest }], {
          duration: 420,
          delay: figure(p)[i] * s16 * 1000,
          fill: 'backwards',
        });
    });
    if (s16 && !p.shown && !still.matches) {
      const e = cells[p.to].querySelector('svg, img'),
        a = cells[p.from],
        z = cells[p.to];
      e?.animate(
        [
          { transform: `translate(${a.offsetLeft - z.offsetLeft}px,${a.offsetTop - z.offsetTop}px)` },
          { transform: 'none' },
        ],
        { duration: 130, easing: 'ease-out' },
      );
    }
    b[0].textContent = `${(n + 1) >> 1}${p.color === 'w' ? '.' : '…'} ${p.san}`;
    const ev = p.mate
      ? 'checkmate'
      : p.castle
        ? 'castling'
        : [
            p.cap && 'capture',
            p.chk && 'check',
            p.tag === 'good' && 'strong move',
            p.tag === 'bad' && 'mistake',
          ]
            .filter(Boolean)
            .join(', ');
    b[1].textContent = `${NAME[p.piece]}, ${p.piece === 'n' ? 'jump' : len + ' ' + (len === 1 ? 'square' : 'squares')}${ev ? ', ' + ev : ''}`;
  } else if (G.watch) {
    b[0].textContent = 'Waiting';
    b[1].textContent = 'The first move has not come yet.';
  } else if (G.live) {
    b[0].textContent = S.pov === 'w' ? 'Your move' : +$('play').dataset.on ? 'You play Black' : 'Press Play';
    b[1].textContent = S.pov === 'w' ? 'Drag a piece or tap it.' : 'Press Play and the computer will begin.';
  } else {
    b[0].textContent = 'Start';
    b[1].textContent = `${G.ply.length} half-moves, about ${Math.round(total * unit())} s`;
  }
  /* long moves get smaller letters */
  b[0].style.setProperty('--len', b[0].textContent.length);
  portUi();
  roll();
}
function put(x, y, c) {
  const u = cells['abcdefgh'[x] + (y + 1)].children[1];
  if (u.dataset.c !== c) {
    u.dataset.c = c;
    u.innerHTML = man(c);
  }
}
function evalShow() {
  const sg = S.pov === 'w' ? 1 : -1,
    cp = sg * cpAt(S.ply),
    known = !!G.ev[S.ply],
    a = Math.abs(cp),
    x = (a / 100).toFixed(1);
  $('evn').textContent =
    (known ? '' : '≈') +
    (a >= 9000 ? (cp > 0 ? '+' : '−') + 'mate' : x === '0.0' ? '0.0' : (cp > 0 ? '+' : '−') + x);
  $('evt').textContent =
    a < 30
      ? 'even'
      : S.whole && !G.live
        ? cp > 0
          ? 'for White'
          : 'for Black'
        : cp > 0
          ? 'for us'
          : 'against us';
  const near = view() === S.pov ? win(cp) : -win(cp);
  $('evb').className = view();
  $('evb').style.setProperty('--e', 50 + 50 * near + '%');
  $('evb').style.setProperty('--n', Math.round(16 + 16 * near));
}
/* ---------- pictures: the stage and the strip ---------- */
let beatAt = null /* the last sixteenth that was heard */,
  pos = 0,
  dirty = true,
  hover = null,
  drag = null,
  sorted = [null, []];
const roll = () => {
  evalShow();
  dirty = true;
};
function notes() {
  if (!PT() || !G.M) return LOG;
  const k = G.M.notes,
    m = S.pmute;
  if (sorted[0] !== k || sorted[2] !== m)
    sorted = [k, k.filter((n) => !m.includes(n.row[0])).sort((a, b) => a.s - b.s), m];
  return sorted[1];
}
/* where we are, in sixteenths; when paused it glides to the end of the current move */
function seek() {
  if (playing && beatAt) {
    const t = A.currentTime - (A.outputLatency || 0);
    pos = beatAt.step + Math.min(1.5, Math.max(0, (t - beatAt.t) / beatAt.d));
    if (still.matches) pos = beatAt.step - (beatAt.step % 4);
    return true;
  }
  if (playing) return false;
  const p = G.ply[S.ply - 1],
    to = !p ? 0 : at[S.ply - 1] == null ? pos : at[S.ply - 1] + p.d;
  if (Math.abs(to - pos) < 0.05) {
    const was = pos;
    pos = to;
    return was !== to;
  }
  pos = still.matches ? to : pos + (to - pos) * 0.18;
  return true;
}
function fit(el) {
  const w = el.clientWidth,
    h = el.clientHeight,
    r = Math.min(2, devicePixelRatio || 1),
    c = el.getContext('2d');
  if (!w || !h) return null;
  if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) {
    el.width = Math.round(w * r);
    el.height = Math.round(h * r);
  }
  c.setTransform(r, 0, 0, r, 0, 0);
  return [c, w, h];
}
/* loudness of the bands, low to high, as it sounds right now */
let spectrum = null;
function bands() {
  if (!playing || !B.ear) return null;
  spectrum ||= new Uint8Array(B.ear.frequencyBinCount);
  B.ear.getByteFrequencyData(spectrum);
  return spectrum;
}
/* the light of the add-on's screen on its case, device.css: a tiny copy of the picture that follows it softly,
   so that a flash on the screen is only a slow swell around it. fresh: the picture has changed;
   without that it only settles, for a second, and then rests */
let lamp = 0,
  rest = 0;
function shine(fresh) {
  const t = performance.now() / 1000;
  if (fresh) rest = t + 1.2;
  if (t > rest || !DEV() || !S.vis || document.fullscreenElement) return;
  const el = $('glow'),
    c = el.getContext('2d');
  c.globalAlpha = 1 - Math.exp(-Math.min(0.1, t - lamp) * 5);
  c.imageSmoothingQuality = 'high';
  c.drawImage($('stage'), 0, 0, el.width, el.height);
  lamp = t;
}
function paint() {
  if (!G) return;
  const moved = seek();
  if (!moved && !dirty) return shine();
  const st = {
    pos,
    t: performance.now() / 1000,
    run: playing,
    still: still.matches,
    notes: notes(),
    at,
    ply: G.ply,
    ev: G.ply.map((_, i) => win(cpAt(i + 1))),
    n: S.ply,
    total,
    start: G.start,
    up: view(),
    live: !!G.live,
    hear: bands(),
    rate: A?.sampleRate || 48000,
  };
  const v = VIEWS.find((x) => x[0] === S.viz) || VIEWS[0],
    a = (document.fullscreenElement || (DEV() ? S.vis : $('code').hidden)) && fit($('stage'));
  /* a view that still moves by itself asks for one more frame */
  const more = a && v[2](...a, st, COL) === true;
  if (a) shine(true);
  if (!$('code').hidden)
    for (const { el, x, color, notes } of inl) {
      const k = fit(el);
      if (!k) continue;
      if (WAVE.includes(el.dataset.n)) scope(...k, playing && !still.matches ? wave() : null, color);
      else pianoroll(...k, notes, color, playing ? pos - x : -1, playing);
    }
  if (moved || dirty) {
    const b = fit($('roll'));
    if (b) strip(...b, st, COL, hover);
  }
  dirty = more;
}
const ro = new ResizeObserver(() => (dirty = true));
ro.observe($('roll'));
ro.observe($('stage'));
document.fonts?.ready.then(() => (dirty = true));
const wide = () => {
  const el = $('stage').parentElement;
  settings(false);
  if (!S.vis) power(true);
  if (document.fullscreenElement) document.exitFullscreen();
  else el.requestFullscreen?.().catch(() => {});
};
document.addEventListener('fullscreenchange', () => (dirty = true));
const picture = (v) => {
  S.viz = v;
  S.vis = true;
  if (!DEV()) S.code = false;
  tabs();
  dirty = true;
  sync();
  save();
};
/* the add-on: three keys for its own pictures, a switch for its screen */
$('modes').innerHTML = VIEWS.map(
  ([k, n], i) =>
    `<button data-v="${k}" title="${n}" style="--i:${i}"><i aria-hidden="true">${i + 1}</i><span>${n}</span></button>`,
).join('');
$('modes').onclick = (e) => {
  const v = e.target.closest('button')?.dataset.v;
  if (v) picture(v);
};
function power(on) {
  S.vis = on;
  sync();
  save();
}
lever($('power'), () => S.vis, power);
/* the strip is a scrubber: press, drag, let go */
const plyUnder = (e) => {
  const r = $('roll').getBoundingClientRect(),
    s = ((e.clientX - r.left - 8) / (r.width - 16)) * total;
  let i = 0;
  while (i < at.length - 1 && at[i + 1] <= s) i++;
  return i;
};
$('roll').onpointerdown = (e) => {
  if (G.live || e.button) return;
  drag = { was: playing };
  stop();
  $('roll').setPointerCapture(e.pointerId);
  show(plyUnder(e));
};
$('roll').onpointermove = (e) => {
  hover = e.pointerType === 'mouse' || drag ? e.clientX - $('roll').getBoundingClientRect().left : null;
  dirty = true;
  if (drag) {
    const i = plyUnder(e);
    if (i !== S.ply) show(i);
  }
};
const letGo = (e) => {
  if (!drag) return;
  const { was } = drag;
  drag = null;
  if (e.pointerType !== 'mouse') hover = null;
  dirty = true;
  if (was) play();
  save();
};
$('roll').onpointerup = $('roll').onpointercancel = letGo;
$('roll').onpointerleave = () => {
  if (!drag) hover = null;
  dirty = true;
};

/* ---------- controls ---------- */
let own = [];
function options() {
  $('game').replaceChildren(
    ...[...GAMES.map((g) => g[0]), ...own.map((o) => o.name)].map((n, i) => new Option(n, i)),
    new Option('Live game against the computer', 'live'),
  );
  $('game').value = S.game;
}
function pick(i, ply = 0) {
  unwatch();
  hush();
  stop();
  document.body.classList.remove('live', 'watch');
  S.on = 0;
  S.watch = '';
  clearSel();
  const src = i < GAMES.length ? GAMES[i][1] : own[i - GAMES.length].pgn;
  G = read(src);
  tf = 1;
  G.ev = (EVALS[i] || own[i - GAMES.length]?.ev || []).slice();
  S.game = i;
  $('game').value = i;
  $('clk').disabled = !G.med;
  if (!G.med) S.clk = false;
  $('clk').checked = S.clk;
  $('clkt').textContent = G.med ? 'Tempo follows move speed' : 'Tempo follows move speed: no %clk in the PGN';
  chooseTheme(G);
  LOG = [];
  layout();
  show(Math.min(ply, G.ply.length));
  players();
  analyse(G);
}
/* engine in a worker; play works meanwhile on a plain material count */
let eng,
  job = 0;
function ask(fen, go) {
  return new Promise((res) => {
    const pv = {},
      sg = fen.split(' ')[1] === 'w' ? 1 : -1;
    eng.onmessage = (e) => {
      const s = String(e.data),
        m = / multipv (\d+) .*?score (cp|mate) (-?\d+).* pv (\S+)/.exec(s);
      if (m && !/bound/.test(s)) pv[m[1]] = [m[2] === 'cp' ? +m[3] : +m[3] > 0 ? 1e4 : -1e4, m[4]];
      if (s.startsWith('bestmove')) {
        const a = pv[1],
          b = pv[2];
        res(a ? [sg * a[0], b ? Math.round(100 * (win(a[0]) - win(b[0]))) : 0, a[1]] : null);
      }
    };
    eng.postMessage('position fen ' + fen);
    eng.postMessage(go);
  });
}
function engine() {
  if (eng) return true;
  try {
    eng = new Worker('./vendor/stockfish.js');
    eng.onerror = () => {
      job++;
      say(
        G.live
          ? 'The engine did not load, live play is unavailable'
          : 'The engine did not load, evaluating by material',
      );
    };
    eng.postMessage('uci');
    eng.postMessage('setoption name MultiPV value 2');
    eng.postMessage('setoption name Contempt value 0');
    return true;
  } catch {
    say('The engine did not load');
    return false;
  }
}
async function analyse(g, go = 'go depth 10 movetime 350') {
  const id = ++job,
    n = g.ply.length;
  /* a watched game can have gaps */
  const gap = () => Array.from({ length: n + 1 }, (_, i) => i).find((i) => !g.ev[i]);
  if (gap() == null) return ($('who').textContent = '');
  if (!engine()) return;
  await busy;
  if (id !== job) return;
  for (let i; (i = gap()) != null;) {
    const p = g.ply[i - 1];
    let e;
    if (p?.mate) e = [p.color === 'w' ? 1e4 : -1e4, 0, ''];
    else if (p && !p.mob) e = [0, 0, ''];
    else {
      busy = ask(p ? p.fen : g.start, go);
      e = await busy;
    }
    if (id !== job) return;
    g.ev[i] = e || [material(p ? p.fen : g.start), 0, ''];
    $('who').textContent = `Analysis: ${i} of ${n}`;
    judge();
    lines();
    roll();
  }
  $('who').textContent = '';
}
let busy = null;

/* ---------- live game: the loop keeps running, moves land on the grid ---------- */
const ELO = [
    [0, 2],
    [4, 5],
    [10, 8],
    [20, 12],
  ],
  SAY = 'Drag a piece or tap it.';
const full = async (fen) => {
  busy = ask(fen, 'go depth 11 movetime 300');
  return busy;
};
function reply(fen) {
  const [s, d] = ELO[S.lvl];
  eng.postMessage('setoption name Skill Level value ' + s);
  busy = new Promise((res) => {
    eng.onmessage = (e) => {
      const m = /^bestmove (\S+)/.exec(String(e.data));
      if (m) res(m[1]);
    };
    eng.postMessage('position fen ' + fen);
    eng.postMessage(`go depth ${d} movetime 700`);
  }).then((m) => {
    eng.postMessage('setoption name Skill Level value 20');
    return m;
  });
  return busy;
}
/* w: a game on Lichess to watch instead of one to play, see watch() */
async function enter(sans = '', w = null) {
  unwatch();
  hush();
  stop();
  S.whole = false;
  if (S.gen === 'Portrait') Object.assign(S, home());
  job++;
  const id = job;
  S.on = 1;
  S.clk = true;
  tf = 1;
  document.body.classList.add('live');
  document.body.classList.toggle('watch', !!w);
  S.watch = w?.id || '';
  clearSel();
  $('clk').disabled = false;
  $('clk').checked = S.clk;
  $('clkt').textContent = 'Tempo follows move speed';
  const c = new Chess(),
    ply = [];
  G = { live: true, c, start: c.fen(), ply, ev: [], med: 0, H: {}, turn: false, times: [], watch: w };
  for (const s of sans.split(' ').filter(Boolean)) {
    try {
      const p = plyOf(c.move(s));
      p.shown = true;
      p.d = 8;
      ply.push(p);
      G.times.push(0);
    } catch {
      break;
    }
  }
  at = ply.map((_, i) => i * 8);
  step = ply.length * 8;
  total = Infinity;
  chooseTheme(G);
  LOG = [];
  S.live = ply.map((p) => p.san).join(' ');
  $('who').textContent = '';
  /* the page was reloaded after the last move, before the game went to the list */
  const ended = !w && ply.length && over(G);
  layout();
  show(ply.length);
  sync();
  save();
  if (ended) finale(600);
  if (w) return attend(G);
  const g = G;
  if (!engine()) return;
  await busy;
  /* another game was opened meanwhile */
  if (g !== G) return;
  if (g.ply.length) turn(ply.length);
  else g.turn = S.pov === 'w';
  sync();
  for (let i = 0; i <= ply.length && id === job; i++) {
    if (g.ev[i]) continue;
    const n = ply.length,
      e = await full(i ? ply[i - 1].fen : g.start);
    if (g !== G || (n !== ply.length && i >= n)) return;
    if (e) g.ev[i] = e;
    judge();
    lines();
    roll();
  }
}
/* computer opens when we hold Black, or answers in a restored game */
function kickoff() {
  if (G.watch) return G.watch.wake?.();
  if (!G.turn && !G.busy && !G.over && G.c.turn() !== S.pov && at.length === G.ply.length) answer(G);
}
const slot = (from, q, gap) => Math.ceil(Math.max(step + gap, from) / q) * q;
function push(m) {
  const p = plyOf(m);
  p.d = 8;
  const att = G.c
    .moves({ verbose: true })
    .filter((x) => x.to === p.to && x.captured)
    .map((x) => VAL[x.piece]);
  p.hang = att.length && Math.min(...att) < VAL[p.piece];
  G.ply.push(p);
  S.live = G.ply.map((p) => p.san).join(' ');
  return p;
}
/* a piece carried by hand is already on its square and does not slide there */
async function mine(m, carried) {
  const g = G,
    id = ++job;
  g.turn = false;
  g.busy = true;
  g.times.push(Math.max(0.5, (performance.now() - (g.t0 || performance.now() - 8e3)) / 1000));
  const p = push(G.c.move(m));
  layout();
  p.shown = carried;
  show(g.ply.length, unit());
  p.shown = true;
  sync();
  save();
  if (!playing) play();
  await busy;
  if (g !== G) return;
  const n = g.ply.length;
  if (!g.ev[n - 1]) {
    const e = await full(n > 1 ? g.ply[n - 2].fen : g.start);
    if (g !== G) return;
    g.ev[n - 1] = e;
  }
  await judgeLast(g);
  if (g !== G) return;
  land(p, slot(0, 4, 1));
  if (!over(g)) await answer(g);
}
async function judgeLast(g) {
  const n = g.ply.length,
    p = g.ply[n - 1];
  g.ev[n] = p.mate
    ? [p.color === 'w' ? 1e4 : -1e4, 0, '']
    : p.mob && !g.c.isDraw()
      ? await full(p.fen)
      : [0, 0, ''];
  if (g === G) layout();
}
function land(p, s) {
  at.push(s);
  lines();
  roll();
}
async function answer(g) {
  g.busy = true;
  const id = ++job;
  await busy;
  if (g !== G) return;
  const u = await reply(g.c.fen());
  if (g !== G || !u) return;
  const p = push(g.c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }));
  g.times.push(0);
  await judgeLast(g);
  if (g !== G) return;
  const q = Math.max(4, S.len);
  land(p, slot((at[at.length - 1] ?? -q) + q, q, 1));
  over(g);
  g.busy = false;
  save();
}
/* ---------- a game on Lichess: its moves come by themselves ----------
   G.watch: id, names, clocks; queue: moves that came and are not on the board yet; seen: every position so far;
   res: the result once the game is over; wake() goes on with the loop below */
let looking = 0;
function unwatch() {
  looking++;
  G?.watch?.leave?.();
}
/* opens a link; tell() shows what is going on, quiet: after a reload, without sound */
async function watch(text, tell, quiet) {
  const spot = address(text),
    id = ++looking;
  if (!spot) return tell('This is not a link to a game on Lichess.');
  /* the sound has to be allowed by the press itself, before we wait for Lichess */
  if (!quiet) wake().catch(() => {});
  tell('Opening the game…');
  try {
    if (spot.tv) spot.id = await onTv(spot.tv);
    const pgn = await pgnOf(spot.id);
    if (id !== looking) return;
    const H = Object.fromEntries([...pgn.matchAll(/^\[(\w+) "(.*)"\]/gm)].map((m) => [m[1], m[2]]));
    if (H.Variant !== 'Standard') return tell('Only standard chess can be played as music.');
    if (H.Result === '*' && spot.own)
      return tell('This is the link of a player. You can watch only games you do not play.');
    /* the same game opened again only catches up, it does not go to the list */
    if (G.watch?.id !== spot.id) leave();
    if (G.watch?.id !== spot.id) S.flip = false;
    S.pov = spot.black ? 'b' : 'w';
    S.whole = false;
    tell('');
    if (H.Result !== '*') {
      const k = own.findIndex((o) => o.pgn.includes('/' + spot.id) && !o.pgn.includes('[Result "*"]'));
      if (k < 0) load((S.own ? S.own.trim() + '\n\n' : '') + pgn.trim(), 0, true);
      else pick(GAMES.length + k);
      sync();
      save();
    } else {
      let ply = [],
        clocks = [];
      try {
        ({ ply, clocks } = read(pgn));
      } catch {}
      const name = (c) => [H[c + 'Title'], H[c]].filter((t) => t && t !== '?').join(' ') || c;
      enter(ply.map((p) => p.san).join(' '), {
        id: spot.id,
        H,
        names: { w: name('White'), b: name('Black') },
        clocks,
        queue: [],
        seen: [G0, ...ply.map((p) => p.fen.split(' ')[0])],
      });
    }
    if (!quiet) play();
  } catch (e) {
    if (id === looking) tell(e.message);
  }
}
const G0 = new Chess().fen().split(' ')[0];
/* keeps the engine to itself: a move that came goes first, then the evaluations that are missing, newest first */
async function attend(g) {
  const w = g.watch;
  w.leave = follow(w.id, {
    move({ n, fen, clock }) {
      if (w.seen[n] === fen) return;
      /* a move was taken back, or we missed something: begin again from what Lichess has */
      if (n !== w.seen.length) return again();
      w.seen.push(fen);
      w.queue.push(fen);
      w.clocks[n - 1] = clock;
      w.wake?.();
    },
    end({ winner, status }) {
      w.how = {
        mate: 'checkmate',
        resign: 'resignation',
        outoftime: 'time',
        timeout: 'left',
        draw: 'agreement',
        stalemate: 'stalemate',
      }[status];
      w.end = winner === 'white' ? '1-0' : winner === 'black' ? '0-1' : '1/2-1/2';
      w.wake?.();
    },
    link: (ok) => g === G && say(ok ? '' : 'The connection to Lichess is lost, trying again…'),
  });
  const again = () => {
    const was = playing || starting,
      side = S.pov === 'b' ? '/black' : '';
    if (g !== G) return;
    w.leave();
    watch('lichess.org/' + w.id + side, (t) => t && say(t), !was);
  };
  const ok = engine();
  await busy;
  while (g === G && g.live) {
    const n = g.ply.length;
    if (w.queue.length) {
      /* Lichess names a promotion without the new piece, so the move is found by the position after it */
      const fen = w.queue.shift(),
        m = g.c.moves({ verbose: true }).find((x) => x.after.startsWith(fen + ' '));
      if (!m) {
        w.leave();
        return say('This game cannot be followed further.');
      }
      const p = push(g.c.move(m));
      g.times.push(0);
      if (!playing) {
        if (!w.queue.length) settle(g);
        continue;
      }
      if (ok) await judgeLast(g);
      if (g !== G || !g.live) return;
      /* close moves land closer, so that the music does not fall behind a fast game */
      const q = w.queue.length > 6 ? 2 : w.queue.length > 1 ? 4 : 8;
      if (playing) land(p, slot((at[at.length - 1] ?? -q) + q, q, 1));
      else settle(g);
    } else if (!playing && (at.length < n || S.ply < n)) settle(g);
    else if (w.end && !g.over) close(g);
    else {
      let i = n;
      while (i >= 0 && g.ev[i]) i--;
      if (ok && i >= 0) {
        const p = g.ply[i - 1];
        const e = p?.mate
          ? [p.color === 'w' ? 1e4 : -1e4, 0, '']
          : p && !p.mob
            ? [0, 0, '']
            : await full(p ? p.fen : g.start);
        if (g !== G) return;
        g.ev[i] = e || [material(p ? p.fen : g.start), 0, ''];
        judge();
        lines();
        roll();
      } else await new Promise((r) => (w.wake = r));
    }
  }
}
/* on pause the board goes on without sound */
function settle(g) {
  while (at.length < g.ply.length) at.push(Math.max(step, (at[at.length - 1] ?? -1) + 1));
  step = Math.max(step, (at[at.length - 1] ?? -1) + 1);
  g.ply.forEach((p) => (p.shown = true));
  g.jam?.recall(g.ply);
  g.bar = null;
  layout();
  show(g.ply.length);
  sync();
  save();
}
/* the end: by mate, resignation, time or agreement. The music comes to its close, then the game goes to the list */
function close(g) {
  g.over = true;
  g.watch.res = g.watch.end;
  const s = at[at.length - 1] ?? 0;
  total = LC() ? (Math.max(s >> 4, Math.ceil(step / 16)) + OUTRO) * 16 : Math.max(s, step) + 16;
  players();
  save();
  finale(600);
}
function over(g) {
  if (!g.c.isGameOver()) return false;
  g.over = true;
  const s = at[at.length - 1];
  total = LC() ? ((s >> 4) + OUTRO) * 16 : s + 16;
  return true;
}
function turn(n) {
  if (G.watch) return;
  const p = G.ply[n - 1];
  if (!p || n !== G.ply.length || p.color === S.pov || G.over) return;
  p.shown = true;
  G.turn = true;
  G.t0 = performance.now();
  $('now').children[1].textContent += '. Your move';
  sync();
}
function finish() {
  const g = G,
    w = g.watch;
  if (!g.live) return;
  unwatch();
  stop();
  job++;
  G.live = false;
  S.live = S.watch = '';
  if (g.ply.length < 2) {
    pick(0);
    sync();
    return save();
  }
  /* thinking time becomes clock comments, so the replay can squeeze it into rhythm */
  const me = g.times.filter((t, i) => g.ply[i]?.color === S.pov && t > 0).sort((a, b) => a - b),
    med = me[me.length >> 1] || 2,
    left = { w: 36000, b: 36000 },
    z = (x) => String(x).padStart(2, '0');
  const res = w
      ? w.end || '*'
      : g.c.isCheckmate()
        ? g.c.turn() === 'w'
          ? '0-1'
          : '1-0'
        : g.over
          ? '1/2-1/2'
          : '*',
    /* kept with the game, to say it again when it is played back */
    how = g.over ? ending(g) : '',
    why = how && `[Termination "${how}"]\n`,
    d = new Date(),
    name = ['You', 'Computer'];
  if (S.pov === 'b') name.reverse();
  const body = g.ply
    .map((p, i) => {
      const t = Math.max(1, Math.round((p.color === S.pov && g.times[i]) || med)),
        c = w ? w.clocks[i] : (left[p.color] -= t);
      if (c == null) return `${i % 2 ? '' : i / 2 + 1 + '. '}${p.san}`;
      return `${i % 2 ? '' : i / 2 + 1 + '. '}${p.san} { [%clk ${(c / 3600) | 0}:${z(((c / 60) | 0) % 60)}:${z(c % 60)}] }`;
    })
    .join(' ');
  const text =
    (S.own ? S.own.trim() + '\n\n' : '') +
    (w
      ? [
          'Event',
          'Site',
          'Date',
          'White',
          'Black',
          'WhiteTitle',
          'BlackTitle',
          'WhiteElo',
          'BlackElo',
          'TimeControl',
        ]
          .filter((k) => w.H[k])
          .map((k) => `[${k} "${w.H[k]}"]\n`)
          .join('') + `[Result "${res}"]\n${why}\n${body} ${res}\n`
      : `[Event "Live game"]\n[Date "${d.getFullYear()}.${z(d.getMonth() + 1)}.${z(d.getDate())}"]\n[Time "${z(d.getHours())}:${z(d.getMinutes())}"]\n[White "${name[0]}"]\n[Black "${name[1]}"]\n[Result "${res}"]\n${why}\n${body} ${res}\n`);
  const old = own;
  S.clk = true;
  if (load(text, 0, true)) {
    for (const o of own) o.ev = old.find((x) => x.pgn === o.pgn)?.ev;
    own[own.length - 1].ev = g.ev;
    /* a finished game stays on its last position, with the result over it */
    pick(S.game, g.over ? g.ply.length : 0);
    G.told = g.told;
    if (g.over) finale(0);
    sync();
    $('who').textContent = '';
  }
  save();
}
/* ---------- moving pieces ---------- */
let sel = '',
  opts = [],
  /* the press on the board: its square, where it began, the carried piece */
  grab = null;
function clearSel() {
  release();
  sel = '';
  opts = [];
  document
    .querySelectorAll('#board .sel,#board .dot')
    .forEach((e) => e.classList.remove('sel', 'dot', 'hit2'));
  $('promo').hidden = true;
}
function choose(s) {
  const o = G.c.moves({ square: s, verbose: true });
  clearSel();
  if (!o.length) return;
  sel = s;
  opts = o;
  cells[s].classList.add('sel');
  o.forEach((m) => {
    cells[m.to].classList.add('dot');
    if (m.captured) cells[m.to].classList.add('hit2');
  });
}
function drop(s, carried) {
  const m = opts.filter((o) => o.to === s);
  if (!m.length) return false;
  if (m.length > 1) {
    const from = sel;
    $('promo').innerHTML = [...'qrbn']
      .map(
        (p) =>
          `<button data-p="${p}" aria-label="${NAME[p]}"><img src="${pieceFile(men, S.pov === 'w' ? p.toUpperCase() : p)}" alt="" /></button>`,
      )
      .join('');
    /* a column on the board, from the last square down, or up when the board is turned */
    const q = cells[s],
      up = q.offsetTop > $('board').offsetHeight / 2;
    if (up) $('promo').append(...[...$('promo').children].reverse());
    Object.assign($('promo').style, {
      left: q.offsetLeft + 'px',
      top: q.offsetTop - (up ? 3 * q.offsetHeight : 0) + 'px',
      width: q.offsetWidth + 'px',
      height: q.offsetHeight * 4 + 'px',
    });
    $('promo').hidden = false;
    $('promo').onclick = (e) => {
      const p = e.target.closest('button')?.dataset.p;
      if (p) {
        clearSel();
        mine({ from, to: s, promotion: p }, carried);
      }
    };
    return true;
  }
  clearSel();
  mine({ from: m[0].from, to: s }, carried);
  return true;
}
/* the square under the pointer */
const under = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest('#board [data-s]')?.dataset.s;
const aim = (s) => {
  document.querySelector('#board .aim')?.classList.remove('aim');
  if (s) cells[s].classList.add('aim');
};
/* the carried piece hangs at a point of the page; under a finger it is larger and higher, to stay in sight */
function carry(x, y, up) {
  const r = cells[grab.s].getBoundingClientRect(),
    k = up ? 1.5 : 1.08;
  if (grab.img)
    grab.img.style.transform = `translate(${x - r.x - r.width / 2}px,${y - r.y - r.height * (up ? 1.1 : 0.5)}px) scale(${k})`;
}
/* lets the piece go; `back` makes it glide home */
function release(back) {
  const img = grab?.img;
  grab = null;
  aim();
  $('board').classList.remove('carry');
  if (!img) return;
  const from = img.style.transform;
  img.style.transform = '';
  img.classList.remove('up2');
  if (back && !still.matches)
    img.animate([{ transform: from }, { transform: 'none' }], { duration: 140, easing: 'ease-out' });
}
$('board').onpointerdown = (e) => {
  if (!$('result').hidden) return dismiss();
  if (!e.isPrimary || e.button || !G.live || !G.turn) return;
  /* a move is made from the position of the moment, not from one looked back at */
  if (S.ply !== G.ply.length) {
    clearSel();
    return show(G.ply.length);
  }
  const s = e.target.closest('[data-s]')?.dataset.s;
  if (!s) return;
  if (sel && drop(s)) return;
  const again = s === sel;
  choose(s);
  if (sel) grab = { s, id: e.pointerId, x: e.clientX, y: e.clientY, again };
};
addEventListener('pointermove', (e) => {
  if (e.pointerId !== grab?.id) return;
  if (!grab.on) {
    if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 5) return;
    grab.on = true;
    grab.img = cells[grab.s].querySelector('u img');
    grab.img?.classList.add('up2');
    $('board').classList.add('carry');
  }
  carry(e.clientX, e.clientY, e.pointerType === 'touch');
  const s = under(e);
  aim(opts.some((o) => o.to === s) ? s : '');
});
addEventListener('pointerup', (e) => {
  if (e.pointerId !== grab?.id) return;
  /* a second click on the piece puts it down */
  if (!grab.on) return grab.again ? clearSel() : release();
  const s = under(e);
  if (!opts.some((o) => o.to === s)) return release(true);
  /* a pawn waits on its last square until the new piece is chosen */
  const r = cells[s].getBoundingClientRect();
  carry(r.x + r.width / 2, r.y + r.height / 2);
  grab = { s: grab.s, img: grab.img };
  aim();
  $('board').classList.remove('carry');
  drop(s, true);
});
addEventListener('pointercancel', (e) => e.pointerId === grab?.id && release(true));
/* a finger on a piece carries it, a finger anywhere else scrolls the page */
$('board').addEventListener(
  'touchstart',
  (e) => {
    const own =
      G.live && !G.watch && e.target.closest('[data-s]')?.querySelector(S.pov === 'w' ? 'img.w' : 'img.bl');
    if ((grab || own) && e.cancelable) e.preventDefault();
  },
  {
    passive: false,
  },
);
$('board').ondragstart = (e) => e.preventDefault();
$('undo').onclick = () => {
  if (!G.turn || G.ply.length < 2) return;
  job++;
  for (let i = 0; i < 2; i++) {
    G.c.undo();
    G.ply.pop();
    G.times.pop();
    at.pop();
  }
  G.ev.length = Math.min(G.ev.length, G.ply.length + 1);
  cur = Math.min(cur, G.ply.length - 1);
  S.live = G.ply.map((p) => p.san).join(' ');
  G.jam?.recall(G.ply);
  clearSel();
  layout();
  show(G.ply.length);
  if (G.ply.length) turn(G.ply.length);
  else {
    G.turn = S.pov === 'w';
    if (!G.turn && playing) kickoff();
  }
  sync();
  save();
};
$('fin').onclick = () => finish();
/* everything that is not needed to listen lives in one panel */
function settings(open) {
  const pop = $('set');
  if (open && !pop.open) pop.showModal();
  if (!open) pop.close();
  if (open) {
    samples();
    pop.scrollTop = 0;
  }
}
$('cog').onclick = () => settings(true);
/* a click on the darkened page closes the panel; a drag that began inside does not */
let outside = false;
const beyond = (e) => {
  const r = $('set').getBoundingClientRect();
  return (
    e.target === $('set') &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  );
};
$('set').onpointerdown = (e) => (outside = beyond(e));
$('set').onclick = (e) => {
  if (outside && beyond(e)) settings(false);
};
$('shut').onclick = () => {
  settings(false);
  $('cog').focus();
};
$('lvl').onchange = (e) => {
  S.lvl = +e.target.value;
  save();
};
const MONTH = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
/* the longest list of own games */
const MOST = 200;
/* the games of a PGN text that can be read */
function games(text, last) {
  const all = text
      .replace(/\r/g, '')
      .trim()
      .split(/\n\s*\n(?=\[Event )/),
    /* a game that has just been added stands at the end of the list, those of a file at its beginning */
    parts = last ? all.slice(-MOST) : all.slice(0, MOST),
    ok = [];
  for (const s of parts) {
    try {
      const g = read(s),
        h = g.H,
        nm =
          h.White && h.White !== '?' ? `${natural(h.White)} vs ${natural(h.Black || '?')}` : 'Your own game';
      ok.push({
        name:
          nm +
          (h.Event === 'Live game' && h.Time
            ? `, ${+h.Date.slice(8)} ${MONTH[+h.Date.slice(5, 7) - 1]} ${h.Time}`
            : /^\d{4}/.test(h.Date || '')
              ? `, ${h.Date.slice(0, 4)}`
              : ''),
        pgn: s.trim(),
      });
    } catch {
      /* not a game */
    }
  }
  return ok;
}
function load(text, ply, last) {
  const ok = games(text, last);
  if (!ok.length) return false;
  own = ok;
  /* only what is in the list is kept, so the text does not outgrow the storage of the browser */
  S.own = ok.map((o) => o.pgn.trim()).join('\n\n');
  options();
  pick(GAMES.length + (last ? ok.length - 1 : 0), ply);
  sync();
  return true;
}
function sync() {
  portUi();
  players();
  $('power').ariaChecked = S.vis;
  document.body.classList.toggle('dark', !S.vis);
  [...$('modes').children].forEach((b) => {
    b.disabled = !S.vis;
    b.ariaPressed = S.vis && b.dataset.v === S.viz;
  });
  dirty = true;
  if (!playing) label(0);
  $('react').value = S.react;
  $('lvl').value = S.lvl;
  $('game').value = S.on ? 'live' : S.game;
  $('undo').hidden = !G.ply.length || !!G.watch;
  $('fin').hidden = !G.ply.length && !G.watch;
  $('fin').textContent = G.watch ? 'Stop watching' : 'Finish';
  $('game').lastElementChild.textContent = G.watch
    ? 'Live game on Lichess'
    : 'Live game against the computer';
  document.querySelectorAll('#pov button').forEach((b) => (b.disabled = !!(G.live && G.ply.length)));
  $('undo').disabled = !(G.live && G.turn && G.ply.length > 1);
  $('fin').disabled = !(G.live && (G.watch || G.ply.length > 1));
  $('bpm').value = S.bpm;
  $('bpmo').textContent = Math.round(S.bpm * tf);
  volume();
  beats();
  $('len').value = S.len;
  $('gen').value = S.gen;
  /* Portrait is written for a finished game */
  for (const o of $('gen').options) o.hidden = o.disabled = !!G.live && o.value === 'Portrait';
  keys();
  document
    .querySelectorAll('#pov button')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === (S.whole ? 'a' : S.pov)));
  document
    .querySelectorAll('#seq .m')
    .forEach((b) => b.setAttribute('aria-pressed', S.mute.includes(b.dataset.p)));
}
/* change the grid without losing the place */
function regrid(f) {
  if (G.live) {
    G.jam = G.bar = null;
    f();
    layout();
    sync();
    show(S.ply);
    if (G.turn) turn(G.ply.length);
    return save();
  }
  const was = playing;
  if (was) stop();
  LOG = [];
  f();
  layout();
  sync();
  show(S.ply);
  if (was) play();
  save();
}
const save = () => {
  queueMicrotask(() => {
    try {
      link();
    } catch {}
  });
  try {
    localStorage.chessSeq2 = JSON.stringify(S);
  } catch {}
};
$('gen').innerHTML = STYLES.map((g) => `<option>${g}</option>`).join('');
/* the same choice as keys, for the device */
$('keys').innerHTML = STYLES.map(
  (g, i) =>
    `<button data-g="${g}" title="${g}" style="--i:${i};--c:${i % 3};--l:${Math.floor(i / 3)}"><i aria-hidden="true">${i + 1}</i><span>${g}</span></button>`,
).join('');
/* our links in the corner, only those that have an address (links.js) */
document.querySelectorAll('[data-link]').forEach((e) => {
  const to = LINKS[e.dataset.link];
  e.hidden = !to;
  if (to) e.href = to;
});
/* the notes about Portrait in "About" */
document.querySelectorAll('[data-hides]').forEach((e) => (e.hidden = HIDDEN.includes('Portrait')));
$('keys').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b || b.dataset.g === $('gen').value) return;
  $('gen').value = b.dataset.g;
  $('gen').onchange();
};
const keys = () =>
  [...$('keys').children].forEach((b) => {
    b.ariaPressed = b.dataset.g === $('gen').value;
    b.disabled = !!G?.live && b.dataset.g === 'Portrait';
  });
$('gen').onchange = async () => {
  const g = $('gen').value;
  keys();
  if (isStrudel(g))
    try {
      await loadStrudel();
      if (G.live && playing) await gear(g);
      /* another genre was picked while this one was loading */
      if ($('gen').value !== g) return;
    } catch {
      $('gen').value = S.gen;
      keys();
      return say(`Could not load ${g}. Check your connection and choose the genre again.`);
    }
  regrid(() => {
    const { bpm, len } = GEN[g];
    Object.assign(S, { gen: g, bpm, len }, preset(g));
    beat(S, g);
    glide();
    if (!PT()) S.whole = false;
    tempo();
  });
};
$('pov').onclick = async (e) => {
  const v = e.target.dataset.v;
  if (!v) return;
  if (G.live) {
    if (G.ply.length) return;
    const was = playing;
    S.pov = v;
    enter();
    if (was) play();
  } else {
    /* the whole game is heard only in genres that are written in advance */
    if (v === 'a' && !PT() && isStrudel(HOME))
      try {
        await loadStrudel();
      } catch {
        return say('Could not load Strudel. Check your connection and try again.');
      }
    regrid(() => {
      S.whole = v === 'a';
      S.pov = v === 'b' ? 'b' : 'w';
      if (S.whole && !PT()) {
        Object.assign(S, home());
        beat(S, S.gen);
        glide();
        tempo();
      }
    });
  }
};
$('len').onchange = (e) => regrid(() => (S.len = +e.target.value));
$('bpm').oninput = (e) => {
  S.bpm = +e.target.value;
  $('bpmo').textContent = Math.round(S.bpm * tf);
  tempo();
  beats();
  save();
};
/* ---------- the knobs of the beat and of the effects ----------
   On the device they are knobs, in the settings sliders. A new genre turns them to its own places
   (preset() in strudel.js, GEN for the tempo), and a double click returns one there. Tempo works in every genre, the others where there is a beat */
const BEAT = {
  bpm: { name: 'Tempo', min: 60, max: 180, unit: '' },
  swing: { name: 'Swing', min: 0, max: 60, unit: '%' },
  kick: { name: 'Kick', min: 0, max: 150, unit: '%' },
  snare: { name: 'Snare', min: 0, max: 150, unit: '%' },
  hats: { name: 'Hats', min: 0, max: 150, unit: '%' },
  /* the second row: effects */
  dist: { name: 'Distort', min: 0, max: 100, unit: '%' },
  filt: { name: 'Filter', min: -100, max: 100, unit: '' },
  crush: { name: 'Crush', min: 0, max: 100, unit: '%' },
  echo: { name: 'Echo', min: 0, max: 200, unit: '%' },
  verb: { name: 'Reverb', min: 0, max: 200, unit: '%' },
};
const reads = (k, v = S[k]) =>
    k === 'filt'
      ? v
        ? `${v < 0 ? 'Low' : 'High'} ${Math.abs(v)}`
        : 'Off'
      : `${Math.round(k === 'bpm' ? v * tf : v)}${BEAT[k].unit}`,
  dial = (k, n) =>
    `<input type="range" data-k="${k}" min="${BEAT[k].min}" max="${BEAT[k].max}" aria-label="${n}" />`;
$('beat').innerHTML = Object.entries(BEAT)
  .map(
    ([k, { name }], i) =>
      `<div class="turn${i > 4 ? ' fx' : ''}" data-k="${k}" style="--i:${i % 5}">${dial(k, name)}<b>${name}</b></div>`,
  )
  .join('');
$('beatset').innerHTML = Object.entries(BEAT)
  .slice(1)
  .map(([k, { name }]) => `<label>${name} <output data-k="${k}"></output>${dial(k, name)}</label>`)
  .join('');
function beats() {
  crest();
  const on = isStrudel(S.gen);
  for (const k in BEAT) {
    const { min, max, name } = BEAT[k],
      off = !on && k !== 'bpm';
    document.querySelectorAll(`input[data-k=${k}]`).forEach((e) => {
      e.value = S[k];
      e.disabled = off;
      e.setAttribute('aria-valuetext', reads(k));
    });
    const e = $('beat').querySelector(`[data-k=${k}]`);
    e.style.setProperty('--turn', Math.round(((S[k] - min) / (max - min)) * 40));
    e.classList.toggle('off', off);
    e.title = off ? `${name}: not used in ${S.gen}` : `${name}: ${reads(k)}`;
  }
  document.querySelectorAll('#beatset output').forEach((o) => (o.textContent = reads(o.dataset.k)));
}
/* the knobs turn by themselves to the places of a new genre */
let gliding;
function glide() {
  $('beat').classList.add('glide');
  clearTimeout(gliding);
  gliding = setTimeout(() => $('beat').classList.remove('glide'), 900);
}
let rebeat, shows;
function setBeat(k, v) {
  $('beat').classList.remove('glide');
  const { min, max, name } = BEAT[k];
  v = Math.max(min, Math.min(max, Math.round(v)));
  /* the filter is easy to put out: its middle holds a little */
  if (k === 'filt' && Math.abs(v) < 6) v = 0;
  /* the small screen shows the value while the knob turns */
  $('dial').textContent = k === 'filt' && v ? `${reads(k, v)}` : `${name} ${reads(k, v)}`;
  $('dial').style.setProperty('--len', $('dial').textContent.length);
  $('now').classList.add('dial');
  clearTimeout(shows);
  shows = setTimeout(() => $('now').classList.remove('dial'), 1100);
  if (v === S[k]) return;
  S[k] = v;
  if (k === 'bpm') {
    $('bpm').value = v;
    $('bpm').oninput({ target: $('bpm') });
    return;
  }
  beats();
  save();
  clearTimeout(rebeat);
  rebeat = setTimeout(groove, 30);
}
/* the notes already written get the new beat, and the track goes on from the same step */
function groove() {
  beat(S, S.gen);
  if (RV()) {
    retune(G.M.notes);
    rowsShow(barNow);
  } else if (LC()) {
    if (G.bar) retune([...G.bar.values()].flat());
    if (shown) codeShow(shown, codeN, null);
  }
  dirty = true;
}
const handle = (e) => e.target.closest?.('.turn:not(.off)');
let held = null;
$('beat').oninput = (e) => setBeat(e.target.dataset.k, +e.target.value);
$('beatset').oninput = (e) => setBeat(e.target.dataset.k, +e.target.value);
$('beat').onpointerdown = (e) => {
  const t = handle(e);
  if (!t || e.button) return;
  e.preventDefault();
  t.setPointerCapture(e.pointerId);
  t.firstElementChild.focus({ preventScroll: true, focusVisible: false });
  const k = t.dataset.k;
  held = { k, x: e.clientX, y: e.clientY, v: S[k] };
  setBeat(k, S[k]);
};
$('beat').onpointermove = (e) => {
  if (!held) return;
  const { min, max } = BEAT[held.k];
  setBeat(held.k, held.v + ((held.y - e.clientY + e.clientX - held.x) * (max - min)) / 160);
};
$('beat').onpointerup = $('beat').onpointercancel = () => (held = null);
$('beat').ondblclick = (e) => {
  const k = handle(e)?.dataset.k;
  if (k) setBeat(k, preset(S.gen)?.[k] ?? GEN[S.gen].bpm);
};
/* on each knob: a wheel listener on a parent without a box of its own is never called */
for (const t of $('beat').children)
  t.addEventListener(
    'wheel',
    (e) => {
      const k = handle(e)?.dataset.k;
      if (!k) return;
      e.preventDefault();
      setBeat(k, S[k] - Math.sign(e.deltaY) * (k === 'bpm' ? 1 : k === 'filt' ? 10 : 5));
    },
    { passive: false },
  );
/* the slider in the settings and the knob on the device show the same volume */
function volume() {
  $('vol').value = $('knobv').value = S.vol;
  $('knob').style.setProperty('--turn', Math.round(S.vol * 0.4));
}
function loud(v) {
  S.vol = Math.max(0, Math.min(100, Math.round(v)));
  volume();
  say('');
  if (A) out.gain.setTargetAtTime(S.vol / 100, A.currentTime, 0.02);
  save();
}
$('vol').oninput = $('knobv').oninput = (e) => loud(+e.target.value);
/* drag up or to the right, or turn the wheel; two clicks bring back the usual volume */
let grip = null;
$('knob').onpointerdown = (e) => {
  if (e.button) return;
  e.preventDefault();
  $('knob').setPointerCapture(e.pointerId);
  $('knobv').focus({ preventScroll: true, focusVisible: false });
  grip = { x: e.clientX, y: e.clientY, v: S.vol };
};
$('knob').onpointermove = (e) => {
  if (grip) loud(grip.v + (grip.y - e.clientY + e.clientX - grip.x) / 1.6);
};
$('knob').onpointerup = $('knob').onpointercancel = () => (grip = null);
$('knob').ondblclick = () => loud(80);
$('knob').addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    loud(S.vol - Math.sign(e.deltaY) * 3);
  },
  { passive: false },
);
$('react').oninput = (e) => {
  S.react = +e.target.value;
  save();
};
$('clk').parentNode.hidden = STEADY;
$('clk').onchange = (e) => regrid(() => (S.clk = e.target.checked));
$('game').onchange = (e) => {
  const v = e.target.value;
  if (v === 'live') return (shelve(), enter());
  /* a live game in progress is kept at the end of the list */
  if (S.on) finish();
  pick(+v);
  sync();
  save();
};
/* ---------- the menu on the screen of the device ----------
   PAGE: '' the code is in view, 'main', 'new' a game with the computer, 'watch' a game on Lichess, 'list' legendary games, 'mine' games that were played, watched or loaded.
   Only the screen opens it: keys and knobs never do, Play closes it and plays what is loaded */
let PAGE = '',
  colour = 'w',
  oops = '';
const LEVELS = [...$('lvl').options].map((o) => o.text),
  playedName = () =>
    G?.watch && G.live
      ? `${G.watch.names.w} vs ${G.watch.names.b}`
      : G?.live
        ? 'Game with the computer'
        : (GAMES[S.game]?.[0] ?? own[S.game - GAMES.length]?.name ?? '');
/* an unfinished game with the computer gives way to another one: it goes to "Your games" */
function shelve() {
  const w = S.wait;
  S.wait = null;
  if (!w?.live) return;
  S.pov = w.pov;
  enter(w.live);
  leave();
}
/* the signs of the first page, drawn in lines on a field of 20 */
const SIGN = {
  back: '<path d="M6 3.5v13L16.5 10z" />',
  new: '<circle cx="10" cy="5.5" r="3" /><path d="M7 8.5h6M8.3 8.5c0 3-.8 4.7-2.8 6.5h9c-2-1.8-2.8-3.5-2.8-6.5M4.5 17.5h11" />',
  watch:
    '<path d="M1.5 10C4 6 7 4.5 10 4.5S16 6 18.5 10C16 14 13 15.5 10 15.5S4 14 1.5 10z" /><circle cx="10" cy="10" r="2.5" />',
  list: '<path d="M3 14.5 1.8 6l4.7 3.5L10 3.5l3.5 6L18.2 6 17 14.5zM3.5 17.5h13" />',
  mine: '<path d="M2 16.5V4h5.5l2 2.5H18v10zM2 9.5h16" />',
  disk: '<path d="M11.5 2H4.5v16h11V6zM11.5 2v4h4M10 15V9.5M7.5 12 10 9.5 12.5 12" />',
};
const row = (act, text, note = '', more = '') =>
    `<button data-act="${act}" ${more}>${SIGN[act] ? `<svg viewBox="0 0 20 20" aria-hidden="true">${SIGN[act]}</svg>` : ''}<b></b>${note && `<small>${note}</small>`}</button>`.replace(
      '<b></b>',
      () => `<b>${text.replace(/[&<]/g, (c) => (c === '&' ? '&amp;' : '&lt;'))}</b>`,
    ),
  choice = (act, list, on) =>
    `<div class="pick">${list.map(([v, t]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${v === on}">${t}</button>`).join('')}</div>`;
/* the line over the menu and over the code */
function crest() {
  /* a game that has begun can be returned to */
  const begun = !!(G.live ? G.ply.length : S.ply);
  $('home').textContent = PAGE === 'main' ? 'Back' : 'Menu';
  $('home').hidden = PAGE === 'main' && !begun;
  $('title').textContent =
    {
      new: 'New game',
      watch: 'Watch a game',
      list: 'Legendary games',
      mine: 'Your games',
      main: begun ? '' : 'What shall we play?',
    }[PAGE] || playedName();
  $('meta').textContent = `${S.gen} ${Math.round(S.bpm * tf)}`;
}
function menu(page, focus) {
  /* the page was left before the game opened */
  if (PAGE === 'watch') looking++;
  PAGE = page;
  document.body.classList.toggle('menu', !!page);
  $('menu').hidden = !page;
  crest();
  if (page === 'main')
    $('menu').innerHTML =
      (S.wait
        ? row(
            'back',
            S.wait.live ? 'Continue your game' : 'Continue watching',
            S.wait.live ? `Move ${(S.wait.live.split(' ').length >> 1) + 1}` : 'Lichess',
          )
        : '') +
      row('new', 'New game with the computer') +
      row('list', 'Legendary games') +
      row('mine', 'Your games', own.length ? String(own.length) : 'None yet') +
      row('watch', 'Watch a game', 'Lichess') +
      row('disk', 'Load a game file', oops || 'PGN');
  if (page === 'new')
    $('menu').innerHTML =
      `<p>You play</p>${choice(
        'side',
        [
          ['w', 'White'],
          ['b', 'Black'],
        ],
        colour,
      )}<p>Opponent</p>` +
      choice(
        'lvl',
        LEVELS.map((t, i) => [i, t]),
        S.lvl,
      ) +
      row('go', 'Start', '', 'class="go"');
  if (page === 'watch')
    $('menu').innerHTML =
      `<p id="linkp">Link to a game on Lichess</p>
      <input id="link" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="lichess.org/…" aria-labelledby="linkp" />` +
      row('look', 'Watch', '', 'class="go"') +
      `<p id="linkm" role="status">Watch games of others, not your own: the screen shows who is better</p>`;
  if (page === 'list')
    $('menu').innerHTML = SHELF.map(
      ([part, list]) =>
        `<p>${part}</p>` +
        list
          .map((s) => {
            /* 'Botvinnik vs Tal, 1960, game 6': the players, then the year on the right */
            const i = SLUG.indexOf(s),
              [who, ...when] = GAMES[i][0].split(', ');
            return row('game', who, when.join(', '), `data-v="${i}"`);
          })
          .join(''),
    ).join('');
  if (page === 'mine')
    $('menu').innerHTML = own.length
      ? own.map((o, i) => row('game', o.name, '', `data-v="${GAMES.length + i}"`)).join('')
      : '<p>Games you play, watch or load are kept here</p>' +
        row('new', 'New game with the computer') +
        row('disk', 'Load a game file', 'PGN');
  oops = '';
  const first = $('menu').querySelector('button:not(:disabled)');
  cursor(/new|watch/.test(page) ? $('menu').querySelector('.go') : first);
  if (focus) (page === 'watch' ? $('link') : first)?.focus();
  dirty = true;
}
/* the bar over one row, as on a hardware sequencer: the pointer, Tab and the arrows move it */
function cursor(b) {
  if (!b || b.disabled) return;
  $('menu').querySelector('.cur')?.classList.remove('cur');
  b.classList.add('cur');
}
for (const t of ['pointerover', 'focusin'])
  $('menu').addEventListener(t, (e) => cursor(e.target.closest('button')));
function move(by) {
  const all = [...$('menu').querySelectorAll('button:not(:disabled)')],
    i = all.findIndex((b) => b.classList.contains('cur'));
  all[Math.max(0, Math.min(all.length - 1, i + by))]?.focus();
}
/* a game in progress is kept in the list; the side we had there does not turn the next board */
function leave() {
  if (!S.on) return;
  finish();
  S.pov = 'w';
  S.flip = false;
}
$('home').onclick = () => menu(PAGE === 'main' ? '' : 'main', PAGE !== 'main');
$('menu').onclick = (e) => {
  const b = e.target.closest('button'),
    v = b?.dataset.v;
  if (!b) return;
  const again = () => {
    menu('new');
    $('menu').querySelector(`[data-act=${b.dataset.act}][data-v="${v}"]`).focus();
  };
  const act = {
    back() {
      const { live, watch: id, pov } = S.wait;
      /* it waits on if Lichess does not answer */
      if (id)
        return watch(`lichess.org/${id}${pov === 'b' ? '/black' : ''}`, (t) =>
          t ? say(t) : (S.wait = null),
        );
      leave();
      S.wait = null;
      S.pov = pov;
      S.flip = false;
      enter(live);
      play();
    },
    new: () => menu('new', true),
    list: () => menu('list', true),
    mine: () => menu('mine', true),
    watch: () => menu('watch', true),
    look: () => watch($('link').value, (t) => $('linkm') && ($('linkm').textContent = t)),
    disk: () => $('disk').click(),
    side: () => ((colour = v), again()),
    lvl: () => ((S.lvl = +v), sync(), save(), again()),
    go() {
      if (S.on) finish();
      shelve();
      S.pov = colour;
      S.flip = false;
      enter();
      play();
    },
    game() {
      leave();
      pick(+v);
      sync();
      save();
      play();
    },
  };
  act[b.dataset.act]?.();
};
$('menu').addEventListener('keydown', (e) => {
  if (e.target.id === 'link' && e.key === 'Enter') $('menu').querySelector('.go').click();
});
/* a file adds its games in front of the ones that are already there */
$('disk').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  /* every game must begin with its Event line, or two texts in a row become one game */
  const whole = (t) =>
      ((t = t.replace(/^\uFEFF/, '').trim()), t.startsWith('[Event '))
        ? t
        : '[Event "?"]\n' + (t[0] === '[' ? '' : '\n') + t,
    text = whole(await f.text());
  const n = games(text).length;
  if (!n) {
    oops = 'could not read this file';
    return menu('main', true);
  }
  leave();
  const old = own;
  /* a large file leaves room for the newest games that were here */
  const fresh = games(text).slice(0, Math.max(MOST / 2, MOST - own.length)),
    kept = own.slice(-Math.max(1, MOST - fresh.length));
  load([...fresh, ...kept].map((o) => whole(o.pgn)).join('\n\n'), 0);
  own.forEach((o) => (o.ev ||= old.find((x) => x.pgn === o.pgn)?.ev));
  save();
  if (n > 1) {
    menu('mine');
    return $('menu').querySelector(`[data-v="${GAMES.length}"]`).focus();
  }
  play();
};
$('play').onclick = () => {
  if (!playing) play();
};
$('hold').onclick = () => {
  if (!playing) return;
  pause();
  $('hold').dataset.on = 1;
  save();
};
$('first').onclick = () => hop(0);
$('prev').onclick = () => hop(S.ply - 1);
$('next').onclick = () => hop(S.ply + 1);
const DEMO = {
  p: ['e2', 'e4'],
  n: ['g1', 'f3'],
  b: ['f1', 'b5'],
  r: ['a1', 'a8'],
  q: ['d1', 'h5'],
  k: ['e1', 'e2'],
};
$('seq').onclick = async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const p = b.dataset.p;
  if (b.className === 'm') {
    S.mute = S.mute.includes(p) ? S.mute.replace(p, '') : S.mute + p;
    sync();
    save();
    return;
  }
  await wake();
  if (CL())
    try {
      await orchestra();
    } catch {}
  out.gain.cancelScheduledValues(0);
  out.gain.setValueAtTime(S.vol / 100, A.currentTime);
  const m = { piece: p, color: 'w', from: DEMO[p][0], to: DEMO[p][1], d: 4 },
    l = S.ply ? G.ply[S.ply - 1].v.lvl : 2;
  m.path = path(m);
  SC = mode(l);
  soundCl(m, A.currentTime + 0.03, unit(), 1);
};
addEventListener('keydown', (e) => {
  /* Ctrl+1, Alt+Left and the like belong to the browser */
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  /* Esc and Tab in the open settings belong to the dialog */
  if ($('set').open && !/^Digit|Space/.test(e.code)) return;
  const slider = e.target.type === 'range' && !e.key.startsWith('Arrow');
  if (
    (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !slider) ||
    /* a button takes the space bar itself; Play and Pause both mean "the other one" */
    (e.code === 'Space' && e.target.tagName === 'BUTTON' && !/^(play|hold)$/.test(e.target.id))
  )
    return;
  if (e.key === 'Escape' && !$('result').hidden) dismiss();
  else if (e.code === 'Space') {
    e.preventDefault();
    $(playing ? 'hold' : 'play').click();
  } else if (DEV() && PAGE && /^Arrow(Up|Down)$/.test(e.key)) {
    e.preventDefault();
    move(e.key === 'ArrowUp' ? -1 : 1);
  } else if (STYLES[+e.key - 1]) $('keys').children[+e.key - 1].click();
  else if (e.code === 'KeyV') {
    const i = VIEWS.findIndex((v) => v[0] === S.viz);
    picture(VIEWS[(i + 1) % VIEWS.length][0]);
  } else if (e.code === 'KeyF') wide();
  else if (e.key === 'ArrowRight') hop(S.ply + 1);
  else if (e.key === 'ArrowLeft') hop(S.ply - 1);
});

function start(d) {
  let s = d && d.bpm ? d : null;
  if (!s)
    try {
      s = JSON.parse(localStorage.chessSeq2 || 'null');
    } catch {}
  if (s) {
    for (const k in S) if ((typeof s[k] === typeof S[k] && s[k] !== null) || k === 'own') S[k] = s[k];
    if (isStrudel(S.gen)) S.len = GEN[S.gen].len;
    if (!GEN[S.gen]) Object.assign(S, home());
  }
  if (HIDDEN.includes(S.gen)) Object.assign(S, home());
  if (!S.tuned) Object.assign(S, preset(S.gen));
  else if (S.tuned < 2) {
    const { echo = 100, verb = 100 } = preset(S.gen) ?? {};
    Object.assign(S, { echo, verb });
  }
  /* Classical had no knobs and another tempo before */
  if (S.tuned < 3 && S.gen === 'Classical') Object.assign(S, { bpm: GEN.Classical.bpm }, preset('Classical'));
  S.tuned = 3;
  /* the switches of the voices are out of sight (#lanes), so nothing may stay muted */
  S.mute = S.pmute = '';
  if (!S.pulse) Object.assign(S, { pulse: 1, viz: 'terrain' });
  if (['scope', 'fluid'].includes(S.viz)) S.viz = 'tunnel';
  /* a view that is no longer there */
  if (!VIEWS.some((v) => v[0] === S.viz)) S.viz = 'terrain';
  /* open once on the new mode, unless a live game is waiting */
  if (S.pt < 2) {
    if (S.pt === 1 && S.own && S.game > 4) S.game++;
    const first = !S.pt;
    S.pt = 2;
    if (first && !S.on) Object.assign(S, { game: 0, ply: 0, whole: true, pov: 'w' }, home());
  }
  if (S.game >= S.known) S.game += GAMES.length - S.known;
  S.known = GAMES.length;
  beat(S, S.gen);
  const g = S.game,
    o = S.own,
    /* the game that was going on does not go on by itself: the menu offers to continue it */
    left = S.on && (S.watch ? { watch: S.watch, pov: S.pov } : S.live && { live: S.live, pov: S.pov });
  if (S.on) Object.assign(S, { pov: 'w', flip: false });
  S.game = 0;
  options();
  /* the page always opens with the menu and a game that has not begun */
  if (o) load(o, 0);
  pick(g < GAMES.length || own[g - GAMES.length] ? g : 0);
  if (left) {
    shelve();
    S.wait = left;
    /* it was over, only not in the list yet */
    const c = new Chess();
    for (const s of left.live?.split(' ') ?? []) c.move(s);
    if (c.isGameOver()) shelve();
    pick(S.game);
  }
  sync();
  save();
  menu('main');
  frame();
}
/* links: #game or #game-side, where side is w, b or all */
function link() {
  if (G.live || S.game >= GAMES.length || !PT() || RV()) {
    if (location.hash) history.replaceState(null, '', location.pathname);
    return;
  }
  const h = '#' + SLUG[S.game] + '-' + (S.whole ? 'all' : S.pov);
  if (location.hash !== h) history.replaceState(null, '', h);
}
/* first: the page has just been opened, so the menu stays in view and the game of the link waits on the board */
async function route(first) {
  const m = /^#([a-z]+)(?:-(w|b|all))?$/.exec(location.hash),
    g = m ? SLUG.indexOf(m[1]) : -1;
  if (g < 0 || S.on) return;
  if (isStrudel(HOME))
    try {
      await loadStrudel();
    } catch {
      return;
    }
  stop();
  Object.assign(S, home(), {
    whole: (m[2] || 'all') === 'all',
    pov: m[2] === 'b' ? 'b' : 'w',
  });
  beat(S, S.gen);
  tempo();
  pick(g);
  sync();
  save();
  menu(first ? 'main' : '');
}
const asked = location.hash;
/* the genre to open with may need the library before the first layout */
{
  let o = null;
  try {
    o = JSON.parse(localStorage.chessSeq2 || 'null');
  } catch {}
  const g = o && GEN[o.gen] && !HIDDEN.includes(o.gen) && !(o.pt < 2) ? o.gen : HOME;
  if (isStrudel(g))
    try {
      await loadStrudel();
    } catch {
      /* the page opens silent, and Play tries again: gear() */
    }
}
start();
if (asked) {
  history.replaceState(null, '', asked);
  await route(true);
}
/* the scene is drawn: src/loading.js may show it */
dispatchEvent(new Event('scene'));
addEventListener('hashchange', () => route());
/* offline render of the whole track, used to check levels */
window.renderTrack = async (sec, from = 0, tell) => {
  if (CL() || PT()) {
    await wake();
    await orchestra();
  }
  H = null;
  LV = null;
  barO = null;
  const c = new OfflineAudioContext(2, 44100 * sec, 44100);
  const o = A,
    q = out,
    b = B;
  B = {};
  rig(c);
  out.gain.value = 0.8;
  let k = 0,
    t = 0.05;
  tf = 1;
  const marks = (window.marks = []);
  for (let s = from; s < total && t < sec; s++) {
    while (k < at.length - 1 && at[k + 1] <= s) k++;
    cur = k;
    if (at[k] === s) marks.push([t, G.ply[k].san]);
    const s16 = PT() || STEADY ? stepLen(k) : unit();
    doStep(s, t, s16, k);
    t += s16;
  }
  window.trackEnd = t;
  /* the closing chord, as in tick() */
  if (tell && CL() && !G.ply.at(-1)?.mate) {
    tutti(t, triad(0), 2.8, 0.6);
    timp(t, 33, 0.6);
  }
  A = o;
  out = q;
  B = b;
  tell?.(0.5);
  return c.startRendering();
};
window.evalAll = async () => {
  const o = {};
  for (let i = 0; i < GAMES.length; i++) {
    pick(i);
    job++;
    await busy;
    await 0;
    G.ev = [];
    await analyse(G, 'go depth 14');
    o[i] = G.ev;
  }
  return o;
};
window.dbg = () => G;
