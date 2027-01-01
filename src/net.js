/* How many pieces of each side hold every square under attack. Only geometry is counted: a pinned piece still
   attacks, and an own piece on a square counts as held too.
   net(fen) = { reach: { w, b } }, 64 numbers each, a1 = 0 */
const RAY = {
    b: [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ],
    r: [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ],
  },
  JUMP = [
    [1, 2],
    [2, 1],
    [2, -1],
    [1, -2],
    [-1, -2],
    [-2, -1],
    [-2, 1],
    [-1, 2],
  ];
RAY.q = [...RAY.b, ...RAY.r];
const memo = new Map();
export function net(fen) {
  const key = fen.split(' ')[0];
  if (memo.has(key)) return memo.get(key);
  const at = Array(64).fill(null),
    men = [];
  key.split('/').forEach((row, j) => {
    let x = 0;
    for (const m of row) {
      if (+m) x += +m;
      else {
        const q = (7 - j) * 8 + x++;
        men.push((at[q] = { q, c: m < 'a' ? 'w' : 'b', t: m.toLowerCase() }));
      }
    }
  });
  const out = { reach: { w: new Uint8Array(64), b: new Uint8Array(64) } };
  for (const p of men) {
    const x = p.q % 8,
      y = p.q >> 3,
      go = (dx, dy, far) => {
        for (let k = 1; k <= far; k++) {
          const X = x + dx * k,
            Y = y + dy * k;
          if (X < 0 || X > 7 || Y < 0 || Y > 7) return;
          const q = Y * 8 + X;
          out.reach[p.c][q]++;
          if (at[q]) return;
        }
      };
    if (p.t === 'p') for (const dx of [-1, 1]) go(dx, p.c === 'w' ? 1 : -1, 1);
    else if (p.t === 'n') JUMP.forEach(([a, b]) => go(a, b, 1));
    else (RAY[p.t] || RAY.q).forEach(([a, b]) => go(a, b, p.t === 'k' ? 1 : 7));
  }
  if (memo.size > 2000) memo.clear();
  memo.set(key, out);
  return out;
}
