import * as THREE from 'three';

export class ParticleManager {
    constructor(scene) {
        this.scene = scene;
        this.particles = [];
        this.poolSize = 200;
        this.geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
        // Pre-create shared geometry for AoE splats to avoid creation/disposal overhead
        this.aoeGeometry = new THREE.CircleGeometry(1, 32);
        this.aoeGeometry.rotateX(-Math.PI / 2);
        this.aoeTextureCache = new Map();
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

    spawnProjectileExpire(position, color = '#ffffff') {
        if (window.gameManagerRef && window.gameManagerRef.fxManager) {
            const fx = window.gameManagerRef.fxManager;
            // Tiny billboard "zap"
            fx.spawnBillboard({
                sprite: 'spark',
                position: position.clone(),
                scale: 0.4,
                color: color,
                life: 0.2,
                onUpdate: (fxObj, dt) => {
                    fxObj.scale *= (1.0 - dt * 3.0);
                }
            });
            // Couple of tiny emissive particles
            for (let i = 0; i < 2; i++) {
                fx.spawnParticle({
                    position: position.clone(),
                    velocity: new THREE.Vector3(
                        (Math.random() - 0.5) * 3,
                        (Math.random() - 0.5) * 3,
                        (Math.random() - 0.5) * 3
                    ),
                    color: color,
                    emissive: true,
                    life: 0.25,
                    scale: 0.4
                });
            }
        }
    }

    spawnAoE(position, radius, color) {
        // Delegate to FXManager to avoid heavy Mesh/Material creation spikes during combat
        if (window.gameManagerRef && window.gameManagerRef.fxManager) {
            const fx = window.gameManagerRef.fxManager;
            
            // 1. Ground Splat Decal
            fx.decals.spawn({
                position: position.clone().add(new THREE.Vector3(0, 0.08, 0)),
                scale: radius * 2.2,
                color: color,
                life: 0.6
            });

            // 2. Cartoon Vertical Pop (Billboard)
            fx.spawnBillboard({
                sprite: 'boom',
                position: position.clone().add(new THREE.Vector3(0, 1.2, 0)),
                scale: radius * 0.8,
                color: color,
                life: 0.3,
                onUpdate: (fxObj, dt) => {
                    // Quick "Pop" and Fade
                    fxObj.scale *= (1.0 + dt * 4.0);
                    fxObj.life -= dt;
                }
            });

            // 3. Ink/Liquid Particles
            for (let i = 0; i < 12; i++) {
                const angle = Math.random() * Math.PI * 2;
                const force = Math.random() * 8 + 4;
                fx.spawnParticle({
                    position: position.clone().add(new THREE.Vector3(0, 0.5, 0)),
                    velocity: new THREE.Vector3(
                        Math.cos(angle) * force,
                        Math.random() * 5 + 3,
                        Math.sin(angle) * force
                    ),
                    color: color,
                    emissive: true,
                    life: 0.4 + Math.random() * 0.4,
                    scale: 1.5,
                    rotationVel: new THREE.Vector3(Math.random() * 5, Math.random() * 5, Math.random() * 5)
                });
            }
        }
    }

    spawnGeneric(position, count, color, size, lifeTime, emissive = false) {
        // High-performance pooled particle spawning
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
                    emissive: emissive,
                    life: lifeTime + Math.random() * 0.5,
                    scale: size * 10,
                    rotationVel: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10)
                });
            }
        }
    }

    clear() {
        this.particles.forEach(p => {
            this.scene.remove(p.mesh);
            if (p.mesh.material) p.mesh.material.dispose();
        });
        this.particles = [];
        this.aoeTextureCache.forEach(tex => tex.dispose());
        this.aoeTextureCache.clear();
    }

    update(delta) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            if (!p || !p.mesh) {
                this.particles.splice(i, 1);
                continue;
            }

            p.life -= delta;
            p.velocity = p.velocity || new THREE.Vector3();
            p.velocity.y -= 9.8 * delta;
            p.mesh.position.add(p.velocity.clone().multiplyScalar(delta));

            if (p.mesh.position && p.mesh.position.y < 0.05) {
                p.mesh.position.y = 0.05;
                p.velocity.set(0, 0, 0);
            }

            if (p.life <= 0) {
                if (p.mesh.parent) this.scene.remove(p.mesh);
                // DANGEROUS REGRESSION FIX: Never dispose shared geometry (this.geometry/aoeGeometry) in the hot loop.
                // Only dispose unique materials generated per spawn call to prevent GPU stalls.
                if (p.isAoe && p.mesh.material) {
                    p.mesh.material.dispose();
                }
                this.particles.splice(i, 1);
                continue;
            }

            // From here, p.mesh and its material are expected to exist, but guard before use
            if (p.type === 'aoe') {
                // Expanding "splat" for AoE
                const progress = 1.0 - (p.life / p.maxLife);
                // Fast expansion at start, then slow down
                const easedProgress = 1.0 - Math.pow(1.0 - progress, 3);
                const scale = Math.max(0.01, (p.maxRadius || 0) * easedProgress);
                
                if (p.mesh.scale) p.mesh.scale.setScalar(scale);
                if (p.mesh.material) {
                    // Start opaque and fade out towards the end
                    const fade = progress < 0.2 ? (progress / 0.2) : (1.0 - (progress - 0.2) / 0.8);
                    p.mesh.material.opacity = Math.max(0, fade * 1.1); // Buffed intensity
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