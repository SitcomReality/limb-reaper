import * as THREE from 'three';

export class PhysicsLimb {
    constructor(scene, geometry, material, position, force, options = {}) {
        this.scene = scene;
        // Support old signature or new options object
        if (typeof options === 'boolean') {
            this.isCollectible = options;
            this.limbType = 'basic';
        } else {
            this.isCollectible = options.isCollectible || false;
            this.limbType = options.type || 'basic';
        }

        this.mesh = new THREE.Mesh(geometry.clone(), material.clone());
        this.mesh.position.copy(position);
        this.mesh.castShadow = true;
        
        // Add a highlight if it's a collectible head
        if (this.isCollectible) {
            const color = this.limbType === 'boss_head' ? 0xffaa00 : 0xff0000;
            const intensity = this.limbType === 'boss_head' ? 5 : 2;
            const dist = this.limbType === 'boss_head' ? 5 : 2;
            this.glow = new THREE.PointLight(color, intensity, dist);
            this.mesh.add(this.glow);
        }

        this.velocity = force.clone();
        this.rotationVelocity = new THREE.Vector3(
            Math.random() * 10,
            Math.random() * 10,
            Math.random() * 10
        );
        
        this.life = this.isCollectible ? 15.0 : 5.0;
        this.maxLife = this.life;
        this.isCollected = false;
        this.collectProgress = 0;
        this.scene.add(this.mesh);
    }

    update(delta, playerPos) {
        if (this.isCollected) {
            // "Juicy" Collection: Fly to player
            this.collectProgress += delta * 5.0;
            const target = playerPos.clone().add(new THREE.Vector3(0, 1, 0));
            this.mesh.position.lerp(target, this.collectProgress);
            this.mesh.scale.multiplyScalar(0.95);
            
            // Speed up the rotation as it gets collected
            this.mesh.rotation.y += 20 * delta;
            
            return this.collectProgress < 1.0;
        }

        // Decrease lifetime for all limbs
        this.life -= delta;
        const lifeRatio = this.life / this.maxLife;
        
        // Expiration visual feedback for heads
        if (this.isCollectible) {
            // Flash/blink when low on time (less than 5 seconds)
            if (this.life < 5.0) {
                const blinkSpeed = this.life < 2.0 ? 20 : 10;
                const opacity = (Math.sin(Date.now() * 0.001 * blinkSpeed) * 0.5 + 0.5);
                this.mesh.material.opacity = 0.3 + opacity * 0.7;
                this.mesh.material.transparent = true;
                
                // Scale pulse
                const pulse = 1.0 + Math.sin(Date.now() * 0.001 * blinkSpeed) * 0.1;
                this.mesh.scale.setScalar(pulse * Math.min(1.0, this.life * 2));
            }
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
            this.mesh.scale.setScalar(Math.max(0.01, this.life));
        }

        return this.life > 0;
    }

    dispose() {
        this.scene.remove(this.mesh);
    }
}