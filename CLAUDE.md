# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Roles

Claude Code is the overseer and architect: it designs the change, writes the spec, delegates the implementation to opencode, then reviews the diff and runs the checks itself before reporting done.

If you are an opencode agent working from such a spec, implement it yourself and do not delegate.

## Project

A Game Boy Color-style creature-collecting RPG for the browser (Vite, TypeScript, React shell, canvas). All creatures, moves, maps, art and music are original and generated from code. Do not add Nintendo or other third-party assets.

## Commands

```bash
npm ci --include=dev   # --include=dev matters when NODE_ENV=production, which otherwise skips vitest and vite
npm run dev            # http://localhost:5173
npm test               # all tests
npm run validate       # content data checks only (tests/content.test.ts)
npm run balance        # balance and XP-pacing tables; optional level argument
npm run build          # tsc --noEmit (src and tests) + vite build
npm run package        # build + itch.io zip in release/
npm run icons          # regenerate the PWA icons

# one file or one test
npm run test:single -- tests/save.test.ts -t "v1 fixture"
```

There is no linter. `tsc` in `npm run build` is the static check.

`npm test` goes through `scripts/test.mjs`, which treats a libc abort (exit 139) during Vitest teardown as a pass when every test passed. `test:single` calls Vitest directly and does not.

## Architecture

**Core and shell.** `src/game` has no React dependency. `Game` (`game.ts`) owns the loop, input, audio, state and a stack of `Scene`s (`scenes/scene.ts`). Only the top scene updates; rendering starts at the highest `opaque` scene, so overlays (dialogue, choices) set `opaque = false`. React (`src/App.tsx`, `src/ui/`) mounts the canvas and reads a `Snapshot` through `useSyncExternalStore`, so call `game.refresh()` after changing state that the HUD shows. The save import/export dialog is DOM, not canvas: `game.transfer` opens it and blocks game input. In dev builds the instance is exposed as `window.__game` for browser checks.

**Content is data plus script ids.** Species, moves, items, trainers and so on live in `game/data/*.ts`; maps live in `data/maps.json`, one character per tile (drawing and collision in `render/tiles.ts`). NPCs, beasts and triggers in a map name a `script` id, which needs a matching `case` in `OverworldScene.runScript` (`scenes/overworld.ts`). Map validation only checks that the id is non-empty: an unhandled NPC id just says `...`, and an unhandled beast or trigger does nothing.

**Story progress** is `player.flags`. Maps gate on it (`badge`/`flag` on warps, `hideFlag` on NPCs and beasts).

**Validation.** `data/validate.ts` cross-checks ids across the data tables and that every map is reachable from `willow`; add checks there for new tables. `content.test.ts` also asserts minimum content counts.

**Randomness** comes from `game.rng` (seedable `mulberry32`), passed into battle formulas, so do not call `Math.random` in game logic. The daily sighting and gift (`daily.ts`) are deterministic per UTC day instead.

**Rendering** targets a 160×144 canvas. `render/mapLayer.ts` bakes each map's static tiles into a cached offscreen canvas; animated tiles are redrawn on top, so a new animated tile must be handled there.

**Battles.** Formulas are in `battle.ts`; turn flow is `scenes/battle.ts`, sequenced with promises that resolve as message lines are dismissed. Frontier rental battles temporarily swap the real party, which is why `game.save()` refuses while a `BattleScene` is on the stack.

## Saves

`SAVE_VERSION` in `constants.ts` is the source of truth for the format. `SAVE_KEY` ends in `-v1` on purpose so existing journeys are found; do not rename it. All loads, including imported codes (`transfer.ts`), go through `migrateSave` in `save.ts`, which rebuilds the object field by field. A new `PlayerState` or `Monster` field that is not normalised there is silently dropped on load.

For a schema change: bump `SAVE_VERSION`, set the default in `newGameState`, normalise the field in `migrateSave`, and add a fixture in `tests/fixtures/` with a migration test.

Player settings are stored separately (`settings.ts`) and survive a new game.

## Releasing

Bump `GAME_VERSION` (`constants.ts`) and the service worker's `VERSION` (`public/sw.js`); the latter names the offline cache. The service worker is registered only in production builds.

## Docs

`docs/phase*.md` are per-phase design notes. They and `README.md` can lag the code (save version, content and test counts), so check the source.
