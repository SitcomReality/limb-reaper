import { initializeUpgradePool } from './upgrades/UpgradeManagerUtils.js';
import { WEAPON_EFFECTS } from './upgrades/UpgradeData.js';

export class UpgradeManager {
    constructor() {
        this.availableUpgrades = initializeUpgradePool(this.applyWeapon.bind(this));
        this.appliedUpgrades = [];
        // temporary map of last-offered upgrade actual costs (keyed by upgrade id)
        // populated by getRandomUpgrades so caller/UI and GameManager can use the exact price shown
        this.offeredCosts = {};
        this.lastOfferedHealth = null;
    }

    // removed initializeUpgrades() {}

    applyWeapon(player, WeaponClass, id, targetSlot = -1) {
        const existing = (player.weapon && player.weapon.id === id) ? player.weapon : null;
        if (existing) {
            return existing.upgrade();
        } else {
            player.weapon = new WeaponClass(player, player.scene);
            player.weapon.id = id; // Ensure instance has ID for future upgrade checks
            return 'Equipped New Weapon!';
        }
    }

    getRandomUpgrades(count = 3, isForge = false, player = null, meatAvailable = 0, waveNumber = 1) {
        // Reset offeredCosts each time we generate a new set so prices shown to the player
        // are the authoritative answers GameManager should consult when charging.
        this.offeredCosts = {};

        // Forge offers: weapon upgrades, effects, and stats
        const pool = [];
        
        // Add weapon level upgrade if player has weapon
        if (player && player.weapon) {
            pool.push({
                id: 'weapon_upgrade',
                name: `Upgrade ${player.weapon.name}`,
                description: `Level ${player.weapon.level} → ${player.weapon.level + 1}`,
                type: 'weapon_upgrade',
                rarity: 'rare',
                actualCost: 80 + (waveNumber * 15) + (player.weapon.level * 25),
                isUpgrade: true
            });
        }
        
        // Add weapon effects
        Object.values(WEAPON_EFFECTS).forEach(effect => {
            if (!player || !player.weaponEffects || !player.weaponEffects.includes(effect.id)) {
                pool.push({
                    ...effect,
                    type: 'weapon_effect',
                    actualCost: effect.cost + (waveNumber * 10)
                });
            }
        });
        
        // Add stat upgrades
        const statUpgrades = Object.values(this.availableUpgrades).filter(u => u && u.type === 'stat');
        pool.push(...statUpgrades);
        
        let filtered = pool;
        
        const selected = [];
        const used = new Set();

        const luck = player ? (player.stats.luck || 1.0) : 1.0;
        
        // Calculate actual costs for weapons based on whether player owns them.
        // Costs now scale significantly with the current wave number.
        const costMultiplier = 1 + (waveNumber * 0.2);

        let processedPool = filtered.map(u => {
            if (u.type === 'ability') {
                const existing = (player && player.weapon && player.weapon.id === u.id) ? player.weapon : null;
                let baseActual = existing ? (u.upgradeCost || Math.ceil(u.cost * 0.5)) : u.cost;
                const actualCost = Math.floor(baseActual * costMultiplier);
                const currentLevel = existing ? existing.level : 0;
                return { ...u, actualCost, isUpgrade: !!existing, currentLevel };
            }
            
            // Preserve already calculated costs (e.g. for weapon_upgrade or weapon_effect)
            if (u.actualCost !== undefined) return { ...u, isUpgrade: u.isUpgrade || false };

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
                        const existing = (player && player.weapon && player.weapon.id === u.id) ? player.weapon : null;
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

        // Always add health option to forge
        const healthOption = this.generateHealthOption(luck);
        const healthCost = Math.floor(25 + (waveNumber * 8));
        healthOption.actualCost = healthCost;
        
        this.offeredCosts[healthOption.id] = healthOption.actualCost;
        this.lastOfferedHealth = healthOption;
        selected.push(healthOption);

        return selected;
    }

    reapplyUpgrades(player) {
        const history = [...this.appliedUpgrades];
        this.appliedUpgrades = []; // Re-populate during re-application
        history.forEach(u => {
            this.applyUpgrade(player, u.id, null, u.targetSlot);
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

    applyUpgrade(player, upgradeId, upgradeObject = null) {
        // Weapon upgrade
        if (upgradeId === 'weapon_upgrade') {
            const result = player.upgradeWeapon();
            this.appliedUpgrades.push({
                id: upgradeId,
                name: result || 'Weapon Upgraded',
                wave: this.appliedUpgrades.length + 1
            });
            return result;
        }
        
        // Weapon effect
        const effect = WEAPON_EFFECTS[upgradeId];
        if (effect) {
            player.addWeaponEffect(upgradeId);
            this.appliedUpgrades.push({
                id: upgradeId,
                name: `Added ${effect.name}`,
                wave: this.appliedUpgrades.length + 1
            });
            return `Added ${effect.name} to weapon`;
        }
        
        // Health restoration
        if (upgradeId === 'health_restore_choice') {
            // Use passed object if available (from save/current offers), fallback to lastOffered (legacy/memory)
            const healthData = upgradeObject || this.lastOfferedHealth;
            if (healthData) {
                const amount = player.stats.maxHealth * healthData.percent;
                player.heal(amount);
                this.appliedUpgrades.push({
                    id: upgradeId,
                    name: `Healed ${healthData.percent * 100}%`,
                    wave: this.appliedUpgrades.length + 1
                });
                return `Healed ${Math.round(amount)} HP`;
            }
            return null;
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