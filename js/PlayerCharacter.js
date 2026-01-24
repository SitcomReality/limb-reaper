import * as THREE from 'three';
import { Character } from './Character.js';
import { CHARACTER_TYPES } from './player/CharacterConfigs.js';
import { MysticHead } from './player/MysticHead.js';

export class PlayerCharacter extends Character {
    constructor(scene, characterType) {
        const config = CHARACTER_TYPES[characterType];
        super(scene, config.appearance, 0, 0);
        
        this.type = characterType;
        
        // Initialize Mystic Head (light and special visuals)
        if (this.head && this.head.group) {
            this.mysticHead = new MysticHead(this.head.group, this.head.mesh, config.appearance.shirtColor);
        }

        // Shadow ID managed by ShadowManager
        this.shadowId = null;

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
            ...config.stats
        };

        this.currentHealth = this.stats.maxHealth;
        
        // Movement
        this.velocity = new THREE.Vector3();
        this.moveDirection = new THREE.Vector2();
        this.targetRotation = 0;

        // Combat
        this.weapons = [];
        this.initWeapons();
    }

    initWeapons() {
        const config = CHARACTER_TYPES[this.type];
        if (config && config.weaponClass) {
            this.addWeapon(config.weaponClass);
        }
    }

    addWeapon(WeaponClass) {
        if (this.weapons.length >= 2) return false;
        const weapon = new WeaponClass(this, this.scene);
        this.weapons.push(weapon);
        return true;
    }

    getWeapon(id) {
        return this.weapons.find(w => w.id === id);
    }

    replaceWeapon(index, WeaponClass) {
        if (index < 0 || index >= 2) return;
        const weapon = new WeaponClass(this, this.scene);
        this.weapons[index] = weapon;
    }

    setMoveDirection(x, y) {
        this.moveDirection.set(x, y);
        this.params.animationState = this.moveDirection.length() > 0.1 ? 'Run' : 'Idle';
    }

    dispose() {
        // Shadow cleanup handled by ShadowManager clear(), but good practice to release if we had ref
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
        return this.currentHealth <= 0;
    }

    heal(amount) {
        this.currentHealth = Math.min(this.stats.maxHealth, this.currentHealth + amount);
    }

    updateCharacter(time, delta, attackManager, enemies, cameraAzimuth = 0, environmentManager = null, shadowManager = null) {
        this.updateMovement(delta, cameraAzimuth, environmentManager);
        this.update(time, delta);

        if (this.mysticHead) {
            this.mysticHead.update(time, delta);
        }

        // Update Shadow
        if (shadowManager) {
            if (!this.shadowId) {
                this.shadowId = shadowManager.addShadowCaster({ mode: 'simple' });
            }
            // Use torso dimensions for shadow size
            const size = (this.params.torsoWidth || 1.0) * 0.8;
            shadowManager.updateShadow(this.shadowId, this.root.position, 0, size, size, true);
        }

        this.weapons.forEach(weapon => weapon.update(delta, attackManager, enemies));
    }
}