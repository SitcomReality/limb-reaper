# Weapon & Ability System

## Attack Slot Architecture

### Slot System
- Each character has exactly 2 attack slots
- Slot 1: Pre-filled with character's starting weapon
- Slot 2: Empty at run start
- Each slot updates independently
- Can have same weapon in both slots (double up strategy)

### Starting Weapons by Character

**Brawler**
- Melee Pummel: Close-range punches, high damage, short range
- Stats: 25 damage, 1.0 attack speed, 2.0 range

**Pyromancer**
- Fireball: Basic projectile, moderate damage, medium speed
- Stats: 15 damage, 1.5 attack speed, 12.0 range

## Weapon Categories

### Projectile Weapons
- Fire in specific direction (toward enemy or cursor)
- Examples: Fireball, Ice Shard, Boomerang, Arrow Volley

### Orbital Weapons
- Objects that orbit around player continuously
- Deal damage on contact
- Examples: Spinning Blades, Orbital Skulls, Chain Whip

### Area Weapons
- Create damaging zones or pulses
- Stationary or follows player
- Examples: Fire Aura, Lightning Nova, Poison Cloud

### Melee Weapons
- Short-range, high damage
- Examples: Pummel, Uppercut, Spinning Kick

## Weapon Examples with Progression

### Spinning Blades (Orbital)
- **Cost:** 20 heads
- **Level 1:** 1 blade orbits player, 10 damage per hit
- **Level 2:** 2 blades orbit, 15 damage
- **Level 3:** 3 blades orbit faster
- **Level 4:** Blades occasionally shoot out at enemies
- **Level 5:** 4 blades, pierce through enemies

### Lightning Nova (Area)
- **Cost:** 25 heads
- **Level 1:** Emit nova every 3 seconds, 20 damage, 3 unit radius
- **Level 2:** Every 2 seconds, 25 damage
- **Level 3:** 5 unit radius
- **Level 4:** Chains to nearby enemies
- **Level 5:** Every 1.5 seconds, leaves electric field

### Ice Shard (Projectile)
- **Cost:** 15 heads
- **Level 1:** Single shard, 12 damage, slows enemy 20%
- **Level 2:** 18 damage, slows 30%
- **Level 3:** Shoots 2 shards in spread
- **Level 4:** Shards pierce 1 enemy
- **Level 5:** Shards explode into smaller shards on impact

### Blood Aura (Area)
- **Cost:** 30 heads
- **Level 1:** Constant damage aura, 5 damage/sec, 2 unit radius
- **Level 2:** 8 damage/sec, heal 10% of damage dealt
- **Level 3:** 3 unit radius
- **Level 4:** 12 damage/sec, slow enemies in aura
- **Level 5:** Aura pulses every second for burst damage

## Weapon Pool & Availability

### Tier 1 (Available Wave 3+)
- Fireball, Ice Shard, Spinning Blades, Blood Aura
- Cost: 15-20 heads

### Tier 2 (Available Wave 6+)
- Lightning Nova, Boomerang, Poison Cloud, Chain Whip
- Cost: 20-25 heads

### Tier 3 (Available Wave 9+)
- Meteor Storm, Death Ray, Thorns Aura, Explosive Pummel
- Cost: 25-35 heads

### Synergy System (Optional)
- Certain weapon combinations provide bonuses
- Fire + Ice = alternating damage types, +10% damage
- Multiple Orbitals = speed boost
- Multiple Area = overlapping zones deal double damage

## Implementation Notes
- Each weapon is a separate class extending base Weapon class
- AttackManager handles updating all active weapons
- Visual feedback: each weapon has unique particle effects, sounds, colors
- Balance: ensure no single weapon is always best choice
- Variety: encourage experimentation with different builds