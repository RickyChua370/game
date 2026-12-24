# Malaysia 2050 (prototype)

Main-screen UI prototype for a single-player Malaysian government builder.
Mock data only: no save, no real simulation yet.

**Play it:** https://rickychua370.github.io/game/ (deployed from `main` by GitHub Actions)

**Design directions:** https://rickychua370.github.io/game/mockups/ shows six visual styles for the zoomed-in state view. Use the bar at the top of each mockup to switch styles. Run locally with `npm run dev:mockups`.

![Main screen](docs/screenshots/01-main.png)

## Run

```bash
npm install
npm run dev          # local dev server
npm run build        # builds one self-contained dist/index.html (open it directly in a browser)
npm run screenshots  # captures UI screenshots into screenshots/
npm run build:map    # regenerates src/data/mapPaths.json from data-src/
```

## Structure

- `src/data/` holds all game content (states, parties, metrics, HQ levels, buildings, events, quests). Add content here without touching UI code.
- `src/game/state.ts` is the game state and reducer. `selectors.ts` derives state status, seats and text.
- `src/components/` holds the UI: map, top bar, side panels, action bar, modals.
- `scripts/build-map.mjs` projects state boundaries into SVG paths once at build time.
- `mockups/` holds the design-direction mockups. `scripts/build-selangor.py` builds their Selangor map (districts, terrain, highways, rail, rivers).

## Data and licences

- State boundaries: [geoBoundaries](https://www.geoboundaries.org/) MYS ADM1, from OpenStreetMap contributors, ODbL 1.0. Attribution is shown on the map.
- Districts: geoBoundaries MYS ADM2 (CC BY 3.0). Highways, rail and rivers: OpenStreetMap contributors (ODbL). Terrain: AWS Terrain Tiles (SRTM and other open sources).
- Fonts: Lilita One, Nunito, Inter, JetBrains Mono, Fraunces, Caveat, Playfair Display, Source Serif 4, Outfit and Plus Jakarta Sans (SIL Open Font License), bundled locally.
- All parties are fictional parodies. The enemy faction (PPK) is fully fictional.
