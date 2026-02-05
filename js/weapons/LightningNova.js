import * as THREE from 'three';
import { Weapon } from './Weapon.js';

let cachedNovaTex = null;
function getNovaTexture() {
    if (cachedNovaTex) return cachedNovaTex;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(128, 128, 80, 128, 128, 128);
    gradient.addColorStop(0, 'rgba(0, 230, 255, 0)');
    gradient.addColorStop(0.7, 'rgba(0, 230, 255, 0.9)');
    gradient.addColorStop(0.85, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(1, 'rgba(0, 230, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(255, 242, 0, 0.9)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(128, 128);
        let x = 128, y = 128;
        for (let j = 0; j < 5; j++) {
            x += Math.cos(angle + (Math.random() - 0.5) * 0.5) * 20;
            y += Math.sin(angle + (Math.random() - 0.5) * 0.5) * 20;
            ctx.lineTo(x, y);
        }
        ctx.stroke();
    }
    cachedNovaTex = new THREE.CanvasTexture(canvas);
    return cachedNovaTex;
}

export class LightningNova extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'lightning_nova';
        this.name = 'Lightning Nova';
        this.type = 'nova';
    }

    getMappedStats() {
        const mapped = super.getMappedStats();
        const p = this.owner.stats;
        const s = this.getStats();

        mapped.critDamage += (p.piercing || 0) * 0.1;
        mapped.critChance += Math.max(0, (p.aoeDamage || 1.0) - 1.0) * 0.2;
        mapped.damage *= (p.dotDamage || 1.0) * (p.dotDuration || 1.0);
        mapped.radius = (s.radius || 3.0) * (p.range || 1.0) * (p.aoeRadius || 1.0);
        mapped.range = mapped.radius;
        
        return mapped;
    }

    getStats() {
        return {
            damage: 15 + (this.level * 4),
            cooldown: Math.max(1.0, 3.5 - (this.level * 0.4)),
            radius: 3.0 + (this.level * 0.5),
            color: '#00E6FF'
        };
    }

    getLevelDescription(level) {
        return level % 2 === 0 ? '+Damage, -Cooldown' : '+Radius';
    }

    update(delta, attackManager, enemies) {
        super.update(delta, attackManager, enemies);
    }

    fire(attackManager, target, stats) {
        const geo = new THREE.CircleGeometry(stats.radius, 32);
        geo.rotateX(-Math.PI / 2);
        
        const mat = new THREE.MeshBasicMaterial({ 
            map: getNovaTexture(),
            transparent: true, 
            opacity: 0.9,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        const mesh = new THREE.Mesh(geo, mat);
        
        attackManager.addAttack({
            mesh: mesh,
            position: this.owner.root.position.clone().add(new THREE.Vector3(0, 0.1, 0)),
            life: 0.3,
            damage: stats.damage,
            owner: this.owner,
            piercing: true,
            isPersistent: false,
            radius: effectiveRadius,
            critChance: stats.critChance,
            critDamage: stats.critDamage,
            hitColor: '#FFF200',
            hitSound: 'shoot_lightning',
            onUpdate: (att, dt) => {
                att.mesh.material.opacity -= dt * 3;
                att.mesh.scale.multiplyScalar(1.0 + dt * 2);
                att.position.copy(this.owner.root.position).add(new THREE.Vector3(0, 0.1, 0));
            }
        });
    }
}