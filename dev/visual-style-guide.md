# Visual Style Guide: Cartoon Violence

## Core Aesthetic Principles

### 80s/90s Cartoon References
- **Ren & Stimpy:** Grotesque close-ups, exaggerated expressions
- **Itchy & Scratchy:** Over-the-top violence with comedic timing
- **Rocko's Modern Life:** Surreal visuals, bold outlines
- **Early Simpsons:** Slapstick violence, squash & stretch
- **Looney Tunes Violence:** Anvils, explosions, impossible physics

### Visual Language
- **Bold black outlines** on all characters (current implementation ✓)
- **Vibrant, saturated colors** - no muddy or realistic tones
- **Exaggerated proportions** during impacts and deaths
- **Limited animation principles** - smear frames, holds, snappy timing
- **Contrast** between calm states and violent moments

## Character Design

### Base State
- Clean, simple shapes
- Thick black outlines (3-5% of model size)
- Solid, vibrant colors
- Minimal detail, maximum readability

### Impact States
- **Squash & Stretch:** Characters compress/elongate on hit
- **Flash Frames:** White or red flash for single frame on impact
- **Shake:** Brief violent shake/jitter
- **Eyes:** X's for dead enemies, spirals for stunned
- **Exaggerated Knockback:** Fly backward with motion blur/smear

### Death Animations
- **Wind-up:** Brief pause before exploding
- **Explosion:** Limbs fly in all directions with rotation
- **Facial Expression:** Frozen "oh no" face on head
- **Particle Burst:** Stars, swirls, impact lines
- **Sound Timing:** Cartoon "boing" or "pow" sound perfectly timed

## Environmental Effects

### Blood & Gore (Cartoonish)
- Bright red (not realistic dark red)
- Simple shapes - circles, splats
- Quick fade to avoid clutter
- Optional: green or purple blood for variety
- Minimal texture - flat colors with simple shading

### Impact Effects
- **Stars** around impact point (rotating)
- **Impact Lines** radiating outward
- **Dust Clouds** on ground impacts
- **Lightning Bolts** for electric effects
- **Spiral/Swirl** for dizzy effects

### Screen Effects
- **Screen Shake:** Intense but brief (0.1-0.2 seconds)
- **Flash:** White flash on big hits
- **Slow Motion:** Boss deaths get 0.5 seconds of slow-mo
- **Freeze Frames:** Pause on critical hits
- **Zoom In:** Quick camera push on boss spawn

## Color Palette Guidance

### Player Characters
- **Brawler:** Earthy tones (browns, greens) with bright red accents
- **Pyromancer:** Hot colors (oranges, reds, yellows)
- Avoid: gray, beige, washed-out colors

### Enemies
- Each enemy type has distinct color scheme
- **Basic:** Green skin, gray clothes
- **Fast:** Red skin, dark clothes (speed = danger)
- **Tank:** Blue skin, heavy armor colors
- **Boss:** Gold/orange skin, intimidating colors

### Effects
- **Fire:** Bright orange/yellow
- **Ice:** Cyan/white
- **Lightning:** Electric blue/white
- **Poison:** Bright toxic green
- **Blood:** Bright cherry red

## Animation Timing

### Impact Timing (in frames at 60fps)
- Anticipation: 3-6 frames
- Impact: 1-2 frames (flash/squash)
- Follow-through: 6-12 frames
- Settle: 6-10 frames

### Example: Enemy Death
1. Hit detected
2. **Frames 1-2:** Enemy flash white, squash toward impact
3. **Frame 3:** "Pop" to full size
4. **Frames 4-6:** Separate into limbs
5. **Frames 7-60:** Limbs fly outward with spin
6. **Frames 61+:** Fade out

## UI Style
- **Bold sans-serif fonts** (current Noto Sans is good)
- **High contrast** white text on dark backgrounds
- **Thick borders** on UI elements
- **Bright accent colors** for important info (health, currency)
- **Animation:** Bouncy, elastic easing on transitions
- **Icons:** Simple, readable, high contrast

## Particle Effects
- Simple geometric shapes (circles, squares, stars)
- Bright colors with slight glow
- Quick lifespan (0.5-1 second)
- Lots of particles for big moments
- Motion blur on fast particles

## Implementation Priorities
1. Screen shake on big impacts ✓ (needs tuning)
2. Flash frames on hit (white flash material swap)
3. Squash & stretch on character hits (scale manipulation)
4. Impact particles (stars, lines, dust)
5. Death animation improvements (more exaggerated)
6. Boss entrance effects (shake, slow-mo, zoom)
7. Cartoon sound effects (boings, pows, crashes)