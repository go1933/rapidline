# RAPIDLINE

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/go1933/rapidline/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/go1933/rapidline/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Fish before the river takes the spot.** Your raft drifts down a red-rock
canyon on one daylight clock: four 90-second stretches from Dawn Calm Pool to
Dusk Take-out Flats. Every eddy slides downstream as you pass it — a featured
spot fish bites at half rate while you drift by, and full rate only if you
**anchor**: exactly 2 held casts, paid for with exactly 16 seconds of the same
daylight you need to reach the take-out. The clock is held during a fight, so
the choice is priced in casts, never in fight seconds.

![Cover — the anchor-or-drift dilemma, priced live](screenshots/01-cover-dilemma.jpg)

## The decision at the heart of the river

At the Midday Rapids eddy a Golden Mahseer (620c, once per run) holds behind
the boulder, while the Gorge Trout order (600c for 2, crate-paid only when
filled) runs in the first 48 seconds of the next stretch. The game prices both
choices live from the same bite table your casts roll against, with 85% fight
success inside every probability:

- **Deep Jig in the eddy:** anchor 2 casts at 18% + Gorge 4 casts at 24% →
  **EV 287c**; drift 1 cast at 9% + Gorge 6 casts → **EV 260c**. Anchor wins,
  by 9.5% — close enough to think.
- **Spoon in the current seam:** anchor 2 at 12% + Gorge 4 at 32% → **EV
  300c**; drift 1 at 6% + Gorge 6 → **EV 342c**. The right choice flips with
  your lure and lane, and the atlas (Tab) shows the full arithmetic.

![The Mahseer leaping, decision chips still on screen](screenshots/02-mahseer-fight.jpg)

## How to play

- **One clock.** A cast cycle costs 8s of daylight, rowing lanes 3s, an anchor
  16s. Stretch pips, daylight left and take-out margin all read off the same
  HUD clock.
- **Targeted casts.** Pick a target species (Q/E), a lane (A/D: left eddy,
  center current, right eddy) and a lure band (1–3: popper, spoon, deep jig).
  The target card prints the exact bite % per cast for your current read.
- **Market orders.** Order fish go in the crate and pay only when the order
  fills; everything else sells per fish. Orders expire when their stretch
  slides past.
- **Fights you can read.** Hold SPACE to reel, release while the fish runs,
  steer with A/D when it dives for the boulder. Tension in the red too long
  snaps the line.
- **Three runs, one codex.** 20 species across the four stretches, a take-out
  audit after each run, and a shop (long anchor, smooth reel, market creel,
  guide boots) between runs. Lines (L) trade bite rate against tension.

![River atlas — stretches, codex and the EV arithmetic](screenshots/03-river-atlas.jpg)
![Take-out audit and shop](screenshots/04-takeout-audit.jpg)

## Controls

- **SPACE** hold/release cast · hook on BITE · hold to reel (mouse hold works too)
- **A / D** row between lanes · steer in a fight
- **F** drop anchor · **Q / E** cycle target · **1–3** lure · **L** line
- **TAB** river atlas · **ENTER** next run at the audit · **M** mute
- Click the dilemma chips, gear rows and shop items directly.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
node --test tests/rules.test.mjs
```

Plain static files, no dependencies, no network: `game/index.html` plus ES
modules under `game/src/`. `?seed=` reproduces a run; `?shot=cover|fight|atlas|audit`
stages the screenshot states through the same world functions a player
reaches. Sound is synthesised WebAudio after the first input.

## Layout

- `game/src/world.js` — clock, casts, anchors, orders, dilemma EV
- `game/src/fight.js` — behaviour telegraphs and tension
- `game/src/render.js` / `hud.js` — canyon scene, panels, atlas, audit
- `main.ts` / `vendor/` — the make.fun entry harness and dossier builder
