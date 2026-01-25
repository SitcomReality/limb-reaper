import * as THREE from 'three';

/**
 * Initialize a shadow caster for this limb/head.
 * Preserves existing behavior:
 * - Heads use type 'head' and a trapezoidal shadow.
 * - Limbs use type 'limb' and a box-based projected shadow.
 */
export function initLimbShadow(shadowManager, mesh, limbType, isCollectible) {
    if (!shadowManager) return null;

    const isHead = isCollectible || limbType.includes('head');

    if (isHead) {
        const diameter = (limbType === 'boss_head') ? 1.2 : 0.8;
        return shadowManager.addShadowCaster({
            type: 'head',
            object: mesh,
            size: new THREE.Vector3(diameter, diameter, diameter),
            offset: new THREE.Vector3(0, 0, 0)
        });
    } else {
        const width = 0.3;
        const length = 0.3;
        const height = 0.9;
        const offset = new THREE.Vector3(0, -0.3, 0);
        return shadowManager.addShadowCaster({
            type: 'limb',
            object: mesh,
            size: new THREE.Vector3(width, height, length),
            offset: offset
        });
    }
}

/**
 * Per-frame size/visibility maintenance for limb/head shadows while idle/falling.
 * Mirrors previous update() logic that called updateCasterParams with a scaled size.
 */
export function updateLimbShadowSize(shadowManager, shadowId, mesh, limbType, life) {
    if (!shadowManager || shadowId == null || !mesh) return;

    const visualScale = mesh.scale ? mesh.scale.x : 1.0;
    const isHead = limbType.includes('head');

    let size;
    if (isHead) {
        const diameter = ((limbType === 'boss_head') ? 1.2 : 0.8) * visualScale;
        size = new THREE.Vector3(diameter, diameter, diameter);
    } else {
        size = new THREE.Vector3(0.3 * visualScale, 0.9 * visualScale, 0.3 * visualScale);
    }

    shadowManager.updateCasterParams(shadowId, {
        visible: life > 0,
        size
    });
}

/**
 * Remove the shadow caster when the limb is disposed.
 */
export function removeLimbShadow(shadowManager, shadowId) {
    if (!shadowManager || shadowId == null) return;
    shadowManager.removeShadowCaster(shadowId);
}