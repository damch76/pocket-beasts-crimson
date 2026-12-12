# Phase 1 — Battle v2 and progression

Phase 1 turns the original battle loop into a small but complete creature-RPG
combat system. The goal was depth without a rewrite: every new rule is deterministic,
data-driven and covered by a test, and older saves keep working.

## What changed

### Physical / special split

Every move now has a `category`:

- **Physical** uses the attacker's Attack and the defender's Defense.
- **Special** uses the attacker's Sp. Atk and the defender's Sp. Def.
- **Status** moves never deal direct damage.

Beasts now carry `spAtk` and `spDef` stats in addition to HP, Attack, Defense and
Speed. The party summary shows all six values and marks each move `PHY`, `SPE` or
`STA`.

### Five-stat stage table

Attack, Defense, Sp. Atk, Sp. Def and Speed can each move between −6 and +6 with the
standard curve:

| Stage | −6 | −2 | 0 | +2 | +6 |
| --- | --- | --- | --- | --- | --- |
| Multiplier | 0.25 | 0.5 | 1 | 2 | 4 |

Stat stages reset when a beast switches out or faints. Speed stages and the `swift`
trait feed turn order; the `intimidate` trait drops the opposing Attack on entry.

### Trait (ability) effects

| Trait | Effect |
| --- | --- |
| Blaze / Torrent / Overgrow | 1.5× same-type move at ≤ 1/3 HP |
| Static | 30% chance to paralyze a foe that hits with a contact move |
| Sturdy | Survives a knock-out hit at full HP with 1 HP (once per battle) |
| Swift | 1.25× effective Speed |
| Guts | 1.5× physical Attack while statused |
| Shed Skin | 30% chance to clear a status at end of turn |
| Intimidate | Lowers the foe's Attack one stage on entry |

### Status conditions

| Status | Battle effect |
| --- | --- |
| Poison | 1/8 max HP at end of turn |
| Bad poison | 1/16, then 2/16, 3/16 … each turn |
| Paralysis | Halves Speed; 25% chance to lose the turn |
| Sleep | 1–3 turns |
| Burn | 1/16 max HP per turn; halves physical Attack |
| Freeze | Cannot move; 20% thaw chance per turn or a Fire move |

Fire types cannot be burned, Electric types cannot be paralyzed, and Poison types
cannot be poisoned. Catching is easier against statused beasts.

### Move effects

The battle engine now honours the effect fields already present in the move data:

- secondary status and stat chances (instead of a fixed 30%),
- drain and recoil,
- multi-hit moves (2–5 hits),
- healing moves,
- high critical-hit moves (1/8 instead of 1/16),
- type immunities and STAB.

### Held items

Eight held items ship in `src/game/data/heldItems.ts`:

- Charcoal, Mystic Water, Miracle Seed, Magnet, Hard Stone, Sharp Beak: 1.1× moves
  of the matching type.
- Leftovers: restores 1/16 max HP at the end of each turn.
- Sitrus Berry: restores 1/4 max HP once when HP falls below half.

Held items can be bought from the Beast Mart's new **HELD** tab and equipped from a
beast's party summary. Wild beasts occasionally carry one; catching the beast adds
the item to the player's inventory.

### Progression and storage

- `seen` and `caught` records are populated by battles and catches.
- A full party now sends new catches to the box instead of releasing them. Open the
  box with **START** from the party list: **A** withdraws when there is room, or lets
  you pick a teammate to swap with when the team is full. **START** on a beast's
  summary deposits it, unless it is your last one.
- The Beast Mart sells Hyper Potion, Full Heal and Ultra Ball alongside the original
  stock, with a scrolling list.
- The bag, shop and held-item screens scroll instead of truncating long lists.

### Save format v3

`SAVE_VERSION` is now `3`. The storage key is unchanged so existing journeys are still
found. Migration accepts v1 and v2 saves and fills in:

- the special stats, derived from the species base and level when absent,
- the box, held-item inventory, seen list and caught list,
- validated held items on each monster (unknown ids are dropped, not fatal).

Both the v1 and v2 fixtures are tested, and the backup/recovery path still works.

## Content counts

| Table | Count |
| --- | --- |
| Species | 15 |
| Moves | 79 |
| Held items | 8 |
| Traits | 9 |
| Trainers | 3 |
| Maps | 10 |

## Tuning pass (December 2026)

The first Phase 1 build was playable but had four pacing problems: bulky Rock
beasts were near-immune to neutral hits, the starter lines evolved at level 16
after the only gym was already over, Route 1 ran out of useful XP around level 10,
and held items cost more than the whole early-game purse. The pass targets were:

| Target | Result |
| --- | --- |
| Neutral same-level fight: 2–5 hits to KO | 2–3 hits for every species at level 10 |
| Longest same-level matchup at gym level: ≤ 12 hits | 4–11 hits at level 13 |
| Wild wins per level on Route 1: ≤ 8 | 1.4 at level 5, 7.5 at level 12 |
| Starter evolution before the badge | all three evolve at level 13 |
| Gym ace reachable at the level the route naturally reaches | Flint at 10/13; water/grass win at 11–12, fire needs a partner or potions |
| Start with a few potions and balls, not three held items | start purse $600 |

Concrete changes:

- **Rock bulk.** Pebblit moved from `40/80/100/35/45/20` to
  `52/75/82/35/50/20`; Golemite from `70/85/110/45/55/30` to
  `82/78/88/48/62/30`. They keep their slow, high-HP tank identity without
  turning every neutral hit into chip damage.
- **Evolution and moves.** Starters evolve at 13. Evolution no longer resets the
  moveset, and learning a fifth move replaces the oldest one. This preserves
  coverage (Emberling's Mud-Slap survives becoming Cindermaw) and keeps later
  learnset moves reachable.
- **Coverage.** Emberling learns Mud-Slap at 11 for the Rock gym; Sparkmouse and
  Poofume learn it at 13. Cindermaw gets Earth Power at 20. Leafling gets Body
  Slam at 12 and Titanbud at 16 so a 4× Grass resist cannot stall them forever.
  Other unused moves were added: Fury Swipes and Body Slam (Rattletail), Roost
  (Wingpip, Plumedart), Mega Drain (Leafling), Pin Missile (Vinecrawler), Aqua
  Ring (Aquafin), Body Slam (Sparkmouse).
- **Encounters.** Route 1 is now level 3–6 and includes Pebblit, Aquafin and
  Plumedart, so eight species are catchable and the player has a water/grass
  answer before the Rock gym.
- **Trainers.** Mira 3/3, Brom 3/4, Flint 10/13, rival 4. Mira and Brom are
  tutorials/optional walls rather than level spikes.
- **XP and economy.** `xpReward` uses `xpYield * level / 5` (was `/ 7`). Starting
  money is $600 (was $2,500). Potions are $200/$500/$1,200, balls
  $200/$500/$1,000, type held items $600 at 1.2×, Leftovers $900, Sitrus Berry
  $400.

## Balance snapshot (level 10, neutral target)

| Species | Best move | Category | Damage | Hits to KO |
| --- | --- | --- | --- | --- |
| Emberling | Ember | special | 12 | 3 |
| Aquapup | Bubble | special | 11 | 3 |
| Leafling | Vine Whip | physical | 11 | 3 |
| Cindermaw | Ember | special | 15 | 2 |
| Tidehowl | Bubble | special | 13 | 2 |
| Titanbud | Vine Whip | physical | 12 | 3 |
| Rattletail | Tackle | physical | 11 | 3 |
| Wingpip | Gust | special | 9 | 3 |
| Sparkmouse | Spark | physical | 12 | 3 |
| Pebblit | Rock Throw | physical | 16 | 2 |
| Vinecrawler | Bug Bite | physical | 12 | 3 |
| Poofume | Acid | special | 12 | 3 |
| Aquafin | Water Gun | special | 15 | 2 |
| Golemite | Rock Throw | physical | 16 | 2 |
| Plumedart | Gust | special | 11 | 3 |

`npm run balance` prints the neutral table, the longest same-level matchup per
species, and Route 1 XP pacing. The balance tests enforce 2–5 neutral hits,
no immune same-level matchup and ≤ 12 hits at level 13, and ≤ 8 wild wins per
level from 5 to 12.

## Verification

- `npx tsc --noEmit` passes.
- `npm test` passes 42 tests across 7 files.
- `npm run validate` passes both content checks.
- `npm run build` passes (JS 256.42 kB, gzip 78.92 kB).
- Browser smoke check: party summary, held-item equip, held-item shop tab, a full
  two-beast trainer battle, money/XP/seen updates, and no console errors. After the
  tuning pass: a new game starts at $600, a wild Pebblit battle renders, and an
  Emberling reaching level 13 evolves into Cindermaw while keeping Mud-Slap.
- Frames still hold 60 fps after the additions (180-frame samples, p50 16.7 ms,
  p95 16.8 ms) on title, overworld and battle. The 393-wide phone still renders a
  360×324 canvas with no horizontal overflow.
