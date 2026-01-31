import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class Fireball extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'fireball';
        this.name = 'Fireball';
        this.type = 'projectile';
    }

    getStats() {
        return {
            damage: 3 + (this.level * 1),
            aoeRadius: 3.5 + (this.level * 0.5), // Large AoE
            aoeDamage: 6 + (this.level * 2),
            dotDamage: 5 + (this.level * 2), // Decent DoT
            dotDuration: 3.0,
            cooldown: Math.max(1.0, 3.0 - (this.level * 0.3)),
            range: 15,
            speed: 15,
            count: this.level >= 3 ? 2 : 1,
            explode: true,
            color: '#00E5FF',
            radius: 0.5
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+5 Damage';
        if (level === 3) return 'Double Shot';
        if (level === 4) return 'Explosive Impact';
        if (level === 5) return 'Rapid Fire';
        return 'Stats Increased';
    }

    needsTarget() { return true; }

    fire(attackManager, target, stats) {
        const count = stats.count;
        const pStats = this.owner.stats;
        const dirToTarget = new THREE.Vector3().subVectors(target.root.position, this.owner.root.position).normalize();
        
        // Play cast sound
        // We need access to audioManager, but Weapon currently doesn't have it explicitly stored? 
        // We can pass it, or just rely on GameManager for impact sounds. 
        // Ideally weapons trigger their own cast sounds.
        // For now, we'll leave cast sounds for a future refactor or adding to Weapon class.

        for (let i = 0; i < count; i++) {
            // Billboard sprite for fireball
            const geo = new THREE.PlaneGeometry(0.6, 0.6);
            
            const canvas = document.createElement('canvas');
            canvas.width = 64;
            canvas.height = 64;
            const ctx = canvas.getContext('2d');
            
            // Draw fireball
            const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
            gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
            gradient.addColorStop(0.3, 'rgba(255, 200, 0, 1)');
            gradient.addColorStop(0.7, 'rgba(0, 229, 255, 0.8)');
            gradient.addColorStop(1, 'rgba(0, 229, 255, 0)');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, 64, 64);
            
            const texture = new THREE.CanvasTexture(canvas);
            const mat = new THREE.MeshBasicMaterial({ 
                map: texture,
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.userData.isBillboard = true;

            // Spread logic
            const angleOffset = count > 1 ? (i - 0.5) * 0.3 : 0;
            const dir = dirToTarget.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angleOffset);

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
                piercing: pStats.piercing > 0,
                radius: 0.5,
                hitColor: '#ffaa00',
                hitSound: 'explode' 
            });
        }
    }
}