import * as THREE from 'three';
import { Weapon } from './Weapon.js';

const textureLoader = new THREE.TextureLoader();
const cracksBaseTexture = textureLoader.load('/img/texture_cracks.png');
cracksBaseTexture.wrapS = cracksBaseTexture.wrapT = THREE.RepeatWrapping;

// Cached visuals to prevent expensive re-creation in combat
let cachedAlphaMap = null;
function getAlphaMap() {
    if (cachedAlphaMap) return cachedAlphaMap;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 128, 0, 64, 128, 140);
    grad.addColorStop(0, 'white');
    grad.addColorStop(0.6, 'white');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
    cachedAlphaMap = new THREE.CanvasTexture(canvas);
    return cachedAlphaMap;
}

export class MeleePummel extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'death_quake';
        this.name = 'Death Quake';
        this.type = 'ground';
    }

    getMappedStats() {
        const mapped = super.getMappedStats();
        const p = this.owner.stats;
        const s = this.getStats();

        // All stats affect DeathQuake
        mapped.critDamage += (p.piercing || 0) * 0.1;
        mapped.critChance += Math.max(0, (p.aoeDamage || 1.0) - 1.0) * 0.2;
        mapped.hitInterval = s.hitInterval / (p.dotDamage || 1.0);
        mapped.duration = s.duration * (p.dotDuration || 1.0);
        mapped.range = (s.range || 5) * (p.range || 1.0);
        mapped.radius = (s.radius || 1.0) * (p.aoeRadius || 1.0);
        mapped.aoeRadius = mapped.radius;
        
        return mapped;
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
        let dir;
        if (target && target.root) {
            dir = new THREE.Vector3().subVectors(target.root.position, this.owner.root.position);
        } else {
            dir = new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5);
        }
        dir.y = 0;
        if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
        dir.normalize();

        const finalRadius = stats.radius; 
        const finalLength = stats.range;
        const rotationY = Math.atan2(dir.x, dir.z);

        const visualPos = this.owner.root.position.clone().add(new THREE.Vector3(0, 0.1, 0));
        const backOffset = 2.5;
        const hitboxWidth = finalRadius * 3.5;
        const hitboxLength = finalLength + backOffset;
        const centerShift = (finalLength - backOffset) * 0.5;
        visualPos.add(dir.clone().multiplyScalar(centerShift));

        const visualGeo = new THREE.PlaneGeometry(hitboxWidth, hitboxLength);
        visualGeo.rotateX(-Math.PI / 2);
        
        const cracksTex = cracksBaseTexture.clone();
        const worldUnitsPerTile = 2.0;
        const tileCountX = hitboxWidth / worldUnitsPerTile;
        const tileCountY = hitboxLength / worldUnitsPerTile;
        cracksTex.rotation = (Math.floor(Math.random() * 4) * Math.PI) / 2;
        const texScale = new THREE.Vector2(tileCountX * 0.5, tileCountY * 0.5);
        const texOffset = new THREE.Vector2(Math.random() * 20, Math.random() * 20);
        cracksTex.repeat.set(texScale.x, texScale.y);

        const visualMat = new THREE.ShaderMaterial({
            uniforms: {
                tDiffuse: { value: cracksTex },
                uColor: { value: new THREE.Color(stats.color) },
                uProgress: { value: 0.0 },
                uOpacity: { value: 1.0 },
                uHeat: { value: 1.0 },
                uPlayerUV: { value: new THREE.Vector2(0.5, 1.0 - (backOffset / hitboxLength)) },
                uTime: { value: 0.0 },
                uWaveStrength: { value: 1.0 },
                uTexScale: { value: texScale },
                uTexOffset: { value: texOffset }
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
                uniform vec2 uTexScale;
                uniform vec2 uTexOffset;
                varying vec2 vUv;
                void main() {
                    vec4 tex = texture2D(tDiffuse, vUv * uTexScale + uTexOffset);
                    vec2 centered = vUv - uPlayerUV;
                    centered.x *= 0.5; 
                    float dist = length(centered);
                    float reveal = smoothstep(uProgress - 0.25, uProgress, dist);
                    float visibleMask = 1.0 - reveal;
                    float edgeWidth = 0.04;
                    float edge = smoothstep(uProgress - edgeWidth, uProgress, dist) *
                                 (1.0 - smoothstep(uProgress, uProgress + edgeWidth, dist));
                    float margin = 0.1;
                    float softX = smoothstep(0.0, margin, vUv.x) * (1.0 - smoothstep(1.0 - margin, 1.0, vUv.x));
                    float softY = smoothstep(0.0, margin, vUv.y) * (1.0 - smoothstep(1.0 - margin, 1.0, vUv.y));
                    float softRect = softX * softY;
                    float crackMask = tex.r;
                    float along = 1.0 - vUv.y;
                    vec3 baseTint = mix(uColor * 0.8, uColor * 1.2, 1.0 - along);
                    baseTint *= (0.3 + 0.7 * crackMask);
                    vec3 hotColor = uColor * 1.5;
                    vec3 color = mix(baseTint, hotColor, edge * uHeat * 0.5);
                    float wave = 0.0;
                    if (uTime > 0.0) {
                        float wavePos = fract(uTime * 1.5);
                        float bandWidth = 0.15;
                        float band = smoothstep(wavePos - bandWidth, wavePos, along) *
                                     (1.0 - smoothstep(wavePos, wavePos + bandWidth, along));
                        wave = band * uWaveStrength * visibleMask;
                    }
                    vec3 waveTint = mix(uColor * 2.0, hotColor, 0.3);
                    color += waveTint * wave;
                    float alpha = crackMask * visibleMask * uOpacity * softRect;
                    gl_FragColor = vec4(color * uHeat * 1.8, alpha);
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