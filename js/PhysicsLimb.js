import * as THREE from 'three';
import {
    TOPPLE_BASE_SETTLE_STRENGTH,
    TOPPLE_EASE_FACTOR_MULT,
    TOPPLE_UPRIGHT_IMPULSE_SCALE,
    TOPPLE_UPRIGHT_IMPULSE_MULT,
    TOPPLE_NEARLY_STILL_LIN_SQ,
    TOPPLE_NEARLY_STILL_ANG_SQ,
    TOPPLE_DAMPING_BASE,
    TOPPLE_DAMPING_NORMALIZED_MULT,
    LIMB_RADIUS,
    CAPSULE_CYLINDER_LEN,
    CAPSULE_HALF_LEN,
    GROUND_Y,
    GRAVITY,
    FRICTION_STRENGTH,
    UP_LOCAL
} from './physics/PhysicsLimbConstants.js';
import {
    initLimbShadow,
    updateLimbShadowSize,
    removeLimbShadow
} from './physics/PhysicsLimbShadowUtils.js';

/**
 * PhysicsLimb now delegates constants and shadow handling to helper modules,
 * but preserves its public API and behavior (including distinct head vs limb shadows).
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
        this.scene.add(this.mesh);

        // Optional simple ground indicators (unchanged)
        this._initPickupVisuals();

        this.velocity = force.clone();
        this.rotationVelocity = new THREE.Vector3(
            Math.random() * 10,
            Math.random() * 10,
            Math.random() * 10
        );

        this.toppleAccum = 0;

        this._initLifetime();

        this.isCollected = false;
        this.collectProgress = 0;

        // ShadowManager integration (delegated to helper)
        this.shadowManager = shadowManager || null;
        this.shadowId = initLimbShadow(this.shadowManager, this.mesh, this.limbType, this.isCollectible);
    }

    // --- Initialization helpers ---

    _initPickupVisuals() {
        if (!this.isCollectible) return;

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
        this.shadowRing.position.y = 0.02;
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

    _initLifetime() {
        let baseLife = 5.0;
        let jitterAmount = 1.0;

        if (this.limbType === 'boss_head') {
            baseLife = Infinity;
        } else if (this.limbType === 'head' || (this.isCollectible && this.limbType !== 'limb')) {
            baseLife = 15.0; // Heads last 15s
        } else if (this.limbType === 'limb') {
            baseLife = 5.0;  // Collectible limbs last 5s
            jitterAmount = 0.5;
        } else {
            baseLife = 5.0;  // Debris
        }

        if (baseLife !== Infinity) {
            const lifeJitter = (Math.random() - 0.5) * jitterAmount;
            this.life = Math.max(0.1, baseLife + lifeJitter);
        } else {
            this.life = Infinity;
        }

        this.maxLife = this.life;
    }

    // --- Public update ---

    update(delta, playerPos) {
        // Maintain limb/head shadow size/visibility while on ground/falling
        updateLimbShadowSize(this.shadowManager, this.shadowId, this.mesh, this.limbType, this.life);

        if (this.isCollected) {
            return this._updateCollected(delta, playerPos);
        }

        // Lifetime tick for everything except boss heads
        if (this.limbType !== 'boss_head') {
            this.life -= delta;
        }

        // Update ground pickup visuals (ring/circle, blinking, scaling)
        this._updatePickupVisuals();

        // Physics integration (position + rotation + ground interaction)
        this._integratePhysics(delta);

        // Topple / settling behavior
        this._applyTopple(delta);

        // Fade out non-collectible debris near the end of life
        if (!this.isCollectible && this.life < 1.0) {
            this.mesh.scale.setScalar(Math.max(0.01, this.life));
        }

        return this.life > 0;
    }

    // --- Collected behavior ---

    _updateCollected(delta, playerPos) {
        this.collectProgress += delta * 5.0;
        const target = playerPos
            ? playerPos.clone().add(new THREE.Vector3(0, 1, 0))
            : new THREE.Vector3(0, 1, 0);

        this.mesh.position.lerp(target, this.collectProgress);
        this.mesh.scale.multiplyScalar(0.95);
        this.mesh.rotation.y += 20 * delta;

        // Keep shadow under flying collectible, shrinking over time
        if (this.shadowManager && this.shadowId != null) {
            const baseWidth = 0.4;
            const baseLength = 1.0;
            const dx = this.mesh.position.x - (playerPos ? playerPos.x : 0);
            const dz = this.mesh.position.z - (playerPos ? playerPos.z : 0);
            const angleAway = Math.atan2(dx, dz) + Math.PI;

            const visualScale = this.mesh.scale ? this.mesh.scale.x : 1.0;
            const finalWidth = Math.max(0.001, baseWidth * visualScale);
            const finalLength = Math.max(0.001, baseLength * visualScale);

            this.shadowManager.updateShadow(
                this.shadowId,
                this.mesh.position,
                angleAway,
                finalWidth,
                finalLength,
                true
            );
        }

        return this.collectProgress < 1.0;
    }

    // --- Pickup visuals (rings) ---

    _updatePickupVisuals() {
        if (!this.isCollectible) return;

        if (this.shadowRing) {
            this.shadowRing.position.x = this.mesh.position.x;
            this.shadowRing.position.z = this.mesh.position.z;
        }
        if (this.shadowInner) {
            this.shadowInner.position.x = this.mesh.position.x;
            this.shadowInner.position.z = this.mesh.position.z;
        }

        const lifePercent = Math.max(0, this.life / this.maxLife);
        if (this.shadowInner) this.shadowInner.scale.setScalar(lifePercent);

        const isHead = (this.limbType === 'head' || this.limbType === 'boss_head');
        const blinkThreshold = isHead ? 5.0 : 1.0;

        if (this.limbType !== 'boss_head' && this.life < blinkThreshold) {
            const blinkSpeed = this.life < (blinkThreshold * 0.4) ? 25 : 12;
            const t = Date.now() * 0.001 * blinkSpeed;
            const osc = Math.sin(t);
            const opacity = (osc * 0.4 + 0.6);

            if (this.shadowRing) this.shadowRing.material.opacity = 0.8 * opacity;
            if (this.shadowInner) this.shadowInner.material.opacity = 0.4 * opacity;

            const pulse = 1.0 + osc * 0.15;
            const scaleFade = isHead ? Math.min(1.0, this.life * 2) : Math.min(1.0, this.life * 4);
            this.mesh.scale.setScalar(pulse * scaleFade);
        }
    }

    // --- Physics integration ---

    _integratePhysics(delta) {
        // Gravity
        this.velocity.y -= GRAVITY * delta;

        // Linear motion
        this.mesh.position.add(this.velocity.clone().multiplyScalar(delta));

        // Angular motion
        this.mesh.rotation.x += this.rotationVelocity.x * delta;
        this.mesh.rotation.y += this.rotationVelocity.y * delta;
        this.mesh.rotation.z += this.rotationVelocity.z * delta;

        // Ground collision, bounce, friction
        if (this.mesh.position.y <= GROUND_Y) {
            this.mesh.position.y = GROUND_Y;

            if (Math.abs(this.velocity.y) > 0.8) {
                this.velocity.y *= -0.3;
            } else {
                this.velocity.y = 0;
            }

            const friction = Math.max(0, 1.0 - delta * FRICTION_STRENGTH);
            this.velocity.x *= friction;
            this.velocity.z *= friction;
            this.rotationVelocity.multiplyScalar(friction);
        }
    }

    // --- Topple / settling behavior ---

    _applyTopple(delta) {
        const linSpeedSq = this.velocity.lengthSq();
        const angSpeedSq = this.rotationVelocity.lengthSq();
        const isAtGround = this.mesh.position.y <= GROUND_Y + 0.005;
        const nearlyStill =
            linSpeedSq < TOPPLE_NEARLY_STILL_LIN_SQ &&
            angSpeedSq < TOPPLE_NEARLY_STILL_ANG_SQ;

        if (!isAtGround) return;

        // Limb's up axis in world space (capsule length axis)
        const upWorld = UP_LOCAL.clone().applyQuaternion(this.mesh.quaternion);

        // Target up vector projected onto ground plane
        const targetUp = new THREE.Vector3(upWorld.x, 0, upWorld.z);
        const len = targetUp.length();

        if (len <= 1e-3) {
            // Already flat: heavy damping of residual spin
            this._dampSpin(delta, 1.0);
            return;
        }

        targetUp.divideScalar(len);

        // Shortest rotation from current up to targetUp
        const dot = THREE.MathUtils.clamp(upWorld.dot(targetUp), -1, 1);
        const angle = Math.acos(dot);

        if (angle <= 1e-3) {
            this._dampSpin(delta, 1.0);
            return;
        }

        const axis = new THREE.Vector3().crossVectors(upWorld, targetUp).normalize();
        const rotQuat = new THREE.Quaternion().setFromAxisAngle(axis, angle);

        const currentQuat = this.mesh.quaternion.clone();
        const targetQuat = rotQuat.multiply(currentQuat);

        const normalized = Math.min(1, angle / (Math.PI / 2)); // 0..1
        const easeFactor = 1 - normalized;
        const settleStrength = delta * (TOPPLE_BASE_SETTLE_STRENGTH + easeFactor * TOPPLE_EASE_FACTOR_MULT);

        this.mesh.quaternion.slerp(targetQuat, THREE.MathUtils.clamp(settleStrength, 0, 1));

        if (normalized > 0.3 && nearlyStill) {
            const impulse = TOPPLE_UPRIGHT_IMPULSE_SCALE * normalized * delta * TOPPLE_UPRIGHT_IMPULSE_MULT;
            this.rotationVelocity.add(axis.multiplyScalar(impulse));
        }

        const damping = Math.max(
            0,
            1.0 - delta * (TOPPLE_DAMPING_BASE + normalized * TOPPLE_DAMPING_NORMALIZED_MULT)
        );
        this.rotationVelocity.multiplyScalar(damping);

        // Reduce twist around the limb's long axis
        this.rotationVelocity.y *= 0.4;
    }

    _dampSpin(delta, multiplier) {
        this.rotationVelocity.multiplyScalar(
            1.0 - delta * (TOPPLE_DAMPING_BASE + TOPPLE_DAMPING_NORMALIZED_MULT * multiplier)
        );
        this.rotationVelocity.y *= 0.2;
    }

    // --- Collision / pickup test ---

    checkOverlap(playerPos, playerRadius) {
        const C = this.mesh.position;
        const P = new THREE.Vector2(playerPos.x, playerPos.z);
        const C2 = new THREE.Vector2(C.x, C.z);

        // Quick bounding circle test
        const maxExtent = 0.6; // half length(0.45) + radius(0.15)
        if (P.distanceToSquared(C2) > (maxExtent + playerRadius) ** 2) {
            return false;
        }

        // Limb axis in 3D, then projected to XZ
        const axis = UP_LOCAL.clone().applyQuaternion(this.mesh.quaternion);
        const axis2D = new THREE.Vector2(axis.x, axis.z);
        const len2D = axis2D.length();

        // If nearly vertical, treat as circle
        if (len2D < 0.1) {
            return P.distanceTo(C2) < (LIMB_RADIUS + playerRadius);
        }

        // Segment representing cylinder axis projected to ground
        const start3 = C.clone().addScaledVector(axis, -CAPSULE_HALF_LEN);
        const end3 = C.clone().addScaledVector(axis, CAPSULE_HALF_LEN);

        const S = new THREE.Vector2(start3.x, start3.z);
        const E = new THREE.Vector2(end3.x, end3.z);

        const SE = new THREE.Vector2().subVectors(E, S);
        const SP = new THREE.Vector2().subVectors(P, S);

        const t = SP.dot(SE) / SE.lengthSq();
        const tClamped = Math.max(0, Math.min(1, t));

        const closest = S.clone().addScaledVector(SE, tClamped);
        const dist = P.distanceTo(closest);

        return dist < (LIMB_RADIUS + playerRadius);
    }

    // --- Cleanup ---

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

        removeLimbShadow(this.shadowManager, this.shadowId);
        this.shadowId = null;
    }
}