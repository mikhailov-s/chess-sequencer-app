/* The look of the page: three separate choices in the settings, the same for every genre of music.
   LOOKS: colours of the page and the panel, BOARDS, SETS: pieces */
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
  const A = hex(a),
    B = hex(b);
  return (
    '#' +
    A.map((x, i) =>
      Math.round(x + (B[i] - x) * t)
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  );
};
const url = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`,
  noise = (fx, fy, oct, k, w = 480) =>
    url(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}"><filter id="f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${fx} ${fy}" numOctaves="${oct}" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .16  0 0 0 0 .07  0 0 0 0 .02  ${k}"/></filter><rect width="100%" height="100%" filter="url(#f)"/></svg>`,
    ),
  GRAIN = noise(0.045, 0.0035, 5, '1.15 0 0 0 -0.36');

/* l, d: light and dark squares; w, b: pieces as [fill, outline]; f: frame; tex: texture */
export const BOARDS = {
  maple: {
    name: 'Maple',
    l: '#f0d7a8',
    d: '#bd8750',
    w: ['#fffaf0', '#4a2f18'],
    b: ['#2b1a10', '#fbe8c6'],
    f: '#8a5a30',
    tex: GRAIN,
  },
  club: {
    name: 'Tournament',
    l: '#eef0d8',
    d: '#5f8a55',
    w: ['#ffffff', '#1c2a1a'],
    b: ['#1a211a', '#eef0d8'],
    f: '#2c4429',
  },
  ice: {
    name: 'Ice',
    l: '#f4f7f6',
    d: '#a6c1cb',
    w: ['#ffffff', '#35505b'],
    b: ['#2c434d', '#ffffff'],
    f: '#dfe9ea',
  },
};

/* piece sets; files are in pieces/<key>/. ext: file type, up: photographed from above, stands on its square.
   Authors and licences: pieces/README.md */
export const SETS = {
  wood: { name: 'Wood', ext: 'webp', up: 1, by: 'James Clarke, MIT' },
  cburnett: { name: 'Book', ext: 'svg', by: 'Colin M.L. Burnett, GPL-2.0+' },
  merida: { name: 'Merida', ext: 'svg', by: 'Armando Hernandez Marroquin, GPL-2.0+' },
};
export const pieceFile = (set, c) =>
  `./pieces/${set}/${c < 'a' ? 'w' : 'b'}${c.toUpperCase()}.${SETS[set].ext}`;

/* g: colour of the page; on: text on it; box, fg, dim, key, kf: panel, its text, quiet text, buttons;
   acc, oa: main button; well: screens; w, b, ow, ob: voices of White and Black and text on them;
   col: colours of p n b r q k */
export const LOOKS = {
  yellow: {
    name: 'Yellow',
    g: '#ffe100',
    on: '#141216',
    box: '#19171c',
    fg: '#ffffff',
    dim: '#b9b3c2',
    key: '#34303a',
    kf: '#ffffff',
    acc: '#ffe100',
    oa: '#141216',
    well: '#0f0e11',
    w: '#ffe100',
    b: '#4db4ff',
    ow: '#141216',
    ob: '#141216',
    col: ['#ffe100', '#ff8a3d', '#5dffa0', '#4db4ff', '#ff5fa8', '#ffffff'],
  },
  forest: {
    name: 'Forest',
    g: '#20402f',
    on: '#f2f5e9',
    box: '#12211a',
    fg: '#f2f5e9',
    dim: '#a9bdaf',
    key: '#2a4536',
    kf: '#f2f5e9',
    acc: '#ff6a1a',
    oa: '#17100a',
    well: '#0b1510',
    w: '#ff6a1a',
    b: '#b8f04a',
    ow: '#17100a',
    ob: '#17100a',
    col: ['#ff6a1a', '#ffd23f', '#b8f04a', '#3fd0c0', '#ff6f8c', '#f2f5e9'],
  },
  violet: {
    name: 'Violet',
    g: '#5a1a78',
    on: '#ffffff',
    box: '#1c0d38',
    fg: '#ffffff',
    dim: '#c3b2e6',
    key: '#3a1f66',
    kf: '#ffffff',
    acc: '#ff5fb0',
    oa: '#1c0d38',
    well: '#120726',
    w: '#ff5fb0',
    b: '#35e0ff',
    ow: '#1c0d38',
    ob: '#1c0d38',
    col: ['#ff5fb0', '#ffb14a', '#7dffcf', '#35e0ff', '#c58bff', '#ffffff'],
  },
  night: {
    name: 'Night',
    g: '#0a0a0c',
    on: '#ffffff',
    box: '#151518',
    fg: '#ffffff',
    dim: '#aaaab4',
    key: '#2c2c32',
    kf: '#ffffff',
    acc: '#ff3a2f',
    oa: '#140303',
    well: '#08080a',
    w: '#ff3a2f',
    b: '#dcdce6',
    ow: '#140303',
    ob: '#140303',
    col: ['#ff3a2f', '#ff9a3d', '#f7e14a', '#7f8cff', '#ff5fa8', '#ffffff'],
  },
  wine: {
    name: 'Wine',
    g: '#5a1424',
    on: '#fbeedd',
    box: '#22100f',
    fg: '#fbeedd',
    dim: '#d0b3a0',
    key: '#4a2a24',
    kf: '#fbeedd',
    acc: '#e6b35a',
    oa: '#22100f',
    well: '#180a0a',
    w: '#e6b35a',
    b: '#8fb8e0',
    ow: '#22100f',
    ob: '#22100f',
    col: ['#e6b35a', '#e0875a', '#a9c48a', '#8fb8e0', '#e08aa0', '#fbeedd'],
  },
  paper: {
    name: 'Paper',
    g: '#ece2cc',
    on: '#2a2118',
    box: '#fbf6ea',
    fg: '#2a2118',
    dim: '#6b5c48',
    key: '#e6dac0',
    kf: '#2a2118',
    acc: '#1f4d3a',
    oa: '#ffffff',
    well: '#f1e8d4',
    w: '#b3301c',
    b: '#1f4d6a',
    ow: '#ffffff',
    ob: '#ffffff',
    col: ['#b3301c', '#23756f', '#4c7a34', '#1f4d6a', '#8a3566', '#5a4a38'],
  },
};

/* the device: a rendered case around the live page, device.css */
LOOKS.field = { ...LOOKS.forest, name: 'Field unit', g: '#1b201d', on: '#e9ecd8', unit: true };

export const LOOK = 'field',
  BOARD = 'club',
  SET = 'cburnett';

const PIECES = 'pnbrqk';
/* colours for the canvases */
function palette(L, B) {
  const light = hex(L.well)[1] > 128;
  return {
    ...L,
    sheet: B,
    lit: L.fg,
    bad: L.col[4],
    /* bars still to come: a pale colour needs more ink on a light screen */
    soon: light ? 0.5 : 0.42,
  };
}
/* put a theme on the page; COL is the shared table of piece colours */
export function wear(look, board, set, COL) {
  const l = LOOKS[look] ? look : LOOK,
    L = LOOKS[l],
    k = BOARDS[board] ? board : BOARD,
    B = BOARDS[k],
    r = document.documentElement,
    v = {
      bg: L.g,
      on: L.on,
      box: L.box,
      fg: L.fg,
      dim: L.dim,
      key: L.key,
      kf: L.kf,
      acc: L.acc,
      oa: L.oa,
      well: L.well,
      sw: L.w,
      sb: L.b,
      ob: L.ob,
      s1: mix(L.box, L.fg, 0.09),
      s2: mix(L.box, L.fg, 0.17),
      l: B.l,
      d: B.d,
      f: B.f,
      pw: B.w[0],
      pws: B.w[1],
      pb: B.b[0],
      pbs: B.b[1],
      tex: B.tex || 'none',
    };
  [...PIECES].forEach((p, i) => (v[p] = COL[p] = L.col[i]));
  for (const n in v) r.style.setProperty('--' + n, v[n]);
  r.classList.toggle('unit', !!L.unit);
  r.style.colorScheme = hex(L.box)[1] > 128 ? 'light' : 'dark';
  document.querySelector('meta[name=theme-color]').content = L.g;
  /* the next visit starts in these colours, before the scripts arrive */
  try {
    localStorage.chessTheme = r.style.cssText;
    localStorage.chessUnit = +!!L.unit;
  } catch {}
  return { look: l, key: k, set: SETS[set] ? set : SET, pal: palette(L, B) };
}
