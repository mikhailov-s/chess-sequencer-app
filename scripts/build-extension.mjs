/* Puts the Lichess extension together in dist/lichess-extension: its own files plus the music from src/.
   Chrome lets an extension run only code that lies inside it, so Strudel is copied in, and the audio
   worklet that Strudel carries as a data: URL becomes a file next to it */
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url),
  dist = new URL('dist/lichess-extension/', root),
  put = (from, to = from) => cp(new URL(from, root), new URL(to, dist), { recursive: true });

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await put('extension/', './');
for (const f of [
  'src/strudel.js',
  'src/genres.js',
  'vendor/chess.js',
  'vendor/strudel/',
  'licenses/chess.js-BSD-2-Clause.txt',
  'licenses/strudel-AGPL-3.0.txt',
  'icon-192.png',
  'icon-512.png',
  'licenses/fonts-OFL-1.1.txt',
  'orch/',
])
  await put(f);

/* the recordings of Classical */
await writeFile(
  new URL('orch/list.json', dist),
  JSON.stringify((await readdir(new URL('orch/', dist))).filter((f) => f.endsWith('.mp3'))),
);
/* the pictures and the fonts of the panel go into a script: a page of Lichess may not load files of the extension */
const b64 = async (f) => (await readFile(new URL(f, root))).toString('base64'),
  art = {};
for (const n of ['case', 'key', 'mark', 'pale', 'dark', 'small'])
  art[n] = `data:image/webp;base64,${await b64(`extension/art/${n}.webp`)}`;
art.font = await b64('fonts/golos-text-latin.woff2');
/* where the knobs stand in each genre */
const { KITS } = await import('../src/genres.js'),
  knobs = Object.fromEntries(Object.entries(KITS).map(([g, k]) => [g, k.knobs]));
await writeFile(
  new URL('art.js', dist),
  `globalThis.ART = ${JSON.stringify(art)};\nglobalThis.KNOBS = ${JSON.stringify(knobs)};\n`,
);
await rm(new URL('art/', dist), { recursive: true });

const lib = new URL('vendor/strudel/index.mjs', dist);
const writes = [];
let n = 0;
const code = (await readFile(lib, 'utf8')).replace(
  /"data:text\/javascript;base64,([A-Za-z0-9+/=]+)"/g,
  (_, b64) => {
    const name = `worklet-${++n}.js`;
    writes.push(writeFile(new URL(name, lib), Buffer.from(b64, 'base64')));
    return `new URL("${name}", import.meta.url).href`;
  },
);
if (n !== 1) throw Error(`Expected one worklet inside Strudel, found ${n}`);
await Promise.all([...writes, writeFile(lib, code)]);
console.log('Ready: dist/lichess-extension');
