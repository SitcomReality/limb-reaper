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

    spawnLimb(limbData, isHead = false, type = 'basic', collectible = true) {
        const isPlayer = type.includes('player');
        // High explosive force for player limbs at death
        const force = new THREE.Vector3(
            (Math.random() - 0.5) * (isPlayer ? 45 : 10),
            Math.random() * (isPlayer ? 25 : 10) + (isPlayer ? 10 : 5),
            (Math.random() - 0.5) * (isPlayer ? 45 : 10)
        );
        
        const options = { isCollectible: collectible, isHead: isHead, type: type };
        const limb = new PhysicsLimb(this.gm.scene, limbData.geometry, limbData.material, limbData.worldPosition, force, options, this.gm.shadowManager);
        this.limbs.push(limb);
    }

    update(delta, player) {
        const playerPos = player.root.position;
        const pickupMult = this.gm.economy?.pickupRadiusMultiplier || 1;
        const playerPickupRadius = (player.stats.pickupRadius || 2.0) * pickupMult;
        const playerCircle = { x: playerPos.x, z: playerPos.z, radius: playerPickupRadius };

        for (let i = this.limbs.length - 1; i >= 0; i--) {
            const limb = this.limbs[i];
            if (!limb.update(delta, playerPos)) {
                limb.dispose();
                this.limbs.splice(i, 1);
                continue;
            }

            if (limb.isCollectible && !limb.isCollected && limb.life > 0) {
                // Meat Hook: loose parts drift toward the reaper.
                if (this.gm.relicManager?.has('meat_hook')) {
                    const dx = playerPos.x - limb.mesh.position.x;
                    const dz = playerPos.z - limb.mesh.position.z;
                    const dist = Math.hypot(dx, dz);
                    if (dist > 0.8 && dist < 6.5) {
                        const pull = Math.min(1, delta * 3.2);
                        limb.mesh.position.x += dx * pull;
                        limb.mesh.position.z += dz * pull;
                    }
                }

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

        // Heads are the payday; other limbs are a small harvest.
        let amount;
        if (limb.type === 'boss_head') {
            amount = this.gm.economy.awardHead(true);
        } else if (limb.isHead) {
            amount = this.gm.economy.awardHead(false);
        } else {
            amount = this.gm.economy.awardLimb();
        }

        const pitch = limb.type === 'boss_head' ? 0.1 : (limb.isHead ? 2.0 : 2.5);
        this.gm.audioManager.playSound('hit', pitch);

        // Trigger HUD meat fly animation if UI available, otherwise fallback to floating text
        if (this.gm.ui && typeof this.gm.ui.animateMeatPickup === 'function') {
            this.gm.ui.animateMeatPickup(pickPos, amount);
        } else if (this.gm.ui && this.gm.ui.floatingText) {
            // Fallback (legacy): small floating text
            const text = (amount >= 50) ? `+${amount} MEAT` : `+${amount} MEAT`;
            const cls = (limb.type === 'boss_head') ? 'pickup-boss' : (limb.isHead ? 'pickup-head' : 'pickup-limb');
            this.gm.ui.floatingText.spawn(text, pickPos, { className: cls, duration: 0.9, size: '1.0em' });
        }

        if (limb.isHead) {
            this.gm.relicManager?.onHeadPickup(this.gm.player);
        }

        if (limb.type === 'boss_head') {
            // Boss head collected - this completes the wave on boss rounds
            this.gm.completeWave(window.playerRef);
        }
    }

    clear() {
        this.limbs.forEach(limb => limb.dispose());
        this.limbs = [];
    }
}