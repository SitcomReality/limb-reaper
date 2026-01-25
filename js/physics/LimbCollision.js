import * as THREE from 'three';

/**
 * Robust capsule segment vs point (player footprint) overlap test.
 * Used for picking up limbs/heads.
 */
export function checkLimbOverlap(limb, playerPos, playerRadius) {
    const limbRadius = 0.15;
    const capsuleCylinderLen = 0.6; 
    
    // 1. Get Limb position (center)
    const C = limb.mesh.position;
    const P = new THREE.Vector2(playerPos.x, playerPos.z);
    const C2 = new THREE.Vector2(C.x, C.z);

    // Optimization: Quick bounding circle check first
    // Max extent is half length (0.45) + radius (0.15) = 0.6
    if (P.distanceToSquared(C2) > (0.6 + playerRadius) ** 2) {
        return false;
    }

    // 2. Get Limb Axis (Y is up in CapsuleGeometry)
    const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(limb.mesh.quaternion);
    
    // Project axis to 2D (xz)
    const axis2D = new THREE.Vector2(axis.x, axis.z);
    const len2D = axis2D.length();
    
    // If standing perfectly straight up (or mostly so), treat as circle
    if (len2D < 0.1) {
        return P.distanceTo(C2) < (limbRadius + playerRadius);
    }
    
    // 3. Segment vs Point Distance
    // The segment represents the cylinder axis projected on ground
    const halfLen = capsuleCylinderLen * 0.5;
    
    // Calculate start/end of cylinder axis in 3D, then project to 2D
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