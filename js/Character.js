import * as THREE from 'three';

// Multiplier applied to configured outlineThickness so outlines appear thicker globally.
const OUTLINE_SCALE_MULTIPLIER = 2.0;

// Default (backward-compatible) biped rig. Used when params.parts is not provided.
const DEFAULT_BIPED_PARTS = [
  { name: 'hips', parent: null, position: [0, 0.95, 0] },
  { name: 'torso', parent: 'hips', position: [0, 0.35, 0], geometry: 'box', material: 'shirt', size: [0.6, 0.7, 0.4] },
  { name: 'head', parent: 'torso', position: [0, 0.5, 0], geometry: 'sphere', material: 'skin', radius: 0.4, severable: true, limbType: 'head', side: 'center' },
  { name: 'lArm', parent: 'torso', position: [-0.4, 0.3, 0], geometry: 'capsule', material: 'shirt', radius: 0.15, length: 0.6, severable: true, limbType: 'arm', side: 'left' },
  { name: 'rArm', parent: 'torso', position: [0.4, 0.3, 0], geometry: 'capsule', material: 'shirt', radius: 0.15, length: 0.6, severable: true, limbType: 'arm', side: 'right' },
  { name: 'lLeg', parent: 'hips', position: [-0.2, -0.1, 0], geometry: 'capsule', material: 'pants', radius: 0.15, length: 0.6, severable: true, limbType: 'leg', side: 'left' },
  { name: 'rLeg', parent: 'hips', position: [0.2, -0.1, 0], geometry: 'capsule', material: 'pants', radius: 0.15, length: 0.6, severable: true, limbType: 'leg', side: 'right' }
];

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

        // Optional accent material (used by rigs that define it)
        if (params.accentColor) {
            this.materials.accent = new THREE.MeshStandardMaterial({ color: params.accentColor });
        }

        // Build the skeleton rig from a data-driven parts list (falls back to the
        // classic biped rig so existing enemies and the player keep working).
        this.initRig();

        // Animation / FX State
        this.baseScale = new THREE.Vector3(1, 1, 1);
        this.hitScale = new THREE.Vector3(1, 1, 1);
        this.flashTimer = 0;
        this.flashColor = new THREE.Color(10, 10, 10);
        this.originalMaterials = {};
    }

    // ------------------------------------------------------------------
    // Rig construction
    // ------------------------------------------------------------------

    // Helper to create a mesh with an inverted hull outline (kept for compat).
    createPart(geometry, materialKey, parent, position = [0, 0, 0], name = "") {
        const group = new THREE.Group();
        group.position.set(...position);
        parent.add(group);
        group.name = name;

        const mesh = new THREE.Mesh(geometry, this.materials[materialKey]);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);

        const outlineMesh = new THREE.Mesh(geometry, this.materials.outline);
        outlineMesh.userData.isOutline = true;
        group.add(outlineMesh);

        return { group, mesh, outlineMesh };
    }

    /** Build geometry from a part definition's geometry descriptor. */
    buildGeometry(part) {
        const g = part.geometry || 'box';
        const radius = part.radius;
        const length = part.length;
        const size = part.size;

        if (g === 'sphere') {
            return new THREE.SphereGeometry(radius || 0.4, 16, 16);
        }
        if (g === 'capsule') {
            const geo = new THREE.CapsuleGeometry(radius || 0.15, length || 0.6, 4, 8);
            // Move pivot to top of limb for rotation (0,0,0 is the joint)
            geo.translate(0, -length / 2, 0);
            return geo;
        }
        if (g === 'cylinder') {
            const geo = new THREE.CylinderGeometry(radius || 0.15, radius || 0.15, length || 0.6, 8);
            geo.translate(0, -length / 2, 0);
            return geo;
        }
        // box (default)
        return new THREE.BoxGeometry(
            size && size[0] ? size[0] : 0.6,
            size && size[1] ? size[1] : 0.7,
            size && size[2] ? size[2] : 0.4
        );
    }

    initRig() {
        // Hips is the root of body movement, always present.
        this.hips = new THREE.Group();
        this.hips.position.y = 0.95;
        this.root.add(this.hips);

        // Map of name -> {group, mesh, outlineMesh, part}
        this.parts = {};

        // Register hips as a pseudo-part so children can parent to it.
        this.parts['hips'] = { group: this.hips, mesh: null, outlineMesh: null, part: { name: 'hips', parent: null, position: [0, 0.95, 0] } };

        const parts = (this.params && this.params.parts) ? this.params.parts : DEFAULT_BIPED_PARTS;

        // Build in two passes so a part can parent to a part defined earlier in the list.
        for (const part of parts) {
            if (part.parent === null) continue; // root already handled
            this.buildPart(part);
        }

        // Backward-compatible named references for code that still uses them.
        this.head = this.getPart('head');
        this.torso = this.getPart('torso');
        this.lArm = this.getPart('lArm');
        this.rArm = this.getPart('rArm');
        this.lLeg = this.getPart('lLeg');
        this.rLeg = this.getPart('rLeg');

        this.severedParts = new Set();
    }

    getPart(name) {
        return this.parts[name] || null;
    }

    buildPart(part) {
        const parentPart = this.parts[part.parent];
        if (!parentPart) {
            console.warn(`[Character] part "${part.name}" references unknown parent "${part.parent}"`);
            return;
        }

        const group = new THREE.Group();
        group.position.set(...(part.position || [0, 0, 0]));
        group.name = part.name;
        parentPart.group.add(group);

        let mesh = null;
        let outlineMesh = null;

        if (part.geometry !== 'none') {
            const geometry = this.buildGeometry(part);
            const materialKey = part.material || 'shirt';
            mesh = new THREE.Mesh(geometry, this.materials[materialKey]);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            group.add(mesh);

            outlineMesh = new THREE.Mesh(geometry.clone(), this.materials.outline);
            outlineMesh.userData.isOutline = true;
            group.add(outlineMesh);
        }

        this.parts[part.name] = { group, mesh, outlineMesh, part };
    }

    // ------------------------------------------------------------------
    // Severing
    // ------------------------------------------------------------------

    severPart(name) {
        const entry = this.parts[name];
        if (!entry || this.severedParts.has(name)) return null;

        entry.group.visible = false;
        this.severedParts.add(name);

        if (!entry.mesh) return null;

        return {
            geometry: entry.mesh.geometry,
            material: entry.mesh.material,
            worldPosition: entry.group.getWorldPosition(new THREE.Vector3())
        };
    }

    /** List of part names that can be severed, in priority order. Defaults to the
     *  classic biped limbs/head; rigs can override via params.severableParts. */
    getSeverableParts() {
        if (this.params.severableParts) return [...this.params.severableParts];
        return ['head', 'lArm', 'rArm', 'lLeg', 'rLeg'].filter(n => this.parts[n]);
    }

    /** Part names that count as legs (for movement slowdown when lost). */
    getLegParts() {
        if (this.params.legParts) return this.params.legParts;
        return Object.keys(this.parts).filter(n => this.parts[n].part.limbType === 'leg');
    }

    /** Part names that count as arms (for damage/range when lost). */
    getArmParts() {
        if (this.params.armParts) return this.params.armParts;
        return Object.keys(this.parts).filter(n => this.parts[n].part.limbType === 'arm');
    }

    // ------------------------------------------------------------------
    // FX
    // ------------------------------------------------------------------

    triggerHitEffect(color = null) {
        // Squash
        this.hitScale.set(1.3, 0.6, 1.3);
        this.flashTimer = 0.15; // Flash for 150ms

        if (color) {
            this.flashColor.copy(color);
        } else {
            // Default super-bright white for enemies
            this.flashColor.setRGB(10, 10, 10);
        }
    }

    updateFx(delta) {
        // Recover scale (Elastic bounce)
        this.hitScale.x = THREE.MathUtils.lerp(this.hitScale.x, 1, delta * 15);
        this.hitScale.y = THREE.MathUtils.lerp(this.hitScale.y, 1, delta * 15);
        this.hitScale.z = THREE.MathUtils.lerp(this.hitScale.z, 1, delta * 15);

        // Handle flash
        if (this.flashTimer > 0) {
            this.flashTimer -= delta;
            for (const mat of Object.values(this.materials)) {
                if (mat && typeof mat.emissive === 'object') mat.emissive.set(this.flashColor);
            }
        } else {
            for (const mat of Object.values(this.materials)) {
                if (mat && typeof mat.emissive === 'object') mat.emissive.setHex(0x000000);
            }
        }
    }

    // ------------------------------------------------------------------
    // Appearance (geometry / outline scales)
    // ------------------------------------------------------------------

    updateAppearance() {
        const p = this.params;

        // Update Colors (only if not flashing)
        if (this.flashTimer <= 0) {
            this.materials.skin.color.set(p.skinColor);
            this.materials.shirt.color.set(p.shirtColor);
            this.materials.pants.color.set(p.pantsColor);
            this.materials.outline.color.set(p.outlineColor);
            if (this.materials.accent && p.accentColor) {
                this.materials.accent.color.set(p.accentColor);
            }
        }

        const outlineThickness = p.outlineThickness || 0;
        const appliedOutline = 1 + outlineThickness * OUTLINE_SCALE_MULTIPLIER;

        // Apply per-part scales from part definition / appearance overrides.
        for (const [name, entry] of Object.entries(this.parts)) {
            const part = entry.part;
            const group = entry.group;
            const mesh = entry.mesh;
            if (!group || !mesh) continue;

            // Per-part scale overrides from params (e.g. headScale, torsoWidth, ...).
            let scale = part.scale ? part.scale.slice() : null;

            if (!scale) {
                // Derive scale from the legacy flat appearance params for the
                // classic biped part names, so old configs keep working.
                const derived = this.derivePartScale(name, p);
                if (derived) scale = derived;
            }

            if (scale) {
                group.scale.set(scale[0], scale[1], scale[2]);
            }

            // Outline thickness on the outline mesh.
            if (entry.outlineMesh) {
                entry.outlineMesh.scale.setScalar(appliedOutline);
            }
        }
    }

    /** Map classic flat appearance params (headScale, torsoWidth, limbWidth,
     *  limbLength, ...) onto a part name. Used for backward compatibility. */
    derivePartScale(name, p) {
        const s = 1;
        if (name === 'head') return [p.headScale || 1, p.headScale || 1, p.headScale || 1];
        if (name === 'torso') return [p.torsoWidth || 1, p.torsoHeight || 1, 1];
        if (name === 'lArm' || name === 'rArm' || name === 'lLeg' || name === 'rLeg') {
            return [p.limbWidth || 1, p.limbLength || 1, p.limbWidth || 1];
        }
        return null;
    }

    // ------------------------------------------------------------------
    // Animation
    // ------------------------------------------------------------------

    update(time, delta) {
        // Make sure geometry matches UI
        this.updateAppearance();

        if (delta) this.updateFx(delta);

        // Apply global scale (including hit effects)
        // Note: subclasses might override root.scale, so we multiply
        this.root.scale.copy(this.baseScale).multiply(this.hitScale);

        const p = this.params;
        const t = time + this.timeOffset;
        const style = p.animationStyle || 'biped';

        // --- State Machine ---
        if (p.animationState === 'Idle') {
            this.animateIdle(t, style);
            return; // Exit early for idle
        }

        if (p.animationState === 'Walk' || p.animationState === 'Run') {
            const speed = p.animationState === 'Run' ? (p.runSpeed || 5) : (p.walkSpeed || 2);
            const stride = p.animationState === 'Run' ? (p.runStride || 1.2) : (p.walkStride || 0.8);
            const armSwing = p.animationState === 'Run' ? (p.runArmSwing || 1.5) : (p.walkArmSwing || 0.8);
            const hipBob = p.animationState === 'Run' ? (p.runHipBob || 0.2) : (p.walkHipBob || 0.1);

            this.animateLocomotion(t, speed, stride, armSwing, hipBob, style);
        }
    }

    animateIdle(t, style) {
        const speed = 2.0;

        // Subtle breathing on torso/hips
        const breath = 1 + Math.sin(t * speed) * 0.05;
        const torsoEntry = this.parts['torso'];
        if (torsoEntry && torsoEntry.mesh) {
            torsoEntry.mesh.scale.z = breath;
        }
        if (this.hips) {
            this.hips.position.y = 1.1 + Math.sin(t * speed) * 0.02;
        }

        const headEntry = this.parts['head'];
        if (headEntry && headEntry.mesh) {
            headEntry.group.rotation.x = Math.sin(t * speed * 0.5) * 0.05;
        }

        // Reset limbs to neutral
        this.forEachPartOfType('leg', entry => {
            entry.group.rotation.x = THREE.MathUtils.lerp(entry.group.rotation.x, 0, 0.1);
        });
        this.forEachPartOfType('arm', entry => {
            entry.group.rotation.x = THREE.MathUtils.lerp(entry.group.rotation.x, 0, 0.1);
        });
    }

    animateLocomotion(t, speed, stride, armSwing, hipBob, style) {
        // Hip Bob (Vertical Movement) - twice per gait cycle
        const bobOffset = Math.sin(t * speed * 2) * hipBob;
        if (this.hips) {
            this.hips.position.y = 1.1 + bobOffset;
        }

        // Torso Sway (Rotation Z)
        if (this.hips) {
            this.hips.rotation.z = Math.cos(t * speed) * 0.05;
        }

        if (style === 'centipede') {
            this.animateCentipede(t, speed, stride);
            return;
        }

        if (style === 'octopus') {
            this.animateOctopus(t, speed, stride);
            return;
        }

        // Default: biped / quadruped / arachnid / centaur style leg + arm swing.
        // Legs alternate; arms swing opposite to legs.
        const legs = this.getOrderedPartsOfType('leg');
        const arms = this.getOrderedPartsOfType('arm');

        legs.forEach((entry, i) => {
            const phase = i % 2 === 0 ? 0 : Math.PI;
            entry.group.rotation.x = Math.sin(t * speed + phase) * stride;
        });

        arms.forEach((entry, i) => {
            const phase = i % 2 === 0 ? Math.PI : 0;
            entry.group.rotation.x = Math.sin(t * speed + phase) * armSwing;
            // Lateral sway so arms don't clip the body
            entry.group.rotation.z = (entry.part.side === 'left' ? 0.1 : -0.1) + Math.abs(Math.sin(t * speed)) * 0.1;
        });
    }

    animateCentipede(t, speed, stride) {
        // Segments (limbType 'segment' or limbs without head/torso) travel in a
        // wave down the body. Ordered parts each lag the previous one.
        const segments = this.getOrderedPartsOfType('segment');
        const legs = this.getOrderedPartsOfType('leg');

        // Body wave: each segment rotates slightly, lagging behind the previous.
        segments.forEach((entry, i) => {
            const lag = (i / Math.max(segments.length, 1)) * Math.PI;
            entry.group.rotation.z = Math.sin(t * speed + lag) * 0.15;
            if (entry.group.parent && entry.group.parent !== this.hips) {
                // Gentle lateral undulation
                entry.group.position.y = 0 + Math.sin(t * speed * 1.5 + lag) * 0.05;
            }
        });

        // Legs scuttle in a metachronal ripple.
        legs.forEach((entry, i) => {
            const phase = (i / Math.max(legs.length, 1)) * Math.PI * 2;
            entry.group.rotation.x = Math.sin(t * speed * 2 + phase) * stride;
        });

        if (this.hips) {
            this.hips.position.y = 1.1 + Math.sin(t * speed * 2) * 0.03;
        }
    }

    animateOctopus(t, speed, stride) {
        // Tentacles drift lazily; the body bobs.
        const tentacles = this.getOrderedPartsOfType('tentacle');
        tentacles.forEach((entry, i) => {
            const lag = (i / Math.max(tentacles.length, 1)) * Math.PI;
            entry.group.rotation.x = Math.sin(t * speed * 0.8 + lag) * 0.25;
            entry.group.rotation.z = Math.cos(t * speed * 0.6 + lag) * 0.15;
        });

        if (this.hips) {
            this.hips.position.y = 1.1 + Math.sin(t * speed) * 0.1;
        }
    }

    /** Iterate entries of a given limbType, in definition order. */
    getOrderedPartsOfType(limbType) {
        return Object.values(this.parts)
            .filter(e => e.part && e.part.limbType === limbType && e.group)
            .sort((a, b) => (a.part.order || 0) - (b.part.order || 0));
    }

    forEachPartOfType(limbType, fn) {
        this.getOrderedPartsOfType(limbType).forEach(fn);
    }

    // ------------------------------------------------------------------
    // Lifecycle
    // ------------------------------------------------------------------

    dispose() {
        this.scene.remove(this.root);
        // Cleanup geometries/materials could go here
    }
}
