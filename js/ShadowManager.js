import * as THREE from 'three';

export class ShadowManager {
    constructor(scene, maxShadows = 200) {
        this.scene = scene;
        this.maxShadows = maxShadows;
        this.shadowCasters = new Map();
        this.nextId = 0;
        
        // Create shared shadow geometry (trapezoid)
        // We use a PlaneGeometry(1, 1) as base.
        // Base vertices (index 2,3) are at y=-0.5 (which becomes z=0 after pivot/rot).
        // Tip vertices (index 0,1) are at y=0.5 (which becomes z=-1 after pivot/rot).
        // We widen the tip to create perspective flare.
        const shadowGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
        const posAttr = shadowGeo.attributes.position;
        
        // Original [-1.8, 1.8] was extremely wide (3.6x flare).
        // Reduced to [-1.0, 1.0] (2.0x flare) for a more coherent look that doesn't disconnect as much.
        posAttr.setX(0, -1.0); // Top Left (far)
        posAttr.setX(1, 1.0);  // Top Right (far)
        posAttr.needsUpdate = true;
        
        // Pivot adjustments:
        // 1. Move Y center to 0.5 so the bottom edge (originally y=-0.5) is at y=0.
        // 2. Rotate X -90 to lay flat on XZ plane.
        // Result: The mesh's local origin is at the center of its "base" edge.
        shadowGeo.translate(0, 0.5, 0); 
        shadowGeo.rotateX(-Math.PI / 2); 
        
        // Single material for all shadows
        const shadowMat = new THREE.MeshBasicMaterial({
            color: 0x000000,
            transparent: true,
            opacity: 0.8, // Slightly reduced opacity for realism overlap
            side: THREE.DoubleSide,
            depthWrite: false // Disable depth write to prevent self-occlusion artifacts with ground
        });
        
        // Use instanced mesh for performance
        this.instancedMesh = new THREE.InstancedMesh(shadowGeo, shadowMat, maxShadows);
        this.instancedMesh.renderOrder = 0;
        this.instancedMesh.count = 0;
        // Disable frustum culling because Three.js culls the entire instanced mesh based on the origin
        // rather than the individual instances, causing shadows to disappear at certain camera angles.
        this.instancedMesh.frustumCulled = false;
        this.scene.add(this.instancedMesh);
        
        this.dummy = new THREE.Object3D();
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
        
        // Swap with last instance and decrement count
        const lastIndex = this.instancedMesh.count - 1;
        if (caster.instanceIndex !== lastIndex) {
            // Find the caster using the last index and update it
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
    
    updateShadow(id, position, rotation, width, length, visible = true) {
        const caster = this.shadowCasters.get(id);
        if (!caster) return;
        
        if (!visible) {
            // Move shadow far away (cheaper than changing instance count)
            this.dummy.position.set(0, -1000, 0);
        } else {
            this.dummy.position.set(position.x, 0.005, position.z);
            this.dummy.rotation.y = rotation;
            this.dummy.scale.set(width, 1, length);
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