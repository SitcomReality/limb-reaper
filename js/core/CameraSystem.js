import * as THREE from 'three';

/**
 * CameraSystem
 * Manages the orbiting and zooming behavior of the game camera.
 * Follows a target (player) with configurable azimuth and distance.
 */
export class CameraSystem {
    constructor(camera) {
        this.camera = camera;
        this.azimuth = 0;
        this.distance = 15;
        this.minDistance = 5;
        this.maxDistance = 30;
        this.target = new THREE.Vector3();
    }

    update(delta, inputManager, playerPos = null) {
        const deltas = inputManager.consumeDeltas();
        
        this.azimuth += deltas.azimuth;
        this.distance = THREE.MathUtils.clamp(this.distance + deltas.zoom, this.minDistance, this.maxDistance);

        const lookAtTarget = playerPos || new THREE.Vector3(0, 0, 0);

        const height = this.distance * 0.8; 
        const radius = this.distance * 0.6;
        
        const offsetX = Math.sin(this.azimuth) * radius;
        const offsetZ = Math.cos(this.azimuth) * radius;
        
        this.target.set(
            lookAtTarget.x + offsetX,
            lookAtTarget.y + height,
            lookAtTarget.z + offsetZ
        );
        
        this.camera.position.copy(this.target);
        this.camera.lookAt(lookAtTarget.x, lookAtTarget.y + 1, lookAtTarget.z);
    }

    getAzimuth() {
        return this.azimuth;
    }
}