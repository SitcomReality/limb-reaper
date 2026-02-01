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
        
        const material = new THREE.MeshBasicMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        
        this.mesh = new THREE.InstancedMesh(geometry, material, maxCount);
        this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        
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
        
        this.mesh.geometry.attributes.customColor.setXYZW(fx.index, fx.color.r, fx.color.g, fx.color.b, 1);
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