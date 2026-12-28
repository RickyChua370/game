---
inclusion: always
---

# Malaysia 2050: project brief

## What we are building
An educational, single-player Malaysian government and politics game for players with no economics or politics background. The player leads a party from a local branch to the federal government and develops the nation towards 2050 and beyond. Players should learn how the government system works by making trade-offs and seeing the results.

## Where the code is today
- React 19, TypeScript, Vite, builds to a single HTML file.
- `src/data/` holds content, `src/game/state.ts` holds state and reducer, `src/game/selectors.ts` derives values, `src/components/` and `src/render/` hold the UI and diorama maps.
- This is a UI prototype. Known gaps:
  - `seatSplit` gives a fixed share, so decisions never change seats.
  - The date and election countdown in `TopBar.tsx` are hardcoded.
  - The game starts at HQ level 3, and reloading loses all progress.
  - Only 3 events. Only the main quest advances. HQ upgrades, policies (Dasar), coalition and campaign are placeholders.
  - Several building effects described in the UI are not implemented.
  - On a portrait phone the dock disappears and the map is off screen.
- Keep the existing diorama visual style.

## Core rules
1. **The nation grows on its own.** A clock runs in ticks of one quarter (3 months). Towns grow, money comes in, buildings age and problems appear. The player steps in to decide. The clock drives the world, never the player's progress: levels are earned by completing goals, with no deadline.
2. The player can pause at any time. The clock pauses automatically for decisions, and does not run while the game is closed. Start with 1 tick = 45 seconds and keep it configurable.
3. **No game over.** Losing an election puts the player in opposition with fewer powers and a way back.
4. **Never ending.** The story finale is the Vision 2050 goal set, reached at the player's own pace (it is not a calendar deadline), followed by endless play. New challenges come from systems: maintenance, changing voters, side effects of past choices and rivals that adapt.
5. Every policy has a cost, a delay, winners and losers.
6. After each tick, tell the player in plain language why each number moved.

## Progression

| Level | Role | New metrics | New resource | Lesson |
|---|---|---|---|---|
| 1 | Party Branch leader | Happiness | Funds, Contractors | You can't fix everything at once |
| 2 | ADUN | Corruption, PPK influence | Political Capital | Shortcuts and rumours cost trust |
| 3 | Menteri Besar / Premier / Chief Minister | Seats, regional signature metric | Land | Policies win or lose seats |
| 4 | Party Vice-President | Jobs | Partner support | You need allies |
| 5 | Coalition Leader | Cost of living, Economy | Skilled workers | Growth and prices pull against each other |
| 6 | Party President | Social cohesion | Media reach | Winning votes can divide people |
| 7 | Parliamentary leader | Debt | Borrowing room | Spending today costs you later |
| 8 | Senior Minister | Public services | Civil service | Federal and state powers differ |
| 9 | Prime Minister | Ringgit | Oil dividends | The world affects your choices |
| 10 | Nation builder | Environment | Technology | Think a generation ahead |

Story: Levels 1-2 are the introduction, Level 3 is Chapter 1 (first state term), Levels 4-6 Chapter 2 (expand and form a coalition), Levels 7-9 Chapter 3 (win Putrajaya), Level 10 Chapter 4 (transform the nation, Vision 2050 report card, then endless).

## Levelling up
- Each level has a visible checklist. Some goals are required, plus a choice of 1 from 2 or 3 optional routes.
- Goal types: build necessary infrastructure, hold a metric above or below a threshold for several ticks in a row, reach a resource level, win an election.
- Prefer "hold for 4 ticks" over "reach once", so waiting or a one-off spike is not enough. Running costs and ageing buildings stop idle stockpiling.
- A player can never be permanently stuck. There is always a way to earn funds and recover.
- Levels already earned are kept, but powers can be lost (for example, going into opposition).

## The corruption route
- At most levels, one shortcut lets the player meet a goal faster through a corrupt deal. It gives a real benefit now. A clean route must always be possible, just slower.
- Show a warning that risk is rising. The exact timing of exposure stays hidden.
- Consequences escalate with repeated use: public rumours, media exposé, MACC (SPRM) investigation, partners and seats lost, then removal from government into opposition.
- Recovery is possible through costly reform. Never a game over.
- Keep deals abstract. Teach the consequences, not how to do it.

## Interface rules
- At most 5 numbers on the main screen. The rest sit under Details and surface when in trouble.
- Everyday words ("Jobs", "Prices", "Economy"), with a tap to see the official term.
- Introduce each new metric or resource through a problem, not a tooltip.
- Must work on a 390px-wide portrait phone.

## Starting points
Levels 1 and 2 have identical mechanics everywhere; only names and scenery differ. Differences begin at Level 3. Aim for 70% shared content and 30% unique (one signature mechanic, 3-4 policies, about 5 story events, voter mix).

| Start | Voters care most about | Signature metric | Challenge |
|---|---|---|---|
| Selangor (Pakat Harap) | Cost of living, traffic, water cuts | Urban approval | Rich but hard to please, weak rural base |
| Johor (Baris National) | Jobs, wages, young voters | Party unity | Reform without splitting the party |
| Kelantan (Perikanan National) | Floods, clean water, income | Treated water coverage | Low revenue |
| Sarawak (Gabungan Pakat Sarawak) | Rural roads, utilities, autonomy | State autonomy | Cannot reach Putrajaya alone |
| Sabah (Gabungan Ramai Sabah) | Poverty, jobs, basic services | Coalition loyalty | Fragile partners |

- A federal majority is 112 of 222 seats. Sarawak (31) and Sabah (25) must build coalitions, so their route is kingmaker, then coalition leader.
- Petroleum money is a regional source of Funds, not a separate resource before Level 9.
- A custom party creator (name, colour, 3 manifesto promises checked at election time) comes later.

## Seats and elections (from Level 3)
- Each state seat has a mix of urban, semi-urban and rural voters, plus a fixed local lean.
- Each voter group has a mood (0-100) calculated from the metrics it cares about, with weights per region in `src/data/`.
- Seat support = sum of (group share x group mood) + local lean - PPK penalty. The seat is won at 50 or above.
- Set local leans so each start opens with a chosen seat count.
- The player may dissolve the assembly and call a state election when ready. If they don't, it happens automatically at the 5-year limit (20 ticks). This is the only deadline. A majority is half the seats rounded down, plus one.
- Keep this logic deterministic, in pure functions with unit tests.

## Accuracy and content rules
- Jurisdiction labels follow the Ninth Schedule. Land, forests and local government are State. Drainage, water supply and housing are Concurrent (verify each, including Sabah and Sarawak differences). Education and health are Federal. Fix the current Water Treatment Plant and housing labels.
- Show real statistics with source and year. Label everything else as a game score.
  - Absolute poverty 2024 (DOSM): Sabah 17.7%, Kelantan 11.5%.
  - Median monthly household gross income 2024 (DOSM): Selangor RM10,726, Johor RM7,712.
  - Kelantan treated water coverage: 73.9% (Auditor-General's Report 2/2024).
- Parties are fictional. No real politicians. PPK is fully fictional.
- Do not split voters by race or religion, and do not portray any community as a threat.
- No party is written as the corrupt one: every start has the same opening corruption score.

## Build order (one spec per milestone)
1. **Clock, save and Level 1.** New game starts at Level 1. Quarterly clock with pause and speed control, saved in localStorage with a version number. Three local complaints (pothole, drain, rubbish), limited Funds and Contractors, Happiness reacts. A visible goal checklist unlocks Level 2. Done when a new player finishes in about 5 minutes without help.
2. **Level 2.** Corruption, PPK influence, Political Capital, the developer offer and a rumour raid. Done when both choices have visibly different results.
3. **Level 3, Selangor.** Seat model, 10 policy cards, 15 events, election night, opposition path. Done when a full term can be both won and lost through player choices.
4. **Kelantan**, to prove regions play differently.
5. Johor, Sarawak, Sabah. Later: Levels 4-10.
