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
        this.effects = {};
        this.appliedEffects = {};
        this.capstone = null;
        this.enabled = true;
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
        return {
            damage: (s.damage || 0) * (p.damageMult || 1.0) * (1 + (p.maxHealth - 100) * 0.001) * (1 + (p.vampirism || 0)),
            cooldown: (s.cooldown || 1.0) / (p.attackSpeed || 1.0),
            range: (s.range || 5) * (p.range || 1.0) * (1 + (p.pickupRadius - 2.0) * 0.05) * (1 + (p.moveSpeed - 4.0) * 0.02),
            speed: (s.speed || 10) * (1 + (p.moveSpeed - 4.0) * 0.05),
            
            // Effects: Combine native weapon stats with slotted effect upgrades
            count: (s.count || 1) + (e.count || 0),
            aoeRadius: ((s.aoeRadius || 0) + (e.aoeRadius || 0)) * (p.aoeRadius || 1.0),
            aoeDamage: ((s.aoeDamage || 0) + (e.aoeDamage || 0)) * (p.aoeDamage || 1.0),
            dotDamage: ((s.dotDamage || 0) + (e.dotDamage || 0)) * (p.dotDamage || 1.0),
            dotDuration: ((s.dotDuration || 0) + (e.dotDuration || 0)) * (p.dotDuration || 1.0),
            piercing: (s.piercing || 0) + (e.piercing || 0),
            chains: (s.chains || 0) + (e.chains || 0),
            lifesteal: (s.lifesteal || 0) + (e.lifesteal || 0),
            execute: e.execute || 0,
            harvestChance: e.harvest || 0,
            capstone: this.capstone || null,
            zoneSize: ((s.zoneSize || 0) + (e.zoneSize || 0)) * (p.aoeRadius || 1.0),
            zoneDuration: ((s.zoneDuration || 0) + (e.zoneDuration || 0)) * (p.dotDuration || 1.0),
            trail: e.trail || null,
            aura: e.aura || null,
            
            color: s.color || '#ffffff',
            knockback: (s.knockback || 1.0) * (p.knockback || 1.0)
        };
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

    needsTarget() { return true; }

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