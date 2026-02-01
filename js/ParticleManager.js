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
        // Use FXManager if available
        if (window.gameManagerRef && window.gameManagerRef.fxManager) {
            for (let i = 0; i < count; i++) {
                window.gameManagerRef.fxManager.spawnParticle({
                    position: position.clone().add(new THREE.Vector3(
                        (Math.random() - 0.5) * 0.2,
                        (Math.random() - 0.5) * 0.2,
                        (Math.random() - 0.5) * 0.2
                    )),
                    velocity: new THREE.Vector3(
                        (Math.random() - 0.5) * 6,
                        Math.random() * 6 + 2,
                        (Math.random() - 0.5) * 6
                    ),
                    color: '#FF0099',
                    emissive: true,
                    life: 1.0 + Math.random() * 0.5,
                    scale: 1.0,
                    rotationVel: new THREE.Vector3(
                        Math.random() * 10,
                        Math.random() * 10,
                        Math.random() * 10
                    )
                });
            }
        } else {
            this.spawnGeneric(position, count, '#FF0099', 0.1, 1.0, true);
        }
    }

    spawnImpact(position, color = '#ffffff', count = 5) {
        if (window.gameManagerRef && window.gameManagerRef.fxManager) {
            for (let i = 0; i < count; i++) {
                window.gameManagerRef.fxManager.spawnParticle({
                    position: position.clone().add(new THREE.Vector3(
                        (Math.random() - 0.5) * 0.2,
                        (Math.random() - 0.5) * 0.2,
                        (Math.random() - 0.5) * 0.2
                    )),
                    velocity: new THREE.Vector3(
                        (Math.random() - 0.5) * 6,
                        Math.random() * 6 + 2,
                        (Math.random() - 0.5) * 6
                    ),
                    color: color,
                    emissive: true,
                    life: 0.5 + Math.random() * 0.5,
                    scale: 1.0,
                    rotationVel: new THREE.Vector3(
                        Math.random() * 10,
                        Math.random() * 10,
                        Math.random() * 10
                    )
                });
            }
        } else {
            this.spawnGeneric(position, count, color, 0.15, 0.5, true);
        }
    }

    spawnAoE(position, radius, color) {
        // Create an explosive "shockwave" effect with prominent cartoon graffiti styling
        const geo = new THREE.PlaneGeometry(radius * 2.2, radius * 2.2);
        geo.rotateX(-Math.PI / 2);
        
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        
        // Draw a bold, graffiti-style explosion effect
        // Background explosion ring
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(0, 0, 256, 256);
        
        // Main explosion ring with thick outline
        const gradient = ctx.createRadialGradient(128, 128, 20, 128, 128, 128);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.3, 'rgba(255, 200, 0, 1)');
        gradient.addColorStop(0.6, 'rgba(255, 100, 0, 0.9)');
        gradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(128, 128, 100, 0, Math.PI * 2);
        ctx.fill();
        
        // Thick cartoon outline
        ctx.strokeStyle = 'rgba(255, 255, 255, 1)';
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.arc(128, 128, 90, 0, Math.PI * 2);
        ctx.stroke();
        
        // Inner graffiti-style splatter
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const dist = 40 + Math.random() * 30;
            const x = 128 + Math.cos(angle) * dist;
            const y = 128 + Math.sin(angle) * dist;
            const size = 15 + Math.random() * 10;
            
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Add some comic-style exclamation marks
        ctx.fillStyle = 'rgba(255, 255, 0, 1)';
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        for (let i = 0; i < 3; i++) {
            const angle = (i / 3) * Math.PI * 2 + Math.random() * 0.5;
            const dist = 60 + Math.random() * 20;
            const x = 128 + Math.cos(angle) * dist;
            const y = 128 + Math.sin(angle) * dist;
            ctx.fillText('!', x, y);
        }
        
        const texture = new THREE.CanvasTexture(canvas);
        const mat = new THREE.MeshBasicMaterial({ 
            map: texture,
            transparent: true, 
            opacity: 1.0,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(position).add(new THREE.Vector3(0, 0.05, 0));
        mesh.scale.setScalar(0.1);
        this.scene.add(mesh);
        
        this.particles.push({
            mesh: mesh, type: 'aoe', maxRadius: radius * 1.2,
            life: 0.25, maxLife: 0.25
        });

        // Add some flying debris
        this.spawnGeneric(position, 8, color, 0.1, 0.6, true);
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