import * as THREE from 'three';
import { PhysicsLimb } from '../PhysicsLimb.js';

/**
 * Manages the lifecycle of physics limbs and heads on the field,
 * including spawning, magnetism/pickup logic, and collection updates.
 */
export class LimbHandler {
    constructor(gameManager) {
        this.gm = gameManager;
        this.limbs = [];
    }

    spawnLimb(limbData, isHead = false, type = 'basic') {
        const force = new THREE.Vector3(
            (Math.random() - 0.5) * 10,
            Math.random() * 10 + 5,
            (Math.random() - 0.5) * 10
        );
        
        const options = { isCollectible: isHead, type: type };
        const limb = new PhysicsLimb(this.gm.scene, limbData.geometry, limbData.material, limbData.worldPosition, force, options, this.gm.shadowManager);
        this.limbs.push(limb);
    }

    update(delta, playerPos) {
        for (let i = this.limbs.length - 1; i >= 0; i--) {
            const limb = this.limbs[i];
            if (!limb.update(delta, playerPos)) {
                limb.dispose();
                this.limbs.splice(i, 1);
                continue;
            }

            if (limb.isCollectible && !limb.isCollected && limb.life > 0) {
                const dx = playerPos.x - limb.mesh.position.x;
                const dz = playerPos.z - limb.mesh.position.z;
                const distSq = dx * dx + dz * dz;
                const pickupRadiusSq = limb.isHead ? 6.25 : 2.25;

                if (distSq < pickupRadiusSq) {
                    limb.isCollected = true;
                    this.collectLimb(limb);
                    this.gm.particleManager.spawnImpact(playerPos, limb.isHead ? '#ffaa00' : '#ffffff', 5);
                }
            }
        }
    }

    collectLimb(limb) {
        if (limb.type === 'boss_head') {
            this.gm.headsCollected += 10;
            this.gm.audioManager.playSound('hit', 0.1); 
            this.gm.waitingForNextWave = true;
            this.gm.upgradeHandler.triggerShop();
        } else if (limb.isHead) {
            this.gm.headsCollected++;
            this.gm.audioManager.playSound('hit', 2.0);
        } else {
            this.gm.limbsCollected++;
            this.gm.audioManager.playSound('hit', 2.5);
        }
    }

    clear() {
        this.limbs.forEach(limb => limb.dispose());
        this.limbs = [];
    }
}