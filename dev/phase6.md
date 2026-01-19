# Phase 6: Save System & Complete UI
This phase implements persistence, menus, and all remaining UI elements.

## Step 1: Save Data Structure
- SaveManager class handles localStorage operations
- Save data includes: character choice, wave number, player stats, current health, upgrades acquired
- Serialize to JSON for localStorage
- Validate loaded data (check version compatibility)

## Step 2: Auto-Save Implementation
- Save after each wave completion (before showing upgrades)
- Save after selecting upgrade
- Don't save during wave (prevents save-scumming)
- Debounce saves to avoid excessive writes

## Step 3: Start Menu UI
- Title screen with game name/logo
- "New Game" button always visible
- "Continue" button only if save exists, shows wave number
- "Delete Save" option if save exists
- Character select screen after choosing "New Game"
- Simple, clean mobile-friendly layout

## Step 4: Game Over Flow
- Death triggers GAME_OVER state
- Show run summary: waves survived, enemies killed, upgrades taken
- "Restart" button to return to start menu
- Delete save game on death
- Brief death animation (screen fade to red, slow motion)

## Step 5: In-Game HUD
- Top bar: health bar, wave number, kill count
- Health bar with smooth transitions, color coding (green > yellow > red)
- Wave counter: "Wave X" 
- Kill counter: number of enemies defeated this run
- All UI scaled and positioned for mobile (no overlap with controls)
- Minimal HUD during gameplay (fullscreen experience)

## Step 6: Upgrade Selection UI Polish
- Smooth transitions entering/exiting upgrade screen
- Card hover/selection states
- Visual preview of what upgrade does (animation, icon)
- Color coding: stat upgrades blue, ability upgrades gold/purple
- Mobile: large touch targets, swipe between options
- Timer to auto-select random upgrade after 20 seconds (keeps pace)

## Step 7: Settings & Polish
- Pause menu (button in corner)
- Settings: gore level, audio toggle, controls sensitivity
- Mobile controls: nipplejs for movement, placed bottom-left
- Confirm before deleting save or starting new game
- Loading screen while initializing (brief, for asset loading)
- Performance monitoring: display FPS toggle for debugging