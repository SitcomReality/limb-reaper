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
        const visualScale = limb.mesh.scale.x;
        const dx = limb.mesh.position.x - (playerPos ? playerPos.x : 0);
        const dz = limb.mesh.position.z - (playerPos ? playerPos.z : 0);
        const angleAway = Math.atan2(dx, dz) + Math.PI;
        
        limb.shadowManager.updateShadow(limb.shadowId, limb.mesh.position, angleAway, 0.4 * visualScale, 1.0 * visualScale, true);
    }
}

export function updateLimbLifeVisuals(limb) {
    if (!limb.isCollectible) return;

    if (limb.shadowRing) {
        limb.shadowRing.position.x = limb.mesh.position.x;
        limb.shadowRing.position.z = limb.mesh.position.z;
    }
    if (limb.shadowInner) {
        limb.shadowInner.position.x = limb.mesh.position.x;
        limb.shadowInner.position.z = limb.mesh.position.z;
        limb.shadowInner.scale.setScalar(Math.max(0, limb.life / limb.maxLife));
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