# Dawnsong: design brief

An engine-building card game for one to five players (six or seven with The Long Table) on phones, tablets and computers. Each player looks after
a corner of a hidden valley at first light and invites birds to live in it. Every bird makes one of your three habitats
stronger, and visiting a habitat wakes its birds one after another: a dawn chorus, each with its own song.

**Everything here is ours**: name, world, card list, costs, points, powers, goals, words, drawings, sound. The kind of game
is a familiar one; the content is not taken from any published game. Don't look up or copy another game's cards, tables of
values, board, icons, art or wording. Species are real; facts about them are common knowledge told in our own words.

## The rules in short
- Four seasons. Each has fewer turns than the last, so early turns build and late turns pay. Numbers live in `engine.js`.
- A turn is one of four things:
  1. **Invite** a bird from your hand: pay its food, and eggs for the later places in a habitat.
  2. **Canopy**: take food from the feeding stone (shared dice).
  3. **Meadow**: lay eggs on birds with room in their nest.
  4. **Shore**: draw birds, from the three on show or the deck.
- Once two birds live in a habitat, a visit also lets you trade for one more: a card for food, food for an egg, an egg for a card.
- 2 to 4 get better with every bird in that habitat. Then its birds wake one by one, from the newest back to the first.
- **Foods**: seed, berry, grub, fish, nectar. Any two foods stand in for one you lack.
- **Nests**: cup, hollow, scrape, ledge, or any. Each holds a number of eggs.
- **Powers** by when they work: `visit` (its habitat is used), `arrive` (once, when invited), `watch` (on someone else's turn,
  once between your turns), `season` (at each season's end), `last` (after the final season).
- What powers do: gain food, lay eggs, draw, store food on a bird, flock (tuck a card beneath), hunt (turn over the
  deck's top card and catch it if its wings are small enough), trade, move habitats, repeat, share with everyone.
- **Season goals**: four on show, one a season, scored by comparing gardens. **Aims**: secret, scored at the end.
- **Score**: birds + aims + season goals + eggs + stored food + flocked cards. Ties: most food left, then shared.

## Optional expansions (our own; each has a switch, bits of `x`)
| Bit | Name | What it adds |
|---|---|---|
| 1 | Lamplight | A lamp stands over one habitat each season. Visit that habitat and your newest bird there wakes twice. |
| 2 | The Hive | After foraging you may brew nectar + berry into honey, which pays for any food. Over two jars spoil at season's end. |
| 4 | The Trellis | One shared vine. Inviting a bird lets you climb to a free leaf of the same habitat, on the bottom row or touching one of yours, and take its gift. Your largest touching group scores a point a leaf. `S.trellis = {cols, leaf:[{h, g, w}]}`, six rows from the ground up, neighbours from `E.near`; fx `climb{at,g}`. |
| 8 | The Long Table | Seats six and seven, a bigger tray, a fourth place in the season goals. |

Each also brings its own birds, goals and aims, marked `x` in the data and left out when it is off. Any mix must work.

## Rules for the code
- **One decider at a time.** Every choice is one short move by `S.cur`: setup, choices inside a power, season's end. A
  `watch` power never asks anything, because online that would be a round trip.
- **Powers are data**: trigger + list of effects from one small vocabulary. No code for a single card.
- **One copy of the rules.** The computer player calls the engine, through a view of what its seat may know.
- **Frozen once live**: card ids, goal ids and aim ids are append-only, and the invite carries a set letter.
- Everything random comes from the game code's seed, so only the screen hides cards. Leak checks cover the table device
  and the pass-the-device screen.
- Optional powers always ask. Guidance points; it never plays for anybody. Explanations cost no extra touches.

## Look
First light in a hidden valley: mist, long gold light, dew, deep green and plum shadow. The birds are the brightest thing on
screen, and their songs carry the sound. Titles in "Cormorant Garamond", everything else in "Figtree". Touch targets 44 px or more.
Phones first: 393x852, 360x640, 852x393 sideways, then 820x1180 and 1180x820.
Say "device", not "phone". Text is short, plain and says what to do.

## Files and who owns them
| File | What |
|---|---|
| `src/engine.js`, `src/dawnsong.src.html`, `src/ui*.js`, `src/style.css`, `build.py` | main session |
| `src/cards.js` | birds, goals and aims, as data |
| `src/ai.js` | the computer players |
| `src/world.js` | the 3D valley |
| `src/art.js` | drawn birds for the cards |
| `src/sfx.js` | bird songs, sound and music, made in code |
| `src/guide.js`, `src/lessons.js`, `src/deep.js` | guide, lessons, explain everything |

`build.py` folds it all into one page: plain scripts in one scope, no imports, and never the text `</script`.
NET, NEAR, SYNC and SND are shared with the other games: change their masters, not this copy.

## Contracts between the files
Plain scripts sharing one scope. Names taken: CARDS, C, GOALS, AIMS, E, P, AI, NET, NEAR, SYNC, SND, ALERT, THREE, ART, WORLD, SFX,
GUIDE, LESSONS, DEEP, $, esc, ic, ui, G, S, V. Wrap each file as `const NAME = (() => {...})();`. No network, no imports.

### State, as the others read it (`src/engine.js`)
`S = {n, x, season 0-3, phase 'setup'|'turn'|'over', on (whose turn), cur (who decides), ask {k, w, ...}, P:{A:{hand, aims, food:{s,b,g,f,n,h},
beds:[canopy, meadow, shore], left, goal}}, show[3], tray[], goals[4], lamp, fx[], over}`. A bird living somewhere is `{c card id, i its own number,
e eggs, s stored food, u flocked cards}`. `E.legal(S)` lists the move codes, `E.apply(S, code)` returns a new state, `E.score(S, w)` the points.
`S.fx` says what just happened, in order: `{k, w, ...}` with k one of `keep visit{b,n} wake{i} food{f,n,tray} pay{f} egg{i,n} unlay{i} draw{from,c} store{i,f}
flock as swarm{i,n} hunt{i,c,ok} invite{c,i,b} move{i,b} toss{c} brew roll goal{s,pts} season{s} over`.

### CARDS and ART (`src/cards.js`, `src/art.js`)
Every card needs an entry in `ART.SP`. `ART.picture(id, habitat)` is a card's picture as SVG text, `ART.bird(id)` the bird alone, standing at 0,0.
Powers use only the engine's effects. A new effect is a request to the main session, not an edit.

### WORLD (`src/world.js`; THREE is r170, a global)
The valley, on `#world`, a full-screen canvas behind the page. The page's hand and buttons cover about the bottom 40% on a phone, so frame the upper part.
- `init(canvas, {gfx:'auto'|'low'|'high', still:bool})`, `gfx(level)`, `resize()`, `pause(bool)`
- `sync(model, {quiet})`: show this. model = `{seat, x, season, lamp, tray:[], beds:[[bird, ...] x3], first, colour}` for the garden being looked at
- `play(fx) -> Promise`: act out one fx, at most 1.2 s each, 3 s for `season` and `over`; `rush()` finishes at once
- `home(ms)` the title view, `board(ms)` the whole garden, `look(b, ms)` one habitat, `bird(i, ms)` one bird close up
- `at(kind, a, b) -> {x, y, r}` in page pixels: `('spot', b, j)`, `('bird', i)`, `('tray', k)`, for labels and touch areas
- `pick(x, y) -> {kind, b, j, i} | null`: what is under a finger. `lift(i|null)`: a bird looks up when touched
- Birds are 3D, built from the same descriptions as the cards (`ART.SP`), and fly in when invited, sing when woken, sit when they have eggs.
### SFX (`src/sfx.js`; WebAudio, made in code)
`init()`, `unlock()`, `play(name, {v, pan})`, `song(cardId, {v, pan, when}) -> seconds`, `music('home'|'dawn'|'day'|'late'|null)`, `on(bool)`, `musicOn(bool)`, `hold(bool)`.
Every bird has its own song, after the real one's shape: pitch, rhythm, trill, rasp, whistle. Songs in one habitat sit in one key so a chorus is lovely.
Names: tap, no, turn, join, food, pay, egg, unlay, draw, store, flock, hunt, miss, invite, move, brew, roll, goal, season, over, page.
### AI (`src/ai.js`)
`AI.view(S, w)`: what that seat may know (others' hands and aims, the deck and its order hidden). `AI.move(view, level 0-2, budgetMs) -> code`, always legal, the same for the
same view when `budgetMs` is null. `AI.advice(view) -> [{code, why}]`, up to three. It plays by calling E, never by its own copy of the rules.
### GUIDE, LESSONS, DEEP
`GUIDE.html({x, n})`, `GUIDE.toc`, `GUIDE.card(id)`: built from the data, so a changed number changes the words. `LESSONS = [{id, title, gid, n, x, steps:[{say, at, want, reply}]}]`.
`DEEP.power(pw)` a power in plain words, `DEEP.can(S, w)` what each action does now, `DEEP.why(S, code)` why something isn't possible, `DEEP.did(S, fx)` what just happened.

## Working together
Edit only the files you own. Keep `notes/<name>.md` up to date (what is done, what is next), so work can be picked up again. Commit only your own files, by name.
Don't push. Don't open the Browser pane; use Playwright from `../games-ios/.venv/bin/python` with `channel='chrome'`, headless, and look at your own pictures in `shots/`.

## Painted ahead (since 2026-12-24)
The user asked for far more detail and beauty, so the birds are no longer drawn on the device.
- `src/paint.js` (mine) paints each bird feather by feather from `ART.SP`; it only ever runs in headless Chrome, through `tools/paint.py`.
- `tools/paint.py` writes sheets named `birds-*.webp` in the top folder, because the app's copy step only takes files from there, and `src/sheets.js` with each bird's place in them.
- `ART.cut(id)` gives a promise of a canvas or image: transparent background, bird facing right, `foot` [x, y] from 0 to 1.
- The cards helper owns the `SP` table (build, colours, markings). The drawing code is mine.

## The valley is the board (since 2026-12-24; replaces cards laid on a table)
The user: "way more detail and beautiful" and "a lot more interactive, move away from just showing cards on a table". The rules, move codes, links and tests
don't change. What changes is how a move is made and seen: **you play by touching and moving things in a living 3D valley**, full screen. A card layout is only
ever something you open to read (the field journal).

| In the rules | In the valley |
|---|---|
| Your hand | Birds waiting on a branch across the front of the picture, painted large. Touch one: it looks up, sings, and a small tag shows its cost, points and places. Hold or swipe up: its journal page. |
| Invite | Carry the bird off the branch with a finger. Places it can live in open and glow, with their price in eggs. Let go and it flies the last stretch and settles. Food leaves your basket to pay; if there are several ways to pay, you put the food down yourself. |
| Canopy, take food | Touch the feeding tree. The view glides to a stone with real seeds, berries, grubs, fish and flowers on it. Pick them up; they go into your basket. A nearly bare stone can be shaken to fill again. |
| Meadow, lay eggs | Touch the meadow. The eggs you may lay lie in your hand; put each in a nest that has room. The nests fill up visibly. |
| Shore, draw birds | Touch the shore. Three birds wade there; beckon one over to your branch. Or call into the mist: a shape comes nearer, and then you see who it is. |
| Birds waking | The chorus is yours to play: sweep a finger along the habitat, or touch the birds one after another, newest to oldest, and each sings and does its work. If nobody touches they wake by themselves after a moment, so nothing ever waits on it. This is only how it is shown; the rules have already run. |
| Flock, store, hunt | Small birds gather round their bird; food is tucked into bark; the hunter leaves its perch and comes back with or without its catch. |
| Season goals | Four standing stones with a carved sign. Touch one to read it and see how everybody stands. |
| Other players | Their valleys are along the same river. Touch a name and the view travels there. |
| Lamplight, Hive, Trellis | A lamp hanging over a habitat; a hive where you pour nectar and berry together; a vine whose leaves you touch to climb. |
| Season's end | The sun moves on, the light and plants change, the goal stone lights up. |
| Nothing to do | The place still answers: grass bends away from a finger, water ripples, birds follow it with their heads. |

Rules for this:
- **Every drag has a touch-only way** (touch the bird, touch the place), at 44 px or more, and VoiceOver labels on the page's own invisible buttons.
- **Nothing plays for you.** Glows show what is possible; only a finger makes a move. A move still counts only when the engine accepts its code.
- **Quick when you know the game.** Playback can always be hurried with a touch. A usual turn should take no more touches than the plain table did.
- **The plain table stays** (what `ui2.js` draws now) as the "Simple view" setting, and by itself when a device has no 3D. It is also what the rules tests play on.
- **Private things**: the branch and its birds are the page's own layer, never part of `WORLD`'s model, so the table device and the pass-the-device screen can't show them by mistake.

Birds are **painted puppets**: one richly painted picture on a finely divided sheet that bends, so a bird breathes, turns and lifts its head, puffs up to sing and hops; and a second
flying picture with its wing painted apart, so it can beat. `ART.cut(id)` gives `{perch, fly, wing, foot:[x,y], neck:[x,y], head:[x,y,r], size}`, places from 0 to 1.
Because the branch and the valley use the same puppets, a bird keeps its look from hand to nest.
