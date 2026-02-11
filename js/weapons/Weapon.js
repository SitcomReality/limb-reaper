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
     * Disables the weapon and prepares it for removal or player death.
     */
    deactivate() {
        this.enabled = false;
    }

    /**
     * Helper to calculate shared crit/base stats mapped from player stats.
     * Subclasses should override this or call super and modify if they need custom mapping.
     * @returns {Object} mapped stat multipliers
     */
    getMappedStats() {
        const p = this.owner.stats;
        const s = this.getStats();
        const e = this.effects || {};
        
        // Base Mappings with cross-stat influences for 100% upgrade coverage
        const mapped = {
            // Damage scales with DamageMult, MaxHealth (Vitality Scaling), and Vampirism
            damage: (s.damage || 0) * (p.damageMult || 1.0) * (1 + (p.maxHealth - 100) * 0.001) * (1 + (p.vampirism || 0)),
            
            // Crit Chance scales with Luck and Dodge (Agility Scaling)
            critChance: (p.critChance || 0) + ((p.luck || 1.0) - 1.0) * 0.05 + (p.dodge || 0) * 0.1,
            
            critDamage: (p.critDamage || 2.0) + (p.piercing || 0) * 0.1,
            
            cooldown: (s.cooldown || 1.0) / (p.attackSpeed || 1.0),
            
            // Range scales with Range, Pickup Radius (Magnetism Reach), and MoveSpeed (Momentum)
            range: (s.range || 5) * (p.range || 1.0) * (1 + (p.pickupRadius - 2.0) * 0.05) * (1 + (p.moveSpeed - 4.0) * 0.02),
            
            speed: (s.speed || 10) * (1 + (p.moveSpeed - 4.0) * 0.05),
            
            radius: (s.radius || 1.0) * (p.aoeRadius || 1.0),
            aoeRadius: (s.aoeRadius || 0) * (p.aoeRadius || 1.0),
            aoeDamage: (s.aoeDamage || 0) * (p.aoeDamage || 1.0),
            
            duration: (s.duration || 1.0) * (p.dotDuration || 1.0),
            
            dotDamage: (s.dotDamage || 0) * (p.dotDamage || 1.0),
            dotDuration: (s.dotDuration || 0) * (p.dotDuration || 1.0),
            
            // hitInterval (tick rate) benefits from AttackSpeed and DoT Damage scaling
            hitInterval: (s.hitInterval || 0.5) / (p.attackSpeed || 1.0) / (p.dotDamage || 1.0),
            
            color: s.color || '#ffffff',
            knockback: (s.knockback || 1.0) * (p.knockback || 1.0),
            lifesteal: (s.lifesteal || 0) + (p.vampirism || 0)
        };

        // Merge Weapon Upgrades (Effects)
        mapped.count = (s.count || 1) + (e.count || 0);
        mapped.piercing = (s.pierce || false) || (p.piercing > 0) || (e.piercing || 0);
        mapped.chains = e.chains || 0;
        mapped.zoneSize = e.zoneSize || 0;
        mapped.zoneDuration = e.zoneDuration || 0;

        if (e.aoeRadius) mapped.aoeRadius += e.aoeRadius;
        if (e.aoeDamage) mapped.aoeDamage += e.aoeDamage;
        if (e.dotDamage) mapped.dotDamage += e.dotDamage;
        if (e.dotDuration) mapped.dotDuration += e.dotDuration;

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