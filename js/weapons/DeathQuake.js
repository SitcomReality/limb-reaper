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
            radius: (1.5 + (this.level >= 4 ? 0.5 : 0)) * 0.5,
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

        const finalRadius = stats.radius * (pStats.aoeRadius || 1.0);
        const step = finalRadius * 1.5;

        // Visual: Create a single capsule mesh instead of overlapping circles
        // A capsule with length (3 * step) covers the span from center of circle -1 to circle 2
        const capsuleLen = 3 * step;
        const visualGeo = new THREE.CapsuleGeometry(finalRadius, capsuleLen, 4, 16);
        // Rotate geometry to lay flat along Z (Three.js capsules are Y-up by default)
        visualGeo.rotateX(Math.PI / 2);
        
        const visualMat = new THREE.MeshStandardMaterial({ 
            color: stats.color, 
            transparent: true, 
            opacity: 0.6,
            emissive: stats.color,
            emissiveIntensity: 0.5,
            depthWrite: false // Helps prevent z-fighting with ground or other effects
        });
        const visualMesh = new THREE.Mesh(visualGeo, visualMat);
        // Ensure the visual mesh won't be culled unexpectedly when partially offscreen
        visualMesh.frustumCulled = false;

        // We'll keep references to the hit/collision attacks so the visual can mirror their remaining life.
        const hitAttacks = [];

        // Visual Center is halfway between indices 0 and 3 (which is 1.5 * step)
        const visualPos = this.owner.root.position.clone()
            .add(new THREE.Vector3(0, 0.05, 0)) // Slightly above ground
            .add(dir.clone().multiplyScalar(1.5 * step));

        // Create the "Visual" attack (radius 0 so it doesn't process hits)
        const visualAttack = attackManager.addAttack({
            mesh: visualMesh,
            position: visualPos,
            rotation: { x: 0, y: Math.atan2(dir.x, dir.z), z: 0 },
            life: stats.duration,
            damage: 0,
            owner: this.owner,
            radius: 0,
            // Visual's onUpdate will:
            // - keep itself alive until all linked hitAttacks are expired
            // - follow the owner/dir position so it stays aligned if player moves slightly
            // - fade based on the maximum remaining life of the hit attacks
            onUpdate: (att, dt) => {
                // Compute the maximum remaining life among linked hit attacks
                let maxLife = 0;
                for (const h of hitAttacks) {
                    if (h && typeof h.life === 'number') {
                        maxLife = Math.max(maxLife, h.life);
                    }
                }
                // If any linked hit attack still has life, extend visual's life to match so it isn't removed early.
                if (maxLife > 0) {
                    att.life = Math.max(att.life, maxLife);
                }

                // Recompute visual position to track the player's current position + dir offset,
                // in case player moves a bit while the quake lingers.
                const currentOwnerPos = this.owner.root.position.clone();
                const desiredCenter = currentOwnerPos.add(new THREE.Vector3(0, 0.05, 0)).add(dir.clone().multiplyScalar(1.5 * step));
                att.position.copy(desiredCenter);
                if (att.mesh) {
                    att.mesh.position.copy(att.position);
                    att.mesh.rotation.y = Math.atan2(dir.x, dir.z);
                    const lifeFrac = Math.max(0, Math.min(1, att.life / stats.duration));
                    att.mesh.material.opacity = lifeFrac * 0.6;
                    att.mesh.scale.setScalar(1.0 + Math.sin(att.age * 5) * 0.03);
                }
            }
        });

        // Hitboxes: Create 4 invisible circular attacks for high-fidelity collision
        for (let i = 0; i <= 3; i++) {
            const offsetDist = i * step;
            const pos = this.owner.root.position.clone()
                .add(new THREE.Vector3(0, 0.1, 0))
                .add(dir.clone().multiplyScalar(offsetDist));

            const hitAttack = attackManager.addAttack({
                mesh: null, // Invisible
                position: pos,
                life: stats.duration, 
                damage: stats.damage,
                owner: this.owner,
                piercing: true,
                isPersistent: true,
                hitInterval: 0.5,
                radius: finalRadius * 1.1, // Slight pad for collision feel
                hitColor: '#ffffff',
                hitSound: 'impact_heavy'
            });

            // Keep track so visualAttack can mirror their remaining life
            if (hitAttack) hitAttacks.push(hitAttack);
        }
    }
}