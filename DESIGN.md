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
| 4 | The Trellis | One shared vine. Inviting a bird lets you climb to a touching leaf for its gift; your longest climb scores. |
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
