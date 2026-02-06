import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class BoneShards extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'bone_shards';
        this.name = 'Bone Shards';
        this.type = 'projectile';
    }

    getMappedStats() {
        const mapped = super.getMappedStats();
        const p = this.owner.stats;
        const s = this.getStats();

        mapped.damage *= (p.damageMult || 1.0);
        mapped.count = s.count + Math.floor((p.piercing || 0) * 2);
        mapped.lifesteal = (s.lifesteal || 0.1) + (p.vampirism || 0);
        mapped.piercing = true;
        
        return mapped;
    }

    getStats() {
        return {
            damage: 6 + (this.level * 1.5),
            count: 5 + (this.level * 2),
            lifesteal: 0.1 + (this.level * 0.02),
            cooldown: Math.max(1.0, 2.5 - (this.level * 0.2)),
            range: 15,
            speed: 18,
            color: '#F5F5DC'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+2 Shards';
        if (level === 3) return '+Lifesteal';
        if (level === 4) return '+2 Shards';
        if (level === 5) return 'Rapid Fire';
        return 'Stats Increased';
    }

    needsTarget() { return true; }

    fire(attackManager, target, stats) {
        const baseDir = new THREE.Vector3().subVectors(target.root.position, this.owner.root.position).normalize();
        
        for (let i = 0; i < stats.count; i++) {
            const spread = 0.3;
            const angle = (i - stats.count / 2) * spread / stats.count;
            const dir = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
            const velocity = dir.multiplyScalar(stats.speed);

            let fxRef = null;
            if (window.gameManagerRef?.fxManager) {
                fxRef = window.gameManagerRef.fxManager.spawnBillboard({
                    sprite: 'spark',
                    position: this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)),
                    velocity: velocity,
                    scale: 0.3,
                    color: stats.color,
                    life: 1.5
                });
            }

            attackManager.addAttack({
                mesh: null,
                position: this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)),
                velocity: velocity,
                life: 1.5,
                damage: stats.damage,
                owner: this.owner,
                piercing: stats.piercing,
                radius: 0.25,
                maxRange: stats.range,
                hitColor: '#FFFFFF',
                fxRef: fxRef,
                lifesteal: stats.lifesteal
            });
        }
    }
}