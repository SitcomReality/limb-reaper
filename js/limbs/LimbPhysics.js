import * as THREE from 'three';
import { TOPPLE_PARAMS, LIMB_DIMENSIONS, PHYSICS_PARAMS } from './LimbConstants.js';

/**
 * Handles the physics simulation of a limb, including gravity, 
 * ground collision, and the "topple" logic to settle horizontally.
 */
export function updateLimbPhysics(limb, delta) {
    // Apply gravity
    limb.velocity.y -= PHYSICS_PARAMS.GRAVITY * delta;

    // Integrate linear motion
    limb.mesh.position.add(limb.velocity.clone().multiplyScalar(delta));

    // Integrate angular motion
    limb.mesh.rotation.x += limb.rotationVelocity.x * delta;
    limb.mesh.rotation.y += limb.rotationVelocity.y * delta;
    limb.mesh.rotation.z += limb.rotationVelocity.z * delta;

    // Ground contact
    if (limb.mesh.position.y <= LIMB_DIMENSIONS.GROUND_Y) {
        limb.mesh.position.y = LIMB_DIMENSIONS.GROUND_Y;

        // Bounce
        if (Math.abs(limb.velocity.y) > PHYSICS_PARAMS.BOUNCE_THRESHOLD) {
            limb.velocity.y *= PHYSICS_PARAMS.BOUNCE_MULT;
        } else {
            limb.velocity.y = 0;
        }

        // Friction
        const friction = Math.max(0, 1.0 - delta * PHYSICS_PARAMS.FRICTION_MULT);
        limb.velocity.x *= friction;
        limb.velocity.z *= friction;
        limb.rotationVelocity.multiplyScalar(friction);
    }

    handleTopple(limb, delta);
}

function handleTopple(limb, delta) {
    const isAtGround = limb.mesh.position.y <= LIMB_DIMENSIONS.GROUND_Y + 0.005;
    if (!isAtGround) return;

    const linSpeedSq = limb.velocity.lengthSq();
    const angSpeedSq = limb.rotationVelocity.lengthSq();
    const nearlyStill = linSpeedSq < TOPPLE_PARAMS.NEARLY_STILL_LIN_SQ && 
                        angSpeedSq < TOPPLE_PARAMS.NEARLY_STILL_ANG_SQ;

    // Compute limb's "up" axis
    const upLocal = new THREE.Vector3(0, 1, 0);
    const upWorld = upLocal.clone().applyQuaternion(limb.mesh.quaternion);
    const targetUp = new THREE.Vector3(upWorld.x, 0, upWorld.z);
    const len = targetUp.length();

    if (len > 1e-3) {
        targetUp.divideScalar(len);
        const dot = THREE.MathUtils.clamp(upWorld.dot(targetUp), -1, 1);
        const angle = Math.acos(dot);

        if (angle > 1e-3) {
            const axis = new THREE.Vector3().crossVectors(upWorld, targetUp).normalize();
            const rotQuat = new THREE.Quaternion().setFromAxisAngle(axis, angle);
            const targetQuat = rotQuat.multiply(limb.mesh.quaternion.clone());

            const normalized = Math.min(1, angle / (Math.PI / 2));
            const easeFactor = 1 - normalized;
            const settleStrength = delta * (TOPPLE_PARAMS.BASE_SETTLE_STRENGTH + easeFactor * TOPPLE_PARAMS.EASE_FACTOR_MULT);

            limb.mesh.quaternion.slerp(targetQuat, THREE.MathUtils.clamp(settleStrength, 0, 1));

            if (normalized > 0.3 && nearlyStill) {
                const impulse = TOPPLE_PARAMS.UPRIGHT_IMPULSE_SCALE * normalized * delta * TOPPLE_PARAMS.UPRIGHT_IMPULSE_MULT;
                limb.rotationVelocity.add(axis.multiplyScalar(impulse));
            }

            const damping = Math.max(0, 1.0 - delta * (TOPPLE_PARAMS.DAMPING_BASE + normalized * TOPPLE_PARAMS.DAMPING_NORMALIZED_MULT));
            limb.rotationVelocity.multiplyScalar(damping);
            limb.rotationVelocity.y *= 0.4;
        } else {
            limb.rotationVelocity.multiplyScalar(1.0 - delta * (TOPPLE_PARAMS.DAMPING_BASE + TOPPLE_PARAMS.DAMPING_NORMALIZED_MULT));
            limb.rotationVelocity.y *= 0.2;
        }
    } else {
        limb.rotationVelocity.multiplyScalar(1.0 - delta * (TOPPLE_PARAMS.DAMPING_BASE + TOPPLE_PARAMS.DAMPING_NORMALIZED_MULT));
        limb.rotationVelocity.y *= 0.2;
    }
}

/**
 * Robust segment-based collision for accurate pickup
 */
export function checkLimbOverlap(limb, playerPos, playerRadius) {
    const C = limb.mesh.position;
    const P = new THREE.Vector2(playerPos.x, playerPos.z);
    const C2 = new THREE.Vector2(C.x, C.z);

    if (P.distanceToSquared(C2) > (0.6 + playerRadius) ** 2) return false;

    const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(limb.mesh.quaternion);
    const axis2D = new THREE.Vector2(axis.x, axis.z);
    if (axis2D.length() < 0.1) {
        return P.distanceTo(C2) < (LIMB_DIMENSIONS.RADIUS + playerRadius);
    }

    const halfLen = LIMB_DIMENSIONS.CAPSULE_CYLINDER_LEN * 0.5;
    const start3 = C.clone().addScaledVector(axis, -halfLen);
    const end3 = C.clone().addScaledVector(axis, halfLen);
    const S = new THREE.Vector2(start3.x, start3.z);
    const E = new THREE.Vector2(end3.x, end3.z);
    
    const SE = new THREE.Vector2().subVectors(E, S);
    const SP = new THREE.Vector2().subVectors(P, S);
    const t = THREE.MathUtils.clamp(SP.dot(SE) / SE.lengthSq(), 0, 1);
    const closest = S.clone().addScaledVector(SE, t);
    
    return P.distanceTo(closest) < (LIMB_DIMENSIONS.RADIUS + playerRadius);
}