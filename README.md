# Dawnsong

A bird game for one to seven players, on phones, tablets and computers. You look after a corner of a hidden valley at first
light. Invite birds to its canopy, meadow and shore; every bird makes its habitat stronger, and visiting a habitat wakes its
birds one after another, each with its own song and its own gift.

**Play:** https://jeremyeic.github.io/dawnsong/

An original game in a familiar family: its world, birds’ powers and points, goals, words, paintings, songs and music are its own.
The species are real, and so are their names and wingspans.

## A turn
Four seasons, each with fewer turns than the last. A turn is one of four things:
- **Invite** a bird from your hand: pay its food, and eggs for the later places in a habitat.
- **Canopy**: take food from the feeding stone.
- **Meadow**: lay eggs on birds with room in their nest.
- **Shore**: draw birds, from the ones on show or out of the mist.

After the last three, that habitat’s birds wake, newest first. Season goals are compared at the end of each season, secret aims
at the end of the game. The guide in the game has every rule, and short lessons teach it in the valley.

## The short game
Two to five players, under half an hour. No habitats or seasons: your birds stand in one row, and on every turn you invite a bird, take
two cards or lay up to three eggs, and then the whole row wakes from left to right. Cards have a bird on one side and a food on the
other. When somebody’s sixth bird lands, the round is finished and the points are counted. Two goals can be switched on. It has 108 cards
of its own, with their own costs and powers, on the same painted birds.

## What’s in it
- 287 painted birds that breathe, sway, blink and sing, in the valley and on their cards. The 3D valley is the board, and a simple view
  shows the same game flat.
- A full game and a short one.
- One to five players, or up to seven with The Long Table. Alone, you play against each goal’s target.
- Four expansions, each with a switch: Lamplight, The Hive, The Trellis, The Long Table. Any mix works.
- Computer players in three levels, which only know what a player in their seat would know.
- One device passed around, several devices online with a code, nearby in the Pocket Table app, by sound for two, and a spare
  device as the table that never shows a hand. Turn alerts, rematch, and it works without internet.
- All your cards and all the birds on show in one list you can scroll, one touch away at every question.
- Every touch first shows what it would do, and only its button does it. Undo takes back your own steps, one after another, until
  something hidden comes to light or, with other players, your turn ends.

## Work on it
`src/` is the source. `python3 build.py` (needs Pillow) writes `index.html`, `sw.js`, the manifest and the icons at the root, which
GitHub Pages serves. Don’t edit those by hand. `DESIGN.md` has the rules in short, the look, and what each file promises the others.

| File | What it is |
|---|---|
| `src/engine.js`, `src/cards.js` | the rules; the birds, goals and aims as data |
| `src/short.js`, `src/shortsay.js` | the short game’s rules and cards; its words and guide |
| `src/ai.js` | the computer players |
| `src/dawnsong.src.html`, `src/proto.js`, `src/link.js` | the page, move codes, everything between devices |
| `src/world.js`, `src/birds.js`, `src/cardbirds.js` | the 3D valley, and the painted birds brought to life in it and on cards |
| `src/paint.js`, `src/art.js`, `src/art1.js`, `src/art2.js` | how each bird is painted, and what each species looks like |
| `src/sfx.js` | songs, sounds and music, all made in code |
| `src/guide.js`, `src/deep.js`, `src/lessons.js`, `src/learn.js` | the guide, the explanations and the lessons |
| `src/preview.js`, `src/cardlist.js` | the look before every move, and the list of every card |
| `src/ui1.js` to `src/ui5.js`, `src/style.css` | everything you tap: `ui4` is the valley, `ui2` the simple view, `ui5` the short game |
| `bird-*.webp`, `src/places.js` | the finished paintings, and where each one’s parts are |

After changing how a bird looks, run `tools/paint.py` (it repaints only what changed), then `build.py`.
NET, NEAR, SYNC and SND are shared with the other games: change their masters, not this copy.
Card, goal and aim ids are for life once released: add at the end, never reuse one.

## Tests
Rules, without a page: `tests/run_engine.py`, `tests/run_rules.py`, `tests/run_words.py`, `tests/run_ai.py`, `tests/run_balance.py`.
On the page (need Playwright): `tests/e2e.py` devices together, `tests/valley.py` whole games by touch in the valley,
`tests/short_play.py` whole short games by touch in both views, `tests/old_new.py` old games and copies against the new version,
`tests/preview.py` the look before a move, `tests/cardlist.py` the list of every card, `tests/learn.py` lessons and guide, `tests/hidden.py` nothing private shows, `tests/offline.py` no internet and updates,
`tests/sideways.py` the picture when it is opened with an iPhone already sideways,
`tests/rest.py` the picture slows down and rests when nobody touches it, and everything wakes it (`real` also sits out the minute).
