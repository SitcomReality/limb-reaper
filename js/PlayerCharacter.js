import { Character } from './Character.js';
import * as THREE from 'three';
import { MeleePummel, Fireball, IceShard, Whirlwind, SoulBolt } from './Weapons.js';

// Head light tuning constants
const HEAD_LIGHT_INTENSITY = 60;
const HEAD_LIGHT_DISTANCE = 5000;
const HEAD_LIGHT_DECAY = 2.2;

// Shared Texture Loader
const textureLoader = new THREE.TextureLoader();
const smokeTex = textureLoader.load('/img/texture_smoke.png');
smokeTex.wrapS = smokeTex.wrapT = THREE.RepeatWrapping;
const cracksTex = textureLoader.load('/img/texture_cracks.png');
cracksTex.wrapS = cracksTex.wrapT = THREE.RepeatWrapping;

export class PlayerCharacter extends Character {
    constructor(scene, characterType) {
        const config = PlayerCharacter.CHARACTER_TYPES[characterType];
        super(scene, config.appearance, 0, 0);
        
        this.type = characterType;
        
        // Determine theme color for head and light
        const themeColor = new THREE.Color(config.appearance.shirtColor || '#ffffff');
        // Boost vibrancy for the mysterious head effect
        themeColor.offsetHSL(0, 0.2, 0.1);

        // Create a localized light attached to the head
        this.headLight = new THREE.PointLight(themeColor, HEAD_LIGHT_INTENSITY, HEAD_LIGHT_DISTANCE, HEAD_LIGHT_DECAY);
        this.headLight.castShadow = false;

        // Slight vertical offset so head geometry doesn't self-occlude the light
        this.headLight.position.set(0, 0.1, 0);
        if (this.head && this.head.group) {
            this.head.group.add(this.headLight);
            this.setupMysticHead(themeColor);
        } else {
            this.root.add(this.headLight);
        }

        // Create a persistent circular shadow under the player (flat, directly beneath)
        // Use a simple CircleGeometry and a MeshBasicMaterial to match shadow style from ShadowManager
        const circleGeo = new THREE.CircleGeometry(0.5, 32);
        circleGeo.rotateX(-Math.PI / 2); // lay flat on ground
        this._playerShadowMaterial = new THREE.MeshBasicMaterial({
            color: 0x000000,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
            depthWrite: true
        });
        this.playerShadow = new THREE.Mesh(circleGeo, this._playerShadowMaterial);
        this.playerShadow.position.set(this.root.position.x, 0.005, this.root.position.z);
        this.playerShadow.receiveShadow = false;
        this.playerShadow.renderOrder = 0;
        // Initial scale will be updated in updateCharacter()
        this.scene.add(this.playerShadow);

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
        const weaponMap = {
            slaughterer: MeleePummel,
            inferno_witch: Fireball,
            frost_reaper: IceShard,
            berserker: Whirlwind,
            necromancer: SoulBolt
        };
        
        const WeaponClass = weaponMap[this.type] || Fireball;
        this.addWeapon(WeaponClass);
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
        slaughterer: {
            name: 'Slaughterer',
            description: 'Brutal melee combat. Close-range dominance.',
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
                maxHealth: 150,
                damageMult: 1.5,
                moveSpeed: 4.2,
                attackSpeed: 1.0,
                range: 1.0,
                knockback: 2.0,
                critChance: 0.15,
                critDamage: 2.5
            }
        },
        inferno_witch: {
            name: 'Inferno Witch',
            description: 'Relentless fire magic. Burns everything.',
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
                damageMult: 1.0,
                moveSpeed: 4.0,
                attackSpeed: 1.4,
                range: 0.85,
                aoeRadius: 1.3,
                dotDamage: 1.5,
                luck: 1.3
            }
        },
        frost_reaper: {
            name: 'Frost Reaper',
            description: 'Freezing projectiles. Slows and shatters.',
            appearance: {
                skinColor: '#ccddff',
                shirtColor: '#4488ff',
                pantsColor: '#2244aa',
                outlineColor: '#000000',
                outlineThickness: 0.03,
                headScale: 1.0,
                torsoWidth: 0.95,
                torsoHeight: 1.0,
                limbWidth: 0.95,
                limbLength: 1.05,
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
                maxHealth: 90,
                damageMult: 0.9,
                moveSpeed: 4.3,
                attackSpeed: 1.5,
                range: 1.1,
                piercing: 1,
                critChance: 0.12,
                critDamage: 2.0
            }
        },
        berserker: {
            name: 'Berserker',
            description: 'Rage-fueled attacks. Risk and reward.',
            appearance: {
                skinColor: '#ffccaa',
                shirtColor: '#aa3333',
                pantsColor: '#772222',
                outlineColor: '#000000',
                outlineThickness: 0.035,
                headScale: 1.1,
                torsoWidth: 1.25,
                torsoHeight: 1.15,
                limbWidth: 1.15,
                limbLength: 1.05,
                animationState: 'Idle',
                walkSpeed: 5.0,
                walkStride: 0.8,
                walkArmSwing: 0.8,
                walkHipBob: 0.1,
                runSpeed: 11.0,
                runStride: 1.3,
                runArmSwing: 1.6,
                runHipBob: 0.22,
                walkStepHeight: 0.5
            },
            stats: {
                maxHealth: 110,
                damageMult: 1.3,
                moveSpeed: 4.8,
                attackSpeed: 1.1,
                range: 1.0,
                vampirism: 0.08,
                critChance: 0.18,
                critDamage: 2.8
            }
        },
        necromancer: {
            name: 'Necromancer',
            description: 'Summons the dead. Overwhelming numbers.',
            appearance: {
                skinColor: '#aaaaaa',
                shirtColor: '#2a2a2a',
                pantsColor: '#1a1a1a',
                outlineColor: '#000000',
                outlineThickness: 0.03,
                headScale: 1.05,
                torsoWidth: 0.85,
                torsoHeight: 1.05,
                limbWidth: 0.85,
                limbLength: 0.95,
                animationState: 'Idle',
                walkSpeed: 5.0,
                walkStride: 0.8,
                walkArmSwing: 0.8,
                walkHipBob: 0.1,
                runSpeed: 9.0,
                runStride: 1.1,
                runArmSwing: 1.4,
                runHipBob: 0.18,
                walkStepHeight: 0.5
            },
            stats: {
                maxHealth: 70,
                damageMult: 0.7,
                moveSpeed: 3.8,
                attackSpeed: 0.9,
                range: 1.0,
                quantity: 2,
                luck: 1.1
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

    dispose() {
        // Remove player-specific resources (shadow, light, inner head)
        try {
            if (this.playerShadow) {
                this.scene.remove(this.playerShadow);
                if (this.playerShadow.geometry) this.playerShadow.geometry.dispose();
                if (this.playerShadow.material) this.playerShadow.material.dispose();
                this.playerShadow = null;
            }
        } catch (e) {
            console.warn('Error disposing playerShadow', e);
        }

        try {
            if (this.headLight && this.headLight.parent) {
                this.headLight.parent.remove(this.headLight);
            }
            this.headLight = null;
        } catch (e) {
            // ignore
        }

        if (this.innerHeadMesh) {
            try {
                this.head.group.remove(this.innerHeadMesh);
                this.innerHeadMesh.geometry.dispose();
                this.innerHeadMesh.material.dispose();
            } catch (e) {}
            this.innerHeadMesh = null;
        }

        // Call base class cleanup
        super.dispose();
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

    setupMysticHead(color) {
        // 1. Setup Outer Layer (Smoke)
        // Override the default head material
        this.head.mesh.material = new THREE.MeshStandardMaterial({
            color: color,
            map: smokeTex,
            transparent: true,
            opacity: 0.9,
            emissive: color,
            emissiveIntensity: 2.5,
            side: THREE.FrontSide
        });
        this.head.mesh.castShadow = true;

        // 2. Setup Inner Layer (Cracks)
        // Slightly smaller sphere inside; we will keep its transform linked so both layers pulse together
        const innerGeo = new THREE.SphereGeometry(0.39, 16, 16);
        const innerMat = new THREE.MeshStandardMaterial({
            color: color,
            map: cracksTex,
            transparent: true,
            opacity: 0.8,
            emissive: color,
            emissiveIntensity: 1.5,
            side: THREE.FrontSide
        });
        this.innerHeadMesh = new THREE.Mesh(innerGeo, innerMat);

        // Create a container so we can scale both layers in sync without interfering with the head.group transforms used elsewhere.
        this._headPulseContainer = new THREE.Group();
        // Move existing head mesh into container
        // Remove head.mesh from head.group and reparent under container to preserve original hierarchy visuals
        this.head.group.remove(this.head.mesh);
        this._headPulseContainer.add(this.head.mesh);
        this._headPulseContainer.add(this.innerHeadMesh);
        // Add container back into the head group
        this.head.group.add(this._headPulseContainer);

        // Slight inward offset for inner layer to avoid z-fighting when both scale together
        this.innerHeadMesh.scale.setScalar(0.98);
    }

    updateCharacter(time, delta, attackManager, enemies, cameraAzimuth = 0) {
        this.updateMovement(delta, cameraAzimuth);
        this.update(time, delta);

        // Animate Mysterious Head Textures
        // If we've created a shared pulse container, animate maps on both meshes inside it and pulse the container so both layers stay aligned.
        if (this._headPulseContainer) {
            // Find outer and inner meshes reliably
            const outerMesh = this.head.mesh;
            const innerMesh = this.innerHeadMesh;

            if (outerMesh && outerMesh.material && outerMesh.material.map) {
                outerMesh.material.map.offset.x += delta * 0.15;
                outerMesh.material.map.offset.y += delta * 0.08;
            }
            if (innerMesh && innerMesh.material && innerMesh.material.map) {
                innerMesh.material.map.offset.x -= delta * 0.25;
                innerMesh.material.map.offset.y += delta * 0.12;
            }

            // Pulse the container so both layers scale identically (prevents one layer being revealed/hidden)
            const pulseAmt = 1.0 + Math.sin(time * 3) * 0.035; // subtle synced pulse
            this._headPulseContainer.scale.setScalar(pulseAmt);
        } else {
            // Fallback to previous behavior if pulse container is not present
            if (this.head && this.head.mesh && this.head.mesh.material.map) {
                this.head.mesh.material.map.offset.x += delta * 0.15;
                this.head.mesh.material.map.offset.y += delta * 0.08;
            }
            if (this.innerHeadMesh && this.innerHeadMesh.material && this.innerHeadMesh.material.map) {
                this.innerHeadMesh.material.map.offset.x -= delta * 0.25;
                this.innerHeadMesh.material.map.offset.y += delta * 0.12;
                const pulse = 1.0 + Math.sin(time * 3) * 0.05;
                this.innerHeadMesh.scale.setScalar(pulse);
            }
        }

        // Update persistent player shadow: center beneath player and size it to be slightly wider than shoulders
        if (this.playerShadow) {
            // Compute a diameter based on torso width plus some arm allowance (tunable multipliers)
            const torsoWidth = (this.params && this.params.torsoWidth) ? this.params.torsoWidth : 1.0;
            const limbWidth = (this.params && this.params.limbWidth) ? this.params.limbWidth : 1.0;
            // Baseline torso visual width (approx in world units), tuned to existing rig sizing
            const baseTorsoVisual = 0.6 * torsoWidth;
            // Arms add width on each side; give each arm a fraction of limbWidth to approximate shoulder thickness
            const armContribution = 0.35 * limbWidth * 2.0;
            const diameter = Math.max(0.6, (baseTorsoVisual + armContribution) * 1.2); // slight padding

            this.playerShadow.position.set(this.root.position.x, 0.005, this.root.position.z);
            // Circle geometry lies on X-Z plane after rotate; scale X and Z so final visible diameter matches computed diameter
            this.playerShadow.scale.set(diameter, 1, diameter);
            // Fade a little when player is low (optional visual cue if desired)
            if (this.currentHealth <= 0) {
                this.playerShadow.material.opacity = Math.max(0, this.playerShadow.material.opacity - delta * 2.0);
            } else {
                // Keep consistent opacity (match enemy shadow opacity convention)
                this.playerShadow.material.opacity = 0.9;
            }
        }

        // Update all active weapons
        this.weapons.forEach(weapon => {
            weapon.update(delta, attackManager, enemies);
        });
    }
}