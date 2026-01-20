# Act 2: Refined Gameplay Loop

## Core Design Philosophy
The game is evolving into a roguelike arena survivor with strategic weapon/ability building. Players must survive timed waves, collect heads as currency, and make meaningful build choices through a shop system accessed via boss kills.

## Key Systems Overview

### Wave Structure (90 seconds each)
- Waves are time-based, not completion-based
- Regular enemies spawn continuously throughout the wave
- Boss spawns at 30 seconds on every third wave (3, 6, 9, etc.)
- Players must survive until timer expires
- Collecting heads is optional but provides currency for upgrades

### Resource Economy
- Heads are the primary currency
- Regular enemy heads worth 1 head
- Boss heads worth 10-20 heads (scale with wave)
- Heads persist between waves
- Spent at shop accessed via boss head collection

### Character Progression
- 2 attack slots per character
- Start with 1 basic weapon/ability in slot 1
- Slot 2 starts empty
- Can acquire new weapons or upgrade existing ones
- Each weapon has 3-5 upgrade levels

### Visual Identity
- 80s/90s cartoon violence aesthetic
- Exaggerated impact effects, squash & stretch
- Bold outlines, vibrant colors
- Over-the-top gore with comedic tone
- Think: Ren & Stimpy, Itchy & Scratchy, early Simpsons violence

## Implementation Priority
1. Wave timer system (Complete)
2. Boss spawn at 30s mark (Complete)
3. Head currency tracking (Complete)
4. Shop interface triggered by boss head collection (Complete)
5. Weapon/ability slot system (Complete)
6. Multiple weapon types with upgrade paths (Complete - Basic set implemented)
7. Visual polish pass for cartoon aesthetic
8. Expanded content (More enemies, more weapons)