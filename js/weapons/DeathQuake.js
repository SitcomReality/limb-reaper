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
            color: '#FF6600'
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
        let minDistSq = Infinity;
        const stats = this.getStats();
        const range = stats.aimRange || stats.range || 5;
        const rangeSq = range * range;

        const ownerX = this.owner.root.position.x;
        const ownerZ = this.owner.root.position.z;

        enemies.forEach(enemy => {
            if (enemy.state !== 'ACTIVE') return;
            
            const dx = ownerX - enemy.root.position.x;
            const dz = ownerZ - enemy.root.position.z;
            const dSq = dx * dx + dz * dz;

            if (dSq < rangeSq && dSq < minDistSq) {
                minDistSq = dSq;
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
        const capsuleLen = 3 * step;
        const rotationY = Math.atan2(dir.x, dir.z);

        // Visual Center is 1.5 steps in front of the player
        const visualPos = this.owner.root.position.clone()
            .add(new THREE.Vector3(0, 0.1, 0))
            .add(dir.clone().multiplyScalar(1.5 * step));

        // Visual: Create a flat projected slash effect
        const slashWidth = finalRadius * 2;
        const slashLength = capsuleLen + finalRadius * 2;
        const visualGeo = new THREE.PlaneGeometry(slashWidth, slashLength);
        visualGeo.rotateX(-Math.PI / 2);
        
        // Load the cracks texture
        const textureLoader = new THREE.TextureLoader();
        const cracksTex = textureLoader.load('/img/texture_cracks.png');
        cracksTex.wrapS = cracksTex.wrapT = THREE.RepeatWrapping;
        // Randomize texture transform for variety
        cracksTex.offset.set(Math.random(), Math.random());
        cracksTex.rotation = Math.random() * Math.PI * 2;
        cracksTex.center.set(0.5, 0.5);

        // We use a canvas to create a custom alpha mask that fades the edges of the cracks
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        
        // Create radial-ish gradient to fade edges
        const gradient = ctx.createRadialGradient(128, 256, 0, 128, 256, 250);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.7, 'rgba(255, 255, 255, 0.8)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 256, 512);
        const alphaMap = new THREE.CanvasTexture(canvas);

        const visualMat = new THREE.MeshStandardMaterial({ 
            color: stats.color,
            map: cracksTex,
            alphaMap: alphaMap,
            emissive: stats.color,
            emissiveIntensity: 2.0,
            transparent: true, 
            opacity: 0.9,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending
        });
        const visualMesh = new THREE.Mesh(visualGeo, visualMat);
        visualMesh.frustumCulled = false;
        visualMesh.renderOrder = 10;

        // Unified 2D OBB Attack
        // The hitbox is a single oriented bounding box matching the visual capsule.
        // width = 2 * radius, length = capsuleLen + 2 * radius (total footprint)
        attackManager.addAttack({
            mesh: visualMesh,
            position: visualPos,
            rotation: { x: 0, y: rotationY, z: 0 },
            rotationY: rotationY, // Used by AttackManager for OBB logic
            shape: 'obb',
            width: finalRadius * 2,
            length: capsuleLen + finalRadius * 2,
            life: stats.duration,
            damage: stats.damage,
            owner: this.owner,
            piercing: true,
            isPersistent: true,
            hitInterval: 0.5,
            hitColor: '#ffffff',
            hitSound: 'impact_heavy',
            onUpdate: (att, dt) => {
                if (att.mesh) {
                    const lifeFrac = Math.max(0, Math.min(1, att.life / stats.duration));
                    att.mesh.material.opacity = lifeFrac * 0.7;
                    const pulse = 1.0 + Math.sin(att.age * 12) * 0.05;
                    att.mesh.scale.set(pulse, pulse, pulse);
                }
            }
        });
    }
}