import * as THREE from 'three';
import { Character } from './Character.js';
import { PlayerShadow } from './player/PlayerShadow.js';
import { MysticHead } from './player/MysticHead.js';
import { WEAPON_EFFECTS } from './upgrades/UpgradeData.js';
import { MAX_EFFECTS_PER_SLOT, effectCount } from './build/EffectFamilies.js';
import { BackwardProjectile } from './weapons/BackwardProjectile.js';
import { ForwardProjectile } from './weapons/ForwardProjectile.js';

export class PlayerCharacter extends Character {
    constructor(scene) {
        const defaultAppearance = {
            skinColor: '#FFCCAA',
            shirtColor: '#FF5555',
            pantsColor: '#5555FF',
            accentColor: '#FF8800',
            outlineColor: '#000000',
            outlineThickness: 0.03,
            headScale: 1.0,
            torsoWidth: 1.0,
            torsoHeight: 1.0,
            limbWidth: 1.0,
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
        };
        
        super(scene, defaultAppearance, 0, 0);
        
        this.type = 'player';
        
        // Initialize Mystic Head
        if (this.head && this.head.group) {
            this.mysticHead = new MysticHead(this.head.group, this.head.mesh, defaultAppearance.shirtColor);
        }

        // Initialize Player Shadow
        this.playerShadow = new PlayerShadow(this.scene);

        // Initialize Stats
        this.stats = {
            maxHealth: 100,
            damageMult: 1.0,
            moveSpeed: 4.0,
            attackSpeed: 1.0,
            dodge: 0,
            range: 1.0,
            piercing: 0,
            vampirism: 0,
            critChance: 0.05,
            critDamage: 2.0,
            aoeRadius: 1.0,
            aoeDamage: 1.0,
            dotDamage: 1.0,
            dotDuration: 1.0,
            knockback: 1.0,
            luck: 1.0,
            pickupRadius: 2.0
        };

        this.currentHealth = this.stats.maxHealth;
        this.radius = 0.4 * (this.params.torsoWidth || 1.0);
        this.slowTimer = 0;
        
        // Movement
        this.velocity = new THREE.Vector3();
        this.moveDirection = new THREE.Vector2();
        this.targetRotation = 0;

        // Aim: nearest live enemy (auto-aim). Facing follows the aim.
        this.aimTarget = null;

        // Combat - Two weapon slots
        this.weapons = [];
        this.relics = [];
        this.initWeapons();
    }

    initWeapons() {
        this.weapons = [
            new BackwardProjectile(this, this.scene),
            new ForwardProjectile(this, this.scene)
        ];
        this.weapons.forEach((w, i) => {
            w.slotIndex = i;
            w.effects = {};
        });
    }

    addWeaponEffect(effectId, slotIndex) {
        if (slotIndex < 0 || slotIndex >= this.weapons.length) {
            console.error(`[PlayerCharacter] Invalid slotIndex ${slotIndex} for effect ${effectId}`);
            return false;
        }
        const weapon = this.weapons[slotIndex];
        const effect = WEAPON_EFFECTS[effectId];
        if (!effect || !effect.apply) {
            console.error(`[PlayerCharacter] Effect definition for ${effectId} not found.`);
            return false;
        }

        // A slot holds a limited number of distinct effects. Re-taking an
        // effect you already have strengthens it instead of using a new slot.
        if (!weapon.appliedEffects) weapon.appliedEffects = {};
        const alreadyApplied = !!weapon.appliedEffects[effectId];
        if (!alreadyApplied && effectCount(weapon) >= MAX_EFFECTS_PER_SLOT) {
            return false;
        }

        if (!weapon.effects) weapon.effects = {};
        effect.apply(weapon);
        weapon.appliedEffects[effectId] = (weapon.appliedEffects[effectId] || 0) + 1;
        return true;
    }

    applyCapstone(slotIndex, family) {
        if (slotIndex < 0 || slotIndex >= this.weapons.length) return false;
        const weapon = this.weapons[slotIndex];
        if (!weapon || weapon.capstone) return false;
        weapon.capstone = family;
        return true;
    }

    reforgeSlot(slotIndex) {
        const weapon = this.weapons[slotIndex];
        if (!weapon) return false;
        weapon.effects = {};
        weapon.appliedEffects = {};
        weapon.capstone = null;
        return true;
    }

    getCapstone(slotIndex) {
        return this.weapons[slotIndex]?.capstone || null;
    }

    get weapon() {
        return this.weapons[0];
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

            const slowFactor = this.slowTimer > 0 ? 0.35 : 1.0;
            this.velocity.x = worldX * this.stats.moveSpeed * slowFactor;
            this.velocity.z = worldZ * this.stats.moveSpeed * slowFactor;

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
        } else {
            this.velocity.set(0, 0, 0);
        }
    }

    /**
     * Auto-aim at the nearest active enemy. Overrides movement-facing so
     * the reaper (and its weapons) always point at the threat. With no
     * enemy in the arena, facing keeps following movement.
     */
    updateAim(enemies) {
        let nearest = null;
        let minDistSq = Infinity;
        const px = this.root.position.x;
        const pz = this.root.position.z;

        for (const enemy of enemies) {
            if (!enemy || enemy.state !== 'ACTIVE') continue;
            const dx = enemy.root.position.x - px;
            const dz = enemy.root.position.z - pz;
            const dSq = dx * dx + dz * dz;
            if (dSq < minDistSq) {
                minDistSq = dSq;
                nearest = enemy;
            }
        }

        if (nearest) {
            const dx = nearest.root.position.x - px;
            const dz = nearest.root.position.z - pz;
            this.targetRotation = Math.atan2(dx, dz);
            this.aimTarget = nearest;
        } else {
            this.aimTarget = null;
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
        if (this.slowTimer > 0) {
            this.slowTimer = Math.max(0, this.slowTimer - delta);
        }
        if (this.root.visible) {
            this.updateMovement(delta, cameraAzimuth, environmentManager);
            this.updateAim(enemies);
            // Facing lerps every frame (not only while moving) so the
            // reaper turns toward its auto-aim target even when kiting.
            this.root.rotation.y = THREE.MathUtils.lerp(this.root.rotation.y, this.targetRotation, 12 * delta);
            this.update(time, delta);
        }

        if (this.mysticHead) {
            this.mysticHead.update(time, delta);
        }

        if (this.playerShadow) {
            this.playerShadow.update(this.root.position, this.params, this.currentHealth, delta);
        }

        this.weapons.forEach(w => w.update(delta, attackManager, enemies));
    }
}