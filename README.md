# Malaysia 2050 (prototype)

Main-screen UI prototype for a single-player Malaysian government builder.
Mock data only: no save, no real simulation yet.

**Play it:** https://rickychua370.github.io/game/ (deployed from `main` by GitHub Actions)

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

## Data and licences

- State boundaries: [geoBoundaries](https://www.geoboundaries.org/) MYS ADM1, from OpenStreetMap contributors, ODbL 1.0. Attribution is shown on the map.
- Fonts: Lilita One and Nunito (SIL Open Font License), bundled locally.
- All parties are fictional parodies. The enemy faction (PPK) is fully fictional.
