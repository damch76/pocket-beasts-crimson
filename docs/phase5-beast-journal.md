# Phase 5 — Beast Journal & Field Requests

Phase 5 turns the existing `seen` and `caught` lists into two connected progress
systems: a 27-entry Beast Journal and an eight-request town board. Both are
original content and reuse the current content tables, save format patterns and
scene stack.

## Beast Journal

Open the start menu and choose **JOURNAL**.

- The list follows the species table as the dex order, so every beast gets a
  stable number without duplicating data.
- An unseen species shows `?????` and a dark silhouette.
- A seen species shows its name and types but keeps the silhouette.
- A caught species shows its full sprite and unlocks its learnset on the record.
- A record shows the number, name, types, trait, evolution family, wild or
  scripted habitats and the species description.
- `START` switches to the reward page; `A` opens a record or claims a reward;
  `B` leaves.

Habitats are derived from the map encounter tables and scripted map beasts, and
evolution families are derived from `evolvesTo`, so both stay correct when
content changes.

### Journal milestones

| Milestone | Caught | Reward |
| --- | --- | --- |
| Field Notes | 5 | 3 Great Balls · 5 BP |
| Regional Survey | 10 | 5 Ultra Balls · 10 BP |
| Deep Ledger | 18 | 1 Apex Ball · 15 BP |
| Full Compendium | 27 | 3 Crimson Balls · 30 BP |

Rewards are one-time. `player.journalClaimed` records collected milestone ids;
loading a save drops unknown ids so an edited save cannot mint items.

## Field requests

Request boards stand in Willow Town (next to the starting sign) and Tidehollow
Town (west of the central path). Open a board to read the eight requests.

| Request | Requirement | Reward |
| --- | --- | --- |
| First Catch | Catch 3 species | $200 · 3 Potions |
| Spark Trial | Show an Electric beast | $300 · Magnet |
| Stone Trial | Show a Rock beast | $300 · Hard Stone |
| Full Team | 4 beasts at Lv15+ | $500 · 5 Great Balls |
| Summit Proof | Earn 3 badges | $700 · 5 Crimson Balls |
| Field Scholar | Catch 15 species | $1000 · 5 Ultra Balls |
| Frontier Proof | Reach a 3-win Frontier streak | 10 BP |
| Champion's Errand | Calm Pyravane | 15 BP · 1 Apex Ball |

Requirements are evaluated live, so a request turns `READY` as soon as the
condition is met. `A` turns it in and pays the reward once; `player.requestsDone`
records it. The board lists `DONE`, `READY` or `LOCKED` for every entry and shows
the requirement, flavour text and reward for the selected request.

## Save version 5

The schema adds two string arrays:

- `journalClaimed: string[]`
- `requestsDone: string[]`

Both are normalised against their data tables on load. v1–v4 saves migrate with
empty arrays; `tests/fixtures/save-v4.json` is the final pre-v5 fixture.

## Implementation notes

- `src/game/data/journal.ts`: dex order, milestones, reward bundles, habitation
  and evolution helpers, and the single grant/claim path.
- `src/game/data/requests.ts`: request definitions, live checks and one-time
  turn-in.
- `src/game/scenes/journal.ts`: list, record and reward pages.
- `src/game/scenes/requestBoard.ts`: scrolling board with live status.
- `src/game/data/validate.ts`: milestone order and completion, request ids and
  every reward id/count.
- `src/game/render/monsters.ts`: cached silhouette rendering for unseen entries.

## Verification

- `npx tsc --noEmit`
- `npm test` — 74 tests across 9 files
- `npm run validate`
- `npm run balance`
- `npm run build`
- Browser smoke: menu journal, silhouette/seen/caught states, milestone claim,
  board turn-in, duplicate-claim guard, save/reload and console errors.
