import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class StickyBomb extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'sticky_bomb';
        this.name = 'Sticky Bomb';
        this.type = 'projectile';
    }

    getMappedStats() {
        const mapped = super.getMappedStats();
        const p = this.owner.stats;
        const s = this.getStats();

        // Damage stats affect the initial hit and zone damage
        mapped.damage *= (p.damageMult || 1.0);
        mapped.zoneDamage = (s.zoneDamage || 5) * (p.dotDamage || 1.0);
        mapped.zoneDuration = (s.zoneDuration || 3.0) * (p.dotDuration || 1.0);
        mapped.zoneRadius = (s.zoneRadius || 2.0) * (p.aoeRadius || 1.0);
        mapped.knockback = (s.knockback || 3.0) * (p.knockback || 1.0);
        
        return mapped;
    }

    getStats() {
        return {
            damage: 2 + (this.level * 0.5),
            zoneDamage: 3 + (this.level * 1),
            zoneDuration: 3.0 + (this.level * 0.3),
            zoneRadius: 2.0 + (this.level * 0.2),
            knockback: 3.0 + (this.level * 0.5),
            cooldown: Math.max(1.5, 3.0 - (this.level * 0.2)),
            range: 12,
            speed: 10,
            color: '#FFD700'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+Zone Duration';
        if (level === 3) return '+Knockback';
        if (level === 4) return '+Zone Radius';
        if (level === 5) return 'Massive Stall';
        return 'Stats Increased';
    }

    needsTarget() { return true; }

    fire(attackManager, target, stats) {
        const dir = new THREE.Vector3().subVectors(target.root.position, this.owner.root.position).normalize();
        const velocity = dir.multiplyScalar(stats.speed);

        let fxRef = null;
        if (window.gameManagerRef?.fxManager) {
            fxRef = window.gameManagerRef.fxManager.spawnBillboard({
                sprite: 'orb',
                position: this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)),
                velocity: velocity,
                scale: 0.5,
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
            hitSound: 'explode',
            fxRef: fxRef,
            onHit: (enemy, attack) => {
                this.spawnZone(attack.position, stats, attackManager);
            }
        });
    }

    spawnZone(position, stats, attackManager) {
        const geo = new THREE.CircleGeometry(stats.zoneRadius, 32);
        geo.rotateX(-Math.PI / 2);
        
        const mat = new THREE.MeshBasicMaterial({
            color: stats.color,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const mesh = new THREE.Mesh(geo, mat);

        attackManager.addAttack({
            mesh: mesh,
            position: position.clone().add(new THREE.Vector3(0, 0.1, 0)),
            life: stats.zoneDuration,
            damage: stats.zoneDamage,
            owner: this.owner,
            piercing: true,
            isPersistent: true,
            hitInterval: 0.3,
            radius: stats.zoneRadius,
            knockback: stats.knockback,
            onUpdate: (att, dt) => {
                const pulse = Math.sin(att.age * 8) * 0.2 + 0.6;
                att.mesh.material.opacity = pulse;
                att.mesh.rotation.y += dt * 3;
            }
        });
    }
}