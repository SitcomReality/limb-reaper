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
        this.spawnGeneric(position, count, '#FF0099', 0.1, 1.0, true); // Neon Magenta "Blood"
    }

    spawnImpact(position, color = '#ffffff', count = 5) {
        this.spawnGeneric(position, count, color, 0.15, 0.5, true);
    }

    spawnAoE(position, radius, color) {
        // Flat circle for AoE
        const geo = new THREE.CircleGeometry(1, 32);
        geo.rotateX(-Math.PI / 2);
        
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');
        
        // Parse color and draw expanding ring
        const colorObj = new THREE.Color(color);
        const r = Math.floor(colorObj.r * 255);
        const g = Math.floor(colorObj.g * 255);
        const b = Math.floor(colorObj.b * 255);
        
        const gradient = ctx.createRadialGradient(64, 64, 20, 64, 64, 64);
        gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
        gradient.addColorStop(0.7, `rgba(${r}, ${g}, ${b}, 0.6)`);
        gradient.addColorStop(0.85, `rgba(255, 255, 255, 0.8)`);
        gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 128, 128);
        
        const texture = new THREE.CanvasTexture(canvas);
        const mat = new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true,
            opacity: 0.8,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(position);
        mesh.position.y = 0.05;
        mesh.scale.setScalar(0.1);
        
        this.scene.add(mesh);
        
        this.particles.push({
            mesh: mesh,
            type: 'aoe',
            maxRadius: radius,
            life: 0.3,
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
            // Defensive guards: ensure mesh exists before touching properties
            if (!p || !p.mesh) {
                // Remove corrupt entry
                this.particles.splice(i, 1);
                continue;
            }

            p.life -= delta;

            // Ensure velocity exists
            p.velocity = p.velocity || new THREE.Vector3();

            // Single gravity application per frame
            p.velocity.y -= 9.8 * delta;
            p.mesh.position.add(p.velocity.clone().multiplyScalar(delta));

            // Ground collision (guard mesh.position)
            if (p.mesh.position && p.mesh.position.y < 0.05) {
                p.mesh.position.y = 0.05;
                p.velocity.set(0, 0, 0);
            }

            if (p.life <= 0) {
                // Safely remove and dispose resources if present
                try {
                    if (p.mesh.parent) this.scene.remove(p.mesh);
                } catch (e) {}
                if (p.mesh.geometry) {
                    try { p.mesh.geometry.dispose(); } catch (e) {}
                }
                if (p.mesh.material) {
                    try { p.mesh.material.dispose(); } catch (e) {}
                }
                this.particles.splice(i, 1);
                continue;
            }

            // From here, p.mesh and its material are expected to exist, but guard before use
            if (p.type === 'aoe') {
                // Expanding sphere for AoE
                const progress = 1.0 - (p.life / p.maxLife);
                const scale = Math.max(0.1, (p.maxRadius || 0) * progress);
                if (p.mesh.scale) p.mesh.scale.setScalar(scale);
                if (p.mesh.material) {
                    p.mesh.material.opacity = (typeof p.mesh.material.opacity === 'number') ? (0.4 * (1.0 - progress)) : p.mesh.material.opacity;
                }
            } else {
                // Standard particle physics
                const scale = (p.life / p.maxLife) || 0;
                if (p.mesh.scale) p.mesh.scale.setScalar(scale);
                if (p.mesh.rotation) {
                    p.mesh.rotation.x += delta * 5;
                    p.mesh.rotation.z += delta * 5;
                }

                // No double-gravity application: we've already applied gravity above.
                // Ensure mesh.position updates are safe (already done earlier).
            }
        }
    }
}