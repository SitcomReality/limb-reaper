/**
 * Relics — what the bosses leave behind.
 * One pick after each main boss. Relics are run-long and never carry over
 * between runs; the Ossuary only unlocks more relics into the pool.
 */
export const RELICS = {
    second_heart: {
        id: 'second_heart',
        name: 'Second Heart',
        description: 'Revive once at 60% health.',
        icon: '/img/icons/heart.png',
        color: '#FF5555',
        unlockCost: 0
    },
    meat_hook: {
        id: 'meat_hook',
        name: 'Meat Hook',
        description: '+50% pickup radius. Loose parts drift toward you.',
        icon: '/img/icons/magnet.png',
        color: '#FFD75E',
        unlockCost: 0
    },
    grave_bloom: {
        id: 'grave_bloom',
        name: 'Grave Bloom',
        description: 'Every 10th kill heals 12.',
        icon: '/img/icons/heart.png',
        color: '#B7FF8C',
        unlockCost: 0
    },
    thorn_rosary: {
        id: 'thorn_rosary',
        name: 'Thorn Rosary',
        description: 'Reflect 120% of damage taken at the attacker.',
        icon: '/img/icons/shield.png',
        color: '#FF9A6A',
        unlockCost: 0
    },
    widows_bell: {
        id: 'widows_bell',
        name: "Widow's Bell",
        description: 'Heads are worth double meat and heal 3.',
        icon: '/img/icons/ui/skull_cream.png',
        color: '#E8D9B0',
        unlockCost: 0
    },
    bone_dice: {
        id: 'bone_dice',
        name: 'Bone Dice',
        description: 'The first reroll each forge is free.',
        icon: '/img/icons/ui/medal_silver.png',
        color: '#CFCFCF',
        unlockCost: 0
    },
    butchers_due: {
        id: 'butchers_due',
        name: "Butcher's Due",
        description: '+40% meat, but −15% max health.',
        icon: '/img/icons/ui/meatchunk.png',
        color: '#FF7A2E',
        unlockCost: 25
    },
    long_thirst: {
        id: 'long_thirst',
        name: 'Long Thirst',
        description: '+5% lifesteal and +1 health per kill.',
        icon: '/img/icons/heart_broken.png',
        color: '#FF0099',
        unlockCost: 25
    },
    carrion_burst: {
        id: 'carrion_burst',
        name: 'Carrion Burst',
        description: '25% of kills burst for 60 damage around them.',
        icon: '/img/icons/cloud_thunderstorm.png',
        color: '#B06BFF',
        unlockCost: 30
    },
    lamp_of_vigil: {
        id: 'lamp_of_vigil',
        name: 'Lamp of the Vigil',
        description: '+30% glow and +10% pickup radius.',
        icon: '/img/icons/ui/star_gold.png',
        color: '#FFE9A8',
        unlockCost: 30
    }
};

export function relicById(id) {
    return RELICS[id] || null;
}

export function defaultRelicIds() {
    return Object.values(RELICS).filter(relic => relic.unlockCost === 0).map(relic => relic.id);
}
