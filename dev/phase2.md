# Phase 2: Enemy System
This phase implements enemy spawning, AI, and wave management.

## Step 1: Enemy Character Class
- Create EnemyCharacter class extending Character
- Enemy stats: health, damage, moveSpeed, worth (currency/score)
- Enemy has simple state machine: SPAWNING, ACTIVE, DYING, DEAD
- Spawning animation (rise from ground, fade in, etc.)
- Track which limbs are severed

## Step 2: Enemy AI
- Simple move-toward-player behavior using vector math
- Calculate direction to player each frame
- Apply moveSpeed to position
- Rotate to face movement direction
- Add slight randomness/wandering to avoid perfect stacking
- Collision avoidance between enemies (simple repulsion)

## Step 3: Spawn System
- SpawnManager class handles enemy creation
- Calculate spawn position: random angle around player, distance between minDist and maxDist
- minDist/maxDist should be "just off screen" at standard camera zoom
- Check spawn position isn't blocked or too close to other enemies
- Spawn animation duration based on enemy type

## Step 4: Wave Configuration
- WaveManager class defines wave patterns
- Wave data: enemy types, counts, spawn delays, spawn patterns
- Wave 1: 5 basic enemies, spawn one at a time with 2 second delay
- Progressive difficulty: more enemies, new types, faster spawns
- Boss waves every third wave (different enemy type, higher stats)

## Step 5: Wave Flow
- Start wave: begin spawning enemies according to wave config
- During wave: track active enemy count
- Wave complete: when all enemies defeated
- Transition to upgrade screen
- Brief delay before next wave starts (after upgrades chosen)

## Step 6: Enemy Variety
- Create 2-3 basic enemy types with stat variations
- Fast/weak: high moveSpeed, low health
- Tank/slow: high health, low moveSpeed
- Balanced: medium stats
- Boss enemy type: much higher stats, larger size, different appearance
- Each type uses different appearance params for visual distinction