import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class PoisonCloud extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'poison_cloud';
        this.name = 'Poison Cloud';
        this.type = 'area';
    }

    getStats() {
        return {
            damage: 5 + (this.level * 2),
            cooldown: Math.max(1.0, 3.0 - (this.level * 0.3)),
            radius: 3.5 + (this.level * 0.4),
            duration: 4.0 + (this.level * 0.5),
            color: '#CCFF00'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+Duration, +Radius';
        if (level === 3) return '+Damage';
        if (level === 4) return 'Faster Cooldown';
        if (level === 5) return 'Massive Cloud';
        return 'Stats Increased';
    }

    needsTarget() { return true; }

    fire(attackManager, target, stats) {
        const geo = new THREE.CylinderGeometry(stats.radius, stats.radius, 0.5, 16);
        const mat = new THREE.MeshStandardMaterial({ 
            color: stats.color,
            transparent: true,
            opacity: 0.4,
            emissive: '#99DD00'
        });
        const mesh = new THREE.Mesh(geo, mat);

        const targetPos = target.root.position.clone();

        attackManager.addAttack({
            mesh: mesh,
            position: targetPos.add(new THREE.Vector3(0, 0.25, 0)),
            life: stats.duration,
            damage: stats.damage,
            owner: this.owner,
            piercing: true,
            isPersistent: true,
            hitInterval: 0.5,
            radius: stats.radius,
            hitColor: '#CCFF00',
            onUpdate: (att, dt) => {
                att.mesh.rotation.y += dt * 2;
                const pulse = Math.sin(att.age * 3) * 0.1 + 0.4;
                att.mesh.material.opacity = pulse;
            }
        });
    }
}