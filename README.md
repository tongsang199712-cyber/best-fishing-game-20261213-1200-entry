# best-fishing-game-20261213-1200-entry

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/tongsang199712-cyber/best-fishing-game-20261213-1200-entry/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/tongsang199712-cyber/best-fishing-game-20261213-1200-entry/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Stillwater Ledger — a day of fishing.** One lake, one day from dawn to dusk, eight kinds of fish. Aim and charge the cast, read the nibbles (they lie), set the hook on the plunge, then fight the fish home: hold to reel in the green, ease off before the red snaps the line, and steer with its darts instead of against them. Every catch goes in the ledger — species, weight, value, personal bests — and the creel sells at the tackle shop, where rods, bait, line and a landing net change what the next cast can reach. Three spots (the Reeds, the Deep Channel, the Lily Pads) hold different fish, cast depth matters, and dusk wakes the Dusk Bass and the legendary Starfall Trout. Static files only: no build step, no network, procedural WebAudio sounds.

## Run it

```sh
node serve.ts
# then open http://127.0.0.1:8080
```

Hand the entry in (writes `out/dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How it plays

- **Cast** — aim with the mouse or ↑ ↓, hold Space / mouse to charge power, release to cast. Short casts meet the shallows; long casts reach the far band.
- **Read the bobber** — nibbles dip it gently and mean nothing; the plunge (splash, red "!") is the bite. Hook inside the window or the fish spits the bait — hook in the first blink for a perfect hook and the fish starts the fight already tiring. Every landed fish is graded on the catch card: rarity stars and a size class from Small to Whopper.
- **Fight** — hold to reel. Tension in the green tires the fish fastest, red snaps the line, slack shakes the hook free. When the fish darts ◀ or ▶, hold that arrow to ride the run.
- **Spots & time** — keys 1/2/3 move between the Reeds, Deep Channel and Lily Pads; the sun crosses the sky and dusk changes what bites.
- **The ledger** — eight species with weights, values and personal bests; sell the creel, buy tackle that lengthens the cast, widens the hook window, softens tension and draws rare fish; the day ends with a graded summary of what it was worth.

## Source layout

- `game/src/config.js` — species, spots, tackle shop, gear effects, day clock
- `game/src/random.js` — seeded randomness (the same seed stocks the same lake)
- `game/src/world.js` — the day: casting, fish AI, bites, the fight, log and shop
- `game/src/render.js` — canvas painting: sky, water, dock, species portraits
- `game/src/input.js` — keyboard and mouse: aim, charge, reel, steer
- `game/src/audio.js` — procedural WebAudio plops, splashes and reel clicks
- `game/src/shots.js` — screenshot staging and the built-in self-test (`?autotest=1`)
- `game/src/main.js` — boot, HUD, overlays, frame loop
- `main.ts` — hands the game in with the vendored dossier library

---

<sub>Entered on [make.fun](https://make.fun/?ref=3gwxxc2m&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
