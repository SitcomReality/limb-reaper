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

    update(delta, attackManager, enemies) {
        this.cooldownTimer -= delta;
        
        // Calculate effective stats based on player system
        const baseStats = this.getStats();
        const pStats = this.owner.stats;
        
        // Apply global modifiers
        baseStats.damage *= (pStats.damageMult || 1.0);
        baseStats.range = (baseStats.range || 5) * (pStats.range || 1.0);
        baseStats.radius = (baseStats.radius || 1) * (pStats.aoeRadius || 1.0);

        // AoE & DoT derivations
        baseStats.aoeRadius = (baseStats.aoeRadius || 0) * (pStats.aoeRadius || 1.0);
        baseStats.aoeDamage = (baseStats.aoeDamage || 0) * (pStats.damageMult || 1.0) * (pStats.aoeDamage || 1.0);
        baseStats.dotDamage = (baseStats.dotDamage || 0) * (pStats.damageMult || 1.0) * (pStats.dotDamage || 1.0);
        baseStats.dotDuration = (baseStats.dotDuration || 0) * (pStats.dotDuration || 1.0);

        baseStats.count = baseStats.count || 1;
        baseStats.piercing = (baseStats.pierce || false) || (pStats.piercing > 0);
        
        // Attack speed multiplier
        const effectiveCooldown = baseStats.cooldown / (pStats.attackSpeed || 1);
        
        if (this.cooldownTimer <= 0) {
            // Find target if needed
            let target = null;
            if (this.needsTarget()) {
                target = this.findTarget(enemies);

                // If no valid target, synthesize a temporary target in a random direction
                // so targeted weapons still fire at their cadence.
                if (!target) {
                    const range = baseStats.range || 5;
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

            this.fire(attackManager, target, baseStats);
            this.cooldownTimer = effectiveCooldown;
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