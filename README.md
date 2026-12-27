# Malaysia 2050 (prototype)

UI prototype for a single-player Malaysian government builder.
Mock data only: no save, no real simulation yet.

**Play it:** https://rickychua370.github.io/game/ (deployed from `main` by GitHub Actions)

**Design directions:** https://rickychua370.github.io/game/mockups/ shows the six visual styles that were explored. The game now uses style 4, Diorama. Run locally with `npm run dev:mockups`.

![Selangor diorama](docs/screenshots/01-state.png)

## How it looks

The game opens on your home state as a tilted 3D diorama built from real terrain, districts, highways, rail and rivers. Your buildings go into real locations, PPK raids appear as pins on the map, and overlays show support, PPK influence and flood risk. Click **Malaysia** in the breadcrumb to see the whole country, and click a state to zoom in.

The screen is kept simple:
- **Always visible:** resources (top), the metrics that decide the next election plus PPK influence (left card), and the map.
- **One click away:** the dock at the bottom right opens one menu at a time on the right: **Misi** (missions), **Bina** (build), **Peti Masuk** (inbox). **Details** on the left card opens the state's seats and facts. Press Esc or × to close.
- **Red badges** on the dock count what is waiting: idle contractors with something affordable to build, finished missions to claim, and decisions in the inbox (including an active PPK raid).

Everything fits in one screen with no scrolling, down to a 1366×768 laptop.

Diorama maps exist for the five home states: Selangor (Pakat Harap), Kelantan (Perikanan National), Johor (Baris National), Sarawak (GPS) and Sabah (GRS). Other states show a placeholder for now. Use **Preview start as** at the top right to switch party.

| | |
|---|---|
| ![Build menu](docs/screenshots/04-build-menu.png) | ![Missions](docs/screenshots/05-missions.png) |
| ![Raid event](docs/screenshots/02-raid-event.png) | ![Country view](docs/screenshots/08-country.png) |
| ![Start as Perikanan National](docs/screenshots/10-start-perikanan.png) | ![1366×640 laptop](docs/screenshots/11-laptop-1366x640.png) |

## Run

```bash
npm install
npm run dev          # local dev server
npm run build        # builds one self-contained dist/index.html (open it directly in a browser) plus dist/mockups/
npm run screenshots  # captures UI screenshots into screenshots/ (or: node scripts/screenshot.mjs <dir>)
npm run build:map    # regenerates src/data/mapPaths.json (country outline) from data-src/
npm run build:states # regenerates src/data/states/*.json (needs Python with numpy, pillow, matplotlib)
```

`build:states` downloads terrain tiles and OpenStreetMap data into `.cache/` on first run. Pass state ids to rebuild only some: `python3 scripts/build-states.py johor sabah`.

## Structure

- `src/data/` holds all game content (states, parties, metrics, HQ levels, buildings, events, quests). Add content here without touching UI code.
- `src/data/states/*.json` are the diorama maps. Towns, landmarks and building slots are defined in `scripts/build-states.py`.
- `src/game/state.ts` is the game state and reducer. `selectors.ts` derives state status, seats and text.
- `src/render/` holds the shared diorama drawing code (isometric projection, terrain, buildings, icons). The game and the mockups both use it.
- `src/components/` holds the UI: `StateDiorama` (state view), `CountryDiorama` (country view), `PanZoom`, top bar, `SidePanels` (left vitals card and the right-hand menu), `ActionBar` (dock, overlays, breadcrumb), modals.
- `mockups/` holds the design-direction mockups. `scripts/build-selangor.py` builds their Selangor map.

## Data and licences

- State boundaries: [geoBoundaries](https://www.geoboundaries.org/) MYS ADM1, from OpenStreetMap contributors, ODbL 1.0. Attribution is shown on the map.
- Districts: geoBoundaries MYS ADM2 (CC BY 3.0). Highways, rail and rivers: OpenStreetMap contributors (ODbL). Terrain: AWS Terrain Tiles (SRTM and other open sources).
- Fonts: the game uses Outfit. The mockups also use Inter, JetBrains Mono, Fraunces, Caveat, Playfair Display, Source Serif 4 and Plus Jakarta Sans. All are SIL Open Font License and bundled locally.
- All parties are fictional parodies. The enemy faction (PPK) is fully fictional.
