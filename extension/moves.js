/* Moves as the music needs them: who moved what, and over which squares. Nothing here judges a position */
import { Chess } from './vendor/chess.js';

const xy = (sq) => [sq.charCodeAt(0) - 97, +sq[1] - 1];
function path(piece, from, to) {
  const [x, y] = xy(from),
    [X, Y] = xy(to),
    dx = X - x,
    dy = Y - y;
  if (piece === 'n') return [[x, y], Math.abs(dx) > 1 ? [X, y] : [x, Y], [X, Y]];
  const n = Math.max(Math.abs(dx), Math.abs(dy));
  return Array.from({ length: n + 1 }, (_, i) => [x + (dx / n) * i, y + (dy / n) * i]);
}
/* variants with other rules or another start: only what the notation itself says */
function bare(san, color) {
  const rank = color === 'w' ? 1 : 8,
    castle = san.startsWith('O-O'),
    to = castle ? (san.startsWith('O-O-O') ? 'c' : 'g') + rank : /[a-h][1-8](?=[^a-h1-8]*$)/.exec(san)[0];
  return {
    piece: castle ? 'k' : /^[KQRBN]/.test(san) ? san[0].toLowerCase() : 'p',
    cap: san.includes('x') ? 'p' : undefined,
    path: [xy(to), xy(to)],
  };
}

export function read(sans) {
  let board = new Chess();
  return sans.map((san, i) => {
    const color = i % 2 ? 'b' : 'w';
    let m = null;
    try {
      m = board?.move(san);
    } catch {
      board = null;
    }
    return {
      san,
      color,
      chk: /[+#]/.test(san),
      mate: san.includes('#'),
      castle: san.startsWith('O-O'),
      promo: san.includes('='),
      ...(m ? { piece: m.piece, cap: m.captured, path: path(m.piece, m.from, m.to) } : bare(san, color)),
    };
  });
}
