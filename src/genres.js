/* How one bar sounds in each genre. The form, the harmony and the memory of the moves are
   shared (strudel.js); here are the instruments and the rhythm. In every genre White has a running
   figure that its moves rewrite one note at a time, and Black has the chords or the slow melody.
   layers: m muffled beat, k full beat, h off-beat hats, H sixteenth hats, c clap or big snare, b bass,
   r the drop, P break.
   c: see bar() in strudel.js. add(names, ...patterns): the names are the labels in the code panel.
   orbits: 2 bass and pads, 3 snares, 4 White, 5 Black, 6 hits; the kick
   ducks 2, 4 and 5. Keep one room size per orbit: a new size means a new reverb */
const /* sixteen steps -> mini notation */
  /* runs of the same step are written short: ~!3 is ~ ~ ~ */
  grid = (f) => {
    const out = [];
    for (let q = 0, n; q < 16; q += n) {
      const v = String(f(q) ?? '~');
      n = 1;
      while (q + n < 16 && String(f(q + n) ?? '~') === v) n++;
      out.push(n > 2 ? `${v}!${n}` : n > 1 ? `${v} ${v}` : v);
    }
    return `[${out.join(' ')}]`;
  },
  /* drum hits: x at the listed steps */
  hits = (name, at) => grid((q) => (at.includes(q) ? name : '~')),
  /* [step, length, note] -> held notes */
  held = (list) => {
    let q = 0,
      out = [];
    for (const [at, len, n] of list) {
      if (at > q) out.push(`~@${at - q}`);
      out.push(`${n}@${len}`);
      q = at + len;
    }
    if (q < 16) out.push(`~@${16 - q}`);
    return `[${out.join(' ')}]`;
  },
  /* n hits spread evenly over sixteen steps */
  even = (q, n) => (q * n) % 16 < n;

/* the held chord and the noise that climbs through a break */
function climb({ s, note, add, H, rise, voiced }, { wave = 'supersaw', top = 3600, gain = 0.5 } = {}) {
  const pad = note(`[${voiced(H.sym, 'C5').join(',')}]`).s(wave);
  add(
    'pad riser',
    (wave === 'supersaw' ? pad.unison(5) : pad)
      .attack(0.15)
      .sustain(0.9)
      .release(0.25)
      .lpf(500 + top * rise)
      .gain(gain)
      .room(0.5)
      .roomsize(5)
      .orbit(6),
    s('white')
      .attack(1.2)
      .sustain(1)
      .bpf(500 + 4500 * rise)
      .bpq(1.4)
      .gain(0.1 + 0.22 * rise)
      .orbit(6),
  );
}
/* a quiet floor of chords under the beat, one for two bars */
function floor({ x, note, add, H, voiced }, wave, lpf, gain) {
  if (x % 2) return;
  add(
    'pad',
    note(`[${voiced(H.sym, 'A4').join(',')}]`)
      .s(wave)
      .attack(0.3)
      .sustain(0.8)
      .release(0.5)
      .slow(2)
      .lpf(lpf)
      .gain(gain)
      .orbit(2),
  );
}

/* ---------- Club: acid line and gated chords ---------- */
function club(c) {
  const {
    x,
    s,
    note,
    on,
    add,
    H,
    last,
    rise,
    voice,
    tune,
    near,
    voiced,
    hole,
    p,
    heat,
    hook,
    fig,
    gate,
    land,
  } = c;

  /* drums */
  if (on('k'))
    add(
      'kick',
      s(last ? 'sbd sbd sbd [sbd sbd]' : 'sbd*4')
        .note(33)
        .decay(0.34)
        .pdecay(0.13)
        .penv(30)
        .gain(0.8)
        .duckorbit('2:4:5')
        .duckattack(0.16)
        .duckdepth(0.75),
    );

  if (on('m'))
    add(
      'kick',
      s('sbd*4')
        .note(33)
        .decay(0.3)
        .pdecay(0.11)
        .lpf(170 + 25 * (c.far ? Math.min(x, 12) : x))
        .gain(0.75),
    );

  if (on('h')) add('hats', s('[~ white]*4').decay(0.055).sustain(0).hpf(8000).gain(1.3).pan(0.55));

  if (on('H') || (on('k') && heat > 0.55))
    add('shaker', s('white*16').decay(0.022).sustain(0).hpf(10000).gain('[.35 .6 .95 .5]*4').pan(0.4));

  if (on('c'))
    add(
      'clap',
      s(x % 4 === 3 ? '~ white ~ [white ~ ~ white]' : '~ white ~ white')
        .decay(0.11)
        .sustain(0)
        .bpf(1700)
        .bpq(1.2)
        .gain(1.7)
        .room(0.25)
        .orbit(3),
    );

  if (on('r'))
    add('ride', s('white*8').decay(0.12).sustain(0).bpf(6200).bpq(2.5).gain('[.45 .95]*4').pan(0.62));

  /* bass: rolling sixteenths that leave room for the kick */
  if (on('b')) {
    const r = H.root,
      up = r + 12;
    add(
      'bass',
      note(
        heat > 0.5
          ? `[~ ${r} ${r} ${up}] [~ ${r} ${r} ${r}] [~ ${r} ${up} ${r}] [~ ${r} ${r} ${r}]`
          : `[~ ${r} ${r} ${r}]*4`,
      )
        .s('sawtooth')
        .lpf(200 + 420 * heat)
        .lpq(4)
        .lpenv(1.6)
        .lpdecay(0.09)
        .decay(0.13)
        .sustain(0.1)
        .gain(0.95)
        .orbit(2),
    );
  }

  if (fig) {
    /* White, the acid line: a loop of five notes over sixteen steps, so its accents keep shifting.
       In a drop every step sounds */
    const { v, open } = voice('w'),
      k = on('m') ? 7 : on('r') ? 16 : heat > 0.5 ? 13 : 10,
      seq = [],
      loud = [];
    for (let q = 0; q < 16; q++) {
      const j = (x * 16 + q) % 5,
        play = (q * k) % 16 < k && q < hole;
      seq.push(
        !play ? '~' : j ? near(q % 4 ? H.soft : H.tones, 57 + 1.7 * fig.at[j]) : near([H.root % 12], 57),
      );
      /* the note this move has just written stands out */
      loud.push(((fig.fresh === j && p?.color === 'w' ? 1.35 : j ? 0.95 : 0.8) * 1.75 * v).toFixed(1));
    }
    add(
      'white',
      note(grid((q) => seq[q]))
        .s('sawtooth')
        .gain(grid((q) => loud[q]))
        .lpf(140 + 900 * open ** 1.5)
        .lpq(8 + 4 * open)
        .lpenv(2 + 2.2 * open)
        .lpsustain(0.15)
        .lpdecay(0.12)
        .decay(0.15)
        .sustain(0.15)
        .shape(0.12)
        .delay(0.25)
        .delaytime(0.34)
        .delayfeedback(0.4)
        .room(on('P') ? 0.5 * rise : 0.08)
        .pan(0.38)
        .orbit(4),
    );
  }
  if (land != null) {
    /* Black, one wide chord cut by a gate; the square where the piece landed sets its top note */
    const { front, v, open } = voice('b'),
      ch = voiced(H.sym, land > 5 ? 'C5' : 'A4').slice(-3),
      beat = front
        ? { p: [2, 12], n: [6, 12], b: [0, 6], r: [0, 8, 14], q: [0, 6, 12], k: [4] }[p.piece]
        : [],
      cut = gate.map((g, q) =>
        q < hole && (beat.includes(q) || g < (on('m') ? 0.2 : 0.38 + 0.2 * open)) ? 'x' : '~',
      );
    add(
      'black',
      note(`[${ch.join(',')}]`)
        .struct(grid((q) => cut[q]))
        .s('supersaw')
        .unison(3)
        .detune(0.18)
        .spread(0.7)
        .lpf(300 + 3200 * open ** 1.5)
        .lpq(2)
        .lpenv(1.2)
        .lpdecay(0.14)
        .attack(0.004)
        .decay(heat > 0.5 ? 0.2 : 0.12)
        .sustain(0)
        .gain(0.9 * v)
        .delay(0.35)
        .delaytime(0.34)
        .delayfeedback(0.4)
        .room(0.35)
        .roomsize(4)
        .pan(0.6)
        .orbit(5),
    );
  }

  if (hook && on('r')) {
    add(
      'tune',
      tune()
        .s('supersaw')
        .unison(5)
        .detune(0.22)
        .attack(0.01)
        .decay(0.3)
        .sustain(0.35)
        .release(0.12)
        .lpf(1800 + 2600 * heat)
        .gain(0.5)
        .delay(0.3)
        .delaytime(0.34)
        .delayfeedback(0.4)
        .room(0.4)
        .roomsize(4)
        .orbit(2),
    );
  }

  if (on('P')) {
    climb(c);
    if (last)
      add(
        'roll',
        s('white*16').decay(0.05).sustain(0).bpf(1500).gain('[.12 .18 .24 .32 .4 .5 .6 .72]*1').orbit(3),
      );
  } else if (on('k')) floor(c, 'triangle', 900, 0.26);
}

/* ---------- Techno: dark and hypnotic, few notes ----------
   White is a short metallic sequence, Black a dub chord that fades in long echoes, and between the
   kicks a low rumble takes the place of a bass line */
function techno(c) {
  const { x, s, note, on, add, H, last, voice, near, voiced, hole, p, heat, hook, fig, land } = c;
  const kick = (steps) => s(hits('sbd', steps)).note(31).decay(0.4).pdecay(0.1).penv(34);
  if (on('k'))
    add(
      'kick',
      kick(last ? [0, 4, 8] : [0, 4, 8, 12])
        .shape(0.25)
        .gain(0.8)
        .duckorbit('2:4:5')
        .duckattack(0.2)
        .duckdepth(0.85),
    );
  if (on('m'))
    add(
      'kick',
      kick([0, 4, 8, 12])
        .lpf(160 + 20 * Math.min(x, 12))
        .gain(0.75),
    );
  if (on('h'))
    add(
      'hats',
      s('[~ white]*4')
        .decay(0.1)
        .sustain(0)
        .hpf(7000)
        .gain(on('m') ? 0.8 : 1.35)
        .pan(0.54),
    );
  if (on('H') || (on('k') && heat > 0.55))
    add(
      'shaker',
      s('white*16').decay(0.018).sustain(0).hpf(11000).gain('[.5 1.1 .7 1.3 .5 1 .75 .9]*2').pan(0.42),
    );
  if (on('c'))
    add(
      'clap',
      s(hits('white', x % 4 === 3 ? [4, 12, 15] : [4, 12]))
        .decay(0.14)
        .sustain(0)
        .bpf(1300)
        .bpq(1.4)
        .gain(1.8)
        .room(0.4)
        .orbit(3),
    );
  if (on('r')) add('ride', s('white*8').decay(0.16).sustain(0).bpf(7400).bpq(3).gain('[.4 .9]*4').pan(0.6));
  /* a wooden tick in five against four */
  if (on('k'))
    add(
      'tick',
      note(grid((q) => (even((q + 2 * x) % 16, 5) ? near(H.tones, 86) : '~')))
        .s('triangle')
        .decay(0.03)
        .sustain(0)
        .gain(0.22 + 0.2 * heat)
        .pan(0.3)
        .orbit(3),
    );
  if (on('b'))
    add(
      'rumble',
      note(`[~ ${H.root} ${H.root} ${H.root}]*4`)
        .s('sawtooth')
        .lpf(110 + 130 * heat)
        .lpq(1)
        .attack(0.012)
        .decay(0.16)
        .sustain(0.3)
        .shape(0.3)
        .gain('[0 .5 .65 .8]*4')
        .orbit(2),
    );
  if (fig) {
    const { v, open } = voice('w'),
      k = on('m') ? 5 : on('r') ? 11 : heat > 0.5 ? 9 : 7;
    /* the count of notes, not of steps, moves through the loop, so the phrase turns against the bar */
    let n = x * k;
    const at = Array.from({ length: 16 }, (_, q) => (even(q, k) && q < hole ? n++ % 5 : null));
    add(
      'white',
      note(
        grid((q) =>
          at[q] == null ? '~' : at[q] ? near(H.tones, 57 + 1.5 * fig.at[at[q]]) : near([H.root % 12], 57),
        ),
      )
        .s('sine')
        .fmi(1 + 5 * open)
        .fmh(3)
        .fmdecay(0.09)
        .fmsustain(0.1)
        .decay(0.14)
        .sustain(0)
        .gain(grid((q) => ((at[q] === fig.fresh && p?.color === 'w' ? 1.3 : 0.95) * 1.75 * v).toFixed(2)))
        .delay(0.3)
        .delaytime(0.34)
        .delayfeedback(0.45)
        .room(0.15)
        .pan(0.38)
        .orbit(4),
    );
  }
  if (land != null) {
    const { front, v, open } = voice('b'),
      ch = voiced(H.dub, land > 5 ? 'C5' : 'A4').slice(-4),
      /* the piece that moved sets where the chord falls; between Black's moves only one remains */
      at = front
        ? { p: [3], n: [3, 10], b: [2, 8], r: [6], q: [3, 6, 11], k: [10] }[p.piece]
        : [x % 2 ? 10 : 3];
    add(
      'black',
      note(`[${ch.join(',')}]`)
        .struct(hits('x', on('r') ? [...at, 14] : at))
        .s('sawtooth')
        .lpf(350 + 2300 * open ** 1.5)
        .lpq(3)
        .lpenv(1.5)
        .lpdecay(0.12)
        .hpf(180)
        .attack(0.003)
        .decay(heat > 0.5 ? 0.26 : 0.16)
        .sustain(0)
        .gain(1.35 * v)
        .delay(0.55)
        .delaytime(0.34)
        .delayfeedback(0.62)
        .room(0.5)
        .roomsize(5)
        .pan(0.58)
        .orbit(5),
    );
  }
  /* the drop has no tune: the first and the last square of its move alternate as a low siren */
  if (hook && on('r')) {
    const h = hook.path[x % 2 ? hook.path.length - 1 : 0];
    add(
      'tune',
      note(held([[0, 10, near(H.tones, 57 + h[0])]]))
        .s('supersaw')
        .unison(3)
        .detune(0.3)
        .attack(0.05)
        .sustain(0.7)
        .release(0.2)
        .lpf(500 + 1500 * heat)
        .lpq(6)
        .gain(0.6)
        .orbit(2),
    );
  }
  if (on('P')) {
    climb(c, { wave: 'sawtooth', top: 3000, gain: 0.45 });
    if (last)
      add(
        'roll',
        s('white*16').decay(0.04).sustain(0).hpf(3000).gain('[.1 .16 .22 .3 .4 .5 .6 .7]').orbit(3),
      );
  } else if (on('k')) floor(c, 'triangle', 500, 0.24);
}

/* ---------- Drum & Bass: a broken beat, a moving low end, soft bells above ---------- */
function dnb(c) {
  const { x, s, note, on, add, H, last, voice, tune, near, voiced, hole, p, heat, hook, fig, land } = c,
    y = x % 4;
  const beat = on('k') || on('m');
  if (beat) {
    /* the two-step, with a new turn in every fourth bar */
    const muffled = on('m'),
      kick = s(hits('sbd', y === 3 ? [0, 6, 10] : y === 1 ? [0, 10, 13] : [0, 10]))
        .note(36)
        .decay(0.22)
        .pdecay(0.07)
        .penv(30),
      snare = last && !muffled ? [4, 10, 12, 13, 14, 15] : [4, 12],
      crack = s(hits('white', snare)).decay(0.12).sustain(0).orbit(3).room(0.15),
      body = note(hits('55', snare)).s('triangle').decay(0.1).sustain(0).penv(10).pdecay(0.03).orbit(3);
    if (muffled) add('kick snare', kick.lpf(260).gain(0.7), crack.lpf(900 + 60 * Math.min(x, 12)).gain(0.6));
    else
      add(
        'kick snare body',
        kick.gain(0.85).duckorbit('2:4').duckattack(0.12).duckdepth(0.6),
        crack.hpf(900).lpf(7500).gain(1.6),
        body.gain(0.75),
      );
  }
  /* ghost notes keep the break rolling */
  if (on('c'))
    add(
      'ghosts',
      s(hits('white', y === 3 ? [2, 7, 9, 14] : [7, 9]))
        .decay(0.05)
        .sustain(0)
        .bpf(2200)
        .bpq(1)
        .gain(0.55)
        .orbit(3),
    );
  if (on('h'))
    add('hats', s('white*8').decay(0.04).sustain(0).hpf(8500).gain('[1.1 .7 1.3 .75]*2').pan(0.55));
  if (on('H') || (on('k') && heat > 0.55))
    add('shaker', s('[~ white]*8').decay(0.022).sustain(0).hpf(10500).gain('[.7 1.1 .5 1]*2').pan(0.4));
  if (on('r')) add('ride', s('white*4').decay(0.2).sustain(0).bpf(6500).bpq(2.5).gain(0.7).pan(0.62));
  if (on('b')) {
    const r = H.root,
      list =
        heat > 0.5
          ? [
              [
                [0, 3, r],
                [3, 3, r],
                [6, 4, r + 12],
                [10, 6, r],
              ],
              [
                [0, 6, r],
                [6, 2, r + 7],
                [10, 3, r],
                [13, 3, r + 12],
              ],
            ]
          : [
              [
                [0, 9, r],
                [10, 6, r],
              ],
              [
                [0, 6, r],
                [6, 3, r + 7],
                [10, 6, r],
              ],
            ],
      n = held(list[x % 2]);
    add(
      'sub reese',
      /* the weight, and two saws rubbing against each other above it */
      note(n).s('sine').attack(0.008).sustain(0.9).release(0.04).gain(0.52).orbit(2),
      note(n)
        .s('supersaw')
        .unison(2)
        .detune(0.35)
        .attack(0.01)
        .sustain(0.8)
        .release(0.05)
        .hpf(110)
        .lpf(260 + 900 * heat + 180 * (x % 4))
        .lpq(2)
        .gain(0.5)
        .orbit(2),
    );
  }
  if (fig) {
    const { v, open } = voice('w'),
      steps =
        on('r') || heat > 0.5 ? [0, 2, 3, 6, 8, 10, 11, 14] : on('m') ? [0, 3, 6, 10] : [0, 3, 6, 8, 11, 14];
    let n = x * steps.length;
    const at = Array.from({ length: 16 }, (_, q) => (steps.includes(q) && q < hole ? n++ % 5 : null));
    add(
      'white',
      note(grid((q) => (at[q] == null ? '~' : near(q % 4 ? H.soft : H.tones, 67 + 1.5 * fig.at[at[q]]))))
        .s('sine')
        .fmi(0.6 + 1.8 * open)
        .fmh(2)
        .fmdecay(0.2)
        .fmsustain(0.2)
        .decay(0.34)
        .sustain(0)
        .gain(grid((q) => ((at[q] === fig.fresh && p?.color === 'w' ? 1.3 : 1) * 1.35 * v).toFixed(2)))
        .delay(0.35)
        .delaytime(0.34)
        .delayfeedback(0.45)
        .room(0.35)
        .pan(0.4)
        .orbit(4),
    );
  }
  if (land != null) {
    const { front, v, open } = voice('b'),
      ch = voiced(H.sym, land > 5 ? 'E5' : 'C5').join(',');
    /* a wide chord breathes under everything, and every move of Black strikes it */
    if (x % 2 === 0)
      add(
        'black',
        note(`[${ch}]`)
          .s('supersaw')
          .unison(3)
          .detune(0.2)
          .attack(0.35)
          .sustain(0.8)
          .release(0.5)
          .slow(2)
          .hpf(220)
          .lpf(500 + 1700 * open)
          .gain(0.42 * v)
          .room(0.4)
          .roomsize(4)
          .pan(0.6)
          .orbit(5),
      );
    if (front)
      add(
        'stab',
        note(`[${ch}]`)
          .struct(hits('x', { p: [6], n: [6, 11], b: [3, 6], r: [0, 6], q: [3, 6, 11], k: [10] }[p.piece]))
          .s('sawtooth')
          .hpf(250)
          .lpf(900 + 2800 * open)
          .lpenv(1)
          .lpdecay(0.1)
          .decay(0.16)
          .sustain(0)
          .gain(0.65 * v)
          .delay(0.4)
          .delaytime(0.34)
          .delayfeedback(0.45)
          .room(0.4)
          .roomsize(4)
          .pan(0.6)
          .orbit(5),
      );
  }
  if (hook && on('r'))
    add(
      'tune',
      tune()
        .s('supersaw')
        .unison(3)
        .detune(0.25)
        .attack(0.01)
        .decay(0.3)
        .sustain(0.4)
        .release(0.15)
        .lpf(1500 + 2200 * heat)
        .gain(0.5)
        .delay(0.3)
        .delaytime(0.34)
        .delayfeedback(0.4)
        .room(0.35)
        .orbit(4),
    );
  if (on('P')) {
    climb(c, { top: 3000, gain: 0.55 });
    if (last)
      add(
        'roll',
        s(grid((q) => (q < hole ? (q < 8 && q % 2 ? '~' : 'white') : '~')))
          .decay(0.07)
          .sustain(0)
          .bpf(1900)
          .gain('[.2 .35 .55 .8]')
          .orbit(3),
      );
  }
}

/* ---------- Synthwave: White the arpeggio, Black the slow brass melody, drums from the eighties ---------- */
function synthwave(c) {
  const { x, s, note, on, add, H, last, voice, tune, near, voiced, hole, p, heat, hook, fig, land, line } = c;
  const kick = (at) => s(hits('sbd', at)).note(34).decay(0.26).pdecay(0.08).penv(26);
  if (on('k'))
    add(
      'kick',
      kick(x % 2 ? [0, 6, 8] : [0, 8])
        .gain(0.85)
        .duckorbit('2:5')
        .duckattack(0.18)
        .duckdepth(0.5),
    );
  if (on('m'))
    add(
      'kick',
      kick([0, 8])
        .lpf(180 + 20 * Math.min(x, 12))
        .gain(0.75),
    );
  if (on('k')) {
    /* the snare of the eighties: a crack, a body and a short bright room; in full from layer c on */
    const at = [4, 12],
      big = on('c');
    add(
      'snare body',
      s(hits('white', at))
        .decay(big ? 0.2 : 0.12)
        .sustain(0)
        .hpf(500)
        .lpf(6500)
        .gain(big ? 1.15 : 0.7)
        .room(big ? 0.7 : 0.2)
        .roomsize(1.5)
        .orbit(3),
      note(hits('53', at))
        .s('triangle')
        .decay(0.14)
        .sustain(0)
        .penv(8)
        .pdecay(0.04)
        .gain(big ? 0.8 : 0.5)
        .orbit(3),
    );
  }
  if (on('h')) add('hats', s('white*8').decay(0.045).sustain(0).hpf(8000).gain('[.6 1.25]*4').pan(0.56));
  if (on('H') || (on('k') && heat > 0.55))
    add('shaker', s('[~ white]*8').decay(0.025).sustain(0).hpf(10000).gain(0.6).pan(0.42));
  if (on('r')) add('ride', s('[~ white]*4').decay(0.22).sustain(0).hpf(6500).gain(0.7).pan(0.6));
  /* toms run down into the next part */
  if (on('k') && (last || x % 8 === 7))
    add(
      'toms',
      note('[~@12 57 52 48 43]')
        .s('sbd')
        .decay(0.2)
        .penv(7)
        .pdecay(0.06)
        .gain(0.55)
        .room(0.4)
        .roomsize(1.5)
        .orbit(3),
    );
  if (on('b')) {
    const r = H.root,
      u = r + 12;
    add(
      'bass',
      note(heat > 0.5 ? `[${r} ${r} ${u} ${r}]*4` : `[${r} ${u}]*4`)
        .s('sawtooth')
        .lpf(260 + 520 * heat)
        .lpq(3)
        .lpenv(1.8)
        .lpdecay(0.12)
        .decay(heat > 0.5 ? 0.13 : 0.22)
        .sustain(0.15)
        .gain(0.85)
        .orbit(2),
    );
  }
  if (fig) {
    /* four notes up and down, the last four rewritten by White's moves; an octave higher in the second
       half of the bar when the position is hot */
    const { v, open } = voice('w'),
      k = on('m') ? 8 : 16,
      turn = [1, 2, 3, 4, 3, 2, 1, 4];
    add(
      'white',
      note(
        grid((q) =>
          even(q, k) && q < hole
            ? near(H.tones, 57 + 1.6 * fig.at[turn[(k < 16 ? q >> 1 : q) % 8]]) +
              (heat > 0.5 && q > 7 ? 12 : 0)
            : '~',
        ),
      )
        .s('sawtooth')
        .gain(
          grid((q) =>
            (
              (turn[(k < 16 ? q >> 1 : q) % 8] === fig.fresh && p?.color === 'w' ? 1.3 : q % 4 ? 0.9 : 1.05) *
              1.35 *
              v
            ).toFixed(2),
          ),
        )
        .lpf(400 + 2400 * open)
        .lpq(3)
        .lpenv(1.4)
        .lpdecay(0.12)
        .decay(0.16)
        .sustain(0.1)
        .delay(0.3)
        .delaytime(0.34)
        .delayfeedback(0.4)
        .room(0.2)
        .pan(0.36)
        .orbit(4),
    );
  }
  if (land != null) {
    const { v, open } = voice('b');
    if (on('r') && hook) {
      /* in the drop the tune of the move leads, Black plays the chords */
      add(
        'black',
        note(`[${voiced(H.sym, 'C5').join(',')}]`)
          .struct(hits('x', [0, 3, 6, 11]))
          .s('supersaw')
          .unison(3)
          .detune(0.18)
          .lpf(900 + 2400 * open)
          .decay(0.24)
          .sustain(0)
          .gain(0.75 * v)
          .room(0.4)
          .roomsize(4)
          .pan(0.6)
          .orbit(5),
      );
    } else {
      const a = line.map((h, j) => near(j === 1 ? H.soft : H.tones, 62 + 1.3 * h));
      add(
        'black',
        note(
          held(
            x % 2
              ? [
                  [0, 6, a[2]],
                  [6, 8, a[3]],
                ]
              : [
                  [0, 6, a[0]],
                  [6, 2, a[1]],
                  [8, 6, a[2]],
                ],
          ),
        )
          .s('supersaw')
          .unison(2)
          .detune(0.14)
          .attack(0.03)
          .sustain(0.75)
          .release(0.2)
          .vib(5)
          .vibmod(0.1)
          .lpf(700 + 2200 * open)
          .lpq(1.5)
          .gain(1.05 * v)
          .delay(0.3)
          .delaytime(0.34)
          .delayfeedback(0.35)
          .room(0.4)
          .roomsize(4)
          .pan(0.6)
          .orbit(5),
      );
    }
  }
  if (hook && on('r'))
    add(
      'tune',
      tune()
        .s('supersaw')
        .unison(3)
        .detune(0.2)
        .attack(0.015)
        .sustain(0.7)
        .release(0.2)
        .vib(5)
        .vibmod(0.12)
        .lpf(2000 + 2200 * heat)
        .gain(0.55)
        .delay(0.3)
        .delaytime(0.34)
        .delayfeedback(0.4)
        .room(0.4)
        .orbit(2),
    );
  if (on('P')) {
    climb(c, { top: 2600, gain: 0.6 });
    if (last)
      add(
        'toms',
        note('[57 57 52 52 48 48 43 ~]')
          .s('sbd')
          .decay(0.24)
          .penv(7)
          .pdecay(0.06)
          .gain(0.6)
          .room(0.4)
          .roomsize(1.5)
          .orbit(3),
      );
  } else if (on('k')) floor(c, 'sawtooth', 600 + 500 * heat, 0.13);
}

/* ---------- Ambient: no beat to follow, a slow pulse under long chords ----------
   White is single bells far apart, Black a chord that swells and fades, one for two bars. What is a beat in
   the other genres is a heartbeat, a brush and waves of noise here */
function ambient(c) {
  const { x, s, note, on, add, H, rise, voice, tune, near, voiced, hole, p, heat, hook, fig, land } = c;
  const pulse = (at) => s(hits('sbd', at)).note(31).attack(0.008).decay(0.5).pdecay(0.06).penv(10);
  if (on('m')) add('kick', pulse([0]).lpf(120).gain(0.6));
  if (on('k'))
    add(
      'kick',
      pulse(x % 2 ? [0] : on('r') ? [0, 3, 10] : [0, 3])
        .lpf(190)
        .gain('[.75@2 .5@14]')
        .duckorbit('2:5')
        .duckattack(0.5)
        .duckdepth(0.2),
    );
  /* one brush in the middle of the bar */
  if (on('c'))
    add(
      'snare',
      s(hits('white', x % 4 === 3 ? [8, 14] : [8]))
        .attack(0.012)
        .decay(0.22)
        .sustain(0)
        .bpf(2400)
        .bpq(0.8)
        .gain(1.5)
        .room(0.6)
        .roomsize(4)
        .orbit(5),
    );
  if (on('h')) add('hats', s('[~ white]*2').decay(0.03).sustain(0).hpf(9000).gain('[.9 1.4]').pan(0.58));
  if (on('H') || on('r'))
    add('shaker', s('[~ white]*4').decay(0.02).sustain(0).hpf(10500).gain('[.9 1.4 .75 1.2]').pan(0.4));
  /* waves: noise that comes and goes, once in two bars */
  if (x % 2 === 0)
    add(
      'waves',
      s('white')
        .slow(2)
        .attack(1.8)
        .decay(2.6)
        .sustain(0)
        .bpf(500 + 900 * heat + 1400 * (on('P') ? rise : 0))
        .bpq(0.7)
        .gain(0.6 + 0.4 * heat)
        .pan(x % 4 ? 0.3 : 0.7)
        .orbit(6),
    );
  if (on('b'))
    add(
      'bass',
      note(
        x % 2
          ? held([
              [0, 10, H.root],
              [10, 6, H.root + 7],
            ])
          : held([[0, 16, H.root]]),
      )
        .s('triangle')
        .attack(0.12)
        .sustain(0.85)
        .release(0.5)
        .lpf(190 + 260 * heat)
        .gain(0.7)
        .orbit(2),
    );
  if (fig) {
    /* five notes of the figure, a few in each bar: the bells never fall on the same places twice in a row */
    const { v, open } = voice('w'),
      steps = on('m') ? [0, 7] : on('r') || heat > 0.5 ? [0, 3, 6, 10, 13] : [0, 5, 11];
    let n = x * steps.length;
    const at = Array.from({ length: 16 }, (_, q) =>
      steps.includes((q + 2 * (x % 3)) % 16) && q < hole ? n++ % 5 : null,
    );
    add(
      'white',
      note(grid((q) => (at[q] == null ? '~' : near(q % 8 ? H.soft : H.tones, 72 + 1.4 * fig.at[at[q]]))))
        .s('sine')
        .fmi(0.3 + 1.1 * open)
        .fmh(3)
        .fmdecay(0.5)
        .fmsustain(0)
        .attack(0.004)
        .decay(1.5)
        .sustain(0)
        .release(0.6)
        .gain(grid((q) => ((at[q] === fig.fresh && p?.color === 'w' ? 1.25 : 0.95) * 2 * v).toFixed(2)))
        .delay(0.5)
        .delaytime(0.56)
        .delayfeedback(0.55)
        .room(0.7)
        .roomsize(4)
        .pan(0.38)
        .orbit(4),
    );
  }
  if (land != null) {
    const { front, v, open } = voice('b'),
      ch = voiced(H.dub, land > 5 ? 'E5' : 'C5');
    if (x % 2 === 0)
      add(
        'black',
        note(`[${ch.join(',')}]`)
          .s('supersaw')
          .unison(3)
          .detune(0.14)
          .slow(2)
          .attack(1.1)
          .sustain(0.8)
          .release(1.6)
          .hpf(160)
          .lpf(380 + 1500 * open)
          .gain(0.5 * v)
          .room(0.7)
          .roomsize(4)
          .pan(0.6)
          .orbit(5),
      );
    /* every move of Black is one more voice, the height of its square */
    if (front)
      add(
        'stab',
        note(held([[2, 10, near(H.tones, 62 + 1.3 * land)]]))
          .s('triangle')
          .attack(0.35)
          .sustain(0.7)
          .release(1)
          .vib(4)
          .vibmod(0.08)
          .lpf(900 + 1400 * open)
          .gain(1.1 * v)
          .delay(0.4)
          .delaytime(0.56)
          .delayfeedback(0.5)
          .room(0.7)
          .roomsize(4)
          .pan(0.62)
          .orbit(5),
      );
  }
  if (hook && on('r'))
    add(
      'tune',
      tune()
        .s('triangle')
        .attack(0.08)
        .sustain(0.6)
        .release(0.7)
        .lpf(1600 + 1600 * heat)
        .gain(0.75)
        .delay(0.45)
        .delaytime(0.56)
        .delayfeedback(0.5)
        .room(0.6)
        .roomsize(4)
        .orbit(4),
    );
  if (on('P')) climb(c, { wave: 'triangle', top: 2200, gain: 0.4 });
}

/* ---------- Classical: recorded instruments ----------
   White is a piano figure, Black a slow melody of the cello. Every move is also a short phrase over its
   own squares, played by the instrument of the piece. Timpani, staccato strings and harp take the
   places of the kick, the snare and the hats, so the knobs of the beat turn them */
const PLAYS = { p: 'piano', n: 'flute', b: 'cello', r: 'horn', q: 'violin', k: 'violin' },
  /* where the phrase of a piece begins */
  SEAT = { p: 72, n: 76, b: 57, r: 52, q: 74, k: 64 };
function classical(c) {
  const {
    x,
    s,
    note,
    on,
    add,
    H,
    last,
    rise,
    voice,
    tune,
    near,
    voiced,
    hole,
    p,
    heat,
    hook,
    fig,
    land,
    line,
  } = c;
  const hall = (q, orbit, room = 0.45) => q.room(room).roomsize(4).orbit(orbit),
    drum = (f) => hall(note(grid(f)).s('sine').attack(0.003).decay(0.75).sustain(0).penv(5).pdecay(0.06), 3),
    low = H.root + (H.root < 33 ? 24 : 12),
    strings = (top) => note(`[${voiced(H.sym, top).join(',')}]`).s('violin');

  /* the last bar of all: one chord that fades */
  if (!c.mix) {
    add(
      'final bass',
      hall(strings('C5').attack(0.3).release(1.6).gain(0.42), 6),
      hall(
        note(H.root + 12)
          .s('cello')
          .attack(0.3)
          .release(1.6)
          .gain(0.6),
        2,
      ),
    );
    return;
  }

  if (on('m')) add('timpani', drum((q) => (q ? '~' : low)).gain(0.35));
  if (on('k')) {
    const at = last ? [0, 8, 12, 14] : on('r') ? [0, 6, 8] : x % 2 ? [0, 12] : [0];
    add('timpani', drum((q) => (at.includes(q) ? low : '~')).gain(on('r') ? 0.75 : 0.55));
  }
  if (on('c'))
    add(
      'staccato',
      hall(
        strings('A4')
          .struct(hits('x', on('r') ? [2, 4, 6, 10, 12, 14] : [4, 12]))
          .attack(0.02)
          .release(0.12)
          .gain(0.34)
          .pan(0.35),
        3,
      ),
    );
  /* the harp: single high notes, in sixteenths from layer H on */
  if (on('h') || on('H'))
    add(
      'harp',
      hall(
        note(
          grid((q) =>
            (on('H') ? q % 2 === 0 : q % 8 === 4) && q < hole
              ? near(H.tones, 79 + [0, 4, 8, 4][(q >> (on('H') ? 1 : 2)) % 4])
              : '~',
          ),
        )
          .s('harp')
          .gain(on('H') ? 0.3 : 0.38)
          .pan(0.66),
        6,
      ),
    );
  if (on('b'))
    add(
      'bass',
      hall(
        note(
          held(
            heat > 0.5
              ? [0, 4, 8, 12].map((q) => [q, 4, H.root + (q === 4 || q === 12 ? 12 : 0)])
              : [
                  [0, 8, H.root],
                  [8, 8, H.root + (x % 2 ? 7 : 12)],
                ],
          ),
        )
          .s('contrabass')
          .gain(0.75),
        2,
        0.25,
      ),
    );
  /* a quiet floor of strings */
  if (on('k'))
    add(
      'pad',
      hall(
        strings('A4')
          .attack(0.35)
          .release(0.5)
          .gain(0.16 + 0.1 * heat),
        6,
      ),
    );

  if (fig) {
    const { v } = voice('w'),
      k = on('m') ? 4 : on('r') && heat > 0.5 ? 16 : 8,
      turn = [0, 2, 1, 3, 4, 3, 1, 2],
      at = (q) => turn[Math.floor((q * k) / 16) % 8];
    add(
      'white',
      hall(
        note(
          grid((q) =>
            even(q, k) && q < hole
              ? near(q % 4 ? H.soft : H.tones, at(q) ? 60 + 1.5 * fig.at[at(q)] : 57)
              : '~',
          ),
        )
          .s('piano')
          .release(0.45)
          .gain(
            grid((q) =>
              ((at(q) === fig.fresh && p?.color === 'w' ? 1.3 : q % 4 ? 0.85 : 1) * 0.8 * v).toFixed(2),
            ),
          )
          .delay(0.12)
          .delaytime(0.34)
          .delayfeedback(0.3)
          .pan(0.4),
        4,
        0.35,
      ),
    );
  }
  if (land != null) {
    const { v } = voice('b'),
      a = line.map((h, j) => near(j === 1 ? H.soft : H.tones, 50 + 1.3 * h));
    add(
      'black',
      hall(
        note(
          held(
            x % 2
              ? [
                  [0, 6, a[2]],
                  [6, 10, a[3]],
                ]
              : [
                  [0, 6, a[0]],
                  [6, 2, a[1]],
                  [8, 8, a[2]],
                ],
          ),
        )
          .s('cello')
          .release(0.25)
          .gain(0.85 * v)
          .pan(0.62),
        5,
      ),
    );
  }

  /* what happened on the board */
  if (p && !p.old) {
    const S = p.path.map(([a, b]) => (a + 2 * (p.color === 'w' ? b : 7 - b)) % 11),
      way = S.length > 4 ? [S[0], S[S.length >> 1], S[S.length - 1]] : S,
      h = (i) => near(i === way.length - 1 ? H.tones : H.soft, SEAT[p.piece] + 1.3 * way[i]);
    add(
      'solo',
      hall(
        note(held(way.map((_, i) => [2 * i, i === way.length - 1 ? 7 : 2, h(i)])))
          .s(PLAYS[p.piece])
          .gain(on('r') ? 0.55 : 0.75)
          .delay(0.15)
          .delaytime(0.34)
          .delayfeedback(0.3)
          .pan(p.color === 'w' ? 0.42 : 0.6),
        5,
      ),
    );
    if (p.cap)
      add('capture', drum((q) => (q ? '~' : low)).gain({ p: 0.5, n: 0.6, b: 0.6, r: 0.75, q: 0.9 }[p.cap]));
    /* check: two short chords; mate: a full one */
    if (p.chk)
      add(
        'check',
        p.mate
          ? hall(strings('E5').attack(0.02).release(0.8).gain(0.5), 6)
          : hall(
              strings('E5')
                .struct(hits('x', [0, 2]))
                .attack(0.01)
                .release(0.15)
                .gain(0.4),
              6,
            ),
      );
    /* castling and a new piece: the harp runs up */
    if (p.castle || p.promo)
      add(
        'run',
        hall(
          note(
            held(
              Array.from({ length: p.promo ? 10 : 7 }, (_, i) => [
                i,
                1,
                near(H.soft, (p.promo ? 67 : 57) + 2.6 * i),
              ]),
            ),
          )
            .s('harp')
            .release(0.9)
            .gain(0.6)
            .pan(0.6),
          6,
        ),
      );
  }

  if (hook && on('r'))
    add('tune', hall(tune().s('[violin,flute]').release(0.25).gain(0.62).pan(0.45), 4, 0.35));

  /* the break: strings that swell, and a roll of the timpani into the drop */
  if (on('P')) {
    add(
      'pad',
      hall(
        strings('C5')
          .struct('x*16')
          .attack(0.03)
          .release(0.12)
          .gain(0.14 + 0.24 * rise),
        6,
      ),
    );
    if (last) add('timpani', drum((q) => (q < hole ? low : '~')).gain('[.12 .18 .24 .32 .4 .48 .56 .64]'));
  }
}

/* loops: three rounds of four chords, two bars each: even and dark take turns, dark is also for breaks,
   bright for drops; think: bars of silence from the player that make a break;
   words: how the descriptions of the sections change; vol: evens the loudness between the genres;
   knobs: where the knobs of the beat stand when the genre sounds as written. 100 is the average gain of
   that part over the first four genres, so the positions show how the genres differ; the same
   for its average echo and reverb; calm: no crash where a drop starts, only a soft wave; real: plays recorded instruments (orch/), and has its
   own sounds for captures and checks */
export const KITS = {
  Techno: {
    bar: techno,
    knobs: { swing: 0, kick: 80, snare: 100, hats: 100, dist: 0, filt: 0, crush: 0, echo: 110, verb: 100 },
    vol: 0.84,
    think: 6,
    loops: { dark: ['Am', 'Am', 'F', 'Em'], even: ['Am', 'Am', 'Am', 'Dm'], bright: ['Am', 'Am', 'C', 'G'] },
    roles: { w: 'metallic sequence', b: 'dub chords', acc: 'Beat and rumble' },
    words: [
      ['The bass comes in', 'A low rumble comes in'],
      ['The motif of this section is built on this move.', 'The move becomes a siren.'],
    ],
  },
  'Drum & Bass': {
    bar: dnb,
    knobs: { swing: 0, kick: 105, snare: 105, hats: 85, dist: 0, filt: 0, crush: 0, echo: 110, verb: 125 },
    think: 8,
    loops: { dark: ['Am', 'F', 'Dm', 'Em'], even: ['F', 'Em', 'Am', 'G'], bright: ['F', 'G', 'C', 'Am'] },
    roles: { w: 'bells', b: 'wide chords', acc: 'Breakbeat and bass' },
    words: [
      ['muffled kick', 'muffled breakbeat'],
      ['The kick is gone', 'The drums are gone'],
    ],
  },
  Synthwave: {
    bar: synthwave,
    knobs: { swing: 0, kick: 120, snare: 85, hats: 95, dist: 0, filt: 0, crush: 0, echo: 95, verb: 100 },
    vol: 1.14,
    think: 5,
    loops: { dark: ['Am', 'F', 'Dm', 'Em'], even: ['Am', 'F', 'C', 'G'], bright: ['F', 'G', 'Am', 'C'] },
    roles: { w: 'arpeggio', b: 'brass melody', acc: 'Drums and bass' },
    words: [['The kick is gone', 'The drums are gone']],
  },
  Ambient: {
    bar: ambient,
    calm: true,
    knobs: { swing: 0, kick: 75, snare: 40, hats: 40, dist: 0, filt: 0, crush: 0, echo: 65, verb: 135 },
    think: 5,
    loops: { dark: ['Am', 'F', 'Dm', 'Am'], even: ['F', 'C', 'Am', 'G'], bright: ['C', 'F', 'C', 'G'] },
    roles: { w: 'bells', b: 'slow chords', acc: 'Pulse and waves' },
    words: [
      ['A muffled kick and hi-hats', 'A slow pulse and waves of noise'],
      ['Full beat.', 'The pulse is joined by a brush.'],
      ['The kick is gone', 'The pulse is gone'],
    ],
  },
  Club: {
    bar: club,
    knobs: { swing: 0, kick: 95, snare: 110, hats: 115, dist: 0, filt: 0, crush: 0, echo: 90, verb: 70 },
    think: 6,
    loops: { dark: ['Am', 'Dm', 'F', 'Em'], even: ['Am', 'F', 'Dm', 'G'], bright: ['F', 'C', 'G', 'Am'] },
    roles: { w: 'acid line', b: 'gated chords', acc: 'Beat and bass' },
  },
  Classical: {
    bar: classical,
    calm: true,
    real: true,
    knobs: { swing: 0, kick: 70, snare: 60, hats: 60, dist: 0, filt: 0, crush: 0, echo: 50, verb: 120 },
    think: 5,
    loops: { dark: ['Am', 'Dm', 'F', 'Em'], even: ['Am', 'F', 'C', 'G'], bright: ['F', 'G', 'C', 'Am'] },
    roles: { w: 'piano', b: 'cello', acc: 'Timpani, harp, double bass' },
    words: [
      ['A muffled kick and hi-hats', 'Quiet timpani and a harp'],
      ['The bass comes in', 'The double basses come in'],
      [
        'Full beat. Captures and checks open the filter.',
        'The whole orchestra. Captures and checks make it fuller.',
      ],
      ['The kick is gone, the noise builds up.', 'The timpani fall silent, the strings swell.'],
    ],
  },
};
