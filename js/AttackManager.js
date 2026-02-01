import * as THREE from 'three';
import { CollisionUtils } from './utils/CollisionUtils.js';

export class AttackManager {
    constructor(scene, camera = null) {
        this.scene = scene;
        this.camera = camera;
        this.attacks = [];
    }
    
    setCamera(camera) {
        this.camera = camera;
    }

    clear() {
        this.attacks.forEach(attack => {
            if (attack.mesh) this.scene.remove(attack.mesh);
        });
        this.attacks = [];
    }

    // config: { mesh, position, velocity, life, damage, owner, piercing, onUpdate, hitInterval }
    addAttack(config) {
        const attack = {
            ...config,
            hitCooldowns: new Map(), // For persistent/piercing attacks: Map<Enemy, timestamp>
            age: 0
        };

        if (attack.mesh) {
            attack.mesh.position.copy(attack.position);
            this.scene.add(attack.mesh);
        }

        this.attacks.push(attack);
        return attack;
    }

    update(delta, enemies, player, onHit, environmentManager = null) {
        const now = performance.now();

        for (let i = this.attacks.length - 1; i >= 0; i--) {
            const attack = this.attacks[i];
            attack.life -= delta;
            attack.age += delta;

            // Optional custom update logic (for orbitals, homing, etc)
            if (attack.onUpdate) {
                attack.onUpdate(attack, delta);
            } else {
                // Default projectile movement
                if (attack.velocity) {
                    attack.position.add(attack.velocity.clone().multiplyScalar(delta));
                }
            }

            // Update mesh position and rotation (unless manual positioning is requested)
            if (attack.mesh && !attack.manualMeshPositioning) {
                attack.mesh.position.copy(attack.position);
                
                // Billboard sprites always face camera
                if (attack.mesh.userData.isBillboard && this.camera) {
                    attack.mesh.quaternion.copy(this.camera.quaternion);
                } else if (attack.rotation) {
                    attack.mesh.rotation.x = attack.rotation.x;
                    attack.mesh.rotation.y = attack.rotation.y;
                    attack.mesh.rotation.z = attack.rotation.z;
                }
            }
            
            // Check environment collision for projectiles
            if (environmentManager && attack.velocity && attack.velocity.length() > 0) {
                const pillarHit = environmentManager.checkProjectileCollision(attack.position, attack.radius || 0.3);
                if (pillarHit) {
                    // Trigger AoE if applicable
                    if (attack.aoeRadius > 0 && onHit) {
                        // Create fake "enemy" for AoE trigger
                        const fakeEnemy = {
                            state: 'PILLAR',
                            root: { position: attack.position.clone() }
                        };
                        // Call onHit but it should only trigger AoE, not damage
                        onHit(fakeEnemy, attack);
                    }
                    // Destroy projectile
                    attack.life = 0;
                    continue;
                }
            }

            // Collision check
            if (attack.owner === player) { // Assuming player is the only one attacking for now
                for (const enemy of enemies) {
                    if (enemy.state !== 'ACTIVE') continue;
                    
                    let isHit = false;
                    const enemyCircle = { x: enemy.root.position.x, z: enemy.root.position.z, radius: enemy.radius || 0.4 };

                    if (attack.shape === 'obb') {
                        isHit = CollisionUtils.checkCircleOBB(
                            enemyCircle,
                            {
                                x: attack.position.x,
                                z: attack.position.z,
                                width: attack.width,
                                length: attack.length,
                                rotation: attack.rotationY || 0
                            }
                        );
                    } else {
                        isHit = CollisionUtils.checkCircleCircle(
                            { x: attack.position.x, z: attack.position.z, radius: attack.radius || 0 },
                            enemyCircle
                        );
                    }
                    
                    if (isHit) {
                        // Check cooldown for this specific enemy
                        const lastHit = attack.hitCooldowns.get(enemy) || 0;
                        const cooldown = attack.hitInterval || 0.5; // Default 0.5s re-hit for persistent
                        
                        // If it's a one-shot (velocity > 0 usually) with piercing=false, it hits once then dies
                        // If piercing=true, it hits once per enemy
                        // If persistent (velocity=0 or orbital), it hits every X seconds

                        if (now - lastHit > cooldown * 1000) {
                            onHit(enemy, attack);
                            attack.hitCooldowns.set(enemy, now);

                            // Determine whether this attack should pierce based on explicit attack flag
                            // or the owner's numeric piercing stat (piercing >= 1 allows piercing).
                            let ownerPiercing = false;
                            if (attack.piercing === true) {
                                ownerPiercing = true;
                            } else if (attack.owner && attack.owner.stats && typeof attack.owner.stats.piercing === 'number') {
                                ownerPiercing = attack.owner.stats.piercing >= 1;
                            }

                            // If neither explicit piercing nor owner piercing stat allows it, destroy non-persistent projectiles.
                            if (!ownerPiercing && !attack.isPersistent) {
                                attack.life = 0;
                                break; // Stop checking other enemies if bullet destroyed
                            }
                        }
                    }
                }
            }

            if (attack.life <= 0) {
                if (attack.mesh) this.scene.remove(attack.mesh);
                this.attacks.splice(i, 1);
            }
        }
    }
}