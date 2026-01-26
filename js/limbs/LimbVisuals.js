import * as THREE from 'three';

/**
 * Handles creation and updating of limb-specific visual components 
 * like shadows, rings, and effects.
 */
export function createShadowIndicators(limb, scene, color) {
    const ringGeo = new THREE.RingGeometry(0.4, 0.5, 16);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide
    });
    const shadowRing = new THREE.Mesh(ringGeo, ringMat);
    shadowRing.position.y = 0.02;
    scene.add(shadowRing);

    const innerGeo = new THREE.CircleGeometry(0.4, 16);
    innerGeo.rotateX(-Math.PI / 2);
    const innerMat = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide
    });
    const shadowInner = new THREE.Mesh(innerGeo, innerMat);
    shadowInner.position.y = 0.01;
    scene.add(shadowInner);

    return { shadowRing, shadowInner };
}

export function updateLimbCollectionVisuals(limb, delta, playerPos) {
    limb.collectProgress += delta * 5.0;
    const target = playerPos ? playerPos.clone().add(new THREE.Vector3(0, 1, 0)) : new THREE.Vector3(0, 1, 0);
    limb.mesh.position.lerp(target, limb.collectProgress);
    limb.mesh.scale.multiplyScalar(0.95);
    limb.mesh.rotation.y += 20 * delta;

    if (limb.shadowManager && limb.shadowId != null) {
        limb.shadowManager.updateCasterParams(limb.shadowId, { visible: true });
    }
}

export function updateLimbLifeVisuals(limb) {
    if (!limb.isCollectible) return;

    if (limb.shadowRing) {
        limb.shadowRing.position.x = limb.mesh.position.x;
        limb.shadowRing.position.z = limb.mesh.position.z;

        // Orient and scale elliptical highlight to match limb footprint
        const upVector = new THREE.Vector3(0, 1, 0).applyQuaternion(limb.mesh.quaternion);
        const horizontalProj = new THREE.Vector2(upVector.x, upVector.z);
        const horizontalLen = horizontalProj.length();
        
        if (horizontalLen > 0.1) {
            const angle = Math.atan2(horizontalProj.x, horizontalProj.y);
            limb.shadowRing.rotation.y = angle;
            if (limb.shadowInner) limb.shadowInner.rotation.y = angle;
            
            // Stretch based on horizontal projection. 
            // Capsule total length is ~0.9. Base ring radius is 0.5.
            const stretch = 1.0 + horizontalLen * 0.85; 
            limb.shadowRing.scale.set(1, 1, stretch);
        } else {
            limb.shadowRing.rotation.y = 0;
            limb.shadowRing.scale.set(1, 1, 1);
        }
    }
    if (limb.shadowInner) {
        limb.shadowInner.position.x = limb.mesh.position.x;
        limb.shadowInner.position.z = limb.mesh.position.z;
        
        const lifeScale = Math.max(0, limb.life / limb.maxLife);
        if (limb.shadowRing) {
            limb.shadowInner.rotation.y = limb.shadowRing.rotation.y;
            limb.shadowInner.scale.copy(limb.shadowRing.scale).multiplyScalar(lifeScale);
        } else {
            limb.shadowInner.scale.setScalar(lifeScale);
        }
    }

    const isHead = (limb.limbType === 'head' || limb.limbType === 'boss_head');
    const blinkThreshold = isHead ? 5.0 : 1.0;

    if (limb.limbType !== 'boss_head' && limb.life < blinkThreshold) {
        const blinkSpeed = limb.life < (blinkThreshold * 0.4) ? 25 : 12;
        const opacity = (Math.sin(Date.now() * 0.001 * blinkSpeed) * 0.4 + 0.6);

        if (limb.shadowRing) limb.shadowRing.material.opacity = 0.8 * opacity;
        if (limb.shadowInner) limb.shadowInner.material.opacity = 0.4 * opacity;

        const pulse = 1.0 + Math.sin(Date.now() * 0.001 * blinkSpeed) * 0.15;
        const scaleFade = isHead ? Math.min(1.0, limb.life * 2) : Math.min(1.0, limb.life * 4);
        limb.mesh.scale.setScalar(pulse * scaleFade);
    }
}