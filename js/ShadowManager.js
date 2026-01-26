import * as THREE from 'three';

/**
 * ShadowManager
 * Implements a high-fidelity projection shadow system.
 * Projectes box-based hulls from a light source onto the ground plane.
 */
export class ShadowManager {
    constructor(scene) {
        this.scene = scene;
        this.casters = new Map();
        this.nextId = 0;
        this.lightHeightOffset = 1.8;
        this.shadowOpacity = 0.8;

        this.shadowMaterial = new THREE.MeshBasicMaterial({
            color: 0x000000,
            transparent: true,
            opacity: this.shadowOpacity,
            depthWrite: false,
            side: THREE.DoubleSide
        });
    }

    addShadowCaster(config) {
        const id = this.nextId++;
        const isV3 = config.size instanceof THREE.Vector3;
        const caster = {
            id,
            type: config.type || 'box',
            object: config.object || null,
            position: config.position || new THREE.Vector3(),
            size: isV3 ? config.size : new THREE.Vector3(config.size.x, config.height || 1, config.size.y),
            offset: config.offset || (isV3 ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(0, (config.height || 1) / 2, 0)),
            visible: true,
            mesh: null
        };

        if (config.height !== undefined && !isV3) {
            caster.size.y = config.height;
        }

        const geometry = new THREE.BufferGeometry();
        caster.mesh = new THREE.Mesh(geometry, this.shadowMaterial);
        caster.mesh.position.y = 0.005;
        caster.mesh.frustumCulled = false;
        this.scene.add(caster.mesh);

        this.casters.set(id, caster);
        return id;
    }

    removeShadowCaster(id) {
        const caster = this.casters.get(id);
        if (caster) {
            if (caster.mesh) {
                this.scene.remove(caster.mesh);
                caster.mesh.geometry.dispose();
            }
            this.casters.delete(id);
        }
    }

    /**
     * Update a specific caster's properties if they aren't provided via references
     */
    updateCasterParams(id, params) {
        const caster = this.casters.get(id);
        if (caster) {
            if (params.position) caster.position.copy(params.position);
            if (params.size) {
                if (params.size instanceof THREE.Vector3) {
                    caster.size.copy(params.size);
                } else {
                    caster.size.x = params.size.x;
                    caster.size.z = params.size.y;
                }
            }
            if (params.height !== undefined) caster.size.y = params.height;
            if (params.offset) caster.offset.copy(params.offset);
            if (params.visible !== undefined) caster.visible = params.visible;
        }
    }

    update(lightPosition) {
        const lightPos = new THREE.Vector3(
            lightPosition.x,
            lightPosition.y + this.lightHeightOffset,
            lightPosition.z
        );

        this.casters.forEach(caster => {
            if (!caster.visible) {
                if (caster.mesh) caster.mesh.visible = false;
                return;
            }

            if (caster.type === 'head') {
                this.updateHeadShadow(caster, lightPos);
            } else if (caster.type === 'limb') {
                this.updateBoxShadow(caster, lightPos, true);
            } else {
                this.updateBoxShadow(caster, lightPos, false);
            }
        });
    }

    updateBoxShadow(caster, lightPos, isLimb = false) {
        // Shrink dimensions only for limbs to compensate for rounded capsule edges
        const profileScale = isLimb ? 0.85 : 1.0;
        const hw = (caster.size.x / 2) * profileScale;
        const hh = (caster.size.y / 2) * profileScale;
        const hd = (caster.size.z / 2) * profileScale;
        const off = caster.offset;
        
        const localCorners = [
            new THREE.Vector3(off.x - hw, off.y - hh, off.z - hd),
            new THREE.Vector3(off.x + hw, off.y - hh, off.z - hd),
            new THREE.Vector3(off.x + hw, off.y - hh, off.z + hd),
            new THREE.Vector3(off.x - hw, off.y - hh, off.z + hd),
            new THREE.Vector3(off.x - hw, off.y + hh, off.z - hd),
            new THREE.Vector3(off.x + hw, off.y + hh, off.z - hd),
            new THREE.Vector3(off.x + hw, off.y + hh, off.z + hd),
            new THREE.Vector3(off.x - hw, off.y + hh, off.z + hd)
        ];

        const casterWorldPos = new THREE.Vector3();
        if (caster.object) {
            caster.object.updateMatrixWorld();
            caster.object.getWorldPosition(casterWorldPos);
        } else {
            casterWorldPos.copy(caster.position);
        }

        const corners = localCorners.map(lc => {
            if (caster.object) {
                return lc.clone().applyMatrix4(caster.object.matrixWorld);
            } else {
                return lc.clone().add(caster.position);
            }
        });

        const toCaster = new THREE.Vector3().subVectors(casterWorldPos, lightPos).normalize();
        // Offset for the base of the shadow to keep it hidden under the mesh - only for limbs
        const shadowBaseNudge = isLimb ? 0.2 : 0.0; 

        const projected = corners.map((c, i) => {
            const p = this.projectPointToGround(c, lightPos);
            // If it's a bottom corner (0-3), nudge its base projection away from the light source if nudge is set
            if (i < 4 && shadowBaseNudge > 0) {
                p.x += toCaster.x * shadowBaseNudge;
                p.y += toCaster.z * shadowBaseNudge;
            }
            return p;
        });

        const hull = this.getConvexHull(projected);
        this.updateShadowGeometry(caster.mesh, hull);
    }

    updateHeadShadow(caster, lightPos) {
        const worldPos = new THREE.Vector3();
        if (caster.object) {
            caster.object.getWorldPosition(worldPos);
        } else {
            worldPos.copy(caster.position);
        }

        // Standard radius for head shadows
        const headRadius = (caster.size.x / 2);
        
        // Direction from light to head center
        const toHead = new THREE.Vector3().subVectors(worldPos, lightPos).normalize();
        
        // Point on the ground under the head
        const groundPos = new THREE.Vector3(worldPos.x, 0, worldPos.z);
        
        const perp = new THREE.Vector3(-toHead.z, 0, toHead.x).normalize();

        // Thin edge: located at the ground position under the head (keep this tight)
        const p1 = groundPos.clone().add(perp.clone().multiplyScalar(headRadius * 0.9));
        const p2 = groundPos.clone().sub(perp.clone().multiplyScalar(headRadius * 0.9));

        // Wide edge: Projection of the head's center from the light source onto the ground
        const projection = this.projectPointToGround(worldPos, lightPos);
        const projCenter = new THREE.Vector3(projection.x, 0, projection.y);
        
        // Distance from footprint to projected point determines spread
        let dist = groundPos.distanceTo(projCenter);

        // If the head is embedded or very low to the ground, exaggerate the projection
        // so the shadow stretches further behind the head as if the light were more oblique.
        const embedDepth = Math.max(0, 0.2 - worldPos.y); // positive when head is <= ~0.2 above ground
        if (embedDepth > 0) {
            // Push the projected center further away from the footprint along the light-to-head direction
            // increase the push to lengthen the shadow significantly
            const pushAmount = embedDepth * 6.0; // doubled scalar for longer tails
            projCenter.add(toHead.clone().multiplyScalar(pushAmount));

            // Increase effective distance used to compute wide radius moderately
            dist *= (1 + embedDepth * 4.0);
        }

        // Reduce lateral expansion so the trailing edge is longer but less wide
        const lateralScale = 0.6; // further reduced from 0.8 to keep shadows narrower
        const wideRadius = headRadius * (1 + dist * lateralScale); 
        
        // Slightly taper the back so it's narrower than the front
        const backTaper = 1;
        const p3 = projCenter.clone().add(perp.clone().multiplyScalar(wideRadius * backTaper));
        const p4 = projCenter.clone().sub(perp.clone().multiplyScalar(wideRadius * backTaper));

        const hull = [
            new THREE.Vector2(p1.x, p1.z),
            new THREE.Vector2(p2.x, p2.z),
            new THREE.Vector2(p4.x, p4.z),
            new THREE.Vector2(p3.x, p3.z)
        ];
        this.updateShadowGeometry(caster.mesh, hull);
    }

    projectPointToGround(point, lightPos) {
        const direction = new THREE.Vector3().subVectors(point, lightPos);
        
        // Safety: if point is above light, push shadow far away
        if (point.y >= lightPos.y - 0.05) {
            const farPoint = lightPos.clone().add(direction.normalize().multiplyScalar(50));
            return new THREE.Vector2(farPoint.x, farPoint.z);
        }
        
        const t = -lightPos.y / direction.y;
        const shadowPoint = new THREE.Vector3(
            lightPos.x + direction.x * t,
            0,
            lightPos.z + direction.z * t
        );
        
        return new THREE.Vector2(shadowPoint.x, shadowPoint.z);
    }

    getConvexHull(points) {
        if (points.length <= 2) return points;
        const pts = points.slice().sort((a, b) => a.x !== b.x ? a.x - b.x : a.y - b.y);
        
        const cross = (a, b, o) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

        const lower = [];
        for (let p of pts) {
            while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
                lower.pop();
            }
            lower.push(p);
        }

        const upper = [];
        for (let i = pts.length - 1; i >= 0; i--) {
            let p = pts[i];
            while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
                upper.pop();
            }
            upper.push(p);
        }

        lower.pop();
        upper.pop();
        return lower.concat(upper);
    }

    updateShadowGeometry(mesh, v) {
        if (v.length < 3) {
            mesh.visible = false;
            return;
        }
        mesh.visible = true;

        const positions = [];
        // Triangle fan from index 0
        for (let i = 1; i < v.length - 1; i++) {
            positions.push(v[0].x, 0, v[0].y);
            positions.push(v[i].x, 0, v[i].y);
            positions.push(v[i+1].x, 0, v[i+1].y);
        }
        
        mesh.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
        mesh.geometry.attributes.position.needsUpdate = true;
        mesh.geometry.computeBoundingSphere();
    }

    /**
     * Convenience helper used by objects that want to update a caster's projected shadow
     * with simpler parameters (position, orientation and a rectangular size). This wraps
     * updateCasterParams and internally updates the caster's mesh transform so the
     * projected shadow corresponds to the given visual parameters.
     *
     * @param {number} id - caster id returned from addShadowCaster
     * @param {THREE.Vector3} position - world-space origin of the caster object
     * @param {number} angle - orientation angle in radians (rotation around Y)
     * @param {number} width - visual width of the caster on the ground
     * @param {number} length - visual length of the caster on the ground
     * @param {boolean} visible - whether shadow should be visible
     */
    updateShadow(id, position, angle = 0, width = 1, length = 1, visible = true) {
        const caster = this.casters.get(id);
        if (!caster) return;

        // Update basic params used for projection
        caster.position.copy(position || caster.position);
        caster.size.x = Math.max(0.001, width);
        caster.size.z = Math.max(0.001, length);
        caster.visible = !!visible;

        // If the caster mesh exists, position it near the provided position and apply a flat rotation.
        if (caster.mesh) {
            caster.mesh.position.set(caster.position.x, 0.005, caster.position.z);
            // store rotation on userData for any debug/consumers (not used by projection math directly)
            caster.mesh.userData._shadowAngle = angle;
        }
    }

    clear() {
        this.casters.forEach(caster => {
            this.scene.remove(caster.mesh);
            caster.mesh.geometry.dispose();
        });
        this.casters.clear();
        this.nextId = 0;
    }

    dispose() {
        this.clear();
        this.shadowMaterial.dispose();
    }
}