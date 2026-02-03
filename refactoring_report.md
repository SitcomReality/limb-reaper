# Refactoring & Optimization Report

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
    *   `HUDBottomBar.js` contains a massive `renderWeaponDetails` function (~100 LOC) mixing complex HTML string construction with logic for "previewing" stat changes. This is hard to read and maintain.
    *   `UpgradeScreen.js` mixes layout creation, card rendering, and game logic (validation of funds/health).
*   **Performance Heavy-Lifters:** 
    *   `UI.js`: `animateMeatPickup` creates a new `<img>` DOM element, appends it to body, and animates it via JS timeouts and inline styles for *every single meat chunk*. This causes layout thrashing and garbage collection spikes during high-density combat.
    *   `FloatingText.js`: Uses absolute positioned `div` elements for damage numbers. In a "bullet heaven" game, this creates significant DOM churn.
*   **Modernization:** Extensive use of `document.createElement` followed by multiple property assignments. Could be replaced by a small utility/helper for declarative element creation.

**Recommendations:**
*   **High Impact:** Replace `animateMeatPickup` DOM animation with a CSS animation class or move it to the `HUDIndicatorCanvas` for zero-DOM cost.
*   **Medium Impact:** Refactor `HUDBottomBar` to use a data-driven approach for stats mapping rather than hardcoded if/else blocks for every weapon type.

## 3. Weapons & Combat
**Files:** `js/weapons/*.js`, `js/Weapons.js`

*   **Violation of Open/Closed Principle:** `Weapon.js` base class contains a `getMappedStats` method that has specific `if (this.type === 'orbiting')` blocks. Every time a new weapon type is added, the base class must be modified.
*   **Performance Critical:** 
    *   **Shader Compilation Stutter:** `DeathQuake.js` (and potentially others) creates a `new THREE.ShaderMaterial` inside the `fire()` method. This forces the GPU to compile a shader *every time the weapon fires*, causing frame drops. Materials should be created once in the constructor or shared globally.
    *   `SpinningBlades.js` creates a new `THREE.CanvasTexture` and 2D Context inside `update` or `fire` logic in some branches. Texture generation is extremely expensive.
*   **Dead Code:** Some weapons have `needsTarget()` returning `true` but rely on generic targeting logic that might be redundant if the `AttackManager` handles it.

**Recommendations:**
*   **High Impact:** Move `ShaderMaterial` and `Texture` generation out of `fire()` methods. Create them once (static or singleton) and reuse them, modifying uniforms per instance.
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

## Summary of Priorities

1.  **Fix Shader/Texture Re-creation:** Immediate fix needed in `DeathQuake.js` and `SpinningBlades.js` to prevent runtime stutter.
2.  **Optimize Visual FX:** Move high-frequency UI (meat pickup, damage text) away from DOM manipulation.
3.  **Refactor Weapon Inheritance:** Clean up `Weapon.js` to remove type-specific branching.
4.  **UI Code Cleanup:** abstract HTML generation in HUD classes.