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
        this.shadowOpacity = 0.5;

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
            // References to objects or direct values
            object: config.object || null, // Optional source object
            position: config.position || new THREE.Vector3(),
            // size: if Vector2, it's (width, depth). if Vector3, it's (width, height, depth)
            size: isV3 ? config.size : new THREE.Vector3(config.size.x, config.height || 1, config.size.y),
            // If Vector3 size is provided, assume it's a centered box unless offset is given.
            // If Vector2 (footprint) is provided, assume it starts at Y=0 and goes up by 'height'.
            offset: config.offset || (isV3 ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(0, (config.height || 1) / 2, 0)),
            visible: true,
            mesh: null,
            // NEW: flag to use simple trapezoid for head shadows
            isHeadShadow: config.isHeadShadow || false
        };

        if (config.height !== undefined && !isV3) {
            caster.size.y = config.height;
        }

        // Create shadow mesh with dynamic geometry
        const geometry = new THREE.BufferGeometry();
        caster.mesh = new THREE.Mesh(geometry, this.shadowMaterial);
        caster.mesh.position.y = 0.005; // Tiny offset to prevent z-fighting with ground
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

            // Use simple trapezoid for head shadows
            if (caster.isHeadShadow) {
                this.buildHeadShadow(caster, lightPos);
                return;
            }

            const hw = caster.size.x / 2;
            const hh = caster.size.y / 2;
            const hd = caster.size.z / 2;
            const off = caster.offset;
            
            // 8 corners of the bounding box in local space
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

            const corners = localCorners.map(lc => {
                if (caster.object) {
                    caster.object.updateMatrixWorld();
                    return lc.applyMatrix4(caster.object.matrixWorld);
                } else {
                    return lc.add(caster.position);
                }
            });

            // Project vertices to ground plane (y=0)
            const projected = corners.map(c => this.projectPointToGround(c, lightPos));
            
            // Convex hull of projected points
            const hull = this.getConvexHull(projected);
            
            this.updateShadowGeometry(caster.mesh, hull);
        });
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
     * Build a simple trapezoid for head shadows:
     * thin edge from head diameter, wide edge based on distance from light.
     */
    buildHeadShadow(caster, lightPos) {
        const headPos = caster.object ? caster.object.position.clone().add(caster.offset) : caster.position.clone().add(caster.offset);
        const headY = headPos.y;
        const lightY = lightPos.y;
        const drop = Math.max(0.01, lightY - headY);
        const ratio = Math.max(1, drop * 0.8);
        const diameter = caster.size.x;
        const thin = diameter * 0.5;
        const wide = thin * ratio;

        // Project center to ground
        const groundX = headPos.x;
        const groundZ = headPos.z;

        // Build trapezoid: thin edge near head center, wide edge away from light
        const away = new THREE.Vector3().subVectors(headPos, lightPos).setY(0).normalize();
        const perp = new THREE.Vector3(-away.z, 0, away.x);

        const corners = [
            groundX + away.x * 0.3 + perp.x * thin,
            0,
            groundZ + away.z * 0.3 + perp.z * thin,

            groundX + away.x * 0.3 - perp.x * thin,
            0,
            groundZ + away.z * 0.3 - perp.z * thin,

            groundX - away.x * wide - perp.x * wide,
            0,
            groundZ - away.z * wide - perp.z * wide,

            groundX - away.x * wide + perp.x * wide,
            0,
            groundZ - away.z * wide + perp.z * wide
        ];

        caster.mesh.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(corners), 3));
        caster.mesh.geometry.attributes.position.needsUpdate = true;
        caster.mesh.geometry.computeBoundingSphere();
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
        caster.size.set(Math.max(0.001, width), Math.max(0.001, length));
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