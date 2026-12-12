# Phase 4 — The Battle Frontier

Phase 4 turns the finished story into a repeatable post-game. After the Crimson
Shrine trial, a ferry from Tidehollow opens the road to Cinder Cay and the Battle
Frontier: win-streak battles, three Frontier Brains, rental teams, Battle Points
and a BP exchange. Everything is original and data-driven.

## The road to Cinder Cay

```
Willow Town ─ Route 1 ─ Ember City ─ Route 2 ─ Tidehollow Town ─ Route 3
                                      (Ember Badge)          (Volt Badge)
        └─ Crimson Trail ─ Crimson Summit ─ Crimson Shrine
                                      (Crimson Badge)  └─ catch Pyravane
                                                              │
                                          Tidehollow pier ────┘
                                                   │  (legendary_done)
                                                   ▼
                                      Battle Frontier ─ Battle Tower
```

The Tidehollow dock warp at `(21,9)` has a new `flag` gate instead of a badge
gate. It opens only when `legendary_done` is set by catching Pyravane, so the
Frontier is genuinely post-game. `validateMaps()` checks that flag gates are
non-empty strings, and the content test asserts the ferry gate.

| Warp | Gate | Message |
| --- | --- | --- |
| Tidehollow → Battle Frontier | `legendary_done` | "The ferry only sails for the champion of the Crimson Summit." |

## New maps

| Map | Kind | Notes |
| --- | --- | --- |
| `frontier` | outdoor | Cinder Cay plaza, tower entrance, guide, ferry back |
| `tower` | indoor | reception counter, BP exchange, guide |

The Frontier plaza reuses the existing `harbor` music track. The tower uses the
gym theme, and Brain battles add a new `frontier_boss` track.

## How a challenge runs

1. Talk to the Receptionist in the Battle Tower. The counter shows the current
   streak, best streak and BP total.
2. Choose **Own team** or **Rental team**.
   - Own team: the party is fully healed before the battle.
   - Rental team: choose one of three prepared teams. The real party is swapped
     out for the battle and restored as soon as it ends. A rental challenge also
     works with an empty party, since the real party never enters the fight.
3. Win to extend the streak. A loss resets the current streak to zero but keeps
   the best streak. Frontier losses do **not** black out to Willow Town or halve
   money, because `BattleScene` supports `noBlackout` for facility battles.
4. Every seventh win is a **Frontier Brain** battle. The Brain order cycles:
   Mara, Ivo, Nyx, then Mara again on the next seven-win block.
5. Winning pays BP immediately, heals the party and autosaves. The first clear
   of each Brain pays an extra BP bonus and sets a seal flag. The first Brain
   clear also awards one **Apex Ball**.

## Streak and opponent scaling

Generated opponents use the game's seeded `rng`, so a run is reproducible in
tests and never touches `Math.random`.

| Battle | Level band | Party size |
| --- | --- | --- |
| Regular, streak 0–7 | 32–34 | 3 |
| Regular, streak 8–15 | 34–37 | 4 |
| Regular, streak 16+ | 37–50 (cap) | 5 |
| Brain, first block | 38–40 | 4 |
| Brain, later blocks | 41–52 (cap) | 4–6 |

Regular trainers come from six archetypes: Wren (Ace Trainer), Sol (Veteran),
Pia (Collector), Holt (Ranger), Iris (Dancer) and Beck (Scholar). Their teams
favour their own species pool but can fill from the full non-legendary roster.
Held items appear on roughly half of regular opponents and on every Brain member.
The ace of each team is one level higher, or two on a Brain team.

## Frontier Brains

| Brain | Title | First-clear bonus | Team style |
| --- | --- | --- | --- |
| Mara | The Iron Warden | 8 BP | Rock, Ground and Grass walls |
| Ivo | The Storm Tactician | 10 BP | Electric and Flying speed |
| Nyx | The Frontier Champion | 14 BP | Mixed Fire, Water, Grass and Flying aces |

The Brain intros, defeat lines and first-clear flags are authored data. Their
parties are generated from the Brain's species list so later blocks stay
dangerous without a second static trainer table.

## Battle Points and the exchange

| Result | BP |
| --- | --- |
| Regular win | `2 + floor(streak / 3)` |
| Brain win | `12 + floor(streak / 7) × 4` |
| First Brain clear | +8 / +10 / +14 depending on the Brain |
| First Brain clear ever | +1 Apex Ball |

`streak` in the table is the streak before the battle; the winning battle pays the
BP and then increments the streak. The BP Clerk opens a dedicated
`FrontierShopScene`. Prices are BP, not money:

| Reward | Cost |
| --- | --- |
| Potion / Super Potion / Hyper Potion | 2 / 4 / 8 BP |
| Full Heal | 3 BP |
| Ultra Ball / Crimson Ball | 6 / 10 BP |
| Apex Ball | 32 BP |
| Type held items | 8 BP each |
| Sitrus Berry / Leftovers | 6 / 20 BP |

The Apex Ball is a new item with an 8× catch bonus. It is not sold in ordinary
marts; the Frontier exchange is the only source. The item table grows to ten.

## Rental teams

| Team | Members | Held items |
| --- | --- | --- |
| Tide & Flame | Tidehowl, Pyrelion, Titanbud | Mystic Water, Charcoal, Miracle Seed |
| Storm Chasers | Voltlynx, Galecrest, Stormwing | Magnet, Sharp Beak, Magnet |
| Iron Bulwark | Cragjaw, Golemite, Thornweaver | Hard Stone, Hard Stone, Leftovers |

Rental teams are built at `frontierRentalLevel(streak)`, which is one level above
the regular opponent band and adds two levels for a Brain battle; their ace gets
one more. They are temporary: XP, damage and status never carry back to the real
party. Saving is refused while a battle
is active, so a rental team can never overwrite the real party in the save file.
A forced switch after a faint also opens on the first healthy beast instead of
the fainted lead, which matters during long streaks.

## Save format v4

The save key stays `pocket-beasts-crimson-save-v1`. The format is now **version
4** with three new player fields:

| Field | Default | Meaning |
| --- | --- | --- |
| `bp` | 0 | unspent Battle Points |
| `frontierStreak` | 0 | current consecutive wins |
| `frontierBest` | 0 | best streak reached |

Migration is additive: v1–v3 saves load with zeroed Frontier records, and the
loader clamps negative values and keeps `frontierBest >= frontierStreak`. A new
`tests/fixtures/save-v3.json` fixture covers the last shipped schema, and the save
tests round-trip the new fields.

## Content counts

| Table | Phase 3 | Phase 4 |
| --- | --- | --- |
| Species | 27 | 27 |
| Moves | 91 | 91 |
| Items | 9 | 10 |
| Held items | 11 | 11 |
| Traits | 9 | 9 |
| Trainers (static) | 16 | 16 |
| Frontier brains | 0 | 3 |
| Rental teams | 0 | 3 |
| Maps | 24 | 26 |

## Verification

- `npx tsc --noEmit` passes.
- `npm test` passes 62 tests across 8 files, including frontier generation,
  rental teams, the ferry flag gate, map music, save-v3 migration and BP
  round-trips.
- `npm run validate` passes all content checks.
- `npm run balance` keeps the existing species matchups and pacing green.
- `npm run build` passes.
- Browser smoke check: ferry flag gate, frontier/tower warps, own-team battle,
  rental battle with party restore, a rental loss that stays in the tower, BP
  payout, Brain battle, BP exchange, save and reload; no console errors.
