/* The first picture of the add-on: the board as a landscape (WebGL 2, see shader.js).
   Only contour lines are drawn, no squares. The land is as high over a square as the number of pieces,
   of both sides, that hold it under attack, and its lines have the colour of the side that holds it
   with more of them. Only geometry is counted, as in net.js: no engine, no evaluation.
   After a move the land flows into its new shape. The bass lets it breathe a little, the kick sends a faint light
   up the slopes. Where there is no WebGL 2, terrain() answers null */
import { draw, band, clock } from './shader.js';
import { net } from './net.js';
const FRAG = `#version 300 es
precision highp float;
uniform vec2 size; uniform float time, tall, mid, age, past; uniform sampler2D land;
out vec4 o;
/* x: attackers, y: white's share of them -1 .. 1, z: squares of the last move. The board is -4 .. 4 */
/* beyond its edges the board is repeated as in a mirror, so that the land fills the screen */
vec4 at(vec2 p) { p = abs(mod(p - 4., 16.) - 8.) - 4.; return texture(land, p / 9. + .5); }
/* a line w dots wide at every whole number; f: how much v changes from dot to dot.
   It fades where the land is flat, or else it would spread there */
float line(float v, float w, float f) { float d = abs(fract(v - .5) - .5) / max(f, 1e-5); return smoothstep(w, w - 1.2, d) * min(1., .3 / max(f, .3)) * smoothstep(.0, .012, f); }
/* a light that rises from the plain to the tops */
float rise(float h, float age) { return smoothstep(1.3, .0, abs(h + .6 - age * 7.)) * smoothstep(.0, .12, age) * smoothstep(1.1, .3, age); }
void main() {
  vec2 p = (gl_FragCoord.xy * 2. - size) / size.y;
  /* the land as it is seen stands in the middle of the screen */
  p.y -= .26;
  float turn = .22 * sin(time * .11), s = sin(turn), c = cos(turn);
  vec3 eye = vec3(-s * 10.6, 7.2, c * 10.6), to = normalize(vec3(0, .5, .2) - eye),
    right = normalize(cross(to, vec3(0, 1, 0))), ray = normalize(to * 3.6 + right * p.x + cross(right, to) * p.y);
  float top = 7. * tall, t = (top - eye.y) / ray.y, end = -eye.y / ray.y, step = (end - t) / 48., was = t;
  for (int i = 0; i < 48; i++) {
    vec3 q = eye + ray * t;
    if (q.y < at(q.xz).x * tall) break;
    was = t; t += step;
  }
  for (int i = 0; i < 7; i++) {
    float m = (was + t) * .5; vec3 q = eye + ray * m;
    if (q.y < at(q.xz).x * tall) t = m; else was = m;
  }
  vec3 q = eye + ray * min(t, end);
  vec4 a = at(q.xz);
  float out1 = max(abs(q.x), abs(q.z)), e = .09;
  vec3 n = normalize(vec3((at(q.xz - vec2(e, 0)).x - at(q.xz + vec2(e, 0)).x) * tall, 2. * e, (at(q.xz - vec2(0, e)).x - at(q.xz + vec2(0, e)).x) * tall));
  float sun = clamp(dot(n, normalize(vec3(-.7, .75, .25))), 0., 1.), high = smoothstep(.3, 5., a.x);
  vec3 tint = mix(vec3(.36, .56, .72), vec3(.95, .9, .78), smoothstep(-.55, .55, a.y));
  /* the squares of the last move: the same lines in orange */
  tint = mix(tint, vec3(1.05, .42, .12), smoothstep(.1, .7, a.z));
  /* nothing but contour lines, three for an attacker. The land between them is black and hides the lines behind it */
  vec3 lift = cross(right, to), dx = right - ray * dot(right, n) / dot(ray, n), dy = lift - ray * dot(lift, n) / dot(ray, n);
  vec2 slope = -n.xz / n.y / tall * t * 2. / (size.y * 3.6);
  float rim = line(a.x * 3., size.y / 480. + .6, 3. * length(vec2(dot(slope, dx.xz), dot(slope, dy.xz))));
  vec3 col = tint * rim * (.34 + .5 * high + .1 * mid + .3 * (rise(a.x, age) + rise(a.x, past))) * (.55 + .45 * sun) * 1.25;
  /* out softly where the land turns away: a hill ends without crumbs of lines */
  col *= smoothstep(.03, .2, dot(n, -ray));
  /* the ground is pure black: #stage is light on the glass, so the picture has no edge on a dark field */
  /* the board itself is brighter than its mirror images */
  col *= mix(.5, 1., smoothstep(5., 3.6, out1)) * smoothstep(30., 13., t);
  o = vec4(col, 1);
}`;
const N = 104,
  /* the sheet is 9 squares wide: half a square of plain round the board */
  CELLS = 8,
  kernel = new Float32Array(N * CELLS),
  half = new Float32Array(N * CELLS * 3),
  data = new Float32Array(N * N * 4);
for (let i = 0; i < N; i++)
  for (let k = 0; k < CELLS; k++) {
    const d = ((i + 0.5) / N) * 9 - 0.5 - (k + 0.5);
    kernel[i * CELLS + k] = Math.exp(-(d * d) / 0.34) / 1.033;
  }
/* 64 squares as the screen shows them, three numbers each: where the land is, how fast it goes, where to */
const now = new Float32Array(192),
  speed = new Float32Array(192),
  goal = new Float32Array(192);
const kick = band(30, 110, 2.9),
  bass = band(70, 220, 4),
  mid = band(250, 2500, 4),
  tick = clock();
let time = 0,
  go = 0,
  shown = '',
  fresh = true;
const men = (fen) =>
  fen
    .split(' ')[0]
    .replace(/\d/g, (d) => '.'.repeat(d))
    .replace(/\//g, '');
function aim(st) {
  const fen = st.n ? st.ply[st.n - 1].fen : st.start,
    before = st.n > 1 ? st.ply[st.n - 2].fen : st.start,
    name = fen + st.up + st.n;
  if (name === shown) return;
  shown = name;
  const { reach } = net(fen),
    a = men(fen),
    b = men(before);
  for (let i = 0; i < 64; i++) {
    /* i runs as a FEN does, from a8; Black at the bottom turns the board */
    const q = (7 - (i >> 3)) * 8 + (i % 8),
      w = reach.w[q],
      k = reach.b[q],
      g = (st.up === 'w' ? i : 63 - i) * 3;
    /* the more attackers, the less each of them adds: no sharp peaks */
    goal[g] = (w + k) / (1 + 0.07 * (w + k));
    goal[g + 1] = (w - k) / Math.max(1, w + k);
    goal[g + 2] = st.n && a[i] !== b[i] ? 1 : 0;
  }
}
/* how far the land still is from its shape */
function flow(dt) {
  /* a spring that never swings over: a move takes a second and a half */
  const k = 4.2;
  let left = 0;
  for (let i = 0; i < 192; i++) {
    if (fresh) now[i] = goal[i];
    const far = now[i] - goal[i],
      v = (speed[i] + k * far) * dt,
      fall = Math.exp(-k * dt);
    now[i] = goal[i] + (far + v) * fall;
    speed[i] = (speed[i] - k * v) * fall;
    left = Math.max(left, Math.abs(now[i] - goal[i]), Math.abs(speed[i]) * 0.2);
  }
  fresh = false;
  return left;
}
function sheet() {
  for (let y = 0; y < CELLS; y++)
    for (let i = 0; i < N; i++)
      for (let m = 0; m < 3; m++) {
        let v = 0;
        for (let k = 0; k < CELLS; k++) v += now[(y * 8 + k) * 3 + m] * kernel[i * CELLS + k];
        half[(y * N + i) * 3 + m] = v;
      }
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++)
      for (let m = 0; m < 3; m++) {
        let v = 0;
        for (let k = 0; k < CELLS; k++) v += half[(k * N + i) * 3 + m] * kernel[j * CELLS + k];
        data[(j * N + i) * 4 + m] = v;
      }
}
/* draws on c, a 2D context; true while it still moves */
export function terrain(c, w, h, st) {
  const dt = tick(st.t);
  for (const b of [kick, bass, mid]) b.hear(st.still ? { rate: 1 } : st, dt);
  go += ((st.hear && !st.still ? 1 : 0) - go) * (1 - Math.exp(-dt * 1.3));
  time += dt * go;
  aim(st);
  fresh ||= st.still;
  const left = flow(dt);
  sheet();
  const ok = draw(
    FRAG,
    c,
    w,
    h,
    { time, tall: 0.27 + 0.056 * bass.soft, mid: mid.soft, age: kick.age, past: kick.past },
    { land: { n: N, data, smooth: true } },
  );
  return ok ? left > 0.002 || go > 0.01 || bass.soft > 0.01 || kick.age < 1.2 : null;
}
