import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class Whirlwind extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'whirlwind';
        this.name = 'Whirlwind';
        this.type = 'area';
        this.activeAttack = null;
        this.rotationSpeed = 0;
    }

    getStats() {
        return {
            damage: 8 + (this.level * 3),
            cooldown: 0.1,
            radius: 2.5 + (this.level * 0.3),
            duration: 3.0,
            color: '#00BFFF'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+Damage, +Radius';
        if (level === 3) return 'Longer Duration';
        if (level === 4) return '+Damage, Faster Spin';
        if (level === 5) return 'Massive Radius';
        return 'Stats Increased';
    }

    getCycleState() {
        if (this.activeAttack && this.activeAttack.life > 0) return 'active';
        return 'cooldown';
    }

    getCycleProgress() {
        const stats = this.getStats();
        if (this.activeAttack && this.activeAttack.life > 0) {
            return Math.max(0, Math.min(1, this.activeAttack.life / stats.duration));
        }
        const pStats = this.owner.stats;
        const effectiveCooldown = 5.0 / (pStats.attackSpeed || 1); // Using hardcoded 5.0 as per update loop
        return Math.max(0, Math.min(1, this.cooldownTimer / effectiveCooldown));
    }

    update(delta, attackManager, enemies) {
        const stats = this.getStats();
        const pStats = this.owner.stats;
        const effectiveCooldown = 4.2 / (pStats.attackSpeed || 1);
        
        if (!this.activeAttack || this.activeAttack.life <= 0) {
            this.cooldownTimer -= delta;
            
            if (this.cooldownTimer <= 0) {
                this.fire(attackManager, null, stats);
                this.cooldownTimer = effectiveCooldown;
            }
        } else {
            this.rotationSpeed += delta * 10;
            this.activeAttack.rotation = { x: 0, y: this.rotationSpeed, z: 0 };
            this.activeAttack.position.copy(this.owner.root.position).add(new THREE.Vector3(0, 0.5, 0));
        }
    }

    fire(attackManager, target, stats) {
        const geo = new THREE.TorusGeometry(stats.radius, 0.3, 8, 16);
        geo.rotateX(Math.PI / 2);
        const mat = new THREE.MeshStandardMaterial({ 
            color: stats.color, 
            emissive: '#0066FF',
            transparent: true,
            opacity: 0.7
        });
        const mesh = new THREE.Mesh(geo, mat);

        this.activeAttack = attackManager.addAttack({
            mesh: mesh,
            position: this.owner.root.position.clone().add(new THREE.Vector3(0, 0.5, 0)),
            life: stats.duration,
            damage: stats.damage,
            owner: this.owner,
            piercing: true,
            isPersistent: true,
            hitInterval: 0.2,
            radius: stats.radius
        });
    }
}