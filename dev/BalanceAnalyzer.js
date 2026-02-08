import { EnemyCharacter } from '../js/enemies/core/EnemyCharacter.js';

/**
 * BalanceAnalyzer
 * Pure logic module for calculating game balance metrics.
 * Separates math from UI rendering.
 */
export class BalanceAnalyzer {
    calculateTotalDPS(player) {
        if (!player) return 0;
        let rawDPS = 0;
        player.weapons.forEach(w => {
            const stats = w.getStats();
            const pStats = player.stats;
            const effectiveCooldown = (stats.cooldown || 1) / (pStats.attackSpeed || 1);
            const effectiveDamage = (stats.damage || 0) * (pStats.damageMult || 1);
            const count = stats.count || 1;
            rawDPS += (effectiveDamage * count) / effectiveCooldown;
        });

        const critMultiplier = 1 + (player.stats.critChance * (player.stats.critDamage - 1));
        return rawDPS * critMultiplier;
    }

    getEnemyConfig(type) {
        const configs = {
            basic: { maxHealth: 20, moveSpeed: 2.5 },
            fast: { maxHealth: 10, moveSpeed: 4.5 },
            tank: { maxHealth: 60, moveSpeed: 1.5 },
            boss: { maxHealth: 300, moveSpeed: 2.5 }
        };
        return configs[type] || configs.basic;
    }

    getTTKData(player, gameManager, totalDPS) {
        const enemyTypes = ['basic', 'fast', 'tank', 'boss'];
        const wave = gameManager ? gameManager.waveNumber : 1;

        return enemyTypes.map(type => {
            const config = this.getEnemyConfig(type);
            const health = config.maxHealth * (1 + (wave - 1) * 0.2);
            const ttk = health / Math.max(1, totalDPS);
            const engagementTime = 10 / config.moveSpeed;
            
            let status = 'SAFE';
            let color = '#00ff00';
            
            if (ttk > engagementTime) {
                status = 'LETHAL';
                color = '#ff0000';
            } else if (ttk > engagementTime * 0.7) {
                status = 'TENSE';
                color = '#ffaa00';
            } else if (ttk < engagementTime * 0.1) {
                status = 'OVERKILL';
                color = '#00aaff';
            }

            return { type, health, speed: config.moveSpeed, ttk, engagementTime, status, color };
        });
    }

    getRecommendations(player, gameManager, totalDPS) {
        const recs = [];
        const s = player.stats;
        const wave = gameManager ? gameManager.waveNumber : 1;

        const expectedDPS = 30 + (wave * 15);
        if (totalDPS < expectedDPS * 0.5) recs.push('❌ CRITICAL: DPS severely behind wave curve.');
        if (totalDPS > expectedDPS * 4) recs.push('🚨 OVERPOWERED: Content is currently trivial.');

        if (s.moveSpeed < 3) recs.push('⚠️ SLUGGISH: Navigation will feel frustrating.');
        if (s.moveSpeed > 7) recs.push('⚠️ SPEED BLOAT: Precision loss at high velocity.');
        if (s.critChance > 0.7) recs.push('⛔ CRIT BLOAT: Predictable outcome reduction.');
        if (s.dodge > 0.4) recs.push('⛔ DODGE BLOAT: Effective invincibility risk.');
        
        return recs.length > 0 ? recs : ['✅ STABLE: Build metrics within bounds.'];
    }

    exportBuild(player, gameManager) {
        return {
            timestamp: new Date().toISOString(),
            wave: gameManager ? gameManager.waveNumber : 0,
            player: {
                type: player.type,
                stats: { ...player.stats },
                weapons: player.weapons.map(w => ({ 
                    id: w.id, 
                    level: w.level, 
                    stats: w.getStats() 
                }))
            },
            dps: this.calculateTotalDPS(player)
        };
    }
}