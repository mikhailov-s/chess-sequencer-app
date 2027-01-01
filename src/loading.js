/* The page opens as a whole: until the pictures of the device, the fonts, the pieces and the first frame of the app
   are here, #loading covers the scene. A plain script, apart from app.js, so that a failure there cannot leave it up.
   Sounds are not waited for. The class `loading` is put on <html> in index.html, its look is at the end of device.css */
{
  const root = document.documentElement,
    bar = document.querySelector('#loading i'),
    /* whatever happens, the scene is shown after this */
    LIMIT = 20000,
    /* when the fonts are late, the system's own take their place */
    FONTS = 6000,
    wait = (ms) => new Promise((ok) => setTimeout(ok, ms)),
    on = (el, type) => new Promise((ok) => el.addEventListener(type, ok, { once: true })),
    picture = (src) => {
      const im = new Image();
      im.src = src;
      return im.decode().catch(() => {});
    };
  /* every picture the style sheets name for this size of the window, the pressed keys too */
  const urls = new Set(),
    read = (rules, base) => {
      for (const r of rules) {
        if (r.media && !matchMedia(r.media.mediaText).matches) continue;
        if (r.style)
          for (const m of r.style.cssText.matchAll(/url\("?(?!data:)([^")]+)"?\)/g))
            urls.add(new URL(m[1], base).href);
        if (r.cssRules?.length) read(r.cssRules, base);
      }
    };
  const fonts = async () => {
    const sheet = document.getElementById('fonts');
    if (!sheet.sheet) await Promise.race([on(sheet, 'load'), on(sheet, 'error')]);
    await Promise.all(
      [
        "400 16px 'Golos Text'",
        "600 16px 'Golos Text'",
        "400 16px 'JetBrains Mono'",
        "700 16px 'JetBrains Mono'",
        '600 16px Handjet',
        '800 16px Unbounded',
      ].map((f) => document.fonts.load(f)),
    );
  };
  const app = on(window, 'scene').then(() =>
    Promise.all([...document.querySelectorAll('#board img')].map((im) => im.decode().catch(() => {}))),
  );
  if (root.classList.contains('loading')) {
    for (const s of document.styleSheets) if (s.href?.startsWith(location.origin)) read(s.cssRules, s.href);
    const all = [...[...urls].map(picture), Promise.race([fonts().catch(() => {}), wait(FONTS)]), app];
    let n = 0;
    for (const p of all) p.then(() => (bar.style.scale = `${++n / all.length} 1`));
    Promise.race([Promise.all(all), wait(LIMIT)])
      /* two frames: the first one draws the screens */
      .then(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))))
      .then(() => {
        root.classList.replace('loading', 'loaded');
        setTimeout(() => document.getElementById('loading').remove(), 600);
      });
  } else document.getElementById('loading').remove();
}
