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
        // Reduce raw damage roughly to ~25% of previous values
        let dmg = (25 + (this.level - 1) * 10) * 0.25;
        if (this.level >= 5) dmg *= 0.25; // keep the level 5 extra-scaling but reduced proportionally
        
        const baseRange = 6.0 + (this.level >= 4 ? 3.0 : 0);

        return {
            damage: dmg,
            // Increase time between attacks by ~4x
            cooldown: Math.max(0.8, (1.0 - (this.level * 0.1)) * 4.0),
            range: baseRange,
            aimRange: baseRange * 1.5,
            radius: 1.5 + (this.level >= 4 ? 0.5 : 0),
            duration: 1.8,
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

    // Ensure the weapon requests a target from the Weapon.update flow
    needsTarget() { return true; }

    // Override default findTarget to search out to aimRange (50% further than rectangle length)
    findTarget(enemies) {
        let nearest = null;
        let minDist = Infinity;
        const stats = this.getStats();
        const range = stats.aimRange || stats.range || 5;

        enemies.forEach(enemy => {
            if (enemy.state !== 'ACTIVE') return;
            const d = this.owner.root.position.distanceTo(enemy.root.position);
            if (d < range && d < minDist) {
                minDist = d;
                nearest = enemy;
            }
        });
        return nearest;
    }

    fire(attackManager, target, stats) {
        const pStats = this.owner.stats;
        
        // Direction towards target (or random if none), forced to be strictly horizontal
        let dir;
        if (target && target.root) {
            dir = new THREE.Vector3().subVectors(target.root.position, this.owner.root.position);
        } else {
            dir = new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5);
        }
        dir.y = 0;
        
        // Fallback for zero-length direction to avoid NaN rotations
        if (dir.lengthSq() < 0.001) {
            dir.set(0, 0, 1);
        }
        dir.normalize();

        // Create a chain of 4 circles: 1 behind, 3 in front
        // Indices: -1, 0, 1, 2
        const finalRadius = stats.radius * (pStats.aoeRadius || 1.0);
        // Step size slightly less than diameter to ensure overlap
        const step = finalRadius * 1.5;

        for (let i = -1; i <= 2; i++) {
            const offsetDist = i * step;
            const pos = this.owner.root.position.clone()
                .add(new THREE.Vector3(0, 0.1, 0))
                .add(dir.clone().multiplyScalar(offsetDist));

            // Visual: Flat cylinder (circle) on ground
            const geo = new THREE.CylinderGeometry(finalRadius, finalRadius, 0.2, 16);
            const mat = new THREE.MeshStandardMaterial({ 
                color: stats.color, 
                transparent: true, 
                opacity: 0.6,
                emissive: stats.color,
                emissiveIntensity: 0.5
            });
            const mesh = new THREE.Mesh(geo, mat);

            attackManager.addAttack({
                mesh: mesh,
                position: pos,
                life: stats.duration, 
                damage: stats.damage,
                owner: this.owner,
                piercing: true,
                isPersistent: true, // Hits enemies periodically while they stand in it
                hitInterval: 0.5,
                // Pad collision radius slightly to compensate for vertical offset 
                // (attack is on ground, enemy center is higher up)
                radius: finalRadius * 1.3, 
                hitColor: '#ffffff',
                hitSound: 'impact_heavy',
                onUpdate: (att, dt) => {
                    // Fade out over lifetime
                    if (att.mesh) {
                        att.mesh.material.opacity = (att.life / stats.duration) * 0.6;
                        // Slight pulse
                        att.mesh.scale.setScalar(1.0 + Math.sin(att.age * 5) * 0.05);
                    }
                }
            });
        }
    }
}