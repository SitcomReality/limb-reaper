import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class PoisonCloud extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'poison_cloud';
        this.name = 'Poison Cloud';
        this.type = 'ground';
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
        // Flat poison cloud circle
        const geo = new THREE.CircleGeometry(stats.radius, 32);
        geo.rotateX(-Math.PI / 2);
        
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        
        // Draw poison cloud texture
        const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
        gradient.addColorStop(0, 'rgba(170, 255, 0, 0.6)');
        gradient.addColorStop(0.5, 'rgba(170, 255, 0, 0.4)');
        gradient.addColorStop(1, 'rgba(0, 204, 170, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 256, 256);
        
        // Add bubbles
        ctx.fillStyle = 'rgba(0, 255, 187, 0.3)';
        for (let i = 0; i < 20; i++) {
            const x = Math.random() * 256;
            const y = Math.random() * 256;
            const r = Math.random() * 10 + 5;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }
        
        const texture = new THREE.CanvasTexture(canvas);
        const mat = new THREE.MeshBasicMaterial({ 
            map: texture,
            transparent: true,
            opacity: 0.5,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const mesh = new THREE.Mesh(geo, mat);

        const targetPos = target.root.position.clone();
        
        // GROUND MAPPING: Radius is pre-calculated in getMappedStats
        const effectiveRadius = stats.radius;

        // Ensure we have a valid duration (mapped stats may not include duration); fall back to base stats
        const baseStats = this.getStats();
        const effectiveDuration = (typeof stats.duration === 'number' && !isNaN(stats.duration)) ? stats.duration : baseStats.duration;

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