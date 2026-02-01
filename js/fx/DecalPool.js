import * as THREE from 'three';

/**
 * Pool for flat ground decals like AOE markers and hit impacts.
 */
export class DecalPool {
    constructor(scene, maxCount = 200) {
        this.scene = scene;
        this.maxCount = maxCount;
        this.active = [];
        this.free = [];
        
        const geometry = new THREE.CircleGeometry(1, 32);
        geometry.rotateX(-Math.PI / 2);
        
        const material = new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 } },
            vertexShader: `
                attribute vec3 customColor;
                attribute float opacity;
                varying vec2 vUv;
                varying vec3 vColor;
                varying float vOpacity;
                void main() {
                    vUv = uv;
                    vColor = customColor;
                    vOpacity = opacity;
                    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec2 vUv;
                varying vec3 vColor;
                varying float vOpacity;
                float splat(vec2 uv) {
                    vec2 p = uv * 2.0 - 1.0;
                    float d = length(p);
                    float angle = atan(p.y, p.x);
                    float noise = sin(angle * 8.0) * 0.1 + sin(angle * 3.0) * 0.05;
                    float shape = 1.0 - smoothstep(0.7 + noise, 0.9 + noise, d);
                    float core = 1.0 - smoothstep(0.0, 0.4, d);
                    return clamp(shape + core * 0.5, 0.0, 1.0);
                }
                void main() {
                    float s = splat(vUv);
                    if (s < 0.01) discard;
                    float dist = length(vUv * 2.0 - 1.0);
                    float ring = smoothstep(0.85, 0.87, dist) * (1.0 - smoothstep(0.91, 0.93, dist));
                    gl_FragColor = vec4(vColor + ring * 0.5, s * vOpacity);
                }
            `,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        
        this.mesh = new THREE.InstancedMesh(geometry, material, maxCount);
        this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        
        this.mesh.geometry.setAttribute('customColor', new THREE.InstancedBufferAttribute(new Float32Array(maxCount * 3), 3));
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

        const fx = {
            index,
            position: config.position.clone(),
            scale: config.scale || 1,
            color: new THREE.Color(config.color || '#ffffff'),
            life: config.life || 1,
            maxLife: config.life || 1
        };

        this.active.push(fx);
        this.updateInstance(fx);
        return fx;
    }

    updateInstance(fx) {
        const matrix = this._matrix;
        const position = this._position.copy(fx.position);
        const quaternion = this._quaternion.set(0, 0, 0, 1);
        const scale = this._scale.set(fx.scale, fx.scale, fx.scale);
        
        matrix.compose(position, quaternion, scale);
        this.mesh.setMatrixAt(fx.index, matrix);
        
        this.mesh.geometry.attributes.customColor.setXYZ(fx.index, fx.color.r, fx.color.g, fx.color.b);
        this.mesh.geometry.attributes.opacity.setX(fx.index, Math.max(0, fx.life / fx.maxLife));
    }

    update(delta) {
        for (let i = this.active.length - 1; i >= 0; i--) {
            const fx = this.active[i];
            fx.life -= delta;
            
            if (fx.life <= 0) {
                this.free.push(fx.index);
                this.mesh.geometry.attributes.opacity.setX(fx.index, 0);
                this.mesh.setMatrixAt(fx.index, new THREE.Matrix4()); // Clear transform
                this.active.splice(i, 1);
            } else {
                this.updateInstance(fx);
            }
        }
        
        this.mesh.instanceMatrix.needsUpdate = true;
        this.mesh.geometry.attributes.customColor.needsUpdate = true;
        this.mesh.geometry.attributes.opacity.needsUpdate = true;
    }

    clear() {
        this.active = [];
        this.free = [];
        this.mesh.count = 0;
    }
}