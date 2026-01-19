# Phase 7: Audio & Final Polish

This phase adds sound effects, music, and final gameplay polish.

## Step 1: Sound Effect System
- AudioManager handles all sound playback
- Use Web Audio API for better performance than Audio elements
- Sound effect pool/queue to prevent too many simultaneous sounds
- Spatial audio for combat (panned based on position)

## Step 2: Combat Audio
- Hit sounds: different for player hit vs enemy hit
- Attack sounds: whoosh/fire/impact based on attack type
- Explosion sound on enemy death (pitch varies by enemy size)
- Limb severing: wet impact sound
- Critical hit: special high-pitched sound

## Step 3: UI Audio
- Button click/hover sounds
- Upgrade selection sound (satisfying confirm tone)
- Wave start/complete sounds (fanfare)
- Game over sound (dramatic/comedic)

## Step 4: Ambient Audio
- Background music: intensity scales with wave number
- Music crossfade between menu and gameplay
- Boss wave gets special intense music layer
- Heartbeat sound when player low health

## Step 5: Gameplay Balance Pass
- Playtest each character through 10+ waves
- Tune enemy health/damage scaling
- Adjust upgrade power levels
- Balance stat importance (ensure no useless stats)
- Boss difficulty tuning
- Spawn rate adjustments

## Step 6: Visual Effects Polish
- Add more particle variety (smoke, sparks, debris)
- Impact effects on ground (cracks, scorch marks)
- Environmental destruction (optional: blood persists on ground)
- Enemy telegraphing: visual indicator before spawn
- Player attack telegraphing: charge-up effect

## Step 7: Performance & Optimization
- Profile frame time, identify bottlenecks
- Reduce draw calls with mesh batching/instancing
- Cull offscreen objects from rendering
- Simplify physics for distant objects
- Cap max entities (enemies + limbs + particles)
- Adaptive quality: reduce effects if FPS drops

## Step 8: Mobile-Specific Polish
- Touch controls feel responsive, proper dead zones
- UI elements sized appropriately for thumbs
- Test on various screen sizes/aspect ratios
- Prevent page scroll/zoom on touch
- Optimize for lower-end mobile devices
</current_page>

phase8-content-expansion.md