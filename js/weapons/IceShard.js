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
            const angleOffset = count > 1 ? (i - 0.5) * 0.2 : 0;
            const dir = dirToTarget.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angleOffset);
            const velocity = dir.multiplyScalar(stats.speed);

            // Use FXManager for visual if available
            let fxRef = null;
            if (window.gameManagerRef && window.gameManagerRef.fxManager) {
                fxRef = window.gameManagerRef.fxManager.spawnBillboard({
                    sprite: 'ice',
                    position: this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)),
                    velocity: velocity,
                    scale: 0.4,
                    color: stats.color,
                    life: 1.5
                });
            }

            // Hitbox remains in AttackManager. Attach fxRef so visuals are tied to the attack lifecycle.
            attackManager.addAttack({
                mesh: null,
                position: this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)),
                velocity: velocity,
                life: 1.5,
                damage: stats.damage,
                aoeRadius: stats.aoeRadius,
                aoeDamage: stats.aoeDamage,
                dotDamage: stats.dotDamage,
                dotDuration: stats.dotDuration,
                owner: this.owner,
                piercing: stats.piercing,
                radius: 0.3,
                maxRange: stats.range,
                hitColor: '#FFF9E6',
                hitSound: 'shoot_ice',
                fxRef: fxRef
            });
        }
    }
}