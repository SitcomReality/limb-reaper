import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class OrbitalMines extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'orbital_mines';
        this.name = 'Orbital Mines';
        this.type = 'orbiting';
        this.activeAttacks = [];
    }

    getMappedStats() {
        const mapped = super.getMappedStats();
        const p = this.owner.stats;
        const s = this.getStats();

        mapped.explosionDamage = (s.explosionDamage || 20) * (p.aoeDamage || 1.0) * (p.damageMult || 1.0) * (1 + (p.maxHealth - 100) * 0.001);
        mapped.explosionRadius = (s.explosionRadius || 2.5) * (p.aoeRadius || 1.0);
        mapped.orbitRadius = (s.orbitRadius || 3.0) * (p.range || 1.0) * (1 + (p.pickupRadius - 2.0) * 0.1);
        mapped.orbitSpeed = (s.orbitSpeed || 1.5) * (p.attackSpeed || 1.0);
        mapped.dotDamage = (s.dotDamage || 5) * (p.dotDamage || 1.0);
        mapped.dotDuration = (s.dotDuration || 2.0) * (p.dotDuration || 1.0);
        mapped.count = s.count || 2;
        
        return mapped;
    }

    getStats() {
        return {
            explosionDamage: 15 + (this.level * 5),
            explosionRadius: 2.5 + (this.level * 0.3),
            orbitRadius: 3.0 + (this.level * 0.2),
            orbitSpeed: 1.5,
            dotDamage: 3 + (this.level * 1),
            dotDuration: 2.0,
            count: 2 + Math.floor((this.level - 1) / 2),
            color: '#FF1493'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+Explosion Damage';
        if (level === 3) return '+1 Mine';
        if (level === 4) return '+Radius';
        if (level === 5) return '+1 Mine, DoT';
        return 'Stats Increased';
    }

    update(delta, attackManager, enemies) {
        this.activeAttacks = this.activeAttacks.filter(a => a.life > 0 && a.mesh.parent);

        const stats = this.getMappedStats();
        const time = performance.now() / 1000;

        while (this.activeAttacks.length < stats.count) {
            const geo = new THREE.SphereGeometry(0.3, 8, 8);
            const mat = new THREE.MeshStandardMaterial({
                color: stats.color,
                emissive: stats.color,
                emissiveIntensity: 2.0,
                transparent: true,
                opacity: 0.9
            });
            const mesh = new THREE.Mesh(geo, mat);

            const attack = attackManager.addAttack({
                mesh: mesh,
                position: new THREE.Vector3(),
                life: 999999,
                damage: 0, // Mines don't damage until they explode
                owner: this.owner,
                radius: 0.4,
                manualMeshPositioning: true,
                onUpdate: (att, dt) => {
                    if (att.mesh) {
                        att.mesh.scale.setScalar(1 + Math.sin(time * 5) * 0.2);
                    }
                }
            });
            this.activeAttacks.push(attack);
        }

        const playerPos = this.owner.root.position;
        this.activeAttacks.forEach((attack, index) => {
            const angleStep = (Math.PI * 2) / this.activeAttacks.length;
            const angle = time * stats.orbitSpeed + (index * angleStep);
            
            const x = playerPos.x + Math.sin(angle) * stats.orbitRadius;
            const z = playerPos.z + Math.cos(angle) * stats.orbitRadius;
            
            attack.position.set(x, 1.5, z);
            attack.mesh.position.copy(attack.position);

            // Check collision with enemies manually
            enemies.forEach(enemy => {
                if (enemy.state !== 'ACTIVE') return;
                const dist = attack.position.distanceTo(enemy.root.position);
                if (dist < 0.8) {
                    this.explode(attack, stats, attackManager, enemies);
                }
            });
        });
    }

    explode(attack, stats, attackManager, enemies) {
        const pos = attack.position.clone();
        
        // Remove mine
        const idx = this.activeAttacks.indexOf(attack);
        if (idx > -1) this.activeAttacks.splice(idx, 1);
        attack.life = 0;

        // Explosion VFX
        if (window.gameManagerRef) {
            window.gameManagerRef.particleManager.spawnAoE(pos, stats.explosionRadius, stats.color);
            window.gameManagerRef.audioManager.playSound('explode', 0.4);
        }

        // Damage nearby enemies
        enemies.forEach(enemy => {
            if (enemy.state !== 'ACTIVE') return;
            const dist = pos.distanceTo(enemy.root.position);
            if (dist <= stats.explosionRadius) {
                window.gameManagerRef?.combatHandler.processHit(this.owner, enemy, {
                    damage: stats.explosionDamage,
                    position: pos,
                    hitColor: stats.color
                });
                enemy.applyDoT(stats.dotDamage, stats.dotDuration);
            }
        });
    }
}