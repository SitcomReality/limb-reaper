import * as THREE from 'three';

export class ParticleManager {
    constructor(scene) {
        this.scene = scene;
        this.particles = [];
        this.poolSize = 200;
        this.geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
        this.material = new THREE.MeshStandardMaterial({ color: '#aa0000' });
    }

    spawnBlood(position, count = 5) {
        for (let i = 0; i < count; i++) {
            const p = new THREE.Mesh(this.geometry, this.material);
            p.position.copy(position);
            
            const velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 5,
                Math.random() * 5 + 2,
                (Math.random() - 0.5) * 5
            );

            this.particles.push({
                mesh: p,
                velocity: velocity,
                life: 1.0 + Math.random()
            });
            this.scene.add(p);
        }
    }

    update(delta) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= delta;
            
            p.velocity.y -= 9.8 * delta; // Gravity
            p.mesh.position.add(p.velocity.clone().multiplyScalar(delta));

            // Ground collision
            if (p.mesh.position.y < 0.05) {
                p.mesh.position.y = 0.05;
                p.velocity.set(0, 0, 0);
            }

            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                this.particles.splice(i, 1);
            } else if (p.life < 0.5) {
                p.mesh.scale.setScalar(p.life * 2);
            }
        }
    }
}