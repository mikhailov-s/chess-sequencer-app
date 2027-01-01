/* The genres: the game as a track written in Strudel patterns (https://strudel.cc, AGPL-3.0-or-later).
   This file holds what they share: form, harmony, memory, the live game. How a bar sounds in each
   genre is in genres.js.
   One ply is one bar, one bar is one Strudel cycle. We do not use Strudel's own clock: every bar is asked
   for its events, so the player, the scrubber and the pictures work the same way as in the other styles. */
import { KITS } from './genres.js';

let L; /* the library, loaded when one of these genres is first chosen */

export const isStrudel = (gen) => Object.hasOwn(KITS, gen);
export const roles = (gen) => KITS[gen].roles;
export async function loadStrudel() {
  if (L) return;
  const lib = await import('../vendor/strudel/index.mjs');
  lib.miniAllStrings(); /* plain strings are mini notation */
  lib.registerSynthSounds();
  L = lib;
  return true;
}

/* ---------- sound: Strudel plays into our mixer ---------- */
let ctx;
export async function plug(A, out) {
  if (ctx !== A) {
    L.setAudioContext(A);
    L.setSuperdoughAudioController(undefined);
    const to = L.getSuperdoughAudioController().output.destinationGain;
    to.disconnect();
    to.gain.value = 0.76;
    to.connect(out);
    await L.initAudio({ maxPolyphony: 96 });
    ctx = A;
  }
}
/* ---------- recorded instruments, for Classical ----------
   found: name -> [{ m: its note, b: the recording, on: where the sound begins, g: what evens its loudness }].
   Strudel gets them as sounds of its own, so its effects, sends and the code work as with the others */
export const real = (gen) => !!KITS[gen]?.real;
const BOW = {
    violin: 0.07,
    cello: 0.06,
    contrabass: 0.04,
    flute: 0.04,
    horn: 0.05,
    piano: 0.002,
    harp: 0.002,
  },
  EVEN = { violin: 0.8, cello: 0.9, contrabass: 1.1, flute: 0.6, horn: 0.8, piano: 1.25, harp: 1 };
let band = false;
export function instruments(found) {
  if (band) return;
  band = true;
  for (const [id, all] of Object.entries(found)) {
    const name = id.replace('french-', ''),
      plucked = name === 'piano' || name === 'harp';
    L.registerSound(name, (t, v, ended) => {
      const A = L.getAudioContext(),
        m = typeof v.note === 'string' ? L.noteToMidi(v.note) : (v.note ?? 60),
        r = all.reduce((a, b) => (Math.abs(b.m - m) < Math.abs(a.m - m) ? b : a)),
        src = A.createBufferSource(),
        node = A.createGain(),
        rise = Math.min(v.attack ?? BOW[name], v.duration * 0.6),
        end = t + Math.max(rise, v.duration),
        fade = v.release ?? (plucked ? 0.5 : 0.18),
        top = r.g * EVEN[name];
      src.buffer = r.b;
      src.playbackRate.value = 2 ** ((m - r.m) / 12);
      node.gain.setValueAtTime(0, t);
      node.gain.linearRampToValueAtTime(top, t + rise);
      node.gain.setValueAtTime(top, end);
      node.gain.linearRampToValueAtTime(0, end + fade);
      src.connect(node);
      src.start(t, r.on);
      src.stop(end + fade);
      src.onended = () => {
        src.disconnect();
        node.disconnect();
        ended();
      };
      return { node, stop: (at) => src.stop(at) };
    });
  }
}
/* lines whose sound is also shown as a wave; Strudel taps it with its own analyser */
export const WAVE = ['bass', 'rumble', 'reese'];
const TAP = 'low end';
export const wave = () => L.getAnalyzerData('time', TAP);
export function hit(n, t, s16) {
  strike(n, t, s16, WAVE.includes(n.name)).catch(() => {});
}
function strike(n, t, s16, tap) {
  /* echoes stay on the grid at any tempo: three sixteenths */
  const val = n.val.delaytime ? { ...n.val, delaytime: 3 * s16 } : { ...n.val };
  if (tap) Object.assign(val, { analyze: TAP, fft: 8 });
  return L.superdough(val, t, n.len * s16, 1 / (16 * s16), n.s / 16);
}
/* the last stage before the speakers */
export function limiter(A) {
  const lim = A.createDynamicsCompressor(),
    g = A.createGain();
  lim.threshold.value = -10;
  lim.ratio.value = 12;
  lim.attack.value = 0.003;
  lim.release.value = 0.15;
  g.gain.value = 0.84;
  lim.connect(g).connect(A.destination);
  return lim;
}
/* The whole track as an AudioBuffer, faster than it plays. The notes are set beat by beat as the count reaches
   them: a note that waits costs almost as much as one that sounds. A browser that cannot stop on the way
   (Firefox) gets the track in pieces of four bars, each with the tail of its echoes, and they are added up.
   notes: { s, len, val }; s16: a sixteenth in seconds; secs: the length; tell(0..1) */
export async function render(notes, s16, secs, tell) {
  const RATE = 44100,
    STEP = 4,
    PIECE = OfflineAudioContext.prototype.suspend ? Infinity : 64,
    TAIL_S = 4,
    PAD = 0.05,
    size = Math.ceil((secs + PAD) * RATE),
    sum = new AudioBuffer({ length: size, numberOfChannels: 2, sampleRate: RATE }),
    /* the kick turns other lines down for a moment. Strudel does it with timers, which run late here,
       so the same curve is drawn in advance: orbit -> [{ t, to, back }] */
    dips = new Map();
  for (const n of [...notes].sort((a, b) => a.s - b.s)) {
    if (n.val.duckorbit == null) continue;
    for (const o of [n.val.duckorbit].flat().flatMap((x) => String(x).split(':'))) {
      if (!dips.has(o)) dips.set(o, []);
      dips.get(o).push({
        t: n.s * s16,
        to: Math.max(0.01, 1 - Math.sqrt(n.val.duckdepth ?? 1)),
        back: Math.max(0.002, n.val.duckattack ?? 0.1),
      });
    }
  }
  const last = notes.reduce((m, n) => Math.max(m, n.s), 0);
  let failed;
  try {
    /* the live sound ends first. Strudel keeps its used parts for the next note, and those of the last live
       notes come back a moment later: they belong to another context and must not get into the track */
    L.setAudioContext(new OfflineAudioContext(2, 1, RATE));
    await new Promise((ok) => setTimeout(ok, 400));
    for (let from = 0; from <= last; from += PIECE) {
      const upto = Math.min(last + 1, from + PIECE);
      const list = notes.filter((n) => n.s >= from && n.s < upto);
      if (!list.length) continue;
      const t0 = from * s16,
        end = Math.min(secs, Math.max(...list.map((n) => (n.s + n.len) * s16)) + TAIL_S),
        c = new OfflineAudioContext(2, Math.ceil((end - t0 + PAD) * RATE), RATE),
        halls = [];
      c.createConvolver = () => {
        const h = OfflineAudioContext.prototype.createConvolver.call(c);
        halls.push(h);
        return h;
      };
      L.setAudioContext(c);
      L.setSuperdoughAudioController(undefined);
      const desk = L.getSuperdoughAudioController();
      desk.output.destinationGain.gain.value = 0.76;
      desk.duck = () => {};
      await L.initAudio({ maxPolyphony: 1e5 });
      for (const [o, all] of dips) {
        const g = desk.getOrbit(+o, [0, 1]).output.gain,
          near = all.filter((d) => d.t >= t0 - 1 && d.t < end);
        near.forEach((d, i) => {
          const t = d.t - t0 + PAD,
            next = near[i + 1] && near[i + 1].t - t0 + PAD - 0.01,
            level = (x) => (x >= t + d.back ? 1 : d.to ** (1 - (x - t) / d.back));
          if (t < 0.01) {
            /* it began in the piece before: what is left of the way back */
            if (t + d.back <= 0) return;
            g.setValueAtTime(t >= 0 ? d.to : level(0), Math.max(0, t));
          } else {
            if (!i) g.setValueAtTime(1, t - 0.01);
            g.exponentialRampToValueAtTime(d.to, t);
          }
          if (next > t && next < t + d.back) g.exponentialRampToValueAtTime(level(next), next);
          else {
            g.exponentialRampToValueAtTime(1, t + d.back);
            if (next > t) g.setValueAtTime(1, next);
          }
        });
      }
      const set = async (a, b) => {
        for (const n of list) if (n.s >= a && n.s < b) await strike(n, n.s * s16 - t0 + PAD, s16);
        /* a reverb is ready a moment after it is asked for */
        while (halls.some((h) => !h.buffer)) await new Promise((ok) => setTimeout(ok, 5));
        tell?.((Math.min(b, upto) / (last + 1)) * 0.95);
      };
      if (PIECE < Infinity) await set(from, upto);
      else {
        /* half a beat ahead, as in live play */
        await set(0, STEP * 1.5);
        for (let b = STEP; b < upto; b += STEP)
          c.suspend(b * s16)
            .then(() => set(b + STEP / 2, b + STEP * 1.5))
            .catch((e) => (failed ??= e))
            .then(() => c.resume());
      }
      const r = await c.startRendering(),
        shift = Math.round(t0 * RATE);
      if (failed) throw failed;
      for (let k = 0; k < 2; k++) {
        const to = sum.getChannelData(k),
          d = r.getChannelData(k);
        for (let i = 0, m = Math.min(d.length, size - shift); i < m; i++) to[shift + i] += d[i];
      }
    }
  } finally {
    /* the live sound connects again before the next note */
    ctx = null;
  }
  const c = new OfflineAudioContext(2, size, RATE),
    src = c.createBufferSource(),
    vol = c.createGain();
  vol.gain.value = 0.8;
  src.buffer = sum;
  src.connect(vol).connect(limiter(c));
  src.start();
  return c.startRendering();
}

/* ---------- form: where the beat enters, breaks and drops ----------
   layers: m muffled kick, k kick, h off-beat hats, H sixteenth hats, c clap, b bass, r ride, P break pad */
/* how much happens on the board in one move. Only what the board itself shows: nothing in the music
   knows who stands better or whether a move was good */
const WEIGHT = { p: 0.1, n: 0.3, b: 0.3, r: 0.5, q: 0.7 },
  event = (p) =>
    (p.mate ? 2 : 0) + (p.promo ? 0.7 : 0) + (WEIGHT[p.cap] || 0) + (p.chk ? 0.3 : 0) + (p.castle ? 0.15 : 0);
function plan(ply) {
  const n = ply.length,
    /* a capture that opens a series of exchanges weighs more than a single one */
    score = ply.map(
      (p, i) => event(p) + 0.1 * (p.cap ? ply.slice(i + 1, i + 5).filter((q) => q.cap).length : 0),
    ),
    drops = [];
  /* the most eventful moments become drops, far enough from each other */
  [...score.keys()]
    .filter((i) => i >= 12)
    .sort((a, b) => score[b] - score[a])
    .forEach((i) => {
      if (drops.length < 3 && score[i] > 0.25 && drops.every((d) => Math.abs(d - i) >= 16)) drops.push(i);
    });
  drops.sort((a, b) => a - b);
  const F = [[1, 'Intro', 'A muffled kick and hi-hats, the players trade their first phrases.', 'mh']];
  if (n > 8) F.push([5, 'Build-up', 'The opening. The bass comes in, the pieces take the field.', 'khb']);
  drops.forEach((d, j) => {
    const from = drops[j - 1] ?? 4;
    if (d - from > 12)
      F.push([from + 7, 'Middlegame', 'Full beat. Captures and checks open the filter.', 'khHbc']);
    F.push([d - 2, 'Break', 'The kick is gone, the noise builds up.', 'P']);
    F.push([
      d + 1,
      ply[d].mate ? 'Checkmate' : 'Drop',
      `${ply[d].san}. The motif of this section is built on this move.`,
      'khHbcr',
    ]);
  });
  return F;
}
/* the descriptions name the sounds of Club; the other genres put their own words in */
const told = (F, words = []) => {
  for (const f of F) for (const [a, b] of words) f[2] = f[2].replace(a, b);
  return F;
};

/* ---------- harmony ----------
   One chord at a time, two bars each, and everything that has a pitch takes its notes from it.
   All chords come from A minor / C major, so a change of the loop never brings a foreign note.
   sym: Strudel chord symbol; dub: a deeper one for Techno; root: bass note; tones: for the strong steps and long notes;
   soft: safe neighbours for the steps between them */
const CHORD = {
    Am: { sym: 'Am7', dub: 'Am9', root: 33, tones: [9, 0, 4], soft: [9, 0, 2, 4, 7] },
    Dm: { sym: 'Dm7', dub: 'Dm9', root: 38, tones: [2, 5, 9], soft: [2, 5, 7, 9, 0] },
    Em: { sym: 'Em7', dub: 'Em7', root: 28, tones: [4, 7, 11], soft: [4, 7, 9, 11, 2] },
    F: { sym: 'F^7', dub: 'F^9', root: 29, tones: [9, 0, 4], soft: [9, 0, 2, 4, 7] },
    C: { sym: 'C6', dub: 'C^9', root: 36, tones: [0, 4, 7], soft: [0, 2, 4, 7, 9] },
    G: { sym: 'G', dub: 'G', root: 31, tones: [7, 11, 2], soft: [7, 9, 11, 2, 4] },
  },
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  /* the note of a set that is nearest to a height */
  near = (set, h) => {
    for (let d = 0; ; d++)
      for (const m of [Math.round(h) - d, Math.round(h) + d]) if (set.includes(m % 12)) return m;
  },
  /* a full chord; Strudel picks the inversion closest to the anchor, so the voices hardly move */
  voiced = (sym, top) =>
    L.chord(L.pure(sym))
      .anchor(top)
      .voicing()
      .queryArc(0, 1)
      .map((h) => L.noteToMidi(h.value.note));
/* the squares of a move as heights, seen from the mover's side; long moves climb higher */
const steps = (p) => p.path.map(([x, y]) => (x + 2 * (p.color === 'w' ? y : 7 - y)) % 11);

/* ---------- the code of a pattern ----------
   Patterns are written through this recorder: it passes every call to Strudel and keeps it, so the
   code on the screen is the code that plays. Numbers are rounded before they are used, not after */
const PAT = Symbol(),
  CODE = Symbol(),
  tidy = (a) => (typeof a === 'number' ? +a.toPrecision(3) : a),
  record = (pat, code) =>
    new Proxy(
      {},
      {
        get: (_, k) =>
          k === PAT
            ? pat
            : k === CODE
              ? code
              : (...args) => {
                  const a = args.map(tidy);
                  return record(pat[k](...a), [...code, [k, ...a]]);
                },
      },
    ),
  s = (x) => record(L.s(x), [['s', x]]),
  /* note numbers become names: 57 -> a3 */
  SCALE = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'],
  note = (x) => {
    const n = String(x).replace(/(?<![\d.@!*/])\d+/g, (m) => SCALE[m % 12] + (Math.floor(m / 12) - 1));
    return record(L.note(n), [['note', n]]);
  };
/* whose line it is; everything not named here is the beat and the bass */
const ROW = {
  white: 'w',
  black: 'b',
  stab: 'b',
  pad: 'stage',
  riser: 'stage',
  crash: 'stage',
  capture: 'stage',
  check: 'stage',
  run: 'stage',
  final: 'stage',
};

/* ---------- the knobs of the beat ----------
   swing: how late every second sixteenth is, 0 to 60 % of a step; the others are loudness. Each genre
   has its own places for them (KITS.knobs), where it sounds as written.
   What the knobs change is added to the patterns, so it stands in the code too */
let swing = 0,
  level = {}; /* against the genre as written, 1 is no change */
export const preset = (gen) => KITS[gen]?.knobs;
export function beat(at, gen) {
  const own = preset(gen);
  swing = own ? at.swing : 0;
  level = {};
  for (const k of ['kick', 'snare', 'hats']) level[k] = own ? +(at[k] / own[k]).toFixed(2) : 1;
  if (own) effects(at, own);
}
/* ---------- the knobs of the effects ----------
   dist: distortion, 0 to 100 %; filt: one filter over the whole mix, -100 to 0 cuts the highs, 0 to 100
   the lows; crush: a cheap old sampler, fewer steps of loudness and of time, 0 to 100 %; echo and verb: against the genre as
   written, on the lines that have an echo or a reverb. They act on the values of a note (dressed()) and
   in the same way on its code (dressedCode()) */
let fx = { dist: 0, filt: 0, crush: 0, echo: 1, verb: 1 },
  filtered = false; /* the filter stays in place once it was used, so it has to be told to open again */
const LEADS = ['white', 'black', 'stab', 'tune', 'solo'],
  LOWS = ['bass', 'rumble', 'reese'],
  two = (v) => +v.toFixed(2);
function effects(at, own) {
  fx = {
    dist: at.dist / 100,
    filt: at.filt / 100,
    crush: at.crush / 100,
    echo: at.echo / own.echo,
    verb: at.verb / own.verb,
  };
  if (fx.filt) filtered = true;
}
/* what the knobs add to a line, as Strudel's own settings */
function extra(name) {
  const out = {},
    { dist, filt, crush } = fx;
  if (crush && (LEADS.includes(name) || PART[name] === 'snare')) {
    out.coarse = Math.round(1 + 11 * crush);
    out.crush = two(8 - 5 * crush);
  }
  /* louder as it gets dirtier, so the level goes down with it */
  if (dist && (LEADS.includes(name) || LOWS.includes(name))) {
    out.distort = two(0.8 + (LOWS.includes(name) ? 2.2 : 3.7) * dist);
    out.distortvol = two(1 / (1.4 + (LOWS.includes(name) ? 2.2 : 3.6) * dist));
  }
  if (filt) out.djf = +(filt < 0 ? 0.45 + 0.285 * filt : 0.61 + 0.22 * filt).toFixed(3);
  return out;
}
const send = (v, k) => two(Math.min(0.95, v * k));
function dressed(name, val) {
  const v = { ...val, ...extra(name) };
  if (filtered) v.djf ??= 0.5;
  if (v.delay) {
    v.delay = send(v.delay, fx.echo);
    v.delayfeedback = send(v.delayfeedback ?? 0.5, fx.echo > 1 ? 0.75 + 0.25 * fx.echo : 1);
  }
  if (v.room) v.room = send(v.room, fx.verb);
  return v;
}
function dressedCode(name, code) {
  const { distortvol, distort, ...rest } = extra(name),
    out = code.map(([k, ...a]) => {
      if (k === 'delay') return [k, send(a[0], fx.echo)];
      if (k === 'delayfeedback' && fx.echo > 1) return [k, send(a[0], 0.75 + 0.25 * fx.echo)];
      return k === 'room' ? [k, send(a[0], fx.verb)] : [k, ...a];
    });
  if (distort) rest.distort = `${distort}:${distortvol}`;
  return [...out, ...Object.entries(rest)];
}

const PART = {
    kick: 'kick',
    timpani: 'kick',
    ...Object.fromEntries(['snare', 'body', 'clap', 'ghosts', 'roll', 'staccato'].map((n) => [n, 'snare'])),
    ...Object.fromEntries(['hats', 'shaker', 'ride', 'tick', 'waves', 'harp'].map((n) => [n, 'hats'])),
  },
  /* one blow or one long sound: nothing to swing */
  LONG = ['pad', 'riser', 'waves', 'crash', 'capture', 'solo', 'run', 'final'];
function turned(name, q) {
  const v = level[PART[name]] ?? 1;
  if (swing && swings(name, q[CODE])) q = q.swingBy(swing / 100, 8);
  return v === 1 ? q : q.postgain(v);
}
const swings = (name, code) => !LONG.includes(name) && !code.some(([k]) => k === 'slow'),
  odd = (s) => Math.floor(s + 1e-6) % 2 === 1;
/* the same for notes already written: asking Strudel for a whole game again takes too long while it
   plays, and the result is the same */
export function retune(notes) {
  for (const n of notes) {
    const v = level[PART[n.name]] ?? 1;
    if (n.swings && odd(n.s)) n.s += (swing - n.swung) / 100;
    n.swung = swing;
    n.v = Math.min(1, n.loud * v);
    n.raw = { ...n.raw, postgain: v };
    n.val = dressed(n.name, n.raw);
  }
}

/* ---------- one bar ---------- */
function bar(x, c) {
  const { p, mix, next, view, heat, since, hook } = c,
    on = (k) => mix.includes(k),
    H = CHORD[c.chord],
    last = next !== mix /* the bar before a change */,
    out = [],
    add = (names, ...q) =>
      names.split(' ').forEach((name, i) => {
        const t = turned(name, q[i]);
        out.push({
          name,
          row: name === 'tune' ? hook.color : name === 'solo' ? p.color : ROW[name] || 'acc',
          pat: t[PAT],
          code: dressedCode(name, t[CODE]),
        });
      });

  /* the voices run all the time, the mover's a little in front. Tension comes from the filters:
     they open slowly, over sixteen bars, and all the way through a break */
  const rise = clamp(since / Math.max(1, c.span - 1)),
    wave = 0.5 - 0.5 * Math.cos((Math.PI * x) / 8),
    voice = (side) => {
      const front = p?.color === side;
      return {
        front,
        v: (front ? 0.82 : 0.574) * (view !== 'a' && view !== side ? (c.far ?? 0.5) : 1),
        open: clamp(0.2 + 0.3 * heat + (on('P') ? 0.5 * rise : 0.25 * wave), 0.05, 1),
      };
    };
  /* after a drop its own move sings on top, two bars at a time: a question that climbs, an answer
     that comes to rest on the chord */
  const tune = () => {
    const S = steps(hook),
      h = (d) => 69 + 1.3 * d,
      a = [
        near(H.tones, h(S[0])),
        near(H.soft, h((S[0] + S[S.length - 1]) / 2)),
        near(H.tones, h(S[S.length - 1])),
        near(H.tones, h(x % 4 === 3 ? S[0] - 2 : S[0] + 2)),
      ];
    return note(x % 2 ? `[${a[2]}@3 ${a[1]}@3 ${a[3]}@2]` : `[${a[0]}@3 ${a[1]}@3 ${a[2]}@2]`);
  };
  KITS[c.gen].bar({
    ...c,
    s,
    note,
    x,
    on,
    add,
    H,
    last,
    rise,
    voice,
    tune,
    near,
    voiced,
    /* the last beat before a drop is empty */
    hole: on('P') && last ? 12 : 16,
  });

  /* what happened on the board; in a live game it may happen in the middle of a bar */
  if (since === 0 && on('r'))
    add(
      'crash',
      KITS[c.gen].calm
        ? s('white').attack(0.5).decay(2.4).sustain(0).hpf(3000).gain(0.28).room(0.8).orbit(6)
        : s('white').decay(1.7).sustain(0).hpf(3500).gain(0.9).room(0.5).orbit(6),
    );
  if (p?.cap && !KITS[c.gen].real) {
    const w = { p: 1, n: 3, b: 3, r: 5, q: 9 }[p.cap];
    add(
      'capture',
      note(H.root - (w > 4 && H.root > 33 ? 12 : 0))
        .s('sbd')
        .decay(0.5)
        .penv(14)
        .gain(0.35 + 0.05 * w)
        .room(0.4)
        .orbit(6),
    );
  }
  if (p?.chk && !p.mate && !KITS[c.gen].real)
    add(
      'check',
      note(`[${near(H.tones, 81)} ${near(H.tones, 85)}]*2`)
        .s('square')
        .decay(0.07)
        .sustain(0)
        .gain(0.14)
        .delay(0.5)
        .delayfeedback(0.5)
        .orbit(5),
    );
  return out;
}
/* the code of a bar, and the code it would have had without its move: the difference is the move */
export const codeOf = ({ x, c, was }) => ({ chord: c.chord, lines: bar(x, c), was: was && bar(x, was) });
/* the notes of the same bar, for the pictures between the lines */
export const notesOf = ({ x, c }) => read(x, c);
const NOW = ['crash', 'capture', 'check', 'solo', 'run'];

/* the notes of one bar */
function read(x, c) {
  const out = [],
    vol = KITS[c.gen].vol;
  for (const { name, row, pat, code } of bar(x, c))
    for (const h of pat.queryArc(x, x + 1)) {
      if (!h.hasOnset()) continue;
      const val = { ...h.value },
        now = NOW.includes(name);
      if (typeof val.note === 'string') val.note = L.noteToMidi(val.note);
      if (vol) val.gain = (val.gain ?? 0.8) * vol;
      const m = val.note != null ? +val.note : { sbd: 36, white: val.hcutoff ? 80 : 56 }[val.s] || 57;
      const loud = (val.gain ?? 0.8) * (val.s === 'sbd' ? 1 : 0.62);
      out.push({
        name,
        row,
        now,
        s: +h.whole.begin * 16,
        len: Math.max(0.5, +h.duration * 16),
        m,
        v: Math.min(1, loud * (val.postgain ?? 1)),
        loud,
        swings: swings(name, code),
        swung: swing,
        raw: val,
        val: dressed(name, val),
      });
    }
  return out;
}
/* a move that has already sounded: who moved stays known, what happened does not sound again */
const spent = (p) => ({ ...p, cap: null, chk: false, castle: false, promo: null, old: true });
/* a bar as it would be without its move: the memory and the tension from before it */
const before = (c, m, q, heat) => ({
  ...c,
  ...(c.fig && { fig: m.fig }),
  ...(c.land != null && { land: m.land }),
  line: m.line,
  p: q ? spent(q) : null,
  heat,
});
/* three rounds of four chords: one for the breaks, one for the drops, and between them the first two take
   turns every sixteen bars. The round changes only where it ends or where a new section starts */
function rounds(LOOP) {
  let loop = LOOP.even;
  return (x, mix, fresh) => {
    if (x % 8 === 0 || fresh)
      loop = mix.includes('r') ? LOOP.bright : mix === 'P' || (x >> 4) % 2 ? LOOP.dark : LOOP.even;
    return loop[(x >> 1) % 4];
  };
}
/* tension: captures, checks and the like; it fades over a few bars. The floor rises slowly with the game */
const warm = (heat, p, mix, n) =>
  heat +
  (clamp(Math.min(0.2, n / 300) + (p.cap ? 0.25 : 0) + event(p) + (mix.includes('r') ? 0.3 : 0)) - heat) *
    0.4;
/* what stays from bar to bar. The loop of White has five notes: the first is the root, every move of
   White rewrites one of the others. So the music changes one note at a time and stays recognisable */
function memory() {
  let slot = 0,
    turn = 0;
  return {
    fig: null,
    land: null,
    line: null,
    learn(p) {
      const S = steps(p),
        end = S[S.length - 1];
      if (p.color === 'b') {
        this.land = end;
        /* the same for a melody of four notes, where a genre gives Black one */
        this.line = this.line
          ? this.line.map((h, j) => (j === turn ? end : h))
          : [S[0], end, S[0] + 2, end - 2];
        turn = (turn + 1) % 4;
      } else if (!this.fig) this.fig = { at: [0, S[0], end, S[0] + 2, end + 2], fresh: 2 };
      else {
        slot = (slot % 4) + 1;
        this.fig = { at: this.fig.at.map((h, j) => (j === slot ? end : h)), fresh: slot };
      }
    },
  };
}
/* the gate of Black's chords: chance, but always the same for the same game and section */
function gateOf(text, n) {
  let z = 7 + n;
  for (const c of text) z = (Math.imul(z, 31) + c.charCodeAt(0)) | 0;
  return Array.from({ length: 16 }, () => {
    z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x9e3779b9) | 0;
    return ((z ^ (z >>> 13)) >>> 0) / 2 ** 32;
  });
}

/* ---------- a live game: nothing is known in advance, every bar is written when it starts ----------
   A move that comes in the middle of a bar rewrites the rest of that bar.
   A long think becomes a break, and the move that ends it becomes the drop */
const CALM = 'mhb';
export function improvise(view, past, gen) {
  const K = KITS[gen],
    chord = rounds(K.loops);
  let mem,
    n,
    text,
    heat = 0,
    mix = 'mh',
    from = 0 /* the bar where the section started */,
    moved = null /* the bar of the last move */,
    drop = -99,
    ended = null,
    win = null,
    hook = null,
    p = null,
    gate,
    ch,
    chBar = -1,
    late = [] /* what a move has started and the end of its bar cuts off */,
    /* how things were before the last move: its marks in the code stay until the next one */
    prior = null;
  const recall = (ply) => {
    mem = memory();
    prior = null;
    n = 0;
    text = '';
    p = null;
    for (const q of ply) add(q);
    gate = gateOf(text, n);
  };
  const add = (q) => {
    mem.learn(q);
    n++;
    text += q.san;
    p = q;
  };
  /* q: the move that lands now; wait: the player is thinking */
  const section = (x, q, wait, mid) => {
    const strong = q && event(q) >= 0.5,
      base = n < 5 ? 'mh' : n < 13 ? 'khb' : heat > 0.5 ? 'khHbc' : 'khbc';
    if (ended != null) return ['khHbcr', 'khHbcr', 'khb', 'mh', ''][Math.min(4, x - ended)];
    if (q && (mix === 'P' || (strong && n > 12 && x - drop >= 24))) return 'khHbcr';
    if (mix.includes('r') && x - from < 16) return mix;
    if (mix === 'P') return x - from < 8 ? 'P' : CALM;
    if (!q && wait) {
      if (mix === CALM) return CALM;
      if (n > 8 && x - moved >= K.think && x - drop >= 24) return 'P';
    }
    return mid ? mix : base;
  };
  recall(past);
  return {
    recall,
    /* x: bar, at: the step in it, over: the last move of the game,
       res: who won ('w', 'b', '' for a draw) when it did not end by a move on the board */
    bar(x, at, q, { wait, over, res }) {
      moved ??= x;
      const old = [{ fig: mem.fig, land: mem.land, line: mem.line }, p, heat];
      if (q) {
        prior = old;
        add(q);
        heat = warm(heat, q, mix, n);
        moved = x;
      } else heat *= 0.97;
      if (over && ended == null) {
        ended = x;
        win = p?.mate ? p.color : (res ?? null);
      }
      const was = mix;
      mix = section(x, q, wait, at > 0);
      const fresh = mix !== was;
      if (fresh) {
        from = x;
        gate = gateOf(text, n);
        if (mix.includes('r')) {
          drop = x;
          hook = q || p;
        }
      }
      if (chBar !== x) {
        ch = ended != null && x - ended > 2 ? 'Am' : chord(x, mix, false);
        chBar = x;
      }
      const tail = ended != null && x > ended;
      const c = {
          gen,
          fig: tail && win === 'b' ? null : mem.fig,
          land: tail && win === 'w' ? null : mem.land,
          line: mem.line,
          gate,
          chord: ch,
          p: q || (p && spent(p)),
          mix,
          next: mix,
          view,
          far: 0.8,
          heat,
          since: fresh ? 0 : Math.max(1, x - from),
          span: mix === 'P' ? 8 : 16,
          hook,
        },
        by = new Map(),
        put = (t) => {
          const k = Math.floor(t.s + 1e-6);
          (by.get(k) || by.set(k, []).get(k)).push(t);
        };
      by.ctx = { x, c, was: prior && before(c, ...prior) };
      for (const t of read(x, c)) {
        /* in the middle of a bar only what is still ahead can sound; the blow of the move sounds at once */
        if (t.now) t.s += at;
        else if (t.s < x * 16 + at - 1e-6) continue;
        put(t);
      }
      for (const t of late) if (t.s >= x * 16 + at) put(t);
      late = [...by.values()].flat().filter((t) => t.now && t.s >= x * 16 + 16);
      return by;
    },
  };
}
/* bars from the last move to silence */
export const OUTRO = 5;

/* ---------- the whole track ---------- */
const TAIL = 8;
/* the library did not load: the page still works, without music */
const silence = (ply) => {
  const seg = ply.map((_, i) => ({ s: i * 16, d: 16, tempo: 1, ply: i + 1 }));
  return { d: seg.map((x) => x.d), seg, by: new Map(), notes: [], ctx: [], total: ply.length * 16, form: [] };
};
/* res: who won ('w', 'b'), when the sources say so */
export function compose(ply, view, gen, res) {
  if (!L) return silence(ply);
  const F = told(plan(ply), KITS[gen].words),
    n = ply.length,
    notes = [],
    seg = [],
    at = (i) => F.filter((f) => f[0] <= i + 1).pop();
  let heat = 0,
    hook = null;
  const chord = rounds(KITS[gen].loops),
    ctx = [],
    take = (x, c, was) => {
      notes.push(...read(x, c));
      ctx.push({ x, c, was: was && before(c, ...was) });
    },
    mem = memory(),
    text = ply.map((p) => p.san).join(''),
    gates = F.map((f) => gateOf(text, f[0]));
  ply.forEach((p, i) => {
    const f = at(i),
      since = i + 1 - f[0],
      nx = F[F.indexOf(f) + 1];
    const old = [{ fig: mem.fig, land: mem.land, line: mem.line }, ply[i - 1], heat];
    heat = warm(heat, p, f[3], i + 1);
    if (f[3].includes('r') && since === 0) hook = p;
    mem.learn(p);
    take(
      i,
      {
        gen,
        fig: mem.fig,
        land: mem.land,
        line: mem.line,
        gate: gates[F.indexOf(f)],
        chord: chord(i, f[3], since === 0 && i % 2 === 0),
        p,
        mix: f[3],
        next: i + 1 < n ? at(i + 1)[3] : 'tail',
        view,
        heat,
        since,
        span: (nx ? nx[0] : n + 1) - f[0],
        hook,
      },
      old,
    );
    seg.push({ s: i * 16, d: 16, tempo: 1, ply: i + 1 });
  });
  /* outro: the winner's last move loops while the layers leave one by one */
  const end = ply[n - 1],
    winner = end.mate ? end.color : res || (view === 'a' ? end.color : view),
    motif = [...ply].reverse().find((p) => p.color === winner) || end;
  ['khbc', 'khbc', 'khb', 'khb', 'kh', 'kh', 'm', ''].forEach((mix, j, all) =>
    take(n + j, {
      gen,
      line: mem.line,
      fig: winner === 'w' ? mem.fig : null,
      land: winner === 'b' ? mem.land : null,
      gate: gates[F.length - 1],
      chord: j > 5 ? 'Am' : chord(n + j, mix),
      p: spent(motif),
      mix,
      next: j < TAIL - 1 ? all[j] : '',
      view: 'a',
      heat: 0.4 * (1 - j / TAIL),
      since: 1,
      span: TAIL,
    }),
  );
  seg[n - 1].d += TAIL * 16;
  notes.sort((a, b) => a.s - b.s);
  const by = new Map();
  for (const t of notes) {
    const k = Math.floor(t.s + 1e-6);
    (by.get(k) || by.set(k, []).get(k)).push(t);
  }
  return { d: seg.map((x) => x.d), seg, by, notes, ctx, total: (n + TAIL) * 16, form: F };
}
