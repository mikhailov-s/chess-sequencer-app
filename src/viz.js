/* Three ways to look at the music, which follow the sound, and the strip with the whole game,
   a pure function of the position in the track, so it can be scrubbed.

   st = { pos, t, run, still, notes, at, ply, ev, n, total, up, live }
     pos    place in the track, in sixteenths (float); t is seconds, only for wobble
     notes  sorted [{ row: 'w' | 'b' | 'acc' | 'stage', m: midi, s: start, len, v }]
     ev     evaluation after every ply, -1 (black wins) .. 1 (white wins)
     up     the side drawn on top */
import { tunnel } from './tunnel.js';
import { terrain } from './terrain.js';
import { clock } from './shader.js';
/* colours of the current theme, see look.js */
let K;
const SIDE = { w: '', b: '' };
export function dress(pal) {
  K = pal;
  SIDE.w = pal.w;
  SIDE.b = pal.b;
}
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x)),
  FONT = "'Golos Text', system-ui, sans-serif";

/* per-sixteenth tables: pitch and loudness of both voices, the beat, the evaluation */
let key = [],
  T;
export function table(st) {
  const k = [st.notes, st.notes.length, st.at, st.at.length, st.ev.join()];
  if (T && k.every((x, i) => x === key[i])) return T;
  key = k;
  const last = st.notes.length ? st.notes[st.notes.length - 1].s + 80 : 0,
    N =
      Math.ceil(Number.isFinite(st.total) ? st.total : Math.max(last, (st.at[st.at.length - 1] || 0) + 64)) +
      1,
    f = () => new Float32Array(N);
  T = { N, w: f(), b: f(), wv: f(), bv: f(), acc: f(), stage: f(), ev: f() };
  for (const n of st.notes) {
    const a = Math.max(0, Math.floor(n.s + 0.01)),
      z = Math.min(N, Math.max(a + 1, Math.round(n.s + n.len)));
    for (let i = a; i < z; i++) {
      const fade = 1 - (0.45 * (i - a)) / Math.max(4, n.len);
      if (n.row === 'w' || n.row === 'b') {
        T[n.row][i] = Math.max(T[n.row][i], clamp((n.m - 44) / 48, 0.08) * fade);
        T[n.row + 'v'][i] = Math.max(T[n.row + 'v'][i], n.v * fade);
      } else if (T[n.row]) T[n.row][i] += n.v * fade * (n.row === 'acc' ? 0.6 : 1);
    }
  }
  let i = -1;
  for (let s = 0; s < N; s++) {
    while (i < st.at.length - 1 && st.at[i + 1] <= s) i++;
    const a = i > 0 ? st.ev[i - 1] : 0,
      b = i >= 0 ? st.ev[i] : 0;
    T.ev[s] = i < 0 ? 0 : a + (b - a) * ease((s - st.at[i] + 1) / 6);
  }
  return T;
}
const near = (a, s) => {
  const i = clamp(Math.floor(s), 0, a.length - 1),
    j = Math.min(a.length - 1, i + 1);
  return a[i] + (a[j] - a[i]) * clamp(s - i);
};
const mix = (a, b, t) => `color-mix(in oklab, ${a}, ${b} ${Math.round(t * 100)}%)`;

/* ---------- 1. terrain: the board as a landscape of attacked squares, see terrain.js ---------- */
const land = (c, w, h, st) => terrain(c, w, h, st) ?? grid(c, w, h, st);

/* ---------- 2. tunnel: a flight through chessboards, see tunnel.js ---------- */
const flight = (c, w, h, st) => tunnel(c, w, h, st, K.sheet) ?? grid(c, w, h, st);

/* ---------- 3. grid: a chessboard of columns ----------
   Files are bands from the bass to the hats, the front rank is now, and what sounded walks to the back:
   every rank shows what the one before it showed STEP seconds ago, so the wave never jumps */
const STEP = 0.13,
  tiles = Array.from({ length: 8 }, () => new Float32Array(8)),
  /* loudness smoothed twice: once it only follows, twice it also starts and ends softly */
  first = new Float32Array(8),
  second = new Float32Array(8),
  /* quiet and loud of every file, as it was lately: the height is between them, so the kick shows in any genre */
  quiet = new Float32Array(8),
  loud = new Float32Array(8).fill(0.3),
  past = [],
  tick = clock();
let hour = 0;
function grid(c, w, h, st) {
  const dt = tick(st.t),
    /* black on the device, where the picture is light on the glass: it has no edge on the dark field */
    ground = K.unit ? '#000' : K.well,
    f = st.still ? null : st.hear;
  let left = 0;
  hour += dt;
  for (let i = 0; i < 8; i++) {
    let v = 0;
    if (f) {
      const at = (k) => ((40 * 250 ** (k / 8)) / st.rate) * 2 * f.length;
      for (let k = Math.floor(at(i)); k < Math.min(f.length, at(i + 1)); k++) v = Math.max(v, f[k] / 255);
      loud[i] = Math.max(v, loud[i] - dt * 0.04, 0.3);
      quiet[i] = Math.min(v, quiet[i] + dt * 0.1);
      v = clamp((v - quiet[i]) / Math.max(0.16, loud[i] - quiet[i])) * clamp((v - 0.2) / 0.4) * 0.85;
    }
    first[i] += (v - first[i]) * (1 - Math.exp(-dt * (v > first[i] ? 14 : 4.5)));
    second[i] += (first[i] - second[i]) * (1 - Math.exp(-dt * 14));
  }
  past.push({ t: hour, v: second.slice() });
  while (past.length > 2 && past[1].t < hour - STEP * 7) past.shift();
  for (let r = 0, k = past.length - 1; r < 8; r++) {
    const t = hour - r * STEP;
    while (k > 0 && past[k].t > t) k--;
    const a = past[k],
      b = past[Math.min(past.length - 1, k + 1)],
      m = b.t > a.t ? clamp((t - a.t) / (b.t - a.t)) : 0;
    for (let i = 0; i < 8; i++) {
      tiles[r][i] = a.v[i] + (b.v[i] - a.v[i]) * m;
      left = Math.max(left, tiles[r][i]);
    }
  }
  c.globalAlpha = 1;
  c.fillStyle = ground;
  c.fillRect(0, 0, w, h);
  const tw = Math.min(w / 8.8, h / 5.8),
    th = tw * 0.5,
    up = h * 0.34,
    X = (x, y) => w / 2 + ((x - y) * tw) / 2,
    /* the middle of the board with its columns, as high as they are most of the time, is the middle of the screen */
    Y = (x, y) => h * 0.935 - th * 8 + ((x + y) * th) / 2,
    face = (pts, color, a) => {
      if (pts.every(([, y]) => y < 0) || pts.every(([, y]) => y > h)) return;
      c.globalAlpha = 1;
      c.fillStyle = ground;
      c.beginPath();
      for (const [x, y] of pts) c.lineTo(x, y);
      c.closePath();
      c.fill();
      c.fillStyle = color;
      c.globalAlpha = a;
      c.fill();
    };
  /* x runs along the files to the right front, y along the ranks to the left front */
  /* the board goes on to the edges of the screen as in a mirror: n and y are places, i and r are its file and rank there */
  const mir = (k) => ((k = ((k % 16) + 16) % 16), k > 7 ? 15 - k : k),
    ranks = tiles.map((_, r) => mix(SIDE.w, SIDE.b, r / 7));
  for (let y = -12; y < 20; y++)
    for (let n = -12; n < 20; n++) {
      if (X(n + 1, y) < 0 || X(n, y + 1) > w || Y(n + 1, y + 1) < 0 || Y(n, y) - up > h) continue;
      const i = mir(n),
        r = 7 - mir(y),
        v = tiles[r][i],
        z = 3 + v * up * (1 - r * 0.05),
        light = (n + y) & 1,
        color = ranks[r],
        a = [X(n, y), Y(n, y)],
        b = [X(n + 1, y), Y(n + 1, y)],
        d = [X(n + 1, y + 1), Y(n + 1, y + 1)],
        e = [X(n, y + 1), Y(n, y + 1)],
        lift = ([x, q]) => [x, q - z],
        top = (light ? 0.34 : 0.16) + 0.66 * v;
      face([e, d, lift(d), lift(e)], color, 0.1 + 0.4 * v);
      face([d, b, lift(b), lift(d)], color, 0.06 + 0.22 * v);
      face([lift(a), lift(b), lift(d), lift(e)], color, top);
    }
  c.globalAlpha = 1;
  return left > 0.004;
}

export const VIEWS = [
  ['terrain', 'Terrain', land],
  ['tunnel', 'Tunnel', flight],
  ['grid', 'Grid', grid],
];

/* ---------- the whole game on one strip ---------- */
export function strip(c, w, h, st, COL, hover) {
  c.clearRect(0, 0, w, h);
  const live = st.live,
    at = live ? st.ply.map((_, i) => i) : st.at,
    total = live ? Math.max(40, st.ply.length) : st.total,
    pos = live ? st.n : st.pos,
    D = live ? null : table(st),
    k = (w - 16) / total,
    X = (s) => 8 + s * k,
    /* on a low screen the moves and the marks get smaller, to leave room for the bars */
    low = h < 54,
    row = low ? 5 : 8,
    dot = low ? 2.5 : 4,
    H = h - (low ? 12 : 22),
    M = H / 2,
    sg = st.up === 'w' ? 1 : -1,
    lo = st.up === 'w' ? 'b' : 'w',
    bar = live ? Math.max(3, k) : Math.max(4, Math.ceil(4 / k) * k),
    n = Math.floor((total * k) / bar);
  let ply = 0;
  for (let j = 0; j < n; j++) {
    const s0 = (j * bar) / k,
      s1 = ((j + 1) * bar) / k;
    while (ply < at.length - 1 && at[ply + 1] <= s0 + 0.01) ply++;
    if (live && j >= at.length) break;
    const e = sg * (live ? st.ev[ply] || 0 : near(D.ev, (s0 + s1) / 2));
    let up = 0,
      dn = 0;
    if (D)
      for (let s = Math.floor(s0); s < s1 && s < D.N; s++) {
        up = Math.max(up, D[st.up][s] * (0.5 + D[st.up + 'v'][s]));
        dn = Math.max(dn, D[lo][s] * (0.5 + D[lo + 'v'][s]));
      }
    const d = Math.abs(pos - (s0 + s1) / 2) * k,
      lift = st.run && !live ? 1 + 0.45 * Math.exp(-d / 9) : 1,
      /* silhouette is the evaluation, texture is the music */
      room = low ? M - 1 : M - 9,
      a = Math.min(
        room,
        ((e > 0 ? e * room * (D ? 0.62 + 0.38 * clamp(up) : 1) : 0) + up * room * 0.34 + 1) * lift,
      ),
      b = Math.min(
        room,
        ((e < 0 ? -e * room * (D ? 0.62 + 0.38 * clamp(dn) : 1) : 0) + dn * room * 0.34 + 1) * lift,
      );
    c.globalAlpha = (s0 + s1) / 2 <= pos ? 1 : K.soon;
    c.fillStyle = SIDE[st.up];
    c.fillRect(8 + j * bar, M - a, bar - 1.2, a);
    c.fillStyle = SIDE[lo];
    c.fillRect(8 + j * bar, M + 1, bar - 1.2, b);
  }
  st.ply.forEach((p, i) => {
    if (at[i] == null) return;
    const x = X(at[i]),
      bw = Math.max(1.5, (live ? 1 : p.d) * k - 1.5);
    c.globalAlpha = i < st.n ? 1 : 0.4;
    c.fillStyle = COL[p.piece];
    c.fillRect(x, h - (p.color === st.up ? 2 * row : row), bw, low ? 4 : 6);
    if (p.tag) {
      const good = p.tag === 'good';
      c.globalAlpha = 1;
      c.fillStyle = good ? K.lit : K.bad;
      c.beginPath();
      c.arc(x + bw / 2, (p.color === st.up) === good ? dot + 1 : H - dot, dot, 0, 7);
      c.fill();
    }
  });
  c.globalAlpha = 1;
  c.fillStyle = K.lit;
  c.fillRect(clamp(X(pos), 8, w - 8) - 1, 0, 2, h);
  if (hover != null && !live) {
    const s = clamp((hover - 8) / k, 0, total - 0.01);
    let i = 0;
    while (i < at.length - 1 && at[i + 1] <= s) i++;
    if (!st.ply[i]) return;
    const x = X(at[i]);
    c.fillStyle = K.lit;
    c.globalAlpha = 0.18;
    c.fillRect(x, 0, Math.max(3, st.ply[i].d * k), h);
    c.globalAlpha = 1;
    c.font = `600 14px ${FONT}`;
    const t = `${(i >> 1) + 1}${i % 2 ? '…' : '.'} ${st.ply[i].san}`,
      tw = c.measureText(t).width + 16,
      tx = clamp(x + 6, 4, w - tw - 4);
    c.fillStyle = K.lit;
    c.fillRect(tx, 4, tw, 24);
    c.fillStyle = K.well;
    c.textBaseline = 'middle';
    c.fillText(t, tx + 8, 16.5);
  }
}
