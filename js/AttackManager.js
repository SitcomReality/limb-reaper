import * as THREE from 'three';

export class AttackManager {
    constructor(scene) {
        this.scene = scene;
        this.attacks = [];
        this.projectileGeo = new THREE.SphereGeometry(0.2, 8, 8);
        this.brawlerMat = new THREE.MeshStandardMaterial({ color: '#ffaa00', emissive: '#ff5500' });
        this.pyroMat = new THREE.MeshStandardMaterial({ color: '#ff4400', emissive: '#ff2200' });
    }

    spawnAttack(owner, target, type) {
        const attack = {
            owner: owner,
            type: type,
            position: owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)),
            velocity: new THREE.Vector3(),
            life: 2.0,
            damage: owner.stats.damage,
            mesh: new THREE.Mesh(this.projectileGeo, type === 'brawler' ? this.brawlerMat : this.pyroMat)
        };

        if (target) {
            const dir = new THREE.Vector3().subVectors(target.root.position, attack.position).normalize();
            attack.velocity.copy(dir).multiplyScalar(type === 'brawler' ? 15 : 10);
        } else {
            // Forward if no target
            const dir = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), owner.root.rotation.y);
            attack.velocity.copy(dir).multiplyScalar(10);
        }

        attack.mesh.position.copy(attack.position);
        this.scene.add(attack.mesh);
        this.attacks.push(attack);
    }

    update(delta, enemies, player, onHit) {
        for (let i = this.attacks.length - 1; i >= 0; i--) {
            const attack = this.attacks[i];
            attack.life -= delta;

            attack.position.add(attack.velocity.clone().multiplyScalar(delta));
            attack.mesh.position.copy(attack.position);

            // Collision check
            if (attack.owner instanceof player.constructor) {
                for (const enemy of enemies) {
                    if (enemy.state !== 'ACTIVE') continue;
                    const dist = attack.position.distanceTo(enemy.root.position.clone().add(new THREE.Vector3(0, 1, 0)));
                    if (dist < 1.0) {
                        onHit(enemy, attack);
                        attack.life = 0;
                        break;
                    }
                }
            }

            if (attack.life <= 0) {
                this.scene.remove(attack.mesh);
                this.attacks.splice(i, 1);
            }
        }
    }
}