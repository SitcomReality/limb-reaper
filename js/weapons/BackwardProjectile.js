import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class BackwardProjectile extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'backward_projectile';
        this.name = 'Retreat Fire';
        this.type = 'projectile';
        this.slotIndex = 0;
    }

    getStats() {
        return {
            damage: 8,
            cooldown: 0.6,
            range: 12,
            speed: 14,
            count: 1,
            color: '#FF6600'
        };
    }

    getLevelDescription(level) {
        return `Level ${level} - Damage increased`;
    }

    fire(attackManager, target, stats) {
        // Shoot backwards from player facing direction
        const backwardDir = new THREE.Vector3(
            -Math.sin(this.owner.root.rotation.y),
            0,
            -Math.cos(this.owner.root.rotation.y)
        ).normalize();
        
        const velocity = backwardDir.multiplyScalar(stats.speed);

        let fxRef = null;
        if (window.gameManagerRef?.fxManager) {
            fxRef = window.gameManagerRef.fxManager.spawnBillboard({
                sprite: 'fireball',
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
            owner: this.owner,
            radius: 0.3,
            maxRange: stats.range,
            hitColor: stats.color,
            fxRef: fxRef,
            weaponSlot: this.slotIndex,
            // Pass through weapon effects
            chains: stats.chains,
            piercing: stats.piercing,
            aoeRadius: stats.aoeRadius,
            aoeDamage: stats.aoeDamage,
            dotDamage: stats.dotDamage,
            dotDuration: stats.dotDuration,
            zoneSize: stats.zoneSize,
            zoneDuration: stats.zoneDuration
        });
    }
}