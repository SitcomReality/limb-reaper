import { Fireball, SpinningBlades, LightningNova, IceShard } from './Weapons.js';

export class UpgradeManager {
    constructor() {
        this.availableUpgrades = this.initializeUpgrades();
        this.appliedUpgrades = [];
    }

    initializeUpgrades() {
        // Base stat upgrades
        const stats = {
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
                name: 'Global Damage',
                description: 'Increase damage of all weapons',
                type: 'stat',
                rarity: 'common',
                apply: (player) => {
                    player.stats.damageModifier = (player.stats.damageModifier || 1.0) + 0.1;
                    return `+10% Damage`;
                }
            },
            attackSpeed: {
                id: 'attackSpeed',
                name: 'Attack Speed',
                description: 'All weapons attack faster',
                type: 'stat',
                rarity: 'common',
                apply: (player) => {
                    const increase = 0.15;
                    player.stats.attackSpeed = (player.stats.attackSpeed || 1.0) + increase;
                    return `+15% Attack Speed`;
                }
            },
            critChance: {
                id: 'critChance',
                name: 'Critical Chance',
                description: '10% chance to deal double damage',
                type: 'stat',
                rarity: 'uncommon',
                apply: (player) => {
                    player.abilities.critChance = (player.abilities.critChance || 0) + 0.10;
                    return 'Crit Chance +10%';
                }
            }
        };

        // Weapon upgrades
        const weapons = {
            spinning_blades: {
                id: 'spinning_blades',
                name: 'Spinning Blades',
                description: 'Orbital blades that damage enemies',
                type: 'ability',
                rarity: 'rare',
                weaponClass: SpinningBlades,
                apply: (player) => this.applyWeapon(player, SpinningBlades, 'spinning_blades')
            },
            lightning_nova: {
                id: 'lightning_nova',
                name: 'Lightning Nova',
                description: 'Periodic area damage around you',
                type: 'ability',
                rarity: 'rare',
                weaponClass: LightningNova,
                apply: (player) => this.applyWeapon(player, LightningNova, 'lightning_nova')
            },
            ice_shard: {
                id: 'ice_shard',
                name: 'Ice Shard',
                description: 'Shoots piercing ice shards',
                type: 'ability',
                rarity: 'rare',
                weaponClass: IceShard,
                apply: (player) => this.applyWeapon(player, IceShard, 'ice_shard')
            },
            fireball: {
                id: 'fireball',
                name: 'Fireball',
                description: 'Hurl explosive fireballs',
                type: 'ability',
                rarity: 'rare',
                weaponClass: Fireball,
                apply: (player) => this.applyWeapon(player, Fireball, 'fireball')
            }
        };

        return { ...stats, ...weapons };
    }

    applyWeapon(player, WeaponClass, id) {
        const existing = player.getWeapon(id);
        if (existing) {
            return existing.upgrade();
        } else {
            // Try to add
            if (player.addWeapon(WeaponClass)) {
                return 'Equipped New Weapon!';
            } else {
                // Slots full - replace slot 2
                player.replaceWeapon(1, WeaponClass);
                return 'Replaced Weapon in Slot 2';
            }
        }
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

    reapplyUpgrades(player) {
        const history = [...this.appliedUpgrades];
        this.appliedUpgrades = []; // Re-populate during re-application
        history.forEach(u => {
            this.applyUpgrade(player, u.id);
        });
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