import * as THREE from 'three';
import { Character } from './Character.js';
import { CHARACTER_TYPES } from './player/CharacterConfigs.js';
import { PlayerShadow } from './player/PlayerShadow.js';
import { MysticHead } from './player/MysticHead.js';
import { WEAPON_UPGRADES, WEAPON_EFFECTS } from './upgrades/UpgradeData.js';

export class PlayerCharacter extends Character {
    constructor(scene, characterType, starterWeapon = null) {
        const config = CHARACTER_TYPES[characterType] || CHARACTER_TYPES['base_character'];
        super(scene, config.appearance, 0, 0);
        
        this.type = characterType;
        this.starterWeapon = starterWeapon;
        
        // Initialize Mystic Head (light and special visuals)
        if (this.head && this.head.group) {
            this.mysticHead = new MysticHead(this.head.group, this.head.mesh, config.appearance.shirtColor);
        }

        // Initialize Player Shadow
        this.playerShadow = new PlayerShadow(this.scene);

        // Initialize Expanded Stats System
        this.stats = {
            maxHealth: 100,
            damageMult: 1.0,
            moveSpeed: 4.0,
            attackSpeed: 1.0,
            dodge: 0,
            range: 1.0,
            critChance: 0.05,
            critDamage: 2.0,
            piercing: 0,
            aoeRadius: 1.0,
            aoeDamage: 1.0,
            dotDamage: 1.0,
            dotDuration: 1.0,
            vampirism: 0,
            knockback: 1.0,
            luck: 1.0,
            pickupRadius: 2.0,
            ...config.stats
        };

        this.currentHealth = this.stats.maxHealth;
        this.radius = 0.4 * (this.params.torsoWidth || 1.0);
        
        // Movement
        this.velocity = new THREE.Vector3();
        this.moveDirection = new THREE.Vector2();
        this.targetRotation = 0;

        // Combat - Single weapon system
        this.weapon = null;
        this.weaponEffects = []; // Modular effects added to weapon
        this.initWeapon();
    }

    get weapons() {
        return this.weapon ? [this.weapon] : [];
    }

    initWeapon() {
        if (this.starterWeapon) {
            const config = WEAPON_UPGRADES[this.starterWeapon];
            if (config && config.weaponClass) {
                this.weapon = new config.weaponClass(this, this.scene);
                this.weapon.enabled = true;
            }
        }
    }

    addWeaponEffect(effectId) {
        if (!this.weaponEffects.includes(effectId)) {
            this.weaponEffects.push(effectId);
            this.applyEffectsToWeapon();
        }
    }

    applyEffectsToWeapon() {
        if (!this.weapon) return;
        
        // Apply each effect modifier to weapon stats
        this.weaponEffects.forEach(effectId => {
            const effect = WEAPON_EFFECTS[effectId];
            if (effect && effect.apply) {
                effect.apply(this.weapon);
            }
        });
    }

    upgradeWeapon() {
        if (this.weapon) {
            return this.weapon.upgrade();
        }
        return null;
    }

    setMoveDirection(x, y) {
        this.moveDirection.set(x, y);
        this.params.animationState = this.moveDirection.length() > 0.1 ? 'Run' : 'Idle';
    }

    dispose() {
        if (this.playerShadow) this.playerShadow.dispose();
        if (this.mysticHead) this.mysticHead.dispose();
        super.dispose();
    }

    updateMovement(delta, cameraAzimuth = 0, environmentManager = null) {
        if (this.moveDirection.length() > 0) {
            const inputDir = this.moveDirection.clone().normalize();
            const forwardX = Math.sin(cameraAzimuth);
            const forwardZ = Math.cos(cameraAzimuth);
            const rightX = Math.cos(cameraAzimuth);
            const rightZ = -Math.sin(cameraAzimuth);

            const worldX = rightX * inputDir.x + forwardX * (-inputDir.y);
            const worldZ = rightZ * inputDir.x + forwardZ * (-inputDir.y);

            this.velocity.x = worldX * this.stats.moveSpeed;
            this.velocity.z = worldZ * this.stats.moveSpeed;

            const newX = this.root.position.x + this.velocity.x * delta;
            const newZ = this.root.position.z + this.velocity.z * delta;
            
            // Check environment collision
            if (environmentManager) {
                const collision = environmentManager.checkCollision(newX, newZ, 0.6);
                if (collision) {
                    // Push player out of collision
                    this.root.position.x = newX + collision.pushX;
                    this.root.position.z = newZ + collision.pushZ;
                } else {
                    this.root.position.x = newX;
                    this.root.position.z = newZ;
                }
            } else {
                this.root.position.x = newX;
                this.root.position.z = newZ;
            }

            this.targetRotation = Math.atan2(worldX, worldZ);
            this.root.rotation.y = THREE.MathUtils.lerp(this.root.rotation.y, this.targetRotation, 15 * delta);
        } else {
            this.velocity.set(0, 0, 0);
        }
    }

    takeDamage(amount) {
        this.currentHealth = Math.max(0, this.currentHealth - amount);
        this.triggerHitEffect();
        return this.currentHealth <= 0;
    }

    triggerHitEffect() {
        // Flash Red (using slightly higher values for emissive pop)
        super.triggerHitEffect(new THREE.Color(2, 0, 0));
        
        if (this.mysticHead) {
            this.mysticHead.triggerHitEffect();
        }
    }

    heal(amount) {
        this.currentHealth = Math.min(this.stats.maxHealth, this.currentHealth + amount);
    }

    updateCharacter(time, delta, attackManager, enemies, cameraAzimuth = 0, environmentManager = null) {
        if (this.root.visible) {
            this.updateMovement(delta, cameraAzimuth, environmentManager);
            this.update(time, delta);
        }

        if (this.mysticHead) {
            this.mysticHead.update(time, delta);
        }

        if (this.playerShadow) {
            this.playerShadow.update(this.root.position, this.params, this.currentHealth, delta);
        }

        if (this.weapon) {
            this.weapon.update(delta, attackManager, enemies);
        }
    }
}