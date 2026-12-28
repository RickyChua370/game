# Milestone 1: clock, save and Level 1

Brief: `.kiro/steering/project-brief.md`, build order item 1.
Done when a new player finishes Level 1 in about 5 minutes without help.

## Scope
In:
- A new game starts at Level 1 after the player picks a party.
- A quarterly clock with pause and speed control. It pauses for decisions and when the tab is hidden.
- Saving to localStorage with a version number.
- Level 1: three local complaint types, Funds, Contractors, Happiness, a goal checklist, and a level-up to Level 2.
- A quarterly report that explains in plain language why each number moved.
- At most 5 numbers on the main screen. Works on a 390 px portrait phone.
- Accuracy fixes from the brief: jurisdiction labels and an equal opening corruption score.

Out (later milestones): Level 2 mechanics, the seat model, policies, and more events. The old Level 3 screen stays playable as **Level 3 prototype** from the menu. It is not saved, and Milestone 3 replaces it.

## Clock
- One tick is one quarter. The game starts in Q1 2026 (Jan–Mar). The date has no deadline.
- `tickSeconds` defaults to 45 (`src/data/clock.ts`). Add `?tick=N` to the URL for faster testing.
- Speeds are 1×, 2× and 4×. The pause button is always visible.
- The clock stops while a decision is open (complaint, event, level-up, intro) and while the browser tab is hidden. It does not catch up for time spent closed.
- Jobs and timers move smoothly within a quarter. Income, ageing, new complaints and the report happen at the end of each quarter.

## Save
- Key `malaysia-2050/save`, stored as `{ version: 1, savedAt, state }`. A save from another version is ignored, and the game says so.
- The game saves at most every 2 s while playing, and right away when the tab is hidden.
- Loading resumes paused. Transient UI (toasts, open menus, dialogs) is not saved.
- **New game** in the menu asks for confirmation, then shows the party picker.

## Level 1: Party Branch leader
The mechanics are identical for every party. Only the town, the map and the party names differ.

Starting values:

| | Value |
|---|---|
| Funds | RM 12k |
| Contractors | 2 |
| Happiness | 50 |
| Open complaints | 3 (one of each type) |

Each quarter:

| Line | Amount |
|---|---|
| Member dues | +RM 5k |
| Donations | +RM 1k per 5 Happiness above 50, max +RM 4k |
| Office rent and bills | −RM 2k |
| Each untouched complaint | −1 Happiness (−2 once it is older than 2 quarters) |
| Each complaint waiting for the council | −1 Happiness |
| A complaint reaching 2 quarters old | escalates once: pothole accident −3, drain floods a street −3, rubbish brings rats −2 |
| New complaints | 1, plus a 40% chance of a second, while fewer than 5 are untouched |

Ways to fix a complaint. Each has a cost, a delay, and winners and losers:

| Method | Cost | Time | Happiness | Limit |
|---|---|---|---|---|
| Hire a contractor | Pothole RM 4k, drain RM 3k, rubbish RM 2k, plus 1 contractor | 0.5 quarter | +4 | Contractors free |
| Report to the council | Free | 2 quarters | +3 | 2 reports at a time |
| Gotong-royong with residents | Free | 0.5 quarter | +3 | Drains and rubbish only, once per quarter |

**Fundraiser:** once per quarter, +RM 3k and −1 Happiness. Together with dues and the free routes, this means the player can never get stuck.

### Goals (checklist on the main screen)
Required:
1. Fix 6 complaints (any method).
2. Keep Happiness at 60 or more for 4 quarters in a row.

Plus one of:
- **Treasurer:** have RM 25k in Funds.
- **Organiser:** run 3 gotong-royong.
- **Work the system:** get the council to fix 3 complaints.

A goal stays ticked once it is met. When all required goals and one optional goal are done, **Level up** appears. Level 2 (ADUN) is the next milestone. Until then the game says so and play continues.

## Quarterly report
- Every change to a number is logged with a reason as it happens.
- At the end of a quarter the log becomes a report: for each number, the old value, the new value and every reason with its amount. The reasons always add up to the change. If a limit clipped a change, a "hit the limit" line covers the rest.
- The report pops up as a card that does not pause the game, and it is kept in Peti Masuk (the last 8 reports).

## Main screen
| Mode | Numbers on screen |
|---|---|
| Level 1 | Funds, Contractors, Happiness |
| Level 3 prototype | Funds, Political Capital, Happiness, State seats, PPK influence |

- Everything else is under **Butiran** (Details). Any hidden metric near its danger level shows as a warning chip.
- Metric names use everyday words (Jobs, Economy, Prices). Tapping a name shows the official term.
- The dock shows only unlocked actions. The red badges count untouched complaints and unread reports.

## Accuracy fixes
- Water Treatment Plant: Concurrent List. Water supplies and services became item 9D of the Concurrent List in 2005. The federal water services law (Water Services Industry Act 2006) covers Peninsular Malaysia, Putrajaya and Labuan, not Sabah or Sarawak.
- Affordable housing: Concurrent List (housing).
- Flood retention pond: Concurrent List (drainage and irrigation).
- Local council: State List (local government).
- The Level 3 prototype opens with corruption 35 for every party.
- Real statistics from the brief appear in Details with source and year. Every other number is labelled as a game score.

## Tests
`npm test` (Vitest) covers:
- The clock: speed, pause, decisions and quarter rollover.
- Report lines adding up to each change.
- Complaint methods and their limits.
- Goal latching.
- The save round-trip and the version check.
- A simulated player who reaches Level 2 within 7 quarters (about 5 minutes), and an idle player who never goes below zero.
