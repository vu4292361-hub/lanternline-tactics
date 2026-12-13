[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/vu4292361-hub/lanternline-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/vu4292361-hub/lanternline-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# 🏮 LANTERNLINE — Tactics of the Ember Pass

A complete original turn-based tactics game for the make.fun "best
turn-based tactics game" bounty. Four lantern-keepers — Bram the
Warden, Sella the Lantern Archer, Ivo the Embermage, Noor the
Mender — fight through **three finite maps** (the Broken Ford, the
Terraces of Smoke, the Last Lantern) against ash raiders, crossbows,
hexers, brutes and finally **Vesskar, Ash Herald**. The campaign
ends: clear all three maps and the pass is yours.

## How it plays

- **Initiative turn order**: every unit acts on its own speed; the
  queue is always visible, fastest first, heroes winning ties.
- **Move + act, in any order**: blue dots show terrain-cost movement
  (pines and terraces cost 2, blackwater and basalt block), red rings
  show attack range, gold rings show ability targets. Hover any foe
  for a **damage preview that explains itself** — cover, flanking,
  high ground, guard and counterattack, each with its number.
- **Terrain matters**: Cinder Pines give −20% cover, High Terraces
  extend ranged units by +1 and +1 damage downhill, Lantern Posts
  heal 3/turn, Ember Vents burn whoever ends a turn on them.
- **Abilities combine**: Shieldwall guards the front line, Piercing
  Volley ignores cover and hits the foe behind, Ember Nova blasts a
  3×3 and sets foes burning, Mend heals and cleanses. Enemies answer
  with reckless rushes, cover shots, knockback slams and kindling.
- **Enemy AI** scores every reachable tile × target: it takes kills,
  focuses the Mender, holds cover and high ground, avoids vents and
  falls back when badly hurt. Misses say why (the log keeps the %).
- Mouse or keyboard: arrows/WASD cursor, Enter confirm, Tab cycles
  foes in range, Q ability, Space wait, M mute, R restart.
  `?seed=N` replays a battle exactly; `?shot=cover|preview|nova|victory`
  stages the screenshot scenes from real positions.

## Run it

Static files only, no build step, no network requests, no external
assets/fonts/libraries — pure canvas/DOM, all art drawn in code,
all sound synthesised with WebAudio on the spot.

```sh
node main.ts serve        # http://localhost:8080
node main.ts --self-test  # headless verification (bot plays battles)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in + dossier.json
```

## Structure

- `game/index.html`, `game/style.css`, `game/main.js` — page shell,
  turn-order queue, unit card, preview panel, input wiring
- `game/src/config.js` — classes, terrain, the three maps
- `game/src/state.js` — the rules: initiative, movement, preview,
  abilities, status, enemy AI, greedy bot
- `game/src/render.js` — hand-drawn board, class silhouettes, overlays
- `game/src/random.js` — deterministic seeded RNG
- `game/src/audio.js` — WebAudio synth effects
- `game/src/shots.js` — screenshot staging from real positions
- `game/src/selftest.js` — headless checks behind `--self-test`
- `main.ts` — make.fun hand-in · `serve.ts` — tiny local static server
- `vendor/makefun-game.ts` — kit library, unchanged
- `screenshots/` — 4 real renders; `1-cover.jpg` is the cover

MIT licensed (see `LICENSE`).
