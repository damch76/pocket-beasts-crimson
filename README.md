# Pocket Beasts: Crimson

A Game Boy Color–style creature-collecting RPG that runs in the browser. Everything
in it — creatures, moves, maps, character art, music — is original and generated
from code; no Nintendo assets are used or required.

## Play

```bash
npm install
npm run dev
```

Then open the printed URL (default `http://localhost:5173`). Build a static copy with:

```bash
npm run build
npm run preview
```

The production build is an installable PWA: use the **Install app** button when
the browser offers it, and the game keeps working offline after the first visit.
To make an itch.io upload:

```bash
npm run package
```

This writes `release/pocket-beasts-crimson-web.zip`; see
[`docs/phase8-release.md`](docs/phase8-release.md) for the upload settings.

## Controls

| Action | Keyboard | On-screen |
| --- | --- | --- |
| Move | Arrows / WASD | D-pad |
| Confirm / talk | `Z` or `Space` | A |
| Cancel / menu | `X` or `Esc` | B |
| Menu / close menu | `Enter` | START |

Progress is saved to `localStorage` under `pocket-beasts-crimson-save-v1`, with the
previous copy kept under `pocket-beasts-crimson-save-backup`. The current format is
version 6; v1–v6 saves are migrated on load, and a corrupt primary falls back
to the backup. Use the **Save** button above the screen, or save from a Beast Center
nurse. **Title** returns to the title screen; **Sound** toggles the chiptune audio
and effects.

**SAVE DATA** (title screen and start menu) exports the journey as a `PBC-SAVE-1`
text code or a dated JSON file, and imports either one with validation and a
confirmation preview. Treat a code like a password: it contains the whole save.

**OPTIONS** on the title screen and start menu sets text speed, music and effect
volume, and reduced motion. These choices live beside the save in
`pocket-beasts-crimson-settings-v1`, so they survive a new game or an erased save.

## What's in the game

- 160×144 logical canvas, integer-scaled and pixelated, with a delta-time game loop.
- Tile-based overworld: Willow Town, Route 1, Ember City, Route 2, Tidehollow Town,
  Route 3, the Crimson Trail, Crimson Summit, the Crimson Shrine and the post-game
  Battle Frontier, plus interiors, four Beast Centers, four Beast Marts, three gyms,
  a summit lodge and the Battle Tower.
- Badge-gated roads: the Ember Badge opens Route 2, the Volt Badge opens Route 3,
  and the Crimson Badge opens the shrine.
- Prof. Alder's lab: pick one of three starter beasts, then face your rival.
- Turn-based battles with the physical/special split, type effectiveness, PP, six
  status conditions, five-stat stage changes, abilities, held items, switching,
  catching and running.
- 27 original beasts (three starter lines, Route 1 wilds and their evolutions, a
  Tidehollow electric line, and the summit Fire and Rock lines), each with its own
  ability, procedural sprite and palette.
- Eleven held items and nine traits that change damage, turn order, status and
  recovery without extra menus in the middle of a fight.
- Sixteen authored trainers including three gym leaders and post-game rematch
  teams, plus generated Frontier opponents, money, per-town shop stock, healing,
  a scrolling bag, and save/continue.
- Quality-of-life tools: text speed from SLOW to INSTANT, separate music and
  effect volume, reduced battle motion, twelve-character nicknames, move-slot
  reordering, and a beast box that sorts by name, level or type while keeping
  withdraw, swap and deposit.
- Portable saves: **SAVE DATA** exports a checksummed text code or JSON backup and
  imports a code or file with validation, preview and replacement confirmation.
- Installable PWA: web manifest, pixel-art icons and a service worker that caches
  the built shell and hashed bundles for offline play after one visit.
- Release-ready build: a relative-base production bundle and `npm run package` for
  an itch.io HTML5 archive.
- Battle Frontier: a post-game ferry from Tidehollow opens after the shrine trial.
  Win-streak battles with your own or a rental team, a Frontier Brain every seventh
  win, three Brain seals, Battle Points and a BP exchange with the Apex Ball.
- Beast Journal: choose **JOURNAL** from the start menu for a 27-entry record with
  silhouettes for unseen species, full sprites and learnsets for caught ones,
  derived habitats and evolution families, and four claimable completion rewards.
- Field requests: boards in Willow Town and Tidehollow Town offer eight one-time
  errands — catches, type showings, team strength, badges, the Frontier streak and
  the shrine — paying money, items, held items and BP.
- Trainer Card: choose **CARD** from the start menu for a ranked profile, playtime,
  dex/request/Frontier records and twenty one-time achievements with money, item
  and BP rewards. Medals raise the card from Rookie to Crimson.
- Orin's move tutor in Tidehollow: remember an old learnset move for $300 (choosing
  a slot when the beast already knows four) or forget a move down to the last one.
- WebAudio chiptune tracks and sound effects generated at runtime, including harbor,
  electric-gym, summit, shrine, Frontier Brain and ending themes.
- Crimson Summit finale: the Crimson Gym, Kai's final battle, the Pyravane shrine
  encounter, a scrolling credits ending and repeatable gym-leader rematches after
  the credits.

## Project layout

```
src/
  game/
    game.ts            Game loop, scene stack, transitions, save/load, snapshots
    constants.ts       Screen size, tile size, palette, save key
    types.ts           Shared types (monsters, maps, player, snapshots)
    input.ts           Keyboard/touch button state
    audio.ts           Scheduled chiptune sequencer and SFX
    monster.ts         Monster creation, XP, leveling, naming
    moves.ts           Learnable-move listing, teaching, forgetting
    battle.ts          Damage, catch-rate and flee formulas
    balance.ts         Deterministic balance-table generator
    rng.ts             Seedable random source
    save.ts            Versioned localStorage persistence and migration
    transfer.ts        Checksummed save codes and JSON import validation
    format.ts          Shared playtime formatting
    settings.ts        Player comfort settings, validation and UI rates
    qol.ts             Nickname cleaning, box sorting and move swapping
    data/              Species, moves, items, held items, traits, trainers, maps,
                       frontier, journal milestones, field requests, achievements
    render/            Tiles, map layers, monster/person sprites, UI panels and bars
    scenes/            Title, overworld, battle, dialogue, menus, save data, ...
  ui/                  React shell: canvas host, HUD, touch controls, save dialog,
                       install prompt, error boundary
  App.tsx              Device frame, toolbar and snapshot HUD
  styles.css           Game Boy–inspired shell styling
tests/                 Unit, save-migration, transfer, content and balance tests
scripts/balance.ts     Balance table runner
scripts/make-icons.mjs Regenerates the PWA icons
scripts/package-itch.mjs Builds the itch.io HTML archive
public/                Manifest, service worker and PWA icons
docs/                  Baselines and design notes
```

The game core is framework-free; React only mounts the canvas and mirrors a small
snapshot for the HUD and toolbar.

## Tests and tools

```bash
npm test         # unit, save-migration, transfer and content-validation tests
npm run validate # content data only
npm run balance  # neutral, worst-matchup and XP-pacing tables
npm run build    # typecheck and production build
npm run package  # build and write release/pocket-beasts-crimson-web.zip
npm run icons    # regenerate the PWA PNG icons
```

`npm test` runs Vitest through `scripts/test.mjs`. The wrapper exists because this
sandbox sometimes aborts inside libc while Vitest tears its workers down after a
fully passing run; it accepts that one teardown-only exit and propagates real
failures. `npm run test:single` calls Vitest directly.

Phase 0 baselines (bundle size, frame timings, content counts) are in
[`docs/phase0-baseline.md`](docs/phase0-baseline.md); the Phase 1 battle and
progression notes are in
[`docs/phase1-battle-v2.md`](docs/phase1-battle-v2.md); the Phase 2 region, gym,
move tutor and shop notes are in
[`docs/phase2-world.md`](docs/phase2-world.md); the Phase 3 finale, shrine,
ending and rematch notes are in
[`docs/phase3-crimson-summit.md`](docs/phase3-crimson-summit.md); the Phase 4
Battle Frontier, BP economy and save-v4 notes are in
[`docs/phase4-battle-frontier.md`](docs/phase4-battle-frontier.md); the Phase 5
Beast Journal, field requests, rewards and save-v5 notes are in
[`docs/phase5-beast-journal.md`](docs/phase5-beast-journal.md); the Phase 6
Trainer Card, achievements, ranks and save-v6 notes are in
[`docs/phase6-trainer-card.md`](docs/phase6-trainer-card.md); the Phase 7 options,
nickname, move-order and box-sort notes are in
[`docs/phase7-quality-of-life.md`](docs/phase7-quality-of-life.md); and the Phase 8
save-transfer, PWA, performance and packaging notes are in
[`docs/phase8-release.md`](docs/phase8-release.md). Fixtures for the v1–v5 save
formats are in `tests/fixtures/`; every schema change needs a new fixture and a
migration test.

## Agent skills

Game-development skills for AI coding agents are installed from
[`gamedev-skills/awesome-gamedev-agent-skills`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills)
into `.agents/skills/` (80 skills plus the `router` dispatcher). OpenCode discovers
that directory automatically. To update or reinstall them:

```bash
npx skills add gamedev-skills/awesome-gamedev-agent-skills --agent opencode -y
```

`skills-lock.json` pins the installed set to a source commit. For a game-dev task,
start with the `router` skill; it selects the two or three relevant skills for the
engine and problem at hand.
