# Phase 4: Dismemberment & Gore System
This phase adds the over-the-top violence and particle effects that define the game's aesthetic.

## Step 1: Limb Severing System
- When enemy takes damage, chance to sever limb based on damage amount
- Higher damage = higher chance of multiple limbs
- Track which limbs are severed on enemy character
- Severed limbs become independent physics objects
- Remaining character continues fighting (with reduced mobility if legs severed)

## Step 2: Limb Physics
- Create PhysicsLimb class for severed body parts
- Apply impulse force in direction away from damage source
- Simple physics: velocity, gravity, rotation
- Bounce on ground collision (reduced each bounce)
- Come to rest after energy dissipates

## Step 3: Death Explosion
- When enemy health depletes fully, explode into all remaining limbs
- Each limb gets random directional impulse
- Head always flies highest/farthest for comedy
- Torso breaks into chunks
- Limbs tumble with spin

## Step 4: Blood & Viscera Particles
- ParticleManager handles all particle effects
- Blood splatter on hit: spray of red particles from impact point
- Blood pool on ground where body lands (decal or flat geometry)
- Viscera chunks mixed with limbs (smaller cubes/spheres with meat texture)
- Particles fade over time, removed after duration

## Step 5: Performance Optimization
- Object pooling for limbs and particles (reuse instead of create/destroy)
- Limit active particles: cull oldest when exceeding max count
- Use instanced meshes for blood splatters (same geometry, many positions)
- Simplified physics for distant objects (or disable entirely)
- Fade and remove limbs after they settle (3-5 seconds)

## Step 6: Visual Polish
- Screen shake on large explosions or boss deaths
- Color flash on player damage
- Slow-mo effect on boss kill (0.3x speed for 0.5 seconds)
- Squash/stretch on impacts for cartoon feel
- Blood color variations (darker for more damage)

## Step 7: Gore Settings
- Allow multiple gore levels in case performance is an issue
- High: all effects enabled
- Medium: fewer particles, faster cleanup
- Low: minimal particles, instant cleanup
- Toggle outlines off on limbs for performance