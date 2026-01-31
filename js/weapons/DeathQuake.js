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

        const visualMat = new THREE.ShaderMaterial({
            uniforms: {
                tDiffuse: { value: cracksTex },
                uColor: { value: new THREE.Color(stats.color) },
                uProgress: { value: 0.0 },
                uOpacity: { value: 1.0 },
                uHeat: { value: 1.0 }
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
                uniform float uOpacity;
                uniform float uHeat;
                varying vec2 vUv;
                void main() {
                    vec4 tex = texture2D(tDiffuse, vUv);
                    
                    // Radial Reveal from bottom (vUv.y = 0) to top (vUv.y = 1)
                    // Added a slight slope to the reveal line for organic look
                    float revealThreshold = uProgress * 1.1; 
                    float reveal = smoothstep(revealThreshold - 0.15, revealThreshold, vUv.y);
                    
                    // The leading edge of the reveal is white-hot and cooling
                    float edgeWidth = 0.06;
                    float edge = smoothstep(revealThreshold - edgeWidth, revealThreshold, vUv.y) * 
                                 (1.0 - smoothstep(revealThreshold, revealThreshold + edgeWidth, vUv.y));
                    
                    // High heat at the impact line, fading to uColor behind it
                    vec3 color = mix(uColor, vec3(1.5, 1.8, 2.5), edge * uHeat);
                    
                    // Soft edges for the rectangular boundary
                    float margin = 0.12;
                    float soft = smoothstep(0.0, margin, vUv.x) * (1.0 - smoothstep(1.0 - margin, 1.0, vUv.x)) *
                                 smoothstep(0.0, margin, vUv.y) * (1.0 - smoothstep(1.0 - margin, 1.0, vUv.y));

                    // Use texture brightness (cracks) as base alpha
                    float crackIntensity = (tex.r + tex.g + tex.b) / 3.0;
                    gl_FragColor = vec4(color * uHeat * 5.0, crackIntensity * reveal * uOpacity * soft);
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
        // We keep the visual alive for the full duration but intentionally end the hitbox
        // slightly earlier so the lingering visual doesn't continue to apply damage.
        const hitboxDuration = stats.duration * 0.9; // hitbox ends at 90% of visual life

        attackManager.addAttack({
            mesh: visualMesh,
            position: visualPos,
            rotation: { x: 0, y: rotationY, z: 0 },
            rotationY: rotationY, // Used by AttackManager for OBB logic
            shape: 'obb',
            width: hitboxWidth,
            length: hitboxLength,
            life: stats.duration,            // visual life
            hitboxDuration: hitboxDuration,  // custom: how long collisions are active
            damage: stats.damage,
            owner: this.owner,
            piercing: true,
            isPersistent: true,
            hitInterval: 0.5,
            hitColor: '#ffffff',
            hitSound: 'impact_heavy',
            onUpdate: (att, dt) => {
                if (att.mesh && att.mesh.material.uniforms) {
                    const lifeFrac = Math.max(0, Math.min(1, att.life / stats.duration));
                    
                    // Phase 1: Rapid Impact Reveal (first 10% of duration)
                    const revealDuration = stats.duration * 0.12;
                    const revealProgress = Math.min(1.0, att.age / revealDuration);
                    att.mesh.material.uniforms.uProgress.value = revealProgress;

                    // Phase 2: Lingering Lull (mostly static)
                    // High heat during reveal, then settle to a glowing simmer
                    const baseHeat = 1.2;
                    const impactHeat = 2.0;
                    const currentHeat = revealProgress < 1.0 
                        ? THREE.MathUtils.lerp(impactHeat, baseHeat, revealProgress)
                        : baseHeat * Math.min(1.0, lifeFrac * 1.5); // Start fading heat near end
                    
                    att.mesh.material.uniforms.uHeat.value = currentHeat;

                    // Phase 3: Rapid Dissipate (last 8% of duration)
                    const fadeThreshold = 0.08;
                    if (lifeFrac < fadeThreshold) {
                        att.mesh.material.uniforms.uOpacity.value = lifeFrac / fadeThreshold;
                    } else {
                        att.mesh.material.uniforms.uOpacity.value = 1.0;
                    }

                    // No mesh scaling or UV shifting; the ground is broken and static
                }
            }
        });
    }
}