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
            } else {
                this.updateBoxShadow(caster, lightPos);
            }
        });
    }

    updateBoxShadow(caster, lightPos) {
        const hw = caster.size.x / 2;
        const hh = caster.size.y / 2;
        const hd = caster.size.z / 2;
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

        const corners = localCorners.map(lc => {
            if (caster.object) {
                caster.object.updateMatrixWorld();
                return lc.applyMatrix4(caster.object.matrixWorld);
            } else {
                return lc.add(caster.position);
            }
        });

        const projected = corners.map(c => this.projectPointToGround(c, lightPos));
        const hull = this.getConvexHull(projected);
        this.updateShadowGeometry(caster.mesh, hull);
    }

    updateHeadShadow(caster, lightPos) {
        // Head is treated as a sphere or square box.
        // We create a trapezoid starting from the head's position projected on ground.

        const worldPos = new THREE.Vector3();
        if (caster.object) {
            // Ensure object's world matrix is up-to-date so projected points match visual placement
            if (typeof caster.object.updateMatrixWorld === 'function') {
                caster.object.updateMatrixWorld();
            }
            caster.object.getWorldPosition(worldPos);
        } else {
            worldPos.copy(caster.position);
        }

        const headRadius = Math.max(0.0001, caster.size.x / 2);

        // Direction from light to head (horizontal only for width calc)
        const lightToHead = new THREE.Vector3().subVectors(worldPos, lightPos);
        const distance = lightToHead.length();

        // If the head is exactly at the light position (rare), nudge to avoid degenerate math
        if (distance < 1e-4) {
            lightToHead.set(0, 0, 1);
        }

        // Find perpendicular vector in XZ plane
        const perp = new THREE.Vector3(-lightToHead.z, 0, lightToHead.x).normalize();
        
        // "Thin" edge: Diameter of head at its current position, projected to ground
        const p1 = worldPos.clone().add(perp.clone().multiplyScalar(headRadius));
        const p2 = worldPos.clone().sub(perp.clone().multiplyScalar(headRadius));
        
        const proj1 = this.projectPointToGround(p1, lightPos);
        const proj2 = this.projectPointToGround(p2, lightPos);

        // "Wide" edge: Derived from distance. We simulate the light spreading.
        const shadowVector1 = new THREE.Vector3().subVectors(p1, lightPos).normalize();
        const shadowVector2 = new THREE.Vector3().subVectors(p2, lightPos).normalize();

        // Extend the shadow out to create a visible trapezoid
        const shadowLength = Math.max(5, distance * 1.5);
        const p3 = p1.clone().add(shadowVector1.multiplyScalar(shadowLength));
        const p4 = p2.clone().add(shadowVector2.multiplyScalar(shadowLength));
        
        const proj3 = this.projectPointToGround(p3, lightPos);
        const proj4 = this.projectPointToGround(p4, lightPos);

        // Defensive: ensure projected points are finite and distinct enough to form a polygon
        const hull = [proj1, proj2, proj4, proj3].filter(pt => Number.isFinite(pt.x) && Number.isFinite(pt.y));
        // If degenerate, bail out gracefully (hide mesh)
        if (hull.length < 3) {
            this.updateShadowGeometry(caster.mesh, []);
            return;
        }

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