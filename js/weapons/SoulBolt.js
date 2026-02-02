import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class SoulBolt extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'soul_bolt';
        this.name = 'Soul Bolt';
        this.type = 'projectile';
    }

    getStats() {
        return {
            damage: 1.5 + (this.level * 0.5),
            aoeRadius: 1.2, // Small
            aoeDamage: 1.5 + (this.level * 0.5), // Low AoE
            dotDamage: 3 + (this.level * 1), // Low DoT damage
            dotDuration: 5.0, // Long duration
            cooldown: Math.max(0.4, 1.2 - (this.level * 0.15)),
            range: 12,
            speed: 10,
            count: 1 + (this.level * 2),
            homing: this.level >= 3,
            color: '#FF00FF'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+2 Bolts, +Damage';
        if (level === 3) return '+2 Bolts, Homing';
        if (level === 4) return '+2 Bolts, +Damage';
        if (level === 5) return '+2 Bolts, Rapid Fire';
        return 'Stats Increased';
    }

    needsTarget() { return true; }

    fire(attackManager, target, stats) {
        const count = stats.count;
        const baseDir = new THREE.Vector3().subVectors(target.root.position, this.owner.root.position).normalize();

        for (let i = 0; i < count; i++) {
            const angleOffset = count > 1 ? (i - (count - 1) / 2) * 0.15 : 0;
            const dir = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angleOffset);
            const velocity = dir.multiplyScalar(stats.speed);

            // Spawn visual via FXManager
            let fxRef = null;
            if (window.gameManagerRef && window.gameManagerRef.fxManager) {
                fxRef = window.gameManagerRef.fxManager.spawnBillboard({
                    sprite: 'soul',
                    position: this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)),
                    velocity: velocity,
                    scale: 0.4,
                    color: stats.color,
                    life: 2.0,
                    onUpdate: stats.homing ? (fx, dt) => {
                        if (target && target.state === 'ACTIVE') {
                            const toTarget = new THREE.Vector3().subVectors(target.root.position, fx.position).normalize();
                            fx.velocity.lerp(toTarget.multiplyScalar(stats.speed), dt * 3);
                        }
                    } : null
                });
            }

            // Hitbox with synchronized homing. Attach fxRef so visuals are destroyed with the attack.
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
                owner: this.owner,
                piercing: stats.piercing,
                radius: 0.4,
                maxRange: stats.range,
                hitColor: '#CC99FF',
                fxRef: fxRef,
                onUpdate: stats.homing ? (att, dt) => {
                    if (target && target.state === 'ACTIVE') {
                        const toTarget = new THREE.Vector3().subVectors(target.root.position, att.position).normalize();
                        att.velocity.lerp(toTarget.multiplyScalar(stats.speed), dt * 3);
                    }
                    // Sync FX position if available
                    if (fxRef) {
                        fxRef.position.copy(att.position);
                        fxRef.velocity.copy(att.velocity);
                    }
                } : null
            });
        }
    }
}