import { Character } from './Character.js';
import * as THREE from 'three';

export class EnemyCharacter extends Character {
    constructor(scene, enemyType, x, z) {
        const config = EnemyCharacter.ENEMY_TYPES[enemyType];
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

        // Fake shadow setup
        const shadowGeo = new THREE.PlaneGeometry(1, 1);
        shadowGeo.translate(0, 0.5, 0); // Pivot at bottom center
        shadowGeo.rotateX(-Math.PI / 2); // Lay flat
        this.fakeShadow = new THREE.Mesh(shadowGeo, new THREE.MeshBasicMaterial({
            color: 0x000000,
            transparent: false, // fully opaque
            opacity: 1.0,
            side: THREE.DoubleSide,
            depthWrite: true // allow proper occlusion
        }));
        this.fakeShadow.renderOrder = -1; // Render behind most things
        this.scene.add(this.fakeShadow);
    }

    static ENEMY_TYPES = {
        basic: {
            name: 'Basic',
            appearance: {
                skinColor: '#aaffaa',
                shirtColor: '#666666',
                pantsColor: '#444444',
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
                skinColor: '#ffaaaa',
                shirtColor: '#ff3333',
                pantsColor: '#aa0000',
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
                attackRange: 1.5,
                worth: 15
            },
            spawnDuration: 0.3
        },
        tank: {
            name: 'Tank',
            appearance: {
                skinColor: '#aaaaff',
                shirtColor: '#333377',
                pantsColor: '#222255',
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
                skinColor: '#ffaa00',
                shirtColor: '#aa0000',
                pantsColor: '#770000',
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
                skinColor: '#ffdd77',
                shirtColor: '#bb5500',
                pantsColor: '#884400',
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

    moveToward(targetPos, delta) {
        if (this.state !== 'ACTIVE') return;
        
        const direction = new THREE.Vector3()
            .subVectors(targetPos, this.root.position)
            .setY(0)
            .normalize();
        
        // Move
        this.velocity.copy(direction).multiplyScalar(this.stats.moveSpeed);
        this.root.position.x += this.velocity.x * delta;
        this.root.position.z += this.velocity.z * delta;
        
        // Rotate to face direction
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

    updateEnemy(time, delta, playerPos) {
        if (this.state === 'SPAWNING') {
            this.updateSpawning(delta);
        } else if (this.state === 'ACTIVE') {
            this.moveToward(playerPos, delta);
        }
        
        // Apply base scale from spawn/state logic, then let Character.js apply hit fx
        if (this.state === 'SPAWNING') {
             // Spawning handles scale manually
        } else {
             this.baseScale.setScalar(1.0); 
        }

        this.update(time, delta);

        // Update fake shadow
        if (this.fakeShadow) {
            if (this.state === 'ACTIVE' || this.state === 'SPAWNING') {
                this.fakeShadow.visible = true;
                this.fakeShadow.position.set(this.root.position.x, 0.005, this.root.position.z);
                
                // Vector away from player
                const dx = this.root.position.x - playerPos.x;
                const dz = this.root.position.z - playerPos.z;
                // Flip direction by adding PI so shadows project away from the player
                const angle = Math.atan2(dx, dz) + Math.PI;
                this.fakeShadow.rotation.y = angle;

                // Scale shadow based on enemy size and spawn progress
                const appearance = EnemyCharacter.ENEMY_TYPES[this.type].appearance;
                const spawnProgress = this.state === 'SPAWNING' ? Math.min(this.spawnTimer / this.spawnDuration, 1) : 1;
                
                // Even longer shadows: base length multiplied by 10x
                const baseLength = appearance.torsoHeight * 10.0 * spawnProgress;
                const distance = Math.hypot(dx, dz);
                // Closer enemies get a stronger taper: distance factor now 0-1 range with sharper falloff
                const distFactor = THREE.MathUtils.clamp(distance / 8.0, 0, 1);
                // Length increases with distance but with a steeper curve
                const shadowLength = baseLength * (1 + distFactor * 0.8);

                // Tapered width: narrow at the enemy, flaring out further away
                const baseWidth = appearance.torsoWidth * 0.6 * spawnProgress; // start narrower
                // Flare increases with distance; use a power curve so close enemies stay thin
                const flareAmount = 1 + Math.pow(distFactor, 1.8) * 0.8;
                const shadowWidth = baseWidth * flareAmount;

                this.fakeShadow.scale.set(shadowWidth, 1, shadowLength);
            } else {
                this.fakeShadow.visible = false;
            }
        }
    }

    dispose() {
        this.scene.remove(this.root);
        if (this.fakeShadow) {
            this.scene.remove(this.fakeShadow);
            this.fakeShadow.geometry.dispose();
            this.fakeShadow.material.dispose();
        }
    }
}