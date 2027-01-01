/* Puts the Lichess extension together in dist/lichess-extension: its own files plus the music from src/.
   Chrome lets an extension run only code that lies inside it, so Strudel is copied in, and the audio
   worklet that Strudel carries as a data: URL becomes a file next to it */
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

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
  `/* Made by scripts/build-extension.mjs: the pictures (WebP) and the font (WOFF2) of the panel, and the places of the
   knobs in each genre. There is no code in the data: URLs */
globalThis.ART = ${JSON.stringify(art)};\nglobalThis.KNOBS = ${JSON.stringify(knobs)};\n`,
);
await rm(new URL('art/', dist), { recursive: true });

const lib = new URL('vendor/strudel/index.mjs', dist);
/* The Chrome Web Store forbids running code from text. Strudel can do it (its live editor and its "bytebeat"), we
   never ask for it, so these places only throw here */
const swap = (text, from, to) => {
  if (text.split(from).length !== 2) throw Error(`Expected this once inside Strudel: ${from}`);
  return text.replace(from, () => to);
};
let worklet,
  code = (await readFile(lib, 'utf8')).replace(
    /"data:text\/javascript;base64,([A-Za-z0-9+/=]+)"/g,
    (_, b64) => {
      if (worklet) throw Error('Expected one worklet inside Strudel');
      worklet = Buffer.from(b64, 'base64').toString();
      return 'new URL("worklet.js", import.meta.url).href';
    },
  );
if (!worklet) throw Error('No worklet inside Strudel');
const OFF = 'throw Error("Left out of the extension")';
code = swap(code, 'return Function(s)();', `${OFF};`);
code = swap(code, 'i = `data:text/javascript;base64,${btoa(r)}`;\n', `i = "";\n  ${OFF};\n`);
worklet = swap(worklet, 'return new Function(...ut,"t",`return 0,\n${r||0};`).bind(globalThis,..._t)', OFF);
await writeFile(new URL('worklet.js', lib), worklet);
await writeFile(
  lib,
  `/* @strudel/web 1.4.0, AGPL-3.0, https://codeberg.org/uzu/strudel
   Changed for this extension by scripts/build-extension.mjs: the audio worklet is a file beside this one, and the
   places that run code from text are switched off */\n${code}`,
);

/* the store wants manifest.json at the root of the archive */
const { version } = JSON.parse(await readFile(new URL('manifest.json', dist), 'utf8')),
  zip = fileURLToPath(new URL(`dist/chess-sequencer-for-lichess-${version}.zip`, root));
await rm(zip, { force: true });
execFileSync('zip', ['-qrX', zip, '.'], { cwd: fileURLToPath(dist) });
console.log(`Ready: dist/lichess-extension and ${zip}`);
