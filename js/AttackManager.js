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
        this.attacks.forEach(attack => this.disposeAttack(attack));
        this.attacks = [];
    }

    disposeAttack(attack) {
        if (attack.mesh) {
            this.scene.remove(attack.mesh);
            if (attack.mesh.geometry) attack.mesh.geometry.dispose();
            if (attack.mesh.material) attack.mesh.material.dispose();
        }
        if (attack.fxRef && window.gameManagerRef?.fxManager) {
            window.gameManagerRef.fxManager.releaseBillboard(attack.fxRef);
        }
    }

    addAttack(config) {
        const attack = {
            ...config,
            origin: config.position.clone(),
            maxRange: config.maxRange || Infinity,
            hitCooldowns: new Map(),
            age: 0,
            trailTimer: 0,
            auraHitCooldowns: new Map()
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

            // Trail effect - leave damage zones along path
            if (attack.trail && attack.velocity && attack.velocity.length() > 0) {
                attack.trailTimer += delta;
                if (attack.trailTimer >= attack.trail.interval) {
                    attack.trailTimer = 0;
                    this.spawnTrailZone(attack);
                }
            }

            // Visual trail particles - spawn decorative particles along the path
            if (attack.trailSprite && attack.velocity && attack.velocity.length() > 0) {
                attack.visualTrailTimer = (attack.visualTrailTimer || 0) + delta;
                const interval = attack.trailInterval || 0.06;
                if (attack.visualTrailTimer >= interval) {
                    attack.visualTrailTimer = 0;
                    this.spawnVisualTrailParticle(attack);
                }
            }

            // Aura effect - damage nearby enemies
            if (attack.aura && attack.owner === player) {
                this.processAura(attack, enemies, onHit, now, delta);
            }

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
                if (attack.onExpire) {
                    try {
                        attack.onExpire(attack);
                    } catch (e) {
                        console.warn('[AttackManager] onExpire failed', e);
                    }
                    attack.onExpire = null;
                }
                this.disposeAttack(attack);
                this.attacks.splice(i, 1);
            }
        }
    }

    /**
     * A persistent circular damage zone (fire pools, carrion bursts).
     * Used by capstones and relics.
     */
    spawnGroundZone({ position, radius = 2, duration = 3, damage = 10, color = '#FF7A2E', owner = null, weaponSlot = -1, hitInterval = 0.35 }) {
        const geo = new THREE.CircleGeometry(radius, 28);
        geo.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.45,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const mesh = new THREE.Mesh(geo, mat);
        return this.addAttack({
            mesh,
            position: position.clone().setY(0.08),
            life: duration,
            damage,
            owner,
            piercing: true,
            isPersistent: true,
            hitInterval,
            radius,
            weaponSlot,
            hitColor: color,
            onUpdate: (att) => {
                att.mesh.material.opacity = 0.22 + Math.sin(att.age * 9) * 0.1;
            }
        });
    }

    spawnTrailZone(attack) {
        const trail = attack.trail;
        const baseDmg = attack.damage || 10;
        const trailDmg = baseDmg * trail.damage;
        
        const geo = new THREE.CircleGeometry(trail.size, 16);
        geo.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({
            color: attack.hitColor || '#ffffff',
            transparent: true,
            opacity: 0.4,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const mesh = new THREE.Mesh(geo, mat);
        
        this.addAttack({
            mesh: mesh,
            position: attack.position.clone(),
            life: trail.duration,
            damage: trailDmg,
            owner: attack.owner,
            piercing: true,
            isPersistent: true,
            hitInterval: 0.3,
            radius: trail.size,
            onUpdate: (att, dt) => {
                att.mesh.material.opacity = 0.4 * (att.life / trail.duration);
            }
        });
        
        // Also spawn visual trail particles
        if (window.gameManagerRef?.fxManager) {
            const trailSprite = this.getTrailSprite(attack);
            window.gameManagerRef.fxManager.spawnBillboard({
                sprite: trailSprite,
                position: attack.position.clone(),
                velocity: new THREE.Vector3(0, 0, 0),
                scale: trail.size * 0.6,
                color: attack.hitColor || '#ffffff',
                life: 0.4,
                rotationSpeed: 2,
                pulseSpeed: 1,
                onUpdate: (fx, dt) => {
                    fx.scale *= 0.85;
                }
            });
        }
    }
    
    getTrailSprite(attack) {
        // Determine trail sprite based on attack properties
        const color = attack.hitColor || '#ffffff';
        const hasChains = attack.chains > 0;
        const hasAura = attack.aura && attack.aura.radius > 0;
        const isCapstone = attack.capstone;
        
        if (isCapstone === 'storm' || hasChains) return 'spark';
        if (isCapstone === 'pyre') return 'flame';
        if (isCapstone === 'rend') return 'crystal';
        if (hasAura) return 'wisp';
        
        // Color-based fallback
        if (color.includes('FF7A2E') || color.includes('FF6600') || color.includes('FF3300')) return 'flame';
        if (color.includes('38D9FF') || color.includes('00E5FF') || color.includes('FFF200')) return 'spark';
        if (color.includes('8CFF5A') || color.includes('33FF00')) return 'crystal';
        if (color.includes('FF00FF') || color.includes('FF0099')) return 'wisp';
        if (color.includes('FFD700') || color.includes('FFDC00')) return 'star';
        
        return 'spark';
    }

    spawnVisualTrailParticle(attack) {
        if (!window.gameManagerRef?.fxManager) return;
        
        const sprite = attack.trailSprite || this.getTrailSprite(attack);
        const color = attack.hitColor || '#ffffff';
        const speed = attack.velocity ? attack.velocity.length() : 10;
        
        // Spawn a few particles at the current position
        const particleCount = 1 + Math.floor(Math.random() * 2);
        for (let i = 0; i < particleCount; i++) {
            // Slight offset behind the projectile
            const offset = attack.velocity.clone().normalize().multiplyScalar(-0.2 - Math.random() * 0.3);
            const pos = attack.position.clone().add(offset).add(new THREE.Vector3(
                (Math.random() - 0.5) * 0.15,
                (Math.random() - 0.5) * 0.15,
                (Math.random() - 0.5) * 0.15
            ));
            
            window.gameManagerRef.fxManager.spawnBillboard({
                sprite: sprite,
                position: pos,
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * speed * 0.1,
                    (Math.random() - 0.5) * speed * 0.1 + 0.5,
                    (Math.random() - 0.5) * speed * 0.1
                ),
                scale: (0.3 + Math.random() * 0.3) * (attack.trail?.size || 1),
                color: color,
                life: 0.3 + Math.random() * 0.3,
                rotationSpeed: 2 + Math.random() * 4,
                pulseSpeed: 1 + Math.random() * 2,
                onUpdate: (fx, dt) => {
                    fx.scale *= 0.8;
                }
            });
        }
    }

    processAura(attack, enemies, onHit, now, delta) {
        const aura = attack.aura;
        const auraRadius = aura.radius;
        const baseDmg = attack.damage || 10;
        const auraDmg = baseDmg * aura.damage;
        
        const auraCircle = { x: attack.position.x, z: attack.position.z, radius: auraRadius };
        
        for (const enemy of enemies) {
            if (enemy.state !== 'ACTIVE') continue;
            
            const enemyCircle = { x: enemy.root.position.x, z: enemy.root.position.z, radius: enemy.radius || 0.4 };
            const isInAura = CollisionUtils.checkCircleCircle(auraCircle, enemyCircle);
            
            if (isInAura) {
                const lastHit = attack.auraHitCooldowns.get(enemy) || 0;
                const cooldown = 0.2; // Aura hits every 0.2s
                
                if (now - lastHit > cooldown * 1000) {
                    onHit(enemy, {
                        ...attack,
                        damage: auraDmg,
                        piercing: true,
                        hitSound: null // Don't spam sound
                    });
                    attack.auraHitCooldowns.set(enemy, now);
                }
            }
        }
    }
}