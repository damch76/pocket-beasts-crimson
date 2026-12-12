# Phase 6 — Trainer Card & Achievements

Phase 6 adds a Trainer Card that ties the badges, Beast Journal, field requests,
Battle Frontier and shrine trial into one visible completion record. Every medal
is original, data-driven and checked against live player state; rewards are
collected once from the card.

## The card

Choose **CARD** from the start menu.

The card shows the trainer's name, rank, badge count, caught species, completed
requests, best Frontier streak, money, playtime, Battle Points and partner. A
medal case below the stats shows all twenty achievements:

- filled in the rank colour once collected,
- red when the feat is complete and the reward is waiting,
- grey while still locked.

`A` or `START` opens the achievement list. Up/down selects a medal, `A` claims
its reward, `START` returns to the card and `B` goes back to the menu.

### Ranks

| Rank | Medals |
| --- | --- |
| Rookie | 0 |
| Bronze | 5 |
| Silver | 10 |
| Gold | 15 |
| Crimson | 20 |

The rank is derived from how many medals have been collected, so it cannot
desync from the save. The card border and filled medals use the rank colour.

## Achievements

| Id | Medal | Requirement | Reward |
| --- | --- | --- | --- |
| `first_partner` | First Partner | Choose a starter | $200 |
| `first_catch` | First Catch | Catch one species | 5 Pocket Balls |
| `team_six` | Full Roster | Carry six beasts | 3 Great Balls |
| `six_types` | Balanced Team | Six different types on the team | $600 |
| `rival_first` | Rival Rout | Beat Kai the first time | $400 |
| `first_badge` | First Badge | Earn the Ember Badge | $500 |
| `second_badge` | Volt Badge | Earn the Volt Badge | 5 Super Potions |
| `third_badge` | Crimson Badge | Earn the Crimson Badge | 3 Crimson Balls |
| `rival_final` | Summit Rival | Beat Kai at the summit | $1,500 |
| `shrine_champion` | Shrine Champion | Calm Pyravane | 10 BP |
| `journal_5` | Field Notes | Record 5 species | $500 |
| `journal_10` | Regional Survey | Record 10 species | $1,000 |
| `journal_18` | Deep Ledger | Record 18 species | $2,000 |
| `journal_27` | Full Compendium | Record all 27 species | $4,000 |
| `requests_4` | Field Hand | Complete 4 board requests | $1,000 |
| `requests_8` | Board Regular | Complete all 8 board requests | 20 BP · 1 Apex Ball |
| `frontier_first` | Tower Debut | Win a Frontier match | 5 BP |
| `frontier_10` | Tower Veteran | Reach a 10-win Frontier streak | 10 BP |
| `brain_seals` | Three Seals | Beat all three Frontier Brains | 15 BP · 1 Apex Ball |
| `rematch_round` | Rematch Round | Beat all three leader rematches | 10 BP |

Requirements are evaluated live. `player.achievements` stores only collected
medal ids, so an edited save cannot mint rewards or change the rank.

## Save version 6

The schema adds one string array:

- `achievements: string[]`

It is normalised against the achievement table on load. v1–v5 saves migrate with
an empty array; `tests/fixtures/save-v5.json` is the final pre-v6 fixture.

## Implementation notes

- `src/game/data/achievements.ts`: medal definitions, live checks, reward grants,
  rank table and the single claim path.
- `src/game/scenes/trainerCard.ts`: card, medal case and achievement list.
- `src/game/scenes/menu.ts`: the new **CARD** entry and medal count.
- `src/game/save.ts`: v6 migration and unknown-id filtering.
- `src/game/data/validate.ts`: medal ids, categories, rewards and rank order.
- `tests/achievements.test.ts`: every requirement, one-time claims and ranks.

## Verification

- `npx tsc --noEmit`
- `npm test` — 84 tests across 10 files
- `npm run validate`
- `npm run balance`
- `npm run build`
- Browser smoke: menu card, card/medal tabs, five ready medals claimed, reward
  and rank updates, duplicate-claim guard, save/reload persistence, mobile width
  and console errors.
