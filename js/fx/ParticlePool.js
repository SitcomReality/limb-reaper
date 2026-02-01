import * as THREE from 'three';

/**
 * High-performance pool for basic 3D particles (blood chunks, sparks, debris).
 */
export class ParticlePool {
    constructor(scene, maxCount = 400) {
        this.scene = scene;
        this.maxCount = maxCount;
        this.active = [];
        this.free = [];
        
        const geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
        const material = new THREE.MeshStandardMaterial({
            transparent: true,
            depthWrite: false
        });
        
        this.mesh = new THREE.InstancedMesh(geometry, material, maxCount);
        this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        
        this.mesh.geometry.setAttribute('color', new THREE.InstancedBufferAttribute(new Float32Array(maxCount * 3), 3));
        this.mesh.geometry.setAttribute('emissive', new THREE.InstancedBufferAttribute(new Float32Array(maxCount * 3), 3));
        this.mesh.geometry.setAttribute('opacity', new THREE.InstancedBufferAttribute(new Float32Array(maxCount), 1));
        
        this.mesh.count = 0;
        this.scene.add(this.mesh);

        this._matrix = new THREE.Matrix4();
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
            velocity: config.velocity || new THREE.Vector3(),
            scale: config.scale || 1,
            color: new THREE.Color(config.color || '#ffffff'),
            emissive: config.emissive || false,
            life: config.life || 1,
            maxLife: config.life || 1,
            rotation: new THREE.Euler(0, 0, 0),
            rotationVel: config.rotationVel || new THREE.Vector3()
        };

        this.active.push(fx);
        this.updateInstance(fx);
        return fx;
    }

    updateInstance(fx) {
        const matrix = this._matrix;
        const quaternion = this._quaternion.setFromEuler(fx.rotation);
        const scale = this._scale.set(fx.scale, fx.scale, fx.scale);
        
        matrix.compose(fx.position, quaternion, scale);
        this.mesh.setMatrixAt(fx.index, matrix);
        
        this.mesh.geometry.attributes.color.setXYZ(fx.index, fx.color.r, fx.color.g, fx.color.b);
        
        if (fx.emissive) {
            this.mesh.geometry.attributes.emissive.setXYZ(fx.index, fx.color.r, fx.color.g, fx.color.b);
        }
        
        this.mesh.geometry.attributes.opacity.setX(fx.index, Math.max(0, fx.life / fx.maxLife));
    }

    update(delta) {
        if (this.active.length === 0) return;
        for (let i = this.active.length - 1; i >= 0; i--) {
            const fx = this.active[i];
            fx.life -= delta;
            
            fx.velocity.y -= 9.8 * delta;
            fx.position.add(fx.velocity.clone().multiplyScalar(delta));
            
            if (fx.position.y < 0.05) {
                fx.position.y = 0.05;
                fx.velocity.multiplyScalar(0.7);
            }
            
            fx.rotation.x += fx.rotationVel.x * delta;
            fx.rotation.y += fx.rotationVel.y * delta;
            fx.rotation.z += fx.rotationVel.z * delta;
            
            fx.scale = fx.life / fx.maxLife;
            
            if (fx.life <= 0) {
                this.free.push(fx.index);
                this.mesh.geometry.attributes.opacity.setX(fx.index, 0);
                this.active.splice(i, 1);
            } else {
                this.updateInstance(fx);
            }
        }
        
        this.mesh.instanceMatrix.needsUpdate = true;
        this.mesh.geometry.attributes.color.needsUpdate = true;
        this.mesh.geometry.attributes.opacity.needsUpdate = true;
    }

    clear() {
        this.active = [];
        this.free = [];
        this.mesh.count = 0;
    }
}