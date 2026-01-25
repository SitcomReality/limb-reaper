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

        // Base lifetime: longer for collectible heads, shorter for normal limbs
        const baseLife = this.isCollectible ? 15.0 : 5.0;
        // Add a small random jitter so limbs don't all expire simultaneously (±0.5s)
        const lifeJitter = (Math.random() - 0.5) * 1.0;
        this.life = Math.max(0.1, baseLife + lifeJitter);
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
            const isHead = this.isCollectible || this.limbType.includes('head');
            
            if (isHead) {
                // Heads use the new 'head' shadow convention (trapezoid)
                const diameter = (this.limbType === 'boss_head') ? 1.2 : 0.8;
                this.shadowId = this.shadowManager.addShadowCaster({
                    type: 'head',
                    object: this.mesh,
                    size: new THREE.Vector3(diameter, diameter, diameter),
                    offset: new THREE.Vector3(0, 0, 0)
                });
            } else {
                // Standard limbs use the box projection convention
                const width = 0.3, length = 0.3, height = 0.9;
                const offset = new THREE.Vector3(0, -0.3, 0);
                this.shadowId = this.shadowManager.addShadowCaster({
                    type: 'box',
                    object: this.mesh,
                    size: new THREE.Vector3(width, height, length),
                    offset: offset
                });
            }
        }
    }

    update(delta, playerPos) {
        // Update shadow projection each frame if we have one
        if (this.shadowManager && this.shadowId != null) {
            const visualScale = (this.mesh && this.mesh.scale) ? this.mesh.scale.x : 1.0;
            const isHead = this.isCollectible || this.limbType.includes('head');
            
            // Default size estimates
            let size;
            if (isHead) {
                const diameter = ((this.limbType === 'boss_head') ? 1.2 : 0.8) * visualScale;
                size = new THREE.Vector3(diameter, diameter, diameter);
            } else {
                size = new THREE.Vector3(0.3 * visualScale, 0.9 * visualScale, 0.3 * visualScale);
            }

            // For heads that are embedded / low to the ground, exaggerate their shadow projection.
            // This compensates for visuals where the head might be sunk into the ground and only the top hemisphere is visible.
            if (isHead) {
                const groundY = 0.12;
                // How far below the "normal" ground foot height the head center is.
                // If the head is slightly below groundY we increase shadow length.
                const embed = Math.max(0, groundY - this.mesh.position.y);
                
                // Compute multipliers: small embed -> small increase, deep embed -> larger
                const lengthMultiplier = 1.0 + Math.min(5.0, embed * 8.0); // clamp to avoid runaway
                const widthMultiplier = 1.0 + Math.min(2.0, embed * 4.0);

                const baseWidth = size.x;
                const baseLength = Math.max(0.001, size.z);

                const finalWidth = baseWidth * widthMultiplier;
                const finalLength = baseLength * lengthMultiplier;

                // Determine a facing angle away from player for nicer elongation when available.
                // If no playerPos available here, fallback to 0.
                let angleAway = 0;
                try {
                    // Prefer to orient shadow away from camera/player if available globally
                    const playerPos = window.playerRef ? window.playerRef.root.position : null;
                    if (playerPos) {
                        const dx = this.mesh.position.x - playerPos.x;
                        const dz = this.mesh.position.z - playerPos.z;
                        angleAway = Math.atan2(dx, dz) + Math.PI;
                    }
                } catch (e) {
                    angleAway = 0;
                }

                // Use the convenience API to update an oriented rectangular projection for head shadows
                this.shadowManager.updateShadow(this.shadowId, this.mesh.position, angleAway, finalWidth, finalLength, this.life > 0);
            } else {
                // Non-heads: keep using the box/instanced param API
                this.shadowManager.updateCasterParams(this.shadowId, {
                    visible: this.life > 0,
                    size: size
                });
            }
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
        // Continue simulation if moving, falling, or not yet settled horizontally on the ground
        const groundY = 0.12;
        // Check if the limb's long axis (Y) is roughly perpendicular to the world UP (horizontal)
        const isFlat = Math.abs(Math.cos(this.mesh.rotation.x)) < 0.05 && Math.abs(Math.sin(this.mesh.rotation.z)) < 0.05;
        const isAtGround = this.mesh.position.y <= groundY + 0.01;
        const isMoving = this.velocity.lengthSq() > 0.01 || this.rotationVelocity.lengthSq() > 0.05;

        if (isMoving || !isAtGround || !isFlat) {
            // Apply Gravity
            this.velocity.y -= 22 * delta; 
            
            // Apply Velocity
            this.mesh.position.add(this.velocity.clone().multiplyScalar(delta));
            
            // Apply Rotation
            this.mesh.rotation.x += this.rotationVelocity.x * delta;
            this.mesh.rotation.y += this.rotationVelocity.y * delta;
            this.mesh.rotation.z += this.rotationVelocity.z * delta;

            if (this.mesh.position.y <= groundY) {
                this.mesh.position.y = groundY;
                
                // Bounce
                if (Math.abs(this.velocity.y) > 0.8) {
                    this.velocity.y *= -0.3; 
                } else {
                    this.velocity.y = 0;
                }
                
                // Friction
                const friction = Math.max(0, 1.0 - delta * 3.5);
                this.velocity.x *= friction;
                this.velocity.z *= friction;
                this.rotationVelocity.multiplyScalar(friction);

                // "Toppling" - if near ground and slow, gravitate towards a flat orientation.
                // For a Y-up capsule, "flat" means X or Z rotation is ±PI/2.
                const currentX = this.mesh.rotation.x;
                const targetX = Math.round(currentX / (Math.PI / 2)) * (Math.PI / 2);
                // Ensure target is an odd multiple of PI/2 (horizontal)
                const isTargetHorizontal = Math.abs(Math.round(targetX / (Math.PI / 2)) % 2) === 1;
                const finalTargetX = isTargetHorizontal ? targetX : targetX + (currentX > targetX ? Math.PI/2 : -Math.PI/2);

                this.mesh.rotation.x = THREE.MathUtils.lerp(this.mesh.rotation.x, finalTargetX, delta * 5);
                this.mesh.rotation.z = THREE.MathUtils.lerp(this.mesh.rotation.z, 0, delta * 5);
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