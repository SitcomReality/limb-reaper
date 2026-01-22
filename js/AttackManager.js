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

                    // World-space position to test (approximate "hit height" at enemy chest/head)
                    const enemyPos = enemy.root.position.clone().add(new THREE.Vector3(0, 1, 0));
                    let collided = false;

                    // If the attack provided an oriented box (OBB) use precise rectangle overlap test
                    if (attack.box) {
                        // box: { center: Vector3, half: Vector3, quaternion: Quaternion }
                        // Transform enemy point into box local space: p_local = inverse(q) * (p - center)
                        const localPoint = enemyPos.clone().sub(attack.box.center);
                        const invQuat = attack.box.quaternion.clone().invert();
                        localPoint.applyQuaternion(invQuat);

                        // Check against half-extents on each axis (x,z are horizontal plane axes)
                        const h = attack.box.half;
                        if (Math.abs(localPoint.x) <= h.x + 1e-6 &&
                            Math.abs(localPoint.y) <= h.y + 1e-6 &&
                            Math.abs(localPoint.z) <= h.z + 1e-6) {
                            collided = true;
                        }
                    } else {
                        // Fallback to original sphere test
                        const hitRadius = attack.radius || 1.0;
                        const dist = attack.position.distanceTo(enemyPos);
                        if (dist < hitRadius) collided = true;
                    }

                    if (collided) {
                        // Check cooldown for this specific enemy
                        const lastHit = attack.hitCooldowns.get(enemy) || 0;
                        const cooldown = attack.hitInterval || 0.5; // Default 0.5s re-hit for persistent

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