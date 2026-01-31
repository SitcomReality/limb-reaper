import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class SpinningBlades extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'spinning_blades';
        this.name = 'Spinning Blades';
        this.type = 'orbiting';
        this.activeAttacks = [];
    }

    getStats() {
        return {
            damage: 8 + (this.level * 2),
            count: 1 + Math.floor((this.level - 1) / 2),
            speed: 2.0 + (this.level * 0.3),
            radius: 2.5 + (this.level * 0.2),
            hitInterval: 0.5,
            color: '#00E5FF'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+Damage, +Speed';
        if (level === 3) return '+1 Blade';
        if (level === 4) return '+Radius';
        if (level === 5) return '+1 Blade, Piercing';
        return 'Stats Increased';
    }

    update(delta, attackManager, enemies) {
        // Purge any attacks that were cleared from the scene (e.g. by AttackManager.clear at wave start)
        this.activeAttacks = this.activeAttacks.filter(a => a.life > 0 && a.mesh.parent);

        const stats = this.getMappedStats();
        const time = performance.now() / 1000;

        // Ensure we have correct number of blades
        if (this.activeAttacks.length < stats.count) {
            const geo = new THREE.BoxGeometry(0.5, 0.1, 0.5);
            const mat = new THREE.MeshStandardMaterial({ color: this.getStats().color, metalness: 0.8, roughness: 0.2 });
            const mesh = new THREE.Mesh(geo, mat);

            const attack = attackManager.addAttack({
                mesh: mesh,
                position: new THREE.Vector3(),
                life: 999999, // Persistent
                damage: stats.damage,
                owner: this.owner,
                piercing: true,
                isPersistent: true,
                hitInterval: stats.hitInterval,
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
            attack.hitInterval = stats.hitInterval;
            attack.critChance = stats.critChance;
            attack.critDamage = stats.critDamage;

            // MAPPED ORBITING STATS (Already pre-calculated in Weapon.js)
            const currentOrbitRadius = stats.radius;
            const currentMeshScale = stats.aoeRadius;
            attack.mesh.scale.setScalar(currentMeshScale);
            attack.radius = 0.8 * currentMeshScale;
            
            const angleStep = (Math.PI * 2) / this.activeAttacks.length;
            const angle = time * stats.speed + (index * angleStep);
            
            const x = Math.cos(angle) * currentOrbitRadius;
            const z = Math.sin(angle) * currentOrbitRadius;
            
            attack.position.copy(this.owner.root.position).add(new THREE.Vector3(x, 1, z));
            attack.rotation = { x: 0, y: -angle, z: 0 }; // Face outward
        });
    }
}