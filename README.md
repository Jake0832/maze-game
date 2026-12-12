# 🏮 Lantern Labyrinth

[![competition](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Jake0832/maze-game/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Jake0832/maze-game/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

Bounty: https://make.fun/bounty/best-maze-game-20261212-1200 — "Make the best maze game"

Carry your lantern through five hedge mazes at dusk. Each maze is generated
fresh (seeded, braided so loops exist): find the golden keys 🔑, unlock the
glowing EXIT gate, and beat the clock. Your lantern oil drains as you walk,
so the light — and how much of the map you can ink in — shrinks until you
find more oil. Wisps 👻 patrol the corridors and steal 8 seconds (and oil)
on touch; thorn traps 🌵 cost 5 seconds and a limp. Drop chalk ✕ marks to
remember where you've been. Every run is timed and counted: time, steps,
keys, score and map-explored % are always on screen.

## How to play

- **WASD / Arrow keys** — move (smooth, slides along hedges)
- **Shift** — sprint · **Space** — dash
- **Mouse click / C** — drop or pick up a chalk ✕ mark (limited supply)
- **R** — restart maze · **P / Esc** — pause · **M** — mute · **Enter** — start / next
- **1–5** on the title screen — pick an unlocked level

Levels grow from 15×11 to 29×19 with more keys, wisps and traps. Score comes
from keys (+300), star shards (+150), oil (+50) and a time bonus against par.

## Run it

Static files, no build, no network: open `game/index.html` in a browser, or
serve the folder. Screenshot scenes: `game/index.html?shot=cover|title|complete|dark`.

`node main.ts` (Node 22+) copies `game/` and `screenshots/` to
`MAKEFUN_OUTPUT_DIR` (else `/output`) and writes `dossier.json` via the
vendored make.fun library. Running it twice is byte-identical.

## Files

- `main.ts` — entry point: copies game + screenshots, writes the dossier
- `vendor/makefun-game.ts` — make.fun dossier library (copied unchanged)
- `game/index.html` — page shell (1280×720 canvas)
- `game/src/config.js` — palette, level table, tuning constants
- `game/src/maze-gen.js` — seeded maze generation, distances, shortest path
- `game/src/input.js` — keyboard + mouse
- `game/src/player.js` — keeper movement/collision, wisp AI
- `game/src/render.js` — all board art drawn in code (hedges, gate, lantern)
- `game/src/minimap.js` — the map that fills as you explore
- `game/src/hud.js` — big timer/steps/keys/score, title/pause/complete screens
- `game/src/audio.js` — Web Audio synthesized sound effects
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — game state, update loop, pickups, penalties
- `screenshots/` — 4 real renders (cover first)

MIT licensed. All art and sound are generated in code; no external assets.
