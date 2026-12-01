import { initializeUpgradePool } from './upgrades/UpgradeManagerUtils.js';
import { WEAPON_EFFECTS, TEMPER_CARDS } from './upgrades/UpgradeData.js';
import { familyOf, familyCounts, dominantFamily, isCapstoneEligible } from './build/EffectFamilies.js';
import { CAPSTONES, capstoneOffer } from './build/Capstones.js';

/**
 * UpgradeManager
 * Owns the forge's offer generation and the replayable record of what the
 * player has taken. Prices, families and capstones live here; the screen only
 * renders what it is given.
 */
export class UpgradeManager {
    constructor() {
        // Legacy stat pool is kept only so old saves can still replay their
        // applied upgrades. New offers use tempers instead.
        this.availableUpgrades = initializeUpgradePool(this.applyWeapon.bind(this));
        this.appliedUpgrades = [];
        this.offeredCosts = {};
        this.lastOfferedHealth = null;
    }

    applyWeapon() {
        return null;
    }

    getRandomUpgrades(count = 3, isForge = false, player = null, meatAvailable = 0, waveNumber = 1) {
        this.offeredCosts = {};
        const offers = [];

        if (!isForge) return offers;

        // 1. Two signature effects, weighted toward what the run is becoming.
        const effectCost = Math.floor(30 + 8 * waveNumber);
        const effects = this.getRandomWeaponEffects(2, player, waveNumber);
        effects.forEach(effect => {
            effect.actualCost = effectCost;
            effect.type = 'weapon_effect';
            this.offeredCosts[effect.id] = effectCost;
            offers.push(effect);
        });

        // 2. The capstone, if a slot has earned one.
        const capstone = this.pickCapstoneOffer(player, waveNumber);
        if (capstone) {
            this.offeredCosts[capstone.id] = capstone.actualCost;
            offers.push(capstone);
        }

        // 3. Two temper stat cards.
        const temperCost = Math.floor(20 + 5 * waveNumber);
        this.pickTempers(2).forEach(temper => {
            temper.actualCost = temperCost;
            this.offeredCosts[temper.id] = temperCost;
            offers.push({ ...temper });
        });

        // 4. Always a heal.
        const healthOption = this.generateHealthOption();
        healthOption.actualCost = Math.floor(16 + 4 * waveNumber);
        this.offeredCosts[healthOption.id] = healthOption.actualCost;
        this.lastOfferedHealth = healthOption;
        offers.push(healthOption);

        return offers;
    }

    /** Effects, weighted by how much of each family the player already owns. */
    getRandomWeaponEffects(count = 2, player = null, waveNumber = 1) {
        const pool = Object.values(WEAPON_EFFECTS).filter(effect => familyOf(effect.id));

        const owned = { pyre: 0, storm: 0, rend: 0 };
        if (player && Array.isArray(player.weapons)) {
            player.weapons.forEach(weapon => {
                const counts = familyCounts(weapon);
                owned.pyre += counts.pyre;
                owned.storm += counts.storm;
                owned.rend += counts.rend;
            });
        }

        const selected = [];
        const used = new Set();

        while (selected.length < count && selected.length < pool.length) {
            const candidates = pool.filter(effect => !used.has(effect.id));
            if (!candidates.length) break;

            let total = 0;
            const weighted = candidates.map(effect => {
                const family = familyOf(effect.id);
                // Committing to a family makes that family show up more often,
                // so a build can actually be completed before the run ends.
                const weight = 1 + (owned[family] || 0) * 0.9;
                total += weight;
                return { effect, cumulative: total };
            });

            const roll = Math.random() * total;
            const hit = weighted.find(entry => roll <= entry.cumulative) || weighted[0];
            const chosen = hit.effect;
            used.add(chosen.id);
            selected.push({
                ...chosen,
                type: 'weapon_effect',
                family: familyOf(chosen.id),
                actualCost: 0
            });
        }

        return selected;
    }

    pickTempers(count = 2) {
        const all = Object.values(TEMPER_CARDS);
        for (let i = all.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [all[i], all[j]] = [all[j], all[i]];
        }
        return all.slice(0, count);
    }

    pickCapstoneOffer(player, waveNumber) {
        if (!player || !Array.isArray(player.weapons)) return null;

        const eligible = [];
        player.weapons.forEach((weapon, slotIndex) => {
            if (isCapstoneEligible(weapon)) {
                eligible.push({ slotIndex, family: dominantFamily(weapon).family });
            }
        });
        if (!eligible.length) return null;

        const pick = eligible[Math.floor(Math.random() * eligible.length)];
        return capstoneOffer(pick.family, waveNumber);
    }

    generateHealthOption() {
        return {
            id: 'health_restore_choice',
            name: 'Patch Up',
            description: 'Heal 40% of your max health.',
            type: 'health',
            rarity: 'common',
            actualCost: 0,
            percent: 0.4
        };
    }

    reapplyUpgrades(player) {
        const history = [...this.appliedUpgrades];
        this.appliedUpgrades = [];
        history.forEach(entry => {
            // Stats are already stored on the player and restored from the
            // save. Only slot-bound effects need rebuilding, otherwise
            // CONTINUE would double every temper and heal.
            if (entry.consumable) return;
            const isEffect = !!WEAPON_EFFECTS[entry.id];
            const isCapstone = entry.id.startsWith('capstone_');
            if (!isEffect && !isCapstone) return;
            this.applyUpgrade(player, entry.id, entry, entry.slotIndex !== undefined ? entry.slotIndex : -1);
        });
    }

    applyUpgrade(player, upgradeId, upgradeObject = null, slotIndex = -1) {
        // Capstone
        if (upgradeId.startsWith('capstone_')) {
            const family = upgradeObject?.family || upgradeId.replace('capstone_', '');
            const capstone = CAPSTONES[family];
            if (!capstone || slotIndex < 0) return null;
            if (!player.applyCapstone(slotIndex, family)) return null;

            this.appliedUpgrades.push({
                id: upgradeId,
                type: 'capstone',
                family,
                slotIndex,
                name: `${capstone.name} (Slot ${slotIndex + 1})`,
                wave: this.appliedUpgrades.length + 1
            });
            return `Capstone: ${capstone.name}`;
        }

        // Weapon effect
        const effect = WEAPON_EFFECTS[upgradeId];
        if (effect) {
            if (slotIndex < 0) return null;
            if (!player.addWeaponEffect(upgradeId, slotIndex)) return null;

            this.appliedUpgrades.push({
                id: upgradeId,
                type: 'weapon_effect',
                slotIndex,
                name: `${effect.name} (Slot ${slotIndex + 1})`,
                wave: this.appliedUpgrades.length + 1
            });
            return `Added ${effect.name} to Slot ${slotIndex + 1}`;
        }

        // Temper
        const temper = TEMPER_CARDS[upgradeId];
        if (temper) {
            temper.apply(player);
            this.appliedUpgrades.push({
                id: upgradeId,
                type: 'temper',
                name: temper.name,
                wave: this.appliedUpgrades.length + 1
            });
            return temper.name;
        }

        // Health (consumable, never replayed)
        if (upgradeId === 'health_restore_choice') {
            const healthData = upgradeObject || this.lastOfferedHealth;
            if (!healthData) return null;
            const amount = player.stats.maxHealth * healthData.percent;
            player.heal(amount);
            this.appliedUpgrades.push({
                id: upgradeId,
                type: 'health',
                consumable: true,
                name: `Healed ${Math.round(healthData.percent * 100)}%`,
                wave: this.appliedUpgrades.length + 1
            });
            return `Healed ${Math.round(amount)} HP`;
        }

        // Legacy stat card from a v1/v2 save
        const upgrade = this.availableUpgrades[upgradeId];
        if (!upgrade) return null;
        const result = upgrade.apply(player);
        this.appliedUpgrades.push({
            id: upgradeId,
            type: 'stat',
            name: upgrade.name,
            wave: this.appliedUpgrades.length + 1
        });
        return result;
    }

    getAppliedUpgrades() {
        return [...this.appliedUpgrades];
    }
}
