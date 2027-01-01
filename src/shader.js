/* One hidden WebGL 2 canvas for the pictures drawn by shaders (tunnel.js, terrain.js), and the loudness they follow. No libraries */
const VERT = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0, 1); }`;
let gl,
  canvas,
  dead,
  made = new Map();
function start() {
  canvas = document.createElement('canvas');
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) return (dead = true);
  made = new Map();
  /* a phone may take the context away: the next frame makes a new one */
  canvas.addEventListener('webglcontextlost', () => (gl = null));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
}
function make(frag) {
  const prog = gl.createProgram();
  for (const [kind, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, frag],
  ]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.bindAttribLocation(prog, 0, 'a');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('shader', gl.getProgramInfoLog(prog));
    return null;
  }
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const places = {};
  return { prog, sheets: {}, at: (name) => (places[name] ??= gl.getUniformLocation(prog, name)) };
}
/* draws on c, a 2D context, w x h. now: the numbers of the shader, one or four to a name; sheets: textures of four numbers a dot,
   { name: { n, data, smooth } }, n x n. false where there is no WebGL 2 */
export function draw(frag, c, w, h, now, sheets = {}) {
  if (!gl && !dead) start();
  if (dead) return false;
  if (!made.has(frag)) made.set(frag, make(frag));
  const p = made.get(frag);
  if (!p) return false;
  const W = Math.round(Math.min(1600, w * c.getTransform().a)),
    H = Math.round((W * h) / w);
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  gl.viewport(0, 0, W, H);
  gl.useProgram(p.prog);
  gl.uniform2f(p.at('size'), W, H);
  for (const k in now)
    Array.isArray(now[k]) ? gl.uniform4f(p.at(k), ...now[k]) : gl.uniform1f(p.at(k), now[k]);
  Object.entries(sheets).forEach(([name, { n, data, smooth }], i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, (p.sheets[name] ??= gl.createTexture()));
    /* half floats: these may be smoothed on every device */
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, n, n, 0, gl.RGBA, gl.FLOAT, data);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, f, smooth ? gl.LINEAR : gl.NEAREST);
    for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE);
    gl.uniform1i(p.at(name), i);
  });
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  c.globalAlpha = 1;
  c.imageSmoothingQuality = 'high';
  c.drawImage(canvas, 0, 0, w, h);
  return true;
}
/* one band of the spectrum, between its own quiet and its own loud, so every genre fills it.
   soft: a slow level, 0 .. 1, for everything that swells: nothing on the screen jumps with it.
   A hit is a quick rise, at most `often` in a second; age and past are the seconds since the last two,
   so a picture can let the one before fade out while the new one comes in */
export function band(from, to, often) {
  const b = { soft: 0, age: 9, past: 9, count: 0 };
  let low = 0,
    top = 0.3,
    slow = 0;
  b.hear = (st, dt) => {
    let v = 0;
    if (st.hear) {
      const k = (2 * st.hear.length) / st.rate;
      let n = 0;
      for (let i = Math.floor(from * k); i < Math.min(st.hear.length, to * k); i++, n++)
        v += st.hear[i] / 255;
      v /= n || 1;
    }
    top = Math.max(v, top - dt * 0.04, 0.25);
    low = Math.min(v, low + dt * 0.12);
    const x = Math.min(1, Math.max(0, (v - low) / Math.max(0.08, top - low))) * Math.min(1, v * 4);
    b.soft += (x - b.soft) * (1 - Math.exp(-dt * (x > b.soft ? 3.5 : 1.4)));
    b.age += dt;
    b.past += dt;
    if (v - slow > 0.03 && x > 0.55 && b.age > 1 / often) {
      b.past = b.age;
      b.age = 0;
      b.count++;
    }
    slow += (v - slow) * (1 - Math.exp(-dt * 14));
  };
  return b;
}
/* seconds since the frame before, and not more than a twentieth */
export function clock() {
  let was = 0;
  return (t) => {
    const dt = Math.min(0.05, Math.max(0, t - was));
    was = t;
    return dt;
  };
}
