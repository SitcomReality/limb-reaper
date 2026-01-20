import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class MeleePummel extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'melee_pummel';
        this.name = 'Melee Pummel';
        this.type = 'melee';
    }

    getStats() {
        return {
            damage: 25 + (this.level - 1) * 10,
            cooldown: Math.max(0.2, 1.0 - (this.level * 0.1)),
            range: 2.5,
            radius: 1.5,
            color: '#ffaa00'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+10 Damage';
        if (level === 3) return 'Faster Attacks';
        if (level === 4) return '+50% Range';
        if (level === 5) return 'Double Damage';
        return 'Stats Increased';
    }

    needsTarget() { return true; }

    fire(attackManager, target, stats) {
        // Create a short-lived hitbox in front of player
        const offset = new THREE.Vector3(0, 1, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.owner.root.rotation.y);
        const pos = this.owner.root.position.clone().add(offset);
        
        // Visuals
        const geo = new THREE.BoxGeometry(1, 1, 1);
        const mat = new THREE.MeshStandardMaterial({ color: stats.color, transparent: true, opacity: 0.5 });
        const mesh = new THREE.Mesh(geo, mat);
        
        attackManager.addAttack({
            mesh: mesh,
            position: pos,
            life: 0.2, // Very short life
            damage: stats.damage,
            owner: this.owner,
            piercing: true, // Hits everything in the swing
            isPersistent: false,
            radius: stats.radius,
            hitColor: '#ffffff',
            hitSound: 'impact_heavy'
        });
    }
}