# Phase 0 baseline

Captured 2026-12-09 before the battle/world expansion. Use these numbers to spot
regressions; rerun the same commands after each phase. Phase 1 raised the test count,
bundle size, move/held-item counts and save version; current figures are in
[`phase1-battle-v2.md`](phase1-battle-v2.md).

## Checks

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npx tsc --noEmit` | pass |
| Unit + validation tests | `npm test` | 7 files, 26 tests pass |
| Content only | `npm run validate` | 2 tests pass |
| Production build | `npm run build` | pass |
| Balance table | `npm run balance` | all 15 species deal damage; 2-4 hits to KO at level 10 |

Production bundle at baseline:

| File | Size | Gzip |
| --- | --- | --- |
| `index.html` | 0.84 kB | 0.49 kB |
| CSS | 5.85 kB | 1.97 kB |
| JS | 228.28 kB | 71.73 kB |

## Frame baseline

Measured with Playwright + Chromium at 60 Hz on the development machine. Values are
frame intervals in milliseconds; p50 near 16.7 means the loop is holding 60 fps.

| Scene | p50 | p95 | max |
| --- | --- | --- | --- |
| Title | 16.7 | 16.7 | 16.8 |
| Overworld | 16.7 | 16.8 | 16.8 |
| Battle | 16.7 | 16.7 | 16.8 |

Mobile layout at 393x852, DPR 3:

- canvas 360x324 CSS px (2.25x integer/fill scale)
- page width 393, no horizontal overflow
- page height 852, no vertical overflow at the title/overworld

## Content

- 15 species, 21 moves, 5 item types
- 10 maps, 3 named trainers plus the rival and gym leader
- 1 badge, 6 music tracks, 1 save slot

## Save format

- Runtime version: 2
- Storage key: `pocket-beasts-crimson-save-v1` (kept so v1 saves are found)
- Backup key: `pocket-beasts-crimson-save-backup`
- v1 fixture: `tests/fixtures/save-v1.json`
- v1 saves migrate on load; corrupt primaries fall back to the backup and tell the player.
