# Chess Sequencer

Chess games as music: from one player's side, from the other's, or the whole game.
A static site with no build step; everything runs in the browser.

## Running

```
npm run dev
```

Open http://localhost:3000. Double-clicking `index.html` does not work: modules and sounds only load from a server.

## Where things are

| File                       | What is inside                                                                                                        |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `index.html`, `styles.css` | markup and styles                                                                                                     |
| `og.jpg`                   | the picture of a shared link (1200 × 630), named in the head of `index.html` with its full address                    |
| `src/app.js`               | player, synths, board, live game                                                                                      |
| `src/strudel.js`           | what all genres share: form, harmony, live play, all on Strudel                                                       |
| `src/genres.js`            | how a bar sounds in each of the six genres                                                                            |
| `src/loading.js`           | the screen before the scene: waits for the pictures, fonts, pieces and the first frame (20 s at most), not for sounds |
| `src/links.js`             | the addresses of the GitHub repository and of the extension, beside Settings: an empty one is not shown               |
| `src/code.js`              | the code panel: the Strudel code of the bar that plays, with the move's changes marked                                |
| `src/mp3.js`               | packs a finished track into an MP3 with its tags                                                                      |
| `src/viz.js`               | pictures for the music (Terrain, Tunnel, Grid) and the strip of the whole game                                        |
| `src/look.js`              | themes (colours), boards and piece sets                                                                               |
| `device.css`, `device/`    | the "Field unit" theme: the page as a device, its layout and its pictures                                             |
| `src/net.js`               | how many pieces of each side hold every square under attack, for Terrain                                              |
| `src/portrait.js`          | game portraits (voices, motifs, facts) and the composer                                                               |
| `src/games.js`             | the legendary games: moves, players, and the order of the list                                                        |
| `src/evals.js`             | Stockfish evaluations of the built-in games                                                                           |
| `orch/`, `img/`            | instrument samples and player portraits                                                                               |
| `vendor/`                  | chess.js and Stockfish, not edited by hand                                                                            |

## Adding a game with a portrait

1. Add the game to the end of `GAMES` in `src/games.js`, its players to `PLAYERS`, and a short name to `SLUG`. Do not change the order: users have the game number saved. Then put the short name where it belongs in `SHELF`, the list on the screen with its parts. Check the moves against two sources.
2. A portrait in `PORTRAITS` in `src/portrait.js`, under the same number, is optional.
3. Evaluations in `src/evals.js` are optional: without them the page works them out itself.

Links to games: `#morphy-all`, `#morphy-b`, `#carlsen-w`.

The Portrait genre is switched off for now (`HIDDEN` in `src/app.js`): it is not in the lists, and saved settings and links that used it open in Club. The code stays; to bring it back, empty `HIDDEN`, take `/img` out of `.vercelignore` and give the device a seventh key (`scripts/device/`).

## Visualization

Keys: 1 to 5 choose the genre, V goes to the next view, F opens it full screen, space plays and pauses.

The three views, Terrain, Tunnel and Grid, follow the spectrum of what sounds right now (`B.ear` in `src/app.js`) and share one rule: nothing jumps, everything swells and fades. Terrain (`src/terrain.js`) is the board as a landscape of contour lines only, without squares: the land over a square is as high as the number of pieces of both sides that hold it under attack and has the colour of the side with more of them (geometry from `src/net.js`, no engine and no evaluation); the lines over the squares of the last move are orange, after a move the land flows into its new shape in about a second and a half, the bass lets it breathe and the kick sends a faint light up the slopes. Tunnel (`src/tunnel.js`) is an even flight through chessboards wound in a slowly turning spiral, neither speed depends on the sound; on every hit one whole square lights up in a flat colour and goes out softly, the next one is a knight's move away (the kick is orange, the hats a pale orange); the squares have the colours of the board chosen in the settings, muted to the calm of the other two views (`muted()`), with no lines between them. Grid is a chessboard of columns: files are bands from the bass to the hats, the front rank is now, and the wave walks to the back. Terrain and Tunnel are WebGL 2 shaders on one hidden canvas (`src/shader.js`); where it is missing, Grid takes their place. Flashes are held under three in a second (photosensitive epilepsy). They are on the add-on's own keys; the settings have no list of views. Relief, Voices, Strings and the Links view were removed on 2027-01-01, and so were the links between pieces on the board (in git before that).

Each view in `src/viz.js` is a function that draws a frame. A new one goes into `VIEWS`, but the case has only three keys for them. In finished games the notes are known in advance; in live games they are recorded as they sound, so the future is empty.

## Screen

The name, the list of games and the settings stand over the board. The players' names are above and below it, our side at the bottom (`PLAYERS` in `src/games.js`, or the PGN headers). Beside it are the genre, the visualization (or the code) with the histogram, and the play button. Everything else is in the settings pop-up (`#set` in `index.html`). Live play, games from Lichess and your own PGN files are in the start menu on the console's screen. "Tracks and sections" (`#lanes`: the rows of the voices with their mute switches, the parts of the form, step buttons) is hidden, and no voice stays muted; the left and right arrow keys still step through the moves.

## Statistics

The site counts visits with [Vercel Web Analytics](https://vercel.com/docs/analytics) (the end of `index.html`), plus two events from `count()` in `src/app.js`: `Play`, once for every game that starts to sound, and `Save track`, when the file is ready. No cookies. An event carries only its name; the address is sent without `#game-side` and without parameters other than `utm_…`. Never put moves, names, PGN or Lichess links into an event. What is collected is told in About, "What the site keeps": change both together. The Lichess extension counts nothing. On a local server or another host the script is simply not found, and nothing is sent.

## Genres and the look

A genre changes only the music (`GEN` in `src/app.js`). The look is the same for every genre and has two separate choices in the settings, both in `src/look.js`:

- board (`BOARDS`);
- pieces (`SETS`): files, authors and licences are in `pieces/`.

The defaults are `BOARD` and `SET`: Tournament, Book. A new entry in one of the two tables appears in the settings by itself.

The theme is always "Field unit" (`LOOK`) and is not in the settings. The plain themes are still in the code (`LOOKS`): to see one, put its key into `LOOK`.

**The end of a game.** When playback reaches the last move of a finished game, a window over the board says who won and how, in a full phrase such as "Black resigned on move 44" (`finale()` and `HOW` in `src/app.js`). A mate or a stalemate is seen on the board; resignation, time and the like come from the `Termination` header of the PGN or from `PLAYERS`. Where the reason is not known, only the number of moves is given. A game that was just played or watched stays on its last position. Beside the names are the ratings: `WhiteElo` and `BlackElo` of the PGN, for the built-in games the FIDE lists of their time (`PLAYERS`).

**Save track** in that window writes the whole track into an MP3 (256 kbps, with title, cover and the name of the genre), a format that Spotify takes for one's own files. Genre and knobs count. It is written by `render()` in `src/strudel.js`, faster than it plays; `src/mp3.js` packs the result in a worker. A game that was just played or watched is put on record first, and the file holds the recorded version, which can differ a little from what was improvised live. Only levels were compared with live play, so listen before publishing.

**Watch a game** (`src/lichess.js`, `watch()` and `attend()` in `src/app.js`). A link to a game on Lichess, or to a channel of Lichess TV such as `lichess.org/tv/blitz`, opens it on our board, `/black` at the end turns the board. A game in progress is followed through [the open API](https://lichess.org/api#tag/Games): no key, the browser asks Lichess itself, and Lichess holds the last 3 moves back so that nobody can be helped. The music is written bar by bar as in a game with the computer. On pause the board goes on without sound. When the game is over, or by "Stop watching", it goes to "Your games"; a finished game opens there at once. Only standard chess. The bar shows the evaluation, so this is for games of others: the private link of a player (12 characters) is refused while the game goes on.

In a game with the computer a piece moves by two clicks or by dragging it, with a mouse or a finger (`carry()` in `src/app.js`). A finger on one of our pieces never scrolls the page; anywhere else on the board it does. The choice of a new piece for a pawn (`#promo`) opens on the board, on the pawn's last square. Dropped on a wrong square, the piece returns and stays selected.

On a computer the page keeps 120 px at the sides (`--side` in `styles.css`, less on windows narrower than 1240 px). The board is 640 × 640 px, and smaller only where that does not fit. Its size is set by `--board` in `styles.css`.

The tempo is constant for the whole track in every genre. Following the speed of the moves (`%clk`) and the tempo bends inside a portrait are switched off by `STEADY` in `src/app.js`; set it to `false` to bring them back with their checkbox.

## The device

"Field unit" is a theme with `unit: true` in `LOOKS`. It puts the class `unit` on `<html>`, and `device.css` then lays the same page out over a picture of a set of three devices: the playing field with the names of the players in small windows over and under the board; the console with the genres, the beat, the volume, Play, Pause, the screen with the menu and the code, and the histogram; and a black add-on with the visualization. There is no 3D in the browser: the case is one still picture, and the parts that move are pictures of their own states.

- The board, the code, the histogram, the lists and the words on the keys are ordinary HTML. The board is a screen: one matte film lies over squares and pieces of any style (`#board::after`, its grain is `device/matte.png`).
- "Play" stays down while the track plays, "Pause" while it is paused. The genres are six keys (`#keys`, numbered 1 to 6 in the order of `STYLES`), on the computer in two rows of three; the chosen one stays down. The digit or icon is printed on the cap: it keeps its light colour, and the lamp under a key that is on only makes it brighter; names are in the tooltips and for screen readers. In the plain themes the same choice is a list.
- The page always opens with a menu on the console's screen and a game on its first position, never in the middle of one (`start()` in `src/app.js`): the last game that was chosen, or the one of the link. A game with the computer that was not finished is gone after a reload, and a game on Lichess is no longer followed.
- The menu (`menu()` in `src/app.js`): a new game with the computer, legendary games (`SHELF` in `src/games.js`), your games (the ones that were played, watched or loaded), somebody else's game on Lichess by its link, a PGN file, each with its sign (`SIGN`). A choice starts to play at once and the code takes the place of the menu; "Menu" over the code brings it back. The plain themes keep the drop-down list instead.
- Bright screens throw a little light on the case around them (`.frame::after` and `#glow` in `device.css`; how much is `--shine`, how far is `--far`). The board's light has the two colours of its squares. The add-on's is a tiny copy of its picture that follows it softly (`shine()` in `src/app.js`), so a dark picture gives none, and a flash is only a slow swell.
- All three pictures of the add-on reach the edges of this field: in Terrain and Grid the board goes on beyond its edges as in a mirror, dimmer in Terrain.
- The picture of the add-on has a dark field around it, as the board has: `--x --y --w --h` of `#stage` leave it on the glass. Dark views draw on pure black, so that no edge is seen there.
- Keys and knobs only control the sound and the playback, and never open interface. The settings are not a part of the device: their button is in the top right corner of the page (`#corner`), with the links to the Chrome extension and to GitHub beside it (`src/links.js`). The code and the visualization are both in view, so "Picture / Code" is only in the plain themes. The cables are only a look, with black jack plugs in brass sockets on the faces of the cases. A cable has one colour at both of its ends: the brown one joins the board and the console, the red one the console and the add-on. The empty socket on the board's case has no job yet. They leave the window: the picture ends with them, and a sheet under it (`*-cables.webp`, `.rig::after`) carries them on to the edge of a larger window.
- The keys have smoky see-through caps in thin metal frames, drawn by `glass()` in `compose.py`. A key that is on glows as a whole: the light, also on the metal around it, is in the picture of the pressed key. The mark of a knob is a strip of 41 angles over its blank cap.
- The five dark knobs under the genres set the beat (`BEAT` in `src/app.js`, the same as sliders in the settings): Tempo, Swing, Kick, Snare, Hats. Swing and loudness are added to the Strudel patterns (`beat()` and `turned()` in `src/strudel.js`), so they stand in the code on the screen as `swingBy` and `postgain`. In Classical they turn the timpani, the staccato strings and the harp. In Portrait only Tempo works. While a knob turns, its value is on the small screen; a double click returns it. Each genre has its own places for the knobs (`knobs` in `KITS`, `src/genres.js`; the tempo in `GEN`), where it sounds as written, and a change of genre turns them there.
- The pale knobs of the second row are effects (`effects()` and `extra()` in `src/strudel.js`), for all the genres, live games and saved tracks: Distort (`distort`, on the melodic lines and the bass), Filter (`djf`, one for the whole mix: to the left it cuts the highs, to the right the lows), Crush (`coarse` and `crush`, melodic lines and snares), Echo (`delay`, `delayfeedback`) and Reverb (`room`), the last two relative to what the genre has. They are real Strudel settings and stand in the code on the screen. A new genre puts them back to its own places.
- The volume knob is a strip of 41 pictures. Drag it, turn the wheel or use the arrow keys; a double click returns to 80%.
- The evaluation beside the board has a toggle switch on the case (`#evsw`; never call anything `adv`, `ad` or `banner`: ad blockers hide it, RU AdList has the rule `###adv`), the same as the box in the settings (`S.bar`). The switch beside it (`#turn`) turns the board: up is White at the bottom, down is Black. A finished game is then also heard from that side (`S.pov`); in a game that is going on only the view turns (`S.flip`, `view()`). All toggle switches (`lever()` in `src/app.js`) flip on a click and can be pulled: up is on, down is off. The board has a black field around it (`--pt`, `--pr`, `--pb`, `--pl`), because the wooden pieces are higher than a square.
- The add-on has three keys for its pictures (`PICTURES` in `src/app.js`) and a power switch (`S.vis`). When it is off, nothing is drawn, and the picture `*-off.webp` with the switch down lies over the case.
- The screens follow hardware sequencers such as Elektron's and the M8: one typewriter font (JetBrains Mono), a solid bar on top with the name of the page, the genre and the tempo, a numbered list with a cursor bar that the pointer, Tab and the up and down arrows move. The move is on a dot display (Handjet). The players are in the same typewriter font and in one quiet colour: the last name (`surname()`), the rating, the lead in material, and a lamp for the side to move, which gives way to the points when the game is over (`seats()`).
- Everything on a screen fills its glass from edge to edge, with the same round corners (`--round`).
- The evaluation is a column of 32 lamps on the same screen as the board and as high as it, four to a rank, drawn in CSS. A checkbox in the settings hides it, and the board moves to the middle.
- There are two layouts, `desk` (1535.8 × 960.6) and `phone` (390 × 1640.7, windows under 1000 px). On the phone the screen with the menu and the code stands over the board, in the same case, so that the menu and the board are in view as soon as the page opens; the steel plate with the logo is under the board. All places in `device.css` are in px of the layout. The board with its field is 640 px in a window of about 1502 × 928 and grows or shrinks with it, up to 960 px (`--p`).

The case is two pictures by an image model (GPT Image 2.6 Sunburst): `scripts/device/src/desk.jpg` and `phone.jpg`, with empty screens, blank keys and knobs without marks. `compose.py` makes the files of `device/` out of them: it makes the right devices narrower, moves the parts of the board's case (`board()`; the empty socket is `src/jack.jpg`) and makes the phone's screens taller and puts its parts in their order (`order()`), prints the logo, lights the keys, draws the marks of the knobs, throws the switches (the one of the evaluation is a copy of the add-on's) and continues the cables. `relight.py` gives all three cases one light from the upper left: it draws the table around them with soft shadows and takes the black lines out of the grooves, and `deep()` gives the cases their thickness: a chamfer along the edge, a wall under the lower edge, sections that lie deeper. The colour of the table, `DESK`, is also the page's background in `device.css`:

```
pip install pillow numpy
python scripts/device/compose.py device          # or: device desk, device phone
```

The script prints the places of the keys and knobs for `device.css`. For a new picture, ask the model for the same layout in px of the canvas, then measure the parts again: their places are at the top of each half of the script.

## How the music is made

All six genres are written with [Strudel](https://strudel.cc). One half-move is one bar. `src/strudel.js` holds what they share; the instruments and rhythms of each genre are in `src/genres.js`, one function per genre, with its chord loops and texts in `KITS`. The parts of the track (where the beat comes in, where the break and the drop are) are chosen by `plan`. The electronic genres are synthesized, there are no third-party sample packs; Classical plays the recordings in `orch/`.

**The music never knows the evaluation, in any genre.** No mood from who stands better, no accents on good moves or mistakes. It follows only what the board shows: who moved what and where, captures, checks, castling, promotion, mate, and in a live game how long the player thinks. `event()` in `src/strudel.js` weighs a move by these facts, and the heaviest moments become drops. The evaluation is only for the eyes: the lamps beside the board, the histogram and the marks in the pictures. Keep it so in new genres: `improvise` and `compose` are not given it.

Harmony comes first: `CHORD` in `src/strudel.js` and the `loops` of each genre give one chord for every two bars, and the bass, the pad, Black's chords and White's melody all take their notes from it. The moves set the shape of the melody, the chord sets its notes. The chords are laid out by Strudel's own `chord().voicing()`. There are three loops: `dark` in breaks, `bright` in drops, and between them `even` and `dark` take turns every sixteen bars (`rounds()`).

`vendor/strudel/` holds an unmodified build of `@strudel/web` 1.4.0 from npm. It loads only when one of these genres is selected.

| Genre       | White                              | Black                                 | Beat                                   |
| ----------- | ---------------------------------- | ------------------------------------- | -------------------------------------- |
| Techno      | short metallic sequence, few notes | dub chord with long echoes            | heavy kick, low rumble instead of bass |
| Drum & Bass | bells                              | wide held chord, struck by every move | broken beat, sub and two detuned saws  |
| Synthwave   | arpeggio of four notes             | slow brass melody, chords in the drop | big snare, octave bass, toms           |
| Club        | acid line, five notes over sixteen | chord cut by a gate                   | four on the floor, rolling bass        |
| Ambient     | single bells, far apart            | long chords, one voice for each move  | slow pulse, soft brush, waves of noise |
| Classical   | piano figure                       | slow cello melody                     | timpani, staccato strings, harp        |

In Classical every move is also a short phrase over its own squares, played by the instrument of its piece (`PLAYS` in `src/genres.js`): pawn piano, knight flute, bishop cello, rook horn, queen and king violin. Castling and promotion are a run of the harp. The recordings are given to Strudel as sounds of its own (`instruments()` in `src/strudel.js`), so the knobs, the code panel and "Save track" work as in the other genres.

The old engine of Classical (`score()`, `orch()`, `soundCl()` in `src/app.js`) is out of use.

The way the track moves is inspired by the live sets of [Switch Angel](https://github.com/switchangel); only the ideas are used, no code or melodies are taken:

- few sounds, a short loop, and tension from filters that open slowly;
- in Club, White is a loop of five notes over sixteen steps, and every move of White rewrites one note of it;
- in Club, Black is a wide chord cut by a gate, and the gate is random but always the same for the same game and section;
- the kick pushes the bass and both voices down (sidechain);
- before a drop the filters open to the end, and the last beat is left empty.

In a live game nothing is known in advance, so `improvise` writes every bar when it starts. A move lands on the next beat and rewrites the rest of its bar. The layers come in as the game grows. A long think (about eleven seconds, `think` in `KITS`, not more often than every 24) becomes a break with an opening filter, and the move that ends it becomes the drop. A taken queen or rook, a promotion or mate drops at once, when the last drop is far enough. After mate the track plays out for about four bars.

## The code panel

In the genres made with Strudel the picture can be swapped for the code of the bar that plays. It is not a copy written for show: `genres.js` calls Strudel through a small recorder (`record` in `src/strudel.js`), which passes every call on and keeps it. Three things are added outside this code: the overall loudness of a genre (`vol` in `KITS`), the echo time, which follows the tempo setting, and the start time of each bar.

A mark shows what the move has changed. The same bar is written once more with the memory and the tension from before the move, and the two are compared: notes and rhythm are filled, numbers are only a little brighter. A plus is a line that was not there in the bar before, a crossed-out line has just gone. Changes without a mark come from the form of the track: a new chord, a slowly opening filter.

Under some lines there is a picture, as in the Strudel editor: `_pianoroll` shows the notes of White, Black and the tune, `_scope` the wave of the bass, taken from the sound by Strudel's own analyser. The pictures are drawn by `src/code.js`, because Strudel's own ones need its editor. The bar stands still and the playhead moves.

Portrait does not use Strudel, so it has no code panel.

## The Lichess extension

`extension/` is a Chrome extension (116 or newer) that plays the live track to the game open on lichess.org, with a small device in the corner of the page, of the same family as the devices of the site: the six genres as keys, Play, Pause, the volume and the ten knobs of the console. It has no screen; the name of a key, or what went wrong, is shown above it.

```
npm run extension
```

puts it together in `dist/lichess-extension` and packs it into `dist/chess-sequencer-for-lichess-<version>.zip`, ready for the Chrome Web Store (`manifest.json` at the root): its own files plus `src/strudel.js`, `src/genres.js`, the recordings of `orch/` and Strudel. In `chrome://extensions` turn on Developer mode, press "Load unpacked" and pick that folder.

- `content.js` reads the move list on the page and draws the panel. Lichess changes the names of its tags, so the list is found by its content: a number, then a move.
- The device is one picture with live HTML over it. `python scripts/extension-art.py` makes `extension/art/` with the functions of `scripts/device/` and parts of `device/desk-case.webp`: run it again when the devices of the site get a new look. The build puts pictures and fonts into `art.js`, because a page of Lichess may not load files of the extension.
- It can be dragged by its case, and its place is remembered. Until then it takes the first corner where it covers neither the board nor the clocks. The dash on the case folds it into a small tile.
- `player.js` runs in a hidden page of the extension and plays the music; it survives the move to the next game.
- `moves.js` turns the notation into what the music needs.
- The store forbids code from elsewhere and code made from text. The build switches off the places in Strudel that run text (its live editor and bytebeat, never used here), and `content_security_policy` in `manifest.json` lets the player load only files of the extension, so nothing can be sent or fetched.
- Until Play is pressed for the first time, a line over the device says what the extension reads. `extension-privacy.html` is its privacy policy, a page of the site: the store asks for its address. Change both, and the answers in the store, before the extension keeps or sends anything new.

Lichess forbids outside help during a game, so, besides the music that knows no evaluation in any genre, Stockfish and the ideas of `net.js` are not in the package. Only moves, captures, checks and thinking time are heard. Keep it so for any game in progress. Whether Lichess accepts such an extension in rated games has not been asked yet.

## Not there yet

- There are no photos of Carlsen and of the Duke of Brunswick (the licence of the one we had was not confirmed).

## What is public

There is no server, no database, no account and no AI model in the site: Stockfish is a chess engine and runs in the browser. Settings and played games are kept in the visitor's `localStorage` (`chessSeq2`). The only other host the page talks to is Lichess, for "Watch a game". `.vercelignore` lists what stays in the repository but is not served.

## Licences

The code of this project: AGPL-3.0-or-later, the text is in `LICENSE`. Strudel, AGPL-3.0-or-later ([source code](https://codeberg.org/uzu/strudel)), asks for it: whoever uses the site must be able to get the source code of the whole app, in the version that runs. The Strudel notice in the interface must stay. Pictures, sounds, fonts and pieces keep their own licences, below.

Stockfish: GPL-3.0. chess.js: BSD-2-Clause. lamejs (MP3): LGPL-3.0, unchanged in `vendor/lamejs/`. Fonts (`fonts/`, and League Spartan in the logo): OFL 1.1, served from here and not from Google. The texts are in `licenses/`.
Instruments: tonejs-instruments (N. Brosowsky), CC BY 3.0, trimmed and compressed. The cello is from [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) (Versilian Studios: Sam Gossner, Simon Dalzell), CC0, the `susvib` recordings of the cello section; their file names are one octave lower than the notes.
Photo of Nakamura: Stefan64, CC BY-SA 3.0, cropped and converted to black and white.

What is heard in a saved track:

- Techno, Drum & Bass, Synthwave, Club, Ambient: only synthesis, no recordings of others.
- Classical: the instruments in `orch/` are shortened samples from [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) by Nicholaus P. Brosowsky, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Whoever publishes such a track names this source. The cello alone is from VSCO 2 Community Edition, CC0.
