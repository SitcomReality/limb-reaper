import * as THREE from 'three';
import { generateAtlas } from './Atlas.js';

/**
 * Handles instanced billboarding for projectiles and explosive sprites.
 * Uses a custom ShaderMaterial to handle the sprite atlas UV mapping.
 */
export class BillboardPool {
    constructor(scene, maxCount = 300) {
        this.scene = scene;
        this.maxCount = maxCount;
        this.active = [];
        this.free = [];
        this._uid = 0;
        
        const { texture, spriteMap } = generateAtlas();
        this.spriteMap = spriteMap;
        
        const geometry = new THREE.PlaneGeometry(1, 1);
        const material = new THREE.ShaderMaterial({
            uniforms: { map: { value: texture } },
            vertexShader: `
                #include <common>
                attribute vec2 uvOffset;
                attribute vec4 customColor;
                attribute float opacity;
                varying vec2 vUv;
                varying vec4 vColor;
                varying float vOpacity;
                void main() {
                    vUv = uv * 0.25 + uvOffset;
                    vColor = customColor;
                    vOpacity = opacity;
                    vec3 scale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
                    vec4 worldPosition = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
                    vec4 mvPosition = viewMatrix * worldPosition;
                    mvPosition.xyz += position * scale;
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                uniform sampler2D map;
                varying vec2 vUv;
                varying vec4 vColor;
                varying float vOpacity;
                void main() {
                    vec4 texColor = texture2D(map, vUv);
                    if (texColor.a < 0.05) discard;
                    gl_FragColor = texColor * vColor * vOpacity;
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
            color: new THREE.Color(config.color || '#ffffff'),
            life: config.life || 1,
            maxLife: config.life || 1,
            uvOffset: sprite.uvOffset,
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
    }

    update(delta) {
        if (this.active.length === 0) return;
        
        for (let i = this.active.length - 1; i >= 0; i--) {
            const fx = this.active[i];
            fx.life -= delta;
            
            if (fx.onUpdate) fx.onUpdate(fx, delta);
            else fx.position.add(fx.velocity.clone().multiplyScalar(delta));
            
            if (fx.life <= 0) {
                this.release(fx, true); 
                this.active.splice(i, 1);
            } else {
                this.updateInstance(fx);
            }
        }
        
        this.mesh.instanceMatrix.needsUpdate = true;
        this.mesh.geometry.attributes.uvOffset.needsUpdate = true;
        this.mesh.geometry.attributes.customColor.needsUpdate = true;
        this.mesh.geometry.attributes.opacity.needsUpdate = true;
    }

    clear() {
        this.active = [];
        this.free = [];
        this.mesh.count = 0;
    }
}