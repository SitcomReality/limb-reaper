import * as THREE from 'three';

export class ShadowManager {
    constructor(scene, maxShadows = 200) {
        this.scene = scene;
        this.maxShadows = maxShadows;
        this.shadowCasters = new Map();
        this.nextId = 0;
        
        // Light source position (player's head)
        this.lightPos = new THREE.Vector3(0, 2, 0);
        
        // Create shared shadow geometry (simple quad)
        const shadowGeo = new THREE.PlaneGeometry(1, 1);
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
            const P = objectPos;
            
            // Direction from light to object (ground plane only)
            const dx = P.x - L.x;
            const dz = P.z - L.z;
            const dist2D = Math.sqrt(dx * dx + dz * dz);
            
            // Shadow center position
            let shadowX = P.x;
            let shadowZ = P.z;
            
            // When airborne, shadow translates away from light
            if (groundGap > 0 && L.y > 0.01) {
                const offsetRatio = groundGap / L.y;
                shadowX = P.x + dx * offsetRatio;
                shadowZ = P.z + dz * offsetRatio;
            }
            
            // Shadow stretch based on height and distance
            let stretchFactor = 1.0;
            if (L.y > 0.01 && dist2D > 0.1) {
                const heightAboveGround = objectHeight + groundGap;
                stretchFactor = 1.0 + (heightAboveGround / L.y) * 1.5;
            }
            
            // Shadow rotation (pointing away from light)
            const angle = Math.atan2(dz, dx);
            
            // Apply transform
            this.dummy.position.set(shadowX, 0.01, shadowZ);
            this.dummy.rotation.y = angle;
            this.dummy.scale.set(objectWidth, 1, objectDepth * stretchFactor);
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