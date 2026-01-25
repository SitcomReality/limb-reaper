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

        // Base lifetime config
        let baseLife = 5.0;
        let jitterAmount = 1.0;

        if (this.limbType === 'boss_head') {
            baseLife = Infinity;
        } else if (this.limbType === 'head' || (this.isCollectible && this.limbType !== 'limb')) {
            // Heads last 15s
            baseLife = 15.0;
        } else if (this.limbType === 'limb') {
            // Collectible limbs last 5s
            baseLife = 5.0;
            jitterAmount = 0.5;
        } else {
            // Debris
            baseLife = 5.0;
        }

        if (baseLife !== Infinity) {
            const lifeJitter = (Math.random() - 0.5) * jitterAmount;
            this.life = Math.max(0.1, baseLife + lifeJitter);
        } else {
            this.life = Infinity;
        }
        
        this.maxLife = this.life;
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
            // Heads blink at 5s, Limbs blink at 1s
            const isHead = (this.limbType === 'head' || this.limbType === 'boss_head');
            const blinkThreshold = isHead ? 5.0 : 1.0;

            if (this.limbType !== 'boss_head' && this.life < blinkThreshold) {
                const blinkSpeed = this.life < (blinkThreshold * 0.4) ? 25 : 12;
                const opacity = (Math.sin(Date.now() * 0.001 * blinkSpeed) * 0.4 + 0.6);

                if (this.shadowRing) this.shadowRing.material.opacity = 0.8 * opacity;
                if (this.shadowInner) this.shadowInner.material.opacity = 0.4 * opacity;

                // Mesh pulses
                const pulse = 1.0 + Math.sin(Date.now() * 0.001 * blinkSpeed) * 0.15;
                
                // For limbs, we want a more dramatic "popping out" feeling in the last second
                const scaleFade = isHead ? Math.min(1.0, this.life * 2) : Math.min(1.0, this.life * 4);
                this.mesh.scale.setScalar(pulse * scaleFade);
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
            this.mesh.scale.setScalar(Math.max(0.01, this.life));
        }

        return this.life > 0;
    }

    checkOverlap(playerPos, playerRadius) {
        // Simple radius check if it's airborne or vertical to save math
        // PhysicsLimb geometry is usually CapsuleGeometry(0.15, 0.6).
        // Cylinder height 0.6. Total extent 0.9. Radius 0.15.
        
        const limbRadius = 0.15;
        const capsuleCylinderLen = 0.6; 
        
        // 1. Get Limb position (center)
        const C = this.mesh.position;
        const P = new THREE.Vector2(playerPos.x, playerPos.z);
        const C2 = new THREE.Vector2(C.x, C.z);

        // Optimization: Quick bounding circle check first
        // Max extent is half length (0.45) + radius (0.15) = 0.6
        if (P.distanceToSquared(C2) > (0.6 + playerRadius) ** 2) {
            return false;
        }

        // 2. Get Limb Axis (Y is up in CapsuleGeometry)
        const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(this.mesh.quaternion);
        
        // Project axis to 2D (xz)
        const axis2D = new THREE.Vector2(axis.x, axis.z);
        const len2D = axis2D.length();
        
        // If standing perfectly straight up (or mostly so), treat as circle
        if (len2D < 0.1) {
            return P.distanceTo(C2) < (limbRadius + playerRadius);
        }
        
        // 3. Segment vs Point Distance
        // The segment represents the cylinder axis projected on ground
        // 3D Half-length is 0.3
        const halfLen = capsuleCylinderLen * 0.5;
        
        // Calculate start/end of cylinder axis in 3D, then project to 2D
        // (This handles tilting correctly)
        const start3 = C.clone().addScaledVector(axis, -halfLen);
        const end3 = C.clone().addScaledVector(axis, halfLen);
        
        const S = new THREE.Vector2(start3.x, start3.z);
        const E = new THREE.Vector2(end3.x, end3.z);
        
        const SE = new THREE.Vector2().subVectors(E, S);
        const SP = new THREE.Vector2().subVectors(P, S);
        
        // Project P onto line segment SE
        const t = SP.dot(SE) / SE.lengthSq();
        const tClamped = Math.max(0, Math.min(1, t));
        
        const closest = S.clone().addScaledVector(SE, tClamped);
        const dist = P.distanceTo(closest);
        
        return dist < (limbRadius + playerRadius);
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