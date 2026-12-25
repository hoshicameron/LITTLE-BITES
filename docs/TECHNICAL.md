# Little Bites — technical notes

## Stack

- **Vite 5** for the dev server and the production bundle.
- **TypeScript 5** in strict mode, no framework.
- **three.js r169** for all rendering. Everything is procedural geometry and
  `MeshToonMaterial`; the only binary assets are two variable font files.
- **Vitest** for pure-logic tests, **Playwright** for browser tests.

There is no physics engine, no animation system beyond hand-written easing, and no asset
pipeline: `npm run build` produces a static `dist/` of about 700 kB (gzip ~200 kB).

## Module map

```
src/
  core/
    types.ts      domain types: recipes, orders, customers, progress, cosmetics
    progress.ts   save/load, derived stats, purchase and unlock rules
    scoring.ts    pure functions: cook quality, service score, payment, reputation
    audio.ts      WebAudio synthesiser + music sequencer
  data/
    recipes.ts    10 recipes, ingredient labels, station specs
    customers.ts  10 archetypes, dialogue lines, critic
    upgrades.ts   8 equipment upgrades with cost and effect
    locations.ts  4 locations: palette, price/crowd multipliers, unlock day
    days.ts       15 day definitions: goals, events, reward
    achievements.ts
  gameplay/
    session.ts    DaySession — the whole day simulation
  world/
    world.ts      scene, camera, lighting, actors, click routing
    truck.ts      truck body, tiers, cosmetics, station anchors
    kitchen.ts    station visuals, slot items, cook gauge, cooking feedback
    character.ts  procedural animal customers, moods, bubbles
    food.ts       ingredient, raw-item and plated-dish meshes
    environment.ts procedural parks, weather
    particles.ts  pooled sprite particles (steam, sparkles, confetti)
    materials.ts  toon/glow materials, canvas sign textures
    geometry.ts   small geometry helpers and easing
  ui/
    hud.ts        in-day HUD: tickets, station cards, toasts, plated dishes
    screens.ts    title, hub, day intro, results, ending, settings, achievements
    ui.ts         DOM helpers and icons
  main.ts         app state machine, render loop, input, debug bridge
```

The rule of thumb: `core` and `data` are pure and testable in Node; `gameplay` is pure
simulation with no DOM; `world` and `ui` are the presentation layers that read from them.

## Game loop

`main.ts` owns the state machine: `title → hub → dayIntro → playing → results → hub …`
and `ending` after day 15.

Each animation frame:

1. `world.update(dt)` — camera drift, truck sway, actors, particles.
2. `session.update(dt)` — station timers, customer patience, spawning, closing phase.
3. `ui.update(view)` — HUD diffs against the last rendered view.

`requestAnimationFrame` supplies `dt`, clamped to 50 ms so a stalled tab cannot teleport
the simulation. The HUD only re-renders the parts that changed.

## Simulation

`DaySession` (src/gameplay/session.ts) is the source of truth during a day.

- **Stations** (`grill`, `fryer`, `drink`, `prep`) are arrays of slots. Each slot holds
  `{ status, item, elapsed, flipped, quality, orderId, componentIndex }`.
  `interactStation(id, slot)` is the single entry point: empty → start cooking,
  cooking → flip when the spec allows it, cooking/ready → collect into hand or warmer.
- **Components** come from `recipe.components`, each with a station, an ideal cook time and
  a window. `cookQuality()` turns elapsed time into `undercooked | perfect | overcooked |
  ruined` plus a 0–1 quality value.
- **Orders** move `waiting → cooking → assembling → ready → served`. Assembly compares the
  player's ingredient sequence to `recipe.assembly` to produce an accuracy score.
- **Customers** have patience that decays with archetype multipliers; mood is derived from
  the remaining patience and the last service result.
- **Events** are emitted through `session.on()`, which is how the HUD, the world (particles,
  actor moods) and the audio engine stay in sync without polling each other.

Determinism: the session takes no wall-clock time, only `dt`, and its random choices come
from a seeded generator, so tests can drive it with `advance(dt)` and get reproducible runs.

## Economy

`core/scoring.ts` holds every number that affects money:

- `computePayment()` — base price × location multiplier × quality × accuracy, plus a tip
  from satisfaction, archetype generosity and the favourite-dish bonus, minus ingredient
  cost.
- `reputationDelta()` — rises with satisfaction above a threshold, falls below it; critics
  count double.
- `dayBonus()` — paid when the day's goals are met.

Balance targets, checked by `tests/progression.mjs`: the player should afford the first
upgrade after day 1–2, see a new recipe every 2–3 days, and finish the campaign with most of
the tree bought but still wanting a little more.

## Rendering

- One `WebGLRenderer` with ACES tone mapping, soft shadows and a `SRGBColorSpace` output.
- Toon shading comes from `MeshToonMaterial` with a three-step gradient map generated once
  at startup, which gives the flat, friendly look without a texture pipeline.
- Every mesh is pooled or disposed explicitly: `disposeTree()` walks a removed subtree and
  frees geometries, materials and canvas textures, so a long session does not leak.
- Particle systems are fixed-size pools (180 sprites) reused for steam, sparkles and confetti.
- A `low` quality mode halves the pixel ratio and drops shadow casting; it is selected
  automatically when the measured frame time stays above ~28 ms.

## Persistence

`core/progress.ts` serialises the whole `Progress` object to
`localStorage['little-bites.save.v1']` after every meaningful change (day end, purchase,
unlock, settings change). Loading validates the shape and falls back to defaults for fields
added in later versions, so an old save keeps working.

## Test hooks

`main.ts` exposes `window.__LB__` (and `__LB` as an alias) in every build. The bridge offers
`state`, `progress`, `session`, `snapshot()`, `advance(seconds)`, `autoServe()`,
`projectCustomer()`, `buyUpgrade()`, `giveMoney()`, `endDay()` and friends. Tests use it to
drive the simulation deterministically instead of waiting for real time — SwiftShader
software rendering makes wall-clock playthroughs far too slow.

## Extending

- **New recipe**: add an entry to `src/data/recipes.ts` (components + assembly). Nothing
  else needs to change; the hub, the day pool and the assembly board read from that table.
- **New customer**: add an archetype to `src/data/customers.ts` with a palette, patience
  multiplier and favourite dish. `character.ts` builds the body from the palette plus a
  species-specific ear/tail variant.
- **New upgrade**: add to `src/data/upgrades.ts` and read the effect in
  `progress.ts:deriveStats()`.
- **New location**: add to `src/data/locations.ts`; the environment builder picks props and
  palette from it.
