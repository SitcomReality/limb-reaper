import { Character } from './Character.js';
import * as THREE from 'three';

export class EnemyCharacter extends Character {
    constructor(scene, enemyType, x, z) {
        const config = EnemyCharacter.ENEMY_TYPES[enemyType];
        super(scene, config.appearance, x, z);
        
        this.type = enemyType;
        this.stats = { ...config.stats };
        this.currentHealth = this.stats.maxHealth;
        this.radius = 0.4 * (config.appearance.torsoWidth || 1.0);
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

    static ENEMY_TYPES = {
        basic: {
            name: 'Basic',
            appearance: {
                skinColor: '#CCFF00', // Acid Lime
                shirtColor: '#000000', 
                pantsColor: '#111111', 
                outlineColor: '#000000',
                outlineThickness: 0.03,
                headScale: 0.9,
                torsoWidth: 0.9,
                torsoHeight: 0.9,
                limbWidth: 0.9,
                limbLength: 0.9,
                animationState: 'Idle',
                walkSpeed: 5.0,
                walkStride: 0.8,
                walkArmSwing: 0.8,
                walkHipBob: 0.1,
                runSpeed: 10.0,
                runStride: 1.2,
                runArmSwing: 1.5,
                runHipBob: 0.2,
                walkStepHeight: 0.5
            },
            stats: {
                maxHealth: 20,
                damage: 10,
                moveSpeed: 2.5,
                attackSpeed: 1.0,
                attackRange: 1.5,
                worth: 10
            },
            spawnDuration: 0.5
        },
        fast: {
            name: 'Runner',
            appearance: {
                skinColor: '#FF00FF', // Hot Magenta
                shirtColor: '#FFFFFF',
                pantsColor: '#CCCCCC',
                outlineColor: '#000000',
                outlineThickness: 0.03,
                headScale: 0.8,
                torsoWidth: 0.7,
                torsoHeight: 0.8,
                limbWidth: 0.7,
                limbLength: 1.1,
                animationState: 'Idle',
                walkSpeed: 5.0,
                walkStride: 0.8,
                walkArmSwing: 0.8,
                walkHipBob: 0.1,
                runSpeed: 12.0,
                runStride: 1.4,
                runArmSwing: 1.8,
                runHipBob: 0.25,
                walkStepHeight: 0.5
            },
            stats: {
                maxHealth: 10,
                damage: 8,
                moveSpeed: 4.5,
                attackSpeed: 1.5,
                attackRange: 1.8, // Increased range to ensure fast enemies hit more reliably
                worth: 15
            },
            spawnDuration: 0.3
        },
        tank: {
            name: 'Tank',
            appearance: {
                skinColor: '#3300FF', // Deep Indigo
                shirtColor: '#000000',
                pantsColor: '#FF0000', 
                outlineColor: '#000000',
                outlineThickness: 0.04,
                headScale: 1.3,
                torsoWidth: 1.4,
                torsoHeight: 1.2,
                limbWidth: 1.3,
                limbLength: 1.0,
                animationState: 'Idle',
                walkSpeed: 5.0,
                walkStride: 0.8,
                walkArmSwing: 0.8,
                walkHipBob: 0.1,
                runSpeed: 8.0,
                runStride: 0.9,
                runArmSwing: 1.2,
                runHipBob: 0.15,
                walkStepHeight: 0.5
            },
            stats: {
                maxHealth: 60,
                damage: 15,
                moveSpeed: 1.5,
                attackSpeed: 0.7,
                attackRange: 1.5,
                worth: 25
            },
            spawnDuration: 1.0
        },
        boss: {
            name: 'Boss',
            appearance: {
                skinColor: '#FF8800', // Electric Orange
                shirtColor: '#FF0000', 
                pantsColor: '#000000',
                outlineColor: '#000000',
                outlineThickness: 0.05,
                headScale: 1.5,
                torsoWidth: 1.6,
                torsoHeight: 1.4,
                limbWidth: 1.4,
                limbLength: 1.2,
                animationState: 'Idle',
                walkSpeed: 5.0,
                walkStride: 0.8,
                walkArmSwing: 0.8,
                walkHipBob: 0.1,
                runSpeed: 9.0,
                runStride: 1.0,
                runArmSwing: 1.3,
                runHipBob: 0.18,
                walkStepHeight: 0.5
            },
            stats: {
                maxHealth: 200,
                damage: 30,
                moveSpeed: 2.0,
                attackSpeed: 0.8,
                attackRange: 2.0,
                worth: 100
            },
            spawnDuration: 2.0
        },
        boss_mini: {
            name: 'Mini-Boss',
            appearance: {
                skinColor: '#FFAAAA', // light pink
                shirtColor: '#FF6B9D', // rose
                pantsColor: '#D63384', // raspberry
                outlineColor: '#000000',
                outlineThickness: 0.045,
                headScale: 1.3,
                torsoWidth: 1.4,
                torsoHeight: 1.3,
                limbWidth: 1.3,
                limbLength: 1.1,
                animationState: 'Idle',
                walkSpeed: 5.0,
                walkStride: 0.8,
                walkArmSwing: 0.8,
                walkHipBob: 0.1,
                runSpeed: 9.5,
                runStride: 1.05,
                runArmSwing: 1.3,
                runHipBob: 0.18,
                walkStepHeight: 0.5
            },
            stats: {
                maxHealth: 120,
                damage: 20,
                moveSpeed: 2.3,
                attackSpeed: 0.9,
                attackRange: 1.8,
                worth: 60
            },
            spawnDuration: 1.5
        }
    };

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
        // Use the enemy's configured attackRange to choose how close it should try to get,
        // but clamp to a sensible minimum so smaller-range enemies still reach properly.
        const configuredRange = (this.stats && this.stats.attackRange) ? this.stats.attackRange : 1.5;
        // Reduce stopRadius slightly (from 50% to 40% of range) to ensure enemies move 
        // deep enough into the player's collision circle to trigger damage consistently.
        const stopRadius = Math.max(0.4, configuredRange * 0.4);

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
        const prev = this.currentHealth;
        this.currentHealth = Math.max(0, this.currentHealth - amount);
        const applied = prev - this.currentHealth;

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
            return { isDead: true, severed: severed, appliedDamage: applied };
        }
        return { isDead: false, severed: severed, appliedDamage: applied };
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
                const appearance = EnemyCharacter.ENEMY_TYPES[this.type].appearance;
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