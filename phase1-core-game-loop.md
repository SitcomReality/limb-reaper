# Phase 1: Core Game Loop & Player Control

This phase establishes the fundamental game structure, player control, and camera system.

## Step 1: Refactor Scene for Gameplay
- Remove or hide the lil-gui interface (keep params accessible programmatically)
- Remove orbit controls
- Clear existing character spawning system
- Set up game state management (menu, playing, upgrading, game-over)

## Step 2: Character Selection System
- Create character definitions with unique stats and abilities
- Character 1: "Brawler" - high damage, slow attack speed, single target focused
- Character 2: "Pyromancer" - lower damage, faster attacks, AoE and DoT focused
- Each character has: base stats, appearance params, default attack pattern
- Create character select screen with visual preview of each character

## Step 3: Player Character Implementation
- Create PlayerCharacter class extending Character
- Add input handling for WASD movement (desktop) and nipplejs (mobile)
- Movement should translate the character's root position
- Implement stat system: health, damage, moveSpeed, attackSpeed, etc.
- Character always faces direction of movement or nearest enemy

## Step 4: Camera System
- Fixed camera following player from high angle (60-70 degrees from horizontal)
- Camera positioned above and behind player
- Smooth lerp-based following with slight lag for polish
- Camera distance should show appropriate spawn radius
- No user camera control during gameplay

## Step 5: Game State Manager
- Create GameManager class to handle state transitions
- States: CHARACTER_SELECT, PLAYING, WAVE_COMPLETE, UPGRADING, GAME_OVER
- Manage wave number, enemy count, player stats
- Handle pause/resume logic
- Time tracking for wave duration

## Step 6: Basic UI Layer
- Health bar for player
- Wave number display
- Kill counter
- Simple fade transitions between states
- Mobile-optimized layout (controls don't obscure gameplay)
</current_page>

phase2-enemy-system.md