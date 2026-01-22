import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class SoulBolt extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'soul_bolt';
        this.name = 'Soul Bolt';
        this.type = 'projectile';
    }

    getStats() {
        return {
            damage: 6 + (this.level * 2),
            cooldown: Math.max(0.15, 0.5 - (this.level * 0.05)),
            range: 12,
            speed: 10,
            // Start with 1 projectile at level 1 and add one per two levels after that.
            // Player.quantity will still add extra projectiles, so Void Knight with quantity:2 will fire 3.
            count: 1 + Math.floor((this.level - 1) / 2),
            homing: this.level >= 3,
            color: '#9966ff'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+Damage';
        if (level === 3) return 'Homing Bolts';
        if (level === 4) return '+1 Bolt';
        if (level === 5) return 'Rapid Fire';
        return 'Stats Increased';
    }

    needsTarget() { return true; }

    fire(attackManager, target, stats) {
        const count = stats.count;
        const baseDir = new THREE.Vector3().subVectors(target.root.position, this.owner.root.position).normalize();

        for (let i = 0; i < count; i++) {
            const geo = new THREE.SphereGeometry(0.15, 8, 8);
            const mat = new THREE.MeshStandardMaterial({ 
                color: stats.color, 
                emissive: '#6633cc',
                emissiveIntensity: 2
            });
            const mesh = new THREE.Mesh(geo, mat);

            const angleOffset = count > 1 ? (i - (count - 1) / 2) * 0.15 : 0;
            const dir = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angleOffset);
            const velocity = dir.multiplyScalar(stats.speed);

            attackManager.addAttack({
                mesh: mesh,
                position: this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)),
                velocity: velocity,
                life: 2.0,
                damage: stats.damage,
                owner: this.owner,
                piercing: true,
                radius: 0.4,
                hitColor: '#9966ff',
                onUpdate: stats.homing ? (att, dt) => {
                    // Simple homing
                    if (target && target.state === 'ACTIVE') {
                        const toTarget = new THREE.Vector3().subVectors(target.root.position, att.position).normalize();
                        att.velocity.lerp(toTarget.multiplyScalar(stats.speed), dt * 3);
                    }
                } : null
            });
        }
    }
}