import * as THREE from 'three';
import { Weapon } from './Weapon.js';

const textureLoader = new THREE.TextureLoader();
const cracksBaseTexture = textureLoader.load('/img/texture_cracks.png');
cracksBaseTexture.wrapS = cracksBaseTexture.wrapT = THREE.RepeatWrapping;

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

        // Unified Dimensions for Hitbox and Visuals
        const hitboxWidth = finalRadius * 2;
        const hitboxLength = capsuleLen + (finalRadius * 2);

        // Visual: Create a flat projected slash effect
        const visualGeo = new THREE.PlaneGeometry(hitboxWidth, hitboxLength);
        visualGeo.rotateX(-Math.PI / 2);
        
        // Clone the base texture to allow unique transforms per attack instance
        const cracksTex = cracksBaseTexture.clone();
        
        // Fix Stretching: Ensure texture tiles based on aspect ratio of the rectangle
        // We pick a base "pixel size" for the texture (e.g. 1.5 units per tile)
        // To make the cracks appear larger by default, we halve the UV repeat (texture appears 2x bigger)
        const tileDensity = 1.5;
        const baseScaleFactor = 0.5; // 2x visual scale (fewer tiles)

        // Randomize texture transform for variety per attack.
        // To avoid skewing/distortion on non-square meshes in UV space, we use 90-degree rotation increments.
        const rotIndex = Math.floor(Math.random() * 4);
        cracksTex.rotation = (rotIndex * Math.PI) / 2;

        // Compute and store a stable base repeat for this attack so we can pulse it later
        let baseRepeatX, baseRepeatY;
        if (rotIndex % 2 === 0) {
            baseRepeatX = (hitboxWidth / tileDensity) * baseScaleFactor;
            baseRepeatY = (hitboxLength / tileDensity) * baseScaleFactor;
        } else {
            // Swap repeats when rotated 90/270 to maintain texel aspect ratio
            baseRepeatX = (hitboxLength / tileDensity) * baseScaleFactor;
            baseRepeatY = (hitboxWidth / tileDensity) * baseScaleFactor;
        }
        cracksTex.repeat.set(baseRepeatX, baseRepeatY);
        // store base repeat on texture for use in update pulse
        cracksTex.userData = cracksTex.userData || {};
        cracksTex.userData.baseRepeat = new THREE.Vector2(baseRepeatX, baseRepeatY);

        // Use a larger range for offset to provide more variety from the tiling texture
        cracksTex.offset.set(Math.random() * 20, Math.random() * 20);
        cracksTex.center.set(0.5, 0.5);

        // Custom alpha mask that fades the edges smoothly to 0
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        
        // Create a rectangular box gradient to fade all four edges
        const grad = ctx.createRadialGradient(64, 128, 0, 64, 128, 140);
        grad.addColorStop(0, 'white');
        grad.addColorStop(0.6, 'white');
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 128, 256);
        
        const alphaMap = new THREE.CanvasTexture(canvas);

        const visualMat = new THREE.MeshStandardMaterial({ 
            color: stats.color,
            map: cracksTex,
            alphaMap: alphaMap,
            emissive: stats.color,
            emissiveIntensity: 4.0, // Brighter for better visibility
            transparent: true, 
            opacity: 1.0,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending
        });
        const visualMesh = new THREE.Mesh(visualGeo, visualMat);
        visualMesh.frustumCulled = false;
        visualMesh.renderOrder = 10;

        // Unified 2D OBB Attack
        // Hitbox dimensions match visual dimensions exactly
        attackManager.addAttack({
            mesh: visualMesh,
            position: visualPos,
            rotation: { x: 0, y: rotationY, z: 0 },
            rotationY: rotationY, // Used by AttackManager for OBB logic
            shape: 'obb',
            width: hitboxWidth,
            length: hitboxLength,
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
                    
                    // Stay visible longer then fade rapidly at the end (Exponential fade)
                    // lifeFrac goes 1.0 -> 0.0. We want high opacity until lifeFrac is small.
                    const displayOpacity = Math.pow(lifeFrac, 0.25); 
                    att.mesh.material.opacity = displayOpacity * 0.95;

                    // Animate the texture offsets to make them feel more "alive" and less like static roots
                    if (att.mesh.material.map) {
                        // Small drift
                        att.mesh.material.map.offset.x += dt * 0.1;
                        att.mesh.material.map.offset.y += dt * 0.05;

                        // Exaggerated pulse: during the attack we scale the texture's UV repeat so the cracks look larger.
                        // Use the stored baseRepeat and modulate it with a stronger sine pulse.
                        const base = att.mesh.material.map.userData && att.mesh.material.map.userData.baseRepeat;
                        if (base) {
                            // Pulse amplitude: how much extra enlargement occurs (0.0 - 0.9)
                            const pulseAmp = 0.6; // stronger pulse per request
                            // Compute an oscillation that goes from 0 -> +pulseAmp -> 0 (we want repeat to decrease during pulse so features grow)
                            const osc = Math.max(0, Math.sin(att.age * 15)); // 0..1
                            // pulseScale below reduces repeat when osc>0, making texture appear larger
                            const pulseScale = 1.0 - (osc * pulseAmp * lifeFrac); // scale reduces as life remains (stronger early)
                            const newRepeatX = Math.max(0.001, base.x * pulseScale);
                            const newRepeatY = Math.max(0.001, base.y * pulseScale);
                            att.mesh.material.map.repeat.set(newRepeatX, newRepeatY);
                        }
                    }

                    // Add a slight "flicker" effect to increase energy
                    const flicker = 0.9 + Math.random() * 0.2;
                    att.mesh.material.emissiveIntensity = 4.0 * flicker * displayOpacity;

                    // Larger pulse in mesh scale to match texture exaggeration
                    const geomPulse = 1.0 + Math.sin(att.age * 15) * 0.06 * (1 + (1 - lifeFrac));
                    att.mesh.scale.set(geomPulse, 1, geomPulse);
                }
            }
        });
    }
}