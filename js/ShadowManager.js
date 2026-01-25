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
            // Create a 5-vertex polygon geometry (fan of 3 triangles)
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(5 * 3); // 5 vertices, 3 components each
            const indices = [
                0, 1, 2,
                0, 2, 3,
                0, 3, 4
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
     * updateShadow is now responsible for the complex 5-point shadow geometry.
     * @param {number} id 
     * @param {THREE.Vector3} position - Bottom center of object
     * @param {number} rotation - Object Y rotation
     * @param {number} width - Object width (x-axis)
     * @param {number} depth - Object depth (z-axis)
     * @param {number} height - Object height
     * @param {boolean} visible 
     */
    updateShadow(id, position, rotation, width, depth, height, visible = true) {
        const caster = this.activeShadows.get(id);
        if (!caster) return;

        // Find available mesh from pool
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

        // Calculate 8 corners of the bounding box
        const hw = width / 2;
        const hd = depth / 2;
        
        // Footprint corners in local space
        const localCorners = [
            new THREE.Vector3(-hw, 0, -hd),
            new THREE.Vector3(hw, 0, -hd),
            new THREE.Vector3(hw, 0, hd),
            new THREE.Vector3(-hw, 0, hd)
        ];

        // World corners
        const worldCorners = localCorners.map(c => {
            c.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation);
            c.add(position);
            return c;
        });

        const topCorners = worldCorners.map(c => {
            const tc = c.clone();
            // Clamp absolute world height to just below the light source to prevent projection flipping
            const worldTopY = tc.y + height;
            tc.y = Math.min(worldTopY, this.lightPosition.y - 0.1);
            return tc;
        });

        // Calculate proximity to light source to avoid infinite stretching and floating point glitches
        const dxObj = position.x - this.lightPosition.x;
        const dzObj = position.z - this.lightPosition.z;
        const distSq = dxObj * dxObj + dzObj * dzObj;
        const proximityThreshold = 1.2;
        const proximityFactor = Math.max(0, 1 - Math.sqrt(distSq) / proximityThreshold);

        // 1. Identify the two lateral edges of the footprint from the light's perspective
        // We calculate angles relative to light to find the "outer" bounds
        const light2D = new THREE.Vector2(this.lightPosition.x, this.lightPosition.z);
        const cornerAngles = worldCorners.map(c => {
            const diff = new THREE.Vector2(c.x, c.z).sub(light2D);
            return Math.atan2(diff.y, diff.x);
        });

        // Handle wrap-around for sorting angles
        let sortedIndices = [0, 1, 2, 3].sort((a, b) => cornerAngles[a] - cornerAngles[b]);
        
        // Check if the range bridges the -PI/PI gap
        const diffMaxMin = cornerAngles[sortedIndices[3]] - cornerAngles[sortedIndices[0]];
        if (diffMaxMin > Math.PI) {
            // Find largest gap between adjacent angles
            let maxGap = -1;
            let gapIndex = -1;
            for(let i=0; i<4; i++) {
                const a1 = cornerAngles[sortedIndices[i]];
                const a2 = cornerAngles[sortedIndices[(i+1)%4]];
                let gap = a2 - a1;
                if (gap < 0) gap += Math.PI * 2;
                if (gap > maxGap) {
                    maxGap = gap;
                    gapIndex = i;
                }
            }
            // The lateral corners are indices (gapIndex + 1) and gapIndex
            sortedIndices = [
                sortedIndices[(gapIndex + 1) % 4],
                sortedIndices[(gapIndex + 2) % 4],
                sortedIndices[(gapIndex + 3) % 4],
                sortedIndices[gapIndex]
            ];
        }

        const leftFootprintIdx = sortedIndices[0];
        const rightFootprintIdx = sortedIndices[3];
        const lateralLeft = worldCorners[leftFootprintIdx];
        const lateralRight = worldCorners[rightFootprintIdx];

        // 2. Identify the 3 far top corners to project
        // These are the top corners corresponding to the indices 0, 1, 2 in our sorted view order (skipping the one "inside")
        // No, actually it's indices 0, 1, 2 or 1, 2, 3 depending on distance.
        // User specifically said "Only three of the rays cast at the top... one raycast will always go inside".
        // In a sorted angle view (0..3), 0 and 3 are lateral. The ones "between" them from the light's side are "inside".
        // The one that is the silhoutte from the TOP is the one that is FURTHEST from the light.
        // Let's just project 0, Far1, Far2, 3? That's 4 points.
        // Let's follow: "5-sided shapes": 2 lateral footprint + 3 projected top.
        const topIdx1 = sortedIndices[0];
        const topIdx2 = sortedIndices[1]; // One of the far ones
        const topIdx3 = sortedIndices[2]; // The other far one
        const topIdx4 = sortedIndices[3];

        // Actually, for 5 points, we take lateral footprints, and project the 3 corners that form the silhouette.
        // If we have indices 0, 1, 2, 3 sorted by angle:
        // Silhouette corners (top): 0, 1, 2, 3? No, that's 4.
        // If we use 3 top rays:
        const project = (p, originalFootprint) => {
            const dir = p.clone().sub(this.lightPosition);
            let projected;
            if (dir.y >= -0.01) {
                // Ray is flat or up, extend infinitely
                dir.normalize().multiplyScalar(100);
                projected = this.lightPosition.clone().add(dir).setY(0);
            } else {
                const t = -this.lightPosition.y / dir.y;
                projected = this.lightPosition.clone().add(dir.multiplyScalar(t)).setY(0);
            }

            // Shrink toward footprint base when close to light source to avoid glitching
            if (proximityFactor > 0) {
                const base = originalFootprint.clone().setY(0);
                projected.lerp(base, proximityFactor);
            }
            return projected;
        };

        const v1 = lateralLeft.clone().setY(0.01);
        const v2 = project(topCorners[topIdx1], worldCorners[topIdx1]);
        const v3 = project(topCorners[sortedIndices[1]], worldCorners[sortedIndices[1]]); 
        const v4 = project(topCorners[topIdx4], worldCorners[topIdx4]);
        const v5 = lateralRight.clone().setY(0.01);

        // Update vertex buffer
        const posAttr = mesh.geometry.attributes.position;
        const pts = [v1, v2, v3, v4, v5];
        for (let i = 0; i < 5; i++) {
            posAttr.setXYZ(i, pts[i].x, pts[i].y, pts[i].z);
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