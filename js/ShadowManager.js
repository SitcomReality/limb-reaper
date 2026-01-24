import * as THREE from 'three';

export class ShadowManager {
    constructor(scene, maxShadows = 200) {
        this.scene = scene;
        this.maxShadows = maxShadows;
        this.shadowCasters = new Map();
        this.nextId = 0;
        
        // Light source position (player's head)
        this.lightPos = new THREE.Vector3(0, 2, 0);
        
        // Create shared shadow geometry (circle for smoother shadows)
        const shadowGeo = new THREE.CircleGeometry(0.5, 32);
        shadowGeo.rotateX(-Math.PI / 2);
        
        // Single material for all shadows
        const shadowMat = new THREE.MeshBasicMaterial({
            color: 0x000000,
            transparent: true,
            opacity: 0.7,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        
        // Use instanced mesh for performance
        this.instancedMesh = new THREE.InstancedMesh(shadowGeo, shadowMat, maxShadows);
        this.instancedMesh.renderOrder = 0;
        this.instancedMesh.count = 0;
        this.instancedMesh.frustumCulled = false;
        this.scene.add(this.instancedMesh);
        
        this.dummy = new THREE.Object3D();
    }
    
    setLightPosition(x, y, z) {
        this.lightPos.set(x, y, z);
    }
    
    addShadowCaster(config) {
        const id = this.nextId++;
        this.shadowCasters.set(id, {
            ...config,
            instanceIndex: this.instancedMesh.count
        });
        this.instancedMesh.count++;
        return id;
    }
    
    removeShadowCaster(id) {
        const caster = this.shadowCasters.get(id);
        if (!caster) return;
        
        const lastIndex = this.instancedMesh.count - 1;
        if (caster.instanceIndex !== lastIndex) {
            for (const [otherId, other] of this.shadowCasters) {
                if (other.instanceIndex === lastIndex) {
                    other.instanceIndex = caster.instanceIndex;
                    break;
                }
            }
        }
        
        this.shadowCasters.delete(id);
        this.instancedMesh.count--;
    }
    
    updateShadow(id, objectPos, objectHeight, objectWidth, objectDepth, groundGap = 0, visible = true) {
        const caster = this.shadowCasters.get(id);
        if (!caster) return;
        
        if (!visible) {
            this.dummy.position.set(0, -1000, 0);
            this.dummy.scale.set(0.01, 1, 0.01);
        } else {
            const L = this.lightPos;
            
            // 1. Calculate Base Projection (S_base)
            // The point on the ground cast by the bottom of the object (or floating base)
            const baseY = objectPos.y + groundGap;
            const V_base = new THREE.Vector3(objectPos.x - L.x, baseY - L.y, objectPos.z - L.z);
            
            // Intersect with ground (y=0)
            // t = -L.y / V.y. Clamp positive to ensure forward projection.
            let t_base = (Math.abs(V_base.y) > 0.001) ? -L.y / V_base.y : 0;
            t_base = Math.max(0, t_base);
            
            const S_baseX = L.x + t_base * V_base.x;
            const S_baseZ = L.z + t_base * V_base.z;

            // 2. Calculate Top Projection (S_top)
            // Clamp top height so it doesn't exceed light height (which causes infinite shadows)
            // We use a virtual top slightly below light level for stable projection
            const realTopY = baseY + objectHeight;
            const effectiveTopY = Math.min(realTopY, L.y - 0.2); 
            
            const V_top = new THREE.Vector3(objectPos.x - L.x, effectiveTopY - L.y, objectPos.z - L.z);
            let t_top = (Math.abs(V_top.y) > 0.001) ? -L.y / V_top.y : 0;
            t_top = Math.max(0, t_top);
            
            let S_topX = L.x + t_top * V_top.x;
            let S_topZ = L.z + t_top * V_top.z;

            // Vector representing the shadow spine on the ground
            let spineX = S_topX - S_baseX;
            let spineZ = S_topZ - S_baseZ;
            let spineLen = Math.sqrt(spineX*spineX + spineZ*spineZ);
            
            // Clamp maximal shadow length to prevent artifacts
            const MAX_SHADOW_LEN = 15;
            if (spineLen > MAX_SHADOW_LEN) {
                const ratio = MAX_SHADOW_LEN / spineLen;
                spineX *= ratio;
                spineZ *= ratio;
                S_topX = S_baseX + spineX;
                S_topZ = S_baseZ + spineZ;
                spineLen = MAX_SHADOW_LEN;
            }

            // 3. Construct Transform
            // Position is midpoint of the spine
            const centerX = (S_baseX + S_topX) / 2;
            const centerZ = (S_baseZ + S_topZ) / 2;
            const angle = Math.atan2(spineZ, spineX);
            
            // Use width/depth to determine shadow thickness
            const thickness = Math.max(objectWidth, objectDepth || objectWidth);
            
            // Scale: X is along spine (Length + Thickness for rounded caps), Z is Thickness
            const scaleX = spineLen + thickness;
            const scaleZ = thickness;

            this.dummy.position.set(centerX, 0.015, centerZ);
            this.dummy.rotation.y = -angle; // Rotate to align X-axis with spine
            this.dummy.scale.set(scaleX, 1, scaleZ);
        }
        
        this.dummy.updateMatrix();
        this.instancedMesh.setMatrixAt(caster.instanceIndex, this.dummy.matrix);
        this.instancedMesh.instanceMatrix.needsUpdate = true;
    }
    
    clear() {
        this.shadowCasters.clear();
        this.instancedMesh.count = 0;
        this.nextId = 0;
    }
    
    dispose() {
        this.scene.remove(this.instancedMesh);
        this.instancedMesh.geometry.dispose();
        this.instancedMesh.material.dispose();
    }
}