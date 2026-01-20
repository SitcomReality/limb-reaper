# Head Currency & Shop System

## Currency Design

### Head Values
- Regular enemy head: 1 head
- Fast enemy head: 1 head
- Tank enemy head: 2 heads
- Boss head: 10 + (waveNumber * 2) heads

### Currency Display
- Persistent counter in HUD: "Heads: X"
- Icon: small skull or head silhouette
- Update animation when collected
- Running total across entire run (doesn't reset between waves)

### Collection Feedback
- Pickup sound (different for regular vs boss heads)
- Small particle burst on collection
- Number popup showing value (+1, +2, +10, etc.)

## Shop Interface

### Triggering Shop
- Only accessible by collecting a boss head
- Wave timer pauses
- Enemies freeze or despawn
- Background dims/blurs
- Shop UI slides in from side or fades in

### Shop Layout
- Currency display at top
- 3-4 weapon/ability options displayed as cards
- Each card shows:
  - Name and icon
  - Cost in heads
  - Current level (if owned)
  - Description
  - Preview animation or visual
- "Skip" or "Close" button (free, but loses shop opportunity)

### Shop Inventory Generation
- Random selection from available weapon pool
- Weight towards weapons player doesn't own
- If owned weapon appears: shows as upgrade, reduced cost
- Higher wave = access to rarer/stronger weapons
- Can reroll once per shop for small cost (5 heads?)

## Purchase & Upgrade System

### First-Time Purchase
- Costs full price (15-30 heads depending on rarity)
- Goes into next available attack slot
- If both slots full: must replace existing weapon
- Replacement warning: "Replace [Weapon A] or [Weapon B]?"

### Upgrading Existing Weapons
- Costs 50% of original price
- Increases weapon stats/effectiveness
- Usually 3-5 levels per weapon
- Each level provides clear benefit (more damage, faster rate, etc.)
- Visual changes at each upgrade tier

### Upgrade Progression Example
**Fireball**
- Level 1: Single fireball projectile
- Level 2: +50% damage
- Level 3: Shoots 2 fireballs
- Level 4: Fireballs explode on impact
- Level 5: Leaves fire trail on ground

### Economy Balance
- Early game: enough heads to buy 1 weapon per boss
- Mid game: can upgrade existing weapons
- Late game: multiple high-level weapons or experimental builds
- Skill expression: choosing when to save vs spend

## Shop Exit
- Confirm purchase or skip
- Brief animation of weapon equipping
- Shop UI exits
- Wave timer resumes from where it left off
- Enemies respawn/unfreeze if any remain