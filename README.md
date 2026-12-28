# Malaysia 2050

A single-player game about building a Malaysian government, for players aged 15 to 30. You start as a local party branch leader and work your way up to Putrajaya.

**Play it:** https://rickychua370.github.io/game/ (deployed from `main` by GitHub Actions)

**Design directions:** https://rickychua370.github.io/game/mockups/ shows the six visual styles that were explored. The game uses style 4, Diorama. Run locally with `npm run dev:mockups`.

**Brief and specs:** the project brief is in `.kiro/steering/project-brief.md`. Each milestone has a spec in `docs/specs/`. Milestone 1 is `docs/specs/m1-clock-save-level1.md`, the extra complaints are in `docs/specs/m1.1-more-complaints.md`, and the opening story and tutorial are in `docs/specs/m1.2-story-tutorial.md`.

![Level 1 in Klang](docs/screenshots/14-level1.png)

## The story

In 1956 your great-grandfather, Tok Harun, was a young aide in the Merdeka delegation to London. On 16 September 1963 he recorded a speech he never gave. It is 2027, you have just graduated, and the branch chief has died. Mak Som, the branch elder, hands you a shovel.

- **New game:** type your name, pick a party, and choose English or Bahasa Malaysia for the story.
- **Opening:** four short cards (London 1956, convocation, Zul's welcome, a flash flood). Each has a "Did you know?" where a real date comes up.
- **Tutorial:** Mak Som walks you through the three starting complaints: clear the drain with a gotong-royong, send a contractor to the pothole, then open Aduan and listen.
- **The tape:** Mak Som plays Tok Harun's speech. His five hopes become your **Vision 2050** goals.
- Every card can be skipped, and the tape can be replayed from **Wawasan**. The whole opening takes about 90 seconds.
- During play, Mak Som and Aina add at most two short lines at key moments. When things go badly, Mak Som tells a piece of Tok Harun's own story.
- **Wawasan** shows the five goals. Each scores 0 to 100 and is fulfilled at 80 or more for 4 quarters. Most measures need numbers that arrive in later levels, so at Level 1 all five are locked.
- Tok Harun and every character are fictional (☰ → **Credits**). Real leaders get no invented words or actions. The BM text still needs checking by a fluent speaker.

| | |
|---|---|
| ![London 1956](docs/screenshots/02-story-photo.png) | ![Flash flood](docs/screenshots/05-story-flood.png) |
| ![Tutorial step 1](docs/screenshots/06-tutorial-drain.png) | ![The tape](docs/screenshots/11-tape-speech.png) |
| ![Five hopes](docs/screenshots/13-tape-vision.png) | ![Wawasan panel](docs/screenshots/16-vision.png) |
| ![Phone: BM story](docs/screenshots/27-phone-story-bm.png) | ![Phone: BM tutorial](docs/screenshots/29-phone-tutorial-bm.png) |

## How it plays (Milestone 1)

After the tutorial you play as the party's branch leader in its home town. Level 1 has three numbers: **Funds**, **Contractors** and **Happiness**.

- **Complaints** appear as pins on the map. There are 10 kinds, and new ones avoid repeating the last few.
  - **Within your power:** potholes, blocked drains, rubbish, leaning trees, Aedes breeding spots and overgrown lots. Hire a contractor (costs money, fast), report it to the council (free, slow, two at a time) or run a gotong-royong (free, once a quarter, only for jobs residents can do safely).
  - **Outside your power** (dashed pins): water cuts, broken street lights, leaking school roofs and open burning. The game names the body responsible, for example Air Selangor or the Department of Environment, and you escalate: report it (free, slow) or ask your ADUN or MP to push it (faster, one case a quarter).
  - Every complaint has a "Did you know?" with its source. Short of money? Hold a fundraiser.
- **The clock** runs one quarter (3 months) every 45 seconds. Pause with the button or the spacebar, and switch between 1×, 2× and 4×. It stops for decisions, when the tab is hidden and when the game is closed. There is no catch-up and no game over.
- **Quarterly reports** explain every change in plain words, for example "Member dues +RM 5k" or "Blocked drain at Taman Bunga Raya: still not fixed −1".
- **Goals** on the left card: fix 6 complaints, keep Happiness at 60 or more for 4 quarters in a row, and one of Treasurer (RM 25k), Organiser (3 gotong-royong) or Work the system (3 council fixes). Council reports and escalations both count as official channels. Then tap **Level up**. Level 2 is a placeholder until Milestone 2.
- **Autosave** to this browser every 2 seconds. A saved game resumes paused. Start over from the ☰ menu.
- Underlined words show the official term when tapped. **Butiran** shows your numbers and real state figures with source and year (DOSM 2024, Auditor-General's Report 2/2024).

The old Level 3 screen (buildings, policies, PPK raids, overlays) is still playable from ☰ → **Level 3 prototype**. It is not saved and will be replaced in Milestone 3.

The screen fits without scrolling on a 390 px phone and a 1366×640 laptop. The main screen never shows more than 5 numbers.

| | |
|---|---|
| ![Gotong-royong](docs/screenshots/07-tutorial-gotong.png) | ![Quarter report](docs/screenshots/15-quarter-report.png) |
| ![Goals done](docs/screenshots/19-goals-done.png) | ![Party HQ ladder](docs/screenshots/21-party-hq.png) |
| ![Level 3 prototype](docs/screenshots/24-prototype.png) | ![1366×640 laptop](docs/screenshots/38-laptop-1366x640.png) |
| ![Phone](docs/screenshots/32-phone-level1.png) | ![Phone: Wawasan](docs/screenshots/33-phone-vision.png) |
| ![Outside your power](docs/screenshots/18-outside-complaint.png) | ![Phone: escalate](docs/screenshots/34-phone-outside.png) |

Diorama maps exist for the five home states: Selangor (Pakat Harap), Kelantan (Perikanan National), Johor (Baris National), Sarawak (GPS) and Sabah (GRS).

### Testing tip

Add `?tick=N` to the URL to make a quarter last N seconds instead of 45, for example `?tick=4`.

## Run

```bash
npm install
npm run dev          # local dev server
npm test             # unit tests for the game rules, clock and save (Vitest)
npm run build        # builds one self-contained dist/index.html (open it directly in a browser) plus dist/mockups/
npm run screenshots  # plays through the story, tutorial and Level 1 and captures screenshots into screenshots/ (or: node scripts/screenshot.mjs <dir>)
npm run build:map    # regenerates src/data/mapPaths.json (country outline) from data-src/
npm run build:states # regenerates src/data/states/*.json (needs Python with numpy, pillow, matplotlib)
```

`build:states` downloads terrain tiles and OpenStreetMap data into `.cache/` on first run. Pass state ids to rebuild only some: `python3 scripts/build-states.py johor sabah`.

## Structure

- `src/data/` holds all game content (states, parties, metrics, HQ levels, buildings, events, quests). Add content here without touching UI code.
- `src/data/states/*.json` are the diorama maps. Towns, landmarks and building slots are defined in `scripts/build-states.py`.
- `src/game/state.ts` is the reducer and clock (`advanceTime`). `core.ts` holds the types, effects ledger and quarterly report. `level1.ts` holds the Level 1 rules. `save.ts` handles autosave. `selectors.ts` derives text and badges. Tests are in `state.test.ts`.
- `src/data/level1.ts` and `src/data/clock.ts` hold the Level 1 numbers and clock settings (the game starts in 2027), so balancing does not need code changes.
- `src/data/story.ts` holds all story text in EN and BM (opening, tutorial, tape, coach lines, credits). `src/data/vision.ts` holds the five Vision 2050 goals, their measures and thresholds. The logic is in `src/game/story.ts` and `src/game/vision.ts`. The story cards, coach and Wawasan panel are in `src/components/Story.tsx`, and the story art in `src/render/StoryArt.tsx`.
- `src/render/` holds the shared diorama drawing code (isometric projection, terrain, buildings, icons). The game and the mockups both use it.
- `src/components/` holds the UI: `StateDiorama` (state view), `CountryDiorama` (country view), `PanZoom`, top bar, `SidePanels` (left vitals card and the right-hand menu), `ActionBar` (dock, overlays, breadcrumb), modals.
- `mockups/` holds the design-direction mockups. `scripts/build-selangor.py` builds their Selangor map.

## Data and licences

- State boundaries: [geoBoundaries](https://www.geoboundaries.org/) MYS ADM1, from OpenStreetMap contributors, ODbL 1.0. Attribution is shown on the map.
- Districts: geoBoundaries MYS ADM2 (CC BY 3.0). Highways, rail and rivers: OpenStreetMap contributors (ODbL). Terrain: AWS Terrain Tiles (SRTM and other open sources).
- Fonts: the game uses Outfit and Caveat (handwriting on the old photo). The mockups also use Inter, JetBrains Mono, Fraunces, Playfair Display, Source Serif 4 and Plus Jakarta Sans. All are SIL Open Font License and bundled locally.
- All parties are fictional parodies. The enemy faction (PPK) is fully fictional. Every party starts with the same corruption score.
- Jurisdiction labels follow the Federal Constitution, Ninth Schedule. Water supply became a Concurrent List item (9D) in 2005, and the Water Services Industry Act 2006 covers Peninsular Malaysia, Putrajaya and Labuan, not Sabah or Sarawak. Housing and drainage are Concurrent. Local government is a State matter.
- Real figures: Sabah poverty 17.7% and Kelantan poverty 11.5% (DOSM 2024), median monthly household income Selangor RM 10,726 and Johor RM 7,712 (DOSM 2024), Kelantan treated water coverage 73.9% (Auditor-General's Report 2/2024).
