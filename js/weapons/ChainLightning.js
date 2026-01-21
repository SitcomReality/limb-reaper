import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class ChainLightning extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'chain_lightning';
        this.name = 'Chain Lightning';
        this.type = 'projectile';
    }

    getStats() {
        return {
            damage: 18 + (this.level * 6),
            cooldown: Math.max(0.8, 2.0 - (this.level * 0.2)),
            range: 10,
            chains: 2 + this.level,
            color: '#ffff00'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+1 Chain';
        if (level === 3) return '+Damage';
        if (level === 4) return '+1 Chain';
        if (level === 5) return 'Massive Chains';
        return 'Stats Increased';
    }

    needsTarget() { return true; }

    fire(attackManager, target, stats) {
        this.chainHit(attackManager, target, stats, stats.chains, []);
    }

    chainHit(attackManager, target, stats, chainsLeft, hitTargets) {
        if (!target || chainsLeft <= 0 || hitTargets.includes(target)) return;

        // Visual bolt
        const geo = new THREE.SphereGeometry(0.2, 8, 8);
        const mat = new THREE.MeshStandardMaterial({ 
            color: stats.color,
            emissive: '#ffff00',
            emissiveIntensity: 3
        });
        const mesh = new THREE.Mesh(geo, mat);

        const targetPos = target.root.position.clone().add(new THREE.Vector3(0, 1, 0));

        attackManager.addAttack({
            mesh: mesh,
            position: targetPos,
            life: 0.3,
            damage: stats.damage,
            owner: this.owner,
            piercing: false,
            radius: 0.8,
            hitColor: '#ffff00',
            hitSound: 'shoot_lightning'
        });

        // Mark as hit
        hitTargets.push(target);

        // Find next target
        if (chainsLeft > 1) {
            const enemies = this.findNearbyEnemies(target.root.position, stats.range * 1.5);
            const nextTarget = enemies.find(e => !hitTargets.includes(e) && e.state === 'ACTIVE');
            
            setTimeout(() => {
                this.chainHit(attackManager, nextTarget, stats, chainsLeft - 1, hitTargets);
            }, 100);
        }
    }

    findNearbyEnemies(position, range) {
        // Access via owner's scene - hacky but works
        if (!window.gameManagerRef) return [];
        const enemies = window.gameManagerRef.getEnemies();
        return enemies.filter(e => {
            return e.root.position.distanceTo(position) < range;
        }).sort((a, b) => {
            return a.root.position.distanceTo(position) - b.root.position.distanceTo(position);
        });
    }
}