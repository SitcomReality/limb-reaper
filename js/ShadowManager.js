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
        const caster = {
            id,
            // References to objects or direct values
            object: config.object || null, // Optional source object
            position: config.position || new THREE.Vector3(),
            size: config.size || new THREE.Vector2(1, 1),
            height: config.height || 1,
            groundDistance: config.groundDistance || (() => 0),
            visible: true,
            mesh: null
        };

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
            if (params.size) caster.size.copy(params.size);
            if (params.height !== undefined) caster.height = params.height;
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
                caster.mesh.visible = false;
                return;
            }

            const pos = caster.object ? caster.object.position : caster.position;
            const groundDist = typeof caster.groundDistance === 'function' 
                ? caster.groundDistance() 
                : (caster.groundDistance || 0);
            
            const hw = caster.size.x / 2;
            const hd = caster.size.y / 2;
            const h = caster.height;
            
            // 8 corners of the bounding box
            // If caster is backed by an object that may be rotated (e.g. limbs),
            // construct the corners using the object's world rotation so the projected
            // shadow reflects the actual footprint from the light's perspective.
            let corners = [];

            if (caster.object) {
                // World position and quaternion of source object
                const worldPos = new THREE.Vector3();
                caster.object.getWorldPosition(worldPos);
                const worldQuat = new THREE.Quaternion();
                caster.object.getWorldQuaternion(worldQuat);

                // Local ground-projected axes from object's orientation
                const xAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(worldQuat).setY(0).normalize();
                const zAxis = new THREE.Vector3(0, 0, 1).applyQuaternion(worldQuat).setY(0).normalize();

                // Half extents in world-space along those axes
                const hx = hw;
                const hz = hd;

                // bottom four corners (at groundDist)
                const b0 = worldPos.clone().add(xAxis.clone().multiplyScalar(-hx)).add(zAxis.clone().multiplyScalar(-hz));
                const b1 = worldPos.clone().add(xAxis.clone().multiplyScalar(hx)).add(zAxis.clone().multiplyScalar(-hz));
                const b2 = worldPos.clone().add(xAxis.clone().multiplyScalar(hx)).add(zAxis.clone().multiplyScalar(hz));
                const b3 = worldPos.clone().add(xAxis.clone().multiplyScalar(-hx)).add(zAxis.clone().multiplyScalar(hz));

                // top four corners (at groundDist + height)
                const topOffset = new THREE.Vector3(0, h, 0);
                const t0 = b0.clone().add(topOffset);
                const t1 = b1.clone().add(topOffset);
                const t2 = b2.clone().add(topOffset);
                const t3 = b3.clone().add(topOffset);

                // Ensure y is set to groundDistance / world (use provided groundDist)
                b0.y = groundDist; b1.y = groundDist; b2.y = groundDist; b3.y = groundDist;
                t0.y = groundDist + h; t1.y = groundDist + h; t2.y = groundDist + h; t3.y = groundDist + h;

                corners = [b0, b1, b2, b3, t0, t1, t2, t3];
            } else {
                corners = [
                    new THREE.Vector3(pos.x - hw, groundDist, pos.z - hd),
                    new THREE.Vector3(pos.x + hw, groundDist, pos.z - hd),
                    new THREE.Vector3(pos.x + hw, groundDist, pos.z + hd),
                    new THREE.Vector3(pos.x - hw, groundDist, pos.z + hd),
                    new THREE.Vector3(pos.x - hw, groundDist + h, pos.z - hd),
                    new THREE.Vector3(pos.x + hw, groundDist + h, pos.z - hd),
                    new THREE.Vector3(pos.x + hw, groundDist + h, pos.z + hd),
                    new THREE.Vector3(pos.x - hw, groundDist + h, pos.z + hd)
                ];
            }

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