export const STAT_FORMATTERS = {
    maxHealth: (v) => Math.floor(v),
    damageMult: (v) => `${(v * 100).toFixed(0)}%`,
    luck: (v) => `${(v * 100).toFixed(0)}%`,
    moveSpeed: (v) => v.toFixed(1),
    attackSpeed: (v) => `${(v * 100).toFixed(0)}%`,
    dodge: (v) => `${(v * 100).toFixed(0)}%`,
    range: (v) => `${(v * 100).toFixed(0)}%`,
    critChance: (v) => `${(v * 100).toFixed(0)}%`,
    critDamage: (v) => `${(v * 100).toFixed(0)}%`,
    aoeRadius: (v) => `${(v * 100).toFixed(0)}%`,
    aoeDamage: (v) => `${(v * 100).toFixed(0)}%`,
    dotDamage: (v) => `${(v * 100).toFixed(0)}%`,
    dotDuration: (v) => `${(v * 100).toFixed(0)}%`,
    knockback: (v) => `${(v * 100).toFixed(0)}%`,
    pickupRadius: (v) => v.toFixed(1)
};

export const STAT_ICONS = {
    maxHealth: '/img/icons/heart.png',
    damageMult: '/img/icons/bicep.png',
    luck: '/img/icons/clover.png',
    moveSpeed: '/img/icons/skip.png',
    attackSpeed: '/img/icons/lightning_blue.png',
    dodge: '/img/icons/shield.png',
    range: '/img/icons/magnifying_glass.png',
    critChance: '/img/icons/target_red.png',
    critDamage: '/img/icons/target_gold.png',
    aoeRadius: '/img/icons/cloud.png',
    aoeDamage: '/img/icons/cloud_thunderstorm.png',
    dotDamage: '/img/icons/clock_gold.png',
    dotDuration: '/img/icons/clock_red.png',
    knockback: '/img/icons/hammer.png',
    pickupRadius: '/img/icons/magnet.png'
};

export const PERCENTAGE_STATS = [
    'damageMult', 'luck', 'attackSpeed', 'dodge', 'range',
    'critChance', 'critDamage', 'aoeRadius', 'aoeDamage',
    'dotDamage', 'dotDuration', 'knockback'
];