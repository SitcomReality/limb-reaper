import { Character } from './Character.js';
import * as THREE from 'three';
import { MeleePummel, Fireball } from './Weapons.js';

// Head light tuning constants
const HEAD_LIGHT_INTENSITY = 50;
const HEAD_LIGHT_DISTANCE = 5000;
const HEAD_LIGHT_DECAY = 2.5;

export class PlayerCharacter extends Character {
    constructor(scene, characterType) {
        const config = PlayerCharacter.CHARACTER_TYPES[characterType];
        super(scene, config.appearance, 0, 0);
        
        this.type = characterType;
        
        // Create a localized light attached to the head so the player becomes the primary light source
        // Uses a warm slightly dim light with limited radius/falloff to create eerie darkness outside range
        // Stronger localized light on player head for eerie darkness outside radius
        // Larger radius but sharper falloff (higher decay) to create an abrupt light-to-dark transition
        // Increase intensity and range so player light reaches farther and reads as brighter
        this.headLight = new THREE.PointLight(0xfff1e0, HEAD_LIGHT_INTENSITY, HEAD_LIGHT_DISTANCE, HEAD_LIGHT_DECAY);

        // Enable shadow casting from the player's head light so scene objects (enemies, props) cast shadows
        this.headLight.castShadow = true;

        // Tuned shadow map size for decent quality without exploding memory
        if (this.headLight.shadow && this.headLight.shadow.mapSize) {
            this.headLight.shadow.mapSize.set(2048, 2048);
        }

        // Reduce common shadow acne and give a slightly softer edge
        if (this.headLight.shadow) {
            this.headLight.shadow.bias = -0.0005;
            this.headLight.shadow.radius = 1.5;
            // Ensure the shadow camera range covers the point light distance
            if (this.headLight.shadow.camera) {
                this.headLight.shadow.camera.near = 0.1;
                this.headLight.shadow.camera.far = HEAD_LIGHT_DISTANCE;
            }
        }

        // Slight vertical offset so head geometry doesn't self-occlude the light
        this.headLight.position.set(0, 0.1, 0);

        // Add light to head group so it follows the head precisely
        if (this.head && this.head.group) {
            this.head.group.add(this.headLight);
        } else {
            // In case head is not yet initialized (defensive), attach to root and attempt to re-parent in initRig/update
            this.root.add(this.headLight);
        }
        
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
            quantity: 0,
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
        const weaponClass = this.type === 'brawler' ? MeleePummel : Fireball;
        this.addWeapon(weaponClass);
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

    static CHARACTER_TYPES = {
        brawler: {
            name: 'Brawler',
            description: 'High damage, heavy impact, resilient.',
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
                maxHealth: 120,
                damageMult: 1.2,
                moveSpeed: 3.8,
                attackSpeed: 0.9,
                range: 1.0,
                knockback: 1.5,
                critChance: 0.1,
                critDamage: 2.2
            }
        },
        pyromancer: {
            name: 'Pyromancer',
            description: 'Fast magic, explosive impacts, high range.',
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
                maxHealth: 80,
                damageMult: 0.8,
                moveSpeed: 4.5,
                attackSpeed: 1.3,
                range: 1.2,
                aoeRadius: 1.4,
                dotDamage: 1.5,
                luck: 1.2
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
            // Input vector (x: left/right, y: forward/back where -1 = forward (W), +1 = back (S))
            const inputDir = this.moveDirection.clone().normalize();

            // Build camera-relative basis vectors
            // Camera azimuth is rotation around Y; forward points where the camera faces
            const forwardX = Math.sin(cameraAzimuth);
            const forwardZ = Math.cos(cameraAzimuth);
            // Right vector is perpendicular to forward (pointing to camera's right)
            const rightX = Math.cos(cameraAzimuth);
            const rightZ = -Math.sin(cameraAzimuth);

            // Map input to world: right * input.x  + forward * (-input.y)
            // Note: input.y is -1 for forward (W), so we invert it to move in forward direction
            const worldX = rightX * inputDir.x + forwardX * (-inputDir.y);
            const worldZ = rightZ * inputDir.x + forwardZ * (-inputDir.y);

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

    updateCharacter(time, delta, attackManager, enemies, cameraAzimuth = 0) {
        this.updateMovement(delta, cameraAzimuth);
        this.update(time, delta);

        // Update all active weapons
        this.weapons.forEach(weapon => {
            weapon.update(delta, attackManager, enemies);
        });
    }
}