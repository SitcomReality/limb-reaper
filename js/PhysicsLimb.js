import * as THREE from 'three';

/**
 * PhysicsLimb now integrates with a ShadowManager (if provided) so
 * popped heads cast a projected shadow that moves/elongates with height.
 */
export class PhysicsLimb {
    constructor(scene, geometry, material, position, force, options = {}, shadowManager = null) {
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

        // Optional simple ground indicators remain (for UI clarity)
        if (this.isCollectible) {
            const color = this.limbType === 'boss_head' ? 0xffaa00 : 0xff3333;
            const ringGeo = new THREE.RingGeometry(0.4, 0.5, 16);
            ringGeo.rotateX(-Math.PI / 2);
            const ringMat = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 0.6,
                side: THREE.DoubleSide
            });
            this.shadowRing = new THREE.Mesh(ringGeo, ringMat);
            this.shadowRing.position.y = 0.02; // Just above ground
            this.scene.add(this.shadowRing);

            const innerGeo = new THREE.CircleGeometry(0.4, 16);
            innerGeo.rotateX(-Math.PI / 2);
            const innerMat = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 0.3,
                side: THREE.DoubleSide
            });
            this.shadowInner = new THREE.Mesh(innerGeo, innerMat);
            this.shadowInner.position.y = 0.01;
            this.scene.add(this.shadowInner);
        }

        this.velocity = force.clone();
        this.rotationVelocity = new THREE.Vector3(
            Math.random() * 10,
            Math.random() * 10,
            Math.random() * 10
        );

        this.life = this.isCollectible ? 15.0 : 5.0;
        this.maxLife = this.life;

        // Main boss heads should never expire
        if (this.limbType === 'boss_head') {
            this.life = Infinity;
            this.maxLife = Infinity;
        }
        this.isCollected = false;
        this.collectProgress = 0;
        this.scene.add(this.mesh);

        // ShadowManager integration
        this.shadowManager = shadowManager || null;
        this.shadowId = null;
        if (this.shadowManager) {
            // register a caster; we store a small payload for debugging if needed
            this.shadowId = this.shadowManager.addShadowCaster({ limb: this });
        }
    }

    update(delta, playerPos) {
        // Update shadow projection each frame if we have one
        if (this.shadowManager && this.shadowId != null) {
            // compute angle to project shadow away from player (same convention used by EnemyCharacter)
            const dx = this.mesh.position.x - (playerPos ? playerPos.x : 0);
            const dz = this.mesh.position.z - (playerPos ? playerPos.z : 0);
            const angleAway = Math.atan2(dx, dz) + Math.PI;

            // Base dimensions depending on limb type and height
            const baseWidth = this.isCollectible ? 0.6 : 0.5;
            const baseLength = this.limbType === 'boss_head' ? 6.0 : 2.0; // boss heads cast much longer shadows
            const height = Math.max(0, this.mesh.position.y);
            const heightLength = baseLength + height * 6.0; // make high-moving heads cast much longer shadows

            // Compute life-based scale so shrinking limbs also shrink their shadows.
            // For immortal boss heads, keep at full scale.
            const lifePercent = (this.maxLife === Infinity) ? 1.0 : Math.max(0, Math.min(1, this.life / this.maxLife));

            // Use current mesh scale for collected/shrinking smoothing if available
            const visualScale = (this.mesh && this.mesh.scale) ? this.mesh.scale.x : 1.0;

            // Only let the shadow start shrinking when the limb's visual mesh is actually shrinking.
            // For most of the limb's lifetime visualScale will be ~1.0; this prevents the shadow from
            // shrinking just because life decreased. When the mesh begins to shrink (visualScale < 1),
            // combine life percent with visualScale so the shadow follows the mesh disappearance.
            let scaleFactor;
            if (visualScale < 0.99) {
                // Limb is visually shrinking — make shadow respect remaining life and visual scale.
                scaleFactor = Math.max(0.001, Math.min(1.0, lifePercent * visualScale));
            } else {
                // Limb still at full visual size — keep shadow stable at the visual scale (usually 1.0).
                scaleFactor = Math.max(0.001, Math.min(1.0, visualScale));
            }

            // Final width/length applied to shadow
            const finalWidth = baseWidth * scaleFactor;
            const finalLength = heightLength * scaleFactor;

            this.shadowManager.updateShadow(
                this.shadowId,
                this.mesh.position,
                angleAway,
                finalWidth,
                finalLength,
                true
            );
        }

        if (this.isCollected) {
            // "Juicy" Collection: Fly to player
            this.collectProgress += delta * 5.0;
            const target = playerPos ? playerPos.clone().add(new THREE.Vector3(0, 1, 0)) : new THREE.Vector3(0, 1, 0);
            this.mesh.position.lerp(target, this.collectProgress);
            this.mesh.scale.multiplyScalar(0.95);

            // Speed up the rotation as it gets collected
            this.mesh.rotation.y += 20 * delta;

            // Ensure shadow remains visible under collection until fully collected
            if (this.shadowManager && this.shadowId != null) {
                const baseWidth = 0.4;
                const baseLength = 1.0; // shrink while flying in
                const dx = this.mesh.position.x - (playerPos ? playerPos.x : 0);
                const dz = this.mesh.position.z - (playerPos ? playerPos.z : 0);
                const angleAway = Math.atan2(dx, dz) + Math.PI;

                // Use mesh scale to shrink shadow as it flies in; also clamp to small positive value
                const visualScale = (this.mesh && this.mesh.scale) ? this.mesh.scale.x : 1.0;
                const finalWidth = Math.max(0.001, baseWidth * visualScale);
                const finalLength = Math.max(0.001, baseLength * visualScale);

                this.shadowManager.updateShadow(this.shadowId, this.mesh.position, angleAway, finalWidth, finalLength, true);
            }

            return this.collectProgress < 1.0;
        }

        // Decrease lifetime for normal limbs and non-boss heads
        if (this.limbType !== 'boss_head') {
            this.life -= delta;
        }
        const lifeRatio = this.life / this.maxLife;

        // Expiration visual feedback for heads (legacy ring visuals)
        if (this.isCollectible) {
            if (this.shadowRing) {
                this.shadowRing.position.x = this.mesh.position.x;
                this.shadowRing.position.z = this.mesh.position.z;
            }
            if (this.shadowInner) {
                this.shadowInner.position.x = this.mesh.position.x;
                this.shadowInner.position.z = this.mesh.position.z;
            }

            // Lifetime indicators: inner circle shrinks, outer ring stays
            const lifePercent = Math.max(0, this.life / this.maxLife);
            if (this.shadowInner) this.shadowInner.scale.setScalar(lifePercent);

            // Blink when low on time (but boss heads never blink or expire)
            if (this.limbType !== 'boss_head' && this.life < 5.0) {
                const blinkSpeed = this.life < 2.0 ? 25 : 12;
                const opacity = (Math.sin(Date.now() * 0.001 * blinkSpeed) * 0.4 + 0.6);

                if (this.shadowRing) this.shadowRing.material.opacity = 0.8 * opacity;
                if (this.shadowInner) this.shadowInner.material.opacity = 0.4 * opacity;

                // Head itself pulses
                const pulse = 1.0 + Math.sin(Date.now() * 0.001 * blinkSpeed) * 0.15;
                this.mesh.scale.setScalar(pulse * Math.min(1.0, this.life * 2));
            }
        }

        // Physics integration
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
        if (this.shadowRing) {
            this.scene.remove(this.shadowRing);
            this.shadowRing.geometry.dispose();
            this.shadowRing.material.dispose();
        }
        if (this.shadowInner) {
            this.scene.remove(this.shadowInner);
            this.shadowInner.geometry.dispose();
            this.shadowInner.material.dispose();
        }

        // Remove instanced shadow entry if present
        if (this.shadowManager && this.shadowId != null) {
            this.shadowManager.removeShadowCaster(this.shadowId);
            this.shadowId = null;
        }
    }
}