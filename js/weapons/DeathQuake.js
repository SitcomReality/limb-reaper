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
        
        // Fix Stretching: Ensure the texture tiles at a 1:1 texel ratio in world space.
        // We define a world unit size for one texture tile so the image is only ever repeated, never stretched.
        const worldUnitsPerTile = 2.0; // one cracks tile spans 2 world units in both axes
        const tileCountX = hitboxWidth / worldUnitsPerTile;
        const tileCountY = hitboxLength / worldUnitsPerTile;

        // Randomize texture rotation in 90° steps for variety without distorting aspect ratio
        const rotIndex = Math.floor(Math.random() * 4);
        cracksTex.rotation = (rotIndex * Math.PI) / 2;

        // Compute repeat so tiles are square in world space regardless of rotation
        let baseRepeatX, baseRepeatY;
        if (rotIndex % 2 === 0) {
            baseRepeatX = tileCountX;
            baseRepeatY = tileCountY;
        } else {
            // Swap when rotated 90/270° so texels remain square on the rotated geometry
            baseRepeatX = tileCountY;
            baseRepeatY = tileCountX;
        }
        cracksTex.repeat.set(baseRepeatX, baseRepeatY);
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
                uHeat: { value: 1.0 },
                // Flip the reveal origin to the far end of the rectangle (opposite the player)
                uPlayerUV: { value: new THREE.Vector2(0.5, 1.0 - (backOffset / hitboxLength)) },
                // Time-driven shockwave / color pulse along the length (reversed direction)
                uTime: { value: 0.0 },
                uWaveStrength: { value: 1.0 }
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
                uniform vec2 uPlayerUV;
                uniform float uTime;
                uniform float uWaveStrength;
                varying vec2 vUv;
                void main() {
                    // Base texture sample (kept at native aspect; we only ever tile it, never stretch)
                    vec4 tex = texture2D(tDiffuse, vUv);

                    // Radial reveal from the player impact point
                    vec2 centered = vUv - uPlayerUV;
                    centered.x *= 0.5; // compensate for the rectangle aspect so reveal feels circular in world space
                    float dist = length(centered);

                    // Reveal grows outward over time (0 -> 1)
                    float reveal = smoothstep(uProgress - 0.25, uProgress, dist);
                    float visibleMask = 1.0 - reveal;

                    // Hot leading edge at the reveal front
                    float edgeWidth = 0.04;
                    float edge = smoothstep(uProgress - edgeWidth, uProgress, dist) *
                                 (1.0 - smoothstep(uProgress, uProgress + edgeWidth, dist));

                    // Soft rectangle mask so texture fades on ALL four sides
                    float margin = 0.14;
                    float softX = smoothstep(0.0, margin, vUv.x) *
                                  (1.0 - smoothstep(1.0 - margin, 1.0, vUv.x));
                    float softY = smoothstep(0.0, margin, vUv.y) *
                                  (1.0 - smoothstep(1.0 - margin, 1.0, vUv.y));
                    float softRect = softX * softY;

                    // Crack intensity from texture
                    float crackIntensity = (tex.r + tex.g + tex.b) / 3.0;

                    // Base tint colour for the cracks, with a slight gradient along the length
                    float along = vUv.y;
                    vec3 baseTint = mix(uColor * 0.7, uColor * 1.4, along);
                    vec3 hotColor = vec3(1.6, 1.8, 2.5);

                    // White-hot impact edge mixed into the tinted cracks
                    vec3 color = mix(baseTint, hotColor, edge * uHeat);

                    // Time-driven shockwave band that runs along the length of the quake
                    float wave = 0.0;
                    if (uTime > 0.0) {
                        // Wave travels from the player impact outward in +V direction
                        float wavePos = fract(uTime * 0.7);
                        float bandWidth = 0.12;
                        float band = smoothstep(wavePos - bandWidth, wavePos, along) *
                                     (1.0 - smoothstep(wavePos, wavePos + bandWidth, along));
                        wave = band * uWaveStrength * visibleMask;
                    }

                    // Apply wave as an extra colorful shock running down the cracks
                    vec3 waveTint = mix(uColor * 1.6, hotColor, 0.5);
                    color += waveTint * wave * 1.2;
                    crackIntensity += wave * 0.4;

                    // Final alpha: cracks intensity, reveal mask, overall opacity and soft edge fade
                    float alpha = crackIntensity * visibleMask * uOpacity * softRect;

                    gl_FragColor = vec4(color * uHeat * 3.0, alpha);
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
                    const uniforms = att.mesh.material.uniforms;
                    const lifeFrac = Math.max(0, Math.min(1, att.life / stats.duration));
                    
                    // Phase 1: Rapid Impact Reveal (first ~12% of duration)
                    const revealDuration = stats.duration * 0.12;
                    const revealProgress = Math.min(1.0, att.age / revealDuration);
                    uniforms.uProgress.value = revealProgress;

                    // Heat glows bright on impact then simmers
                    const baseHeat = 1.2;
                    const impactHeat = 2.0;
                    const currentHeat = revealProgress < 1.0 
                        ? THREE.MathUtils.lerp(impactHeat, baseHeat, revealProgress)
                        : baseHeat * Math.min(1.0, lifeFrac * 1.5);
                    uniforms.uHeat.value = currentHeat;

                    // Time for shockwave animation (reversed direction)
                    uniforms.uTime.value = att.age;

                    // Strongest shockwave just after reveal completes, then it tapers off
                    const waveWindowStart = revealDuration * 0.6;
                    const waveWindowEnd = stats.duration * 0.7;
                    let waveStrength = 0.0;
                    if (att.age >= waveWindowStart && att.age <= waveWindowEnd) {
                        const t = (att.age - waveWindowStart) / Math.max(0.0001, (waveWindowEnd - waveWindowStart));
                        waveStrength = 1.0 - Math.abs(2.0 * t - 1.0); // triangle falloff
                    }
                    uniforms.uWaveStrength.value = waveStrength;

                    // Phase 3: Rapid dissipate (last 8% of duration)
                    const fadeThreshold = 0.08;
                    if (lifeFrac < fadeThreshold) {
                        uniforms.uOpacity.value = lifeFrac / fadeThreshold;
                    } else {
                        uniforms.uOpacity.value = 1.0;
                    }

                    // No mesh scaling or UV shifting; the visual rectangle always matches the damage OBB.
                }
            }
        });
    }
}