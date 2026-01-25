import * as THREE from 'three';

// Topple / settling tuning constants (easy to tweak)
const TOPPLE_BASE_SETTLE_STRENGTH = 0.18;   // base per-frame lerp multiplier
const TOPPLE_EASE_FACTOR_MULT = 0.6;       // additional strength scaled by easeFactor
const TOPPLE_UPRIGHT_IMPULSE_SCALE = 1.2;  // scale applied to upright impulse
const TOPPLE_UPRIGHT_IMPULSE_MULT = 12;    // further multiplier for impulse calculation
const TOPPLE_NEARLY_STILL_LIN_SQ = 0.01;   // threshold for linear speed^2 considered nearly still
const TOPPLE_NEARLY_STILL_ANG_SQ = 0.05;   // threshold for angular speed^2 considered nearly still
const TOPPLE_DAMPING_BASE = 0.4;           // base damping per frame on rotation velocity
const TOPPLE_DAMPING_NORMALIZED_MULT = 2.0;// extra damping scaled by normalized uprightness

/**
 * PhysicsLimb now integrates with a ShadowManager (if provided) so
 * popped heads cast a projected shadow that moves/elongates with height.
 */
export class PhysicsLimb {
    constructor(scene, geometry, material, position, force, options = {}, shadowManager = null) {
        this.scene = scene;
        // Support old signature or new options object
        if (typeof options === 'boolean') {
            this.isCollectible = options;
            this.limbType = 'basic';
        } else {
            this.isCollectible = options.isCollectible || false;
            this.limbType = options.type || 'basic';
        }

        this.mesh = new THREE.Mesh(geometry.clone(), material.clone());
        this.mesh.position.copy(position);
        this.mesh.castShadow = true;

        // Optional simple ground indicators remain (for UI clarity)
        if (this.isCollectible) {
            const color = this.limbType === 'boss_head' ? 0xffaa00 : 0xff3333;
            const ringGeo = new THREE.RingGeometry(0.4, 0.5, 16);
            ringGeo.rotateX(-Math.PI / 2);
            const ringMat = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 0.6,
                side: THREE.DoubleSide
            });
            this.shadowRing = new THREE.Mesh(ringGeo, ringMat);
            this.shadowRing.position.y = 0.02; // Just above ground
            this.scene.add(this.shadowRing);

            const innerGeo = new THREE.CircleGeometry(0.4, 16);
            innerGeo.rotateX(-Math.PI / 2);
            const innerMat = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 0.3,
                side: THREE.DoubleSide
            });
            this.shadowInner = new THREE.Mesh(innerGeo, innerMat);
            this.shadowInner.position.y = 0.01;
            this.scene.add(this.shadowInner);
        }

        this.velocity = force.clone();
        this.rotationVelocity = new THREE.Vector3(
            Math.random() * 10,
            Math.random() * 10,
            Math.random() * 10
        );

        // Topple accumulator: we removed the artificial delay and will bias
        // limbs to fall to their sideways pose immediately with easing.
        this.toppleAccum = 0;

        // Base lifetime: longer for collectible heads, shorter for normal limbs
        const baseLife = this.isCollectible ? 15.0 : 5.0;
        // Add a small random jitter so limbs don't all expire simultaneously (±0.5s)
        const lifeJitter = (Math.random() - 0.5) * 1.0;
        this.life = Math.max(0.1, baseLife + lifeJitter);
        this.maxLife = this.life;

        // Main boss heads should never expire
        if (this.limbType === 'boss_head') {
            this.life = Infinity;
            this.maxLife = Infinity;
        }
        this.isCollected = false;
        this.collectProgress = 0;
        this.scene.add(this.mesh);

        // ShadowManager integration
        this.shadowManager = shadowManager || null;
        this.shadowId = null;
        if (this.shadowManager) {
            const isHead = this.isCollectible || this.limbType.includes('head');
            
            if (isHead) {
                // Heads use the new 'head' shadow convention (trapezoid)
                const diameter = (this.limbType === 'boss_head') ? 1.2 : 0.8;
                this.shadowId = this.shadowManager.addShadowCaster({
                    type: 'head',
                    object: this.mesh,
                    size: new THREE.Vector3(diameter, diameter, diameter),
                    offset: new THREE.Vector3(0, 0, 0)
                });
            } else {
                // Standard limbs use the box projection convention
                const width = 0.3, length = 0.3, height = 0.9;
                const offset = new THREE.Vector3(0, -0.3, 0);
                this.shadowId = this.shadowManager.addShadowCaster({
                    type: 'box',
                    object: this.mesh,
                    size: new THREE.Vector3(width, height, length),
                    offset: offset
                });
            }
        }
    }

    update(delta, playerPos) {
        // Update shadow projection each frame if we have one
        if (this.shadowManager && this.shadowId != null) {
            const visualScale = (this.mesh && this.mesh.scale) ? this.mesh.scale.x : 1.0;
            const isHead = this.isCollectible || this.limbType.includes('head');
            
            let size;
            if (isHead) {
                const diameter = ((this.limbType === 'boss_head') ? 1.2 : 0.8) * visualScale;
                size = new THREE.Vector3(diameter, diameter, diameter);
            } else {
                size = new THREE.Vector3(0.3 * visualScale, 0.9 * visualScale, 0.3 * visualScale);
            }

            this.shadowManager.updateCasterParams(this.shadowId, {
                visible: this.life > 0,
                size: size
            });
        }

        if (this.isCollected) {
            // "Juicy" Collection: Fly to player
            this.collectProgress += delta * 5.0;
            const target = playerPos ? playerPos.clone().add(new THREE.Vector3(0, 1, 0)) : new THREE.Vector3(0, 1, 0);
            this.mesh.position.lerp(target, this.collectProgress);
            this.mesh.scale.multiplyScalar(0.95);

            // Speed up the rotation as it gets collected
            this.mesh.rotation.y += 20 * delta;

            // Ensure shadow remains visible under collection until fully collected
            if (this.shadowManager && this.shadowId != null) {
                const baseWidth = 0.4;
                const baseLength = 1.0; // shrink while flying in
                const dx = this.mesh.position.x - (playerPos ? playerPos.x : 0);
                const dz = this.mesh.position.z - (playerPos ? playerPos.z : 0);
                const angleAway = Math.atan2(dx, dz) + Math.PI;

                // Use mesh scale to shrink shadow as it flies in; also clamp to small positive value
                const visualScale = (this.mesh && this.mesh.scale) ? this.mesh.scale.x : 1.0;
                const finalWidth = Math.max(0.001, baseWidth * visualScale);
                const finalLength = Math.max(0.001, baseLength * visualScale);

                this.shadowManager.updateShadow(this.shadowId, this.mesh.position, angleAway, finalWidth, finalLength, true);
            }

            return this.collectProgress < 1.0;
        }

        // Decrease lifetime for normal limbs and non-boss heads
        if (this.limbType !== 'boss_head') {
            this.life -= delta;
        }
        const lifeRatio = this.life / this.maxLife;

        // Expiration visual feedback for heads (legacy ring visuals)
        if (this.isCollectible) {
            if (this.shadowRing) {
                this.shadowRing.position.x = this.mesh.position.x;
                this.shadowRing.position.z = this.mesh.position.z;
            }
            if (this.shadowInner) {
                this.shadowInner.position.x = this.mesh.position.x;
                this.shadowInner.position.z = this.mesh.position.z;
            }

            // Lifetime indicators: inner circle shrinks, outer ring stays
            const lifePercent = Math.max(0, this.life / this.maxLife);
            if (this.shadowInner) this.shadowInner.scale.setScalar(lifePercent);

            // Blink when low on time (but boss heads never blink or expire)
            if (this.limbType !== 'boss_head' && this.life < 5.0) {
                const blinkSpeed = this.life < 2.0 ? 25 : 12;
                const opacity = (Math.sin(Date.now() * 0.001 * blinkSpeed) * 0.4 + 0.6);

                if (this.shadowRing) this.shadowRing.material.opacity = 0.8 * opacity;
                if (this.shadowInner) this.shadowInner.material.opacity = 0.4 * opacity;

                // Head itself pulses
                const pulse = 1.0 + Math.sin(Date.now() * 0.001 * blinkSpeed) * 0.15;
                this.mesh.scale.setScalar(pulse * Math.min(1.0, this.life * 2));
            }
        }

        // Physics integration
        const groundY = 0.12;

        // Apply gravity
        this.velocity.y -= 22 * delta;

        // Integrate linear motion
        this.mesh.position.add(this.velocity.clone().multiplyScalar(delta));

        // Integrate angular motion
        this.mesh.rotation.x += this.rotationVelocity.x * delta;
        this.mesh.rotation.y += this.rotationVelocity.y * delta;
        this.mesh.rotation.z += this.rotationVelocity.z * delta;

        // Ground contact, bounce and friction
        if (this.mesh.position.y <= groundY) {
            this.mesh.position.y = groundY;

            // Simple vertical bounce
            if (Math.abs(this.velocity.y) > 0.8) {
                this.velocity.y *= -0.3;
            } else {
                this.velocity.y = 0;
            }

            // Lateral friction and spin damping
            const friction = Math.max(0, 1.0 - delta * 3.5);
            this.velocity.x *= friction;
            this.velocity.z *= friction;
            this.rotationVelocity.multiplyScalar(friction);
        }

        // Immediate topple bias: when on the ground and nearly stopped we begin
        // easing the capsule toward a sideways (horizontal) pose without a delay.
        // Make topple generally faster and reduce variance between upright and near-flat cases.
        const linSpeedSq = this.velocity.lengthSq();
        const angSpeedSq = this.rotationVelocity.lengthSq();
        const isAtGround = this.mesh.position.y <= groundY + 0.005;
        const nearlyStill = linSpeedSq < TOPPLE_NEARLY_STILL_LIN_SQ && angSpeedSq < TOPPLE_NEARLY_STILL_ANG_SQ;

        // Only run topple logic when touching the ground
        if (isAtGround) {
            // Normalize angles helper
            const normAngle = (a) => {
                const twoPi = Math.PI * 2;
                return THREE.MathUtils.euclideanModulo(a + Math.PI, twoPi) - Math.PI;
            };

            const rx = normAngle(this.mesh.rotation.x);
            const rz = normAngle(this.mesh.rotation.z);

            const candidates = [
                { x:  Math.PI / 2, z: 0 },
                { x: -Math.PI / 2, z: 0 },
                { x: 0,            z:  Math.PI / 2 },
                { x: 0,            z: -Math.PI / 2 }
            ];

            // Find the nearest sideways target
            let best = candidates[0];
            let bestScore = Infinity;
            for (const c of candidates) {
                const dx = normAngle(c.x - rx);
                const dz = normAngle(c.z - rz);
                const score = dx * dx + dz * dz;
                if (score < bestScore) {
                    bestScore = score;
                    best = c;
                }
            }

            // Angle distance (0..PI/2). 0 -> already horizontal, PI/2 -> fully upright.
            const angleDist = Math.sqrt(bestScore);
            const normalized = Math.min(1, angleDist / (Math.PI / 2)); // 0..1

            // Easing behavior adjustments use top-level tuning constants:
            const easeFactor = 1 - normalized; // 1 -> flat, 0 -> upright
            const settleStrength = delta * (TOPPLE_BASE_SETTLE_STRENGTH + easeFactor * TOPPLE_EASE_FACTOR_MULT);

            // Lerp toward the best sideways orientation
            this.mesh.rotation.x = THREE.MathUtils.lerp(rx, best.x, settleStrength);
            this.mesh.rotation.z = THREE.MathUtils.lerp(rz, best.z, settleStrength);

            // If sufficiently upright, give a firmer initial nudge so topple doesn't drag
            if (normalized > 0.3 && nearlyStill) {
                // impulse scaled to normalized but with configurable multipliers
                const impulse = TOPPLE_UPRIGHT_IMPULSE_SCALE * normalized * delta * TOPPLE_UPRIGHT_IMPULSE_MULT;
                const targetDx = normAngle(best.x - rx);
                const targetDz = normAngle(best.z - rz);
                this.rotationVelocity.x += Math.sign(targetDx) * impulse;
                this.rotationVelocity.z += Math.sign(targetDz) * impulse;
            }

            // Apply damping scaled with how settled we are to avoid jitter
            const damping = Math.max(0, 1.0 - delta * (TOPPLE_DAMPING_BASE + normalized * TOPPLE_DAMPING_NORMALIZED_MULT));
            this.rotationVelocity.multiplyScalar(damping);
        }

        if (!this.isCollectible && this.life < 1.0) {
            this.mesh.scale.setScalar(Math.max(0.01, this.life));
        }

        return this.life > 0;
    }

    dispose() {
        this.scene.remove(this.mesh);
        if (this.shadowRing) {
            this.scene.remove(this.shadowRing);
            this.shadowRing.geometry.dispose();
            this.shadowRing.material.dispose();
        }
        if (this.shadowInner) {
            this.scene.remove(this.shadowInner);
            this.shadowInner.geometry.dispose();
            this.shadowInner.material.dispose();
        }

        // Remove instanced shadow entry if present
        if (this.shadowManager && this.shadowId != null) {
            this.shadowManager.removeShadowCaster(this.shadowId);
            this.shadowId = null;
        }
    }
}