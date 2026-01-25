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
        // For non-limb casters, keep the original box-based projection (unchanged)
        if (!isLimb) {
            // Shrink dimensions only for limbs to compensate for rounded capsule edges
            const profileScale = 1.0;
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

            const projected = corners.map((c, i) => {
                const p = this.projectPointToGround(c, lightPos);
                return p;
            });

            const hull = this.getConvexHull(projected);
            this.updateShadowGeometry(caster.mesh, hull);
            return;
        }

        // Limb-specific projection:
        // Build a compact capsule-like footprint on the ground, shrink it, and nudge the near edge
        // toward the caster so the "front" of the shadow is hidden beneath the limb.

        // Determine world-space axis and endpoints for the limb capsule (assume caster.size.z is capsule length)
        const halfLen = (caster.size.z / 2) || 0.1;
        const radius = (caster.size.x / 2) || 0.1;
        const profileScale = 0.78; // stronger shrink for limb profile
        const effectiveRadius = radius * profileScale;

        // Compute the two endpoints in world space along local Z (capsule major axis)
        const localA = new THREE.Vector3(0, 0, -halfLen).add(caster.offset || new THREE.Vector3());
        const localB = new THREE.Vector3(0, 0, halfLen).add(caster.offset || new THREE.Vector3());

        let worldA = localA.clone();
        let worldB = localB.clone();

        if (caster.object) {
            caster.object.updateMatrixWorld();
            worldA.applyMatrix4(caster.object.matrixWorld);
            worldB.applyMatrix4(caster.object.matrixWorld);
        } else {
            worldA.add(caster.position);
            worldB.add(caster.position);
        }

        // Project the center and the two endpoints onto the ground relative to light
        const centerWorld = new THREE.Vector3().addVectors(worldA, worldB).multiplyScalar(0.5);
        const projCenter2 = this.projectPointToGround(centerWorld, lightPos);
        const projA2 = this.projectPointToGround(worldA, lightPos);
        const projB2 = this.projectPointToGround(worldB, lightPos);

        const projCenter = new THREE.Vector3(projCenter2.x, 0, projCenter2.y);
        const projA = new THREE.Vector3(projA2.x, 0, projA2.y);
        const projB = new THREE.Vector3(projB2.x, 0, projB2.y);

        // Axis on ground from A to B
        const axis = new THREE.Vector3().subVectors(projB, projA).normalize();
        if (axis.length() < 1e-4) {
            // Fallback to small square if axis degenerate
            const fallback = [
                new THREE.Vector2(projCenter.x - effectiveRadius, projCenter.z - effectiveRadius),
                new THREE.Vector2(projCenter.x + effectiveRadius, projCenter.z - effectiveRadius),
                new THREE.Vector2(projCenter.x + effectiveRadius, projCenter.z + effectiveRadius),
                new THREE.Vector2(projCenter.x - effectiveRadius, projCenter.z + effectiveRadius)
            ];
            this.updateShadowGeometry(caster.mesh, fallback);
            return;
        }

        // Perpendicular on ground
        const perp = new THREE.Vector3(-axis.z, 0, axis.x).normalize();

        // Determine a nudge (move the near/front edge away toward caster to hide front rim)
        const lightToCaster = new THREE.Vector3().subVectors(centerWorld, lightPos).normalize();
        // Compute which end is closer to light (the "front" that would poke out)
        const distA = worldA.distanceTo(lightPos);
        const distB = worldB.distanceTo(lightPos);
        const front = distA < distB ? projA : projB;
        const back = distA < distB ? projB : projA;

        // Nudge amount scaled by radius and light incidence
        const nudgeAmt = Math.min(0.35, effectiveRadius * 0.8);

        // Create four core points forming an elongated capsule quad (two long edges)
        // But to hide the front half, collapse the front edge slightly under the caster by nudging it toward center
        const frontEdgeCenter = front.clone().add(lightToCaster.clone().setY(0).normalize().multiplyScalar(nudgeAmt));
        const backEdgeCenter = back.clone();

        // Build polygon points: back-left, back-right, front-right (nudged), front-left (nudged)
        const bl = backEdgeCenter.clone().add(perp.clone().multiplyScalar(effectiveRadius));
        const br = backEdgeCenter.clone().add(perp.clone().multiplyScalar(-effectiveRadius));
        const fr = frontEdgeCenter.clone().add(perp.clone().multiplyScalar(-effectiveRadius * 0.6));
        const fl = frontEdgeCenter.clone().add(perp.clone().multiplyScalar(effectiveRadius * 0.6));

        // Also add small semicircular caps as extra points for hull stability
        const capCount = 4;
        const extra = [];
        for (let i = 0; i <= capCount; i++) {
            const a = (i / capCount) * Math.PI; // semicircle
            const dir = perp.clone().multiplyScalar(Math.cos(a)).add(axis.clone().multiplyScalar(Math.sin(a)));
            const pt = backEdgeCenter.clone().add(dir.multiplyScalar(effectiveRadius * 0.9));
            extra.push(new THREE.Vector2(pt.x, pt.z));
        }

        const pts = [
            new THREE.Vector2(bl.x, bl.z),
            new THREE.Vector2(br.x, br.z),
            new THREE.Vector2(fr.x, fr.z),
            new THREE.Vector2(fl.x, fl.z),
            ...extra
        ];

        const hull = this.getConvexHull(pts.map(p => new THREE.Vector2(p.x, p.y)));
        // getConvexHull expects objects with x/y; our pts are already that shape (Vec2) so pass through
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

        // Thin edge: located at the ground position under the head
        const p1 = groundPos.clone().add(perp.clone().multiplyScalar(headRadius));
        const p2 = groundPos.clone().sub(perp.clone().multiplyScalar(headRadius));

        // Wide edge: Projection of the head's center from the light source onto the ground
        const projection = this.projectPointToGround(worldPos, lightPos);
        const projCenter = new THREE.Vector3(projection.x, 0, projection.y);
        
        // Distance from footprint to projected point determines spread
        const dist = groundPos.distanceTo(projCenter);
        const wideRadius = headRadius * (1 + dist * 1.2); 
        
        const p3 = projCenter.clone().add(perp.clone().multiplyScalar(wideRadius));
        const p4 = projCenter.clone().sub(perp.clone().multiplyScalar(wideRadius));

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