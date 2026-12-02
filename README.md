# Sunpetal Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/ccxiaoba555/sunpetal-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/ccxiaoba555/sunpetal-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete 28-day gardening game for the make.fun "Make the best gardening game" bounty. You tend 20 beds through spring, summer, autumn and winter: plant four original crops, keep the soil watered, clear weeds before they choke growth, harvest when the READY tag pops, and sell at the market stand. Each season has a pick — it grows 30% faster, yields double and sells for 25% more — so the real game is choosing what to plant now against what the season rewards. Rain waters every bed for free — and the morning forecast honestly predicts the night's rain, so you can plan watering around it. Ripe crops wilt after two nights, and winter grows slow but pays 30% more at the market stand. The run auto-saves in the browser, so a refresh or a closed tab never loses your season; when the season ends, whatever is left in the basket makes one final market trip instead of going to waste. Earn 600 coins by Day 28 to become a Master Gardener.

## How to play

- **Seed rack (left):** four crops — Sunpetal (2 days, cheap and quick), Moonberry (3 days, steady), Ember Pepper (4 days, loves summer heat), Cloudmelon (5 days, the big purse). Click a card, or press `1`–`4`, to pick a seed; the BUY button tops up your stock.
- **Beds (middle):** click a bed to plant, water (`5`), harvest (`6`) or shovel (`7`). Plants show four growth stages, a progress bar, and a water drop when the soil is thirsty. The little gardener follows your mouse with the tool in hand.
- **Harvest basket (right):** what you picked, what it sells for today (prices drift daily), and the SELL button. Below it, the season goal tracker and the current season pick.
- **Season calendar (top):** all 28 days, four seasons, the current day highlighted; coins, weather and the goal sit beside it.
- **End Day (`Space`):** the night shift — watered soil grows crops, dry soil stalls them, rain soaks every bed, weeds sprout, ripe crops edge toward wilting. Your can refills every morning.

All art is drawn in code on a canvas (no image files), and all sound is synthesised with WebAudio (no audio files) — the game runs fully offline from static files.

## Run it

```sh
node serve.ts            # serves game/ at http://localhost:8080
```

Or serve the `game/` folder with any static HTTP server and open `index.html`. No build step, no network requests.

## Hand in (make.fun)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`, exactly as the grader rebuilds it. The screenshots in `screenshots/` are real renders of the game, staged reproducibly through `game/src/shots.js` (`?shot=play&seed=7` and friends, listed in `shots.json`). A scripted self-test plays the real rules end to end: `?selftest=1` reports PASS/FAIL in the page.

## Layout

- `game/index.html` — the page and canvas
- `game/src/config.js` — crops, seasons, tuning, palette and layout
- `game/src/random.js` — seeded RNG and daily market prices
- `game/src/state.js` — game state and the player's verbs: plant, water, harvest, clear, buy, sell
- `game/src/simulate.js` — the night shift: growth, moisture, rain, weeds, wilting
- `game/src/render.js` — all canvas drawing: beds, plants, gardener, panels, calendar, overlays
- `game/src/input.js` — mouse hit-testing, keyboard map and tool effects
- `game/src/audio.js` — synthesised sound effects and music
- `game/src/shots.js` — the staged screenshot scenes
- `game/src/main.js` — boot, the game loop, the end-of-day flow, self-test

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=gxmh0hrp&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
