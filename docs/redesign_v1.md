# Loop redesign v1 — 2026-11-18

The game's tech was sound but the loop around it never settled (see
[game_design_and_mechanics_needs_improving.md](./game_design_and_mechanics_needs_improving.md)).
This pass rebuilt the loop around one rule: **movement and positioning are the
skill; aim and damage happen automatically.** Five commits, each playable on its
own.

## The loop now

```
START MENU
  └─ NEW GAME → CHOOSE YOUR BOON (3 cards, one click, 10s)
       └─ WAVE_READY → PLAYING (20–60s wave, auto-aim, auto-fire)
            └─ FORGE every wave (stat cards + 2 weapon-effect cards + free reforge)
                 └─ WAVE_READY → …
```

| State | Screen | Notes |
|---|---|---|
| `BOON_SELECT` | `#boon-screen` | 3 random archetypes from `js/player/Boons.js`; one grants a signature effect |
| `WAVE_READY` | `#wave-ready-screen` | shows `WEAPONS: 2 • EFFECTS: n` |
| `FORGING` | `#upgrade-screen` ("THE FORGE") | stats, two effect cards, and a free reforge row per slot |

## What changed

### 1. HUD truth + no shipped dev tools (`f03c8fb`)

- Every stat formatter in `js/ui/hud/HUDConstants.js` runs through a
  `num(value, fallback)` guard, so HUD slots show `0`/`—` instead of `NaN%` /
  `undefined`.
- The wave-ready panel counts the real weapon list instead of the legacy
  single-weapon field.
- `dev/DevTool.js` and `dev/BalanceTool.js` are only constructed and key-bound
  on `localhost` or with `?dev` in the URL (`js/main.js`).

### 2. Auto-aim by default, slot 2 becomes the kite gun (`2bf5179`)

- `PlayerCharacter.updateAim()` locks onto the nearest `ACTIVE` enemy every
  frame; the model lerps toward that facing, moving or not.
- `ForwardProjectile` fires at the aim target; `BackwardProjectile` fires
  *away* from it, so Retreat Fire is now "shoot while you run" instead of
  "walk backwards to shoot".
- `Weapon.needsTarget()` returns true for everything, so new weapons
  auto-aim by default rather than needing the rare `targeting` effect.

### 3. Minute one (`a3f9504`)

- Instant pressure: first spawns land at ~1.6s cadence, ~1s intervals after.
- Wave budget is explicit: `WaveManager.waveDuration()` → 20s (wave 1), 30s
  (wave 2), 45s (waves 3–5), 60s (later).
- Because the first wave is 20s and the forge opens at the end of every wave,
  **the first upgrade arrives at ~20–24 seconds** (the wave-end spectacle adds a
  few seconds) — inside the hook window.

### 4. Every forge offers identity (`e6ffa22`)

- `UpgradeManager.getRandomUpgrades(..., isForge)` appends two
  `weapon_effect` offers to the four stat cards. Cost scales with wave
  (`≈ (20 + 3·wave) × (1 + 0.2·wave)` meat).
- Those two offers render in their own **signature-effects strip above the stat
  grid** (`js/ui/UpgradeScreen.js`, `.forge-effects` in
  `styles/screens/upgrade.css`), and the five stat/health cards are forced into
  one row on desktop, so the identity choice is never below the fold and the
  grid is never sliced by the reforge/actions bars.
- The forge screen gained a **reforge row per weapon slot**: free, instantly
  clears all effects on that slot. Effect lock-in is gone; experimenting is
  free and reversible, which is the point of the effect system.
- Effects are still flat-stacking data in `weapon.effects`, consumed by
  `Weapon.getMappedStats()` and `CombatHandler` — no new combat code.

### 5. Run-start boon picker (`3c77190`)

- `js/player/Boons.js` turns the dormant `CHARACTER_TYPES` into boons: stat
  block + one signature effect (`enable_aoe`, `enable_dot`, `piercing`,
  `multi_projectile`). `pickBoons(3)` samples three per run; `SKIP` starts the
  plain Reaper.
- `js/ui/BoonSelectScreen.js` is the picker; stats are rendered with real
  labels (`DAMAGE ×1.5`, `CRIT 25%`) instead of raw keys.
- The signature effect is recorded in `upgradeManager.appliedUpgrades`, so
  `CONTINUE` restores it exactly once (verified: effect values identical after
  reload).

## Design rules for what comes next

1. **Input stays one stick.** If an idea needs a second aim input, it is the
   wrong idea for this game.
2. **Every wave ends with a decision that changes how you play**, not only how
   big the numbers are. Stats support an identity; effects define it.
3. **The first 30 seconds must contain a kill, a pickup, and a choice.**
   Anything added to the intro must not push the first forge past ~25s.
4. **Never ship a HUD slot that can read `undefined`.** New stats must be added
   to `HUDConstants.js` in the same commit.
5. **Tune by feel in a real run, not by spreadsheet.** The wave budget lives in
   `WaveManager.waveDuration()` — that is the dial, not individual spawn
   entries.

## Verification

- `webgame-harness check`: 0 errors, 0 warnings.
- `webgame-harness smoke`: **19/20 checks pass**; the only failure is the known
  WebGL-vs-2D-canvas limitation (`canvas has content`), documented in
  `docs/testing.md`.
- A scripted full-loop run (boon → wave 1 → natural forge at ~24s → buy effect →
  reforge → wave 2) passes **23/23**, including the reforge strip and the
  effect offers being visible without scrolling.
- Scenario runs (kept under `.artifacts/verify/`, gitignored): boon pick, boon
  survive–reload–continue, forge effect purchase + free reforge, auto-aim/kite
  directions, wave-1 pacing, HUD values.

## Backlog the redesign deliberately left alone

- Boss variety, enemy behaviours, and arena events — the loop can carry them
  now, but they are content, not mechanism.
- Meta progression (permanent unlocks) — one run should be fun before five
  runs are.
- The three unused weapon classes (`ChainLightning`, `OrbitalMines`,
  `SpinningBlades`) are still the cheapest source of *new slot behaviours* if
  the effect list starts feeling thin.
- Audio licensing (H1 in `docs/known-issues.md`) remains the release blocker.
