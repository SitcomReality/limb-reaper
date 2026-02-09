import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class VortexBeam extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'vortex_beam';
        this.name = 'Vortex Beam';
        this.type = 'aura';
        this.activeBeam = null;
    }

    getMappedStats() {
        const mapped = super.getMappedStats();
        const p = this.owner.stats;
        const s = this.getStats();

        mapped.pullStrength = (s.pullStrength || 2.0) * (p.knockback || 1.0);
        mapped.range = (s.range || 5.0) * (p.range || 1.0) * (p.aoeRadius || 1.0);
        mapped.duration = (s.duration || 2.5) * (p.dotDuration || 1.0);
        mapped.hitInterval = (s.hitInterval || 0.15) / (p.dotDamage || 1.0) / (p.attackSpeed || 1.0);
        
        return mapped;
    }

    getStats() {
        return {
            damage: 4 + (this.level * 1.5),
            pullStrength: 2.0 + (this.level * 0.4),
            range: 5.0 + (this.level * 0.5),
            duration: 2.5,
            hitInterval: 0.15,
            cooldown: 4.0 - (this.level * 0.3),
            color: '#00FFFF'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+Pull Strength';
        if (level === 3) return '+Range';
        if (level === 4) return '+Damage';
        if (level === 5) return 'Faster Cooldown';
        return 'Stats Increased';
    }

    getCycleState() {
        if (this.activeBeam && this.activeBeam.life > 0) return 'active';
        return 'cooldown';
    }

    getCycleProgress() {
        const mapped = this.getMappedStats();
        if (this.activeBeam && this.activeBeam.life > 0) {
            return Math.max(0, Math.min(1, this.activeBeam.life / mapped.duration));
        }
        const stats = this.getStats();
        const effectiveCooldown = stats.cooldown / (this.owner.stats.attackSpeed || 1.0);
        return Math.max(0, Math.min(1, this.cooldownTimer / effectiveCooldown));
    }

    update(delta, attackManager, enemies) {
        const mapped = this.getMappedStats();
        
        if (!this.activeBeam || this.activeBeam.life <= 0) {
            this.cooldownTimer -= delta;
            if (this.cooldownTimer <= 0) {
                this.fire(attackManager, null, mapped);
                this.cooldownTimer = mapped.cooldown;
            }
        } else {
            // Pull enemies
            enemies.forEach(enemy => {
                if (enemy.state !== 'ACTIVE') return;
                const dist = this.activeBeam.position.distanceTo(enemy.root.position);
                if (dist <= mapped.range) {
                    const pullDir = this.activeBeam.position.clone().sub(enemy.root.position).normalize();
                    enemy.root.position.add(pullDir.multiplyScalar(mapped.pullStrength * delta));
                }
            });
        }
    }

    fire(attackManager, target, stats) {
        const geo = new THREE.CylinderGeometry(0.3, stats.range * 0.8, stats.range, 8, 1, true);
        geo.rotateX(Math.PI / 2);
        
        const mat = new THREE.MeshBasicMaterial({
            color: stats.color,
            transparent: true,
            opacity: 0.4,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending
        });
        const mesh = new THREE.Mesh(geo, mat);

        this.activeBeam = attackManager.addAttack({
            mesh: mesh,
            position: this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)),
            life: stats.duration,
            damage: stats.damage,
            owner: this.owner,
            piercing: true,
            isPersistent: true,
            hitInterval: stats.hitInterval,
            radius: stats.range,
            onUpdate: (att, dt) => {
                att.position.copy(this.owner.root.position).add(new THREE.Vector3(0, 1, 0));
                att.mesh.rotation.y += dt * 8;
                att.mesh.material.opacity = 0.3 + Math.sin(att.age * 10) * 0.15;
            }
        });
    }
}