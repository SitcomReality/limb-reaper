import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class IceShard extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'ice_shard';
        this.name = 'Ice Shard';
        this.type = 'projectile';
    }

    getStats() {
        return {
            damage: 8 + (this.level * 2),
            aoeRadius: 2.0,
            aoeDamage: 10 + (this.level * 3), // Reasonable AoE
            dotDamage: 2 + (this.level * 1), // Weak DoT
            dotDuration: 1.5, // Short
            cooldown: Math.max(0.6, 1.8 - (this.level * 0.2)),
            range: 12,
            speed: 12,
            pierce: this.level >= 4,
            count: this.level >= 3 ? 2 : 1,
            color: '#33FF00'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+Damage';
        if (level === 3) return 'Double Shard';
        if (level === 4) return 'Piercing';
        if (level === 5) return 'Shatter (Bonus Dmg)';
        return 'Stats Increased';
    }

    needsTarget() { return true; }

    fire(attackManager, target, stats) {
        const count = stats.count;
        const dirToTarget = new THREE.Vector3().subVectors(target.root.position, this.owner.root.position).normalize();

        for (let i = 0; i < count; i++) {
            // Billboard sprite for ice shard
            const geo = new THREE.PlaneGeometry(0.3, 0.6);
            
            const canvas = document.createElement('canvas');
            canvas.width = 32;
            canvas.height = 64;
            const ctx = canvas.getContext('2d');
            
            // Draw ice shard shape
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.moveTo(16, 0);
            ctx.lineTo(8, 64);
            ctx.lineTo(24, 64);
            ctx.closePath();
            ctx.fill();
            
            const gradient = ctx.createLinearGradient(0, 0, 0, 64);
            gradient.addColorStop(0, 'rgba(179, 230, 255, 1)');
            gradient.addColorStop(0.5, 'rgba(51, 255, 0, 0.8)');
            gradient.addColorStop(1, 'rgba(51, 255, 0, 0.3)');
            ctx.fillStyle = gradient;
            ctx.globalCompositeOperation = 'multiply';
            ctx.fillRect(0, 0, 32, 64);
            
            const texture = new THREE.CanvasTexture(canvas);
            const mat = new THREE.MeshBasicMaterial({ 
                map: texture,
                transparent: true,
                depthWrite: false
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.userData.isBillboard = true;

            const angleOffset = count > 1 ? (i - 0.5) * 0.2 : 0;
            const dir = dirToTarget.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angleOffset);
            const velocity = dir.multiplyScalar(stats.speed);

            attackManager.addAttack({
                mesh: mesh,
                position: this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)),
                velocity: velocity,
                life: 1.5,
                damage: stats.damage,
                aoeRadius: stats.aoeRadius,
                aoeDamage: stats.aoeDamage,
                dotDamage: stats.dotDamage,
                dotDuration: stats.dotDuration,
                owner: this.owner,
                piercing: stats.pierce,
                radius: 0.3,
                rotation: {
                    x: 0,
                    y: Math.atan2(dir.x, dir.z),
                    z: 0
                },
                hitColor: '#FFF9E6',
                hitSound: 'shoot_ice'
            });
        }
    }
}