/* The second picture of the add-on: an even flight through a tunnel of chessboards (WebGL 2, see shader.js).
   The squares have the colours of the board beside it, whichever is chosen in the settings, with no lines between them,
   but muted: dimmer and nearer to each other, as calm as the other two pictures.
   The walls are wound in a spiral that turns all the time. Neither speed depends on the sound. What follows the music is single squares: on every hit one whole square
   lights up, in one flat colour, and goes out softly; the next one is a knight's move away. The kick is orange,
   the hats (or the voices, where there are none) are a pale orange. On a pause the flight slowly comes to a stop.
   Where there is no WebGL 2, tunnel() answers null */
import { draw, band, clock } from './shader.js';
const FRAG = `#version 300 es
precision highp float;
/* a, b: the last two squares of the kick, c, d: of the hats. x: wall, y: column, z: row, w: how bright */
uniform vec2 size; uniform float time, way; uniform vec4 a, b, c, d;
/* the light and the dark squares, see muted() */
uniform vec4 pale, deep;
out vec4 o;
mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
float lit(vec4 s, vec3 cell) { vec3 q = abs(cell - s.xyz); return step(q.x + q.y + q.z, .5) * s.w; }
vec3 wall(vec2 at) {
  vec2 p = (at * 2. - size) / size.y;
  /* the walls run into the depth in a spiral, and it turns evenly: once in 40 seconds */
  p *= rot(time * .157 + .32 / (length(p) + .09));
  vec2 q = abs(p);
  float far = 1.43 / max(q.x, q.y);
  float side = q.x > q.y ? (p.x > 0. ? 0. : 1.) : (p.y > 0. ? 2. : 3.);
  float u = (q.x > q.y ? p.y / q.x : p.x / q.y) * 2.; // -2 .. 2 on every wall, four squares
  vec3 cell = vec3(side, floor(u), floor(far + way));
  /* the left wall and the top one begin with the other colour, so that the colours also take turns round the corners */
  float odd = mod(cell.y + cell.z + (side == 1. || side == 2. ? 1. : 0.), 2.);
  vec3 col = mix(deep.rgb, pale.rgb, odd);
  col = mix(col, vec3(.74, .53, .36), max(lit(c, cell), lit(d, cell)));
  col = mix(col, vec3(.8, .33, .1), max(lit(a, cell), lit(b, cell)));
  /* darker in the depth, down to pure black as in the other pictures, a square as a whole, so that it has one colour */
  return col * smoothstep(.03, .5, 1.43 / max(cell.z + .5 - way, .7));
}
void main() {
  /* four places in every dot, mixed as light: with no lines between the squares their edges must be smooth by themselves */
  vec2 p = gl_FragCoord.xy;
  vec3 s = vec3(0);
  s += pow(wall(p + vec2(-.125, -.375)), vec3(2.2));
  s += pow(wall(p + vec2(.375, -.125)), vec3(2.2));
  s += pow(wall(p + vec2(.125, .375)), vec3(2.2));
  s += pow(wall(p + vec2(-.375, .125)), vec3(2.2));
  o = vec4(pow(s / 4., vec3(1. / 2.2)), 1);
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
  high = walker(9, 4, 0.9);
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
/* the board's colours for a dark screen: the light squares go half way to the dark ones, both are dimmed,
   and both get more of their own hue, or they would look grey */
const muted = ({ l, d }) => {
  const D = rgb(d),
    dim = (c, k) => {
      const grey = (c[0] + c[1] + c[2]) / 3;
      return [...c.map((x) => Math.max(0, grey + (x - grey) * 1.5) * k), 1];
    };
  return {
    pale: dim(
      rgb(l).map((x, i) => (x + D[i]) / 2),
      0.6,
    ),
    deep: dim(D, 0.45),
  };
};
/* draws on c, a 2D context; board: its colours, l and d, see BOARDS in look.js; true while it still moves */
export function tunnel(c, w, h, st, board) {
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
  return draw(FRAG, c, w, h, { time, way, a, b, c: e, d, ...muted(board) })
    ? speed > 0.01 || !low.dark() || !high.dark()
    : null;
}
