/* Portrait mode: writes a finished game as one piece of chamber music.
   Three layers: the time and place give the common language (form, harmony, accompaniment),
   each player gives a voice (instrument, motif, manner), the evaluation decides who is heard and in which mode.
   compose() is pure: game in, list of notes out. The page only plays the list. */

/* A motif is one bar of tokens index:beats. The index counts chord tones upward from the voice's floor,
   + or - is the scale neighbour, r is a rest. So a motif keeps its shape on any chord.
   Every voice has three manners: free (standing well), uneasy, broken. h = half-bar versions for long games. */
const SONG = {
  free: {
    say: '2:1 1:.5 2:.5 3:2',
    down: '3:1.5 2+:.5 2:1 1:1',
    turn: '2:.5 2+:.25 2:.25 2-:.25 2:.25 3:.5 4:1.5 3:.5',
    up: '1:.5 2:.5 3:1 4:1.5 3+:.5',
    take: '4:1.5 3+:.5 3:1 2:1',
  },
  fast: {
    say: '2:.5 1:.25 2:.25 3:1 3:.5 2:.25 3:.25 4:1',
    down: '4:.75 3+:.25 3:.5 2+:.5 2:.5 1+:.5 1:1',
    turn: '2:.25 2+:.25 2:.25 2-:.25 2:.5 3:.5 4:.25 4+:.25 4:.25 3+:.25 3:1',
    up: '1:.25 2:.25 3:.5 2:.25 3:.25 4:.5 3:.25 4:.25 5:.5 4:1',
    take: '5:.75 4:.25 4:.5 3+:.5 3:.5 2:.5 3:1',
  },
  uneasy: {
    say: '2:1 1:.5 2:.5 2+:1 2:1',
    down: '2+:1.5 2:.5 1+:1 1:1',
    turn: '2:.5 2+:.5 2:1 1+:.5 1:.5 1:1',
    up: '1:1 2:1 2+:1.5 2:.5',
    take: '3:1 2+:1 2:2',
  },
  broken: {
    say: '2+:1 2:1 r:2',
    down: '1+:1 1:2 r:1',
    turn: '2+:.5 2:.5 r:1 1+:.5 1:.5 r:1',
    up: '1:1 1+:1 1:1 r:1',
    take: '2+:1.5 2:.5 1:1 r:1',
  },
  h: {
    free: {
      say: '2:.5 1:.25 2:.25 3:1',
      down: '3:.75 2+:.25 2:1',
      turn: '2:.25 2+:.25 2:.25 2-:.25 3:1',
      up: '1:.5 2:.5 3:1',
      take: '4:.75 3+:.25 3:1',
    },
    broken: {
      say: '2+:.5 2:1 r:.5',
      down: '1+:.5 1:1 r:.5',
      turn: '2+:.5 2:.5 1:.5 r:.5',
      up: '1:.5 1+:.5 1:.5 r:.5',
      take: '2+:.75 2:.75 r:.5',
    },
  },
};
const MARCH = {
  free: {
    say: '1:.75 1:.25 2:1 1:.75 0:.25 1:1',
    down: '2:.75 2:.25 1+:.75 1:.25 1:1 0:1',
    turn: '1:.75 1+:.25 1:.75 0:.25 1:.75 2:.25 1:1',
    up: '0:.75 0:.25 1:.75 1:.25 2:2',
    take: '2:.25 2:.25 2:.5 2:1 1:2',
  },
  uneasy: {
    say: '1:.75 1:.25 1:1 r:1 0:1',
    down: '2:.75 1+:.25 1:1 r:.5 0:.5 0:1',
    turn: '1:.5 1+:.5 1:1 r:.75 0:.25 1:1',
    up: '0:.75 0:.25 1:1 r:1 1:1',
    take: '2:.5 2:.5 1:1 r:1 0:1',
  },
  broken: {
    say: '1:.75 1:.25 0:1 r:2',
    down: '1+:1 1:1 r:2',
    turn: '1:.5 r:.5 1:.5 r:.5 0:1 r:1',
    up: '0:.75 0:.25 1:.5 r:2.5',
    take: '1+:1 1:.5 r:1.5 0:1',
  },
  h: {
    free: {
      say: '1:.75 1:.25 2:1',
      down: '2:.75 1+:.25 1:1',
      turn: '1:.5 1+:.25 1:.25 1:1',
      up: '0:.75 1:.25 2:1',
      take: '2:.25 2:.25 2:.5 1:1',
    },
    broken: {
      say: '1:.75 1:.25 r:1',
      down: '1+:.75 1:.75 r:.5',
      turn: '1:.5 r:.5 0:.5 r:.5',
      up: '0:.5 1:.5 r:1',
      take: '1+:.5 1:.5 r:1',
    },
  },
};
MARCH.fast = MARCH.free;

const STRINGS = { motif: SONG, inst: 'violin', floor: 69, low: 'cello', acc: 'arp', pan: -0.3, v: 1 };
const WINDS = { motif: SONG, inst: 'flute', floor: 69, low: 'french-horn', acc: 'arp', pan: 0.35, v: 0.95 };
/* 2020, a match played online. Nakamura: quick broken figures in sixteenths; when he stands badly they stutter */
const RUN = {
  h: {
    free: {
      say: '0:.25 2:.25 3:.25 2:.25 4:.5 3:.5',
      down: '4:.25 3:.25 2:.5 3:.25 2:.25 1:.5',
      turn: '2:.25 3:.25 2:.25 1:.25 2:.25 3:.25 4:.5',
      up: '1:.25 2:.25 3:.25 4:.25 5:.75 r:.25',
      take: '5:.25 4:.25 5:.25 3:.25 4:.75 r:.25',
    },
    broken: {
      say: '2:.25 r:.25 2:.25 r:.75 1:.5',
      down: '2+:.25 2:.25 r:.5 1:.25 r:.75',
      turn: '2:.25 2+:.25 r:.25 2:.25 r:1',
      up: '1:.25 2:.25 r:.5 2:.25 r:.75',
      take: '3:.25 r:.25 3:.25 r:.25 2:.5 r:.5',
    },
  },
};
/* Carlsen: few notes, long, always moving by the nearest step; when he stands well the line opens up */
const CALM = {
  h: {
    free: {
      say: '1:1.5 2:.5',
      down: '2:1 1:1',
      turn: '1:.5 1+:.5 2:1',
      up: '0:1 2:1',
      take: '3:.5 2:.5 2:1',
    },
    fast: {
      say: '2:1 3:1',
      down: '4:1 3:.5 2:.5',
      turn: '2:.5 3:.5 4:1',
      up: '2:.5 3:.5 5:1',
      take: '5:.75 4:.25 3:1',
    },
    broken: { say: '1:2', down: '1+:1 1:1', turn: '1:1 0:1', up: '0:1 1:1', take: '2:1 1:1' },
  },
};
for (const M of [RUN, CALM])
  for (const k of ['free', 'fast', 'uneasy', 'broken']) {
    const h = M.h[k === 'uneasy' ? 'broken' : k] || M.h.free;
    M[k] = Object.fromEntries(Object.keys(h).map((s) => [s, h[s] + ' ' + h[s === 'down' ? 'turn' : 'down']]));
  }

/* used for games that have no portrait written yet */
export const PLAIN = { w: STRINGS, b: WINDS, form: [] };

export const PORTRAITS = {
  0: {
    w: { ...STRINGS, name: 'Morphy', who: 'Morphy', photo: './img/morphy.jpg', row: 'Morphy: violin' },
    b: {
      motif: MARCH,
      inst: 'french-horn',
      floor: 57,
      second: 1,
      low: 'contrabass',
      acc: 'march',
      pan: 0.35,
      v: 0.95,
      name: 'Duke and Count',
      who: 'the Duke and Count',
      row: 'Duke and Count: two horns',
    },
    about: [
      [
        'Paris, autumn 1858',
        'The game was played in a box at the opera, during the performance. Which opera it was is still disputed: “Norma” or “The Barber of Seville”.',
        'The form of an Italian aria: a slow cantabile, a turning point, a fast cabaletta. Strings hold quietly behind the players: that is the stage.',
        [
          ['Winter', 'https://chesshistory.com/winter/extra/morphy.html'],
          ['Wikipedia', 'https://en.wikipedia.org/wiki/Opera_Game'],
        ],
      ],
      [
        'Paul Morphy, 21, New Orleans',
        'His family recalled that he never forgot a melody once he had heard it. His mother composed trios for piano, violin and cello.',
        'His ensemble is that home trio. The melody is long and singing, and the same motif returns throughout the game.',
        [['Morphy and Music', 'https://www.chess.com/article/view/morphy-and-music']],
        'daguerreotype, 1857-1859, The Historic New Orleans Collection, <a href="https://commons.wikimedia.org/wiki/File:Paul_Morphy_Daguerreotype.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>, public domain',
      ],
      [
        'The Duke of Brunswick and Count Isouard',
        'They played as a pair and chose every move together. The Duke fled his lands in 1830 and became famous across Europe for his eccentricities and his diamonds.',
        'Two horns move as a pair and march in dotted rhythm. The worse the position, the more often the march breaks off. The march is our interpretation, not a historical fact.',
        [['Wikipedia', 'https://en.wikipedia.org/wiki/Charles_II,_Duke_of_Brunswick']],
      ],
    ],
    form: [
      [1, 'The stage', "Introductions: the violin's motif and the horns' answer, equal voices."],
      [7, 'Cantabile', 'Morphy develops while his opponents waste time. The violin sings longer and longer.'],
      [19, 'Turning point', 'A knight is given up for two pawns. The march of the horns begins to stumble.'],
      [23, 'Cabaletta', 'Castling, every piece attacks. The motif sounds twice as often.'],
      [31, 'Silence', 'The queen is sacrificed. The violin is left alone.'],
      [32, 'The answer', 'The horns take the queen. They have no choice.'],
      [33, 'Finale', 'Mate with the rook, supported by the bishop.'],
    ],
  },
  5: {
    net: true,
    w: {
      motif: RUN,
      inst: 'pluck',
      floor: 69,
      pan: -0.55,
      v: 1,
      name: 'Nakamura',
      who: 'Nakamura',
      photo: './img/hikaru.jpg',
      row: 'Nakamura: fast synth',
    },
    b: {
      motif: CALM,
      inst: 'glass',
      floor: 57,
      second: 1,
      pan: 0.55,
      v: 1,
      name: 'Carlsen',
      who: 'Carlsen',
      row: 'Carlsen: electric piano',
    },
    bed: 'Beat and bass',
    back: 'Background: synth pad',
    about: [
      [
        'The internet, 20 August 2020',
        'The seventh and deciding day of the final of the Magnus Carlsen Chess Tour. The match was played online, each player at his own screen. This is the first game of the day.',
        'Hence electronics instead of an orchestra. The voices sit on opposite sides and share only the beat. It comes in fully with the exchanges and drops out before the sacrifice.',
        [
          [
            'Chess.com',
            'https://www.chess.com/news/view/carlsen-wins-magnus-carlsen-chess-tour-finals-armageddon',
          ],
          ['TWIC', 'https://theweekinchess.com/chessnews/events/magnus-carlsen-chess-tour-final-2020'],
        ],
      ],
      [
        'Hikaru Nakamura, 32',
        'One of the best in the world at blitz and bullet, streaming since 2018. His mother is a classically trained musician. In 2012 he said that “Pumped Up Kicks” by Foster the People got him going before a game.',
        'Fast sixteenths that keep running ahead. When the position goes wrong, the figures start to stutter. The melody is ours, we do not quote the song.',
        [
          ['Wikipedia', 'https://en.wikipedia.org/wiki/Hikaru_Nakamura'],
          ['NPR', 'https://www.npr.org/2012/05/21/153203157/new-us-chess-champion-talks-music'],
        ],
        'Stefan64, 2023, <a href="https://commons.wikimedia.org/wiki/File:HikaruNakamura23c.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>, <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>, cropped and converted to black and white',
      ],
      [
        'Magnus Carlsen, 29',
        'Known for his endgames and for outplaying opponents from equal positions. We found no reliable information about his taste in music.',
        'Few notes, all of them long. The voice starts quiet and low, and by the end of the game it takes up almost all the space. This portrays his style of play, not his taste.',
        [['Wikipedia', 'https://en.wikipedia.org/wiki/Magnus_Carlsen']],
      ],
    ],
    /* mix: k kick, c clap, h hats, b bass, p pulse */
    form: [
      [1, 'Connecting', 'Each at his own screen. No beat yet, only two voices and a pad.', ''],
      [13, 'Manoeuvres', 'A calm Ruy Lopez, both sides place their pieces. Bass and hi-hats come in.', 'bh'],
      [
        25,
        'Knight on the rim',
        'Nakamura brings the knights towards the king while Carlsen pushes pawns on the queenside.',
        'bhk',
      ],
      [37, 'Opening up', 'The centre opens and the exchanges begin. The beat is complete.', 'bhkcp'],
      [51, 'Before the sacrifice', 'The beat leaves. The knight on f5 is already eyeing g7.', 'p'],
      [55, 'Knight takes g7', 'The sacrifice fails: Carlsen takes both knights for a rook.', 'bhkcp'],
      [
        59,
        'Cold defence',
        "One check, and Carlsen's king walks away from danger. His voice grows, Nakamura's figures break off.",
        'bhk',
      ],
      [75, 'Passed pawns', "Carlsen's pawns march forward. This is Carlsen's music now.", 'bhkcp'],
    ],
  },
};

const MAJ = [0, 2, 4, 5, 7, 9, 11],
  MIN = [0, 2, 3, 5, 7, 8, 10];
/* chord = scale degrees of its tones + altered degrees; the same functions exist in both modes */
const FN = {
  I: [[0, 2, 4]],
  IV: [[3, 5, 0]],
  V: [[4, 6, 1], { 6: 11 }],
  vi: [[5, 0, 2]],
  III: [[2, 4, 6]],
  VII: [[6, 1, 3]],
  V5: [[4, 6, 1]],
  ii: [[1, 3, 5]],
  N: [[1, 3, 5], { 1: 1 }],
};
const LOOP = { a: ['I', 'V5', 'vi', 'IV'], i: ['I', 'vi', 'III', 'VII'] };
const PLAN = ['I', 'IV', 'V', 'I', 'vi', 'ii', 'V', 'I'];
function harmony(fn, minor, dark) {
  if (fn === 'ii' && minor && dark) fn = 'N';
  const [deg, alt] = FN[fn],
    sc = [...(minor ? MIN : MAJ)];
  for (const d in alt) sc[d] = alt[d];
  return { fn, minor, pcs: deg.map((d) => (sc[d] + 9) % 12), sc: sc.map((x) => (x + 9) % 12) };
}
const ladder = (pcs, floor, n = 9) => {
  const o = [];
  for (let m = floor; o.length < n; m++) if (pcs.includes(m % 12)) o.push(m);
  return o;
};
const near = (sc, m, dir) => {
  do m += dir;
  while (!sc.includes(((m % 12) + 12) % 12));
  return m;
};
function sing(str, H, floor, shift = 0) {
  const L = ladder(H.pcs, floor),
    o = [];
  let at = 0;
  for (const t of str.split(' ')) {
    const [, k, n, b] = /^(r|\d)([+-]?):([\d.]+)$/.exec(t);
    const len = b * 4;
    if (k !== 'r') {
      let m = L[+k + shift];
      if (n) m = near(H.sc, m, n === '+' ? 1 : -1);
      o.push({ s: at, m, len });
    }
    at += len;
  }
  return o;
}
const shape = (p, fwd) =>
  p.castle || p.chk ? 'up' : p.cap ? 'take' : p.piece === 'q' ? 'turn' : fwd < 0 ? 'down' : 'say';

/* game.ply[i]: san facts from the page + e = smoothed evaluation for White in -1..1; view: w, b or a (whole game) */
export function compose(ply, view, P, frozen) {
  const net = !!P.net,
    n = ply.length,
    long = n > 50,
    mateAt = n - 1;
  const d =
    frozen ||
    ply.map((p, i) =>
      i === mateAt
        ? (long ? 8 : 16) + (long ? 72 : 64)
        : p.give
          ? 32
          : (!net && p.tag === 'good') || !long
            ? 16
            : 8,
    );
  if (!frozen) {
    let s = 0;
    d.forEach((x, i) => {
      if (x >= 16 && s % 16) {
        d[i - 1] += 8;
        s += 8;
      }
      s += d[i];
    });
  }
  const notes = [],
    seg = [],
    put = (row, i, m, s, len, v, pan) => notes.push({ row, i, m, s, len, v: v * dyn, pan });
  /* one long swell: the piece starts small and grows as the dispute gets settled */
  let dyn = 0.6;
  let s = 0,
    hi = 0,
    fast = false,
    tempo = 0.95;
  const last = ply[n - 1],
    eEnd = last.mate ? (last.color === 'w' ? 1 : -1) : last.e,
    own = (c) => (c === 'w' ? 1 : -1);
  ply.forEach((p, i) => {
    const side = p.color,
      V = P[side],
      opp = side === 'w' ? 'b' : 'w',
      O = P[opp],
      e = p.e;
    if (Math.abs(e) > 0.6 && e * own(side) > 0) fast = true;
    else if (Math.abs(e) < 0.35) fast = false;
    dyn = net ? 1 : 0.58 + 0.42 * Math.min(1, Math.abs(e) / 0.8);
    const body = i === mateAt ? (long ? 8 : 16) : d[i];
    for (let k = 0; k < body; k += 16) {
      const w = Math.min(16, body - k),
        half = w < 16,
        x = s + k;
      const who = view === 'a' ? side : view,
        mine = e * own(who),
        minor = mine < -0.18,
        dark = mine < -0.55;
      /* the last move before the end always leans on the dominant */
      const lead = view === 'a' ? e < -0.35 || e > 0.35 : mine > 0.35,
        H = net
          ? harmony(LOOP[lead ? 'a' : 'i'][(x >> 4) % 4], !lead, false)
          : harmony(i === mateAt ? 'V' : PLAN[hi++ % 8], minor, dark),
        hush = p.give,
        F = fast && !hush;
      const st = e * own(side),
        manner = st < -0.55 ? 'broken' : st < -0.18 ? 'uneasy' : (net ? st > 0.55 : F) ? 'fast' : 'free';
      const pick = (M, m, sh) => (half ? (M.h[m === 'uneasy' ? 'broken' : m] || M.h.free)[sh] : M[m][sh]);
      const fwd = (p.path[p.path.length - 1][1] - p.path[0][1]) * own(side),
        rank = side === 'w' ? +p.to[1] : 9 - p.to[1],
        sh = k ? 'down' : shape(p, fwd);
      const voice = (Q, c, str, gain, shift) => {
        const L = sing(str, H, Q.floor, shift);
        L.forEach((t, j) => {
          const g = gain * Q.v * (j ? 1 : 1.08);
          if (net) {
            put(c, Q.inst, t.m, x + t.s, t.len * 0.95, g, Q.pan);
            if (Q.second && (mine > 0.35 || (view === 'a' && st > 0.35))) {
              const b = ladder(H.pcs, Q.floor - 12, 12)
                .filter((m) => m < t.m - 2)
                .pop();
              put(c, Q.inst, b, x + t.s, t.len * 0.9, g * 0.6, Q.pan - 0.25);
            }
            return;
          }
          put(c, Q.inst, t.m, x + t.s, t.len * (Q.motif === MARCH && t.len < 4 ? 0.7 : 0.98), g, Q.pan);
          if (Q.second) {
            const l2 = ladder(H.pcs, Q.floor - 12, 12);
            const below = l2.filter((m) => m < t.m - 2).pop();
            put(c, Q.inst, below, x + t.s, t.len * 0.8, g * 0.75, Q.pan + 0.2);
          } else if (c === who && mine > 0.55 && !hush)
            put(c, Q.low === 'cello' ? 'cello' : Q.low, t.m - 12, x + t.s, t.len * 0.95, g * 0.5, -Q.pan);
        });
      };
      const high = rank >= 6 && sh !== 'up' && sh !== 'take' ? 1 : 0;
      if (view === 'a') {
        /* dialogue: the one who moves speaks, the evaluation sets how loudly */
        voice(V, side, pick(V.motif, manner, sh), (hush ? 0.9 : 1) * (0.78 + 0.34 * st), st > 0 ? high : 0);
        if (!half && !hush && !net) {
          const lad = ladder(H.pcs, O.floor - (O.floor > 60 ? 5 : 0)),
            g = 0.3 + 0.2 * e * own(opp);
          put(opp, O.inst, lad[1], x, 14, g * O.v, O.pan);
        }
      } else if (side === view) voice(V, side, pick(V.motif, manner, sh), 1, st > 0 ? high : 0);
      else {
        /* one player's side: that player sings on, the opponent is a short remark from across the table */
        const me = P[view],
          sm = mine < -0.55 ? 'broken' : mine < -0.18 ? 'uneasy' : F ? 'fast' : 'free';
        voice(me, view, pick(me.motif, sm, hush ? 'say' : 'down'), 0.78, 0);
        const T = sing(half ? '1:.5 1:.5 r:1' : 'r:2 1:.75 1:.25 0:1', H, V.floor);
        T.forEach((t) =>
          put(side, V.inst, t.m, x + t.s, t.len * 0.7, (p.cap || p.chk ? 0.62 : 0.4) * V.v, V.pan * 1.6),
        );
      }
      /* accompaniment belongs to a player as well; in the whole game the two are cross-faded by the evaluation */
      if (net) {
        groove(i, x, w, H, e);
        continue;
      }
      const acc = (kind, g) => {
        if (g < 0.08 || hush || s < 32) return;
        /* two bars of voices alone */ const mid = ladder(H.pcs, 55),
          bass = ladder(H.pcs, 33, 4).find((m) => m % 12 === H.pcs[0]) ?? 33 + 12,
          b = bass < 33 ? bass + 12 : bass;
        if (kind === 'arp' && F)
          for (let q = 0; q < w; q += 4) {
            put('acc', 'cello', q % 8 ? ladder(H.pcs, b + 4)[0] : b + 12, x + q, 2.6, 0.5 * g, 0.2);
            for (const m of mid.slice(0, 3)) put('acc', 'piano', m, x + q + 2, 1.4, 0.34 * g, -0.1);
          }
        else if (kind === 'arp') {
          put('acc', 'cello', b + 12, x, w * 0.95, 0.5 * g, 0.2);
          const fig = [0, 1, 2, 3, 2, 1];
          for (let q = 0; (q * 4) / 3 < w - 0.01; q++)
            put('acc', 'piano', mid[fig[q % 6]], x + (q * 4) / 3, 2.4, (q % 3 ? 0.32 : 0.46) * g, -0.1);
        } else
          for (let q = 0; q < w; q += 4) {
            put('acc', 'contrabass', q % 8 ? ladder(H.pcs, b + 4)[0] : b, x + q, 2.2, 0.75 * g, 0.4);
            if (q % 8 === 4)
              for (const m of mid.slice(0, 3))
                put('acc', 'piano', m - (m > 64 ? 12 : 0), x + q, 1.6, 0.36 * g, 0.25);
            if (!dark && q % 8 === 4) put('acc', 'contrabass', b, x + q + 3, 0.8, 0.45 * g, 0.4);
          }
      };
      if (i === mateAt);
      else if (view === 'a') {
        if (P.w.acc === P.b.acc) acc('arp', 0.9);
        else {
          acc(P.w.acc, 0.5 + 0.5 * e);
          acc(P.b.acc, 0.5 - 0.5 * e);
        }
      } else acc(P[view].acc, 1);
      /* the stage behind the players */
      if (!hush) {
        const pad = ladder(H.pcs, 57);
        for (const m of pad.slice(0, 3)) put('stage', 'violin', m, x, w, F ? 0.2 : 0.16, 0);
        if (dark) put('stage', 'cello', ladder(H.pcs, 45)[0], x, w, 0.25, 0.1);
      } else put('stage', 'violin', ladder(H.pcs, 81)[0], x, w, 0.1, 0);
    }
    if (net) {
      if (p.cap)
        put(
          'stage',
          'hit',
          p.cap === 'q' ? 33 : 40,
          s,
          1,
          0.2 + 0.05 * { p: 1, n: 3, b: 3, r: 5, q: 9 }[p.cap],
          0,
        );
    } else {
      if (p.castle)
        ladder(harmony('I', e * own(side) < -0.18).sc, 64, 12).forEach((m, j) =>
          put(side, 'harp', m, s + j * 0.7, 5, 0.5, V.pan),
        );
      if (p.cap && !p.give)
        put(
          'stage',
          'timp',
          p.cap === 'q' ? 33 : p.cap === 'r' ? 35 : 40,
          s,
          0,
          0.16 + 0.03 * { p: 1, n: 3, b: 3, r: 5, q: 9 }[p.cap],
          0,
        );
      if (p.chk && !p.mate && !p.give)
        for (const m of ladder(harmony('V', e * own(side) < -0.18).pcs, 57).slice(0, 4))
          put('stage', 'violin', m, s, 2, 0.34, 0);
    }
    /* tempo: song, lift, held breath */
    tempo = net ? 1.34 : p.give ? 0.72 : fast ? 1.32 : 0.95 + 0.12 * Math.min(1, Math.abs(e) / 0.55);
    seg.push({ s, d: d[i], tempo: net ? 1.34 : i === mateAt ? 1.1 : tempo, ply: i + 1 });
    if (i === mateAt) coda(s + body);
    s += d[i];
  });
  /* electronic bed: which layers sound comes from the section, how open they are from the evaluation */
  function groove(i, x, w, H, e) {
    const mix = (P.form.filter((f) => f[0] <= i + 1).pop() || [])[3] || '',
      on = (c) => mix.includes(c),
      b = ladder([H.pcs[0]], 33, 1)[0];
    for (let q = 0; q < w; q++) {
      const k = (x + q) % 16;
      if (on('k') && k % 4 === 0) put('acc', 'kick', 36, x + q, 1, 0.8, 0);
      if (on('c') && k % 8 === 4) put('acc', 'clap', 40, x + q, 1, 0.42, 0);
      if (on('h') && k % 4 === 2) put('acc', 'hat', 80, x + q, 0.6, 0.32, 0.15);
      else if (on('c') && k % 2) put('acc', 'hat', 80, x + q, 0.4, 0.13, -0.2);
      if (on('b') && [0, 3, 6, 10, 11, 14].includes(k))
        put('acc', 'sub', b + (k === 11 ? 12 : 0), x + q, k === 0 ? 2.6 : 1.5, k ? 0.5 : 0.62, 0);
      if (on('p') && !on('b') && k % 2 === 0) put('acc', 'sub', b, x + q, 1, 0.22 + 0.02 * (x + q - s), 0);
    }
    if (x % 16 === 0)
      for (const m of ladder(H.pcs, 57).slice(0, 3)) put('stage', 'synpad', m, x, 16, 0.34, 0);
  }
  function codaNet(x) {
    if (x % 16) x += 8;
    const who = view === 'a' ? (eEnd >= 0 ? 'w' : 'b') : view,
      good = eEnd * own(who) > -0.18,
      W = P[who],
      L = LOOP[good ? 'a' : 'i'];
    dyn = 1;
    for (let b = 0; b < 4; b++) {
      const H = harmony(b === 3 ? 'I' : L[b + 1], !good),
        y = x + b * 16;
      for (const m of ladder(H.pcs, 57).slice(0, 3)) put('stage', 'synpad', m, y, b === 3 ? 14 : 16, 0.4, 0);
      put('acc', 'sub', ladder([H.pcs[0]], 33, 1)[0], y, b === 3 ? 12 : 6, 0.6, 0);
      if (good && b < 2) for (let q = 0; q < 16; q += 4) put('acc', 'kick', 36, y + q, 1, 0.7, 0);
      const sh =
        b === 3
          ? '1:2'
          : good
            ? W.motif.h[W.motif.h.fast ? 'fast' : 'free'][b % 2 ? 'down' : 'up'] +
              ' ' +
              W.motif.h.free[b % 2 ? 'down' : 'say']
            : W.motif.h.broken[b % 2 ? 'down' : 'say'];
      sing(sh, H, W.floor).forEach((t) => {
        put(
          who,
          W.inst,
          t.m,
          y + t.s,
          b === 3 ? 14 : t.len,
          (good ? 1 : 0.7) * (b === 3 ? 0.8 : 1),
          W.pan * 0.5,
        );
        if (good && b === 3) put(who, W.inst, ladder(H.pcs, W.floor)[3], y + t.s + 2, 12, 0.5, -W.pan * 0.5);
      });
    }
  }
  function coda(x) {
    dyn = 1;
    if (net) return codaNet(x);
    const who = view === 'a' ? (eEnd >= 0 ? 'w' : 'b') : view,
      good = eEnd * own(who),
      minor = good < -0.18,
      W = P[who],
      I = harmony('I', minor),
      Vh = harmony('V', minor),
      IV = harmony('IV', minor);
    /* half-bar entries for long games leave a gap to the bar line */
    if (x % 16) x += 8;
    const y = x + 16;
    const block = (H, s, len, v, t) => {
      const lad = ladder(H.pcs, 57);
      lad.slice(0, 4).forEach((m) => put('stage', 'violin', m, s, len, v, -0.2));
      lad.slice(0, 3).forEach((m) => {
        put('stage', 'cello', m - 12, s, len, v * 0.8, 0.3);
        if (!minor) put('stage', 'french-horn', m - 12, s, len, v * 0.6, 0.1);
      });
      put(
        'stage',
        'contrabass',
        ladder(H.pcs, 33, 4).find((m) => m % 12 === H.pcs[0]) ?? 33,
        s,
        len,
        v * 1.2,
        0.4,
      );
      if (t) put('stage', 'timp', t, s, 0, v, 0);
    };
    block(IV, x, 7, 0.42, 0);
    block(Vh, x + 8, 7.5, 0.5, 40);
    if (!minor) for (let j = 0; j < 8; j++) put('stage', 'timp', 40, x + 8 + j, 0, 0.1 + j * 0.04, 0);
    if (!minor) {
      block(I, y, 6, 0.62, 33);
      sing(W.motif.free.say, I, W.floor).forEach((t) => {
        put(who, W.inst, t.m, y + t.s, t.len * 0.98, 1.1 * W.v, W.pan);
        put(who, W.low === 'cello' ? 'cello' : W.inst, t.m - 12, y + t.s, t.len * 0.95, 0.6, -W.pan);
      });
      block(I, y + 16, 3, 0.6, 33);
      block(Vh, y + 20, 3, 0.55, 40);
      block(I, y + 24, 14, 0.7, 33);
      const L = ladder(I.pcs, 57, 8);
      L.forEach((m, j) => put(who, 'harp', m, y + 24 + j * 0.5, 12, 0.5, 0.2));
      put(who, W.inst, ladder(I.pcs, W.floor)[3], y + 24, 14, 1, W.pan);
    } else {
      block(I, y, 14, 0.34, 33);
      sing(W.motif.broken.say, I, W.floor).forEach((t) =>
        put(who, W.inst, t.m, y + t.s, t.len, 0.75 * W.v, W.pan),
      );
      sing('1:1 0:3', I, W.floor).forEach((t) =>
        put(who, W.inst, t.m, y + 16 + t.s, t.len, 0.55 * W.v, W.pan),
      );
      put('stage', 'contrabass', 33, y + 16, 14, 0.4, 0.4);
      put('stage', 'timp', 33, y + 16, 0, 0.25, 0);
      for (const m of ladder(I.pcs, 45).slice(0, 3)) put('stage', 'cello', m, y + 32, 12, 0.22, 0.2);
      put('stage', 'timp', 33, y + 32, 0, 0.16, 0);
    }
  }
  notes.sort((a, b) => a.s - b.s);
  const by = new Map();
  for (const t of notes) {
    const k = Math.floor(t.s + 1e-6);
    (by.get(k) || by.set(k, []).get(k)).push(t);
  }
  /* pulse: the one tempo of the whole track; seg keeps the bends for STEADY = false in app.js */
  return { d, seg, by, notes, total: s, pulse: net ? 1.34 : 1.1 };
}
