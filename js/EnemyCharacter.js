import { Character } from './Character.js';
import * as THREE from 'three';
import { ENEMY_TYPES } from './configs/EnemyConfigs.js';

export class EnemyCharacter extends Character {
    constructor(scene, enemyType, x, z) {
        const config = ENEMY_TYPES[enemyType];
        super(scene, config.appearance, x, z);
        
        this.type = enemyType;
        this.stats = { ...config.stats };
        this.currentHealth = this.stats.maxHealth;
        this.state = 'SPAWNING'; // SPAWNING, ACTIVE, DYING, DEAD
        this.spawnTimer = 0;
        this.spawnDuration = config.spawnDuration || 0.5;
        this.velocity = new THREE.Vector3();
        this.targetRotation = 0;
        
        // Start below ground
        this.root.position.y = -2;
        this.root.scale.set(0.1, 0.1, 0.1);

        // Shadow will be managed by ShadowManager
        this.shadowId = null;

        this.activeDoTs = [];
        this.dotTickTimer = 0;
    }

    applyDoT(damage, duration) {
        if (!damage || damage <= 0) return;
        this.activeDoTs.push({
            damagePerSec: damage,
            duration: duration,
            life: duration
        });
    }

    updateDoTs(delta) {
        if (this.state !== 'ACTIVE') return 0;
        
        let totalTickDamage = 0;
        // Global tick timer for all dots on this enemy
        this.dotTickTimer += delta;
        const tickInterval = 0.5; // Tick twice a second

        const shouldTick = this.dotTickTimer >= tickInterval;
        if (shouldTick) {
            this.dotTickTimer = 0;
        }

        for (let i = this.activeDoTs.length - 1; i >= 0; i--) {
            const dot = this.activeDoTs[i];
            dot.life -= delta;
            
            if (shouldTick) {
                // Calculate damage for this interval: DPS * Interval
                totalTickDamage += dot.damagePerSec * tickInterval;
            }

            if (dot.life <= 0) {
                this.activeDoTs.splice(i, 1);
            }
        }
        
        return totalTickDamage;
    }

    static get ENEMY_TYPES() {
        return ENEMY_TYPES;
    }

    updateSpawning(delta) {
        this.spawnTimer += delta;
        const progress = Math.min(this.spawnTimer / this.spawnDuration, 1);
        
        // Rise from ground
        this.root.position.y = THREE.MathUtils.lerp(-2, 0, progress);
        this.root.scale.setScalar(THREE.MathUtils.lerp(0.1, 1, progress));
        
        if (progress >= 1) {
            this.state = 'ACTIVE';
            this.params.animationState = 'Run';
        }
    }

    moveToward(targetPos, delta, environmentManager = null) {
        if (this.state !== 'ACTIVE') return;

        // Compute horizontal vector toward the target
        const toTarget = new THREE.Vector3().subVectors(targetPos, this.root.position);
        toTarget.y = 0;

        const dist = toTarget.length();

        // Stopping radius to avoid jittering when at the player's center.
        // Enemies will stop this far away from the player's origin.
        const stopRadius = 0.9;

        if (dist <= stopRadius) {
            // Close enough — don't apply movement, but keep a gentle facing lerp to avoid snapping
            const desiredRotation = Math.atan2(toTarget.x, toTarget.z);
            this.root.rotation.y = THREE.MathUtils.lerp(this.root.rotation.y, desiredRotation, 4 * delta);
            this.velocity.set(0, 0, 0);
            return;
        }

        // Compute desired movement but clamp so we never overshoot within the stopRadius
        const direction = toTarget.normalize();
        const maxStep = this.stats.moveSpeed * delta;
        const distanceToCover = Math.max(0, dist - stopRadius);
        const step = Math.min(maxStep, distanceToCover);

        const movement = direction.clone().multiplyScalar(step);

        // Apply movement with environment collision check
        const newX = this.root.position.x + movement.x;
        const newZ = this.root.position.z + movement.z;
        
        if (environmentManager) {
            const collision = environmentManager.checkCollision(newX, newZ, 0.5);
            if (collision) {
                // Slide along collision surface
                if (Math.abs(collision.pushX) > 0) {
                    this.root.position.z = newZ; // Can move in Z
                } else {
                    this.root.position.x = newX; // Can move in X
                }
            } else {
                this.root.position.x = newX;
                this.root.position.z = newZ;
            }
        } else {
            this.root.position.x = newX;
            this.root.position.z = newZ;
        }
        this.velocity.copy(direction).multiplyScalar(step / Math.max(delta, 1e-6));

        // Rotate to face movement direction smoothly
        this.targetRotation = Math.atan2(direction.x, direction.z);
        this.root.rotation.y = THREE.MathUtils.lerp(
            this.root.rotation.y,
            this.targetRotation,
            10 * delta
        );
    }

    takeDamage(amount) {
        this.currentHealth = Math.max(0, this.currentHealth - amount);
        
        // Visual feedback
        this.root.position.y += 0.1;

        // Chance to sever limb
        let severed = null;
        if (amount > 5 && Math.random() < 0.3) {
            const limbs = ['lArm', 'rArm', 'lLeg', 'rLeg'].filter(l => !this.severedParts.has(l));
            if (limbs.length > 0) {
                severed = this.severPart(limbs[Math.floor(Math.random() * limbs.length)]);
            }
        }
        
        if (this.currentHealth <= 0) {
            this.state = 'DYING';
            return { isDead: true, severed: severed };
        }
        return { isDead: false, severed: severed };
    }

    updateEnemy(time, delta, playerPos, shadowManager, environmentManager = null) {
        if (this.state === 'SPAWNING') {
            this.updateSpawning(delta);
        } else if (this.state === 'ACTIVE') {
            this.moveToward(playerPos, delta, environmentManager);
        }
        
        // Apply base scale from spawn/state logic, then let Character.js apply hit fx
        if (this.state === 'SPAWNING') {
             // Spawning handles scale manually
        } else {
             this.baseScale.setScalar(1.0); 
        }

        this.update(time, delta);

        // Update shadow via ShadowManager
        if (shadowManager) {
            if (this.shadowId === null) {
                const appearance = ENEMY_TYPES[this.type].appearance;
                this.shadowId = shadowManager.addShadowCaster({
                    object: this.root,
                    size: new THREE.Vector2(appearance.torsoWidth * 0.8, 0.6),
                    height: appearance.torsoHeight + 0.5,
                    groundDistance: () => this.root.position.y
                });
            }
            
            const isVisible = this.state === 'ACTIVE' || this.state === 'SPAWNING';
            shadowManager.updateCasterParams(this.shadowId, { visible: isVisible });
        }
    }

    dispose(shadowManager) {
        this.scene.remove(this.root);
        if (this.shadowId !== null && shadowManager) {
            shadowManager.removeShadowCaster(this.shadowId);
            this.shadowId = null;
        }
    }
}