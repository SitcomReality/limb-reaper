import * as THREE from 'three';
import { PhysicsLimb } from '../PhysicsLimb.js';
import { CollisionUtils } from '../utils/CollisionUtils.js';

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

    update(delta, player) {
        const playerPos = player.root.position;
        const playerPickupRadius = player.stats.pickupRadius || 2.0;
        const playerCircle = { x: playerPos.x, z: playerPos.z, radius: playerPickupRadius };

        for (let i = this.limbs.length - 1; i >= 0; i--) {
            const limb = this.limbs[i];
            if (!limb.update(delta, playerPos)) {
                limb.dispose();
                this.limbs.splice(i, 1);
                continue;
            }

            if (limb.isCollectible && !limb.isCollected && limb.life > 0) {
                let isHit = false;
                
                if (limb.isHead) {
                    // Heads are circles in 2D.
                    const headCircle = { x: limb.mesh.position.x, z: limb.mesh.position.z, radius: 0.5 };
                    isHit = CollisionUtils.checkCircleCircle(playerCircle, headCircle);
                } else {
                    // Limbs are OBBs (Rotated Rectangles) in 2D. 
                    // Dimensions match the visual footprint of the capsule (~0.3 x 1.0).
                    const euler = new THREE.Euler().setFromQuaternion(limb.mesh.quaternion, 'YXZ');
                    const limbOBB = {
                        x: limb.mesh.position.x,
                        z: limb.mesh.position.z,
                        width: 0.3,
                        length: 1.0,
                        rotation: euler.y
                    };
                    isHit = CollisionUtils.checkCircleOBB(playerCircle, limbOBB);
                }

                if (isHit) {
                    limb.isCollected = true;
                    this.collectLimb(limb);
                    this.gm.particleManager.spawnImpact(playerPos, limb.isHead ? '#ffaa00' : '#ffffff', 5);
                }
            }
        }
    }

    collectLimb(limb) {
        const pickPos = limb.mesh ? limb.mesh.position.clone().add(new THREE.Vector3(0, 0.8, 0)) : new THREE.Vector3(0, 1, 0);

        if (limb.type === 'boss_head') {
            const amount = 50;
            this.gm.meatCollected += amount;
            this.gm.audioManager.playSound('hit', 0.1);
            if (this.gm.ui && this.gm.ui.floatingText) {
                this.gm.ui.floatingText.spawn(`+${amount} Meat`, pickPos, {
                    className: 'pickup-head',
                    duration: 1.2,
                    size: '1.1em'
                });
            }
            this.gm.waitingForNextWave = true;
            this.gm.upgradeHandler.triggerShop();
        } else if (limb.isHead) {
            const amount = 5;
            this.gm.meatCollected += amount;
            this.gm.audioManager.playSound('hit', 2.0);
            if (this.gm.ui && this.gm.ui.floatingText) {
                this.gm.ui.floatingText.spawn(`+${amount} Meat`, pickPos, {
                    className: 'pickup-head',
                    duration: 0.9,
                    size: '0.95em'
                });
            }
        } else {
            const amount = 1;
            this.gm.meatCollected += amount;
            this.gm.audioManager.playSound('hit', 2.5);
            if (this.gm.ui && this.gm.ui.floatingText) {
                this.gm.ui.floatingText.spawn(`+${amount} Meat`, pickPos, {
                    className: 'pickup-limb',
                    duration: 0.9,
                    size: '0.9em'
                });
            }
        }
    }

    clear() {
        this.limbs.forEach(limb => limb.dispose());
        this.limbs = [];
    }
}