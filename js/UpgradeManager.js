export class UpgradeManager {
    constructor() {
        this.availableUpgrades = this.initializeUpgrades();
        this.appliedUpgrades = [];
    }

    initializeUpgrades() {
        return {
            // Stat upgrades
            maxHealth: {
                id: 'maxHealth',
                name: 'Max Health',
                description: 'Increase maximum health',
                type: 'stat',
                rarity: 'common',
                apply: (player) => {
                    const increase = 20;
                    player.stats.maxHealth += increase;
                    player.currentHealth += increase;
                    return `+${increase} Max Health`;
                }
            },
            damage: {
                id: 'damage',
                name: 'Damage',
                description: 'Increase attack damage',
                type: 'stat',
                rarity: 'common',
                apply: (player) => {
                    const increase = player.stats.damage * 0.25;
                    player.stats.damage += increase;
                    return `+${Math.round(increase)} Damage`;
                }
            },
            moveSpeed: {
                id: 'moveSpeed',
                name: 'Movement Speed',
                description: 'Move faster',
                type: 'stat',
                rarity: 'common',
                apply: (player) => {
                    const increase = player.stats.moveSpeed * 0.2;
                    player.stats.moveSpeed += increase;
                    return `+${increase.toFixed(1)} Speed`;
                }
            },
            attackSpeed: {
                id: 'attackSpeed',
                name: 'Attack Speed',
                description: 'Attack more frequently',
                type: 'stat',
                rarity: 'common',
                apply: (player) => {
                    const increase = player.stats.attackSpeed * 0.3;
                    player.stats.attackSpeed += increase;
                    return `+${increase.toFixed(1)} Attack Speed`;
                }
            },
            attackRange: {
                id: 'attackRange',
                name: 'Attack Range',
                description: 'Increase attack range',
                type: 'stat',
                rarity: 'uncommon',
                apply: (player) => {
                    const increase = 1.0;
                    player.stats.attackRange += increase;
                    return `+${increase} Range`;
                }
            },
            // Ability upgrades
            multishot: {
                id: 'multishot',
                name: 'Multishot',
                description: 'Fire 2 additional projectiles',
                type: 'ability',
                rarity: 'rare',
                requires: [],
                apply: (player) => {
                    player.abilities = player.abilities || {};
                    player.abilities.multishot = (player.abilities.multishot || 1) + 2;
                    return 'Multishot +2';
                }
            },
            piercing: {
                id: 'piercing',
                name: 'Piercing Shots',
                description: 'Attacks pass through enemies',
                type: 'ability',
                rarity: 'rare',
                apply: (player) => {
                    player.abilities = player.abilities || {};
                    player.abilities.piercing = true;
                    return 'Piercing Enabled';
                }
            },
            explosion: {
                id: 'explosion',
                name: 'Explosive Impact',
                description: 'Attacks explode on hit',
                type: 'ability',
                rarity: 'rare',
                apply: (player) => {
                    player.abilities = player.abilities || {};
                    player.abilities.explosionRadius = 2.5;
                    return 'Explosion Radius: 2.5';
                }
            },
            lifeLeech: {
                id: 'lifeLeech',
                name: 'Life Leech',
                description: 'Heal for 10% of damage dealt',
                type: 'ability',
                rarity: 'uncommon',
                apply: (player) => {
                    player.abilities = player.abilities || {};
                    player.abilities.lifeLeech = 0.1;
                    return 'Life Leech: 10%';
                }
            },
            critChance: {
                id: 'critChance',
                name: 'Critical Chance',
                description: '15% chance to deal double damage',
                type: 'ability',
                rarity: 'uncommon',
                apply: (player) => {
                    player.abilities = player.abilities || {};
                    player.abilities.critChance = (player.abilities.critChance || 0) + 0.15;
                    return 'Crit Chance +15%';
                }
            }
        };
    }

    getRandomUpgrades(count = 3, isBossWave = false) {
        const pool = Object.values(this.availableUpgrades);
        const filtered = isBossWave 
            ? pool.filter(u => u.type === 'ability')
            : pool.filter(u => u.type === 'stat');
        
        const selected = [];
        const used = new Set();
        
        while (selected.length < count && selected.length < filtered.length) {
            const upgrade = filtered[Math.floor(Math.random() * filtered.length)];
            if (!used.has(upgrade.id)) {
                selected.push(upgrade);
                used.add(upgrade.id);
            }
        }
        
        return selected;
    }

    applyUpgrade(player, upgradeId) {
        const upgrade = this.availableUpgrades[upgradeId];
        if (!upgrade) return null;
        
        const result = upgrade.apply(player);
        this.appliedUpgrades.push({
            id: upgradeId,
            name: upgrade.name,
            wave: this.appliedUpgrades.length + 1
        });
        
        return result;
    }

    getAppliedUpgrades() {
        return [...this.appliedUpgrades];
    }
}