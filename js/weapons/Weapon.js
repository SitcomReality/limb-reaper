import * as THREE from 'three';

// Base Weapon Class for all player abilities
export class Weapon {
    constructor(owner, scene) {
        this.owner = owner;
        this.scene = scene;
        this.level = 1;
        this.cooldownTimer = 0;
        this.id = 'base_weapon';
        this.name = 'Weapon';
        this.type = 'base'; // projectile, melee, orbital, area
        this.description = '';
    }

    getStats() {
        return {
            damage: 10,
            cooldown: 1.0,
            range: 10,
            speed: 10,
            color: '#ffffff'
        };
    }

    getCycleState() {
        return 'cooldown';
    }

    getCycleProgress() {
        const stats = this.getStats();
        const pStats = this.owner.stats;
        const effectiveCooldown = stats.cooldown / (pStats.attackSpeed || 1);
        if (effectiveCooldown <= 0) return 0;
        return Math.max(0, Math.min(1, this.cooldownTimer / effectiveCooldown));
    }

    upgrade() {
        this.level++;
        return this.getLevelDescription(this.level);
    }

    getLevelDescription(level) { return `Level ${level}`; }

    /**
     * Helper to calculate shared crit/base stats mapped from player stats
     * @returns {Object} mapped stat multipliers
     */
    getMappedStats() {
        const p = this.owner.stats;
        const s = this.getStats();
        
        // Standard shared derivations
        const mapped = {
            damage: (s.damage || 0) * (p.damageMult || 1.0),
            critChance: (p.critChance || 0),
            critDamage: (p.critDamage || 2.0),
            cooldown: (s.cooldown || 1.0) / (p.attackSpeed || 1.0),
            range: (s.range || 5) * (p.range || 1.0),
            speed: (s.speed || 10),
            count: (s.count || 1),
            radius: (s.radius || 1.0) * (p.aoeRadius || 1.0),
            aoeRadius: (s.aoeRadius || 1.0) * (p.aoeRadius || 1.0),
            aoeDamage: (s.aoeDamage || (s.damage || 0)) * (p.aoeDamage || 1.0),
            duration: (s.duration || 1.0),
            dotDamage: (s.dotDamage || 0) * (p.dotDamage || 1.0),
            dotDuration: (s.dotDuration || 0) * (p.dotDuration || 1.0),
            hitInterval: (s.hitInterval || 0.5),
            color: s.color || '#ffffff'
        };

        // Standard Weapon Types: projectile, ground, orbiting, aura, nova
        if (this.type === 'ground') {
            mapped.critDamage += (p.piercing || 0) * 0.1; // Scale piercing benefit
            mapped.critChance += Math.max(0, (p.aoeDamage || 1.0) - 1.0) * 0.2;
            mapped.hitInterval /= (p.dotDamage || 1.0);
            mapped.duration *= (p.dotDuration || 1.0);
            // Range affects length
            mapped.range = (s.range || 5) * (p.range || 1.0);
            // AoE Radius affects width
            mapped.radius = (s.radius || 1.0) * (p.aoeRadius || 1.0);
            mapped.aoeRadius = mapped.radius;
        } else if (this.type === 'orbiting') {
            mapped.critDamage += (p.piercing || 0) * 0.1;
            mapped.critChance += Math.max(0, (p.aoeDamage || 1.0) - 1.0) * 0.2;
            mapped.damage *= (p.dotDuration || 1.0);
            mapped.range = (s.radius || 2.5) * (p.range || 1.0);
            mapped.radius = (s.radius || 2.5) * (p.range || 1.0);
            mapped.aoeRadius = (p.aoeRadius || 1.0); // Size multiplier
            mapped.speed = (s.speed || 2.0) * (p.attackSpeed || 1.0);
            mapped.count = (s.count || 1); // Ensure orbiting weapons report how many orbitals they should have
        } else if (this.type === 'aura') {
            mapped.critDamage += (p.piercing || 0) * 0.1;
            mapped.critChance += Math.max(0, (p.aoeDamage || 1.0) - 1.0) * 0.2;
            mapped.hitInterval /= (p.dotDamage || 1.0);
            mapped.duration = (s.duration || 3.0) * (p.dotDuration || 1.0);
            mapped.radius = (s.radius || 2.5) * (p.range || 1.0) * (p.aoeRadius || 1.0);
            mapped.range = mapped.radius;
        } else if (this.type === 'nova') {
            mapped.critDamage += (p.piercing || 0) * 0.1;
            mapped.critChance += Math.max(0, (p.aoeDamage || 1.0) - 1.0) * 0.2;
            mapped.damage *= (p.dotDamage || 1.0) * (p.dotDuration || 1.0);
            mapped.radius = (s.radius || 3.0) * (p.range || 1.0) * (p.aoeRadius || 1.0);
            mapped.range = mapped.radius;
        } else {
            // Projectile / Base: standard stats
            mapped.piercing = (s.pierce || false) || (p.piercing > 0);
        }

        return mapped;
    }

    update(delta, attackManager, enemies) {
        // Respect explicit enabled flag — if disabled, skip update logic entirely.
        // This allows the UI to toggle weapons for testing without removing them.
        if (this.enabled === false) return;

        this.cooldownTimer -= delta;
        const mapped = this.getMappedStats();
        
        if (this.cooldownTimer <= 0) {
            // Find target if needed
            let target = null;
            if (this.needsTarget()) {
                target = this.findTarget(enemies);

                // If no valid target, synthesize a temporary target in a random direction
                // so targeted weapons still fire at their cadence.
                if (!target) {
                    const s = this.getStats();
                    const range = s.range || 5;
                    // pick a random horizontal direction
                    const angle = Math.random() * Math.PI * 2;
                    const dir = {
                        x: Math.cos(angle),
                        y: 0,
                        z: Math.sin(angle)
                    };
                    // create a minimal stub object that mimics enemy.root.position
                    const fakePos = this.owner.root.position.clone().add(new THREE.Vector3(dir.x, dir.y, dir.z).multiplyScalar(range));
                    target = { root: { position: fakePos } };
                }
            }

            this.fire(attackManager, target, mapped);
            this.cooldownTimer = mapped.cooldown;
        }
    }

    needsTarget() { return false; }

    findTarget(enemies) {
        let nearest = null;
        let minDistSq = Infinity;
        const range = this.getStats().range;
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
        console.warn(`Fire not implemented for ${this.name}`); 
    }
}