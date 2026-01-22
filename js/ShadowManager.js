import * as THREE from 'three';

export class ShadowManager {
    constructor(scene, maxShadows = 500) {
        this.scene = scene;
        this.shadowCasters = new Map();
        this.nextId = 0;
        
        // Single material for all shadows
        const shadowMat = new THREE.MeshBasicMaterial({
            color: 0x000000,
            transparent: true,
            opacity: 0.6, // Slightly transparent for a softer look
            side: THREE.DoubleSide,
            depthWrite: false
        });

        // 1. Trapezoid Projection Geometry
        const trapGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
        const posAttr = trapGeo.attributes.position;
        posAttr.setX(0, -1.8); // Top Left (far)
        posAttr.setX(1, 1.8);  // Top Right (far)
        posAttr.needsUpdate = true;
        trapGeo.translate(0, 0.5, 0); // Pivot at bottom center
        trapGeo.rotateX(-Math.PI / 2); // Lay flat

        // 2. Circle Geometry (for player/top-down shadows)
        const circGeo = new THREE.CircleGeometry(0.5, 32);
        circGeo.rotateX(-Math.PI / 2); // Lay flat

        // Instanced Meshes
        this.trapMesh = new THREE.InstancedMesh(trapGeo, shadowMat, maxShadows);
        this.circMesh = new THREE.InstancedMesh(circGeo, shadowMat, 100); 

        this.meshes = {
            trap: this.trapMesh,
            circ: this.circMesh
        };

        Object.values(this.meshes).forEach(m => {
            m.renderOrder = 0;
            m.count = 0;
            m.frustumCulled = false;
            this.scene.add(m);
        });
        
        this.dummy = new THREE.Object3D();
    }
    
    addShadowCaster(config, type = 'trap') {
        const id = this.nextId++;
        const mesh = this.meshes[type];
        this.shadowCasters.set(id, {
            ...config,
            type: type,
            instanceIndex: mesh.count
        });
        mesh.count++;
        return id;
    }
    
    removeShadowCaster(id) {
        const caster = this.shadowCasters.get(id);
        if (!caster) return;
        
        const mesh = this.meshes[caster.type];
        const lastIndex = mesh.count - 1;

        if (caster.instanceIndex !== lastIndex) {
            // Find the other caster using the same mesh and update its index
            for (const [otherId, other] of this.shadowCasters) {
                if (other.type === caster.type && other.instanceIndex === lastIndex) {
                    other.instanceIndex = caster.instanceIndex;
                    // Copy matrix from last to current to keep consistency
                    const m = new THREE.Matrix4();
                    mesh.getMatrixAt(lastIndex, m);
                    mesh.setMatrixAt(other.instanceIndex, m);
                    break;
                }
            }
        }
        
        mesh.count--;
        mesh.instanceMatrix.needsUpdate = true;
        this.shadowCasters.delete(id);
    }
    
    updateShadow(id, position, rotation, width, length, visible = true) {
        const caster = this.shadowCasters.get(id);
        if (!caster) return;
        
        const mesh = this.meshes[caster.type];
        if (!visible) {
            this.dummy.position.set(0, -1000, 0);
        } else {
            this.dummy.position.set(position.x, 0.005, position.z);
            this.dummy.rotation.y = rotation;
            this.dummy.scale.set(width, 1, length);
        }
        
        this.dummy.updateMatrix();
        mesh.setMatrixAt(caster.instanceIndex, this.dummy.matrix);
        mesh.instanceMatrix.needsUpdate = true;
    }
    
    clear() {
        this.shadowCasters.clear();
        Object.values(this.meshes).forEach(m => {
            m.count = 0;
            m.instanceMatrix.needsUpdate = true;
        });
        this.nextId = 0;
    }
    
    dispose() {
        Object.values(this.meshes).forEach(m => {
            this.scene.remove(m);
            m.geometry.dispose();
            m.material.dispose();
        });
    }
}