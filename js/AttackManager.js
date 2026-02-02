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
            origin: config.position.clone(),
            maxRange: config.maxRange || Infinity,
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

            // Range check for projectiles
            if (attack.maxRange && attack.maxRange !== Infinity) {
                const distSq = attack.position.distanceToSquared(attack.origin);
                if (distSq > attack.maxRange * attack.maxRange) {
                    // Visual feedback for projectile expiry
                    if (window.gameManagerRef && window.gameManagerRef.particleManager) {
                        window.gameManagerRef.particleManager.spawnProjectileExpire(attack.position, attack.hitColor || '#ffffff');
                    }
                    attack.life = 0;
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
            
            // Determine if this attack can pierce
            let canPierce = false;
            if (attack.piercing === true) {
                canPierce = true;
            } else if (attack.owner && attack.owner.stats && typeof attack.owner.stats.piercing === 'number') {
                canPierce = attack.owner.stats.piercing >= 1;
            }

            // Check environment collision for projectiles
            let destroyedByPillar = false;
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
                    
                    // Destroy projectile unless it can pierce
                    if (!canPierce && !attack.isPersistent) {
                        attack.life = 0;
                        destroyedByPillar = true;
                    }
                }
            }

            // Collision check (only if not already destroyed by a pillar this frame)
            if (!destroyedByPillar && attack.owner === player) {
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
                        
                        if (now - lastHit > cooldown * 1000) {
                            onHit(enemy, attack);
                            attack.hitCooldowns.set(enemy, now);

                            // If neither explicit piercing nor owner piercing stat allows it, destroy non-persistent projectiles.
                            if (!canPierce && !attack.isPersistent) {
                                attack.life = 0;
                                break; // Stop checking other enemies if bullet destroyed
                            }
                        }
                    }
                }
            }
            // Logic for Enemy projectiles hitting Player
            else if (!destroyedByPillar && attack.ownerType === 'ENEMY') {
                if (player) {
                    const isHit = CollisionUtils.checkCircleCircle(
                        { x: attack.position.x, z: attack.position.z, radius: attack.radius || 0.4 },
                        { x: player.root.position.x, z: player.root.position.z, radius: player.radius || 0.4 }
                    );

                    if (isHit) {
                        // Handle Player Hit
                        const dodgeChance = player.stats.dodge || 0;
                        if (Math.random() >= dodgeChance) {
                             player.takeDamage(attack.damage);
                             
                             // Feedback
                             if (window.gameManagerRef && window.gameManagerRef.ui) {
                                 window.gameManagerRef.ui.showDamage(Math.floor(attack.damage), player.root.position.clone().add(new THREE.Vector3(0, 2, 0)), true);
                             }
                             if (window.gameManagerRef) {
                                window.gameManagerRef.audioManager.playSound('hit', 0.5);
                             }
                        } else {
                            if (window.gameManagerRef && window.gameManagerRef.ui) {
                                window.gameManagerRef.ui.floatingText.spawn("DODGE", player.root.position.clone().add(new THREE.Vector3(0, 2, 0)), { color: '#ffffff', duration: 0.5 });
                            }
                        }
                        
                        attack.life = 0; // Destroy bullet
                    }
                }
            }

            if (attack.life <= 0) {
                // Remove any visual mesh
                if (attack.mesh) this.scene.remove(attack.mesh);

                // If there is an associated FX billboard, release it from FXManager so visuals disappear
                try {
                    const fxRef = attack.fxRef;
                    if (fxRef && window.gameManagerRef && window.gameManagerRef.fxManager) {
                        window.gameManagerRef.fxManager.releaseBillboard(fxRef);
                    }
                } catch (e) {
                    // defensive: ignore any errors releasing FX
                    console.warn('[AttackManager] Failed to release fxRef', e);
                }

                this.attacks.splice(i, 1);
            }
        }
    }
}