import { BillboardPool } from './fx/BillboardPool.js';
import { ParticlePool } from './fx/ParticlePool.js';
import { DecalPool } from './fx/DecalPool.js';

/**
 * FXManager - High-performance instanced rendering for projectiles and particles.
 * Orchestrates specialized pools for Billboards, Particles, and Decals.
 */
export class FXManager {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        
        this.billboards = new BillboardPool(scene);
        this.particles = new ParticlePool(scene);
        this.decals = new DecalPool(scene);
    }

    spawnBillboard(config) {
        return this.billboards.spawn(config);
    }

    releaseBillboard(index) {
        this.billboards.release(index);
    }

    spawnParticle(config) {
        return this.particles.spawn(config);
    }

    update(delta) {
        this.billboards.update(delta);
        this.particles.update(delta);
        this.decals.update(delta);
    }

    clear() {
        this.billboards.clear();
        this.particles.clear();
        this.decals.clear();
    }
}