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
            damage: 1.5 + (this.level * 0.5),
            aoeRadius: 1.2, // Small
            aoeDamage: 1.5 + (this.level * 0.5), // Low AoE
            dotDamage: 3 + (this.level * 1), // Low DoT damage
            dotDuration: 5.0, // Long duration
            cooldown: Math.max(0.4, 1.2 - (this.level * 0.15)),
            range: 12,
            speed: 10,
            count: 1 + (this.level * 2),
            homing: this.level >= 3,
            color: '#FF00FF'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+2 Bolts, +Damage';
        if (level === 3) return '+2 Bolts, Homing';
        if (level === 4) return '+2 Bolts, +Damage';
        if (level === 5) return '+2 Bolts, Rapid Fire';
        return 'Stats Increased';
    }

    needsTarget() { return true; }

    fire(attackManager, target, stats) {
        const count = stats.count;
        const baseDir = new THREE.Vector3().subVectors(target.root.position, this.owner.root.position).normalize();

        for (let i = 0; i < count; i++) {
            // Billboard sprite for soul bolt
            const geo = new THREE.PlaneGeometry(0.4, 0.4);
            
            const canvas = document.createElement('canvas');
            canvas.width = 32;
            canvas.height = 32;
            const ctx = canvas.getContext('2d');
            
            // Draw soul bolt
            const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
            gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
            gradient.addColorStop(0.4, 'rgba(255, 0, 255, 1)');
            gradient.addColorStop(0.8, 'rgba(153, 102, 255, 0.6)');
            gradient.addColorStop(1, 'rgba(153, 102, 255, 0)');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, 32, 32);
            
            const texture = new THREE.CanvasTexture(canvas);
            const mat = new THREE.MeshBasicMaterial({ 
                map: texture,
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.userData.isBillboard = true;

            const angleOffset = count > 1 ? (i - (count - 1) / 2) * 0.15 : 0;
            const dir = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angleOffset);
            const velocity = dir.multiplyScalar(stats.speed);

            attackManager.addAttack({
                mesh: mesh,
                position: this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)),
                velocity: velocity,
                life: 2.0,
                damage: stats.damage,
                aoeRadius: stats.aoeRadius,
                aoeDamage: stats.aoeDamage,
                dotDamage: stats.dotDamage,
                dotDuration: stats.dotDuration,
                owner: this.owner,
                piercing: true,
                radius: 0.4,
                hitColor: '#CC99FF',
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