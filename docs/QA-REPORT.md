# Little Bites — QA report

Everything below was executed in this repository. Commands are reproducible; results are
copied from the actual runs, not estimated.

## What was tested

| Layer | Command | Result |
| --- | --- | --- |
| Types | `npm run typecheck` (`tsc --noEmit`) | clean |
| Unit | `npm test` (vitest) | 36 passed (2 files) |
| End-to-end | `npm run test:e2e` (Playwright, Chromium) | 11 passed |
| Campaign simulation | `node tests/progression.mjs` | 15 days, ending reached, 0 console errors |
| Visual walkthrough | `node tests/qa-screens.mjs` | 21 screenshots in `.qa/`, 0 console errors |
| Production build | `npm run build` | `dist/` written, loads from `npm run preview` |

## Unit coverage (`tests/unit`)

`scoring.test.ts` (19 tests) pins the three-factor evaluation:

- speed bonus decays with patience used, never below zero
- cooking accuracy bands: undercooked, perfect window, overcooked, burnt
- freshness decay while a dish waits in the warmer
- assembly accuracy: right recipe, wrong recipe, missing ingredient, wrong order
- combined satisfaction weights, payment floor, tip multiplier with the sign upgrade
- reputation delta is positive for good service and negative for a wrong dish
- star rating never drops below 1 or above 5

`progress.test.ts` (17 tests) pins progression:

- save/load round trip, version migration, corrupt-save fallback to a fresh profile
- day unlock order and location gating by day
- upgrade purchase: cost deducted, level capped, effects applied
- recipe and cosmetic unlock rules
- achievement triggers are idempotent
- free play after the finale keeps the campaign summary intact

## End-to-end coverage (`tests/e2e/game.spec.ts`)

Each test boots a real Chromium against the dev server, clears `localStorage` and plays.

1. `boots to the title screen without console errors` — canvas present, zero console errors
2. `new game opens the hub and starts a day` — hub on day 1, park selected, day intro plays
3. `cooks, assembles and serves a real order` — a full order from station to customer, money up
4. `shows an assembly error when the wrong ingredient is added` — wrong ingredient is rejected
   with feedback and does not complete the dish
5. `a day ends with a results summary` — stars, sales, tips and new balance
6. `upgrades, recipes and cosmetics can be purchased` — three shop tabs, balance and state
7. `purchased grill upgrade speeds up cooking` — level-3 grill measured faster than stock
8. `progress survives a reload` — day, money and upgrades restored from `localStorage`
9. `pause menu can resume and quit to the hub` — pause, resume, quit
10. `keyboard shortcuts start cooking` — `1`–`4` start stations, `Esc` pauses
11. `canvas follows a window resize` — 1280×720 and 1024×768 keep the HUD usable

## Campaign simulation (`tests/progression.mjs`)

A headless bot plays all 15 days through the real session code (no rendering): it cooks each
component, waits for the perfect window, assembles in ticket order and serves immediately.

```
day  1  served  8  money   ...
day 15  served 32  money 3316
final: state 'ending', achievements 12/12, endingSeen true, errors []
```

Observations from the run:

- Every day's goal is reachable; the bot lost 4 customers across 15 days, all on days 12–13
  (Mountain Night Market, the densest crowd).
- All 12 achievements unlock before the finale, so none are unreachable in practice.
- A skilled run ends with roughly 3.3k coins against ~11k of total purchasable content
  (upgrades, truck tiers, recipes, cosmetics). The campaign therefore asks the player to
  choose, and free play is where the tree gets finished — by design, not by accident.
- Essential upgrades (grill 1, fryer 1, an extra prep slot) cost 120–330, i.e. one to two
  good days, so the power curve never stalls behind a grind wall.

## Visual walkthrough (`tests/qa-screens.mjs`)

The script drives the real UI and captures `.qa/*.png`: title, how-to-play, hub (map, menu,
upgrades, truck, records), day intro, live service, cooking, assembly, results, late-game hub,
beach, night market, settings, achievements, ending. Reviewing these caught:

- sign text clipping on narrow boards (fixed: text now auto-fits its canvas)
- a slab-like soda fountain that read as a wall (redesigned with a splash back and taps)
- a dark, muddy galley interior (brightened walls, added shelf, jars, utensil rail and lights)
- a tutorial line that pointed at a "ring" that did not exist (added a real cook gauge over
  each station)
- low-contrast "Ready to serve" HUD text on the sky
- duplicate toasts stacking on top of each other

## Bugs found and fixed during QA

| Bug | Caught by | Fix |
| --- | --- | --- |
| Pause menu could not be closed with Resume | e2e #8 | modal stack closes the topmost backdrop regardless of its dismiss flag |
| Star rating ignored missed daily goals | visual review | goals add a −0.9 penalty before rounding |
| Menu board clipped to "MENI" | visual review | sign texture measures text and shrinks to fit |
| Cook timing had no world-space feedback | design review | segmented cook gauge, gold target window, red once past |
| Achievements modal trapped the Escape key | manual play | `data-dismiss` only on modals that may be escaped |

## Known limitations

- **Desktop only.** The layout is designed for a mouse at 1024×768 or larger; touch works but
  is not tuned.
- **No localisation.** All copy is English.
- **Audio is procedural.** Music and effects are synthesised with WebAudio, so they vary
  slightly between browsers and are intentionally simple.
- **Free-play balance is not exhaustively tuned.** After the finale the economy keeps
  running; a player who finishes the whole upgrade tree has nothing left to buy but records
  and five-star runs.
- **Rendering quality** is tuned for integrated GPUs (toon materials, one shadow-casting
  light). The low-quality setting drops shadow resolution and pixel ratio.
- **Campaign length** is 15 days of ~2 minutes each; there is no difficulty selector, though
  the events and the crowd ramp provide variety.
