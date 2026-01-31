import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class Whirlwind extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'whirlwind';
        this.name = 'Whirlwind';
        this.type = 'area';
        this.activeAttack = null;
        this.rotationSpeed = 0;
    }

    getStats() {
        return {
            damage: 8 + (this.level * 3),
            cooldown: 0.1,
            radius: 2.5 + (this.level * 0.3),
            duration: 3.0,
            color: '#6600FF'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+Damage, +Radius';
        if (level === 3) return 'Longer Duration';
        if (level === 4) return '+Damage, Faster Spin';
        if (level === 5) return 'Massive Radius';
        return 'Stats Increased';
    }

    getCycleState() {
        if (this.activeAttack && this.activeAttack.life > 0) return 'active';
        return 'cooldown';
    }

    getCycleProgress() {
        const stats = this.getStats();
        if (this.activeAttack && this.activeAttack.life > 0) {
            return Math.max(0, Math.min(1, this.activeAttack.life / stats.duration));
        }
        const pStats = this.owner.stats;
        const effectiveCooldown = 5.0 / (pStats.attackSpeed || 1); // Using hardcoded 5.0 as per update loop
        return Math.max(0, Math.min(1, this.cooldownTimer / effectiveCooldown));
    }

    update(delta, attackManager, enemies) {
        const stats = this.getStats();
        const pStats = this.owner.stats;
        const effectiveCooldown = 4.2 / (pStats.attackSpeed || 1);
        
        if (!this.activeAttack || this.activeAttack.life <= 0) {
            this.cooldownTimer -= delta;
            
            if (this.cooldownTimer <= 0) {
                this.fire(attackManager, null, stats);
                this.cooldownTimer = effectiveCooldown;
            }
        } else {
            this.rotationSpeed += delta * 10;
            this.activeAttack.rotation = { x: 0, y: this.rotationSpeed, z: 0 };
            this.activeAttack.position.copy(this.owner.root.position).add(new THREE.Vector3(0, 0.5, 0));
        }
    }

    fire(attackManager, target, stats) {
        // Create a flat ring sprite for whirlwind
        const shape = new THREE.Shape();
        shape.absarc(0, 0, stats.radius, 0, Math.PI * 2, false);
        const holePath = new THREE.Path();
        holePath.absarc(0, 0, stats.radius * 0.7, 0, Math.PI * 2, true);
        shape.holes.push(holePath);
        
        const geo = new THREE.ShapeGeometry(shape, 32);
        geo.rotateX(-Math.PI / 2);
        
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        
        // Draw spinning whirlwind pattern
        const gradient = ctx.createRadialGradient(128, 128, 64, 128, 128, 128);
        gradient.addColorStop(0, 'rgba(102, 0, 255, 0)');
        gradient.addColorStop(0.3, 'rgba(102, 0, 255, 0.9)');
        gradient.addColorStop(0.7, 'rgba(0, 102, 255, 0.9)');
        gradient.addColorStop(1, 'rgba(0, 102, 255, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 256, 256);
        
        // Add spiral lines
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            for (let a = 0; a < Math.PI * 2; a += 0.1) {
                const r = 64 + (a / (Math.PI * 2)) * 64;
                const x = 128 + Math.cos(a + i * Math.PI / 2) * r;
                const y = 128 + Math.sin(a + i * Math.PI / 2) * r;
                if (a === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
        
        const texture = new THREE.CanvasTexture(canvas);
        const mat = new THREE.MeshBasicMaterial({ 
            map: texture,
            transparent: true,
            opacity: 0.8,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending
        });
        const mesh = new THREE.Mesh(geo, mat);

        this.activeAttack = attackManager.addAttack({
            mesh: mesh,
            position: this.owner.root.position.clone().add(new THREE.Vector3(0, 0.5, 0)),
            life: stats.duration,
            damage: stats.damage,
            owner: this.owner,
            piercing: true,
            isPersistent: true,
            hitInterval: 0.2,
            radius: stats.radius
        });
    }
}