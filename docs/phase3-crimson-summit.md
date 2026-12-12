# Phase 3 — The Crimson Summit

Phase 3 closes the story that Phase 1 and Phase 2 opened. The trail east of
Route 3 now climbs to a summit town, a fire gym, a sealed shrine and the
Crimson guardian. Kai gets his final battle, catching the guardian rolls the
credits, and every gym leader offers a post-game rematch. All content remains
original and data-driven.

## The completed road

```
Willow Town ─ Route 1 ─ Ember City ─ Route 2 ─ Tidehollow Town ─ Route 3
                                      (Ember Badge)          (Volt Badge)
        └─ Crimson Trail ─ Crimson Summit ─ Crimson Shrine
                                      (Crimson Badge)
```

This phase adds seven maps, one badge gate, one legendary encounter, a final
rival battle, an ending sequence and three repeatable rematches.

The Crimson Shrine sits above the summit town. The path to its door is blocked
by Kai until he is beaten, and the door itself checks the third badge:

| Warp | Gate | Message |
| --- | --- | --- |
| Ember City → Route 2 | Ember Badge (1) | "Earn the EMBER BADGE first." |
| Tidehollow → Route 3 | Volt Badge (2) | "Earn the VOLT BADGE first." |
| Crimson Summit → Shrine | Crimson Badge (3) | "Earn the CRIMSON BADGE first." |

`validateMaps()` checks every gate value and the content test asserts all three.

## New maps

| Map | Kind | Notes |
| --- | --- | --- |
| `route4` | outdoor | Crimson Trail; two optional trainers, ash and lava tiles, a sign |
| `summit` | outdoor | summit town; Center, Mart, Gym, Lodge, Kai at the crown |
| `center4` | indoor | Crimson Summit Beast Center |
| `shop4` | indoor | summit Beast Mart with Crimson Balls |
| `gym3` | indoor | Crimson Gym; Sera and Vesta |
| `lodge` | indoor | Elder who explains the guardian and gives Crimson Balls |
| `shrine` | indoor | altar and the visible Pyravane encounter |

The trail uses four new tile characters: `x` scorched ash, `X` slow lava,
`^` summit cliff and `A` the shrine altar. The first three are blockers or
walkable ash as appropriate; the altar is solid and the guardian stands in
front of it as a map beast (`MapBeastDef`).

## How the finale runs

1. Beat Vesta in the Crimson Gym. She awards the **Crimson Badge**, **$4,000**
   and **five Crimson Balls**, and opens the shrine path.
2. Talk to the Elder in the summit lodge. He gives another five Crimson Balls
   the first time and explains that the guardian can be weakened and caught.
3. Climb to the crown. Kai blocks the shrine path with his final team. Beating
   him sets `beat_rival_final`, hides him from the map and heals the party.
4. Enter the shrine and interact with **Pyravane** (Lv32, Fire/Flying). If it is
   defeated rather than caught, it scatters into embers and rekindles, so the
   trial can be retried. Catching it sets `legendary_done` and `ending_seen`,
   saves the game and starts the credits.
5. After the credits the player returns to the summit. Gym leaders now offer
   repeatable rematches when talked to.

The Elder and Vesta together provide ten Crimson Balls, and the summit Mart
sells more for $1,500, so the catch never depends on a lucky single throw.

## Beasts

Four species were added, bringing the roster to 27:

| Species | Types | Evolves from | Trait | Role |
| --- | --- | --- | --- | --- |
| Cinderkit | Fire | — | Blaze | fast early Fire attacker |
| Pyrelion | Fire | Cinderkit, Lv28 | Blaze | physical/special Fire ace |
| Cragjaw | Rock / Ground | — | Sturdy | slow, bulky summit bruiser |
| Pyravane | Fire / Flying | — | Intimidate | legendary shrine guardian |

Pyravane has the lowest catch rate in the game (25) and a base stat total above
every other species. Its signature move, **Crimson Gale**, is a 95-power special
Fire move with a 20% burn chance.

To keep the Phase 1 matchup baseline honest, three existing lines gained
coverage at level 13: Rattletail now learns **Mud-Slap** (replacing an early
Fury Swipes slot), while Vinecrawler and Thornweaver learn **Rock Throw**. That
lets every species answer the new Rock/Ground and Fire/Flying targets within the
same twelve-hit cap the balance test enforces.

## Moves and items

| Move | Type | Cat. | Power | Effect |
| --- | --- | --- | --- | --- |
| Crimson Gale | Fire | Special | 95 | 20% burn, 95% accuracy |

One item was added:

| Item | Kind | Price | Effect |
| --- | --- | --- | --- |
| Crimson Ball | Ball | $1,500 | 6× catch bonus, shrine-forged |

Shops now have a fourth tier. The summit Mart stocks every Tidehollow item plus
Crimson Balls, and the full eleven held items. The item table grows to nine;
held items stay at eleven.

## Trainers

| Trainer | Class | Party |
| --- | --- | --- |
| Ridge | Scout (Crimson Trail) | Cragjaw 23, Galecrest 23 |
| Obsidian | Hiker (Crimson Trail) | Golemite 24, Cragjaw 25 |
| Sera | Gym Trainer | Cinderkit 24, Cragjaw 24 |
| Vesta | Gym Leader | Cinderkit 25, Cragjaw 26, Pyrelion 28 (Charcoal) |
| Flint | Rematch | Golemite 31, Cragjaw 32, Pyrelion 33 (Charcoal) |
| Lumen | Rematch | Zaplet 30, Stormwing 32, Voltlynx 33 (Magnet) |
| Vesta | Rematch | Cinderkit 31, Cragjaw 33, Pyrelion 34 (Charcoal) |

Kai's final team is built from `finalRival(starter)` so his ace always counters
the player's choice: the evolved counter-starter at Lv30 holding the matching
type item, plus Stormwing 28 and Cragjaw 28. He awards $5,000 on a win.

Rematches are ordinary trainer battles with their own flags, so each can be won
again after the ending. They only appear once `legendary_done` is set; before
that the leaders keep their original post-badge hint.

## Encounter table

| Map | Levels | Species pool |
| --- | --- | --- |
| Crimson Trail | 22–26 | Cinderkit, Cragjaw, Gnawrang, Galecrest, Thornweaver, Miasmaw, Riverfang, Voltlynx, Pyrelion (rare) |

Route 4 pacing is tuned so levels 24–30 need at most eight wild wins per level,
matching Route 1–3.

## Ending and post-game

`EndingScene` is a full-screen scrolling credits sequence with its own chiptune
track (`ending`). It is pushed after the catch dialogue, and on exit restores the
overworld at the summit crown, saves and plays the summit music. The `ending_seen`
and `legendary_done` flags are persisted in the existing v3 save format, so no
migration or version bump was needed.

After the ending:

- Prof. Alder has new post-game dialogue.
- Flint, Lumen and Vesta each offer their rematch team when talked to.
- The shrine altar shows a quiet feather instead of the guardian.
- Kai remains at the summit lodge area and comments on the finished journey.

## Music

Four tracks were added to the runtime sequencer:

| Track | Used by | Feel |
| --- | --- | --- |
| `summit` | Crimson Trail and summit town | broad, windy march |
| `crimson` | Crimson Gym | fast forge rhythm |
| `shrine` | Crimson Shrine | slow, sparse and eerie |
| `ending` | credits | warm closing theme |

## Content counts

| Table | Phase 1 | Phase 2 | Phase 3 |
| --- | --- | --- | --- |
| Species | 15 | 23 | 27 |
| Moves | 79 | 90 | 91 |
| Items | 8 | 8 | 9 |
| Held items | 8 | 11 | 11 |
| Traits | 9 | 9 | 9 |
| Trainers | 3 | 9 | 16 |
| Maps | 10 | 17 | 24 |

## Verification

- `npx tsc --noEmit` passes.
- `npm test` passes 56 tests across 8 files, including the new finale content,
  final-rival and save round-trip cases.
- `npm run validate` passes all content checks.
- `npm run balance` prints no hard matchups and keeps Route 4 pacing under the
  eight-win cap.
- `npm run build` passes (JS 303.13 kB, gzip 89.84 kB).
- Browser smoke check: badge-3 shrine gate, Crimson Trail encounters, Vesta
  battle and Crimson Ball reward, Elder gift, final Kai battle, Pyravane catch,
  credits, post-game reload and rematch dialogue; no console errors.
