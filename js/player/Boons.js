import { CHARACTER_TYPES } from './CharacterConfigs.js';
import { WEAPON_EFFECTS } from '../upgrades/UpgradeData.js';

/**
 * Run-start boons: archetype identity in one pick.
 * The meta layer gates *variety*, never power: a fresh save has four boons,
 * teeth unlock the rest.
 */
const SIGNATURE = {
    slaughterer: { effectId: 'enable_aoe', effectSlot: 0 },
    inferno_witch: { effectId: 'enable_dot', effectSlot: 1 },
    frost_reaper: { effectId: 'piercing', effectSlot: 0 },
    berserker: { effectId: 'enable_aoe', effectSlot: 0 },
    necromancer: { effectId: 'multi_projectile', effectSlot: 1 },
    base_character: { effectId: null, effectSlot: -1 },
    gleaner: { effectId: 'harvest', effectSlot: 1 },
    lampwright: { effectId: 'chaining', effectSlot: 1 },
    ossuary_bride: { effectId: 'lifesteal', effectSlot: 0 }
};

const UNLOCK_COST = {
    base_character: 0,
    slaughterer: 0,
    inferno_witch: 0,
    frost_reaper: 0,
    berserker: 20,
    necromancer: 20
};

/** Boons composed directly here (the old character configs stay untouched). */
const EXTRA_BOONS = {
    gleaner: {
        name: 'The Gleaner',
        description: 'A wide net and a light step. Less damage, far more harvest.',
        shortDesc: 'Harvest • Magnetism • Speed',
        bestStats: ['pickupRadius', 'moveSpeed', 'damageMult'],
        stats: { maxHealth: 90, moveSpeed: 4.4, pickupRadius: 4.0, damageMult: 0.9 },
        unlockCost: 15
    },
    lampwright: {
        name: 'The Lampwright',
        description: 'Keeps the light moving. Faster hands, longer reach.',
        shortDesc: 'Attack Speed • Range • Storm',
        bestStats: ['attackSpeed', 'range', 'maxHealth'],
        stats: { maxHealth: 80, attackSpeed: 1.15, range: 1.15, moveSpeed: 4.1 },
        unlockCost: 25
    },
    ossuary_bride: {
        name: 'The Ossuary Bride',
        description: 'Married to the dark. Steals life back from everything she cuts.',
        shortDesc: 'Lifesteal • Health • Damage',
        bestStats: ['vampirism', 'maxHealth', 'damageMult'],
        stats: { maxHealth: 130, vampirism: 0.06, damageMult: 1.1, moveSpeed: 3.8 },
        unlockCost: 30
    }
};

export function buildBoons() {
    const boons = Object.entries(CHARACTER_TYPES).map(([key, cfg]) => ({
        key,
        name: cfg.name,
        shortDesc: cfg.shortDesc,
        description: cfg.description,
        stats: cfg.stats,
        bestStats: cfg.bestStats || [],
        effectId: SIGNATURE[key]?.effectId || null,
        effectSlot: SIGNATURE[key]?.effectSlot ?? 0,
        unlockCost: UNLOCK_COST[key] ?? 0
    }));

    Object.entries(EXTRA_BOONS).forEach(([key, cfg]) => {
        boons.push({
            key,
            ...cfg,
            effectId: SIGNATURE[key]?.effectId || null,
            effectSlot: SIGNATURE[key]?.effectSlot ?? 0
        });
    });

    return boons;
}

export function availableBoons(meta = null) {
    return buildBoons().filter(boon => {
        if (boon.unlockCost === 0) return true;
        return !!meta?.hasUnlock('boons', boon.key);
    });
}

export function pickBoons(count = 3, meta = null) {
    const all = availableBoons(meta);
    for (let i = all.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [all[i], all[j]] = [all[j], all[i]];
    }
    return all.slice(0, count);
}

export function applyBoon(player, boon) {
    Object.assign(player.stats, boon.stats);
    player.currentHealth = player.stats.maxHealth;
    if (boon.effectId && WEAPON_EFFECTS[boon.effectId]) {
        player.addWeaponEffect(boon.effectId, boon.effectSlot);
    }
    return boon;
}

export { UNLOCK_COST as BOON_UNLOCK_COST };
