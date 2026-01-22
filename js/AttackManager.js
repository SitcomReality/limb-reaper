import * as THREE from 'three';

export class AttackManager {
    constructor(scene) {
        this.scene = scene;
        this.attacks = [];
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

    update(delta, enemies, player, onHit) {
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

            // Update mesh position
            if (attack.mesh) {
                attack.mesh.position.copy(attack.position);
                if (attack.rotation) {
                    attack.mesh.rotation.x = attack.rotation.x;
                    attack.mesh.rotation.y = attack.rotation.y;
                    attack.mesh.rotation.z = attack.rotation.z;
                }
            }

            // Collision check
            if (attack.owner === player) { // Assuming player is the only one attacking for now
                for (const enemy of enemies) {
                    if (enemy.state !== 'ACTIVE') continue;
                    
                    let isHit = false;
                    if (attack.collisionType === 'box') {
                        // Top-down OBB (Oriented Bounding Box) collision check
                        // Transform enemy position to the attack's local space
                        const dx = enemy.root.position.x - attack.position.x;
                        const dz = enemy.root.position.z - attack.position.z;
                        
                        const angle = (attack.rotation && typeof attack.rotation.y === 'number') ? attack.rotation.y : 0;
                        const cos = Math.cos(-angle);
                        const sin = Math.sin(-angle);
                        
                        // Rotated coordinates (local space)
                        const localX = dx * cos - dz * sin;
                        const localZ = dx * sin + dz * cos;
                        
                        // Buffer slightly for enemy size (approx 0.4 units radius)
                        const enemyRadius = 0.4;
                        isHit = Math.abs(localX) < (attack.width / 2 + enemyRadius) && 
                                Math.abs(localZ) < (attack.length / 2 + enemyRadius);
                    } else {
                        // Default spherical collision
                        const hitRadius = attack.radius || 1.0;
                        const dist = attack.position.distanceTo(enemy.root.position.clone().add(new THREE.Vector3(0, 1, 0)));
                        isHit = (dist < hitRadius);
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
                            
                            if (!attack.piercing && !attack.isPersistent) {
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