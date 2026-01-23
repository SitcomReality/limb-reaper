import { Fireball, SpinningBlades, LightningNova, IceShard, Whirlwind, SoulBolt, PoisonCloud, ChainLightning } from './Weapons.js';

export class UpgradeManager {
    constructor() {
        this.availableUpgrades = this.initializeUpgrades();
        this.appliedUpgrades = [];
        // temporary map of last-offered upgrade actual costs (keyed by upgrade id)
        // populated by getRandomUpgrades so caller/UI and GameManager can use the exact price shown
        this.offeredCosts = {};
        this.lastOfferedHealth = null;
    }

    initializeUpgrades() {
        // Consolidated Stat Configurations
        // Magnitudes significantly reduced to prevent rapid power scaling
        const statDefinitions = [
            { key: 'maxHealth', name: 'Max Health', desc: 'Increase maximum health', baseIncr: 10 },
            { key: 'damageMult', name: 'Global Damage', desc: 'Increase damage multiplier', baseIncr: 0.05 },
            { key: 'moveSpeed', name: 'Move Speed', desc: 'Move faster across the arena', baseIncr: 0.1 },
            { key: 'attackSpeed', name: 'Attack Speed', desc: 'Attack more frequently', baseIncr: 0.05 },
            { key: 'dodge', name: 'Dodge Chance', desc: 'Chance to avoid incoming damage', baseIncr: 0.02 },
            { key: 'range', name: 'Range Modifier', desc: 'Increase effective weapon range', baseIncr: 0.05 },
            { key: 'critChance', name: 'Crit Chance', desc: 'Increase chance for double damage', baseIncr: 0.02 },
            { key: 'critDamage', name: 'Crit Damage', desc: 'Increase critical hit damage multiplier', baseIncr: 0.1 },
            // Piercing removed as it is too binary/powerful for fractional upgrades
            { key: 'aoeRadius', name: 'Splash Radius', desc: 'Increase area of effect size', baseIncr: 0.05 },
            { key: 'aoeDamage', name: 'Splash Damage', desc: 'Increase damage of area effects', baseIncr: 0.05 },
            { key: 'dotDamage', name: 'DoT Potency', desc: 'Damage over time ticks harder', baseIncr: 0.1 },
            { key: 'dotDuration', name: 'DoT Duration', desc: 'Damage over time lasts longer', baseIncr: 0.15 },
            { key: 'vampirism', name: 'Life Leech', desc: 'Heal from damage dealt', baseIncr: 0.005 },
            { key: 'knockback', name: 'Knockback', desc: 'Push enemies further back', baseIncr: 0.1 },
            { key: 'luck', name: 'Luck', desc: 'Higher chance for rare upgrades', baseIncr: 0.05 }
        ];

        // Rarity multipliers compressed to ~3x range (Common 1.0 -> Legendary 3.0)
        // Costs explicitly defined to match new power scale
        const rarities = [
            { name: 'common', multiplier: 1.0, color: '#ffffff', weight: 100, cost: 5 },
            { name: 'uncommon', multiplier: 1.5, color: '#1eff00', weight: 40, cost: 8 },
            { name: 'rare', multiplier: 2.0, color: '#0070dd', weight: 15, cost: 12 },
            { name: 'epic', multiplier: 2.5, color: '#a335ee', weight: 5, cost: 18 },
            { name: 'legendary', multiplier: 3.0, color: '#ff8000', weight: 1, cost: 25 }
        ];

        const stats = {};
        statDefinitions.forEach(def => {
            rarities.forEach(rarity => {
                const id = `${def.key}_${rarity.name}`;
                const increase = def.type === 'flat' ? Math.round(def.baseIncr * rarity.multiplier) : (def.baseIncr * rarity.multiplier);
                
                // Format display to show decimals if needed (e.g. 0.5%)
                let displayIncr;
                if (def.type === 'flat') {
                    displayIncr = `+${increase}`;
                } else {
                    const pct = increase * 100;
                    displayIncr = `+${pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(1)}%`;
                }

                stats[id] = {
                    id: id,
                    statKey: def.key,
                    name: `${rarity.name.toUpperCase()} ${def.name}`,
                    description: `${def.desc} (${displayIncr})`,
                    type: 'stat',
                    rarity: rarity.name,
                    rarityColor: rarity.color,
                    weight: rarity.weight,
                    cost: rarity.cost,
                    apply: (player) => {
                        player.stats[def.key] += increase;
                        if (def.key === 'maxHealth') player.currentHealth += increase;
                        return `${displayIncr} ${def.name}`;
                    }
                };
            });
        });

        // Ability pool (Weapons)
        // Provide explicit weight for abilities so weighted selection always has a numeric weight
        const weapons = {
            spinning_blades: {
                id: 'spinning_blades',
                name: 'Spinning Blades',
                description: 'Orbital blades that damage enemies',
                type: 'ability',
                rarity: 'rare',
                weight: 15,
                cost: 20,
                upgradeCost: 10,
                weaponClass: SpinningBlades,
                apply: (player) => this.applyWeapon(player, SpinningBlades, 'spinning_blades')
            },
            lightning_nova: {
                id: 'lightning_nova',
                name: 'Lightning Nova',
                description: 'Periodic area damage around you',
                type: 'ability',
                rarity: 'rare',
                weight: 15,
                cost: 25,
                upgradeCost: 12,
                weaponClass: LightningNova,
                apply: (player) => this.applyWeapon(player, LightningNova, 'lightning_nova')
            },
            ice_shard: {
                id: 'ice_shard',
                name: 'Ice Shard',
                description: 'Shoots piercing ice shards',
                type: 'ability',
                rarity: 'rare',
                weight: 15,
                cost: 15,
                upgradeCost: 8,
                weaponClass: IceShard,
                apply: (player) => this.applyWeapon(player, IceShard, 'ice_shard')
            },
            fireball: {
                id: 'fireball',
                name: 'Fireball',
                description: 'Hurl explosive fireballs',
                type: 'ability',
                rarity: 'rare',
                weight: 15,
                cost: 15,
                upgradeCost: 8,
                weaponClass: Fireball,
                apply: (player) => this.applyWeapon(player, Fireball, 'fireball')
            },
            whirlwind: {
                id: 'whirlwind',
                name: 'Whirlwind',
                description: 'Spinning area damage around you',
                type: 'ability',
                rarity: 'rare',
                weight: 15,
                cost: 18,
                upgradeCost: 9,
                weaponClass: Whirlwind,
                apply: (player) => this.applyWeapon(player, Whirlwind, 'whirlwind')
            },
            soul_bolt: {
                id: 'soul_bolt',
                name: 'Soul Bolt',
                description: 'Rapid homing projectiles',
                type: 'ability',
                rarity: 'rare',
                weight: 15,
                cost: 20,
                upgradeCost: 10,
                weaponClass: SoulBolt,
                apply: (player) => this.applyWeapon(player, SoulBolt, 'soul_bolt')
            },
            poison_cloud: {
                id: 'poison_cloud',
                name: 'Poison Cloud',
                description: 'Deploy toxic area denial',
                type: 'ability',
                rarity: 'rare',
                weight: 15,
                cost: 22,
                upgradeCost: 11,
                weaponClass: PoisonCloud,
                apply: (player) => this.applyWeapon(player, PoisonCloud, 'poison_cloud')
            },
            chain_lightning: {
                id: 'chain_lightning',
                name: 'Chain Lightning',
                description: 'Bolts that jump between enemies',
                type: 'ability',
                rarity: 'epic',
                weight: 8,
                cost: 30,
                upgradeCost: 15,
                weaponClass: ChainLightning,
                apply: (player) => this.applyWeapon(player, ChainLightning, 'chain_lightning')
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

    getRandomUpgrades(count = 3, isBossWave = false, player = null, headsAvailable = 0) {
        // Reset offeredCosts each time we generate a new set so prices shown to the player
        // are the authoritative answers GameManager should consult when charging.
        this.offeredCosts = {};

        const pool = Object.values(this.availableUpgrades);
        let filtered = isBossWave 
            ? pool.filter(u => u && u.type === 'ability')
            : pool.filter(u => u && u.type === 'stat');
        
        const selected = [];
        const used = new Set();

        const luck = player ? (player.stats.luck || 1.0) : 1.0;
        
        // Calculate actual costs for weapons based on whether player owns them
        // For standard (non-boss) upgrades we will set actualCost = 0 so they are free.
        let processedPool = filtered.map(u => {
            if (u.type === 'ability') {
                const existing = player ? player.getWeapon(u.id) : null;
                const actualCost = existing ? (u.upgradeCost || Math.ceil(u.cost * 0.5)) : u.cost;
                return { ...u, actualCost, isUpgrade: !!existing };
            }
            // STANDARD stat upgrades are free when offered (no head cost)
            return { ...u, actualCost: 0, isUpgrade: false };
        });

        // Ensure there are enough candidates to choose from.
        // If the filtered pool is too small (e.g., less than requested count), expand with other upgrades
        // to guarantee at least 'count' unique choices.
        if (processedPool.length < count) {
            // Take remaining items from the full pool that are not already included.
            const fallbackCandidates = pool
                .filter(u => u && !processedPool.some(p => p.id === u.id))
                .map(u => {
                    if (u.type === 'ability') {
                        const existing = player ? player.getWeapon(u.id) : null;
                        const actualCost = existing ? (u.upgradeCost || Math.ceil(u.cost * 0.5)) : u.cost;
                        return { ...u, actualCost, isUpgrade: !!existing };
                    }
                    return { ...u, actualCost: 0, isUpgrade: false };
                });
            processedPool = processedPool.concat(fallbackCandidates);
        }
        
        // Final safety: if still not enough (very unusual), allow duplicates by repeating pool entries
        if (processedPool.length === 0) {
            // As a last resort, convert availableUpgrades map into simple array of minimal entries
            processedPool = pool.map(u => ({ ...u, actualCost: (u.type === 'stat' ? 0 : (u.cost || 0)), isUpgrade: false }));
        }
        
        while (selected.length < count && selected.length < processedPool.length) {
            // Weighted selection for rarities (with safe defaults)
            let totalWeight = 0;
            const weightEntries = processedPool.map(u => {
                const baseWeight = (typeof u.weight === 'number') ? u.weight : 10;
                let w = baseWeight;

                const rarity = u.rarity || 'common';
                if (rarity === 'uncommon') w *= (1 + (luck - 1) * 0.5);
                if (rarity === 'rare') w *= (1 + (luck - 1) * 1.5);
                if (rarity === 'epic') w *= (1 + (luck - 1) * 3.0);
                if (rarity === 'legendary') w *= (1 + (luck - 1) * 6.0);

                totalWeight += w;
                return { item: u, cumulative: totalWeight };
            });

            // If totalWeight is zero for any reason, fallback to uniform random pick
            let upgrade = null;
            if (totalWeight <= 0 || weightEntries.length === 0) {
                // pick first unused or any
                const fallback = processedPool.find(u => u && !used.has(u.id));
                upgrade = fallback || processedPool[0];
            } else {
                const rnd = Math.random() * totalWeight;
                const found = weightEntries.find(entry => rnd <= entry.cumulative);
                upgrade = found ? found.item : null;
            }

            // If weighted selection failed, pick a random unused item as fallback
            if (!upgrade) {
                const remaining = processedPool.filter(u => u && !used.has(u.id));
                if (remaining.length === 0) break;
                upgrade = remaining[Math.floor(Math.random() * remaining.length)];
            }

            if (!used.has(upgrade.id)) {
                // Store the actual cost for this offered upgrade so GameManager can charge the exact amount shown
                this.offeredCosts[upgrade.id] = typeof upgrade.actualCost === 'number' ? upgrade.actualCost : (upgrade.cost || 0);
                selected.push(upgrade);
                used.add(upgrade.id);
            } else {
                // All remaining are duplicates; break to avoid infinite loop
                break;
            }
        }
        
        // If we exited loop without reaching desired count (rare), fill deterministically from processedPool
        if (selected.length < count) {
            for (const cand of processedPool) {
                if (selected.length >= count) break;
                if (!used.has(cand.id)) {
                    this.offeredCosts[cand.id] = typeof cand.actualCost === 'number' ? cand.actualCost : (cand.cost || 0);
                    selected.push(cand);
                    used.add(cand.id);
                }
            }
        }

        // Add Health Restoration Option
        const healthOption = this.generateHealthOption(luck);
        if (isBossWave) {
            // Give health restoration a cost in the shop based on rarity
            const costMap = { common: 5, uncommon: 10, rare: 15, epic: 20, legendary: 30 };
            healthOption.actualCost = costMap[healthOption.rarity] || 5;
        } else {
            healthOption.actualCost = 0;
        }
        this.offeredCosts[healthOption.id] = healthOption.actualCost;
        this.lastOfferedHealth = healthOption;
        selected.push(healthOption);

        return selected;
    }

    reapplyUpgrades(player) {
        const history = [...this.appliedUpgrades];
        this.appliedUpgrades = []; // Re-populate during re-application
        history.forEach(u => {
            this.applyUpgrade(player, u.id);
        });
    }

    generateHealthOption(luck = 1.0) {
        const rarities = [
            { name: 'common', multiplier: 20, color: '#ffffff', weight: 100 },
            { name: 'uncommon', multiplier: 25, color: '#1eff00', weight: 40 },
            { name: 'rare', multiplier: 30, color: '#0070dd', weight: 15 },
            { name: 'epic', multiplier: 40, color: '#a335ee', weight: 5 },
            { name: 'legendary', multiplier: 50, color: '#ff8000', weight: 1 }
        ];

        let totalWeight = 0;
        const weighted = rarities.map(r => {
            let w = r.weight;
            if (r.name === 'uncommon') w *= (1 + (luck - 1) * 0.5);
            if (r.name === 'rare') w *= (1 + (luck - 1) * 1.5);
            if (r.name === 'epic') w *= (1 + (luck - 1) * 3.0);
            if (r.name === 'legendary') w *= (1 + (luck - 1) * 6.0);
            totalWeight += w;
            return { r, cumulative: totalWeight };
        });

        const rnd = Math.random() * totalWeight;
        const rarity = (weighted.find(entry => rnd <= entry.cumulative) || weighted[0]).r;

        return {
            id: 'health_restore_choice',
            name: 'Restore Health',
            description: `Instantly restores ${rarity.multiplier}% of your max health.`,
            type: 'health',
            rarity: rarity.name,
            rarityColor: rarity.color,
            actualCost: 0,
            percent: rarity.multiplier / 100
        };
    }

    applyUpgrade(player, upgradeId) {
        // Handle health restoration as a special case
        if (upgradeId === 'health_restore_choice' && this.lastOfferedHealth) {
            const amount = player.stats.maxHealth * this.lastOfferedHealth.percent;
            player.heal(amount);
            this.appliedUpgrades.push({
                id: upgradeId,
                name: `Healed ${this.lastOfferedHealth.percent * 100}%`,
                wave: this.appliedUpgrades.length + 1
            });
            return `Healed ${Math.round(amount)} HP`;
        }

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