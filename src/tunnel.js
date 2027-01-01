/* The second picture of the add-on: an even flight through a tunnel of chessboards (WebGL 2, see shader.js).
   The walls are wound in a spiral that turns all the time. Neither speed depends on the sound. What follows the music is single squares: on every hit one whole square
   lights up, in one flat colour, and goes out softly; the next one is a knight's move away. The kick is orange,
   the hats (or the voices, where there are none) are pale. On a pause the flight slowly comes to a stop.
   Where there is no WebGL 2, tunnel() answers null */
import { draw, band, clock } from './shader.js';
const FRAG = `#version 300 es
precision highp float;
/* a, b: the last two squares of the kick, c, d: of the hats. x: wall, y: column, z: row, w: how bright */
uniform vec2 size; uniform float time, way; uniform vec4 a, b, c, d;
out vec4 o;
mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
/* a thin line, w wide to each side, at every whole number, f: how much of it one dot covers */
float line(float v, float w, float f) { float d = abs(fract(v - .5) - .5); return smoothstep(w + f, w, d) * min(1., .9 / max(f * 2.2, .9)); }
float lit(vec4 s, vec3 cell) { vec3 q = abs(cell - s.xyz); return step(q.x + q.y + q.z, .5) * s.w; }
void main() {
  vec2 p = (gl_FragCoord.xy * 2. - size) / size.y;
  /* the walls run into the depth in a spiral, and it turns evenly: once in 40 seconds */
  p *= rot(time * .157 + .32 / (length(p) + .09));
  vec2 q = abs(p);
  float e = max(q.x, q.y), deep = 1.43 / e, dot1 = 2. / size.y;
  float side = q.x > q.y ? (p.x > 0. ? 0. : 1.) : (p.y > 0. ? 2. : 3.);
  float u = (q.x > q.y ? p.y / q.x : p.x / q.y) * 2., v = deep + way; // u: -2 .. 2 on every wall, four squares
  vec3 cell = vec3(side, floor(u), floor(v));
  /* darker in the depth: the lines evenly, a square as a whole, so that it has one colour */
  float fog = smoothstep(.03, .5, e), flat1 = smoothstep(.03, .5, 1.43 / max(cell.z + .5 - way, .7));
  float edge = max(line(u, min(.01, 2.6 * dot1 / e), 3. * dot1 / e), line(v, min(.014, 1.9 * dot1 / (e * e)), 2.2 * dot1 / (e * e)));
  vec3 col = vec3(.085, .09, .09) * mod(cell.x + cell.y + cell.z, 2.) * flat1;
  col = mix(col, vec3(.88, .36, .11), max(lit(a, cell), lit(b, cell)));
  col = mix(col, vec3(.62, .64, .6), max(lit(c, cell), lit(d, cell)));
  col = mix(col, vec3(.3, .31, .3) * fog, edge * (1. - .4 * max(max(lit(a, cell), lit(b, cell)), max(lit(c, cell), lit(d, cell)))));
  o = vec4(col, 1);
}`;
/* no more than three flashes in a second: more is dangerous with photosensitive epilepsy */
const kick = band(30, 110, 2.9),
  hat = band(6000, 12000, 2.9),
  mid = band(250, 2500, 2),
  tick = clock(),
  SPEED = 0.62;
let time = 20,
  way = 0,
  speed = 0;
/* one light that goes over the board of the walls like a knight. at: column 0 .. 15 round the tunnel; row: into the depth */
const KNIGHT = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
];
function walker(at, row, top) {
  const last = [];
  let n = 0;
  return {
    step() {
      n++;
      /* the move that stays nearest to the middle of the view, not always the same one */
      const far = ([, y]) => Math.abs(row + y - way - 2.6 - (n % 3) * 0.7),
        [x, y] = KNIGHT.reduce((a, b) => (far(b) < far(a) ? b : a));
      at = (at + x) % 16;
      row += y;
      /* after a long silence the old place is behind */
      if (row - way < 1.2 || row - way > 6) row = Math.floor(way) + 3;
      /* columns run round the tunnel: right wall up, top to the left, left wall down, bottom to the right */
      const wall = [0, 2, 1, 3][at >> 2],
        u = at >> 2 === 1 || at >> 2 === 2 ? 1 - (at & 3) : (at & 3) - 2;
      last.unshift({ wall, u, row, age: 0 });
      last.length = Math.min(last.length, 2);
    },
    /* the last two squares for the shader: up in a tenth of a second, out in half a second */
    see(dt) {
      for (const s of last) s.age += dt;
      return [0, 1].map((i) => {
        const s = last[i];
        if (!s) return [9, 9, 9, 0];
        const up = Math.min(1, s.age / 0.1),
          out = Math.min(1, Math.max(0, (s.age - 0.16) / 0.5));
        return [s.wall, s.u, s.row, top * up * up * (3 - 2 * up) * (1 - out * out * (3 - 2 * out))];
      });
    },
    dark: () => !last[0] || last[0].age > 0.7,
  };
}
const low = walker(1, 3, 0.95),
  high = walker(9, 4, 0.7);
/* draws on c, a 2D context; true while it still moves */
export function tunnel(c, w, h, st) {
  const dt = tick(st.t),
    on = st.hear && !st.still,
    was = [kick.count, hat.count, mid.count];
  for (const b of [kick, hat, mid]) b.hear(on ? st : { rate: 1 }, dt);
  speed += ((on ? 1 : 0) - speed) * (1 - Math.exp(-dt * 1.3));
  time += dt * speed;
  way += dt * speed * SPEED;
  if (kick.count > was[0]) low.step();
  if (hat.count > was[1] || (mid.count > was[2] && hat.age > 1.5)) high.step();
  const [a, b] = low.see(dt),
    [e, d] = high.see(dt);
  return draw(FRAG, c, w, h, { time, way, a, b, c: e, d })
    ? speed > 0.01 || !low.dark() || !high.dark()
    : null;
}
