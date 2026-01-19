# Phase 3: Combat System

This phase implements the auto-attack system, damage calculation, and core combat mechanics.

## Step 1: Attack System Architecture
- Create Attack class to represent projectiles/attack instances
- AttackManager handles creation and updates of all active attacks
- Each attack has: damage, position, velocity, lifetime, visual representation
- Attacks are owned by either player or enemies

## Step 2: Player Auto-Attack
- Player automatically attacks based on attackSpeed stat
- Attack cooldown timer decrements each frame
- When ready, create attack(s) targeting nearest enemy
- Brawler: single large projectile
- Pyromancer: smaller fire projectiles, multiple per attack (quantity stat)
- Attack visual: simple geometry (sphere, cone, etc.) with appropriate color/material

## Step 3: Attack Movement & Lifecycle
- Projectiles move toward target or in fixed direction
- Update position each frame based on velocity
- Check lifetime and remove expired attacks
- Homing vs straight-line based on attack type
- Visual trails or particle effects for movement

## Step 4: Collision Detection
- Efficient spatial partitioning or simple distance checks
- Check each attack against relevant targets (player attacks vs enemies, enemy attacks vs player)
- On hit: apply damage, trigger hit effects, remove attack (unless piercing)
- Piercing stat allows attack to continue through multiple enemies
- AoE attacks damage all enemies in radius

## Step 5: Damage Calculation
- Base damage from character + attack type
- Apply damage multipliers (crit, buffs, DoT)
- Crit chance check: if success, multiply by crit damage
- Subtract from target health
- Track damage dealt for stats/leaderboards

## Step 6: Enemy Attacks
- Simple melee attacks when in range of player
- Enemy attack cooldown based on enemy type
- Deal damage to player on hit
- No complex enemy projectiles in early waves (can add later)
- Damage feedback: screen shake, player color flash, sound

## Step 7: Death & Cleanup
- When health reaches zero, trigger death state
- Player death: game over state
- Enemy death: transition to dismemberment phase
- Remove attacks that belong to dead characters
- Update kill counter for player
</current_page>

phase4-dismemberment-gore.md