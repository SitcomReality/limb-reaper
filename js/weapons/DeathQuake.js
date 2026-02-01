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
        this.type = 'ground';
    }

    getStats() {
        // Recalibrated for new scaling system
        let dmg = 12 + (this.level - 1) * 6;
        if (this.level >= 5) dmg *= 2.0;
        
        const baseRange = 6.0 + (this.level >= 4 ? 3.0 : 0);

        return {
            damage: dmg,
            cooldown: Math.max(1.2, (4.5 - (this.level * 0.4))),
            range: baseRange,
            aimRange: baseRange * 1.5,
            radius: (1.5 + (this.level >= 4 ? 0.5 : 0)) * 0.5,
            duration: 2.0,
            hitInterval: 0.5,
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

        // MAPPED GROUND STATS: 
        // Range -> Length, Radius -> Width
        // stats.radius and stats.range are already scaled by player stats in Weapon.js
        const finalRadius = stats.radius; 
        const finalLength = stats.range;
        const rotationY = Math.atan2(dir.x, dir.z);

        // Visual Center is half the length in front of the player
        const visualPos = this.owner.root.position.clone()
            .add(new THREE.Vector3(0, 0.1, 0))
            .add(dir.clone().multiplyScalar(finalLength * 0.5));

        // Unified Dimensions for Hitbox and Visuals
        // Extend the zone backwards to ensure enemies near/behind the player are hit
        const backOffset = 2.5;
        const hitboxWidth = finalRadius * 3.5; // More forgiving width
        const hitboxLength = finalLength + backOffset;

        // The center of the OBB needs to be shifted so the "back" of the rectangle is behind the player
        const centerShift = (finalLength - backOffset) * 0.5;
        visualPos.copy(this.owner.root.position)
            .add(new THREE.Vector3(0, 0.1, 0))
            .add(dir.clone().multiplyScalar(centerShift));

        // Visual: Create a flat projected slash effect
        const visualGeo = new THREE.PlaneGeometry(hitboxWidth, hitboxLength);
        visualGeo.rotateX(-Math.PI / 2);
        
        // Clone the base texture to allow unique transforms per attack instance
        const cracksTex = cracksBaseTexture.clone();
        
        // Fix Stretching: Ensure texture tiles based on aspect ratio of the rectangle (1:1 Ratio)
        // We pick a fixed world-unit per tile to ensure zero distortion
        const unitsPerTile = 3.0; 

        // Randomize texture transform for variety per attack.
        // We use 90-degree rotation increments.
        const rotIndex = Math.floor(Math.random() * 4);
        cracksTex.rotation = (rotIndex * Math.PI) / 2;

        // Compute and store a stable base repeat for this attack
        let baseRepeatX, baseRepeatY;
        if (rotIndex % 2 === 0) {
            baseRepeatX = hitboxWidth / unitsPerTile;
            baseRepeatY = hitboxLength / unitsPerTile;
        } else {
            // Swap repeats when rotated 90/270 to maintain texel aspect ratio
            baseRepeatX = hitboxLength / unitsPerTile;
            baseRepeatY = hitboxWidth / unitsPerTile;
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

        const visualMat = new THREE.ShaderMaterial({
            uniforms: {
                tDiffuse: { value: cracksTex },
                uColor: { value: new THREE.Color(stats.color) },
                uProgress: { value: 0.0 },
                uWave: { value: 0.0 },
                uOpacity: { value: 1.0 },
                uHeat: { value: 1.0 },
                uPlayerUV: { value: new THREE.Vector2(0.5, backOffset / hitboxLength) } // Start reveal at player position
            },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform sampler2D tDiffuse;
                uniform vec3 uColor;
                uniform float uProgress;
                uniform float uWave;
                uniform float uOpacity;
                uniform float uHeat;
                uniform vec2 uPlayerUV;
                varying vec2 vUv;
                void main() {
                    vec4 tex = texture2D(tDiffuse, vUv);
                    
                    // Radial reveal from playerUV
                    vec2 centered = vUv - uPlayerUV;
                    // Bias reveal to be more longitudinal (oval reveal)
                    centered.x *= 0.7; 
                    float dist = length(centered);
                    
                    // Primary reveal progress
                    float reveal = 1.0 - smoothstep(uProgress - 0.15, uProgress, dist);
                    
                    // Leading edge flash
                    float edgeWidth = 0.05;
                    float edge = smoothstep(uProgress - edgeWidth, uProgress, dist) * (1.0 - smoothstep(uProgress, uProgress + edgeWidth, dist));
                    
                    // Secondary Color Shockwave following the reveal
                    // uWave moves from 0 to 1.5 to sweep the whole area
                    float waveDist = dist;
                    float waveWidth = 0.3;
                    float shockwave = smoothstep(uWave - waveWidth, uWave, waveDist) * (1.0 - smoothstep(uWave, uWave + waveWidth, waveDist));
                    
                    // Color Tinting
                    vec3 baseColor = uColor;
                    vec3 highlightColor = mix(baseColor, vec3(1.0, 1.0, 1.0), edge * 1.5);
                    // Add shockwave tint
                    vec3 waveTint = mix(highlightColor, baseColor * 2.5, shockwave);
                    
                    // Edge Fading on ALL sides
                    float marginX = 0.15;
                    float marginY = 0.08;
                    float softRect = smoothstep(0.0, marginX, vUv.x) * (1.0 - smoothstep(1.0 - marginX, 1.0, vUv.x)) *
                                     smoothstep(0.0, marginY, vUv.y) * (1.0 - smoothstep(1.0 - marginY, 1.0, vUv.y));

                    // Final opacity composition
                    float crackIntensity = (tex.r + tex.g + tex.b) / 3.0;
                    float alpha = crackIntensity * reveal * uOpacity * softRect;
                    
                    // Boost color based on shockwave and heat
                    vec3 finalColor = waveTint * (1.0 + shockwave * 2.0) * uHeat;
                    
                    gl_FragColor = vec4(finalColor, alpha);
                }
            `,
            transparent: true,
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
            hitInterval: stats.hitInterval,
            critChance: stats.critChance,
            critDamage: stats.critDamage,
            hitColor: '#ffffff',
            hitSound: 'impact_heavy',
            onUpdate: (att, dt) => {
                if (att.mesh && att.mesh.material.uniforms) {
                    const lifeFrac = Math.max(0, Math.min(1, att.life / stats.duration));
                    const totalDuration = stats.duration;
                    
                    // Phase 1: Reveal (0% to 15% of duration)
                    const revealLimit = 0.15;
                    const revealProgress = Math.min(1.0, (1.0 - lifeFrac) / revealLimit);
                    att.mesh.material.uniforms.uProgress.value = revealProgress * 1.2; // Over-extend for safety

                    // Phase 2: Shockwave Sweep (10% to 50% of duration)
                    const waveStart = 0.1;
                    const waveEnd = 0.5;
                    const currentAgeFrac = 1.0 - lifeFrac;
                    let waveProgress = 0;
                    if (currentAgeFrac > waveStart) {
                        waveProgress = (currentAgeFrac - waveStart) / (waveEnd - waveStart);
                    }
                    att.mesh.material.uniforms.uWave.value = Math.min(1.5, waveProgress * 1.5);

                    // Heat dissipation
                    const heat = lifeFrac > 0.5 ? 2.5 : (lifeFrac * 5.0);
                    att.mesh.material.uniforms.uHeat.value = Math.max(1.0, heat);

                    // Fade out (last 15% of life)
                    const fadeStart = 0.15;
                    att.mesh.material.uniforms.uOpacity.value = Math.min(1.0, lifeFrac / fadeStart);
                }
            }
        });
    }
}