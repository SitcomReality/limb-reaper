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
                trail: stats.trail,
                aura: stats.aura,
                chains: stats.chains,
                owner: this.owner,
                radius: 0.3,
                maxRange: stats.range,
                hitColor: stats.color,
                fxRef: fxRef,
                weaponSlot: this.slotIndex,
                onHit: (enemy, attack) => {
                    if (stats.zoneSize > 0 && window.gameManagerRef) {
                        this.spawnLingeringZone(attack.position, stats, window.gameManagerRef.attackManager);
                    }
                }
            });
        }
    }

    spawnLingeringZone(position, stats, attackManager) {
        const geo = new THREE.CircleGeometry(stats.zoneSize, 32);
        geo.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({
            color: stats.color,
            transparent: true,
            opacity: 0.4,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const mesh = new THREE.Mesh(geo, mat);
        attackManager.addAttack({
            mesh: mesh,
            position: position.clone().add(new THREE.Vector3(0, 0.1, 0)),
            life: stats.zoneDuration,
            damage: stats.damage * 0.5,
            owner: this.owner,
            piercing: true,
            isPersistent: true,
            hitInterval: 0.4,
            radius: stats.zoneSize,
            onUpdate: (att, dt) => {
                att.mesh.material.opacity = 0.2 + Math.sin(att.age * 10) * 0.1;
            }
        });
    }
}