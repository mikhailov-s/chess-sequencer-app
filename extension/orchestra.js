/* The recordings for Classical, as src/strudel.js wants them: where each sound begins and how loud it is.
   orch/list.json is written by scripts/build-extension.mjs */
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 },
  midi = (n) => SEMI[n[0]] + (n[1] === 's' ? 1 : 0) + 12 * (+n.slice(-1) + 1);

export async function orchestra(A) {
  const found = {},
    files = await (await fetch('orch/list.json')).json();
  await Promise.all(
    files.map(async (file) => {
      const [, name, n] = /^(.+)-(\w+)\.mp3$/.exec(file),
        b = await A.decodeAudioData(await (await fetch(`orch/${file}`)).arrayBuffer()),
        d = b.getChannelData(0);
      let peak = 0,
        on = 0,
        sum = 0;
      for (const v of d) peak = Math.max(peak, Math.abs(v));
      while (on < d.length && Math.abs(d[on]) < peak * 0.04) on++;
      const end = Math.min(d.length, on + b.sampleRate);
      for (let i = on; i < end; i++) sum += d[i] * d[i];
      (found[name] ||= []).push({
        m: midi(n),
        b,
        on: Math.max(0, on / b.sampleRate - 0.005),
        g: Math.min(0.12 / Math.sqrt(sum / (end - on)), 1.4 / peak),
      });
    }),
  );
  return found;
}
