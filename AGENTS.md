# Limb Reaper

A 3D wave-survival "bullet-heaven" game that runs in the browser. You play a
dismembering reaper in a dark field: attacks tear limbs off enemies, the limbs
fly off as physics props and can be collected, and every wave ends in a decision
at the forge and a two-door omen choice. A run is **nine waves across three
acts**, ending in **The Last Sheaf** or in the ledger. Built with Three.js r160
and vanilla ES modules — **no build step, no package manager, no framework**.

- Entry point: `index.html` → `js/main.js`
- Stack: Three.js (vendored), Web Audio API, DOM/CSS HUD, `localStorage` saves
- Current design: `docs/redesign_v3.md` (implemented). v1/v2 are history.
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

Expected result: **20/21 checks pass**. The one failure, `canvas has content`,
is a harness limitation (it samples 2D canvases only; the game renders with
WebGL) — see `docs/testing.md`.

The committed end-to-end scenario covers boon → wave → forge → omen → boss relic
→ final boss → victory → persistent teeth:

```bash
node ~/.dsh/profiles/web/node_modules/.bin/webgame-harness run --scenario test/v3-loop.mjs
```

## The loop (v3)

```
START → BOON (3 cards, one signature effect)
  └─ WAVES 1..9, three acts (3 bosses)
       PLAYING → WINNING → [boss? RELIC pick] → BLOOD FORGE → OMEN pick → WAVE_READY
  ├─ die → THE LEDGER (summary, teeth, records)
  └─ kill The Last Sheaf (wave 9) → VICTORY
Between runs: THE OSSUARY — teeth, records, gallery, horizontal unlocks.
```

Economy: **meat** (run; kills, heads, limbs, wave clear; forge/temper/heal/
reroll/graft/capstone) and **bone dust** (run; bosses; capstones and grafts).
**Teeth** are persistent and buy *variety only* — boons and relics, never power.
See `docs/redesign_v3.md` for every dial.

## Architecture map

| Area | Where |
|---|---|
| Bootstrap + animation loop | `js/main.js` |
| State machine, run summary, saves | `js/GameManager.js`, `js/game/RunManager.js`, `js/game/WaveController.js` |
| Economy, harvest chain, meat/dust | `js/game/EconomyManager.js` |
| Builds: effect families, capstones, tempers | `js/build/EffectFamilies.js`, `js/build/Capstones.js`, `js/upgrades/UpgradeData.js`, `js/UpgradeManager.js` |
| Boss relics | `js/build/Relics.js`, `js/game/RelicManager.js`, `js/ui/RelicScreen.js` |
| Between-wave omens | `js/build/Omens.js`, `js/game/OmenManager.js`, `js/ui/OmenScreen.js` |
| Persistent meta | `js/meta/MetaProgress.js`, `js/ui/OssuaryScreen.js` |
| Waves / spawning / enemy scaling | `js/WaveManager.js`, `js/SpawnManager.js` |
| Renderer / scene / camera | `js/core/` |
| Player, movement, dismemberment | `js/PlayerCharacter.js`, `js/player/`, `js/limbs/` |
| Enemies | `js/enemies/` (configs in `js/enemies/data/EnemyConfigs.js`) |
| Weapons & hit resolution | `js/weapons/`, `js/AttackManager.js`, `js/game/CombatHandler.js` |
| Forge UI | `js/ui/UpgradeScreen.js`, `js/ui/forge/` |
| HUD & screens (DOM) | `js/ui/`, `js/ui/hud/` |
| Particles / decals | `js/fx/` |
| Audio, input, assets | `js/AudioManager.js`, `js/InputManager.js`, `js/input/TouchControls.js`, `js/utils/AssetManager.js` |
| Dev cheats (V) / balance overlay (B) | `dev/` |
| Styles | `styles.css` aggregates `styles/**` |

Game states: `START_MENU`, `BOON_SELECT`, `WAVE_READY`, `PLAYING`, `PAUSED`,
`FORGING`, `OMEN_SELECT`, `RELIC_SELECT`, `WEAPON_EFFECTS` (legacy),
`DYING`, `WINNING`, `GAME_OVER`, `VICTORY`.

## Conventions and invariants

- **No bundler.** Modules are loaded natively by the browser; relative import
  specifiers must always carry an explicit `.js` extension.
- **Three.js comes from the import map** in `index.html`
  (`"three": "./vendor/three/three.module.js"`). Nothing may point at a CDN.
  Do not add a `three/addons/` entry unless an addon is actually imported.
- **Asset URLs** go through `img()` from `js/utils/AssetManager.js`, which
  resolves relative to the module URL so the game also works from a
  subdirectory (GitHub Pages). Do not hardcode `/img/...`.
- **Run saves** use `limb_reaper_save_v1` (`js/SaveManager.js`), version 3
  payloads. Stats are saved, so `reapplyUpgrades()` must rebuild only slot-bound
  effects/capstones — never re-add stats or consumables.
- **Meta saves** use `limb_reaper_meta_v1` (`js/meta/MetaProgress.js`). Deleting
  a run must never delete teeth or records.
- **Audio** is fetched at startup by filename from the project root
  (`js/AudioManager.js`); a missing file only logs a warning.
- **One reward path.** Meat, dust, chain and relic multipliers all flow through
  `EconomyManager`; do not award meat by writing `gameManager.meat` directly.
- Debug globals on `window`: `gameManagerRef`, `playerRef`, `graphicsRef`,
  `balanceToolRef`, `devToolRef`, and `__APP_READY__` (set after the first
  rendered frame — the smoke test's readiness hook).

## Known issues

See `docs/known-issues.md` for evidence and suggested fixes. The headline one:

- Nine `.mp3` files have no recorded source or license
  (`docs/provenance.md` — resolve before publishing).
- The canvas check can never pass for a WebGL game; `docs/testing.md` records
  the expected 20/21 and the renderer assertions that replace it.
