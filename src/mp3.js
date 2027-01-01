/* A worker: takes the finished track and gives back an MP3 with its tags.
   in: { left, right, rate, tags: { title, artist, album, year }, cover: PNG bytes }; out: { part } on the way, { file } */
import { Mp3Encoder } from '../vendor/lamejs/lamejs.js';

const KBPS = 256;
const utf16 = (s) => {
  const b = new Uint8Array(3 + s.length * 2);
  b.set([1, 0xff, 0xfe]);
  for (let i = 0; i < s.length; i++) b.set([s.charCodeAt(i) & 255, s.charCodeAt(i) >> 8], 3 + i * 2);
  return b;
};
const latin = (s) => [...s].map((c) => c.charCodeAt(0));
/* ID3 version 2.3, which every player reads */
function id3({ title, artist, album, year }, cover) {
  const frames = [
      ['TIT2', utf16(title)],
      ['TPE1', utf16(artist)],
      ['TALB', utf16(album)],
      ...(year ? [['TYER', Uint8Array.from([0, ...latin(year)])]] : []),
      ...(cover ? [['APIC', Uint8Array.from([0, ...latin('image/png'), 0, 3, 0, ...cover])]] : []),
    ],
    size = frames.reduce((n, [, d]) => n + 10 + d.length, 0),
    out = new Uint8Array(10 + size);
  /* the size of the whole tag goes by 7 bits in a byte */
  out.set([...latin('ID3'), 3, 0, 0, ...[21, 14, 7, 0].map((b) => (size >> b) & 127)]);
  let at = 10;
  for (const [id, d] of frames) {
    out.set([...latin(id), ...[24, 16, 8, 0].map((b) => (d.length >> b) & 255), 0, 0], at);
    out.set(d, at + 10);
    at += 10 + d.length;
  }
  return out;
}
onmessage = ({ data: { left, right, rate, tags, cover } }) => {
  const n = left.length,
    enc = new Mp3Encoder(2, rate, KBPS),
    parts = [id3(tags, cover)],
    STEP = 1152 * 100;
  /* the loudest sample goes just under the limit */
  let top = 1e-4;
  for (const d of [left, right]) for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(d[i]));
  const k = (0.89 * 32767) / top,
    cut = (d, a, b) => Int16Array.from(d.subarray(a, b), (x) => x * k);
  for (let i = 0; i < n; i += STEP) {
    parts.push(new Uint8Array(enc.encodeBuffer(cut(left, i, i + STEP), cut(right, i, i + STEP))));
    postMessage({ part: i / n });
  }
  parts.push(new Uint8Array(enc.flush()));
  postMessage({ file: new Blob(parts, { type: 'audio/mpeg' }) });
};
