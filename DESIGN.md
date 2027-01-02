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

## More birds (from set b, bit 16)
Ids are frozen, and a game under way keeps the deck it began with. So the new birds are ordinary rows in `CARDS` with `x:16`: a new game always
has bit 16, a game from before doesn't, and nothing in the engine changes. On the wire the set letter says it: `a` the first 224 birds, `b` with
bit 16, `s` a short game. A copy that doesn't know a letter says "Update needed". Ids and species, in this order, all with `x:16`:

69 Blue-and-yellow Macaw, 6a Sun Parakeet, 6b Eclectus Parrot, 6c Crimson Rosella, 6d Eastern Rosella, 6e Australian King Parrot, 6f Pink Cockatoo,
6g Saddle-billed Stork, 6h Golden Parakeet, 6i Keel-billed Toucan, 6j Collared Aracari, 6k Agami Heron, 6l Elegant Trogon, 6m Cuban Trogon,
6n Cuban Tody, 6o Purple Gallinule, 6p Violet-tailed Sylph, 6q Marvellous Spatuletail, 6r Booted Racket-tail, 6s Ruby-topaz Hummingbird,
6t Crimson Topaz, 6u African Pygmy Kingfisher, 6v Spangled Cotinga, 6w Pompadour Cotinga, 6x Red-capped Manakin, 6y Blue Manakin,
6z Green-headed Tanager, 70 Golden Tanager, 71 Painted Stork, 72 Masked Crimson Tanager, 73 Red-legged Honeycreeper, 74 African Pygmy Goose,
75 Swallow Tanager, 76 Green Jay, 77 Blue Jay, 78 Indigo Bunting, 79 Prothonotary Warbler, 7a Wood Duck, 7b Splendid Fairywren, 7c Rainbow Pitta,
7d Indian Pitta, 7e Rainbow Bee-eater, 7f Southern Carmine Bee-eater, 7g Red-crested Turaco, 7h Great Blue Turaco, 7i African Emerald Cuckoo,
7j Golden-breasted Starling, 7k Violet-backed Starling, 7l Purple Grenadier, 7m Wilson’s Bird-of-paradise, 7n King Bird-of-paradise,
7o Blue Bird-of-paradise, 7p Flame Bowerbird, 7q Lady Amherst’s Pheasant, 7r Temminck’s Tragopan, 7s Nicobar Pigeon, 7t Rose-crowned Fruit Dove,
7u Orange Fruit Dove, 7v Long-tailed Broadbill, 7w Asian Fairy-bluebird, 7x Red-billed Blue Magpie, 7y Collared Kingfisher, 7z Mrs Gould’s Sunbird

## The short game (bit 32; bit 64 adds the two goals)
Under half an hour, two to five players, any of them the computer. No seasons, habitats, dice, aims or expansions. The rules live in
`src/short.js`; `E.newGame/legal/apply/score` hand over to it when `x & 32`. The normal game's code path stays as it is.
- **Cards have two sides**: a bird, and one food on the back (`backOf(id)`, fixed by the id for ever). In your **reserve** a card is one or the
  other for good. Reserves lie open: everybody sees them, so no device has to be passed face down.
- **On show**: four birds (`S.show`) and four foods (`S.tray`, the tops of four piles; `S.pile` are the cards themselves, whose birds nobody knows).
  A food taken is replaced at once, a bird only when the turn ends.
- **Setup**: six cards each; two become birds, the other four are food. One egg in everybody's nest (`p.nest`). Who begins (`S.first`) is drawn by lot.
- **A turn**: one of three things, begun by touching what you want: **invite** a bird from the reserve to the right end of your **flock**
  (`p.beds[0]`, up to six) for its food and eggs; **take two cards**, any mix of birds and foods on show; **lay up to three eggs**, each on a different
  bird with room. Any two foods stand in for one you lack. Then every bird of your flock that sings `visit` ("Every turn") wakes, left to right,
  the one just invited too. Anything a power offers may be skipped (`n`); skipping what a power costs drops the rest of it. `always` birds help all
  the time. Then the birds on show are filled up.
- **The end**: when somebody has six birds the round is finished, so all have had the same number of turns. The same when a place on show can't be
  filled any more, because deck and discards are empty (`last` with `dry`).
- **Score**: points on birds, eggs (the nest's too), flocked cards, and with goals 1 for each egg on a bird that fits a goal (twice if it fits both).
  Ties: most cards left in the reserve, then shared.
- **Short cards** are rows of their own in `src/short.js` (`SHORT`), ids from `p0`: `[id, art, cost, pts, eggs, pow]`. `art` is the id of the bird in
  `CARDS` that lends its name, picture, song, wingspan and nest. In `cost` a letter `e` is an egg. A bird's power works every turn here, so costs,
  points and powers are weighed anew. `C[id].art` is there for short cards; whoever looks up a picture, a song or a size uses `C[id].art||id`.
- **Move codes**: `k..0` the two birds kept (a bit mask), `d0`-`d3` a bird on show, `p0`-`p3` a food on show, `e0j` an egg on bird j, `e10` the nest's
  egg (only to pay with), `i<id>0<food>` invite, `n` enough, `y`/`n`, `h<id>` / `f<food>` a card from the reserve.
- **Effects here**: `take fs` a food on show among these (`*` any); `flock fs` the same, but under this bird; `bird` one of the birds on show; `hunt cm` a bird on show
  smaller than that, under this bird; `egg where n` (me, any, left, right, or a nest); `eggs nest n` n in every nest of that kind; `swarm deck` / `swarm hand`; `pay f` / `pay e`, then the rest;
  `all effect` everybody, without a question. `always` powers have `is`: `[key, food or number]`, listed in `short.js`.
- **On the page**: `src/ui5.js` has its screens and `src/shortsay.js` its words. The shared screens ask `short()` and hand over. Nothing in a reserve is
  hidden; what stays secret is the deck and the bird behind each food on show (`S.pile`), so taking a food can't be taken back once a new one lies in its place.
- **Between devices**: a turn alert's link always has the game's code as `g=`: the app and the relay know the game by it. With a newer card set it also has `j=` (the code again),
  `v=` (set letter) and `c=` for the number of players instead of `n=`. A copy from before finds no `n`, looks the game up by `j` and asks for an update.
- **In the valley** the short game has its own place by the lake: a bough for birds 1 to 3, one for 4 to 6, the birds on show on stones, the foods on lily pads.
  On upright pages the foods lie in a row below the visitors, on broad or short pages to their right (`tall`/`broad`, `notes/world.md`).

## Birds on cards move (`src/cardbirds.js`)
`LB` finds every `.bp` picture on screen (up to 16), makes the same living bird the valley uses (`BIRDS.make`) and draws them all on one small WebGL surface,
30 times a second; each card copies its piece. It slows down and rests by the same rule as the valley; only a flying bird has full speed. The still picture stays without WebGL, with reduced motion, or if the surface is lost. A card drawn again
keeps its bird's pose. `sing()` makes the card's bird sing too. Touched, a bird takes off (`LB.fly`), circles over the page on a small canvas of its own and lands
wherever its picture is by then: its card, an opened page, or the place the move took it to. The move itself never waits for it.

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
| `src/art.js` | the species table `SP` (cards helper) and the old drawn birds |
| `src/paint.js`, `src/birds.js`, `tools/paint.py` | painted birds, main session |
| `src/sfx.js` | bird songs, sound and music, made in code |
| `src/guide.js`, `src/lessons.js`, `src/deep.js` | guide, lessons, explain everything |
| `src/learn.js`, `src/link.js` | main session: lessons and guide on screen; joining, hosting, rematch, links between devices |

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
Every card needs an entry in `ART.SP` (cards helper). `ART.bird(id)` and `ART.picture(id, habitat)` are the old drawn birds: stand-ins until `BIRDS` has a painted one.
Powers use only the engine's effects. A new effect is a request to the main session, not an edit.

### WORLD (`src/world.js`; THREE is r170, a global)
The valley, on `#world`, a full-screen canvas behind the page. It is the board: it shows the garden being looked at, says what a finger is on, and acts out what happened. It knows no rules.
- `init(canvas, {gfx:'auto'|'low'|'high', still:bool, onMove})`, `gfx(level)`, `resize()`, `pause(bool)`, `frame({x,y,w,h})`: the part of the page left free for it
- `sync(model, {quiet})`: show this. model = `{seat, colour, first, x, season, lamp, beds:[[bird, ...] x3], tray:[], show:[card id|null x3], deck:number, basket:{s,b,g,f,n,h}, goals:[{state:'past'|'now'|'next'}x4], trellis:null|{cols, leaf}}`
- `offer(list)`: what can be touched now, as `[{kind, b, j, i, k}]`. Only these glow. An empty list means nothing does.
- Kinds, the same everywhere: `bed`(b), `spot`(b, j), `bird`(i), `food`(k = place in the tray, `h` 0|1 for one half of a two-food piece), `shake`, `wader`(k 0-2), `mist`, `stone`(k 0-3), `hive`, `leaf`(k), `lamp`
- `pick(x, y) -> {kind, b, j, i, k, h} | null`; `at(kind, a, b) -> {x, y, r}` in page pixels, for labels, invisible buttons and tests. Something on offer wins over something that isn't when a finger is near both. Nothing on offer may have r under 22.
- `play(fx, {from:{x,y}}) -> Promise`: act out one fx, at most 1.2 s each, 3 s for `season` and `over`; `rush()` finishes at once. `from` is where a bird leaves the page's branch. An fx without `c` is private: show a shape in the mist, never guess.
- `home(ms)`, `board(ms)`, `look(0|1|2|'tray'|'show'|'goals'|'trellis', ms)`, `bird(i, ms)`; `drag(dx, dy)`, `zoom(k, x, y)`, `release()`
- `touch(x, y)`: the place answers a finger (grass bends, water ripples, birds look). `lift(i|null)`: one bird looks up
- `seen() -> [card id, ...]`: every card id it was ever handed since the page opened. Leak tests read it.
- `branch([{c, can, sel}]|null)`: the birds in this player's hand, on a branch across the front, drawn as its own small scene in the strip given by `frame2({x,y,w,h})`. Pick kind `hand`(k). The page only calls it when this screen may see that hand; `seen()` logs those ids too.
- **It rests (since 2027-01-01, to spare the battery).** Full speed only while something happens: a finger, a journey of the view, an fx, building. With only wind, water and the
  birds' small movements it is 30 pictures a second, 15 after 20 seconds without a touch or a move, and none after a minute. Behind a page (`init`'s `behind()` says so) 10, and none after ten
  seconds. In the last 2.5 seconds the breeze drops and the birds hold still (`lull`). Ambient movement runs on `time` and `air`, which pass only while pictures are drawn, never on the real
  clock, or it would jump after a rest. **Whatever sets `dirty` must also call `wake(ms)`**, or a picture at rest never shows it. Only full-speed pictures judge how quick the device is;
  after building it stays at full speed until the first round of judging is done (`trial`), or a slow device would never be found out.
### BIRDS (`src/birds.js`, main session): the painted birds, alive
The paintings are made ahead (see "Painted ahead"); here they breathe, turn their heads, blink, peck, sing, hop and fly. Real 3D models were tried on 2026-12-24 and dropped: they looked like toys beside the paintings.
- `BIRDS.make(id) -> bird`, at once; `bird.ready` when its picture is there. `BIRDS.make(null)`: a dark shape of no known kind. `bird.obj` is a THREE.Group, feet at 0,0,0, about 1 tall for a songbird (0.84 to 1.7). `obj.rotation.y` says where it is heading (+x at 0).
- `bird.tick(dt)`, `look(vec3|null)`, `sing(seconds)`, `hop()`, `peck()`, `sit(bool)`, `fly(bool) -> Promise`, `free()`
- `BIRDS.view = camera` (paintings turn to it, upright), `BIRDS.tint(colour)` for season and time of day, `BIRDS.wind(0..1)` for how hard the breeze ruffles their feathers and sways them, `BIRDS.still` for reduced motion
- `BIRDS.picture(id, px) -> Promise<canvas>`: the standing bird by itself, for the journal and the simple view
- They carry their own light, a low sun from the upper right, and ignore lamps. One draw call standing, three flying. One picture a bird, `bird-<id>.webp`, at most 1024x512, loaded only when that bird is in view.
### SFX (`src/sfx.js`; WebAudio, made in code)
`init()`, `unlock()`, `play(name, {v, pan})`, `song(cardId, {v, pan, when}) -> seconds`, `place(0|1|2|null)` the sounds of the habitat being visited, `chorus(ids)` a habitat's birds together as a season begins, `music('home'|'dawn'|'day'|'late'|null)`, `on(bool)`, `musicOn(bool)`, `hold(bool)`.
Every bird has its own song, after the real one's shape: pitch, rhythm, trill, rasp, whistle. Songs in one habitat sit in one key so a chorus is lovely.
Names: tap, no, turn, join, food, pay, egg, unlay, draw, store, flock, hunt, miss, invite, move, brew, roll, goal, season, over, page.
### AI (`src/ai.js`)
`AI.view(S, w)`: what that seat may know (others' hands and aims, the deck and its order hidden). `AI.move(view, level 0-2, budgetMs) -> code`, always legal, the same for the
same view when `budgetMs` is null. `AI.advice(view) -> [{code, why}]`, up to three. It plays by calling E, never by its own copy of the rules.
### GUIDE, LESSONS, DEEP
`GUIDE.html({x, n})`, `GUIDE.toc`, `GUIDE.card(id)`: built from the data, so a changed number changes the words. `LESSONS = [{id, title, gid, n, x, steps:[{say, at, want, reply}]}]`.
`DEEP.power(pw)` a power in plain words, `DEEP.can(S, w)` what each action does now, `DEEP.why(S, code)` why something isn't possible, `DEEP.did(S, fx)` what just happened.

### Pictures and versions (`build.py`)
The page knows where each bird's parts are on its exact picture, so page and pictures must match. `build.py` puts every picture's fingerprint in `BIRDV`, and the page
asks for `bird-<id>.webp?v=<fingerprint>`. The service worker keeps them in their own store, `dawnsong-birds`, across updates: an update downloads only the birds that
changed. After about 20 seconds the website fetches the rest quietly so a game works without internet (not on a device that saves data). `tests/offline.py` checks all this.

### Every card at once (`src/cardlist.js`, since 2026-12-27)
The user: "When choosing birds to keep have button to show all cards (scroll if needed)", "if you hunt etc is there also the birds on show button", "Also a button to show all cards in hand".
- `cardsB()` puts the same two buttons in the same place at every question of both games: "Your cards N" ("Show all N cards" while choosing the first birds) and "Birds on show N".
- They open `SHEET.cards`: two tabs, one row for each card with everything on it, and a footer that never scrolls away. Touching a row does what touching the bird itself does (keep or let go, look at a
  catch or a card to give, choose whom to invite), so nothing here makes a move but the look's own button. The round i opens the bird's page and Back leads to the same place in the list.
- `handW()` decides at every drawing whose hand may be shown: never before a passed device has changed hands, never on a table, never another player's. `tests/hidden.py` opens both tabs all through its games.
- `renderLayer` keeps the scroll position when the same list is drawn again; `inSight` keeps the touched card visible when the footer grows. Tests: `tests/cardlist.py [WxH]`.

### A look before every move, and Undo (`src/preview.js`, since 2026-12-27)
The user: "Always have a preview before an action like taking food don't just take immediately."
- What a finger meets has `data-act="pick"`: it sets `ui.pre` and shows what the move would do (`about(code)`: words and numbers before and after). Only a button with `data-act="code"`
  makes the move. A second touch on the same thing never does. ×, a touch elsewhere and Escape leave it. Dragging a bird or an egg ends in the same look.
- The gate stands **in front of** `act()`, never inside it: computer players, lessons, tests and the app's own bots call `act(code)` as before.
- Two guards against slips (`src/ui3.js`): a touch counts only for the thing it began on, and a look's button answers after `LOOK_MS`. Tests have to wait that long before they press.
- **Undo** (`whyNotBack`, `P.news`): your own steps in your own turn (alone, also in the turn before), one after another, up to the first that brought something hidden to light (season, luck, a card). Always in the
  same place; pale when it can't, and then a touch says why. The step itself (`u`) is the one older copies already know.
  At most `UNDOS` a game, because move numbers between devices end at 1295.
- **The view comes back by itself** `BACK_MS` after the last drag or zoom (`goBack` in `src/ui4.js`), but not while a look, a sheet or a finger is there. There is no button for it.

### Panels over the valley (`src/ui4.js`)
A panel never covers a bird that can be touched: while eggs are laid, given back, or a bird moves or climbs, the branch steps aside and the panel takes its place (`q-low`).
`tests/valley.py` plays by touch and reports anything covered or blocked, at any screen size and with any expansions.

### Pocket Table's screens (since 2026-12-28; the contract is `../games-ios/docs/LAYOUT.md`)
The user: "improve the layout for all games in iPhone Duo still show the time/status bar but take full screen and make sure it doesn't overlap any buttons. In large screen try to fit more horizontally for each game. Also to app Home page add list of all ongoing games."
- **The clock corner** (`--sbox-r` or `--sbox-l` wide, `--sbox-h` high; `window.__sbox`; the event `sbox`): nothing to touch or read lies under it, the valley's picture may. The top bar and the home bar keep beside it,
  the simple view's garden too (on the shut Duo), a pop-up that would reach it starts below it, toasts keep beside it, the title on home comes down. In the valley `clearOf()` (`src/ui4.js`) frames the places
  to touch beside or below it, whichever leaves the bigger frame, and `dodgePanel()` moves a panel that grows up that far to its side. `sboxed` on `<html>` lets the players' row wrap instead of running under it.
  Without the corner every value is 0: nothing moves on phones or on the website.
- **Wide sideways screens** (900 px and wider, over 500 high): the simple view's garden and hand side by side, as the sideways-phone rules do; home in two columns (title, Carry on, Join and Your games on the
  left, New game on the right with its expansions two by two). Upright tablets keep one column.
- **Games in progress**: `ONGOING`, the first thing in the UI block of `src/dawnsong.src.html`, makes the list from the saved games with `P.replay`, `E` and `NEAR` only. It is told at start and 250 ms after
  each `LS.set('games')`. `?applist=1` tells it and stops before anything else runs. `window.__openSaved(gid)` and `?open=<gid>` open a saved game as its Open button does; lessons are never listed.
  A game by sound counts as Nearby.
- **Deleting** (2026-12-29, LAYOUT.md section 4): every list says `canDelete: true`. `ONGOING.forget(games, gid, save)` is the one delete: Delete in Your
  games (`delGame` in `src/ui3.js`), `window.__deleteSaved(gid)` (the open game goes home first; another open game stays and keeps its time) and
  `?appdelete=<gid>` (before anything else runs; it tells the list once and stops; the website ignores it). The game goes from the saved games and its
  NEAR marks with it (`NEAR.keep`); nobody is told and the alert topic stays, as it is this device's own. With `?applist=1` or `?appdelete` a
  `visibilitychange` goes no further, so NEAR never tells the app an empty alert topic from that hidden page.
- **The app's sound settings** (section 5): `sounds()` in `src/ui3.js` switches SFX on only when `prefs.fx`/`prefs.music` and `window.__appAudio` both
  allow it, and runs again on `appaudio`. Settings says "Off in Pocket Table’s settings" under a switch the app has turned off. tests/e2e.py `app`, `audio`.
- **One name for every game** (section 6): `appName()` in `src/link.js` makes a non-empty `window.__appPlayer.name` this device's `myName`, cleaned by
  `P.cleanName` as the name box cleans it and saved as `LS 'name'`, and puts it in the box unless it is being typed in; again on `appplayer`. Games already
  started keep their names. `readName()` tells the app `{op:'name'}` 700 ms after the typing stops, when the name is new and not empty; a saved name is told
  once at start while the app's is "". The Names sheet of a one-device game tells nothing. Only with `__appPlayer`, so the website and older apps hear
  nothing. tests/e2e.py `name`.

## Working together
Edit only the files you own. Keep `notes/<name>.md` up to date (what is done, what is next), so work can be picked up again. Commit only your own files, by name.
Don't push. Don't open the Browser pane; use Playwright from `../games-ios/.venv/bin/python` with `channel='chrome'`, headless, and look at your own pictures in `shots/`.

## Painted ahead (since 2026-12-24)
The user asked for far more detail and beauty, so birds are no longer drawn on the device. `src/paint.js` paints each one feather by feather from `ART.SP`, only ever in headless
Chrome, through `tools/paint.py`, which writes `bird-<id>.webp` in the top folder (the app's copy step only takes files from there) and their places into `src/places.js`.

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
| Birds waking | The chorus is yours to play: sweep a finger along the habitat, or touch the birds one after another, newest to oldest, and each sings and does its work. If nobody touches they wake by themselves after a moment. Sweeping only hurries what is being shown; it never holds anything up. When a power needs a choice, the chorus pauses for it and goes on after. |
| Flock, store, hunt | Small birds gather round their bird; food is tucked into bark; the hunter leaves its perch and comes back with or without its catch. |
| Season goals | Four standing stones with a carved sign. Touch one to read it and see how everybody stands. |
| Other players | Their valleys are along the same river. Touch a name and the view travels there. |
| Lamplight, Hive, Trellis | A lamp hanging over a habitat; a hive where you pour nectar and berry together; a vine whose leaves you touch to climb. |
| Season's end | The sun moves on, the light and plants change, the goal stone lights up. |
| Nothing to do | The place still answers: grass bends away from a finger, water ripples, birds follow it with their heads. |

Rules for this:
- **Every drag has a touch-only way** (touch the bird, touch the place), at 44 px or more, and VoiceOver labels on the page's own invisible buttons.
- **Nothing plays for you.** Glows show what is possible; only a finger makes a move. A move still counts only when the engine accepts its code.
- **Quick when you know the game.** Playback can always be hurried with a touch. Since 2026-12-27 every move takes one touch more, for its preview: that was asked for.
- **The plain table stays** (what `ui2.js` draws now) as the "Simple view" setting, and by itself when a device has no 3D. It is also what the rules tests play on.
- **Private things**: the branch and its birds are the page's own layer, never part of `WORLD`'s model. What `WORLD` is asked to act out goes through one filter in `ui1.js` (`open4`), which takes the
  card id out of anything this screen may not know: a bird drawn from the deck, a card given up or tucked away. Tests read `WORLD.seen()` on the table device, the pass-the-device screen and other seats.
- **Both views end in the same `act(code)`.** Tests play the valley too, by touching the places `WORLD.at()` gives.

Birds are **paintings that move**: each on a finely divided sheet that bends, with a second painting for flight and two wings on hinges. See BIRDS above.
