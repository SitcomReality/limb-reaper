import { img } from '../../utils/AssetManager.js';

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
    piercing: (v) => v,
    aoeRadius: (v) => `${(v * 100).toFixed(0)}%`,
    aoeDamage: (v) => `${(v * 100).toFixed(0)}%`,
    dotDamage: (v) => `${(v * 100).toFixed(0)}%`,
    dotDuration: (v) => `${(v * 100).toFixed(0)}%`,
    vampirism: (v) => `${(v * 100).toFixed(0)}%`,
    knockback: (v) => `${(v * 100).toFixed(0)}%`,
    pickupRadius: (v) => v.toFixed(1)
};

export const STAT_ICONS = {
    maxHealth: img('/img/icons/heart.png'),
    damageMult: img('/img/icons/bicep.png'),
    luck: img('/img/icons/clover.png'),
    moveSpeed: img('/img/icons/skip.png'),
    attackSpeed: img('/img/icons/lightning_blue.png'),
    dodge: img('/img/icons/shield.png'),
    range: img('/img/icons/magnifying_glass.png'),
    critChance: img('/img/icons/target_red.png'),
    critDamage: img('/img/icons/target_gold.png'),
    piercing: img('/img/icons/sword.png'),
    aoeRadius: img('/img/icons/cloud.png'),
    aoeDamage: img('/img/icons/cloud_thunderstorm.png'),
    dotDamage: img('/img/icons/clock_gold.png'),
    dotDuration: img('/img/icons/clock_red.png'),
    vampirism: img('/img/icons/heart_broken.png'),
    knockback: img('/img/icons/hammer.png'),
    pickupRadius: img('/img/icons/magnet.png')
};

export const PERCENTAGE_STATS = [
    'damageMult', 'luck', 'attackSpeed', 'dodge', 'range',
    'critChance', 'critDamage', 'aoeRadius', 'aoeDamage',
    'dotDamage', 'dotDuration', 'knockback'
];