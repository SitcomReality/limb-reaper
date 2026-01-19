import * as THREE from 'three';

export class PhysicsLimb {
    constructor(scene, geometry, material, position, force, isCollectible = false) {
        this.scene = scene;
        this.isCollectible = isCollectible;
        this.mesh = new THREE.Mesh(geometry.clone(), material.clone());
        this.mesh.position.copy(position);
        this.mesh.castShadow = true;
        
        // Add a highlight if it's a collectible head
        if (isCollectible) {
            const glow = new THREE.PointLight(0xff0000, 2, 2);
            this.mesh.add(glow);
        }

        this.velocity = force.clone();
        this.rotationVelocity = new THREE.Vector3(
            Math.random() * 10,
            Math.random() * 10,
            Math.random() * 10
        );
        
        this.life = 5.0;
        this.isCollected = false;
        this.scene.add(this.mesh);
    }

    update(delta) {
        if (this.isCollected) return false;

        // Collectibles persist longer
        if (!this.isCollectible) {
            this.life -= delta;
        }
        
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

        if (!this.isCollectible && this.life < 1.0) {
            this.mesh.scale.setScalar(this.life);
        }

        return this.isCollectible || this.life > 0;
    }

    dispose() {
        this.scene.remove(this.mesh);
    }
}