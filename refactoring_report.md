# Refactoring & Optimization Report

> **Status note (2026-04):** Several items in this report have been completed since
> it was originally written. Each section is annotated with its current status.

---

This report analyzes the "Limb Reaper" codebase to identify areas for size reduction, complexity management, and performance optimization.

## 1. Core Systems & Game Manager
**Files:** `js/GameManager.js`, `js/game/*Handler.js`

*   **High Complexity:** `GameManager.js` acts as a "God Class," handling state, game loops, saving, and sub-manager orchestration. It deeply couples logic that could be event-driven.
*   **Redundancy:** 
    *   `CombatHandler.js` and `EnemyAbilities.js` both contain distinct logic for calculating damage, spawning floating text, and playing sounds. This "Hit/Damage" logic should be unified into a single pipeline to ensure consistent handling of crits, dodges, and visual feedback regardless of the source (Player vs. Enemy or Enemy vs. Player).
    *   Saving/Loading logic in `GameManager.js` manually sanitizes stats. This could be moved to `SaveManager.js` or a specific serialization utility.
*   **Performance:** `GameManager.update` iterates through multiple manager updates sequentially. While necessary, the `contactHandler.update` involves an $O(N*M)$ check (Player vs Enemies) which is currently fast enough but scales poorly.

**Recommendations:**
*   **Medium Impact:** Extract the main game loop out of `main.js` and `GameManager.js` into a dedicated `GameLoop` class or keep `main.js` cleaner.
*   **High Impact:** Centralize "DamageEvent" processing. Instead of `CombatHandler` and `EnemyAbilities` manually updating HP and UI, they should dispatch an event/object to a central processor.

## 2. UI Systems
**Files:** `js/ui/*.js`, `js/ui/hud/*.js`

*   **Cognitive Complexity:** 
    *   `HUDBottomBar.js` previously contained a massive `renderWeaponDetails` function mixing complex HTML string construction with logic for "previewing" stat changes. ✅ **DONE** — extracted into `HUDWeaponPanel.js` and `HUDStatsPanel.js`.
    *   `UpgradeScreen.js` mixes layout creation, card rendering, and game logic (validation of funds/health).
*   **Performance Heavy-Lifters:** 
    *   `UI.js`: `animateMeatPickup` previously created a new DOM element per meat pickup. ✅ **DONE** — moved to the `HUDIndicatorCanvas` canvas-based system for zero-DOM cost.
    *   `FloatingText.js`: Uses absolute positioned `div` elements for damage numbers. In a "bullet heaven" game, this creates significant DOM churn. Still pending.
*   **Image Path Management:** Previously all images used absolute root paths (`/img/...`) that broke GitHub Pages deployment. ✅ **DONE** — `js/utils/AssetManager.js` now centralises path resolution via `img()` and provides a startup preloader with loading indicator.
*   **Duplicate STAT_ICONS:** Previously defined in `UpgradeScreen.js`, `StatPanel.js`, `CharacterSelectScreen.js`, and `HUDConstants.js`. ✅ **DONE** — canonical map lives in `HUDConstants.js`; all other files import from it.

**Remaining Recommendations:**
*   **Medium Impact:** Refactor `HUDBottomBar` to use a data-driven approach for stats mapping rather than hardcoded if/else blocks for every weapon type.

## 3. Weapons & Combat
**Files:** `js/weapons/*.js`, `js/Weapons.js`

*   **Violation of Open/Closed Principle:** `Weapon.js` base class contains a `getMappedStats` method that has specific `if (this.type === 'orbiting')` blocks. Every time a new weapon type is added, the base class must be modified.
*   **Performance Critical:** 
    *   **Shader Compilation Stutter:** The `DeathQuake` weapon (removed/renamed) and `SpinningBlades.js` previously created shader materials inside `fire()`. ✅ **DONE for DeathQuake** (weapon removed). `SpinningBlades.js` should be audited to confirm materials are not recreated per-fire.
    *   `SpinningBlades.js` creates a new `THREE.CanvasTexture` and 2D Context inside `update` or `fire` logic in some branches. Texture generation is extremely expensive.
*   **Dead Code:** Some weapons have `needsTarget()` returning `true` but rely on generic targeting logic that might be redundant if the `AttackManager` handles it.

**Recommendations:**
*   **High Impact:** Verify that `SpinningBlades.js` does not recreate textures per-frame/per-fire. Create them once in the constructor or as static shared instances.
*   **Medium Impact:** Refactor `getMappedStats` to allow subclasses to define their own stat mappings, removing the switch-statement bloat from the base class.

## 4. Enemies & AI
**Files:** `js/enemies/*.js`

*   **Redundancy:** `EnemyCharacter.js` handles movement, collision, and simple state. However, `EnemyAbilities.js` contains the execution logic for attacks. The coupling is loose but relies on passing the entire `gameManager` around.
*   **Performance:** `EnemyAbilities.js` performs distance checks (`dist <= range`) inside `perform`, often duplicating checks done by the caller.

**Recommendations:**
*   **Low Impact:** Consolidate enemy configuration and behavior.

## 5. Input & Controls
**Files:** `js/InputManager.js`

*   **Complexity:** `setupMobileControls` contains a large block of code dynamically importing `nipplejs`, styling a container, and setting up event listeners. This logic is heavily tied to the specific DOM structure of the HUD.
*   **Modernization:** `window.addEventListener` calls are scattered.

**Recommendations:**
*   **Medium Impact:** Extract Joystick logic into a separate `TouchControls.js` module to keep `InputManager` focused purely on state normalization.

## Summary of Remaining Priorities

1.  **Verify SpinningBlades texture/shader handling** to prevent per-fire recreation.
2.  **Optimize FloatingText** — move damage numbers away from DOM manipulation.
3.  **Refactor Weapon Inheritance** — clean up `Weapon.js` to remove type-specific branching.
4.  **Extract mobile joystick** into a `TouchControls.js` module.
