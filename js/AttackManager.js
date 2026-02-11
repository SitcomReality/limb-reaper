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
            if (attack.fxRef && window.gameManagerRef?.fxManager) {
                window.gameManagerRef.fxManager.releaseBillboard(attack.fxRef);
            }
        });
        this.attacks = [];
    }

    addAttack(config) {
        const attack = {
            ...config,
            origin: config.position.clone(),
            maxRange: config.maxRange || Infinity,
            hitCooldowns: new Map(),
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
            if (!attack) continue;

            attack.life -= delta;
            attack.age += delta;

            // Optional custom update logic
            if (attack.onUpdate) {
                attack.onUpdate(attack, delta);
                if (this.attacks.length === 0) return;
                if (!this.attacks[i]) continue;
            } else if (attack.velocity) {
                attack.position.add(attack.velocity.clone().multiplyScalar(delta));
            }

            // Range check
            if (attack.maxRange && attack.maxRange !== Infinity) {
                const distSq = attack.position.distanceToSquared(attack.origin);
                if (distSq > attack.maxRange * attack.maxRange) {
                    if (window.gameManagerRef && window.gameManagerRef.particleManager) {
                        window.gameManagerRef.particleManager.spawnProjectileExpire(attack.position, attack.hitColor || '#ffffff');
                    }
                    attack.life = 0;
                }
            }

            // Sync visual
            if (attack.mesh && !attack.manualMeshPositioning) {
                attack.mesh.position.copy(attack.position);
                if (attack.mesh.userData.isBillboard && this.camera) {
                    attack.mesh.quaternion.copy(this.camera.quaternion);
                } else if (attack.rotation) {
                    attack.mesh.rotation.x = attack.rotation.x;
                    attack.mesh.rotation.y = attack.rotation.y;
                    attack.mesh.rotation.z = attack.rotation.z;
                }
            }
            
            let canPierce = (typeof attack.piercing === 'number' && attack.piercing > 0) || (attack.piercing === true);
            if (!canPierce && attack.owner && attack.owner.stats && typeof attack.owner.stats.piercing === 'number') {
                canPierce = attack.owner.stats.piercing >= 1;
            }

            // Environment Collision
            let destroyedByPillar = false;
            if (environmentManager && attack.velocity && attack.velocity.length() > 0) {
                const pillarHit = environmentManager.checkProjectileCollision(attack.position, attack.radius || 0.3);
                if (pillarHit) {
                    // Trigger AoE vs Pillar (if configured)
                    if (attack.aoeRadius > 0 && onHit) {
                        const fakeEnemy = { state: 'PILLAR', root: { position: attack.position.clone() } };
                        onHit(fakeEnemy, attack);
                        if (this.attacks.length === 0) return;
                        if (!this.attacks[i]) continue;
                    }
                    
                    if (!canPierce && !attack.isPersistent) {
                        attack.life = 0;
                        destroyedByPillar = true;
                    }
                }
            }

            // Collision Check
            if (!destroyedByPillar) {
                if (attack.owner === player) {
                    // Player Attacking Enemies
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
                            const lastHit = attack.hitCooldowns.get(enemy) || 0;
                            const cooldown = attack.hitInterval || 0.5;
                            
                            if (now - lastHit > cooldown * 1000) {
                                onHit(enemy, attack); // Delegate to CombatHandler
                                
                                // State check: onHit might have cleared the attack manager (e.g. player death)
                                if (this.attacks.length === 0) return;
                                if (!this.attacks[i]) continue;

                                attack.hitCooldowns.set(enemy, now);
                                
                                // Trigger onHit callback if defined
                                if (attack.onHit) {
                                    attack.onHit(enemy, attack);
                                }

                                if (canPierce) {
                                    if (typeof attack.piercing === 'number') {
                                        attack.piercing--;
                                        if (attack.piercing < 0) canPierce = false;
                                    }
                                }
                                
                                if (!canPierce && !attack.isPersistent) {
                                    attack.life = 0;
                                    break;
                                }
                            }
                        }
                    }
                } else if (attack.ownerType === 'ENEMY' && player) {
                    // Enemy Projectiles Attacking Player
                    const isHit = CollisionUtils.checkCircleCircle(
                        { x: attack.position.x, z: attack.position.z, radius: attack.radius || 0.4 },
                        { x: player.root.position.x, z: player.root.position.z, radius: player.radius || 0.4 }
                    );

                    if (isHit) {
                        // Use onHit callback which maps to combatHandler.processHit
                        onHit(player, attack);
                        
                        if (this.attacks.length === 0) return;
                        if (!this.attacks[i]) continue;

                        attack.life = 0; // Destroy projectile
                    }
                }
            }

            if (attack.life <= 0) {
                if (attack.mesh) this.scene.remove(attack.mesh);
                if (attack.fxRef && window.gameManagerRef && window.gameManagerRef.fxManager) {
                    window.gameManagerRef.fxManager.releaseBillboard(attack.fxRef);
                }
                this.attacks.splice(i, 1);
            }
        }
    }
}