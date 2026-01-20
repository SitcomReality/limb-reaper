# Audio & Sound Design

## Sound Effect Priorities

### Combat Sounds (Current + New)
- ✓ Hit sound (current: wet impact) - needs cartoon "pow" variant
- ✓ Sever sound (current: squelch) - good, maybe add pitch variation
- ✓ Explode sound (current: cartoon explosion) - good base
- **New:** Whoosh sounds for projectiles
- **New:** Zap/crackle for electric effects
- **New:** Sizzle for fire damage
- **New:** Clink/clang for orbital weapons hitting

### Weapon-Specific Sounds
- Each weapon type needs distinct audio signature
- **Fireball:** Whoosh + impact explosion
- **Spinning Blades:** Constant whirring + metal clinks on hit
- **Lightning Nova:** Charge-up buzz + electric discharge
- **Ice Shard:** Crystalline chime + crack on impact
- **Melee:** Cartoonish punch sounds (kapow, wham, sock)

### Enemy Sounds
- Spawn sound: Rise from ground, groan/growl
- Aggro sound: Occasional grunts while chasing
- Death sound: Comedic scream or "oof"
- Boss spawn: Dramatic orchestral hit or gong
- Boss death: Extended explosion with rumble

### UI Sounds
- ✓ Button click/hover
- **New:** Shop open/close (whoosh, ding)
- **New:** Purchase success (ka-ching, happy chime)
- **New:** Cannot afford (buzzer, error sound)
- **New:** Wave start (fanfare or bell)
- **New:** Wave timer warning (beep at 30s and 10s)
- **New:** Boss approaching (dramatic sting)

### Ambient & Music
- **Menu:** Upbeat, retro synth loop
- **Wave 1-3:** Light tension, simple beat
- **Wave 4-6:** Increased intensity, more layers
- **Wave 7-9:** High energy, full instrumentation
- **Wave 10+:** Maximum intensity, boss battle energy
- **Boss Waves:** Add dramatic orchestral layer
- **Shop:** Calm, thoughtful music (contrast to chaos)

## Spatial Audio
- Sounds positioned in 3D space based on source
- Enemy sounds fade with distance
- Impact sounds louder when near player
- Volume falloff: linear from 0-15 units

## Audio Mixing
- **Master volume:** User-controllable
- **SFX volume:** Separate slider for effects
- **Music volume:** Separate slider for music
- **Mix priority:**
  1. Player damage/death sounds (loudest)
  2. Weapon sounds
  3. Enemy sounds
  4. Ambient/music (quietest)

## Sound Variation
- Pitch randomization: ±10-20% per play
- Multiple sound files per effect (3-5 variants)
- Prevents audio fatigue from repetition
- Critical hits: pitch up slightly (+10%)
- Boss sounds: pitch down slightly (-10%)

## Performance
- Sound pooling: Reuse audio sources
- Max simultaneous sounds: 16-20
- Cull oldest/quietest sounds when over limit
- Preload all sounds at game start
- Compress audio files (MP3 or OGG)

## Implementation Notes
- Use Web Audio API (current ✓)
- AudioManager handles all playback ✓
- Spatial positioning for 3D sounds
- Duck music volume during important SFX (boss spawn, player damage)
- Crossfade between music tracks smoothly