import * as THREE from 'three';
import { Weapon } from './Weapon.js';

let cachedPoisonTex = null;
function getPoisonTexture() {
    if (cachedPoisonTex) return cachedPoisonTex;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, 'rgba(170, 255, 0, 0.6)');
    gradient.addColorStop(0.5, 'rgba(170, 255, 0, 0.4)');
    gradient.addColorStop(1, 'rgba(0, 204, 170, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(0, 255, 187, 0.3)';
    for (let i = 0; i < 20; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const r = Math.random() * 10 + 5;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
    cachedPoisonTex = new THREE.CanvasTexture(canvas);
    return cachedPoisonTex;
}

export class PoisonCloud extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'poison_cloud';
        this.name = 'Poison Cloud';
        this.type = 'ground';
    }

    getMappedStats() {
        const mapped = super.getMappedStats();
        const p = this.owner.stats;
        const s = this.getStats();

        mapped.critDamage += (p.piercing || 0) * 0.1;
        mapped.critChance += Math.max(0, (p.aoeDamage || 1.0) - 1.0) * 0.2;
        mapped.hitInterval /= (p.dotDamage || 1.0);
        mapped.duration *= (p.dotDuration || 1.0);
        mapped.range = (s.range || 5) * (p.range || 1.0);
        mapped.radius = (s.radius || 1.0) * (p.aoeRadius || 1.0);
        mapped.aoeRadius = mapped.radius;
        
        return mapped;
    }

    getStats() {
        return {
            damage: 4 + (this.level * 1.5),
            // Increased base cooldown so clouds spawn less often
            cooldown: Math.max(2.5, 4.5 - (this.level * 0.4)),
            // Halved base radius for much smaller clouds (level scaling preserved)
            radius: 1.5 + (this.level * 0.15),
            // Base duration set to 3 seconds (no per-level extension)
            duration: 3.0,
            hitInterval: 0.5,
            color: '#AAFF00'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+Duration, +Radius';
        if (level === 3) return '+Damage';
        if (level === 4) return 'Faster Cooldown';
        if (level === 5) return 'Massive Cloud';
        return 'Stats Increased';
    }

    needsTarget() { return true; }

    fire(attackManager, target, stats) {
        const geo = new THREE.CircleGeometry(stats.radius, 32);
        geo.rotateX(-Math.PI / 2);
        
        const mat = new THREE.MeshBasicMaterial({ 
            map: getPoisonTexture(),
            transparent: true,
            opacity: 0.5,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const mesh = new THREE.Mesh(geo, mat);

        const targetPos = target.root.position.clone();
        
        // GROUND MAPPING: Radius and duration are pre-calculated in getMappedStats
        const effectiveRadius = stats.radius;
        const effectiveDuration = stats.duration;

        attackManager.addAttack({
            mesh: mesh,
            position: targetPos.add(new THREE.Vector3(0, 0.25, 0)),
            life: effectiveDuration,
            damage: stats.damage,
            owner: this.owner,
            piercing: true,
            isPersistent: true,
            hitInterval: stats.hitInterval,
            radius: effectiveRadius,
            critChance: stats.critChance,
            critDamage: stats.critDamage,
            hitColor: '#00FFBB',
            onUpdate: (att, dt) => {
                att.mesh.rotation.y += dt * 2;
                const pulse = Math.sin(att.age * 3) * 0.1 + 0.4;
                att.mesh.material.opacity = pulse;
            }
        });
    }
}