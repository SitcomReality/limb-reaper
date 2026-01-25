import * as THREE from 'three';

// Topple / settling tuning constants (easy to tweak)
const TOPPLE_BASE_SETTLE_STRENGTH = 3;   // base per-frame lerp multiplier
const TOPPLE_EASE_FACTOR_MULT = 0.6;       // additional strength scaled by easeFactor
const TOPPLE_UPRIGHT_IMPULSE_SCALE = 1.5;  // scale applied to upright impulse
const TOPPLE_UPRIGHT_IMPULSE_MULT = 12;    // further multiplier for impulse calculation
const TOPPLE_NEARLY_STILL_LIN_SQ = 1;   // threshold for linear speed^2 considered nearly still
const TOPPLE_NEARLY_STILL_ANG_SQ = 3;   // threshold for angular speed^2 considered nearly still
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
                // Standard limbs use the limb projection convention
                const width = 0.3, length = 0.3, height = 0.9;
                const offset = new THREE.Vector3(0, -0.3, 0);
                this.shadowId = this.shadowManager.addShadowCaster({
                    type: 'limb',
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

        // Immediate topple bias: when on the ground we guide the capsule's long axis
        // toward a horizontal orientation using the shortest possible rotation instead
        // of snapping to a small set of angle "candidates". This avoids weird twisting.
        const linSpeedSq = this.velocity.lengthSq();
        const angSpeedSq = this.rotationVelocity.lengthSq();
        const isAtGround = this.mesh.position.y <= groundY + 0.005;
        const nearlyStill = linSpeedSq < TOPPLE_NEARLY_STILL_LIN_SQ && angSpeedSq < TOPPLE_NEARLY_STILL_ANG_SQ;

        if (isAtGround) {
            // Compute the limb's "up" axis in world space (capsule length axis).
            const upLocal = new THREE.Vector3(0, 1, 0);
            const upWorld = upLocal.clone().applyQuaternion(this.mesh.quaternion);

            // Target up vector is the projection of current up onto the ground plane.
            const targetUp = new THREE.Vector3(upWorld.x, 0, upWorld.z);
            const len = targetUp.length();

            if (len > 1e-3) {
                targetUp.divideScalar(len);

                // Shortest rotation from current up to targetUp.
                const dot = THREE.MathUtils.clamp(upWorld.dot(targetUp), -1, 1);
                const angle = Math.acos(dot);

                if (angle > 1e-3) {
                    const axis = new THREE.Vector3().crossVectors(upWorld, targetUp).normalize();
                    const rotQuat = new THREE.Quaternion().setFromAxisAngle(axis, angle);

                    const currentQuat = this.mesh.quaternion.clone();
                    const targetQuat = rotQuat.multiply(currentQuat);

                    // Easing strength based on how upright we are: more upright = stronger pull.
                    const normalized = Math.min(1, angle / (Math.PI / 2)); // 0..1
                    const easeFactor = 1 - normalized;
                    const settleStrength = delta * (TOPPLE_BASE_SETTLE_STRENGTH + easeFactor * TOPPLE_EASE_FACTOR_MULT);

                    this.mesh.quaternion.slerp(targetQuat, THREE.MathUtils.clamp(settleStrength, 0, 1));

                    // If quite upright and almost still, add a one‑off nudge to help it commit to falling.
                    if (normalized > 0.3 && nearlyStill) {
                        const impulse = TOPPLE_UPRIGHT_IMPULSE_SCALE * normalized * delta * TOPPLE_UPRIGHT_IMPULSE_MULT;
                        // Push rotation velocity around the axis perpendicular to up/targetUp, not around the limb's own axis.
                        this.rotationVelocity.add(axis.multiplyScalar(impulse));
                    }

                    // Dampen rotation more as we get closer to horizontal to kill jitter
                    const damping = Math.max(0, 1.0 - delta * (TOPPLE_DAMPING_BASE + normalized * TOPPLE_DAMPING_NORMALIZED_MULT));
                    this.rotationVelocity.multiplyScalar(damping);

                    // Reduce spin around the limb's long axis specifically to avoid unnecessary twisting.
                    this.rotationVelocity.y *= 0.4;
                } else {
                    // Already basically horizontal: strongly damp residual spin.
                    this.rotationVelocity.multiplyScalar(1.0 - delta * (TOPPLE_DAMPING_BASE + TOPPLE_DAMPING_NORMALIZED_MULT));
                    this.rotationVelocity.y *= 0.2;
                }
            } else {
                // If targetUp is degenerate (already flat), just heavily damp remaining rotation.
                this.rotationVelocity.multiplyScalar(1.0 - delta * (TOPPLE_DAMPING_BASE + TOPPLE_DAMPING_NORMALIZED_MULT));
                this.rotationVelocity.y *= 0.2;
            }
        }

        if (!this.isCollectible && this.life < 1.0) {
            // Shrink visual scale based on remaining life
            const newScale = Math.max(0.01, this.life);
            this.mesh.scale.setScalar(newScale);

            // If we have a limb shadow, nudge the shadow's position and size to stay under the shrinking mesh.
            if (this.shadowManager && this.shadowId != null) {
                // Base dimensions used when creating limb shadows in constructor
                const BASE_WIDTH = 0.3;
                const BASE_LENGTH = 0.9;

                // Visual scale of mesh (assume uniform scaling)
                const visualScale = newScale;

                // Compute final width/length clamped to avoid degenerate values
                const finalWidth = Math.max(0.001, BASE_WIDTH * visualScale);
                const finalLength = Math.max(0.001, BASE_LENGTH * visualScale);

                // Use the mesh's world position for the shadow origin
                const worldPos = new THREE.Vector3();
                this.mesh.updateMatrixWorld();
                this.mesh.getWorldPosition(worldPos);

                // Shadow angle should follow the mesh rotation around Y so the elongated shadow aligns
                const angle = (this.mesh.rotation && typeof this.mesh.rotation.y === 'number') ? this.mesh.rotation.y : 0;

                // Update the shadow to match the shrinking mesh and remain visually attached.
                // We pass 'angle' so ShadowManager can orient the flat proxy if desired.
                // Keep the shadow visible while the mesh still has life.
                this.shadowManager.updateShadow(this.shadowId, worldPos, angle, finalWidth, finalLength, true);
            }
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