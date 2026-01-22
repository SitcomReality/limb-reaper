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
        
        const baseLen = 4.0 + (this.level >= 4 ? 2.0 : 0);

        return {
            damage: dmg,
            // Increase time between attacks by ~4x
            cooldown: Math.max(0.8, (1.0 - (this.level * 0.1)) * 4.0),
            // 'range' remains the visual/impact length of the rectangle
            range: baseLen,
            width: 2.0,
            length: baseLen,
            // aimRange: the distance at which the weapon will start aiming toward enemies
            aimRange: baseLen * 1.5, // 50% further than the rectangle length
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
        // Use current world position of the player's root
        const playerPos = this.owner.root.position.clone().add(new THREE.Vector3(0, 0.1, 0));
        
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

        // Incorporate player modifiers
        // Make the damage rectangle twice as long, then position its center so 25% of its length is behind the player.
        const finalLength = stats.length * 2.0 * (pStats.range || 1.0);
        const finalWidth = stats.width * (pStats.aoeRadius || 1.0);

        // Place the center at 25% of the final length forward from the player's feet,
        // so the rectangle extends 50% forward and 50% backward relative to that center,
        // resulting in 25% of the rectangle sitting behind the player.
        const centerPos = playerPos.clone().add(dir.clone().multiplyScalar(finalLength * 0.25));
        
        // Create rectangle geometry - Z is length (the direction it points)
        const geo = new THREE.BoxGeometry(finalWidth, 0.5, finalLength);
        const mat = new THREE.MeshStandardMaterial({ 
            color: stats.color, 
            transparent: true, 
            opacity: 0.6,
            emissive: stats.color,
            emissiveIntensity: 0.5
        });
        const mesh = new THREE.Mesh(geo, mat);
        
        // IMPORTANT: Set mesh position before calling lookAt so the orientation is calculated from its intended spot
        mesh.position.copy(centerPos);
        mesh.lookAt(centerPos.clone().add(dir));
        
        attackManager.addAttack({
            mesh: mesh,
            position: centerPos,
            life: 1.8, // Doubled linger for more pronounced persisted damage rectangle
            damage: stats.damage,
            owner: this.owner,
            piercing: true,
            isPersistent: false,
            // Radius of collision sphere centered at the middle of the rectangle (kept for fallback systems)
            radius: Math.max(finalLength * 0.6, finalWidth * 0.5),
            hitColor: '#ffffff',
            hitSound: 'impact_heavy',
            // Provide an oriented bounding box (OBB) matching the visible rectangle so collisions align visually.
            // half extents in local box space (x = width/2, y = height/2, z = length/2)
            box: {
                center: centerPos.clone(),
                half: new THREE.Vector3(finalWidth * 0.5, 0.25, finalLength * 0.5),
                quaternion: mesh.quaternion.clone()
            }
        });
    }
}