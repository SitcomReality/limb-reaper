import { CHARACTER_TYPES } from './CharacterConfigs.js';
import { WEAPON_EFFECTS } from '../upgrades/UpgradeData.js';

/**
 * Run-start boons: archetype identity in one 10-second pick, built from
 * the old character configs (design doc step 4). Each boon overrides the
 * listed base stats and grants one signature weapon effect.
 */
const SIGNATURE = {
    slaughterer: { effectId: 'enable_aoe', effectSlot: 0 },
    inferno_witch: { effectId: 'enable_dot', effectSlot: 1 },
    frost_reaper: { effectId: 'piercing', effectSlot: 0 },
    berserker: { effectId: 'enable_aoe', effectSlot: 0 },
    necromancer: { effectId: 'multi_projectile', effectSlot: 1 },
    base_character: { effectId: null, effectSlot: -1 }
};

export function buildBoons() {
    return Object.entries(CHARACTER_TYPES).map(([key, cfg]) => ({
        key,
        name: cfg.name,
        shortDesc: cfg.shortDesc,
        description: cfg.description,
        stats: cfg.stats,
        bestStats: cfg.bestStats || [],
        effectId: SIGNATURE[key]?.effectId || null,
        effectSlot: SIGNATURE[key]?.effectSlot ?? 0
    }));
}

export function pickBoons(count = 3) {
    const all = buildBoons();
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
