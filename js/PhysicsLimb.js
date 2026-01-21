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
        this.settleTime = 0; // Track how long we've been grounded
        this.isSettled = false;

        // Main boss heads should never expire
        if (this.limbType === 'boss_head') {
            this.life = Infinity;
            this.maxLife = Infinity;
        }
        this.isCollected = false;
        this.collectProgress = 0;
        this.scene.add(this.mesh);

        // Track settling rotation targets
        this.targetRotation = null;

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
            // Combine both so pulsing animations don't prevent a shrinking shadow; clamp to small positive value
            const scaleFactor = Math.max(0.001, Math.min(1.0, lifePercent * visualScale));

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

        // Life logic: Only decrease lifetime for normal limbs and non-boss heads once they are settled
        if (this.limbType !== 'boss_head') {
            if (this.isSettled || this.settleTime > 5.0) { // Safety timeout of 5s to force expiration
                this.life -= delta;
            }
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
        const isGrounded = this.mesh.position.y <= 0.12;
        
        if (!isGrounded || Math.abs(this.velocity.y) > 0.1) {
            this.velocity.y -= 18 * delta; // Gravity
            this.mesh.position.add(this.velocity.clone().multiplyScalar(delta));
            
            // Apply air friction
            this.velocity.x *= 0.99;
            this.velocity.z *= 0.99;

            this.mesh.rotation.x += this.rotationVelocity.x * delta;
            this.mesh.rotation.y += this.rotationVelocity.y * delta;
            this.mesh.rotation.z += this.rotationVelocity.z * delta;

            if (this.mesh.position.y <= 0.1) {
                this.mesh.position.y = 0.1;
                this.velocity.y *= -0.45; // Bounce
                this.velocity.x *= 0.7;
                this.velocity.z *= 0.7;
                this.rotationVelocity.multiplyScalar(0.6);
            }
        } else {
            // Grounded friction and settling logic
            this.settleTime += delta;
            this.mesh.position.y = 0.1;
            this.velocity.multiplyScalar(Math.max(0, 1 - delta * 5));
            this.rotationVelocity.multiplyScalar(Math.max(0, 1 - delta * 5));

            // Determine settle rotation if not already settled
            if (!this.isSettled) {
                // To lie "flat", the capsule spine (local Y) needs to be horizontal.
                // We accomplish this by lerping rotation.x or rotation.z towards +/- PI/2.
                // For a sphere (head), any side is fine, but we'll still dampen it.
                
                const curX = this.mesh.rotation.x;
                const curZ = this.mesh.rotation.z;

                // Pick the nearest flat angle (multiple of PI/2)
                const targetX = Math.round(curX / (Math.PI / 2)) * (Math.PI / 2);
                const targetZ = Math.round(curZ / (Math.PI / 2)) * (Math.PI / 2);

                this.mesh.rotation.x = THREE.MathUtils.lerp(curX, targetX, delta * 4);
                this.mesh.rotation.z = THREE.MathUtils.lerp(curZ, targetZ, delta * 4);

                // If moving and rotating slowly enough, consider it settled
                if (this.velocity.length() < 0.1 && this.rotationVelocity.length() < 0.1) {
                    const diffX = Math.abs(this.mesh.rotation.x - targetX);
                    const diffZ = Math.abs(this.mesh.rotation.z - targetZ);
                    if (diffX < 0.05 && diffZ < 0.05) {
                        this.isSettled = true;
                    }
                }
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