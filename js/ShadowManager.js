import * as THREE from 'three';

export class ShadowManager {
    constructor(scene, maxShadows = 200) {
        this.scene = scene;
        this.maxShadows = maxShadows;
        this.shadowCasters = new Map();
        this.nextId = 0;
        
        // Create shared shadow geometry (trapezoid)
        const shadowGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
        const posAttr = shadowGeo.attributes.position;
        posAttr.setX(0, -1.8); // Top Left (far)
        posAttr.setX(1, 1.8);  // Top Right (far)
        posAttr.needsUpdate = true;
        shadowGeo.translate(0, 0.5, 0); // Pivot at bottom center
        shadowGeo.rotateX(-Math.PI / 2); // Lay flat
        
        // Single material for all shadows
        const shadowMat = new THREE.MeshBasicMaterial({
            color: 0x000000,
            transparent: true,
            opacity: 1.0,
            side: THREE.DoubleSide,
            depthWrite: true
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