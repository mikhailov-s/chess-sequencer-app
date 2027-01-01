/* The code of the bar that plays, for the genres made with Strudel. The lines come from the recorder
   in strudel.js, so this is what sounds. A mark is what the move has changed: the same bar is written
   once more without the move, and the two are compared */
const FIRST = [
    'white',
    'bass',
    'rumble',
    'reese',
    'black',
    'sub',
    'tune',
    'solo',
    'stab',
    'kick',
    'timpani',
    'snare',
    'body',
    'clap',
  ],
  rank = (l) => FIRST.indexOf(l.name) + 1 || 99,
  esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]),
  /* lines with a picture under them, named as in the Strudel editor */
  PICTURE = {
    white: '_pianoroll',
    black: '_pianoroll',
    stab: '_pianoroll',
    solo: '_pianoroll',
    tune: '_pianoroll',
    bass: '_scope',
    rumble: '_scope',
    reese: '_scope',
  },
  /* methods that hold notes or rhythm; the others are knobs */
  TEXT = ['note', 's', 'struct'];

/* what stands on every step: "a3!3 c4" -> a3 a3 a3 c4 */
const spread = (text) =>
  String(text)
    .split(' ')
    .flatMap((t) => {
      const [, v, n] = /^(.*?)(?:!(\d+))?$/.exec(t);
      return Array(+(n || 1)).fill(v);
    });
function words(text, was) {
  if (was == null) return esc(text);
  const old = spread(was);
  let i = 0;
  return String(text)
    .split(' ')
    .map((t) => {
      const now = spread(t),
        hit = now.some((v, j) => v !== old[i + j]);
      i += now.length;
      if (!hit) return esc(t);
      const [, open, v, close] = /^(\[*)(.*?)(\]*)$/.exec(t),
        tag = v[0] === '~' ? 'u' : 'mark';
      return `${open}<${tag}>${esc(v)}</${tag}>${close}`;
    })
    .join(' ');
}
const put = (a, html) => (typeof a === 'string' ? `"<q>${html}</q>"` : html);

function line(l, was, sync) {
  const old = was && Object.fromEntries(was.code.map(([k, ...a]) => [k, a]));
  return l.code
    .map(([k, ...args], i) => {
      const a = args.map((v, j) => {
        const show = k === 'delaytime' ? +sync.toFixed(3) : v;
        if (!old || String(old[k]?.[j]) === String(v)) return put(v, esc(show));
        return put(v, TEXT.includes(k) && old[k] ? words(v, old[k][j]) : `<u>${esc(show)}</u>`);
      });
      return `${i ? '.' : ''}${k}(${a.join(', ')})`;
    })
    .join('<wbr>');
}

/* now, last: codeOf() of this bar and of the one before; title: the move; sync: three sixteenths in seconds */
export function codeHtml(now, last, { title, sync, mute = '' }) {
  const had = last && new Set(last.lines.map((l) => l.name)),
    has = new Set(now.lines.map((l) => l.name)),
    /* a chord held for two bars is written in the first and still sounds in the second */
    held = (l) => l.code.some(([k]) => k === 'slow'),
    still = last ? last.lines.filter((l) => held(l) && !has.has(l.name)) : [],
    old = now.was && Object.fromEntries(now.was.map((l) => [l.name, l]));
  return (
    `<p>// ${esc(title)}, chord ${now.chord}</p>` +
    [...now.lines, ...still]
      .sort((a, b) => rank(a) - rank(b))
      .map(
        (l) =>
          `<p class="${l.row}${had && !had.has(l.name) && !held(l) ? ' new' : ''}${mute.includes(l.row[0]) ? ' gone' : ''}"><b>${l.name}:</b> ${line(l, has.has(l.name) ? old?.[l.name] : null, sync)}${PICTURE[l.name] ? `<wbr>.${PICTURE[l.name]}()<canvas data-n="${l.name}" aria-hidden="true"></canvas>` : ''}</p>`,
      )
      .join('') +
    (last ? last.lines.filter((l) => !has.has(l.name) && !held(l)) : [])
      .map((l) => `<p class="${l.row} gone"><b>${l.name}</b></p>`)
      .join('')
  );
}

/* ---------- pictures between the lines ----------
   Drawn here, not by Strudel: its own ones need its editor. The bar stands still and the playhead
   moves, so a note is above the same step as in the text */
export function roll(c, w, h, notes, color, at, run) {
  const u = w / 16,
    ms = notes.map((n) => n.m),
    lo = Math.min(...ms),
    hi = Math.max(...ms),
    span = Math.max(12, hi - lo),
    mid = (lo + hi) / 2,
    bar = Math.max(3, Math.min(5, (h - 6) / span));
  c.clearRect(0, 0, w, h);
  c.fillStyle = color;
  c.globalAlpha = 0.13;
  for (let q = 0; q <= 16; q += 4) c.fillRect(Math.min(w - 1, q * u), 0, 1, h);
  for (const n of notes) {
    const a = Math.max(0, n.s),
      b = Math.min(16, n.s + n.len);
    if (b <= a) continue;
    const on = run && at >= n.s && at < n.s + Math.max(1, n.len);
    c.globalAlpha = on ? 1 : 0.5;
    c.fillRect(
      a * u + 1,
      h / 2 - ((n.m - mid) / span) * (h - bar - 4) - bar / 2,
      Math.max(2, (b - a) * u - 2),
      bar,
    );
  }
  c.globalAlpha = 0.8;
  if (at >= 0 && at <= 16) c.fillRect(at * u, 0, 1.5, h);
  c.globalAlpha = 1;
}
/* the sound itself, held still by starting at a rising zero crossing */
export function scope(c, w, h, data, color) {
  const n = data ? data.length >> 1 : 0;
  let from = 0;
  while (from < n && !(data[from] <= 0 && data[from + 1] > 0)) from++;
  if (from >= n) from = 0;
  c.clearRect(0, 0, w, h);
  c.strokeStyle = color;
  c.lineWidth = 1.5;
  c.beginPath();
  if (!n) c.moveTo(0, h / 2);
  for (let i = 0; i < n; i += 4) {
    const y = h / 2 - Math.max(-1, Math.min(1, data[from + i] * 3)) * (h / 2 - 2);
    c[i ? 'lineTo' : 'moveTo']((i / n) * w, y);
  }
  if (!n) c.lineTo(w, h / 2);
  c.stroke();
}
