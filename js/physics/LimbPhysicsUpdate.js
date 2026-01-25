import * as THREE from 'three';
import * as CONST from './LimbConstants.js';

const GROUND_Y = 0.12;

/**
 * Handles the "immediate topple" bias for limbs on the ground.
 * Guides the capsule's long axis toward a horizontal orientation using the shortest rotation.
 */
export function applyToppleLogic(limb, delta) {
    const linSpeedSq = limb.velocity.lengthSq();
    const angSpeedSq = limb.rotationVelocity.lengthSq();
    const isAtGround = limb.mesh.position.y <= GROUND_Y + 0.005;
    const nearlyStill = linSpeedSq < CONST.TOPPLE_NEARLY_STILL_LIN_SQ && angSpeedSq < CONST.TOPPLE_NEARLY_STILL_ANG_SQ;

    if (!isAtGround) return;

    // Compute the limb's "up" axis in world space (capsule length axis).
    const upLocal = new THREE.Vector3(0, 1, 0);
    const upWorld = upLocal.clone().applyQuaternion(limb.mesh.quaternion);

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

            const currentQuat = limb.mesh.quaternion.clone();
            const targetQuat = rotQuat.multiply(currentQuat);

            // Easing strength based on how upright we are: more upright = stronger pull.
            const normalized = Math.min(1, angle / (Math.PI / 2)); // 0..1
            const easeFactor = 1 - normalized;
            const settleStrength = delta * (CONST.TOPPLE_BASE_SETTLE_STRENGTH + easeFactor * CONST.TOPPLE_EASE_FACTOR_MULT);

            limb.mesh.quaternion.slerp(targetQuat, THREE.MathUtils.clamp(settleStrength, 0, 1));

            // If quite upright and almost still, add a nudge to help it commit to falling.
            if (normalized > 0.3 && nearlyStill) {
                const impulse = CONST.TOPPLE_UPRIGHT_IMPULSE_SCALE * normalized * delta * CONST.TOPPLE_UPRIGHT_IMPULSE_MULT;
                limb.rotationVelocity.add(axis.multiplyScalar(impulse));
            }

            // Dampen rotation more as we get closer to horizontal
            const damping = Math.max(0, 1.0 - delta * (CONST.TOPPLE_DAMPING_BASE + normalized * CONST.TOPPLE_DAMPING_NORMALIZED_MULT));
            limb.rotationVelocity.multiplyScalar(damping);

            // Reduce spin around the limb's long axis specifically.
            limb.rotationVelocity.y *= 0.4;
        } else {
            // Horizontal damping
            limb.rotationVelocity.multiplyScalar(1.0 - delta * (CONST.TOPPLE_DAMPING_BASE + CONST.TOPPLE_DAMPING_NORMALIZED_MULT));
            limb.rotationVelocity.y *= 0.2;
        }
    } else {
        limb.rotationVelocity.multiplyScalar(1.0 - delta * (CONST.TOPPLE_DAMPING_BASE + CONST.TOPPLE_DAMPING_NORMALIZED_MULT));
        limb.rotationVelocity.y *= 0.2;
    }
}