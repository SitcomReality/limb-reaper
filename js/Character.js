import * as THREE from 'three';

// Multiplier applied to configured outlineThickness so outlines appear thicker globally.
const OUTLINE_SCALE_MULTIPLIER = 2.0;

export class Character {
    constructor(scene, params, x = 0, z = 0) {
        this.scene = scene;
        this.params = params;
        
        // Randomize start time so they don't all move in perfect sync
        this.timeOffset = Math.random() * 100; 

        // Container for the entire character
        this.root = new THREE.Group();
        this.root.position.set(x, 0, z);
        this.scene.add(this.root);

        // Materials
        this.materials = {
            skin: new THREE.MeshStandardMaterial({ color: params.skinColor }),
            shirt: new THREE.MeshStandardMaterial({ color: params.shirtColor }),
            pants: new THREE.MeshStandardMaterial({ color: params.pantsColor }),
            outline: new THREE.MeshBasicMaterial({ color: params.outlineColor, side: THREE.BackSide })
        };

        // Build the Skeleton Rig
        this.initRig();

        // Animation / FX State
        this.baseScale = new THREE.Vector3(1, 1, 1);
        this.hitScale = new THREE.Vector3(1, 1, 1);
        this.flashTimer = 0;
        this.originalMaterials = {};
    }

    // Helper to create a mesh with an inverted hull outline
    createPart(geometry, materialKey, parent, position = [0, 0, 0], name = "") {
        const group = new THREE.Group();
        group.position.set(...position);
        parent.add(group);
        group.name = name;

        // Main Mesh
        const mesh = new THREE.Mesh(geometry, this.materials[materialKey]);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);

        // Outline Mesh (Inverted Hull)
        const outlineMesh = new THREE.Mesh(geometry, this.materials.outline);
        // We will scale this in the update loop based on thickness
        outlineMesh.userData.isOutline = true; 
        group.add(outlineMesh);

        return { group, mesh, outlineMesh };
    }

    initRig() {
        // --- Geometries ---
        // Reuse geometries where possible for performance, 
        // but since we want to scale them individually via UI, we generate fresh ones here.
        // In a strictly optimized game, you'd scale the Object3D, not the geometry.

        const headGeo = new THREE.SphereGeometry(0.4, 16, 16);
        const torsoGeo = new THREE.BoxGeometry(0.6, 0.7, 0.4);
        // Move pivot to top of limb for rotation
        const limbGeo = new THREE.CapsuleGeometry(0.15, 0.6, 4, 8); 
        limbGeo.translate(0, -0.3, 0); // Offset so 0,0,0 is the joint

        // --- Hierarchy Construction ---

        // 1. Hips (Root of body movement)
        this.hips = new THREE.Group();
        this.hips.position.y = 0.95; // Initial height (lowered so characters sit on ground)
        this.root.add(this.hips);

        // 2. Torso
        this.torso = this.createPart(torsoGeo, 'shirt', this.hips, [0, 0.35, 0], 'torso');

        // 3. Head
        this.head = this.createPart(headGeo, 'skin', this.torso.group, [0, 0.5, 0], 'head');

        // 4. Arms (Upper Only for simplicity in this demo, parented to Torso)
        // Left Arm
        this.lArm = this.createPart(limbGeo, 'shirt', this.torso.group, [-0.4, 0.3, 0], 'lArm');
        // Right Arm
        this.rArm = this.createPart(limbGeo, 'shirt', this.torso.group, [0.4, 0.3, 0], 'rArm');

        // 5. Legs (Parented to Hips)
        // Left Leg
        this.lLeg = this.createPart(limbGeo, 'pants', this.hips, [-0.2, -0.1, 0], 'lLeg');
        // Right Leg
        this.rLeg = this.createPart(limbGeo, 'pants', this.hips, [0.2, -0.1, 0], 'rLeg');

        this.severedParts = new Set();
    }

    severPart(name) {
        const parts = {
            'head': this.head,
            'lArm': this.lArm,
            'rArm': this.rArm,
            'lLeg': this.lLeg,
            'rLeg': this.rLeg
        };

        const part = parts[name];
        if (part && !this.severedParts.has(name)) {
            part.group.visible = false;
            this.severedParts.add(name);
            return {
                geometry: part.mesh.geometry,
                material: part.mesh.material,
                worldPosition: part.group.getWorldPosition(new THREE.Vector3())
            };
        }
        return null;
    }

    triggerHitEffect() {
        // Squash
        this.hitScale.set(1.3, 0.6, 1.3);
        this.flashTimer = 0.15; // Flash white for 150ms
    }

    updateFx(delta) {
        // Recover scale (Elastic bounce)
        this.hitScale.x = THREE.MathUtils.lerp(this.hitScale.x, 1, delta * 15);
        this.hitScale.y = THREE.MathUtils.lerp(this.hitScale.y, 1, delta * 15);
        this.hitScale.z = THREE.MathUtils.lerp(this.hitScale.z, 1, delta * 15);

        // Handle flash - enemy / generic flashTimer uses bright white
        if (this.flashTimer > 0) {
            this.flashTimer -= delta;
            const flashColor = new THREE.Color(10, 10, 10); // Super bright white
            this.materials.skin.emissive.set(flashColor);
            this.materials.shirt.emissive.set(flashColor);
            this.materials.pants.emissive.set(flashColor);
        }
        // Player-specific temporary hit tint (red) takes precedence if present
        else if (this._playerHitTimer > 0) {
            this._playerHitTimer = Math.max(0, this._playerHitTimer - delta);
            const t = this._playerHitTimer; // simple on/off pulse based on remaining time
            // Strong red while present, don't lerp here (brief instant flash)
            const red = new THREE.Color(0xff0000);
            this.materials.skin.emissive.set(red);
            this.materials.shirt.emissive.set(red);
            this.materials.pants.emissive.set(red);
            // When timer finishes, ensure emissives are cleared next frame
            if (this._playerHitTimer === 0) {
                this.materials.skin.emissive.setHex(0x000000);
                this.materials.shirt.emissive.setHex(0x000000);
                this.materials.pants.emissive.setHex(0x000000);
            }
        } else {
            this.materials.skin.emissive.setHex(0x000000);
            this.materials.shirt.emissive.setHex(0x000000);
            this.materials.pants.emissive.setHex(0x000000);
        }
    }

    updateAppearance() {
        const p = this.params;

        // Update Colors (only if not flashing)
        if (this.flashTimer <= 0) {
            this.materials.skin.color.set(p.skinColor);
            this.materials.shirt.color.set(p.shirtColor);
            this.materials.pants.color.set(p.pantsColor);
            this.materials.outline.color.set(p.outlineColor);
        }

        // Update Geometry Scales
        // Head
        this.head.group.scale.setScalar(p.headScale);

        // Torso
        this.torso.group.scale.set(p.torsoWidth, p.torsoHeight, 1);
        // Adjust head position based on new torso height
        this.head.group.position.y = 0.35 * p.torsoHeight + 0.3; // Approx calculation

        // Limbs
        const limbScale = new THREE.Vector3(p.limbWidth, p.limbLength, p.limbWidth);
        this.lArm.group.scale.copy(limbScale);
        this.rArm.group.scale.copy(limbScale);
        this.lLeg.group.scale.copy(limbScale);
        this.rLeg.group.scale.copy(limbScale);

        // Outline Thickness (Scale the outline mesh slightly larger than the main mesh)
        // Apply a global multiplier so the visual thickness is increased without changing lots of configs.
        this.root.traverse((obj) => {
            if (obj.userData.isOutline) {
                // amplify configured thickness for stronger visual presence
                const applied = 1 + (p.outlineThickness || 0) * OUTLINE_SCALE_MULTIPLIER;
                obj.scale.setScalar(applied);
            }
        });
    }

    update(time, delta) {
        // Make sure geometry matches UI
        this.updateAppearance();
        
        if (delta) this.updateFx(delta);
        
        // Apply global scale (including hit effects)
        // Note: subclasses might override root.scale, so we multiply
        this.root.scale.copy(this.baseScale).multiply(this.hitScale);

        const p = this.params;
        const t = time + this.timeOffset;
        let speed = 0;
        let stride = 0;
        let armSwing = 0;
        let hipBob = 0;
        let stepHeight = 0;

        // --- State Machine ---
        if (p.animationState === 'Idle') {
            speed = 2.0;
            
            // Subtle breathing
            this.torso.group.scale.z = 1 + Math.sin(t * speed) * 0.05;
            this.head.group.rotation.x = Math.sin(t * speed * 0.5) * 0.05;
            
            // Reset limbs
            this.lLeg.group.rotation.x = THREE.MathUtils.lerp(this.lLeg.group.rotation.x, 0, 0.1);
            this.rLeg.group.rotation.x = THREE.MathUtils.lerp(this.rLeg.group.rotation.x, 0, 0.1);
            this.lArm.group.rotation.x = THREE.MathUtils.lerp(this.lArm.group.rotation.x, 0, 0.1);
            this.rArm.group.rotation.x = THREE.MathUtils.lerp(this.rArm.group.rotation.x, 0, 0.1);
            this.hips.position.y = 1.1 + Math.sin(t * speed) * 0.02;

            return; // Exit early for idle
        } 
        else if (p.animationState === 'Walk') {
            speed = p.walkSpeed;
            stride = p.walkStride;
            armSwing = p.walkArmSwing;
            hipBob = p.walkHipBob;
            stepHeight = p.walkStepHeight;
        } 
        else if (p.animationState === 'Run') {
            speed = p.runSpeed;
            stride = p.runStride;
            armSwing = p.runArmSwing;
            hipBob = p.runHipBob;
            stepHeight = p.runStepHeight;
        }

        // --- Procedural Animation Math ---

        // Hip Bob (Vertical Movement)
        // sin(2*t) because hips bob twice per full gait cycle (left step, right step)
        const bobOffset = Math.sin(t * speed * 2) * hipBob;
        this.hips.position.y = 1.1 + bobOffset;
        
        // Torso Sway (Rotation Z)
        this.hips.rotation.z = Math.cos(t * speed) * 0.05;

        // Legs (X Rotation)
        const lLegRot = Math.sin(t * speed) * stride;
        const rLegRot = Math.sin(t * speed + Math.PI) * stride;

        this.lLeg.group.rotation.x = lLegRot;
        this.rLeg.group.rotation.x = rLegRot;

        // Knees (Visual Trick)
        // If leg is moving back, keep straight. If moving forward, lift (bend) slightly.
        // Simple scaling trick or additional rotation if we had lower legs.
        // For this simple rig, we add a "hop" to the whole character based on the step.

        // Arms (X Rotation) - Opposite to legs
        this.lArm.group.rotation.x = Math.sin(t * speed + Math.PI) * armSwing;
        this.rArm.group.rotation.x = Math.sin(t * speed) * armSwing;

        // Lateral arm sway (Z rotation) to avoid clipping body
        this.lArm.group.rotation.z = 0.1 + Math.abs(Math.sin(t * speed)) * 0.1;
        this.rArm.group.rotation.z = -0.1 - Math.abs(Math.sin(t * speed)) * 0.1;
    }

    dispose() {
        this.scene.remove(this.root);
        // Cleanup logic could go here (materials, geometries)
    }
}