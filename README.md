[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/tongsang199712-cyber/best-fishing-game-20261213-1200-entry/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/tongsang199712-cyber/best-fishing-game-20261213-1200-entry/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Stillwater Ledger — a day of fishing

A complete fishing game for the browser: three spots on one lake, a
bobber you learn to read, fights that punish mashing, and a ledger that
settles what the day was worth at dusk.

**Play it:** https://tongsang199712-cyber.github.io/best-fishing-game-20261213-1200-entry/game/

## How a day goes

1. Pick a spot — the sheltered **Reeds** (near), the shaded **Lily
   Pads** (mid), or the cold **Deep Channel** (far, needs a longer rod).
2. Hold Space (or the mouse) to charge the cast, release to throw.
3. Watch the bobber and the shadow circling it. On the plunge, hook
   inside the window — early hooks are perfect hooks.
4. Fight the fish: hold to reel, lean ← → against its darts, and ease
   off when the line runs amber, then red. Too much tension snaps it;
   too much slack shakes it free. Strong fish leap.
5. Every catch lands on a card (species, stars, weight, value), joins
   the creel and the species log. Sell the creel at the tackle shop and
   climb the gear tiers — longer rods reach farther water, braided line
   holds more tension, a glow lure draws rarer fish.
6. The light moves from morning to dusk; dusk fish bite differently.
   At dusk the ledger settles: casts, landings, escapes, best fish,
   and the day's total worth.

Eight species live in the lake, from the thumb-sized Mud Minnow to Old
Mossback, the lake's grandfather. Keyboard and mouse both fish.

## Running it

The game is static files under `game/` — open `game/index.html` in a
desktop browser, or serve the folder with `node serve.ts`. The hand-in
program `main.ts` copies `game/` and `screenshots/` to the output
directory and writes the dossier with the kit library.

## Source layout

- `game/src/config.js` — spots, species, gear and timing constants
- `game/src/random.js` — the seeded generator behind every dice roll
- `game/src/input.js` — keyboard and mouse, one shared grip
- `game/src/world.js` — the lake simulation and the day ledger
- `game/src/render.js` — the painter: sky, water, lakebed, fish, line
- `game/src/audio.js` — synthesized lake sounds, no audio files
- `game/src/shots.js` — staged screenshot scenes and the self-test
- `game/src/main.js` — page glue: loop, HUD, shop, overlays

MIT licensed. Built for the make.fun best-fishing-game bounty.
