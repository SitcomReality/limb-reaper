import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class MeleePummel extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'death_quake';
        this.name = 'Death Quake';
        this.type = 'melee';
    }

    getStats() {
        return {
            damage: 25 + (this.level - 1) * 10,
            cooldown: Math.max(0.2, 1.0 - (this.level * 0.1)),
            range: 2.5,
            width: 2.0,
            length: 4.0,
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
        const pStats = this.owner.stats;
        // Direction towards target (or random if none)
        const dir = target ? new THREE.Vector3().subVectors(target.root.position, this.owner.root.position).normalize() :
                           new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).normalize();
        const pos = this.owner.root.position.clone().add(new THREE.Vector3(0, 0.2, 0));
        
        // Rectangle extending from player
        const geo = new THREE.BoxGeometry(stats.width, 0.4, stats.length);
        const mat = new THREE.MeshStandardMaterial({ color: stats.color, transparent: true, opacity: 0.5 });
        const mesh = new THREE.Mesh(geo, mat);
        
        // Orient rectangle along direction
        mesh.lookAt(pos.clone().add(dir));
        
        attackManager.addAttack({
            mesh: mesh,
            position: pos,
            life: 0.6, // Longer linger
            damage: stats.damage,
            owner: this.owner,
            piercing: true,
            isPersistent: false,
            radius: Math.max(stats.width, stats.length) * 0.6,
            hitColor: '#ffffff',
            hitSound: 'impact_heavy'
        });
    }
}