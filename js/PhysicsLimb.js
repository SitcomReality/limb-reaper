import * as THREE from 'three';

export class PhysicsLimb {
    constructor(scene, geometry, material, position, force) {
        this.scene = scene;
        this.mesh = new THREE.Mesh(geometry.clone(), material.clone());
        this.mesh.position.copy(position);
        this.mesh.castShadow = true;
        
        this.velocity = force.clone();
        this.rotationVelocity = new THREE.Vector3(
            Math.random() * 10,
            Math.random() * 10,
            Math.random() * 10
        );
        
        this.life = 5.0;
        this.scene.add(this.mesh);
    }

    update(delta) {
        this.life -= delta;
        
        if (this.mesh.position.y > 0.1 || Math.abs(this.velocity.y) > 0.1) {
            this.velocity.y -= 15 * delta; // Gravity
            this.mesh.position.add(this.velocity.clone().multiplyScalar(delta));
            this.mesh.rotation.x += this.rotationVelocity.x * delta;
            this.mesh.rotation.y += this.rotationVelocity.y * delta;
            this.mesh.rotation.z += this.rotationVelocity.z * delta;

            if (this.mesh.position.y <= 0.1) {
                this.mesh.position.y = 0.1;
                this.velocity.y *= -0.4; // Bounce
                this.velocity.x *= 0.6;
                this.velocity.z *= 0.6;
                this.rotationVelocity.multiplyScalar(0.5);
            }
        }

        if (this.life < 1.0) {
            this.mesh.scale.setScalar(this.life);
        }

        return this.life > 0;
    }

    dispose() {
        this.scene.remove(this.mesh);
    }
}