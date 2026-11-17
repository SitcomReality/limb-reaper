# Architecture

Limb Reaper is a single-page, zero-build ES-module app. `index.html` has one
script tag; everything else is a native `import`. Three.js is resolved by an
import map to the vendored module (`vendor/three/three.module.js`).

## Boot sequence (`js/main.js`)

1. Build the loading overlay immediately (before any module-level work that
   could fail), so the user sees something during image preload.
2. Construct the core: `GraphicsContext` (scene, camera, `WebGLRenderer`),
   `WorldEnvironment`, `CameraSystem`.
3. Construct the systems: `AudioManager`, `SaveManager`, `ShadowManager`,
   `EnvironmentManager`, `GameManager`, `UI`, `InputManager`, `UIBridge`,
   `ContactHandler`, `IndicatorSystem`, plus the `dev/` overlays.
4. Wire `GameManager.onStateChange` → `UIBridge.handleStateChange` (UI reacts to
   state changes rather than the reverse).
5. `preload()` the startup images, remove the overlay, `setState('START_MENU')`,
   start the animation loop.

`main.js` also publishes debug globals (`gameManagerRef`, `playerRef`,
`graphicsRef`, `balanceToolRef`, `devToolRef`) and sets `__APP_READY__` after the
first rendered frame.

## Frame loop

`animate()` runs on `requestAnimationFrame` and branches on state:

- `PLAYING` / `DYING` / `WINNING`:
  `player.updateCharacter(...)` → `gameManager.update(delta, ...)` →
  `shadowManager.update(...)` → `contactHandler.update(...)` (player vs enemies)
  → `cameraSystem.update(...)` → `indicatorSystem.update(gameManager.limbs)`.
- Menus: input deltas are drained and the camera keeps easing.
- Always: `ui.updateHealth/Wave/Meat/Timer/Stats/Weapons(...)` (so the HUD stays
  live behind menus), `ui.updateFloatingText(...)`, `graphics.render()`.

`GameManager.update` early-returns unless the state is `PLAYING`, `DYING` or
`WINNING`, then:

1. `WaveController.update` — counts the wave timer down, signals wave completion.
2. `SpawnManager.update` — releases queued spawns whose delay has elapsed.
3. `AttackManager.update` — advances projectiles/melee hitboxes, resolving hits
   through `CombatHandler.processHit`.
4. `EnvironmentManager.update` — recycles the ground/scenery around the player.
5. Enemy AI + contact damage, limb physics, pickups, death checks.

## State machine (`js/GameManager.js`)

| State | Meaning | Entered from |
|---|---|---|
| `START_MENU` | title screen, no player | boot |
| `WAVE_READY` | between waves; player can walk around | new game, `finishForging` |
| `PLAYING` | wave running | `startWave`, `resumeGame` |
| `PAUSED` | `Esc` during a wave | `pauseGame` |
| `FORGING` | upgrade draft after a wave | `UpgradeHandler.triggerForge` |
| `WEAPON_EFFECTS` | post-boss weapon-effect draft | `UpgradeHandler.triggerWeaponEffects` |
| `SHOPPING` | shop phase | shop flow |
| `DYING` | death spectacle | `startDeathSequence` |
| `WINNING` | wave-clear spectacle | `startWaveCompleteSpectacle` |
| `GAME_OVER` | run over, save deleted | `gameOver` |

`setState` only stores the value and fires `onStateChange`; all UI reaction lives
in `UIBridge`. Adding a state means: set it, handle it in
`UIBridge.handleStateChange`, and make sure `GameManager.update` either runs or
early-returns for it.

## Module map

| Path | Responsibility |
|---|---|
| `js/core/` | renderer, scene, camera, world/ground |
| `js/GameManager.js` | orchestrator: state, waves, saving, run stats |
| `js/game/` | sub-handlers: `CombatHandler`, `LimbHandler`, `UpgradeHandler`, `WaveController`, `SpectacleManager`, `ContactHandler`, `IndicatorSystem`, `RunStatsManager`, `GameStateSerializer`, `UIBridge` |
| `js/PlayerCharacter.js`, `js/player/` | player rig, movement, shadow, mystic head |
| `js/limbs/` | dismembered-limb constants, physics, visuals |
| `js/enemies/` | `EnemyCharacter`, `EnemyAbilities`, status effects, `data/EnemyConfigs.js` |
| `js/weapons/` | per-weapon behaviour (`ForwardProjectile`, `ChainLightning`, `OrbitalMines`, `SpinningBlades`, `BackwardProjectile`) |
| `js/AttackManager.js` | owns active attacks, hit resolution callbacks |
| `js/fx/` | particle pools, decals, billboards, texture atlas |
| `js/ui/`, `js/ui/hud/` | DOM screens (start, pause, upgrade, game over, wave ready, weapon select) and the HUD panels |
| `js/utils/` | `AssetManager` (URL resolution + preload), collision helpers |
| `js/input/TouchControls.js` | nipplejs virtual joystick for touch |
| `dev/` | `DevTool` (cheats, `V`) and `BalanceTool`/`BalanceAnalyzer` (`B`) |

## Rendering and UI split

- **World**: Three.js into a single `WebGLRenderer` canvas appended to
  `document.body` by `GraphicsContext`.
- **HUD**: DOM + CSS (`js/ui/hud/*`, `styles/hud.css`) for bars, counters and
  panels.
- **Overlay canvases**: two 2D canvases on top of the WebGL canvas —
  `#hud-indicator-canvas` (off-screen limb arrows, meat pickup pips) and
  `#floating-text-canvas` (damage numbers). They are cleared and redrawn each
  frame and stay empty when nothing needs showing.

## Persistence

- Key: `limb_reaper_save_v1` (`localStorage`).
- Serialised by `js/game/GameStateSerializer.js` (`serialize`/`deserialize`):
  state, wave number, meat, character, applied upgrades, current offers, run
  stats, player stats/health, weapon loadout.
- Written at meaningful transitions (`startNewGame`, `triggerForge`,
  `finishForging`, `selectUpgrade`); deleted on `gameOver` and by `CLEAR SAVE`.
- `deserialize` is deliberately thin — `GameManager.loadGame` applies the
  payload. There is no migration framework yet, so a payload change must be
  handled here.

## Conventions and invariants

- No bundler: every relative import needs an explicit `.js` extension.
- Three.js only via the import map; no CDN references anywhere (enforced by
  `webgame_check`, which fails on external URLs).
- Asset URLs through `img()`; audio by bare filename from the project root.
- `delta` is clamped/scaled through `GameManager.timeScale` (the spectacle
  system slows time for kills and deaths) — gameplay code should use the scaled
  delta it is given, not the raw frame delta.
- UI never mutates game state directly; it calls handlers that were injected by
  `UIBridge` (`onNewGame`, `onWaveStartConfirm`, `onUpgradeSelect`, ...).

## Extension points

- **New weapon**: subclass `js/weapons/Weapon.js`, add it to the weapon registry
  used by `js/Weapons.js`/`UpgradeData.js`, and give it an icon in `img/icons`.
- **New enemy**: add a config entry in `js/enemies/data/EnemyConfigs.js`; the
  spawner picks types by wave number in `js/WaveManager.pickEnemyType`.
- **New upgrade**: add an entry to `js/upgrades/UpgradeData.js`; the draft
  offers come from `UpgradeManager.getRandomUpgrades`.
- **New screen**: subclass the pattern in `js/ui/*Screen.js` (build DOM in the
  constructor, `show()`/`hide()` toggling `display`), then wire it in `UI.js`
  and `UIBridge`.