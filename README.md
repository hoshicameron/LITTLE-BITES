# Little Bites — a tiny food truck story

A cozy, colourful 3D food-truck management game for the desktop browser. Park the truck,
cook to order, keep the queue happy, and grow a one-truck business into a four-stop tour.

Everything you see is generated in code: the truck, the customers, the food, the parks and
the weather. There are no external art assets, so the whole game ships as a single static
bundle of HTML, CSS, JavaScript and two font files.

![Title screen](docs/screenshots/01-title.jpg)
![A day at the window](docs/screenshots/12-cooking.jpg)
![Between days in the hub](docs/screenshots/03-hub-map.jpg)

## Play it

```bash
npm install
npm run dev        # http://localhost:12000
```

Then open the URL and press **Start Cooking**.

For a production build:

```bash
npm run build      # type-checks, then writes dist/
npm run preview    # serves dist/ on http://localhost:12000
```

Any static host works: `dist/` has no server-side requirements. Saves live in
`localStorage`, so progress survives a reload as long as the browser keeps its storage.

## Controls

| Action | Mouse | Keyboard |
| --- | --- | --- |
| Start / collect a station | Click the station card or the machine in the truck | `1` Grill · `2` Fryer · `3` Drinks · `4` Prep |
| Flip / take food off when it is ready | Click the station again | `1`–`4` again |
| Build a dish on the assembly board | Click ingredients in the order the ticket shows | `4` to open the board |
| Serve | Click the finished dish, then the customer | — |
| Pause | The **Pause** button | `Esc` or `P` |
| Toggle sound | Speaker button in the hub / pause menu | `M` |

The tutorial appears on the first day and can be replayed any time from **Help**.

## How it plays

**A day** lasts about two minutes of real time. Customers walk up to the window, order one
of the recipes you have unlocked, and wait. Every order is a small set of cooking
components (a patty on the grill, fries in the fryer, a drink) plus an assembly order for
the ones that are built.

**Cooking** is timing-based. Click a station to start; click again inside the golden window
to pull the food at its best. Food left on the heat keeps cooking, turns dark and eventually
burns — burnt food is binned and has to be cooked again. Plated dishes sit in the warmer and
slowly lose freshness, so it pays to serve promptly.

**Serving** works on three scores that all matter:

- **Speed** — how much of the customer's patience you used. Fast service adds a speed bonus,
  slow service costs satisfaction.
- **Quality** — the cooking accuracy of every component, plus how fresh the dish still is.
- **Accuracy** — the right recipe, with every ingredient in the right order.

Those three scores drive the payment, the tip, the reputation change and the customer's
mood. A perfect dish served quickly to a regular who loves that dish is worth far more than
a rushed, lukewarm one. Serving the wrong dish costs you the sale and a chunk of reputation.

**Between days** you spend coins in the hub: better equipment, new recipes, bigger trucks,
paint and decorations, and travel to the next location. Each day opens with a card showing
its goals; hitting them pays a bonus.

## Progression

| Content | Count |
| --- | --- |
| Days in the campaign | 15 |
| Locations | 4 (Riverside Park, Downtown Plaza, Beach Boardwalk, Mountain Night Market) |
| Recipes | 10 |
| Customer archetypes | 10 |
| Equipment upgrades | 8 |
| Truck tiers | 4 |
| Special events | 6 (critic visit, rush hour, rain, festival, heatwave, quiet day) |
| Achievements | 12 |

Locations change prices and crowd size, the look of the park, and which regulars turn up.
The campaign ends with a finale, and free play continues afterwards so you can finish the
upgrade tree, collect every achievement and chase a five-star record.

## Project layout

```
src/
  core/        types, save/progress, scoring, audio
  data/        recipes, customers, upgrades, locations, days, achievements
  gameplay/    the session: orders, stations, customers, economy
  world/       three.js scene: truck, kitchen, characters, food, environment, particles
  ui/          HUD, screens and modals
  main.ts      bootstrap, loop, debug bridge for tests
tests/
  unit/        vitest: scoring and progression rules
  e2e/         playwright: real browser playthroughs
  progression.mjs   headless 15-day campaign simulator
```

See [docs/TECHNICAL.md](docs/TECHNICAL.md) for the architecture, and
[docs/QA-REPORT.md](docs/QA-REPORT.md) for what was tested and what is known to be rough.

## Tests

```bash
npm run test        # vitest unit tests
npm run test:e2e    # playwright, drives a real Chromium
node tests/progression.mjs   # plays all 15 days headless and prints the economy curve
```

The Playwright suite needs a browser once: `npx playwright install chromium`. It starts the
dev server itself unless one is already listening on port 12000.

## Credits

Design, code and procedural art by the Little Bites team. Fonts: Baloo 2 and Nunito
(SIL Open Font License). Built with [three.js](https://threejs.org), Vite and TypeScript.
No third-party game art, audio or trademarks are used.
