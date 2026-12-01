import * as THREE from 'three';
import { generateAtlas } from './Atlas.js';

/**
 * Handles instanced billboarding for projectiles and explosive sprites.
 * Uses a custom ShaderMaterial to handle the sprite atlas UV mapping with animated effects.
 */
export class BillboardPool {
    constructor(scene, maxCount = 300) {
        this.scene = scene;
        this.maxCount = maxCount;
        this.active = [];
        this.free = [];
        this._uid = 0;
        this.time = 0;
        
        const { texture, spriteMap } = generateAtlas();
        this.spriteMap = spriteMap;
        
        const geometry = new THREE.PlaneGeometry(1, 1);
        const material = new THREE.ShaderMaterial({
            uniforms: { 
                map: { value: texture },
                uTime: { value: 0 },
                uCameraPos: { value: new THREE.Vector3() }
            },
            vertexShader: `
                #include <common>
                attribute vec2 uvOffset;
                attribute vec4 customColor;
                attribute float opacity;
                attribute float rotation;
                attribute float scale;
                attribute vec2 animParams; // x = pulseSpeed, y = rotationSpeed
                varying vec2 vUv;
                varying vec2 vUvOffset; // Sprite cell UV offset, for cell-local rotation
                varying vec4 vColor;
                varying float vOpacity;
                varying float vRotation;
                uniform float uTime;
                
                void main() {
                    vUv = uv * 0.125 + uvOffset; // 8x8 atlas grid
                    vUvOffset = uvOffset;
                    vColor = customColor;
                    vOpacity = opacity;
                    vRotation = rotation + animParams.y * uTime;
                    
                    // Apply pulse animation to scale
                    float pulse = 1.0 + animParams.x * sin(uTime * 10.0 + uvOffset.x * 100.0) * 0.15;
                    float finalScale = scale * pulse;
                    
                    vec3 scaleVec = vec3(finalScale, finalScale, finalScale);
                    vec4 worldPosition = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
                    vec4 mvPosition = viewMatrix * worldPosition;
                    mvPosition.xyz += position * scaleVec;
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                uniform sampler2D map;
                varying vec2 vUv;
                varying vec2 vUvOffset;
                varying vec4 vColor;
                varying float vOpacity;
                varying float vRotation;
                uniform float uTime;
                
                // Rotate UV coordinates around (0.5, 0.5)
                vec2 rotateUV(vec2 uv, float angle) {
                    float c = cos(angle);
                    float s = sin(angle);
                    mat2 rot = mat2(c, -s, s, c);
                    return rot * (uv - 0.5) + 0.5;
                }
                
                void main() {
                    // Convert to cell-local coordinates (0-1 within sprite cell)
                    vec2 cellUv = (vUv - vUvOffset) * 8.0;
                    // Rotate within the cell, then convert back to texture space
                    vec2 rotatedCell = rotateUV(cellUv, vRotation);
                    vec2 finalUv = vUvOffset + rotatedCell * 0.125;
                    
                    vec4 texColor = texture2D(map, finalUv);
                    if (texColor.a < 0.05) discard;
                    
                    // Add subtle temporal color shift for magical effects
                    float colorShift = sin(uTime * 3.0 + vUv.x * 10.0) * 0.05;
                    vec3 finalColor = vColor.rgb + colorShift;
                    
                    gl_FragColor = vec4(finalColor, texColor.a * vColor.a * vOpacity);
                }
            `,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        this.mesh = new THREE.InstancedMesh(geometry, material, maxCount);
        this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.mesh.geometry.setAttribute('uvOffset', new THREE.InstancedBufferAttribute(new Float32Array(maxCount * 2), 2));
        this.mesh.geometry.setAttribute('customColor', new THREE.InstancedBufferAttribute(new Float32Array(maxCount * 4), 4));
        this.mesh.geometry.setAttribute('opacity', new THREE.InstancedBufferAttribute(new Float32Array(maxCount), 1));
        this.mesh.geometry.setAttribute('rotation', new THREE.InstancedBufferAttribute(new Float32Array(maxCount), 1));
        this.mesh.geometry.setAttribute('scale', new THREE.InstancedBufferAttribute(new Float32Array(maxCount), 1));
        this.mesh.geometry.setAttribute('animParams', new THREE.InstancedBufferAttribute(new Float32Array(maxCount * 2), 2));
        
        this.mesh.count = 0;
        this.mesh.frustumCulled = false;
        this.scene.add(this.mesh);
        
        this._matrix = new THREE.Matrix4();
        this._position = new THREE.Vector3();
        this._quaternion = new THREE.Quaternion();
        this._scale = new THREE.Vector3();
    }

    spawn(config) {
        let index;
        if (this.free.length > 0) {
            index = this.free.pop();
        } else if (this.mesh.count < this.maxCount) {
            index = this.mesh.count++;
        } else {
            return null;
        }

        const sprite = this.spriteMap.get(config.sprite) || Array.from(this.spriteMap.values())[0];
        const fx = {
            uid: ++this._uid,
            index,
            position: config.position.clone(),
            velocity: config.velocity ? config.velocity.clone() : new THREE.Vector3(),
            scale: config.scale || 1,
            baseScale: config.scale || 1,
            color: new THREE.Color(config.color || '#ffffff'),
            life: config.life || 1,
            maxLife: config.life || 1,
            uvOffset: sprite.uvOffset,
            rotation: config.rotation || 0,
            rotationSpeed: config.rotationSpeed || 0,
            pulseSpeed: config.pulseSpeed || 0,
            onUpdate: config.onUpdate
        };

        this.active.push(fx);
        this.updateInstance(fx);
        return fx;
    }

    release(fx, skipActiveSearch = false) {
        if (!fx || fx.index === undefined) return;
        const index = fx.index;

        // Verify this index is still assigned to this specific fx object
        // and hasn't been recycled for a new billboard in the meantime.
        if (!skipActiveSearch) {
            const activeIdx = this.active.findIndex(a => a.uid === fx.uid);
            if (activeIdx === -1) return; // Already released or recycled
            this.active.splice(activeIdx, 1);
        }
        
        const opacityAttr = this.mesh.geometry.attributes.opacity;
        opacityAttr.setX(index, 0);
        opacityAttr.needsUpdate = true;
        
        this.mesh.setMatrixAt(index, new THREE.Matrix4());
        this.mesh.instanceMatrix.needsUpdate = true;

        this.free.push(index);
    }

    updateInstance(fx) {
        const matrix = this._matrix;
        const position = this._position.copy(fx.position);
        const quaternion = this._quaternion.set(0, 0, 0, 1);
        const scale = this._scale.set(fx.scale, fx.scale, fx.scale);
        
        matrix.compose(position, quaternion, scale);
        this.mesh.setMatrixAt(fx.index, matrix);
        
        this.mesh.geometry.attributes.uvOffset.setXY(fx.index, fx.uvOffset.x, fx.uvOffset.y);
        this.mesh.geometry.attributes.customColor.setXYZW(fx.index, fx.color.r, fx.color.g, fx.color.b, 1);
        this.mesh.geometry.attributes.opacity.setX(fx.index, Math.max(0, Math.min(1, fx.life / fx.maxLife)));
        this.mesh.geometry.attributes.rotation.setX(fx.index, fx.rotation || 0);
        this.mesh.geometry.attributes.scale.setX(fx.index, fx.scale || 1);
        this.mesh.geometry.attributes.animParams.setXY(fx.index, fx.pulseSpeed || 0, fx.rotationSpeed || 0);
    }

    update(delta) {
        if (this.active.length === 0) return;
        
        this.time += delta;
        this.mesh.material.uniforms.uTime.value = this.time;
        
        for (let i = this.active.length - 1; i >= 0; i--) {
            const fx = this.active[i];
            fx.life -= delta;
            
            if (fx.onUpdate) fx.onUpdate(fx, delta);
            else fx.position.add(fx.velocity.clone().multiplyScalar(delta));
            
            if (fx.life <= 0) {
                this.release(fx, true); 
                this.active.splice(i, 1);
            } else {
                // Update rotation if rotationSpeed is set
                if (fx.rotationSpeed) {
                    fx.rotation += fx.rotationSpeed * delta;
                }
                this.updateInstance(fx);
            }
        }
        
        this.mesh.instanceMatrix.needsUpdate = true;
        this.mesh.geometry.attributes.uvOffset.needsUpdate = true;
        this.mesh.geometry.attributes.customColor.needsUpdate = true;
        this.mesh.geometry.attributes.opacity.needsUpdate = true;
        this.mesh.geometry.attributes.rotation.needsUpdate = true;
        this.mesh.geometry.attributes.scale.needsUpdate = true;
        this.mesh.geometry.attributes.animParams.needsUpdate = true;
    }

    clear() {
        this.active = [];
        this.free = [];
        this.mesh.count = 0;
    }
}