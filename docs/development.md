# Development

## Prerequisites

Nothing to install. The project is plain ES modules + CSS with no build step, no
`package.json`, and no dependencies of its own — Three.js and nipplejs are
vendored under `vendor/` (see `../vendor/README.md`).

You only need:

- a static HTTP server (any of them)
- a browser with WebGL 2 and ES module + import map support (Firefox, Chrome,
  Edge, Safari 16.4+)

## First run

From the project root:

```bash
node /home/reality/.dsh/skills/setup-project/scripts/serve.mjs . --port=8181
# → http://127.0.0.1:8181/
```

Any static server works, e.g.:

```bash
python3 -m http.server 8181 --bind 127.0.0.1   # then open http://127.0.0.1:8181/
```

**Do not open `index.html` over `file://`.** ES modules, the import map and the
audio `fetch()` calls are blocked by CORS on `file://`, so the page stays on the
loading overlay.

**Port 8080 is permanently occupied on this machine** by an unrelated app. Pick
another port (`8181`, `3000`, `5173`, `4321`) or let the server choose
(`--port=0`).

### What you should see

1. A short `LOADING...` overlay while the startup images preload.
2. The start screen with the **Limb Reaper** logo and `NEW GAME`.
3. `NEW GAME` → the **boon picker** (three cards) → the wave-ready panel →
   `START NEXT WAVE` → gameplay.

`SKIP` on the boon picker starts the plain Reaper. Continuing a saved run skips
the picker and restores the boon's stats and signature effect.

Audio starts only after the first click/keypress (browser autoplay policy); the
`AudioManager` attaches `resume` listeners for that.

## Project layout

```
index.html            import map + module entry
styles.css            aggregates styles/**; declares @font-face via styles/fonts.css
assets/fonts/         self-hosted woff2 files + their licenses
vendor/               three.js r160 module build, nipplejs 0.10.1 ESM sources
js/                   game modules (see docs/architecture.md)
dev/                  cheat + balance overlays (V / B keys)
img/                  artwork and icons
*.mp3                 sound effects loaded at startup
webgame.config.json   browser smoke-test definition
```

## Configuration

There is no runtime configuration file. The knobs that exist:

| What | Where |
|---|---|
| Default "DNA" (colours, proportions, walk/run tuning) | `js/params.js` |
| Enemy stats and behaviour | `js/enemies/data/EnemyConfigs.js` |
| Upgrade pool | `js/upgrades/UpgradeData.js` |
| Wave pacing (spawn interval, duration, boss waves) | `js/WaveManager.js` |
| Save key and payload shape | `js/SaveManager.js`, `js/game/GameStateSerializer.js` |
| Mute / volume | `js/AudioManager.js` (persisted with the save) |

## Hosting under a subpath

The game is published at `https://sitcomreality.github.io/limb-reaper/`, so it
must not assume it is served from `/`. Two mechanisms handle that:

- image paths go through `img()` in `js/utils/AssetManager.js`, which resolves
  from the module's own URL;
- audio is fetched by bare filename (`hit.mp3`), which resolves relative to the
  document URL — correct as long as `index.html` sits at the root of whatever
  path it is served from.

If you move `index.html` into a subdirectory, move the `.mp3` files with it (or
route the audio loads through `AssetManager` too).

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Stuck on `LOADING...` | Opened via `file://`, or a startup image 404s. Serve over HTTP and check the Network tab. |
| Blank canvas, console shows `Failed to resolve module specifier "three"` | `index.html` lost its import map, or `vendor/three/three.module.js` is missing. |
| `Failed to load sound: hit.mp3` warning | An `.mp3` is missing from the project root. Only that sound is skipped. |
| No audio at all | Browsers require a gesture first — click the page once. Check the mute button in the HUD. |
| Old save state after a change | `localStorage` key `limb_reaper_save_v1`; clear it via `CLEAR SAVE` on the start screen or `localStorage.removeItem('limb_reaper_save_v1')`. |
| `EADDRINUSE` | Another server owns the port; pass a different `--port`. |
| Fonts look wrong | `assets/fonts/*.woff2` missing, or `styles/fonts.css` no longer imported by `styles.css`. |

## Working on the code

- Keep the no-build rule: relative imports need explicit `.js` extensions.
- Never reintroduce a CDN URL — see `AGENTS.md` for the invariants.
- After a change, run `webgame_check` and `webgame_smoke` (see
  `docs/testing.md`) and reload the page in a browser.