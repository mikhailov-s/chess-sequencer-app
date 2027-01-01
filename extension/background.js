/* A Lichess page cannot play Strudel itself (its security policy forbids it), so the sound lives in a hidden
   page of the extension. It also keeps the beat going while Lichess loads the next game */
chrome.runtime.onMessage.addListener((msg, from, reply) => {
  if (msg !== 'open') return;
  open().then(
    () => reply(true),
    () => reply(false),
  );
  return true;
});

let opening;
const open = () => (opening ||= create().finally(() => (opening = null)));
async function create() {
  if ((await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })).length) return;
  await chrome.offscreen.createDocument({
    url: 'player.html',
    /* for sound alone Chrome closes the page after 30 seconds it takes for silence, even in mid-game; the
       beat is kept by a worker, and player.js closes the page itself */
    reasons: ['AUDIO_PLAYBACK', 'WORKERS'],
    justification: 'Plays the music of the game, a worker keeps the beat',
  });
}
