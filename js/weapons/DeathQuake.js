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

        // Determine horizontal direction toward the target (or random)
        let dir;
        if (target && target.root) {
            dir = new THREE.Vector3().subVectors(target.root.position, this.owner.root.position);
        } else {
            dir = new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5);
        }
        dir.y = 0;
        if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
        dir.normalize();

        // Collision chain parameters (kept for gameplay hit checks)
        const finalRadius = stats.radius * (pStats.aoeRadius || 1.0);
        const step = finalRadius * 1.5; // spacing of circle collision checks
        const offsets = [-1, 0, 1, 2];

        // Create a single contiguous visual mesh (thin box) that spans the same area as the chain.
        // This avoids z-fighting and overlapping transparency while preserving the same coverage.
        const totalLength = (offsets[offsets.length - 1] - offsets[0]) * step; // span from -1*step to 2*step => 3*step
        const visualGeo = new THREE.BoxGeometry(finalRadius * 2, 0.18, totalLength);
        const visualMat = new THREE.MeshStandardMaterial({
            color: stats.color,
            transparent: true,
            opacity: 0.6,
            emissive: stats.color,
            emissiveIntensity: 0.5,
            depthWrite: false // help avoid z-fighting with ground and other transparent objects
        });
        const visualMesh = new THREE.Mesh(visualGeo, visualMat);

        // Orient the visual so its "back" edge sits flush with the player's feet and it extends forward.
        // The box's local center is at half its length; we offset the center forward by totalLength/2.
        const centerOffset = dir.clone().multiplyScalar(totalLength / 2);
        const visualPos = this.owner.root.position.clone().add(new THREE.Vector3(0, 0.09, 0)).add(centerOffset);
        visualMesh.position.copy(visualPos);

        // Rotate the visual to face the attack direction
        // mesh.rotation.y should match the heading (atan2(x,z))
        const angle = Math.atan2(dir.x, dir.z);
        visualMesh.rotation.y = angle;

        // Add visual mesh to scene as a single mesh
        attackManager.scene.add(visualMesh);

        // Make the visual fade and pulse via an onUpdate attached to a lightweight visual-tracker attack entry
        // This attack entry will have no collision purpose (mesh-only controller).
        const visualController = attackManager.addAttack({
            mesh: visualMesh,
            position: visualMesh.position.clone(),
            life: stats.duration,
            damage: 0,
            owner: this.owner,
            piercing: false,
            isPersistent: true,
            hitInterval: 1.0,
            radius: 0.0,
            onUpdate: (att, dt) => {
                if (!att.mesh) return;
                // Keep the visual glued to the owner (so if player is nudged it remains aligned)
                const newCenter = this.owner.root.position.clone().add(new THREE.Vector3(0, 0.09, 0)).add(dir.clone().multiplyScalar(totalLength / 2));
                att.mesh.position.copy(newCenter);
                att.mesh.rotation.y = angle;

                // Fade and subtle pulse
                const t = att.life / stats.duration;
                att.mesh.material.opacity = Math.max(0, t * 0.6);
                const pulse = 1.0 + Math.sin(att.age * 5) * 0.03;
                att.mesh.scale.set(pulse, 1, pulse);
            }
        });

        // Add the actual collision checks as separate attack entries but WITHOUT meshes to avoid overlap rendering.
        // These maintain the same positions and radii as before so gameplay remains unchanged.
        for (let i = 0; i < offsets.length; i++) {
            const offsetDist = offsets[i] * step;
            const pos = this.owner.root.position.clone()
                .add(new THREE.Vector3(0, 0.1, 0))
                .add(dir.clone().multiplyScalar(offsetDist));

            attackManager.addAttack({
                mesh: null, // no visual mesh for collision-only entries
                position: pos,
                life: stats.duration,
                damage: stats.damage,
                owner: this.owner,
                piercing: true,
                isPersistent: true,
                hitInterval: 0.5,
                radius: finalRadius * 1.3, // same padded collision radius
                hitColor: '#ffffff',
                hitSound: 'impact_heavy',
                // empty onUpdate for collision-only entries (keeps them minimal)
                onUpdate: null
            });
        }
    }
}