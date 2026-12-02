# Sunpetal Acres

[![Sunpetal Acres](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/kokorotomo51/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/kokorotomo51/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A gardening game for the [best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty: twenty beds, four original crops, a watering can, and a thirty-day season to garden through.

## How to play

- **Click a bed** to use the tool in hand: plant a seed, water the soil, or harvest a ripe crop.
- **1–4** pick a seed from the pouch, **5** picks the watering can, **B** buys the selected seed, **R** refills the can at the well, **E** ends the day.
- Crops grow at dawn from the moisture their soil holds, and a crop grows an extra step in its favored season. Soil dries a little each morning and carries between days, so water ahead.
- Rainy days soak every bed for free. A ripe crop sells the moment you harvest it, with a bonus in its favored season.
- After day 30 the season ends and your harvest is tallied.

## The crops

| Crop | Days of care | Water need | Favored season |
| --- | --- | --- | --- |
| Sunpetal | quick | moist soil | Spring |
| Moonmelon | steady | wet soil | Summer |
| Cinder Carrot | slow | moist soil | Autumn |
| Starberry | slowest | wet soil | Summer |

## Layout

- `game/index.html` — the page and its canvas.
- `game/src/config.js` — tuning, crops, seasons and geometry.
- `game/src/random.js` — the seeded random source behind the weather.
- `game/src/garden.js` — the rules: planting, watering, harvest, days, seasons.
- `game/src/input.js` — keyboard and mouse.
- `game/src/render.js` — every pixel: beds, plants, panels, screens.
- `game/src/shots.js` — the staged scenes behind `?shot=`.
- `game/src/main.js` — boot, the animation loop, and the self-test.
- `main.ts` — copies the game and screenshots to the output and writes the dossier.
- `serve.ts` — a tiny static server for local play.

No libraries, no network requests, no build step: the game is static files under `game/`, and every picture in it is drawn in code.

## Screenshots

`screenshots/` holds four real renders of the game, staged through `?shot=` scenes that play the garden rules forward: the garden a week in (the cover), the title screen, a harvest morning, and the season's end.
