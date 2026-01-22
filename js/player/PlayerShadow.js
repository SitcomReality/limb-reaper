import * as THREE from 'three';

export class PlayerShadow {
    constructor(scene) {
        this.scene = scene;
        const circleGeo = new THREE.CircleGeometry(0.5, 32);
        circleGeo.rotateX(-Math.PI / 2); // lay flat on ground
        
        this.material = new THREE.MeshBasicMaterial({
            color: 0x000000,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
            depthWrite: true
        });
        
        this.mesh = new THREE.Mesh(circleGeo, this.material);
        this.mesh.position.set(0, 0.005, 0);
        this.mesh.receiveShadow = false;
        this.mesh.renderOrder = 0;
        this.scene.add(this.mesh);
    }

    update(position, appearanceParams, currentHealth, delta) {
        if (!this.mesh) return;

        // Compute a diameter based on torso width plus some arm allowance
        const torsoWidth = (appearanceParams && appearanceParams.torsoWidth) ? appearanceParams.torsoWidth : 1.0;
        const limbWidth = (appearanceParams && appearanceParams.limbWidth) ? appearanceParams.limbWidth : 1.0;
        
        const baseTorsoVisual = 0.6 * torsoWidth;
        const armContribution = 0.35 * limbWidth * 2.0;
        const diameter = Math.max(0.6, (baseTorsoVisual + armContribution) * 1.2);

        this.mesh.position.set(position.x, 0.005, position.z);
        this.mesh.scale.set(diameter, 1, diameter);

        if (currentHealth <= 0) {
            this.material.opacity = Math.max(0, this.material.opacity - delta * 2.0);
        } else {
            this.material.opacity = 0.9;
        }
    }

    dispose() {
        if (this.mesh) {
            this.scene.remove(this.mesh);
            this.mesh.geometry.dispose();
            this.mesh.material.dispose();
            this.mesh = null;
        }
    }
}