import { Character } from './Character.js';
import * as THREE from 'three';
import { MeleePummel, Fireball } from './Weapons.js';

export class PlayerCharacter extends Character {
    constructor(scene, characterType) {
        const config = PlayerCharacter.CHARACTER_TYPES[characterType];
        super(scene, config.appearance, 0, 0);
        
        this.type = characterType;
        this.stats = { ...config.stats };
        this.currentHealth = this.stats.maxHealth;
        
        // Movement
        this.velocity = new THREE.Vector3();
        this.moveDirection = new THREE.Vector2();
        this.targetRotation = 0;

        // Combat
        this.weapons = [];
        this.initWeapons();
    }

    static CHARACTER_TYPES = {
        brawler: {
            name: 'Brawler',
            description: 'High damage, slow attacks, single target',
            appearance: {
                skinColor: '#ffccaa',
                shirtColor: '#8B4513',
                pantsColor: '#2F4F4F',
                outlineColor: '#000000',
                outlineThickness: 0.03,
                headScale: 1.2,
                torsoWidth: 1.3,
                torsoHeight: 1.1,
                limbWidth: 1.2,
                limbLength: 1.0,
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
                maxHealth: 100,
                damage: 25,
                moveSpeed: 3.5,
                attackSpeed: 1.0,
                attackRange: 2.0
            }
        },
        pyromancer: {
            name: 'Pyromancer',
            description: 'Fast attacks, AoE and DoT focused',
            appearance: {
                skinColor: '#ffccaa',
                shirtColor: '#ff4500',
                pantsColor: '#8B0000',
                outlineColor: '#000000',
                outlineThickness: 0.03,
                headScale: 0.9,
                torsoWidth: 0.9,
                torsoHeight: 1.0,
                limbWidth: 0.9,
                limbLength: 1.0,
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
                maxHealth: 75,
                damage: 15,
                moveSpeed: 4.5,
                attackSpeed: 2.0,
                attackRange: 4.0
            }
        }
    };

    setMoveDirection(x, y) {
        this.moveDirection.set(x, y);
        
        // Update animation state based on movement
        if (this.moveDirection.length() > 0.1) {
            this.params.animationState = 'Run';
        } else {
            this.params.animationState = 'Idle';
        }
    }

    updateMovement(delta, cameraAzimuth = 0) {
        if (this.moveDirection.length() > 0) {
            // Input vector
            const inputDir = this.moveDirection.clone().normalize();
            
            // Rotate input relative to camera azimuth
            // cameraAzimuth is rotation around Y.
            // We use the negative azimuth because the camera rotates CW, 
            // so world movement needs to compensate CCW.
            const angle = -cameraAzimuth;
            const worldX = inputDir.x * Math.cos(angle) + inputDir.y * Math.sin(angle);
            const worldZ = -inputDir.x * Math.sin(angle) + inputDir.y * Math.cos(angle);
            
            this.velocity.x = worldX * this.stats.moveSpeed;
            this.velocity.z = worldZ * this.stats.moveSpeed;
            
            // Update position
            this.root.position.x += this.velocity.x * delta;
            this.root.position.z += this.velocity.z * delta;
            
            // Rotate character to face movement direction
            this.targetRotation = Math.atan2(worldX, worldZ);
            this.root.rotation.y = THREE.MathUtils.lerp(
                this.root.rotation.y,
                this.targetRotation,
                15 * delta
            );
        } else {
            this.velocity.set(0, 0, 0);
        }
    }

    takeDamage(amount) {
        this.currentHealth = Math.max(0, this.currentHealth - amount);
        return this.currentHealth <= 0;
    }

    heal(amount) {
        this.currentHealth = Math.min(this.stats.maxHealth, this.currentHealth + amount);
    }
    
    // Initialize abilities object
    abilities = {};

    updateCharacter(time, delta, attackManager, enemies, cameraAzimuth = 0) {
        this.updateMovement(delta, cameraAzimuth);
        this.update(time);

        // Auto Attack
        this.attackTimer += delta;
        const cooldown = 1.0 / this.stats.attackSpeed;
        if (this.attackTimer >= cooldown) {
            // Find nearest enemy
            let nearest = null;
            let minDist = Infinity;
            
            enemies.forEach(enemy => {
                if (enemy.state !== 'ACTIVE') return;
                const d = this.root.position.distanceTo(enemy.root.position);
                if (d < this.stats.attackRange * 5 && d < minDist) {
                    minDist = d;
                    nearest = enemy;
                }
            });

            if (nearest) {
                attackManager.spawnAttack(this, nearest, this.type);
                this.attackTimer = 0;
            }
        }
    }
}