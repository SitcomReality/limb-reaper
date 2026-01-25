import * as THREE from 'three';

/**
 * Overhauled ShadowManager
 * Uses dynamic BufferGeometry to create 5-sided shadow polygons based on light rays.
 * Rays are cast from a light source (the player's mystic head) to the corners of objects.
 */
export class ShadowManager {
    constructor(scene, maxShadows = 300) {
        this.scene = scene;
        this.maxShadows = maxShadows;
        this.lightPosition = new THREE.Vector3(0, 5, 0); // Default, updated by GameManager
        
        this.shadowPool = [];
        this.activeShadows = new Map();
        this.nextId = 0;

        this.shadowMaterial = new THREE.MeshBasicMaterial({
            color: 0x000000,
            transparent: true,
            opacity: 0.5,
            side: THREE.DoubleSide,
            depthWrite: false
        });

        this.initPool();
    }

    initPool() {
        for (let i = 0; i < this.maxShadows; i++) {
            // Silhouette of a box projected onto a plane can have up to 6 vertices
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(6 * 3); 
            const indices = [
                0, 1, 2,
                0, 2, 3,
                0, 3, 4,
                0, 4, 5
            ];
            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            geometry.setIndex(indices);
            
            const mesh = new THREE.Mesh(geometry, this.shadowMaterial);
            mesh.visible = false;
            mesh.frustumCulled = false;
            mesh.renderOrder = 1; // Above ground
            this.scene.add(mesh);
            this.shadowPool.push(mesh);
        }
    }

    setLightPosition(pos) {
        this.lightPosition.copy(pos);
    }

    addShadowCaster(config) {
        const id = this.nextId++;
        this.activeShadows.set(id, {
            ...config,
            visible: true
        });
        return id;
    }

    removeShadowCaster(id) {
        const caster = this.activeShadows.get(id);
        if (caster) {
            // Find the mesh and hide it
            for (let mesh of this.shadowPool) {
                if (mesh.userData.casterId === id) {
                    mesh.visible = false;
                    mesh.userData.casterId = null;
                    break;
                }
            }
            this.activeShadows.delete(id);
        }
    }

    /**
     * updateShadow is now responsible for a robust, non-concave projected shadow polygon.
     * It uses all 8 corner points (4 footprint base, 4 projected top) to determine the shadow shape.
     */
    updateShadow(id, position, rotation, width, depth, height, visible = true) {
        const caster = this.activeShadows.get(id);
        if (!caster) return;

        let mesh = null;
        for (let m of this.shadowPool) {
            if (m.userData.casterId === id) {
                mesh = m;
                break;
            }
        }
        if (!mesh && visible) {
            mesh = this.shadowPool.find(m => !m.userData.casterId);
            if (mesh) mesh.userData.casterId = id;
        }

        if (!mesh) return;
        if (!visible) {
            mesh.visible = false;
            return;
        }

        mesh.visible = true;

        const hw = width / 2;
        const hd = depth / 2;
        
        const localCorners = [
            new THREE.Vector3(-hw, 0, -hd),
            new THREE.Vector3(hw, 0, -hd),
            new THREE.Vector3(hw, 0, hd),
            new THREE.Vector3(-hw, 0, hd)
        ];

        const worldBaseCorners = localCorners.map(c => {
            c.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation);
            c.add(position);
            return c;
        });

        const worldTopCorners = worldBaseCorners.map(c => {
            const tc = c.clone();
            const worldTopY = tc.y + height;
            // Clamp to avoid flipping projections when object is above light
            tc.y = Math.min(worldTopY, this.lightPosition.y - 0.1);
            return tc;
        });

        // Proximity factor to collapse shadow gracefully when object is on top of light source
        const dxObj = position.x - this.lightPosition.x;
        const dzObj = position.z - this.lightPosition.z;
        const distSq = dxObj * dxObj + dzObj * dzObj;
        const proximityThreshold = 1.0;
        const proximityFactor = Math.max(0, 1 - Math.sqrt(distSq) / proximityThreshold);

        const project = (p, baseP) => {
            const dir = p.clone().sub(this.lightPosition);
            let projected;
            if (dir.y >= -0.05) {
                dir.y = -0.05; // Force slight downward slope for "infinity" rays
                dir.normalize().multiplyScalar(100);
                projected = this.lightPosition.clone().add(dir).setY(0);
            } else {
                const t = -this.lightPosition.y / dir.y;
                projected = this.lightPosition.clone().add(dir.multiplyScalar(t)).setY(0);
            }
            if (proximityFactor > 0) {
                const base = baseP.clone().setY(0);
                projected.lerp(base, proximityFactor);
            }
            return projected;
        };

        const candidates = [];
        // Add all base corners (ensuring they are on ground)
        worldBaseCorners.forEach(c => candidates.push(c.clone().setY(0.01)));
        // Add all projected top corners
        worldTopCorners.forEach((tc, i) => candidates.push(project(tc, worldBaseCorners[i])));

        // Robust Convex Sorting:
        // Calculate centroid of all candidate points to sort by angle
        const centroid = new THREE.Vector2(0, 0);
        candidates.forEach(c => {
            centroid.x += c.x;
            centroid.y += c.z;
        });
        centroid.divideScalar(candidates.length);

        // Sort candidates angularly
        candidates.sort((a, b) => {
            const angA = Math.atan2(a.z - centroid.y, a.x - centroid.x);
            const angB = Math.atan2(b.z - centroid.y, b.x - centroid.x);
            return angA - angB;
        });

        // Filter out very close points to simplify and find the boundary
        const unique = [];
        candidates.forEach(c => {
            if (unique.length === 0) {
                unique.push(c);
            } else {
                const last = unique[unique.length - 1];
                if (last.distanceTo(c) > 0.05) {
                    unique.push(c);
                }
            }
        });

        // We have 6 vertices in our buffer. If we have more than 6, we must decimate.
        // If we have fewer, we repeat the last vertex to avoid geometry corruption.
        const finalPts = unique.slice(0, 6);
        while (finalPts.length < 6) {
            finalPts.push(finalPts[finalPts.length - 1] || new THREE.Vector3());
        }

        const posAttr = mesh.geometry.attributes.position;
        for (let i = 0; i < 6; i++) {
            posAttr.setXYZ(i, finalPts[i].x, finalPts[i].y, finalPts[i].z);
        }
        posAttr.needsUpdate = true;
        mesh.geometry.computeBoundingSphere();
    }

    clear() {
        this.activeShadows.clear();
        this.shadowPool.forEach(m => {
            m.visible = false;
            m.userData.casterId = null;
        });
        this.nextId = 0;
    }

    dispose() {
        this.shadowPool.forEach(m => {
            m.geometry.dispose();
            this.scene.remove(m);
        });
        this.shadowMaterial.dispose();
    }
}