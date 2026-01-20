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

    upgrade() {
        this.level++;
        return this.getLevelDescription(this.level);
    }

    getLevelDescription(level) { return `Level ${level}`; }

    update(delta, attackManager, enemies) {
        this.cooldownTimer -= delta;
        
        // Calculate effective cooldown based on player stats
        const baseStats = this.getStats();
        
        // Apply global player damage modifier
        const modifier = this.owner.stats.damageModifier || 1.0;
        baseStats.damage *= modifier;

        // Player attack speed acts as a multiplier (higher is faster)
        // Cooldown = Base / (PlayerMultiplier)
        const effectiveCooldown = baseStats.cooldown / (this.owner.stats.attackSpeed || 1);
        
        if (this.cooldownTimer <= 0) {
            // Find target if needed
            let target = null;
            if (this.needsTarget()) {
                target = this.findTarget(enemies);
                if (!target) return; // Wait for target
            }

            this.fire(attackManager, target, baseStats);
            this.cooldownTimer = effectiveCooldown;
        }
    }

    needsTarget() { return false; }

    findTarget(enemies) {
        let nearest = null;
        let minDist = Infinity;
        const range = this.getStats().range;
        
        enemies.forEach(enemy => {
            if (enemy.state !== 'ACTIVE') return;
            const d = this.owner.root.position.distanceTo(enemy.root.position);
            if (d < range && d < minDist) {
                minDist = d;
                nearest = enemy;
            }
        });
        return nearest;
    }

    fire(attackManager, target, stats) { 
        console.warn(`Fire not implemented for ${this.name}`); 
    }
}