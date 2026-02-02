import { Character } from './Character.js';
import * as THREE from 'three';
import { ENEMY_ABILITIES } from './enemies/EnemyAbilities.js';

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
        
        // Abilities setup
        this.abilityCooldowns = {};
        this.abilities = config.abilities || ['melee'];

        // Start below ground
        this.root.position.y = -2;
        this.root.scale.set(0.1, 0.1, 0.1);

        // Shadow will be managed by ShadowManager
        this.shadowId = null;

        this.activeDoTs = [];
        this.dotTickTimer = 0;
        
        this.isShielded = false;
        this.shieldTimer = 0;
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
                skinColor: '#CCFF00', shirtColor: '#000000', pantsColor: '#111111', 
                outlineColor: '#000000', outlineThickness: 0.03,
                headScale: 0.9, torsoWidth: 0.9, torsoHeight: 0.9, limbWidth: 0.9, limbLength: 0.9,
                animationState: 'Idle', walkSpeed: 5.0, walkStride: 0.8, walkArmSwing: 0.8, walkHipBob: 0.1,
                runSpeed: 10.0, runStride: 1.2, runArmSwing: 1.5, runHipBob: 0.2, walkStepHeight: 0.5
            },
            stats: { maxHealth: 20, damage: 10, moveSpeed: 2.5, worth: 10 },
            abilities: ['melee'],
            spawnDuration: 0.5
        },
        fast: {
            name: 'Runner',
            appearance: {
                skinColor: '#FF00FF', shirtColor: '#FFFFFF', pantsColor: '#CCCCCC',
                outlineColor: '#000000', outlineThickness: 0.03,
                headScale: 0.8, torsoWidth: 0.7, torsoHeight: 0.8, limbWidth: 0.7, limbLength: 1.1,
                animationState: 'Idle', walkSpeed: 5.0, walkStride: 0.8, walkArmSwing: 0.8, walkHipBob: 0.1,
                runSpeed: 12.0, runStride: 1.4, runArmSwing: 1.8, runHipBob: 0.25, walkStepHeight: 0.5
            },
            stats: { maxHealth: 10, damage: 8, moveSpeed: 4.5, worth: 15 },
            abilities: ['melee'],
            spawnDuration: 0.3
        },
        tank: {
            name: 'Tank',
            appearance: {
                skinColor: '#3300FF', shirtColor: '#000000', pantsColor: '#FF0000', 
                outlineColor: '#000000', outlineThickness: 0.04,
                headScale: 1.3, torsoWidth: 1.4, torsoHeight: 1.2, limbWidth: 1.3, limbLength: 1.0,
                animationState: 'Idle', walkSpeed: 5.0, walkStride: 0.8, walkArmSwing: 0.8, walkHipBob: 0.1,
                runSpeed: 8.0, runStride: 0.9, runArmSwing: 1.2, runHipBob: 0.15, walkStepHeight: 0.5
            },
            stats: { maxHealth: 60, damage: 25, moveSpeed: 1.5, worth: 25 },
            abilities: ['melee'],
            spawnDuration: 1.0
        },
        bomber: {
            name: 'Bomber',
            appearance: {
                skinColor: '#FF2200', shirtColor: '#330000', pantsColor: '#111111',
                outlineColor: '#FF8800', outlineThickness: 0.05,
                headScale: 1.2, torsoWidth: 1.1, torsoHeight: 0.9, limbWidth: 0.8, limbLength: 1.0,
                animationState: 'Idle', walkSpeed: 6.0, runSpeed: 11.0,
                runStride: 1.4, runArmSwing: 1.8, runHipBob: 0.3
            },
            stats: { maxHealth: 15, damage: 20, moveSpeed: 5.5, worth: 20 },
            abilities: ['explode'],
            spawnDuration: 0.4
        },
        ranged_1: {
            name: 'Walker',
            appearance: {
                skinColor: '#00CC44', shirtColor: '#335533', pantsColor: '#112211',
                outlineColor: '#000000', outlineThickness: 0.03,
                headScale: 1.0, torsoWidth: 0.7, torsoHeight: 1.2, limbWidth: 0.6, limbLength: 1.4,
                animationState: 'Idle', walkSpeed: 3.0, runSpeed: 4.0,
                runStride: 0.8, runArmSwing: 0.5, runHipBob: 0.1
            },
            stats: { maxHealth: 25, damage: 12, moveSpeed: 2.0, worth: 18 },
            abilities: ['shoot'],
            spawnDuration: 0.8
        },
        ranged_2: {
            name: 'Sniper',
            appearance: {
                skinColor: '#888888', shirtColor: '#444444', pantsColor: '#222222',
                outlineColor: '#000000', outlineThickness: 0.04,
                headScale: 0.7, torsoWidth: 1.0, torsoHeight: 0.6, limbWidth: 1.0, limbLength: 0.8,
                animationState: 'Idle', walkSpeed: 1.0, runSpeed: 1.0,
                runStride: 0.5, runArmSwing: 0.2, runHipBob: 0.05
            },
            stats: { maxHealth: 40, damage: 25, moveSpeed: 0.5, worth: 30 },
            abilities: ['snipe'],
            spawnDuration: 1.5
        },
        boss: {
            name: 'Boss',
            appearance: {
                skinColor: '#FF8800', shirtColor: '#FF0000', pantsColor: '#000000',
                outlineColor: '#000000', outlineThickness: 0.05,
                headScale: 1.5, torsoWidth: 1.6, torsoHeight: 1.4, limbWidth: 1.4, limbLength: 1.2,
                animationState: 'Idle', walkSpeed: 5.0, runSpeed: 9.0,
                runStride: 1.0, runArmSwing: 1.3, runHipBob: 0.18
            },
            stats: { maxHealth: 300, damage: 40, moveSpeed: 2.5, worth: 100 },
            abilities: ['melee'],
            spawnDuration: 2.0
        },
        boss_summoner: {
            name: 'Summoner Boss',
            appearance: {
                skinColor: '#AA00FF', shirtColor: '#440088', pantsColor: '#110033',
                outlineColor: '#000000', outlineThickness: 0.05,
                headScale: 1.6, torsoWidth: 1.3, torsoHeight: 1.6, limbWidth: 1.0, limbLength: 1.4,
                animationState: 'Idle', walkSpeed: 4.0, runSpeed: 7.0,
                runStride: 1.2, runArmSwing: 1.5, runHipBob: 0.2
            },
            stats: { maxHealth: 250, damage: 30, moveSpeed: 2.0, worth: 150 },
            abilities: ['summon', 'shoot'],
            spawnDuration: 2.0
        },
        boss_teleport: {
            name: 'Warp Boss',
            appearance: {
                skinColor: '#00FFFF', shirtColor: '#008888', pantsColor: '#002222',
                outlineColor: '#00FFFF', outlineThickness: 0.05,
                headScale: 1.4, torsoWidth: 1.2, torsoHeight: 1.3, limbWidth: 1.1, limbLength: 1.3,
                animationState: 'Idle', walkSpeed: 6.0, runSpeed: 12.0,
                runStride: 1.4, runArmSwing: 2.0, runHipBob: 0.3
            },
            stats: { maxHealth: 220, damage: 35, moveSpeed: 4.0, worth: 150 },
            abilities: ['teleport', 'melee'],
            spawnDuration: 1.5
        },
        boss_shield: {
            name: 'Armored Boss',
            appearance: {
                skinColor: '#555555', shirtColor: '#222222', pantsColor: '#000000',
                outlineColor: '#FFFFFF', outlineThickness: 0.06,
                headScale: 1.4, torsoWidth: 1.8, torsoHeight: 1.4, limbWidth: 1.6, limbLength: 1.2,
                animationState: 'Idle', walkSpeed: 3.0, runSpeed: 6.0,
                runStride: 0.8, runArmSwing: 1.0, runHipBob: 0.1
            },
            stats: { maxHealth: 400, damage: 45, moveSpeed: 1.8, worth: 200 },
            abilities: ['shield', 'melee'],
            spawnDuration: 2.5
        },
        boss_mini: {
            name: 'Mini-Boss',
            appearance: {
                skinColor: '#FFAAAA', shirtColor: '#FF6B9D', pantsColor: '#D63384',
                outlineColor: '#000000', outlineThickness: 0.045,
                headScale: 1.3, torsoWidth: 1.4, torsoHeight: 1.3, limbWidth: 1.3, limbLength: 1.1,
                animationState: 'Idle', walkSpeed: 5.0, runSpeed: 9.5,
                runStride: 1.05, runArmSwing: 1.3, runHipBob: 0.18
            },
            stats: { maxHealth: 150, damage: 25, moveSpeed: 3.0, worth: 60 },
            abilities: ['melee'],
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

        // Logic for stopping based on primary ability range
        // Find shortest range ability to ensure we get close enough
        let stopRange = 1.0; 
        if (this.abilities.length > 0) {
            const firstAbi = ENEMY_ABILITIES[this.abilities[0]];
            if (firstAbi) stopRange = firstAbi.range * 0.7; // Stop at 70% of max range
        }
        const stopRadius = Math.max(0.4, stopRange);

        if (dist <= stopRadius) {
            // Close enough — face target
            const desiredRotation = Math.atan2(toTarget.x, toTarget.z);
            this.root.rotation.y = THREE.MathUtils.lerp(this.root.rotation.y, desiredRotation, 8 * delta);
            this.velocity.set(0, 0, 0);
            // Don't return, we might need to update rotation still
        } else {
            // Compute desired movement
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
                    if (Math.abs(collision.pushX) > 0) this.root.position.z = newZ;
                    else this.root.position.x = newX;
                } else {
                    this.root.position.x = newX;
                    this.root.position.z = newZ;
                }
            } else {
                this.root.position.x = newX;
                this.root.position.z = newZ;
            }
            this.velocity.copy(direction).multiplyScalar(step / Math.max(delta, 1e-6));

            // Rotate to face movement
            this.targetRotation = Math.atan2(direction.x, direction.z);
            this.root.rotation.y = THREE.MathUtils.lerp(
                this.root.rotation.y,
                this.targetRotation,
                10 * delta
            );
        }
    }
        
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
        let dmg = amount;
        
        // Shield logic: 90% reduction
        if (this.isShielded) {
            dmg *= 0.1;
            // Visual feedback for shield hit?
        }
        
        const prev = this.currentHealth;
        this.currentHealth = Math.max(0, this.currentHealth - dmg);
        const applied = prev - this.currentHealth;

        // Visual feedback
        this.root.position.y += 0.1;

        // Chance to sever limb (only if unshielded)
        let severed = null;
        if (!this.isShielded && dmg > 5 && Math.random() < 0.3) {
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

    updateEnemy(time, delta, playerPos, shadowManager, environmentManager = null, gameManager = null) {
        if (this.state === 'SPAWNING') {
            this.updateSpawning(delta);
        } else if (this.state === 'ACTIVE') {
            this.moveToward(playerPos, delta, environmentManager);
            
            // Ability Logic
            if (gameManager) {
                this.abilities.forEach(abilityId => {
                    const abiDef = ENEMY_ABILITIES[abilityId];
                    if (!abiDef) return;

                    // Tick cooldown
                    if (!this.abilityCooldowns[abilityId]) this.abilityCooldowns[abilityId] = 0;
                    this.abilityCooldowns[abilityId] -= delta;

                    if (this.abilityCooldowns[abilityId] <= 0) {
                        const dist = this.root.position.distanceTo(playerPos);
                        // Check range (melee is tighter, ranged is farther)
                        if (dist <= abiDef.range) {
                            abiDef.perform(this, gameManager);
                            this.abilityCooldowns[abilityId] = abiDef.cooldown;
                        }
                    }
                });
            }
        }
        
        // Shield Timer
        if (this.isShielded) {
            this.shieldTimer -= delta;
            if (this.shieldTimer <= 0) {
                this.isShielded = false;
                if (this.shieldMesh) this.shieldMesh.visible = false;
            } else if (this.shieldMesh) {
                this.shieldMesh.rotation.y += delta;
            }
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