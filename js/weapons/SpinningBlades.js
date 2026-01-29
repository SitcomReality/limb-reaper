import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class SpinningBlades extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'spinning_blades';
        this.name = 'Spinning Blades';
        this.type = 'orbital';
        this.activeAttacks = [];
    }

    getStats() {
        return {
            damage: 10 + (this.level * 3),
            count: 1 + Math.floor((this.level - 1) / 2),
            speed: 2.0 + (this.level * 0.5),
            radius: 2.0 + (this.level * 0.2),
            color: '#00BFFF'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+Damage, +Speed';
        if (level === 3) return '+1 Blade';
        if (level === 4) return '+Range';
        if (level === 5) return '+1 Blade, Piercing';
        return 'Stats Increased';
    }

    update(delta, attackManager, enemies) {
        const stats = this.getStats();
        const time = performance.now() / 1000;

        // Ensure we have correct number of blades
        if (this.activeAttacks.length < stats.count) {
            const geo = new THREE.BoxGeometry(0.5, 0.1, 0.5);
            const mat = new THREE.MeshStandardMaterial({ color: stats.color, metalness: 0.8, roughness: 0.2 });
            const mesh = new THREE.Mesh(geo, mat);

            const attack = attackManager.addAttack({
                mesh: mesh,
                position: new THREE.Vector3(),
                life: 999999, // Persistent
                damage: stats.damage,
                owner: this.owner,
                piercing: true,
                isPersistent: true,
                hitInterval: 0.5,
                radius: 0.8,
                onUpdate: (att, dt) => {
                    // Update managed by weapon class
                }
            });
            this.activeAttacks.push(attack);
        }

        // Update positions
        this.activeAttacks.forEach((attack, index) => {
            attack.damage = stats.damage; 
            
            const angleStep = (Math.PI * 2) / this.activeAttacks.length;
            const angle = time * stats.speed + (index * angleStep);
            
            const x = Math.cos(angle) * stats.radius;
            const z = Math.sin(angle) * stats.radius;
            
            attack.position.copy(this.owner.root.position).add(new THREE.Vector3(x, 1, z));
            attack.rotation = { x: 0, y: -angle, z: 0 }; // Face outward
        });
    }
}