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
        this.spawnGeneric(position, count, '#aa0000', 0.1, 1.0);
    }

    spawnImpact(position, color = '#ffffff', count = 5) {
        this.spawnGeneric(position, count, color, 0.15, 0.5, true);
    }

    spawnAoE(position, radius, color) {
        const geo = new THREE.SphereGeometry(1, 16, 16);
        const mat = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.4,
            wireframe: true
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(position);
        mesh.scale.setScalar(0.1);
        
        this.scene.add(mesh);
        
        this.particles.push({
            mesh: mesh,
            type: 'aoe',
            maxRadius: radius,
            life: 0.3, // seconds
            maxLife: 0.3
        });
    }

    spawnGeneric(position, count, color, size, lifeTime, emissive = false) {
        const material = new THREE.MeshStandardMaterial({ 
            color: color,
            emissive: emissive ? color : '#000000',
            emissiveIntensity: emissive ? 2.0 : 0
        });

        for (let i = 0; i < count; i++) {
            const p = new THREE.Mesh(this.geometry, material);
            p.position.copy(position);
            // Random small offset
            p.position.x += (Math.random() - 0.5) * 0.2;
            p.position.y += (Math.random() - 0.5) * 0.2;
            p.position.z += (Math.random() - 0.5) * 0.2;
            
            const velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 6,
                Math.random() * 6 + 2,
                (Math.random() - 0.5) * 6
            );

            this.particles.push({
                mesh: p,
                velocity: velocity,
                life: lifeTime + Math.random() * 0.5,
                maxLife: lifeTime + 0.5,
                isEmissive: emissive
            });
            this.scene.add(p);
        }
    }

    clear() {
        this.particles.forEach(p => {
            this.scene.remove(p.mesh);
            if (p.mesh.material) p.mesh.material.dispose();
        });
        this.particles = [];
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
                if (p.mesh.geometry) p.mesh.geometry.dispose();
                if (p.mesh.material) p.mesh.material.dispose();
                this.particles.splice(i, 1);
            } else {
                if (p.type === 'aoe') {
                    // Expanding sphere for AoE
                    const progress = 1.0 - (p.life / p.maxLife);
                    const scale = p.maxRadius * progress;
                    p.mesh.scale.setScalar(Math.max(0.1, scale));
                    p.mesh.material.opacity = 0.4 * (1.0 - progress);
                } else {
                    // Standard particle physics
                    const scale = (p.life / p.maxLife);
                    p.mesh.scale.setScalar(scale);
                    p.mesh.rotation.x += delta * 5;
                    p.mesh.rotation.z += delta * 5;
                    
                    p.velocity.y -= 9.8 * delta; // Gravity
                    p.mesh.position.add(p.velocity.clone().multiplyScalar(delta));

                    // Ground collision
                    if (p.mesh.position.y < 0.05) {
                        p.mesh.position.y = 0.05;
                        p.velocity.set(0, 0, 0);
                    }
                }
            }
        }
    }
}