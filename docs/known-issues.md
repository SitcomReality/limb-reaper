# Known issues

Found during setup on 2026-11-18, then revisited during the loop redesign the
same day. M1 and M2 were fixed by that pass; the rest are still open. Ordered by
severity.

## High — release blocker

### H1. Nine sound effects have no recorded source or licence

- **Evidence:** `explode.mp3`, `hit.mp3`, `impact_heavy.mp3`, `level_up.mp3`,
  `sever.mp3`, `shoot_fire.mp3`, `shoot_ice.mp3`, `shoot_lightning.mp3`,
  `asset_name.mp3` sit in the project root. No `LICENSE`, `CREDITS`, or
  attribution file exists, and no source URL appears in the repo. Loaded by
  `js/AudioManager.js:49`.
- **Impact:** the game cannot be published or redistributed until each file's
  origin and licence are known. The rest of the project is open source / public
  domain / © SitcomReality, but audio is explicitly outside that default.
- **Suggested fix:** identify each file (original recording? freesound? a
  commercial pack?) and record it in `docs/provenance.md`; replace anything
  unlicensed with CC0 audio. Do not ship until this table is empty.

## Medium

### M1. The cheat menu ships in the production build — **fixed 2026-11-18**

- **Was:** `DevTool` was instantiated and bound to `V` unconditionally, so any
  player could skip waves or grant themselves meat.
- **Fix (`f03c8fb`):** `js/main.js` now computes
  `devEnabled = ?dev flag || localhost hostname`; `BalanceTool`/`DevTool` are
  only constructed and their keys only bound when that is true.
- **Verify:** on a LAN host or the published site, `V` and `B` do nothing and
  `window.devToolRef`/`window.balanceToolRef` stay undefined.

### M2. Dev and balance overlays are constructed unconditionally — **fixed 2026-11-18**

- **Was:** both tools built their DOM at boot for every visitor.
- **Fix (`f03c8fb`):** same gate as M1 — neither constructor runs unless dev
  mode is enabled, so production ships no hidden panels.

### M3. Dead code: unused screens, weapons and panels

- **Evidence** (no importer anywhere outside the file itself):
  - `js/ui/CharacterSelectScreen.js` — never instantiated; `js/UI.js` only
    constructs `WeaponSelectScreen`. Its stylesheet is still shipped via
    `styles.css:6` (`styles/screens/select.css`).
  - `js/weapons/ChainLightning.js`, `js/weapons/OrbitalMines.js`,
    `js/weapons/SpinningBlades.js` — `js/PlayerCharacter.js:80-83` only ever
    constructs `BackwardProjectile` and `ForwardProjectile`. The "Chain
    Lightning" in `js/upgrades/UpgradeData.js:53` is a weapon *effect*
    (`chaining`), not this class.
  - `js/Weapons.js` — barrel file re-exporting two of the weapons; nothing
    imports the barrel.
  - `js/ui/StatPanel.js`, `js/ui/WeaponPanel.js` — superseded by
    `js/ui/hud/HUDStatsPanel.js` and `js/ui/hud/HUDWeaponPanel.js`.
- **Impact:** ~24 KB of dead modules plus a shipped stylesheet; the next reader
  has to work out which of the two weapon panels and two select screens is live.
  `refactoring_report.md` already flags `SpinningBlades.js` for a texture-alloc
  audit — that audit is moot while the file is unused.
- **Suggested fix:** delete them in a dedicated cleanup commit (after a final
  `grep` for string-based lookups), then update `refactoring_report.md`.

## Low

### L1. `asset_name.mp3` is an unreferenced duplicate

- **Evidence:** the file exists in the root, is byte-identical in size to
  `shoot_fire.mp3` (13,836 bytes), and appears in no source file — the
  `soundFiles` map in `js/AudioManager.js:49` loads eight sounds and not this
  one.
- **Impact:** dead weight and one more unlicensed audio file to resolve (H1).
- **Suggested fix:** delete it, or wire it up if it was meant to be a distinct
  sound.

### L2. `WeaponSelectScreen` legacy branch builds zero cards

- **Evidence:** `js/ui/WeaponSelectScreen.js:26` declares
  `const starters = []` and then iterates it; the loop body that would create
  cards never runs.
- **Impact:** the "starter weapon" path is a no-op, so the screen is only ever
  populated by whatever calls it later. Anyone reading it will assume starter
  selection works.
- **Suggested fix:** either implement the starter list or delete the branch and
  rename the class to reflect its real job.

### L3. Audio paths bypass `AssetManager`

- **Evidence:** `js/utils/AssetManager.js` exists specifically so the game works
  from a subdirectory (GitHub Pages), but `js/AudioManager.js:50` fetches bare
  filenames (`'hit.mp3'`), which resolve against the *document* URL.
- **Impact:** works today because `index.html` sits at the root of the published
  path; breaks the moment the page is served from a nested route.
- **Suggested fix:** add an `asset()` helper next to `img()` and use it for the
  sound map.

### L4. Debug `console.log` calls in shipping code

- **Evidence:** `js/PlayerCharacter.js:98` and `:104` log on every weapon-effect
  application; `js/UpgradeManager.js:215,228` log every applied upgrade;
  `js/params.js:45` logs a config dump; `dev/DevTool.js:100-107` logs weapon
  state.
- **Impact:** console noise during normal play, and it makes "no console
  errors" checks harder to read.
- **Suggested fix:** delete them, or route them through a `DEBUG` flag.

## Verification gap (not a code defect)

### V1. The smoke test's canvas check can never pass for this game

- **Evidence:** `webgame_smoke` reports
  `✗ canvas has content: every canvas measured zero painted samples` with
  `canvas[0]: no 2d context`. The harness samples canvases through
  `getContext('2d')`; the game renders its world through WebGL.
- **Impact:** every run exits non-zero even when the game is healthy.
- **Suggested fix:** none in this project. `docs/testing.md` records the
  expected pass ratio (currently 19/20 after the boon step was added to
  `webgame.config.json`) and the renderer assertions that replace it.