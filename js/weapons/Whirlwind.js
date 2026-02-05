import * as THREE from 'three';
import { Weapon } from './Weapon.js';

let cachedBladeTex = null;
function getBladeTexture() {
    if (cachedBladeTex) return cachedBladeTex;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const bCtx = canvas.getContext('2d');
    bCtx.strokeStyle = '#FFFFFF';
    bCtx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        bCtx.beginPath();
        bCtx.moveTo(128 + Math.cos(angle) * 40, 128 + Math.sin(angle) * 40);
        bCtx.lineTo(128 + Math.cos(angle + 0.5) * 110, 128 + Math.sin(angle + 0.5) * 110);
        bCtx.stroke();
    }
    cachedBladeTex = new THREE.CanvasTexture(canvas);
    return cachedBladeTex;
}

export class Whirlwind extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'whirlwind';
        this.name = 'Whirlwind';
        this.type = 'aura';
        this.activeAttack = null;
        this.rotationSpeed = 0;

        // Ensure cooldown timer is always a valid number so UI progress and countdown logic work
        // even if the duration/radius or owner stats change later.
        // Use the same baseline cooldown calculation used in update() for consistency.
        const baseCycle = 4.2;
        this.cooldownTimer = baseCycle / (this.owner && this.owner.stats ? (this.owner.stats.attackSpeed || 1.0) : 1.0);
    }

    getMappedStats() {
        const mapped = super.getMappedStats();
        const p = this.owner.stats;
        const s = this.getStats();

        mapped.critDamage += (p.piercing || 0) * 0.1;
        mapped.critChance += Math.max(0, (p.aoeDamage || 1.0) - 1.0) * 0.2;
        mapped.hitInterval /= (p.dotDamage || 1.0);
        mapped.duration = (s.duration || 3.0) * (p.dotDuration || 1.0);
        mapped.radius = (s.radius || 2.5) * (p.range || 1.0) * (p.aoeRadius || 1.0);
        mapped.range = mapped.radius;
        
        return mapped;
    }

    getStats() {
        return {
            damage: 6 + (this.level * 2),
            cooldown: 0.1,
            radius: 2.5 + (this.level * 0.3),
            duration: 3.0,
            hitInterval: 0.2,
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
        const mapped = this.getMappedStats();
        if (this.activeAttack && this.activeAttack.life > 0) {
            return Math.max(0, Math.min(1, this.activeAttack.life / mapped.duration));
        }
        const effectiveCooldown = (4.2 / (this.owner.stats.attackSpeed || 1.0));
        return Math.max(0, Math.min(1, this.cooldownTimer / effectiveCooldown));
    }

    update(delta, attackManager, enemies) {
        const mapped = this.getMappedStats();
        // Aura specific cooldown logic (using fixed base for cycle feel)
        const effectiveCooldown = (4.2 / (this.owner.stats.attackSpeed || 1.0));
        
        if (!this.activeAttack || this.activeAttack.life <= 0) {
            this.cooldownTimer -= delta;
            
            if (this.cooldownTimer <= 0) {
                this.fire(attackManager, null, mapped);
                this.cooldownTimer = effectiveCooldown;
            }
        } else {
            this.rotationSpeed += delta * 10;
            this.activeAttack.rotation = { x: 0, y: this.rotationSpeed, z: 0 };
            this.activeAttack.position.copy(this.owner.root.position).add(new THREE.Vector3(0, 0.5, 0));
            
            // Sync dynamic hitbox radius for Aura (Already mapped in Weapon.js)
            const currentRadius = mapped.radius;
            this.activeAttack.radius = currentRadius;
            this.activeAttack.mesh.scale.set(currentRadius / this.getStats().radius, 1, currentRadius / this.getStats().radius);
            this.activeAttack.hitInterval = mapped.hitInterval;
            this.activeAttack.critChance = mapped.critChance;
            this.activeAttack.critDamage = mapped.critDamage;
        }
    }

    fire(attackManager, target, stats) {
        const group = new THREE.Group();
        const textureLoader = new THREE.TextureLoader();
        const smokeTex = textureLoader.load('/img/texture_smoke.png');
        smokeTex.wrapS = smokeTex.wrapT = THREE.RepeatWrapping;

        const colors = ['#6600FF', '#0099FF', '#AA00FF'];
        for (let i = 0; i < 4; i++) {
            const geo = new THREE.PlaneGeometry(stats.radius * 2, stats.radius * 2);
            geo.rotateX(-Math.PI / 2);
            const mat = new THREE.MeshStandardMaterial({
                color: colors[i % colors.length],
                map: smokeTex,
                transparent: true,
                opacity: 0.4,
                blending: THREE.AdditiveBlending,
                side: THREE.DoubleSide,
                depthWrite: false,
                emissive: colors[i % colors.length],
                emissiveIntensity: 3.0
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = i * 0.15;
            mesh.userData.rotationSpeed = (i + 1) * 2 * (i % 2 === 0 ? 1 : -1);
            group.add(mesh);
        }

        const bladeGeo = new THREE.PlaneGeometry(stats.radius * 2.2, stats.radius * 2.2);
        bladeGeo.rotateX(-Math.PI / 2);
        const bladeMat = new THREE.MeshBasicMaterial({
            map: getBladeTexture(),
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
        bladeMesh.position.y = 0.4;
        group.add(bladeMesh);

        this.activeAttack = attackManager.addAttack({
            mesh: group,
            position: this.owner.root.position.clone().add(new THREE.Vector3(0, 0.2, 0)),
            life: stats.duration,
            damage: stats.damage,
            owner: this.owner,
            piercing: true,
            isPersistent: true,
            hitInterval: 0.2,
            radius: stats.radius,
            onUpdate: (att, dt) => {
                // Animate individual layers with higher intensity
                group.children.forEach((child, index) => {
                    const speed = (child.userData.rotationSpeed || 5) * 1.5;
                    child.rotation.y += dt * speed;
                    if (child.material.map) {
                        child.material.map.offset.x += dt * 0.8;
                        child.material.map.offset.y += dt * 0.3;
                    }
                });
                
                // Violent vibration scaling
                const s = 1.0 + Math.sin(att.age * 25) * 0.08;
                group.scale.set(s, 1, s);
                
                // Position follows owner
                att.position.copy(this.owner.root.position).add(new THREE.Vector3(0, 0.2, 0));
            }
        });
    }
}