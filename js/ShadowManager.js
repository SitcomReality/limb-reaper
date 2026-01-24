import * as THREE from 'three';

const MAX_SHADOWS = 300;

export class ShadowManager {
    constructor(scene) {
        this.scene = scene;
        this.casterMap = new Map(); // id -> index
        this.freeIndices = [];
        this.count = 0;

        // 1. Geometry: Simple circle for the "blob"
        // Rotated to lie flat on XZ plane initially
        const geometry = new THREE.CircleGeometry(0.5, 16);
        geometry.rotateX(-Math.PI / 2);

        // 2. Material: Custom Shader with Stencil logic
        const material = new THREE.ShaderMaterial({
            uniforms: {
                uLightPos: { value: new THREE.Vector3(0, 2, 0) },
                uColor: { value: new THREE.Vector3(0, 0, 0) },
                uOpacity: { value: 0.5 }
            },
            vertexShader: `
                attribute float aType; // 0.0 = Projected, 1.0 = Simple (Player)
                attribute vec4 instanceMatrixColumn0; // Manually handling matrix if needed, but Three.js handles instanceMatrix
                
                // Three.js injects instanceMatrix attribute automatically for InstancedMesh with ShaderMaterial 
                // IF we don't redefine it, but sometimes we need to be explicit or use <common>.
                // For simplicity in raw shader without includes:
                // attribute mat4 instanceMatrix; // This is often auto-added by WebGLProgram in Three.js if detected.
                
                uniform vec3 uLightPos;
                
                void main() {
                    // Extract world position from instance matrix
                    // instanceMatrix * vec4(position, 1.0)
                    vec4 worldPos = instanceMatrix * vec4(position, 1.0);
                    
                    vec3 projectedPos = worldPos.xyz;
                    float groundY = 0.02; // Lift slightly to avoid z-fighting with floor

                    if (aType < 0.5) {
                        // --- PROJECTION LOGIC ---
                        // Cast ray from Light through Vertex to Floor (Y=groundY)
                        vec3 lightDir = worldPos.xyz - uLightPos;
                        
                        // Only project if the vertex is effectively "below" the light vertically
                        // or if we want to support "yeeting" high up.
                        // Standard shadow projection: P = L + t * (V - L)
                        // We want P.y = groundY
                        // groundY = L.y + t * lightDir.y  =>  t = (groundY - L.y) / lightDir.y
                        
                        if (lightDir.y < -0.001) {
                            float t = (groundY - uLightPos.y) / lightDir.y;
                            projectedPos = uLightPos + lightDir * t;
                        } else {
                            // Vertex is above or at light level.
                            // In reality this means shadow is at infinity.
                            // We clamp to a "straight down" drop to avoid glitches.
                            projectedPos.y = groundY;
                        }
                    } else {
                        // --- SIMPLE LOGIC (Player) ---
                        // Just flatten height to ground, keep X/Z
                        projectedPos.y = groundY;
                    }

                    gl_Position = projectionMatrix * viewMatrix * vec4(projectedPos, 1.0);
                }
            `,
            fragmentShader: `
                uniform vec3 uColor;
                uniform float uOpacity;
                void main() {
                    gl_FragColor = vec4(uColor, uOpacity);
                }
            `,
            transparent: true,
            depthWrite: false, // Don't write depth, so we don't occlude things drawn later
            stencilWrite: true,
            stencilFunc: THREE.NotEqualStencilFunc, // Pass if (Ref & Mask) != (Stencil & Mask). Ref=1. Stencil defaults 0. 1!=0 is True.
            stencilRef: 1,
            stencilOp: THREE.ReplaceStencilOp // On pass, write Ref (1) to stencil buffer. Next pixel fails (1!=1 False).
        });

        this.mesh = new THREE.InstancedMesh(geometry, material, MAX_SHADOWS);
        this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.mesh.frustumCulled = false; // Always draw, projection moves vertices outside bounds
        this.scene.add(this.mesh);

        // 3. Custom Attribute for Shadow Type (Projected vs Simple)
        this.typeAttribute = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SHADOWS), 1);
        this.mesh.geometry.setAttribute('aType', this.typeAttribute);

        // Fill free indices
        for (let i = MAX_SHADOWS - 1; i >= 0; i--) {
            this.freeIndices.push(i);
        }
        
        this.dummy = new THREE.Object3D();
    }

    addShadowCaster(config) {
        if (this.freeIndices.length === 0) return -1;
        
        const index = this.freeIndices.pop();
        // Simple ID generation
        const id = Math.random().toString(36).substr(2, 9);
        
        this.casterMap.set(id, index);
        this.mesh.count = MAX_SHADOWS - this.freeIndices.length;
        
        // 1.0 for player (simple), 0.0 for others (projected)
        this.typeAttribute.setX(index, config.mode === 'simple' ? 1.0 : 0.0);
        this.typeAttribute.needsUpdate = true;
        
        return id;
    }

    removeShadowCaster(id) {
        const index = this.casterMap.get(id);
        if (index === undefined) return;
        
        // Move to infinity to hide
        this.dummy.position.set(0, -1000, 0);
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(index, this.dummy.matrix);
        this.mesh.instanceMatrix.needsUpdate = true;
        
        this.casterMap.delete(id);
        this.freeIndices.push(index);
    }
    
    // Updates the transform of the object casting the shadow.
    // The shader will handle projecting it to the ground.
    updateShadow(id, position, rotationY, width, length, visible = true) {
        const index = this.casterMap.get(id);
        if (index === undefined) return;
        
        if (!visible) {
            this.dummy.position.set(0, -1000, 0);
            this.dummy.scale.set(0, 0, 0);
        } else {
            this.dummy.position.copy(position);
            this.dummy.rotation.set(0, rotationY, 0);
            this.dummy.scale.set(width, 1, length);
        }
        
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(index, this.dummy.matrix);
        this.mesh.instanceMatrix.needsUpdate = true;
    }
    
    // Called every frame to update light source (Player Head)
    update(playerPos) {
        if (!playerPos) return;
        // Light is ~1.5 units above player root
        this.mesh.material.uniforms.uLightPos.value.set(playerPos.x, 1.5, playerPos.z);
    }
    
    clear() {
        this.casterMap.clear();
        this.freeIndices = [];
        for (let i = MAX_SHADOWS - 1; i >= 0; i--) {
            this.freeIndices.push(i);
        }
        this.mesh.count = 0;
        
        // Reset matrices
        this.dummy.position.set(0, -1000, 0);
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        for (let i = 0; i < MAX_SHADOWS; i++) {
            this.mesh.setMatrixAt(i, this.dummy.matrix);
        }
        this.mesh.instanceMatrix.needsUpdate = true;
    }
    
    dispose() {
        this.scene.remove(this.mesh);
        this.mesh.geometry.dispose();
        this.mesh.material.dispose();
    }
}