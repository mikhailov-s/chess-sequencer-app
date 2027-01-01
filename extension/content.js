/* Reads the moves of the game on the page and shows a small panel. It only looks: it never touches the
   board, never sends anything to Lichess and never shows anything about the position */
(() => {
  /* as the keys 1 to 6 of the site, with the tempo */
  const BPM = { Techno: 130, 'Drum & Bass': 172, Synthwave: 104, Club: 132, Classical: 96, Ambient: 80 },
    GENRES = Object.keys(BPM),
    /* the same knobs as on the site: BEAT in src/app.js */
    DIALS = {
      vol: ['Volume', 0, 100],
      bpm: ['Tempo', 60, 180],
      swing: ['Swing', 0, 60],
      kick: ['Kick', 0, 150],
      snare: ['Snare', 0, 150],
      hats: ['Hats', 0, 150],
      dist: ['Distort', 0, 100],
      filt: ['Filter', -100, 100],
      crush: ['Crush', 0, 100],
      echo: ['Echo', 0, 200],
      verb: ['Reverb', 0, 200],
    },
    SAN = /^(O-O(-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=?[QRBNK])?|[KQRBNP]?@[a-h][1-8])[+#]?$/,
    /* said over the device, only when something is wrong */
    SAY = {
      taken: 'The music plays in another tab. Press Play to have it here.',
      error: 'The sound did not start. Press Pause, then Play.',
      hidden: 'Turn on the move list in Lichess settings.',
      stale: 'The extension was updated. Reload this page.',
    },
    /* until Play is pressed for the first time: what the extension does with the page */
    HELLO =
      'Press Play to turn this game into music. For that Chess Sequencer reads the moves on this page. Nothing leaves your browser.';

  /* ---------- the game ---------- */
  let app, list, color, sent;
  const text = (el) => (el.firstChild?.nodeType === 3 ? el.firstChild.data.trim() : ''),
    index = (el) => /^\d+$/.test(text(el)),
    move = (el) => SAN.test(text(el));
  /* Lichess changes the names of its tags, so the list is found by what is in it: a number, then a move */
  const isList = (el) => {
    const i = [...el.children].findIndex(index),
      next = i < 0 ? null : el.children[i + 1];
    return !!next && (move(next) || (text(next) === '…' && !!el.children[i + 2] && move(el.children[i + 2])));
  };
  function look() {
    if (!app?.isConnected) {
      app = document.querySelector('.round__app');
      list = color = null;
      if (!app) return null;
      watch.disconnect();
      watch.observe(app, { childList: true, subtree: true, characterData: true });
    }
    if (!list?.isConnected || !isList(list)) list = [...app.querySelectorAll('*')].find(isList) || null;
    /* the board can be turned around in the middle of a game, the side of the music stays */
    color ||= app.querySelector('.orientation-black') ? 'b' : 'w';
    return {
      color,
      san: list ? [...list.children].map(text).filter((t) => SAN.test(t)) : [],
      over: !!app.querySelector('.result-wrap'),
    };
  }
  const watch = new MutationObserver((all) => {
    /* clocks tick many times a second; only the list and the result matter */
    if (list?.isConnected && !all.some((r) => list.contains(r.target) || r.target.contains(list))) return;
    send();
  });

  /* ---------- the player ---------- */
  /* a new genre turns the knobs to its own places */
  const own = (genre) => ({ genre, bpm: BPM[genre], ...KNOBS[genre] }),
    sound = () => Object.fromEntries(['genre', ...Object.keys(DIALS)].map((k) => [k, set[k]])),
    set = { on: false, vol: 60, small: false, seen: false, at: null, ...own('Club') };
  let port = null,
    joining = false,
    taken = false;
  function send() {
    const g = look();
    if (!g || !set.on || taken) return;
    if (list && trouble === SAY.hidden) say('');
    if (!port) {
      if (g.over) say('over');
      else join();
      return;
    }
    const key = JSON.stringify(g);
    if (key === sent) return;
    sent = key;
    port.postMessage({ game: g });
  }
  async function join() {
    if (joining) return;
    joining = true;
    try {
      if (!(await chrome.runtime.sendMessage('open'))) throw Error('player');
      if (!set.on) return;
      port = chrome.runtime.connect({ name: 'music' });
      sent = null;
      port.onMessage.addListener(({ state }) => {
        taken = state === 'taken';
        /* the music plays, but it cannot hear the game */
        say(state === 'playing' && !list && app?.querySelector('square.last-move') ? 'hidden' : state);
      });
      /* the player closes itself after a minute of silence; a game that goes on opens it again */
      port.onDisconnect.addListener(() => {
        port = null;
        if (chrome.runtime?.id) setTimeout(send, 500);
        else say('stale');
      });
      port.postMessage({ set: sound() });
      send();
    } catch {
      say(chrome.runtime?.id ? 'error' : 'stale');
    } finally {
      joining = false;
    }
  }
  function play() {
    set.on = set.seen = true;
    tip();
    taken = false;
    send();
    save();
  }
  function pause() {
    set.on = false;
    port?.postMessage({ stop: true });
    port?.disconnect();
    port = null;
    say('off');
    save();
  }
  function save() {
    draw();
    try {
      chrome.storage.local.set(set);
    } catch {
      say('stale');
    }
  }

  /* ---------- the panel: a small device of the same family as on the site ----------
     The pictures are made by scripts/extension-art.py, the places below are px of that picture */
  const host = document.createElement('div'),
    root = host.attachShadow({ mode: 'closed' }),
    place = (x, y, w, h) => `left:${x}px;top:${y}px;width:${w}px;height:${h}px`,
    ICON = { play: 'M7 4.5v15l12.5-7.5z', pause: 'M6.5 5h4v14h-4zM13.5 5h4v14h-4z' },
    key = (id, x, y, name, sign) =>
      `<button id="${id}" class="key" style="${place(x, y, 35, 33)}" aria-label="${name}">${sign}</button>`,
    svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  root.innerHTML = `<style>
    :host { all: initial; position: fixed; z-index: 90; filter: drop-shadow(0 6px 10px #0007); }
    * { box-sizing: border-box; margin: 0; }
    [hidden] { display: none !important; }
    button { padding: 0; border: 0; background: none; cursor: pointer; color: inherit; font: inherit; }
    #unit { position: relative; width: 300px; height: 267px; cursor: grab; user-select: none; touch-action: none;
      background: url(${ART.case}) -1px -1px / 302px auto no-repeat; color: #ece7d3;
      font: 600 10.5px/1 'Chess Sequencer Text', system-ui, sans-serif; }
    #unit.held { cursor: grabbing; }
    #unit > * { position: absolute; }
    .key { display: grid; place-items: center; font: 700 15px/1 'Chess Sequencer Text', system-ui, sans-serif; }
    .key::before { content: ''; position: absolute; inset: -7px; background: url(${ART.key}) 0 0 / 100% 100%; opacity: 0; }
    .key[aria-pressed='true']::before, .key:active::before { opacity: 1; }
    .key > * { position: relative; opacity: 0.68; }
    .key:hover > *, .key[aria-pressed='true'] > * { opacity: 1; }
    svg { width: 18px; fill: currentColor; }
    :focus-visible { outline: 2px solid #ffb27d; outline-offset: 2px; border-radius: 5px; }
    .dial { border-radius: 50%; cursor: ns-resize; touch-action: none; }
    .dial::before { content: ''; position: absolute; inset: calc((100% - var(--cell)) / 2); --cell: 32px;
      background: url(${ART.dark}) 0 calc(var(--turn) * -1 * var(--cell)) / var(--cell) auto; }
    :is(#swing, #kick, #snare, #hats)::before { background-image: url(${ART.pale}); }
    #vol::before { --cell: 44px; background-image: url(${ART.mark}); }
    .dial:focus-visible { border-radius: 50%; }
    .name { width: 62px; text-align: center; pointer-events: none; }
    .busy #play::before { animation: wait 0.9s ease-in-out infinite alternate; }
    @keyframes wait { to { opacity: 0.25; } }
    #less { right: 10px; top: 9px; width: 28px; height: 28px; font-size: 18px; border-radius: 5px; }
    #less, #lib { opacity: 0.7; }
    #less:hover, #lib:hover { opacity: 1; }
    #lib { right: 46px; top: 18px; font-size: 9.5px; font-weight: 400; color: inherit; }
    #tip { left: 0; bottom: 100%; margin-bottom: 8px; max-width: 300px; padding: 7px 10px; border-radius: 6px;
      background: #10130f; font-size: 12px; line-height: 1.35; pointer-events: none; }
    .low #tip { bottom: auto; top: 100%; margin: 4px 0 0; }
    #tip:empty { display: none; }
    #small { display: block; width: 48px; height: 53px; background: url(${ART.small}) 0 0 / 48px auto no-repeat; touch-action: none; }
    #small i { position: absolute; right: 6px; top: 6px; width: 7px; height: 7px; border-radius: 50%; background: #16241c; }
    #small.on i { background: #ff8a3c; box-shadow: 0 0 6px #ff8a3c; }
  </style>
  <section id="unit" aria-label="Chess Sequencer">
    <a id="lib" href="https://codeberg.org/uzu/strudel" target="_blank" rel="noopener">Sound: Strudel, AGPL-3.0</a>
    <button id="less" aria-label="Hide the panel">–</button>
    <div id="tip" role="status"></div>
    ${GENRES.map((g, i) => key(`g${i}`, 21.5 + 40.5 * (i % 3), 55.5 + 38.5 * (i > 2), `${g.replace('&', '&amp;')}, ${BPM[g]} bpm`, `<span>${i + 1}</span>`)).join('')}
    ${key('play', 167.5, 55.5, 'Play', svg(ICON.play))}${key('pause', 167.5, 94, 'Pause', svg(ICON.pause))}
    ${Object.entries(DIALS)
      .map(([k, [name, min, max]], i) => {
        const big = k === 'vol',
          x = big ? 257 : 39.6 + 55.2 * ((i - 1) % 5),
          y = big ? 81 : i < 6 ? 164 : 215,
          r = big ? 19 : 14.5;
        return `<div id="${k}" class="dial" role="slider" tabindex="0" aria-label="${name}" aria-valuemin="${min}" aria-valuemax="${max}" style="${place(x - r, y - r, 2 * r, 2 * r)}"></div>
    <span class="name" style="left:${x - 31}px;top:${y + r + (big ? 14 : 5)}px">${name}</span>`;
      })
      .join('')}
  </section>
  <button id="small" title="Chess Sequencer" aria-label="Show Chess Sequencer"><i></i></button>`;
  const $ = (id) => root.getElementById(id);

  /* ---------- what it says ----------
     the name of the key under the pointer, or what went wrong */
  let trouble = '';
  const tip = (t) => ($('tip').textContent = t || trouble || (set.seen ? '' : HELLO));
  function say(state) {
    $('unit').classList.toggle('busy', state === 'loading');
    if (trouble === (SAY[state] || '')) return;
    trouble = SAY[state] || '';
    tip();
  }

  /* ---------- keys and the knob ---------- */
  const reads = (k) =>
    k === 'filt' && set.filt
      ? `${set.filt < 0 ? 'Low' : 'High'} ${Math.abs(set.filt)}`
      : k === 'filt'
        ? 'Off'
        : `${set[k]}${k === 'bpm' ? ' bpm' : '%'}`;
  function draw() {
    GENRES.forEach((g, i) => $(`g${i}`).setAttribute('aria-pressed', g === set.genre));
    $('play').setAttribute('aria-pressed', set.on);
    for (const [k, [, min, max]] of Object.entries(DIALS)) {
      $(k).style.setProperty('--turn', Math.round(((set[k] - min) / (max - min)) * 40));
      $(k).setAttribute('aria-valuenow', set[k]);
      $(k).setAttribute('aria-valuetext', reads(k));
    }
    $('unit').hidden = set.small;
    $('small').hidden = !set.small;
    $('small').className = set.on ? 'on' : '';
    settle();
  }
  function tune(change) {
    Object.assign(set, change);
    port?.postMessage({ set: sound() });
    save();
  }
  function turn(k, v) {
    const [name, min, max] = DIALS[k];
    v = Math.round(Math.max(min, Math.min(max, v)));
    /* the filter is easy to put out: its middle holds a little */
    if (k === 'filt' && Math.abs(v) < 6) v = 0;
    if (v !== set[k]) tune({ [k]: v });
    tip(`${name} ${reads(k)}`);
  }
  GENRES.forEach((genre, i) => ($(`g${i}`).onclick = () => genre === set.genre || tune(own(genre))));
  for (const k of root.querySelectorAll('.key, .dial, #less')) {
    const name = () => tip(DIALS[k.id] ? `${DIALS[k.id][0]} ${reads(k.id)}` : k.ariaLabel);
    k.addEventListener('pointerenter', name);
    k.addEventListener('focus', name);
    k.addEventListener('pointerleave', () => tip());
    k.addEventListener('blur', () => tip());
  }
  $('play').onclick = play;
  $('pause').onclick = pause;
  let grip = null;
  for (const [k, [, min, max]] of Object.entries(DIALS)) {
    const el = $(k),
      step = { bpm: 1, filt: 10, vol: 4 }[k] || 5;
    el.onpointerdown = (e) => {
      if (e.button) return;
      grip = { y: e.clientY, x: e.clientX, v: set[k] };
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove = (e) =>
      grip && turn(k, grip.v + ((grip.y - e.clientY + e.clientX - grip.x) * (max - min)) / 160);
    el.onpointerup = el.onpointercancel = () => (grip = null);
    /* back to the place of this genre */
    el.ondblclick = () => turn(k, { vol: 60, ...own(set.genre) }[k]);
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        turn(k, set[k] - Math.sign(e.deltaY) * step);
      },
      { passive: false },
    );
    el.onkeydown = (e) => {
      const d = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, Home: -999, End: 999 }[
        e.key
      ];
      if (!d) return;
      e.preventDefault();
      turn(k, set[k] + d);
    };
  }

  /* ---------- where it lies ----------
     set.at: px from the right and the bottom edge of the window */
  const GAP = 12;
  function settle() {
    if (!host.isConnected) return;
    const { offsetWidth: w, offsetHeight: h } = host,
      W = document.documentElement.clientWidth,
      H = innerHeight,
      far = W - w - GAP;
    /* until it is moved by hand: the first corner where it covers neither the board nor the clocks and buttons */
    const busy = [...document.querySelectorAll('.main-board, .rclock, .ruser, .rcontrols')].map((el) =>
        el.getBoundingClientRect(),
      ),
      free = ([x, y]) =>
        !busy.some(
          (r) => r.width && r.right > W - x - w && r.left < W - x && r.bottom > H - y - h && r.top < H - y,
        ),
      corners = [
        [GAP, GAP],
        [far, GAP],
        [GAP, H - h - 64],
      ],
      [x, y] = set.at ?? corners.find(free) ?? corners[0];
    $('unit').classList.toggle('low', H - y - h < 60);
    host.style.right = `${Math.max(0, Math.min(x, W - w))}px`;
    host.style.bottom = `${Math.max(0, Math.min(y, H - h))}px`;
  }
  addEventListener('resize', settle);
  let drag = null;
  function carry(el, free) {
    el.onpointerdown = (e) => {
      if (!free(e.target)) return;
      const r = host.getBoundingClientRect();
      drag = {
        x: e.clientX,
        y: e.clientY,
        right: document.documentElement.clientWidth - r.right,
        bottom: innerHeight - r.bottom,
        far: false,
      };
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      /* a shaky click is not a move */
      if (!drag.far && Math.hypot(dx, dy) < 4) return;
      drag.far = true;
      el.classList.add('held');
      set.at = [drag.right - dx, drag.bottom - dy];
      settle();
    };
    el.onpointerup = el.onpointercancel = () => {
      el.classList.remove('held');
      if (drag?.far) {
        /* what was pulled over the edge lies at the edge now */
        set.at = [parseFloat(host.style.right), parseFloat(host.style.bottom)];
        save();
      }
      const moved = drag?.far;
      drag = null;
      return moved;
    };
  }
  carry($('unit'), (t) => t === $('unit'));
  carry($('small'), () => true);
  const drop = $('small').onpointerup;
  let moved = false;
  $('small').onpointerup = () => (moved = drop());
  const fold = (small) => {
    set.small = small;
    save();
  };
  $('less').onclick = () => fold(true);
  $('small').onclick = () => {
    if (!moved) fold(false);
    moved = false;
  };
  /* keys pressed in the panel are not for the shortcuts of Lichess */
  for (const k of ['keydown', 'keyup', 'keypress']) host.addEventListener(k, (e) => e.stopPropagation());

  /* the font comes as bytes: the page allows no font files but its own */
  document.fonts.add(
    new FontFace(
      'Chess Sequencer Text',
      Uint8Array.from(atob(ART.font), (c) => c.charCodeAt(0)),
      { weight: '100 900' },
    ),
  );

  chrome.storage.local.get(null).then((old) => {
    const genre = GENRES.includes(old.genre) ? old.genre : 'Club';
    Object.assign(set, own(genre), old, { genre });
    if (!look()) return;
    document.body.append(host);
    set.seen ||= set.on;
    say('off');
    tip();
    draw();
    send();
  });
})();
