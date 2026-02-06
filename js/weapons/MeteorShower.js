import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class MeteorShower extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'meteor_shower';
        this.name = 'Meteor Shower';
        this.type = 'projectile';
    }

    getMappedStats() {
        const mapped = super.getMappedStats();
        const p = this.owner.stats;
        const s = this.getStats();

        mapped.damage *= (p.damageMult || 1.0);
        mapped.aoeRadius = (s.aoeRadius || 2.0) * (p.aoeRadius || 1.0);
        mapped.aoeDamage = (s.aoeDamage || 8) * (p.aoeDamage || 1.0);
        mapped.dotDamage = (s.dotDamage || 3) * (p.dotDamage || 1.0);
        mapped.dotDuration = (s.dotDuration || 3.0) * (p.dotDuration || 1.0);
        mapped.count = s.count || 3;
        
        return mapped;
    }

    getStats() {
        return {
            damage: 8 + (this.level * 2),
            aoeRadius: 2.0 + (this.level * 0.2),
            aoeDamage: 6 + (this.level * 2),
            dotDamage: 2 + (this.level * 1),
            dotDuration: 3.0,
            count: 3 + Math.floor((this.level - 1) / 2),
            cooldown: Math.max(2.0, 4.0 - (this.level * 0.3)),
            range: 10,
            color: '#FF4500'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+Damage';
        if (level === 3) return '+1 Meteor';
        if (level === 4) return '+AoE Radius';
        if (level === 5) return '+1 Meteor, DoT';
        return 'Stats Increased';
    }

    needsTarget() { return true; }

    fire(attackManager, target, stats) {
        const basePos = target.root.position.clone();
        
        for (let i = 0; i < stats.count; i++) {
            const offset = new THREE.Vector3(
                (Math.random() - 0.5) * 4,
                10 + Math.random() * 5,
                (Math.random() - 0.5) * 4
            );
            const startPos = basePos.clone().add(offset);
            const velocity = new THREE.Vector3(0, -15, 0);

            setTimeout(() => {
                let fxRef = null;
                if (window.gameManagerRef?.fxManager) {
                    fxRef = window.gameManagerRef.fxManager.spawnBillboard({
                        sprite: 'fireball',
                        position: startPos,
                        velocity: velocity,
                        scale: 0.8,
                        color: stats.color,
                        life: 1.0
                    });
                }

                attackManager.addAttack({
                    mesh: null,
                    position: startPos,
                    velocity: velocity,
                    life: 1.0,
                    damage: stats.damage,
                    aoeRadius: stats.aoeRadius,
                    aoeDamage: stats.aoeDamage,
                    dotDamage: stats.dotDamage,
                    dotDuration: stats.dotDuration,
                    owner: this.owner,
                    radius: 0.5,
                    hitColor: stats.color,
                    hitSound: 'explode',
                    fxRef: fxRef,
                    onUpdate: (att, dt) => {
                        if (att.position.y <= 0.5) {
                            att.life = 0;
                        }
                    }
                });
            }, i * 100);
        }
    }
}