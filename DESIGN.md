# Gossamer: design brief

An engine-building card game for one to five players on phones, tablets and computers. Each player tends one bed-lined
glasshouse at dusk and invites insects into it: moths, butterflies, beetles, bees, dragonflies and their neighbours.
Every creature makes one of your three beds stronger, and visiting a bed wakes everyone who lives there.

**Everything here is ours**: name, world, card list, costs, points, powers, goals, words, drawings, sound. The kind of game
is a familiar one; the content is not taken from any published game. Don't look up or copy another game's cards, tables of
values, board, icons, art or wording. Species are real; facts about them are common knowledge told in our own words.

## The rules in short
- Four seasons. Each has fewer turns than the last, so early turns build and late turns pay. Numbers live in `engine.js`.
- A turn is one of four things:
  1. **Invite** a creature from your hand: pay its food, and eggs for the later places in a bed.
  2. **Canopy**: take food from the flower tray (shared dice).
  3. **Meadow**: lay eggs on creatures with room in their shelter.
  4. **Pond**: draw creatures, from the three on show or the deck.
- 2 to 4 get better with every creature in that bed. Then its creatures wake one by one, from the newest back to the first.
- **Foods**: nectar, leaf, pollen, fruit, grub. Any two foods stand in for one you lack.
- **Shelters**: burrow, comb, silk, curl (a rolled leaf), or any. Each holds a number of eggs.
- **Powers** by when they work: `visit` (its bed is used), `arrive` (once, when invited), `watch` (on someone else's turn,
  once between your turns), `season` (at each season's end), `last` (after the final season).
- What powers do: gain food, lay eggs, draw, store food on a creature, swarm (tuck a card beneath), hunt (turn over the
  deck's top card and catch it if its wings are small enough), trade, move beds, repeat, share with everyone.
- **Season goals**: four on show, one a season, scored by comparing gardens. **Aims**: secret, scored at the end.
- **Score**: creatures + aims + season goals + eggs + stored food + swarmed cards. Ties: most food left, then shared.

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
Blue hour under old glass: deep teal and plum shadow, warm lamps, wet leaves, wings that catch the light. Creatures are the
brightest thing on screen. Titles in "Cormorant Garamond", everything else in "Figtree". Touch targets 44 px or more.
Phones first: 393x852, 360x640, 852x393 sideways, then 820x1180 and 1180x820.
Say "device", not "phone". Text is short, plain and says what to do.

## Files and who owns them
| File | What |
|---|---|
| `src/engine.js`, `src/gossamer.src.html`, `src/ui*.js`, `src/style.css`, `build.py` | main session |
| `src/cards.js` | creatures, goals and aims, as data |
| `src/ai.js` | the computer players |
| `src/world.js` | the 3D glasshouse |
| `src/art.js` | drawn creatures for the cards |
| `src/sfx.js` | sound and music, made in code |
| `src/guide.js`, `src/lessons.js`, `src/deep.js` | guide, lessons, explain everything |

`build.py` folds it all into one page: plain scripts in one scope, no imports, and never the text `</script`.
NET, NEAR, SYNC and SND are shared with the other games: change their masters, not this copy.
