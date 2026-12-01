import * as THREE from 'three';
import { LimbPhysics } from './limbs/LimbPhysics.js';
import { LimbVisuals } from './limbs/LimbVisuals.js';
import { LIFETIME_CONSTANTS } from './limbs/LimbConstants.js';

/**
 * Orchestrator for physics limbs.
 * Composes Physics, Visuals, and Shadow logic.
 */
export class PhysicsLimb {
    constructor(scene, geometry, material, position, force, options = {}, shadowManager = null) {
        this.scene = scene;
        
        // Options Normalization
        this.type = options.type || 'basic';
        const isPlayerLimb = this.type.includes('player');

        // "Head" check: explicitly passed, or derived from type/collectibility.
        this.isHead = (options.isHead !== undefined)
            ? options.isHead
            : (options.isCollectible || this.type.includes('head'));

        // Player limbs should not be collectible to prevent them from instantly
        // vanishing and lerping into the player's center on death. Callers can
        // also mark gore as non-collectible explicitly.
        this.isCollectible = !isPlayerLimb && options.isCollectible !== false;
        
        // Mesh Setup
        this.mesh = new THREE.Mesh(geometry.clone(), material.clone());
        this.mesh.position.copy(position);
        this.mesh.castShadow = true;
        this.scene.add(this.mesh);

        // Sub-systems
        this.physics = new LimbPhysics(this.mesh, force);
        this.visuals = new LimbVisuals(scene, this.mesh, this.type, this.isHead);
        
        // Shadow Manager Integration
        this.shadowManager = shadowManager;
        this.shadowId = null;
        if (this.shadowManager) {
            this.initShadow();
        }

        // Lifetime Setup
        this.setupLifetime();

        // Collection State
        this.isCollected = false;
        this.collectProgress = 0;
    }

    setupLifetime() {
        let baseLife = LIFETIME_CONSTANTS.LIMB;
        if (this.isHead) baseLife = LIFETIME_CONSTANTS.HEAD;
        if (this.type === 'boss_head') baseLife = LIFETIME_CONSTANTS.BOSS_HEAD;
        // Keep player limbs visible throughout the entire 6.5s death sequence
        if (this.type.includes('player')) baseLife = 10.0;
        
        const lifeJitter = (Math.random() - 0.5) * 1.0;
        this.life = Math.max(0.1, baseLife + lifeJitter);
        this.maxLife = this.life;
    }

    initShadow() {
        if (this.isHead) {
            const diameter = (this.type === 'boss_head') ? 1.2 : 0.8;
            this.shadowId = this.shadowManager.addShadowCaster({
                type: 'head',
                object: this.mesh,
                size: new THREE.Vector3(diameter, diameter, diameter),
                offset: new THREE.Vector3(0, 0, 0)
            });
        } else {
            // Limb Shadow
            this.shadowId = this.shadowManager.addShadowCaster({
                type: 'limb',
                object: this.mesh,
                size: new THREE.Vector3(0.3, 0.9, 0.3),
                offset: new THREE.Vector3(0, -0.3, 0)
            });
        }
    }

    update(delta, playerPos) {
        if (this.isCollected) {
            return this.updateCollection(delta, playerPos);
        }

        if (this.type !== 'boss_head') {
            this.life -= delta;
        }

        this.physics.update(delta);
        this.visuals.update(delta, this.life, this.maxLife);
        this.updateShadow();

        return this.life > 0;
    }

    updateCollection(delta, playerPos) {
        this.collectProgress += delta * 5.0;
        const target = playerPos ? playerPos.clone().add(new THREE.Vector3(0, 1, 0)) : new THREE.Vector3(0, 1, 0);
        
        this.mesh.position.lerp(target, this.collectProgress);
        this.mesh.scale.multiplyScalar(0.95);
        this.mesh.rotation.y += 20 * delta;

        // Shrink shadow while flying
        if (this.shadowManager && this.shadowId != null) {
             const visualScale = this.mesh.scale.x;
             this.shadowManager.updateShadow(
                 this.shadowId, 
                 this.mesh.position, 
                 0, 
                 Math.max(0.001, 0.3 * visualScale), 
                 Math.max(0.001, 0.3 * visualScale), 
                 true
             );
        }

        return this.collectProgress < 1.0;
    }

    updateShadow() {
        if (!this.shadowManager || this.shadowId == null) return;
        
        // Pass general visibility and scale params to ShadowManager
        const visualScale = this.mesh.scale.x;
        let size;
        
        if (this.isHead) {
            const diameter = ((this.type === 'boss_head') ? 1.2 : 0.8) * visualScale;
            size = new THREE.Vector3(diameter, diameter, diameter);
        } else {
            size = new THREE.Vector3(0.3 * visualScale, 0.9 * visualScale, 0.3 * visualScale);
        }

        this.shadowManager.updateCasterParams(this.shadowId, {
            visible: this.life > 0,
            size: size
        });
    }

    dispose() {
        this.scene.remove(this.mesh);
        this.visuals.dispose();
        if (this.shadowManager && this.shadowId != null) {
            this.shadowManager.removeShadowCaster(this.shadowId);
            this.shadowId = null;
        }
    }

    get isIndicatorVisible() {
        // Only heads get offscreen indicators
        return this.isHead && !this.isCollected;
    }
}