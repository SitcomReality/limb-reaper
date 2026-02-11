import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class TargetingProjectile extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'targeting_projectile';
        this.name = 'Hunter Bolt';
        this.type = 'projectile';
        this.slotIndex = 1;
    }

    getStats() {
        return {
            damage: 10,
            cooldown: 1.0,
            range: 15,
            speed: 12,
            count: 1,
            color: '#00E5FF'
        };
    }

    getLevelDescription(level) {
        return `Level ${level} - Damage increased`;
    }

    needsTarget() { return true; }

    fire(attackManager, target, stats) {
        if (!target || !target.root) return;
        const count = stats.count || 1;
        
        const baseDir = new THREE.Vector3().subVectors(target.root.position, this.owner.root.position).normalize();

        for (let i = 0; i < count; i++) {
            const spread = count > 1 ? (i - (count - 1) / 2) * 0.15 : 0;
            const dir = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spread);
            const velocity = dir.multiplyScalar(stats.speed);

            let fxRef = null;
            if (window.gameManagerRef?.fxManager) {
                fxRef = window.gameManagerRef.fxManager.spawnBillboard({
                    sprite: 'orb',
                    position: this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)),
                    velocity: velocity,
                    scale: 0.4,
                    color: stats.color,
                    life: 2.0
                });
            }

            attackManager.addAttack({
                mesh: null,
                position: this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)),
                velocity: velocity,
                life: 2.0,
                damage: stats.damage,
                aoeRadius: stats.aoeRadius,
                aoeDamage: stats.aoeDamage,
                dotDamage: stats.dotDamage,
                dotDuration: stats.dotDuration,
                piercing: stats.piercing,
                owner: this.owner,
                radius: 0.3,
                maxRange: stats.range,
                hitColor: stats.color,
                fxRef: fxRef,
                weaponSlot: this.slotIndex
            });
        }
    }
}