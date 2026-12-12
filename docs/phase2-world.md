# Phase 2 — The Tidehollow Road

Phase 2 expands the world rather than the battle rules. The map now runs from
Willow Town through Ember City to a second town, a second gym and a badge-gated
road beyond it, with new beasts, moves, trainers and a move tutor to make the
larger roster playable. All content is still original and data-driven.

## The new route

```
Willow Town ─ Route 1 ─ Ember City ─ Route 2 ─ Tidehollow Town ─ Route 3
                                      (Ember Badge)          (Volt Badge)
```

- **Route 2** is a grass-and-path route east of Ember City. It opens only with
  the Ember Badge. Wild beasts are level 8–12 and include the new electric
  starter line and several evolved Route 1 creatures.
- **Tidehollow Town** has a Beast Center, a Beast Mart with the full stock, a
  house with Orin the move tutor, and the Tidehollow Gym.
- **Route 3** is the post-Volt-Badge teaser. Wild beasts are level 18–23, Kai
  waits for a rematch, and the Crimson Summit trail closes the current map.

The badge gates live on the warp data (`WarpDef.badge`). Bumping into a closed
road prints the required badge instead of moving the player:

| Warp | Gate | Message |
| --- | --- | --- |
| Ember City → Route 2 | Ember Badge (1) | "Earn the EMBER BADGE first." |
| Tidehollow → Route 3 | Volt Badge (2) | "Earn the VOLT BADGE first." |

`validateMaps()` checks every gate value, and the content test asserts that both
roads are gated.

## New maps

| Map | Kind | Notes |
| --- | --- | --- |
| `route2` | outdoor | tall grass, two optional trainers, a sailor, a sign |
| `tidehollow` | town | harbor music, four buildings, water, flowers |
| `gym2` | indoor | electric gym, two gym trainers, Lumen |
| `center3` | indoor | Tidehollow Beast Center |
| `shop3` | indoor | Tidehollow Beast Mart |
| `tutor` | indoor | Orin's move-tutoring house |
| `route3` | outdoor | post-badge route, Kai rematch, scout trainer |

## Beasts

Eight species were added, bringing the roster to 23. Six are evolutions for
Route 1 regulars, so old catches keep growing:

| Species | Types | Evolves from | Trait | Role |
| --- | --- | --- | --- | --- |
| Gnawrang | Normal / Ground | Rattletail, Lv18 | Guts | physical bruiser with Ground coverage |
| Galecrest | Normal / Flying | Wingpip, Lv18 | Swift | fast physical flyer |
| Voltlynx | Electric | Sparkmouse, Lv20 | Static | fast mixed electric attacker |
| Thornweaver | Bug / Grass | Vinecrawler, Lv18 | Shed Skin | bulky physical bug |
| Miasmaw | Poison | Poofume, Lv20 | Shed Skin | special poison attacker |
| Riverfang | Water | Aquafin, Lv22 | Torrent | balanced water attacker |
| Zaplet | Electric | — | Static | Tidehollow's wild electric starter |
| Stormwing | Electric / Flying | Zaplet, Lv22 | Swift | special electric flyer |

Evolution keeps the existing moveset, as in Phase 1. The move tutor exists so a
beast that auto-replaced a move while leveling can get it back deliberately.

## Moves

Eleven moves were added, mostly to give the new lines real coverage and to make
the electric gym fair:

| Move | Type | Cat. | Power | Effect |
| --- | --- | --- | --- | --- |
| Thunder Fang | Electric | Physical | 65 | 10% paralysis |
| Discharge | Electric | Special | 80 | 30% paralysis |
| Thunder | Electric | Special | 110 | 30% paralysis, 70% accuracy |
| Wild Charge | Electric | Physical | 90 | 25% recoil |
| Bug Buzz | Bug | Special | 80 | 10% Sp. Def drop |
| Poison Fang | Poison | Physical | 65 | 20% bad poison |
| Razor Leaf | Grass | Physical | 55 | high crit rate |
| Bullet Seed | Grass | Physical | 25 | 2–5 hits |
| Crunch | Normal | Physical | 75 | 20% Defense drop |
| Aqua Tail | Water | Physical | 85 | — |
| Mud Bomb | Ground | Special | 70 | 30% Speed drop |

Zaplet, Voltlynx and Miasmaw learn Mud-Slap at level 13, and Sparkmouse and
Poofume already pick it up at 13, so the electric gym is solvable with the
Pokemon-style answer (Ground) or with a bulky partner.

## Held items and shops

Three type items were added — **Poison Barb**, **Silver Powder** and **Soft
Sand** — each 1.2× to its type, for 11 held items total.

Shops are now tiered by town instead of showing one global list:

| Shop | Items | Held items |
| --- | --- | --- |
| Willow Town | Potion, Antidote, Ball | Charcoal, Mystic Water, Miracle Seed, Magnet, Sitrus Berry |
| Ember City | adds Super Potion, Full Heal, Great Ball | adds Hard Stone, Sharp Beak |
| Tidehollow | all eight items including Hyper Potion and Ultra Ball | all eleven held items including Leftovers |

`ShopScene` takes its stock through the constructor, and the overworld chooses
the stock from the current map id. Content validation walks every tier.

## Orin, the move tutor

Orin's house is in south-east Tidehollow. Talking to him opens `MoveTutorScene`:

- **PARTY** — choose a beast; the header shows its level and types.
- **REMEMBER** — lists learnset moves at or below the beast's level that it does
  not currently know, oldest first. Cost: **$300**. If the beast already knows
  four moves, the player picks the slot to replace.
- **FORGET** — removes a chosen move, but a beast always keeps at least one.

The logic lives in `src/game/moves.ts` (`learnableMoves`, `learnMove`,
`forgetMove`) so the scene and the level-up path share one implementation.
Level-up learning still auto-replaces the oldest move to stay synchronous; the
tutor is the deliberate alternative. `moveTutor.ts`'s back-navigation is covered
by the browser smoke check (menu → party → overworld).

## Trainers and gym 2

| Trainer | Class | Party |
| --- | --- | --- |
| Nessa | Scout | Rattletail 9, Wingpip 10 |
| Corvin | Hiker | Pebblit 10, Vinecrawler 11 |
| Joule | Gym Trainer | Zaplet 14, Sparkmouse 15 |
| Amps | Gym Trainer | Zaplet 15, Wingpip 15 |
| Lumen | Gym Leader | Zaplet 17, Sparkmouse 18, Voltlynx 20 (Magnet) |
| Talia | Scout (Route 3) | Galecrest 19, Thornweaver 19 |

Lumen awards the **Volt Badge**, $2,500 and a Magnet. The gym uses the new
`harbor` and `voltage` chiptune tracks; `audio.test.ts` validates every track.

Kai gets a second scripted rematch on Route 3 once the player has two badges. His
ace is the evolved counter-starter at level 22 plus a Galecrest at 20. Beating
him sets `beat_rival3`; losing or arriving early leaves him with a hint instead.

Prof. Alder's post-badge dialogue now points at Route 2, then Route 3 and the
uncharted Crimson Summit.

## Encounter tables

| Map | Levels | Species pool |
| --- | --- | --- |
| Route 2 | 8–12 | Rattletail, Wingpip, Sparkmouse, Zaplet, Vinecrawler, Poofume, Pebblit, Aquafin, Plumedart, Gnawrang |
| Route 3 | 18–23 | Sparkmouse, Zaplet, Gnawrang, Galecrest, Thornweaver, Miasmaw, Riverfang, Voltlynx, Plumedart |

Route 2 pacing was tuned so levels 12–18 need at most eight wild wins per level;
Route 3 is comfortably below the same cap from 18–24.

## Content counts

| Table | Phase 1 | Phase 2 |
| --- | --- | --- |
| Species | 15 | 23 |
| Moves | 79 | 90 |
| Held items | 8 | 11 |
| Traits | 9 | 9 |
| Trainers | 3 | 9 |
| Maps | 10 | 17 |

## Balance snapshot (level 10, neutral target)

New species only; the full table is printed by `npm run balance`:

| Species | Best move | Category | Damage | Hits to KO |
| --- | --- | --- | --- | --- |
| Gnawrang | Bite | physical | 19 | 2 |
| Galecrest | Quick Attack | physical | 13 | 2 |
| Voltlynx | Spark | physical | 15 | 2 |
| Thornweaver | Bug Bite | physical | 15 | 2 |
| Miasmaw | Acid | special | 13 | 2 |
| Riverfang | Water Gun | special | 18 | 2 |
| Zaplet | Thunder Shock | special | 16 | 2 |
| Stormwing | Thunder Shock | special | 20 | 2 |

The existing rules still hold: 2–5 neutral hits at level 10, no immune same-level
matchup and ≤ 12 hits at level 13, and ≤ 8 wild wins per level on each route.

## Verification

- `npx tsc --noEmit` passes.
- `npm test` passes 53 tests across 8 files (moves, save round-trip, content
  counts, badge gates, shop tiers, route pacing).
- `npm run validate` passes all content checks.
- `npm run build` passes (JS 283.03 kB, gzip 84.82 kB).
- Browser smoke check: new game and starter; move tutor remember (with slot
  replacement) and forget; Ember→Route 2 gate blocked at 0 badges and opened at
  1; Route 2 wild battle; Tidehollow shop tiers (8 items / 11 held); Lumen battle
  won with badges/prize/Magnet updates; Route 3 gate opened at 2 badges; save,
  reload and continue on Route 3. No console errors.
