# Wave Timer & Boss System

## Wave Timer Implementation

### Timer Display
- Large, visible countdown in HUD (90, 89, 88...)
- Color coding: white > yellow (30s) > red (10s)
- Optional: pulse effect when boss spawns
- Sound cue at 30s (boss spawn) and 10s (wave ending)

### Wave Flow
1. Wave starts: 90 second timer begins
2. Continuous enemy spawning based on spawn rate curve
3. At 30s: Boss spawns on waves 3, 6, 9, etc.
4. At 0s: Wave ends, brief "Wave Complete" screen
5. Auto-advance to next wave after 3-5 seconds

### Spawn Rate Curve
- Start: moderate spawn rate
- 0-30s: gradually increase spawn density
- 30-60s: peak spawn rate (maintain pressure)
- 60-90s: slight decrease to allow collecting stragglers
- Boss waves: reduce regular spawns slightly when boss is active

## Boss Mechanics

### Boss Spawn Trigger
- Only on waves divisible by 3 (3, 6, 9...)
- Spawns exactly at 30 second mark
- Dramatic entrance: screen shake, sound, brief slow-mo
- Boss spawn position: far from player but visible
- Clear visual/audio telegraph

### Boss Head Collection
- When boss dies, head becomes collectible (glows differently)
- Boss head worth 10-20 currency (scale with wave)
- Collecting boss head immediately opens shop interface
- Time stops while in shop (wave timer paused)
- Player invulnerable while shopping

### Boss Variants by Wave
- Wave 3: Basic boss (200 HP, moderate damage)
- Wave 6: Enhanced boss (400 HP, new attack pattern)
- Wave 9: Elite boss (600 HP, multiple phases)
- Wave 12+: Multiple bosses or super-bosses

## Enemy Spawning Balance
- Base spawn rate: 1 enemy per 3 seconds
- Wave multiplier: spawn rate increases 10% per wave
- Boss wave adjustment: -30% regular spawns when boss alive
- Max concurrent enemies: 20 (cull oldest if exceeded)
- Spawn distance: 12-18 units from player

## Victory Condition (Per Wave)
- Survive until timer reaches 0
- No requirement to kill all enemies
- Collecting heads is optional but incentivized
- Can choose to hunt aggressively or play defensive