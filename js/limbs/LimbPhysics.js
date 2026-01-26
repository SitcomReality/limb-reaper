import * as THREE from 'three';
import { PHYSICS_CONSTANTS } from './LimbConstants.js';

export class LimbPhysics {
    constructor(mesh, initialVelocity) {
        this.mesh = mesh;
        this.velocity = initialVelocity.clone();
        this.rotationVelocity = new THREE.Vector3(
            Math.random() * 10,
            Math.random() * 10,
            Math.random() * 10
        );
        this.isOnGround = false;
    }

    update(delta) {
        const C = PHYSICS_CONSTANTS;

        // Apply Gravity
        this.velocity.y -= C.GRAVITY * delta;

        // Linear Motion
        this.mesh.position.add(this.velocity.clone().multiplyScalar(delta));

        // Angular Motion
        this.mesh.rotation.x += this.rotationVelocity.x * delta;
        this.mesh.rotation.y += this.rotationVelocity.y * delta;
        this.mesh.rotation.z += this.rotationVelocity.z * delta;

        // Ground Contact
        if (this.mesh.position.y <= C.GROUND_Y) {
            this.mesh.position.y = C.GROUND_Y;
            this.isOnGround = true;

            // Bounce
            if (Math.abs(this.velocity.y) > 0.8) {
                this.velocity.y *= C.BOUNCE_DAMPING;
            } else {
                this.velocity.y = 0;
            }

            // Friction
            const friction = Math.max(0, 1.0 - delta * C.FRICTION);
            this.velocity.x *= friction;
            this.velocity.z *= friction;
            this.rotationVelocity.multiplyScalar(friction);

            this.applyToppling(delta);
        } else {
            this.isOnGround = false;
        }
    }

    applyToppling(delta) {
        const T = PHYSICS_CONSTANTS.TOPPLE;
        const linSpeedSq = this.velocity.lengthSq();
        const angSpeedSq = this.rotationVelocity.lengthSq();
        
        const nearlyStill = linSpeedSq < T.NEARLY_STILL_LIN_SQ && angSpeedSq < T.NEARLY_STILL_ANG_SQ;

        const upLocal = new THREE.Vector3(0, 1, 0);
        const upWorld = upLocal.clone().applyQuaternion(this.mesh.quaternion);
        const targetUp = new THREE.Vector3(upWorld.x, 0, upWorld.z);
        const len = targetUp.length();

        if (len > 1e-3) {
            targetUp.divideScalar(len);
            const dot = THREE.MathUtils.clamp(upWorld.dot(targetUp), -1, 1);
            const angle = Math.acos(dot);

            if (angle > 1e-3) {
                const axis = new THREE.Vector3().crossVectors(upWorld, targetUp).normalize();
                const rotQuat = new THREE.Quaternion().setFromAxisAngle(axis, angle);
                const targetQuat = rotQuat.multiply(this.mesh.quaternion.clone());

                const normalized = Math.min(1, angle / (Math.PI / 2));
                const easeFactor = 1 - normalized;
                const settleStrength = delta * (T.BASE_STRENGTH + easeFactor * T.EASE_FACTOR_MULT);

                this.mesh.quaternion.slerp(targetQuat, THREE.MathUtils.clamp(settleStrength, 0, 1));

                if (normalized > 0.3 && nearlyStill) {
                    const impulse = T.UPRIGHT_IMPULSE_SCALE * normalized * delta * T.UPRIGHT_IMPULSE_MULT;
                    this.rotationVelocity.add(axis.multiplyScalar(impulse));
                }

                const damping = Math.max(0, 1.0 - delta * (T.DAMPING_BASE + normalized * T.DAMPING_NORM_MULT));
                this.rotationVelocity.multiplyScalar(damping);
                this.rotationVelocity.y *= 0.4; // Kill spin
            } else {
                this.rotationVelocity.multiplyScalar(1.0 - delta * (T.DAMPING_BASE + T.DAMPING_NORM_MULT));
                this.rotationVelocity.y *= 0.2;
            }
        }
    }
}