# Architecture

Limb Reaper is a single-page, zero-build ES-module app. `index.html` has one
script tag; everything else is a native `import`. Three.js is resolved by an
import map to the vendored module (`vendor/three/three.module.js`).

## Boot sequence (`js/main.js`)

1. Build the loading overlay immediately, before module-level work that could
   fail, so the user sees something during image preload.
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
- Always: `ui.updateHealth/Wave/Meat/Dust/Chain/Omen/Timer/Stats/Weapons(...)`
  (so the HUD stays live behind menus), `ui.updateFloatingText(...)`,
  `graphics.render()`.

`GameManager.update` early-returns unless the state is `PLAYING`, `DYING` or
`WINNING`, then:

1. `WaveController.update` — counts the wave timer down, signals wave completion.
2. `SpawnManager.update` — releases queued spawns whose delay has elapsed.
3. `AttackManager.update` — advances projectiles/melee/zones, resolving hits
   through `CombatHandler.processHit`; persistent ground zones tick damage.
4. `EnvironmentManager.update` — recycles the ground/scenery around the player.
5. Enemy AI + contact damage, limb physics/pickups, relic kill triggers,
   economy chain decay, death checks.

## State machine (`js/GameManager.js`)

| State | Meaning | Entered from |
|---|---|---|
| `START_MENU` | title screen, no player | boot |
| `BOON_SELECT` | run-start archetype pick | `onNewGame` |
| `WAVE_READY` | between waves; player can walk around | omen pick, continue |
| `PLAYING` | wave running | `startWave`, `resumeGame` |
| `PAUSED` | `Esc` during a wave | `pauseGame` |
| `WINNING` | wave-clear spectacle | `startWaveCompleteSpectacle` |
| `RELIC_SELECT` | boss reward (1 of 3) | `UpgradeHandler.triggerRelicChoice` |
| `FORGING` | The Blood Forge | `UpgradeHandler.triggerForge` |
| `OMEN_SELECT` | two doors for the next wave | `OmenManager.offerChoices` |
| `WEAPON_EFFECTS` | legacy post-boss draft (unused by the current flow) | `triggerWeaponEffects` |
| `DYING` | death spectacle | `startDeathSequence` (after Second Heart) |
| `GAME_OVER` | run ended; save deleted; teeth recorded | `gameOver` |
| `VICTORY` | The Last Sheaf felled; save deleted; teeth recorded | `triggerVictory` |

`setState` only stores the value and fires `onStateChange`; all UI reaction lives
in `UIBridge`. Adding a state means: set it, handle it in
`UIBridge.handleStateChange`, and make sure `GameManager.update` either runs or
early-returns for it.

## Run shape and systems

- **`js/game/RunManager.js`** is the single source for nine waves, three acts,
  boss cadence (`3/6/9`), boss types and base wave durations.
- **`js/game/EconomyManager.js`** owns meat, bone dust, the 2.5s harvest chain,
  kill/head/limb/wave-clear payouts, and all omen/relic multipliers.
- **`js/build/EffectFamilies.js`** defines PYRE/STORM/REND, the slot effect cap
  and dominant-family capstone eligibility. `js/build/Capstones.js` holds the
  three capstone definitions; `CombatHandler` executes them.
- **`js/build/Relics.js` + `js/game/RelicManager.js`** define and apply boss
  relics. Stat changes apply once at acquisition; flags rebuild on `CONTINUE`.
- **`js/build/Omens.js` + `js/game/OmenManager.js`** define the two-door choice,
  its one-wave spawn/health/speed/meat/duration modifiers, and persistence.
- **`js/meta/MetaProgress.js`** owns the separate `limb_reaper_meta_v1` save:
  teeth, records, gallery and horizontal unlocks for boons/relics.

## Module map

| Path | Responsibility |
|---|---|
| `js/core/` | renderer, scene, camera, world/ground |
| `js/GameManager.js` | orchestrator: state, waves, victory/death summary, saving |
| `js/game/` | `EconomyManager`, `RunManager`, `RelicManager`, `OmenManager`, `CombatHandler`, `LimbHandler`, `UpgradeHandler`, `WaveController`, `SpectacleManager`, `ContactHandler`, `IndicatorSystem`, `RunStatsManager`, `GameStateSerializer`, `UIBridge` |
| `js/build/` | `EffectFamilies`, `Capstones`, `Relics`, `Omens` (data + pure helpers) |
| `js/meta/` | `MetaProgress` (persistent teeth/records/unlocks) |
| `js/PlayerCharacter.js`, `js/player/` | player rig, movement, shadow, mystic head/glow |
| `js/limbs/` | dismembered-limb constants, physics, visuals |
| `js/enemies/` | `EnemyCharacter`, `EnemyAbilities`, status effects, `data/EnemyConfigs.js` |
| `js/weapons/` | projectile behaviours (`ForwardProjectile`, `BackwardProjectile`) |
| `js/AttackManager.js` | active attacks, collision, ground zones, on-expire hooks |
| `js/fx/` | particle pools, decals, billboards, texture atlas |
| `js/ui/`, `js/ui/hud/`, `js/ui/forge/` | DOM screens (start, boon, forge, omen, relic, victory, game over, Ossuary) and HUD panels |
| `js/utils/` | `AssetManager` (URL resolution + preload), collision helpers |
| `js/input/TouchControls.js` | nipplejs virtual joystick for touch |
| `dev/` | `DevTool` (cheats, `V`) and `BalanceTool`/`BalanceAnalyzer` (`B`) |

## Rendering and UI split

- **World**: Three.js into a single `WebGLRenderer` canvas appended to
  `document.body` by `GraphicsContext`.
- **HUD**: DOM + CSS (`js/ui/hud/*`, `styles/hud.css`) for bars, counters,
  chain/dust/omen indicators and panels.
- **Overlay canvases**: two 2D canvases on top of the WebGL canvas —
  `#hud-indicator-canvas` (off-screen limb arrows, meat pickup pips) and
  `#floating-text-canvas` (damage/heal/meat numbers). They stay empty when
  nothing needs showing, which is why the smoke test's canvas check reports
  zero painted samples.

## Persistence

Two independent `localStorage` payloads:

| Key | Owner | Contains |
|---|---|---|
| `limb_reaper_save_v1` | `js/SaveManager.js` + `js/game/GameStateSerializer.js` | state, wave, meat, dust, relics + relic state, omen state, player stats/health, applied upgrades/capstones, current offers, run stats/gallery |
| `limb_reaper_meta_v1` | `js/meta/MetaProgress.js` | teeth, runs/victories/best records, total kills/meat/heads/limbs, gallery, unlocked boons/relics |

- Run saves are written at meaningful transitions (`startNewGame`, forge,
  relic/omen choice, upgrade purchase) and deleted on victory/death.
- **Stats are saved, not replayed.** `UpgradeManager.reapplyUpgrades()` filters
  to slot-bound effects/capstones so `CONTINUE` never doubles tempers, relic
  stat changes or heals.
- Old v1/v2 payloads load with defaults (`dust=0`, no relics/omens) and are
  exercised by `.artifacts/verify/legacy-save.mjs`.
- Meta is never deleted by a run. `CLEAR SAVE` only removes the run.

## Conventions and invariants

- No bundler: every relative import needs an explicit `.js` extension.
- Three.js only via the import map; no CDN references anywhere (enforced by
  `webgame_check`, which fails on external URLs).
- Asset URLs through `img()`; audio by bare filename from the project root.
- `delta` is clamped/scaled through `GameManager.timeScale` (the spectacle
  system slows time for kills and deaths) — gameplay code should use the scaled
  delta it is given, not the raw frame delta.
- UI never mutates game state directly; it calls handlers injected by
  `UIBridge` (`onNewGame`, `onBoonSelect`, `onUpgradeSelect`, `onReforge`,
  `onGraft`, `onOmenSelect`, `onRelicSelect`, `onUnlock`, ...).
- One reward path: economy payouts go through `EconomyManager`; combat does not
  write `gameManager.meat` directly.

## Extension points

- **New effect**: add it to `WEAPON_EFFECTS` with a `family`, then consume its
  flattened keys in `Weapon.getMappedStats()` / `CombatHandler`. Add the family
  mapping in `EffectFamilies.js` and the threshold capstone in `Capstones.js`.
- **New relic**: add it to `Relics.js`; implement its hook in `RelicManager`
  (`onKill`, `onPlayerHit`, multipliers, or a stat applied at acquisition).
- **New omen**: add it to `Omens.js` with `mods`; hooks already read speed,
  damage, health, spawn bonus, duration, meat, head meat, pickup radius, dust,
  heal-start and sever chance.
- **New enemy**: add a config in `js/enemies/data/EnemyConfigs.js`; the spawner
  picks types by wave number in `WaveManager.pickEnemyType`. Normal enemies are
  automatically scaled by wave in `SpawnManager.applyWaveModifiers`.
- **New screen**: subclass the pattern in `js/ui/*Screen.js` (build DOM in the
  constructor, `show()`/`hide()` toggling `display`), then wire it in `UI.js`
  and `UIBridge`.
