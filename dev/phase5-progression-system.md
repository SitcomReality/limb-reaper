# Phase 5: Progression & Upgrade System

This phase implements the meta-progression, stat upgrades, and ability modifications.

## Step 1: Stat Upgrade System
- Define all possible stat upgrades (health, damage, moveSpeed, attackSpeed, etc.)
- Each stat has: name, description, icon, rarity, upgrade amount
- Create upgrade pool: all possible upgrades available in run
- Weight/rarity system for random selection

## Step 2: Basic Upgrade UI (Waves 1, 2, 4, 5, etc.)
- After wave completes, pause game and show upgrade selection screen
- Display 3-4 random stat upgrades as cards/buttons
- Each card shows: stat name, current value, new value, description
- Player clicks to choose one upgrade
- Apply upgrade to player stats immediately
- Resume gameplay with next wave

## Step 3: Ability Upgrade System (After Boss Waves)
- Different upgrade pool: mechanical changes not just stat boosts
- Examples for Brawler:
  - "Cleave": attacks hit enemies in small AoE
  - "Heavy Strikes": slower attacks, much higher damage
  - "Whirlwind": attacks hit in circle around player
- Examples for Pyromancer:
  - "Explosive Flames": attacks explode on impact
  - "Flame Trail": leaves fire on ground that damages enemies
  - "Phoenix Form": take lethal damage, explode and revive once per run

## Step 4: Ability Upgrade UI
- More detailed UI after boss waves
- Show 3 ability upgrades as large cards
- Each card: ability name, description, visual preview/icon
- Synergies highlighted: show which stats boost this ability
- Can only choose one, others lost for this run

## Step 5: Stat Interaction System
- Quantity stat affects number of projectiles
- Piercing allows projectiles to pass through enemies
- AoE increases explosion/area effect radius
- Fire/DoT adds damage over time to attacks
- Knockback applies force to enemies on hit
- Life leech heals player for % of damage dealt
- Crit chance/damage for burst potential

## Step 6: Upgrade Application & Feedback
- When upgrade selected, show visual feedback (flash, particle effect)
- Update player stats immediately
- Store upgrade history for run summary
- Some upgrades modify attack behavior in AttackManager
- Display stat changes briefly on HUD before next wave

## Step 7: Difficulty Scaling
- Each wave increases enemy stats slightly
- Boss wave (every 3rd): significant stat increase
- Wave 10+: multiple bosses spawn together
- Scale spawn rate: more enemies spawn simultaneously
- Later waves have tougher base enemy types
</current_page>

phase6-save-system-ui.md