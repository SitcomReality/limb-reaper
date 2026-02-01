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
        const hitboxWidth = finalRadius * 2.5;
        const hitboxLength = finalLength;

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
                    
                    // Radial reveal: compute distance from texture center so the cracks
                    // are exposed starting at the center (player) and expanding outward.
                    vec2 centered = vUv - vec2(0.5, 0.5);
                    float dist = length(centered);
                    
                    // uProgress ranges 0..1; reveal radius maps to normalized distance 0..~0.707.
                    // We bias the comparison so reveal feels slightly faster near the center.
                    float reveal = smoothstep(uProgress - 0.12, uProgress, dist);
                    
                    // Leading edge highlight (white-hot) uses a narrow band around the reveal radius.
                    float edgeWidth = 0.04;
                    float edge = smoothstep(uProgress - edgeWidth, uProgress, dist) * (1.0 - smoothstep(uProgress, uProgress + edgeWidth, dist));
                    
                    // Blend hot white at the leading edge into the cooled crack color behind it.
                    vec3 hotColor = vec3(1.6, 1.8, 2.5);
                    vec3 baseColor = uColor;
                    vec3 color = mix(baseColor, hotColor, edge * uHeat);
                    
                    // Soft rectangle mask so texture fades gently to 0 at the plane bounds.
                    float margin = 0.12;
                    float softRect = smoothstep(0.0, margin, vUv.x) * (1.0 - smoothstep(1.0 - margin, 1.0, vUv.x)) *
                                     smoothstep(0.0, margin, vUv.y) * (1.0 - smoothstep(1.0 - margin, 1.0, vUv.y));

                    // Use texture brightness as crack intensity, modulated by the radial reveal and global opacity.
                    float crackIntensity = (tex.r + tex.g + tex.b) / 3.0;
                    float alpha = crackIntensity * (1.0 - reveal) ; // invisible until reveal expands (reveal==0 -> invisible)
                    
                    // Invert reveal to make cracks appear as the reveal grows outward:
                    // when dist <= uProgress the reveal value becomes 1 via smoothstep, so we want visible where reveal >= 1.
                    // Because smoothstep returns 0->1 across the edge, use (1.0 - smoothstep(...)) to get proper visibility,
                    // but above we computed 'reveal' as smoothstep(uProgress - .., uProgress, dist) where small dist => 0 when uProgress small.
                    // To make it intuitive: compute visible mask as 1.0 - reveal so that as uProgress increases more of the texture becomes visible.
                    float visibleMask = 1.0 - reveal;
                    
                    gl_FragColor = vec4(color * uHeat * 4.0, crackIntensity * visibleMask * uOpacity * softRect);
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

        // --- NEW: small instant nova to ensure nearby enemies (including those hitting player) take damage ---
        try {
            const novaRadius = Math.max(1.2, finalRadius * 0.5);
            const novaDamage = Math.max(1, stats.damage * 0.6);
            
            const novaGeo = new THREE.CircleGeometry(novaRadius, 20);
            novaGeo.rotateX(-Math.PI / 2);
            const novaMat = new THREE.MeshBasicMaterial({
                color: '#FFF200',
                transparent: true,
                opacity: 0.9,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                side: THREE.DoubleSide
            });
            const novaMesh = new THREE.Mesh(novaGeo, novaMat);
            
            attackManager.addAttack({
                mesh: novaMesh,
                position: this.owner.root.position.clone().add(new THREE.Vector3(0, 0.05, 0)),
                life: 0.18,
                damage: novaDamage,
                aoeRadius: novaRadius,
                aoeDamage: novaDamage,
                owner: this.owner,
                piercing: true,
                isPersistent: false,
                hitInterval: 0.01,
                hitColor: '#FFF200',
                hitSound: 'impact_heavy',
                onUpdate: (att, dt) => {
                    if (att.mesh && att.mesh.material) {
                        att.mesh.material.opacity = Math.max(0, att.mesh.material.opacity - dt * 6);
                        att.mesh.scale.multiplyScalar(1.0 + dt * 1.2);
                    }
                }
            });
        } catch (e) {
            // defensive: if anything fails building the nova, continue without it
            console.warn('DeathQuake nova spawn failed', e);
        }
    }
}