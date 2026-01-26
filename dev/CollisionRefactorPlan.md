# Collision Mechanics Refactor Plan: 2D "Infinite Height" System

## Objective
Transition all gameplay collision logic to a strict 2D top-down plane (XZ axis). The Y-axis (height) will be treated as purely visual. All hitboxes effectively have "infinite height," ensuring aiming up/down does not affect hit detection (Doom-style mechanics).

## 1. Core Philosophy
- **Visuals vs. Logic**: Visuals remain 3D. Logic is 2D.
- **Infinite Height**: A projectile flying at Y=10 hits an enemy at Y=0 if their X/Z coordinates overlap.
- **Footprints**: Collision is determined by the "footprint" or shadow of an object on the ground plane.

## 2. Hitbox Definitions

| Entity | 3D Source | New 2D Hitbox | Dimensions |
|---|---|---|---|
| **Player** | Capsule/Mesh | **Circle** | Radius ~0.4 (Derived from `torsoWidth`) |
| **Enemy** | Capsule/Mesh | **Circle** | Radius ~0.4 - 0.8 (Dependent on type) |
| **Projectile** | Sphere/Point | **Circle** | Radius defined by `attack.radius` |
| **Pillar** | Box | **AABB** | `width` x `depth` (Axis-Aligned Bounding Box) |
| **Limb** | Capsule | **OBB** | Oriented Bounding Box (Rotated Rectangle). Size: `0.3` x `1.0`. |
| **Head** | Sphere | **Circle** | Radius ~0.6 |

## 3. New Utility Module: `js/utils/CollisionUtils.js`
A stateless utility library to handle all 2D geometric checks.

### API
- `getDistanceSq(p1, p2)`: Optimized distance check.
- `checkCircleCircle(c1, c2)`: Standard overlap check.
- `checkCircleAABB(circle, box)`: Clamps circle center to box bounds.
- `checkCircleOBB(circle, obb)`: Transforms circle into OBB local space to perform AABB check. *Crucial for rotated limbs.*
- `checkPointInAABB(point, box)`: For zero-radius projectiles vs pillars.

## 4. Refactor Roadmap

### Phase A: Foundation (Completed)
- Create `js/utils/CollisionUtils.js`.

### Phase B: Environment & Movement
- **Target**: `js/EnvironmentManager.js`
- **Task**: Replace manual `dx/dz` checks in `checkCollision` and `checkProjectileCollision` with `CollisionUtils`.
- **Constraint**: Ensure `pushX` / `pushZ` response vectors are calculated using the 2D logic.

### Phase C: Combat
- **Target**: `js/AttackManager.js`
- **Task**: Standardize `update()` loop.
    - Projectiles act as Circles (radius > 0) or Points (radius 0).
    - Enemies act as Circles.
    - Use `CollisionUtils.checkCircleCircle`.
- **Target**: `js/game/CombatHandler.js` / `js/main.js`
    - Standardize Player vs Enemy contact damage using `CollisionUtils`.

### Phase D: Collection (Limbs)
- **Target**: `js/game/LimbHandler.js`
- **Task**:
    - **Heads**: Use `checkCircleCircle` (Player vs Head).
    - **Limbs**: Use `checkCircleOBB` (Player vs Rotated Limb).
    - This replaces the current imprecise distance check, allowing players to walk "between" scattered limbs without picking them up unless touching the actual capsule shape.

## 5. Edge Case Handling
- **Flying Projectiles**: Logic must explicitly use `projectile.position.x` and `z`, ignoring `y`.
- **Jumping Enemies**: Even if an enemy jumps (visual y > 0), their hitbox remains grounded at `(x, z)`.