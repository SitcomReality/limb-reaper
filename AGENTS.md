# Limb Reaper

A 3D wave-survival "bullet-heaven" game that runs in the browser. You play a
dismembering reaper: attacks tear limbs off enemies, the limbs fly off as
physics props (and can be collected), and each wave ends in an upgrade pick.
Built with Three.js r160 and vanilla ES modules — **no build step, no package
manager, no framework**.

- Entry point: `index.html` → `js/main.js`
- Stack: Three.js (vendored), Web Audio API, DOM/CSS HUD, `localStorage` saves
- Origin: SitcomReality, hosted at `https://sitcomreality.github.io/limb-reaper/`
  (see `docs/provenance.md`)

## Run it locally

ES modules, import maps and `fetch()` do not work over `file://`, so serve the
directory over HTTP:

```bash
# zero-dependency static server (any static server works)
node /home/reality/.dsh/skills/setup-project/scripts/serve.mjs . --port=8181
# → http://127.0.0.1:8181/
```

`python3 -m http.server 8181 --bind 127.0.0.1` works too. Port 8080 is
permanently occupied on this machine — never use it.

Verified 2026-11-18: page loads, NEW GAME → boon picker → wave starts, enemies
spawn, the player moves and takes damage. Details in `docs/development.md`;
loop design and rationale in `docs/redesign_v1.md`; the v2 design series
(economy, combat, offers, meta) is `docs/redesign_v2*.md`.

## Verify a change

```bash
# static: syntax, import/asset resolution, external URLs, readiness hook
webgame_check

# browser smoke test: start menu → wave → gameplay assertions + screenshots
webgame_smoke
```

Both are DSH tools; the same checks are available in a terminal as
`webgame-harness check` / `webgame-harness smoke` (installed at
`~/.dsh/profiles/web/node_modules/.bin/`). They start and stop their own
server, so nothing needs to be running first.

Expected result: **19/20 checks pass**. The one failure, `canvas has content`,
is a harness limitation (it samples 2D canvases only; the game renders with
WebGL) — see `docs/testing.md`.

## Architecture map

| Area | Where |
|---|---|
| Bootstrap + animation loop | `js/main.js` |
| State machine, waves, saves | `js/GameManager.js`, `js/WaveManager.js`, `js/game/WaveController.js` |
| Renderer / scene / camera | `js/core/` |
| Player, movement, dismemberment | `js/PlayerCharacter.js`, `js/player/`, `js/limbs/` |
| Enemies | `js/enemies/` (configs in `js/enemies/data/EnemyConfigs.js`) |
| Weapons & hit resolution | `js/weapons/`, `js/AttackManager.js`, `js/game/CombatHandler.js` |
| Upgrades / meta progression | `js/upgrades/`, `js/UpgradeManager.js` |
| HUD & screens (DOM) | `js/ui/`, `js/ui/hud/` |
| Particles / decals | `js/fx/` |
| Audio, input, assets | `js/AudioManager.js`, `js/InputManager.js`, `js/input/TouchControls.js`, `js/utils/AssetManager.js` |
| Dev cheats (V) / balance overlay (B) | `dev/` |
| Styles | `styles.css` aggregates `styles/**` |

Game states: `START_MENU`, `BOON_SELECT`, `WAVE_READY`, `PLAYING`, `PAUSED`,
`FORGING`, `WEAPON_EFFECTS`, `SHOPPING`, `DYING`, `WINNING`, `GAME_OVER`.

## Conventions and invariants

- **No bundler.** Modules are loaded natively by the browser; relative import
  specifiers must always carry an explicit `.js` extension.
- **Three.js comes from the import map** in `index.html`
  (`"three": "./vendor/three/three.module.js"`). Nothing may point at a CDN.
  Do not add a `three/addons/` entry unless an addon is actually imported.
- **Asset URLs** go through `img()` from `js/utils/AssetManager.js`, which
  resolves relative to the module URL so the game also works from a
  subdirectory (GitHub Pages). Do not hardcode `/img/...`.
- **Saves** live under the `localStorage` key `limb_reaper_save_v1`
  (`js/SaveManager.js`). Changing the payload shape requires a migration.
- **Audio** is fetched at startup by filename from the project root
  (`js/AudioManager.js`); a missing file only logs a warning.
- Debug globals on `window`: `gameManagerRef`, `playerRef`, `graphicsRef`,
  `balanceToolRef`, `devToolRef`, and `__APP_READY__` (set after the first
  rendered frame — the smoke test's readiness hook).

## Known issues

Not fixed during setup; see `docs/known-issues.md` for evidence and suggested
fixes. The headline ones:

- `js/ui/CharacterSelectScreen.js` is dead code (never instantiated). The
  character *configs* it used are live again via the boon picker.
- The unused weapon classes (`ChainLightning`, `OrbitalMines`,
  `SpinningBlades`) and `js/Weapons.js` are still dead code.
- `asset_name.mp3` is an unreferenced duplicate of `shoot_fire.mp3`.
- Nine `.mp3` files have no recorded source or license
  (`docs/provenance.md` — resolve before publishing).