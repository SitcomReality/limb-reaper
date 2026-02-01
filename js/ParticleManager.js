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
        // Create an explosive "splat" effect matching the graffiti aesthetic
        const geo = new THREE.CircleGeometry(1, 32);
        geo.rotateX(-Math.PI / 2);
        
        const canvas = document.createElement('canvas');
        canvas.width = 256; canvas.height = 256; 
        const ctx = canvas.getContext('2d');
        const colorObj = new THREE.Color(color);
        const r = Math.floor(colorObj.r * 255);
        const g = Math.floor(colorObj.g * 255);
        const b = Math.floor(colorObj.b * 255);
        
        ctx.clearRect(0, 0, 256, 256);
        
        // 1. Draw jagged irregular "splat" background
        ctx.beginPath();
        const centerX = 128;
        const centerY = 128;
        const baseRadius = 100;
        const points = 12;
        
        for (let i = 0; i < points; i++) {
            const angle = (i / points) * Math.PI * 2;
            const dist = baseRadius * (0.5 + Math.random() * 0.5);
            const x = centerX + Math.cos(angle) * dist;
            const y = centerY + Math.sin(angle) * dist;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        
        // Gradient for the splatter
        const splatGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 128);
        splatGrad.addColorStop(0, `rgba(255, 255, 255, 1.0)`);
        splatGrad.addColorStop(0.3, `rgba(${r}, ${g}, ${b}, 0.9)`);
        splatGrad.addColorStop(0.8, `rgba(${r}, ${g}, ${b}, 0.6)`);
        splatGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        
        ctx.fillStyle = splatGrad;
        ctx.fill();

        // 2. Add graffiti-style "drip" spikes
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.7)`;
        for (let i = 0; i < 6; i++) {
            const angle = Math.random() * Math.PI * 2;
            const length = 110 + Math.random() * 40;
            const width = 12 + Math.random() * 18;
            
            ctx.save();
            ctx.translate(centerX, centerY);
            ctx.rotate(angle);
            ctx.beginPath();
            // Tapered spike
            ctx.moveTo(0, -width / 2);
            ctx.lineTo(length, 0);
            ctx.lineTo(0, width / 2);
            ctx.fill();
            ctx.restore();
        }

        // 3. Inner high-contrast ring for impact definition
        ctx.strokeStyle = `rgba(255, 255, 255, 0.8)`;
        ctx.lineWidth = 6;
        ctx.setLineDash([15, 10]); // Dashed graffiti line
        ctx.beginPath();
        ctx.arc(centerX, centerY, baseRadius * 0.45, 0, Math.PI * 2);
        ctx.stroke();
        
        const texture = new THREE.CanvasTexture(canvas);
        const mat = new THREE.MeshBasicMaterial({
            map: texture, transparent: true, opacity: 1.0,
            depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(position).add(new THREE.Vector3(0, 0.08, 0)); // Slightly higher than decals
        mesh.scale.setScalar(0.1);
        this.scene.add(mesh);
        
        this.particles.push({
            mesh: mesh, type: 'aoe', maxRadius: radius * 1.6, // Visual needs to slightly exceed hit radius
            life: 0.4, maxLife: 0.4
        });

        // Increase generic debris for more weight
        this.spawnGeneric(position, 15, color, 0.1, 0.8, true);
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