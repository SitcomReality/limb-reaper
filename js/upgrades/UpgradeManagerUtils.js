import { STAT_DEFINITIONS, RARITIES, WEAPON_UPGRADES } from './UpgradeData.js';

export function initializeUpgradePool(applyWeaponFn) {
    const PERCENTAGE_STATS = [
        'damageMult', 'luck', 'attackSpeed', 'dodge', 'range',
        'critChance', 'critDamage', 'aoeRadius', 'aoeDamage',
        'dotDamage', 'dotDuration', 'vampirism', 'knockback'
    ];

    const stats = {};
    STAT_DEFINITIONS.forEach(def => {
        RARITIES.forEach(rarity => {
            const id = `${def.key}_${rarity.name}`;
            const isFlat = def.type === 'flat' || !PERCENTAGE_STATS.includes(def.key);
            const increase = isFlat ? Math.round(def.baseIncr * rarity.multiplier) : (def.baseIncr * rarity.multiplier);
            
            let displayIncr;
            if (isFlat) {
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
                amount: increase,
                apply: (player) => {
                    player.stats[def.key] += increase;
                    if (def.key === 'maxHealth') player.currentHealth += increase;
                    return `${displayIncr} ${def.name}`;
                }
            };
        });
    });

    const weapons = {};
    Object.keys(WEAPON_UPGRADES).forEach(key => {
        const u = WEAPON_UPGRADES[key];
        weapons[key] = {
            ...u,
            apply: (player, targetSlot = -1) => applyWeaponFn(player, u.weaponClass, u.id, targetSlot)
        };
    });

    return { ...stats, ...weapons };
}