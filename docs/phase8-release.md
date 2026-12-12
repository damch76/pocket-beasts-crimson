# Phase 8 — Release Prep & Save Tools

Phase 8 turns a complete game into something players can safely keep, move and
install. There is no new region content and no save-schema change: the format is
still **version 6**, and the existing keys are untouched.

## Save data

**SAVE DATA** is on the title screen and in the start menu. It shows the current
journey (trainer, badges, caught count, playtime) and offers two actions:

| Action | What it does |
| --- | --- |
| EXPORT SAVE | Produces a shareable `PBC-SAVE-1` code in a dialog, with **Copy code** and **Download file**. |
| IMPORT SAVE | Accepts a pasted code or a `.json` backup, checks it, previews the journey, then replaces the current save. |

### Code format

```
PBC-SAVE-1:<fnv1a-32 checksum>:<base64url JSON>
```

- The JSON is the same `{ version, player }` document written to localStorage.
- Whitespace is ignored, so codes wrapped by chat or email still load.
- FNV-1a catches a truncated or mistyped code before any parsing.
- Every import runs through `migrateSave()`, so v1–v6 backups are validated and
  migrated exactly like a normal load. A save from a newer version is rejected.
- Plain JSON files are accepted too, including the file produced by **Download
  file**.
- Importing is confirmed in the dialog and replaces the save on disk only after
  **Import & load** is pressed.

Nothing loaded from a code can bypass the item, species, move, flag or ID
validation already used for localStorage.

## Installable web app

The production build now ships:

- `public/manifest.webmanifest` — standalone display, theme colours and 192/512
  PNG icons (plus a maskable 512).
- `public/sw.js` — a versioned service worker. Navigation is network-first so an
  online visit picks up a new build; hashed Vite assets are cache-first. On
  install it reads the built `index.html` and precaches the hashed JS and CSS, so
  one visit is enough to play offline.
- `src/main.tsx` registers the worker only in production. Development keeps
  running without a service worker to avoid stale-cache confusion.
- `src/ui/InstallPrompt.tsx` shows **Install app** in the toolbar when the browser
  offers `beforeinstallprompt`.

`scripts/make-icons.mjs` regenerates the PNG icons from the same 16×16 pixel-art
approach as the game, using only Node's `zlib`. `npm run icons` recreates them.

The manifest and icons live under `public/`, so Vite copies them into `dist/`
unchanged. The service worker cache name must be bumped (`VERSION` at the top of
`sw.js`) with each release.

## Title screen

The title now shows a compact save line for the stored journey
(`RIN · 2 BADGES · 3:07`), a **SAVE DATA** menu entry, and the game version. The
menu was re-laid out for five entries and still fits the 160×144 screen with no
clipping.

## Rendering performance

The overworld used to redraw every visible tile with dozens of canvas operations
each frame. Static tile layers are now baked once per map into an offscreen
canvas (`src/game/render/mapLayer.ts`) and blitted with one `drawImage`; only
animated tiles (water, lava, the shrine altar) are redrawn on top. The cache holds
five maps and refreshes LRU order.

The camera is rounded to whole pixels before drawing, keeping the baked layer,
sprites and text on the pixel grid. Playwright measured a 16.7 ms p50 / 16.7 ms
p95 / 16.8 ms max frame interval in the overworld at 60 Hz.

## Packaging

```bash
npm run package
```

This runs the production build and writes:

```
release/pocket-beasts-crimson-web.zip
```

The archive contains `index.html`, `assets/`, `icons/`, `manifest.webmanifest`
and `sw.js` at its root. It is ready for an itch.io **HTML** project:

```bash
butler push release/pocket-beasts-crimson-web.zip <user>/<game>:html5
```

Set **Viewport** to `160 × 144`-friendly scaling (the game fills the available
width itself) and enable **Fullscreen button** / **Mobile friendly** in the itch
project settings. `vite.config.ts` uses `base: './'`, so the same archive works at
a domain root, in a subdirectory and inside itch.io's iframe.

## Verification

- `npx tsc --noEmit`
- `npm test` — **102 tests across 13 files**, including the new
  `tests/transfer.test.ts`
- `npm run validate` — 13 content tests
- `npm run balance`
- `npm run build` — 362.06 kB JS, 106.52 kB gzip
- Dev browser smoke — **31/31 checks**: title save summary, export dialog, code
  length, clipboard, dated JSON download, Escape/back, code validation errors,
  import preview and replacement, persistence after reload, JSON file import,
  60 fps overworld and mobile dialog fit.
- Production PWA smoke — **9/9 checks**: manifest, icons, service-worker
  activation, controller, precached shell/assets, and a full offline reload.
- `npm run package` — 113.4 kB web archive.
