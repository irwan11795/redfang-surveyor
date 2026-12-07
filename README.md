# REDFANG SURVEYOR — 12 Worlds

[![Bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/irwan11795/redfang-surveyor/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/irwan11795/redfang-surveyor/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A 2D canvas space-survey game for the [best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200) ($175, top 50 paid). Pilot the survey ship **S.V. KESTREL** across 3 star systems and 12 worlds, chart every world, and outrun the void pirate **REDFANG** before the solar flares find you.

## The run

- **Fly** — thrust, drift, brake. Every burn costs fuel; fuel at zero strands the ship (one emergency reserve: 10 Helium-3 converts to fuel).
- **Scan** — hold scan near a world to chart it. A scan reveals hidden anomalies one by one (credits, Helium-3, Titanium, Xenocrystal) and banks the world's yield at 100%.
- **Decide routes** — scoop free fuel at gas giants (too deep and the hull cooks), refuel safe at Meridian depot, shelter in nebulae when a flare hits.
- **Outrun REDFANG** — the pirate skiff stalks, chases, and rams to steal credits and hull. A gravity slingshot outruns him; a nebula loses his trail.
- **Win** — survey 12/12 worlds. Score is credits + resource value + survey bonus + a time bonus.

## Controls

| Key | Action |
| --- | --- |
| W / ↑ | Thrust |
| A D / ← → | Steer |
| S / ↓ | Brake |
| E or hold Space | Scan |
| Click a world | Autopilot there |
| P | Pause |
| M | Mute |

## Screens

Title · Play · Paused · Survey Complete · Stranded. All art is drawn on canvas, all sound is synthesized WebAudio — no image or audio files, no network, no libraries.

## Play it

```sh
node serve.ts
# open http://localhost:8080/game/
```

## Files

- `main.ts` — the hand-in program (copies `game/` + `screenshots/` to `/output`, writes `dossier.json`)
- `serve.ts` — local static server for play-testing
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `game/index.html` — the page; `game/src/` — one file per job (config, random, world, ship, scan, pirates, input, audio, render, shots, main)
- `screenshots/` — 4 renders of the game's own code (`shots.json` maps each file to its `?shot=` staging)

## License

MIT — see `LICENSE`.
