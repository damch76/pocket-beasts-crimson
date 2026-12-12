# Phase 7 — Quality of Life & Settings

Phase 7 is a comfort pass rather than new region content. It closes the gaps
players hit every session: text that types too slowly, a fixed audio mix, a
party summary with no way to rename or reorder moves, and a box that only listed
beasts in catch order.

No save-format change was needed. Settings are deliberately stored beside the
save so a new journey or an erased save does not throw away accessibility
choices.

## Options

Open **OPTIONS** from the start menu, or from the title screen before loading a
journey.

| Row | Values | Effect |
| --- | --- | --- |
| TEXT SPEED | SLOW · NORMAL · FAST · INSTANT | Dialogue and battle text reveal rate; INSTANT skips the typewriter. |
| MUSIC | OFF · LOW · MED · HIGH | Chiptune volume, independent of effects. |
| SOUND FX | OFF · LOW · MED · HIGH | Menu, battle, healing and pickup sounds. |
| MOTION | FULL · REDUCED | REDUCED stops battle screen shake. |
| BACK | — | Returns to the previous screen. |

`A` or right cycles forward, left cycles back, and `B` leaves the screen. Every
change is written immediately to:

```
pocket-beasts-crimson-settings-v1
```

The settings object is normalised on load, so an edited blob with an unknown
text speed, out-of-range volume or non-boolean motion flag falls back to a safe
value instead of breaking the title screen.

### Audio

`AudioEngine` now owns separate music and effect gain multipliers. Muting from
the toolbar is still a master switch and still remembers itself under
`pbc-muted`; the two volume rows scale the scheduler and SFX independently.

## Nicknames

A beast can be renamed from **BEASTS → summary → NICKNAME**. The naming screen
is a D-pad keyboard:

- arrows move across `A–Z`, `0–9`, `-`, `.` and `'`,
- `A` adds the highlighted character,
- `B` deletes the last character,
- SPACE / DEL / DONE / CANCEL are the action row below the grid,
- `START` finishes from anywhere.

Names are trimmed, capped at twelve characters, and cleared when they are empty
or simply repeat the species name. Sorting and battle messages use the stored
name through the existing `nameOf()` helper.

## Move order

**BEASTS → summary → MOVE ORDER** lets the player pick up a move with `A`, move
the cursor, and swap it with `A` again. `B` cancels a pending pick and then
leaves the screen. PP and move ids travel with the slot, so no moves are
forgotten or refilled by reordering.

## Box sorting

The beast box header now shows a sort mode. `LEFT` / `RIGHT` cycle:

- `BOX` — stored order,
- `NAME` — nickname or species name,
- `LEVEL` — highest level first,
- `TYPE` — primary type, then name.

Sorting reorders the saved box array rather than a temporary view, so the chosen
order survives saving and reloading. The cursor follows the selected beast to
its new position. Withdraw and swap work exactly as before.

## Implementation notes

- `src/game/settings.ts`: settings types, defaults, validation, storage,
  text-speed rates and volume gains.
- `src/game/qol.ts`: nickname cleaning, stable box sorting and move swapping.
- `src/game/scenes/settings.ts`: the options screen.
- `src/game/scenes/name.ts`: the D-pad nickname entry screen.
- `src/game/scenes/moveOrder.ts`: move-slot reordering.
- `src/game/scenes/party.ts`: action menu for held items, move order and names.
- `src/game/scenes/box.ts`: sort modes and cursor preservation.
- `src/game/scenes/dialogue.ts` / `battle.ts`: shared text-speed rate.
- `src/game/audio.ts`: independent music and effect levels.
- `src/game/scenes/title.ts` / `menu.ts`: **OPTIONS** entry points.
- `tests/settings.test.ts`: defaults, normalisation, persistence and rates.
- `tests/qol.test.ts`: nickname limits, sorting and move swaps.

## Verification

- `npx tsc --noEmit`
- `npm test` — 94 tests across 12 files
- `npm run validate`
- `npm run balance`
- `npm run build`
- Browser smoke: options from the menu and title, text speed, independent music
  and effect levels, reduced motion, persisted settings, party action menu, move
  swap, nickname entry, all four box sorts, save/reload persistence, mobile
  width and console errors.
