import * as THREE from 'three';
import { updateLimbPhysics, checkLimbOverlap } from './limbs/LimbPhysics.js';
import { createShadowIndicators, updateLimbCollectionVisuals, updateLimbLifeVisuals } from './limbs/LimbVisuals.js';

/**
 * PhysicsLimb manages the physics and visual state of a severed limb or collectible head.
 * Now refactored into modular components for easier maintenance.
 */
export class PhysicsLimb {
    constructor(scene, geometry, material, position, force, options = {}, shadowManager = null) {
        this.scene = scene;
        this.shadowManager = shadowManager;
        
        if (typeof options === 'boolean') {
            this.isCollectible = options;
            this.limbType = 'basic';
        } else {
            this.isCollectible = options.isCollectible || false;
            this.limbType = options.type || 'basic';
        }

        this.mesh = new THREE.Mesh(geometry.clone(), material.clone());
        this.mesh.position.copy(position);
        this.mesh.castShadow = true;
        this.scene.add(this.mesh);

        // Optional ground indicators for collectibles
        if (this.isCollectible) {
            const color = this.limbType === 'boss_head' ? 0xffaa00 : 0xff3333;
            const indicators = createShadowIndicators(this, this.scene, color);
            this.shadowRing = indicators.shadowRing;
            this.shadowInner = indicators.shadowInner;
        }

        this.velocity = force.clone();
        this.rotationVelocity = new THREE.Vector3(
            Math.random() * 10,
            Math.random() * 10,
            Math.random() * 10
        );

        this.initLife();
        
        this.isCollected = false;
        this.collectProgress = 0;

        // ShadowManager integration
        this.shadowId = null;
        this.initShadow();
    }

    initLife() {
        let baseLife = 5.0;
        let jitterAmount = 1.0;

        if (this.limbType === 'boss_head') {
            baseLife = Infinity;
        } else if (this.limbType === 'head' || (this.isCollectible && this.limbType !== 'limb')) {
            baseLife = 15.0;
        } else if (this.limbType === 'limb') {
            baseLife = 5.0;
            jitterAmount = 0.5;
        }

        if (baseLife !== Infinity) {
            const lifeJitter = (Math.random() - 0.5) * jitterAmount;
            this.life = Math.max(0.1, baseLife + lifeJitter);
        } else {
            this.life = Infinity;
        }
        this.maxLife = this.life;
    }

    initShadow() {
        if (!this.shadowManager) return;
        const isHead = this.isCollectible || this.limbType.includes('head');
        
        if (isHead) {
            const diameter = (this.limbType === 'boss_head') ? 1.2 : 0.8;
            this.shadowId = this.shadowManager.addShadowCaster({
                type: 'head',
                object: this.mesh,
                size: new THREE.Vector3(diameter, diameter, diameter),
                offset: new THREE.Vector3(0, 0, 0)
            });
        } else {
            const width = 0.3, length = 0.3, height = 0.9;
            const offset = new THREE.Vector3(0, -0.3, 0);
            this.shadowId = this.shadowManager.addShadowCaster({
                type: 'limb',
                object: this.mesh,
                size: new THREE.Vector3(width, height, length),
                offset: offset
            });
        }
    }

    update(delta, playerPos) {
        // Update shadow metadata
        if (this.shadowManager && this.shadowId != null) {
            const visualScale = this.mesh.scale.x;
            const isHead = this.isCollectible || this.limbType.includes('head');
            let size = isHead ? 
                new THREE.Vector3(((this.limbType === 'boss_head') ? 1.2 : 0.8) * visualScale, 0, 0) : 
                new THREE.Vector3(0.3 * visualScale, 0.9 * visualScale, 0.3 * visualScale);

            this.shadowManager.updateCasterParams(this.shadowId, {
                visible: this.life > 0,
                size: size
            });
        }

        if (this.isCollected) {
            updateLimbCollectionVisuals(this, delta, playerPos);
            return this.collectProgress < 1.0;
        }

        if (this.limbType !== 'boss_head') {
            this.life -= delta;
        }

        updateLimbPhysics(this, delta);
        updateLimbLifeVisuals(this);

        if (!this.isCollectible && this.life < 1.0) {
            this.mesh.scale.setScalar(Math.max(0.01, this.life));
        }

        return this.life > 0;
    }

    checkOverlap(playerPos, playerRadius) {
        return checkLimbOverlap(this, playerPos, playerRadius);
    }

    dispose() {
        this.scene.remove(this.mesh);
        if (this.shadowRing) {
            this.scene.remove(this.shadowRing);
            this.shadowRing.geometry.dispose();
            this.shadowRing.material.dispose();
        }
        if (this.shadowInner) {
            this.scene.remove(this.shadowInner);
            this.shadowInner.geometry.dispose();
            this.shadowInner.material.dispose();
        }
        if (this.shadowManager && this.shadowId != null) {
            this.shadowManager.removeShadowCaster(this.shadowId);
            this.shadowId = null;
        }
    }
}