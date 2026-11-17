import { img } from '../../utils/AssetManager.js';

// Coerce missing/NaN stats to a sane number so the HUD never renders "NaN"/"undefined".
const num = (v, fallback = 0) => (typeof v === 'number' && Number.isFinite(v)) ? v : fallback;

export const STAT_FORMATTERS = {
    maxHealth: (v) => Math.floor(num(v)),
    damageMult: (v) => `${(num(v) * 100).toFixed(0)}%`,
    luck: (v) => `${(num(v) * 100).toFixed(0)}%`,
    moveSpeed: (v) => num(v).toFixed(1),
    attackSpeed: (v) => `${(num(v) * 100).toFixed(0)}%`,
    dodge: (v) => `${(num(v) * 100).toFixed(0)}%`,
    range: (v) => `${(num(v) * 100).toFixed(0)}%`,
    critChance: (v) => `${(num(v) * 100).toFixed(0)}%`,
    critDamage: (v) => `${(num(v) * 100).toFixed(0)}%`,
    piercing: (v) => num(v),
    aoeRadius: (v) => `${(num(v) * 100).toFixed(0)}%`,
    aoeDamage: (v) => `${(num(v) * 100).toFixed(0)}%`,
    dotDamage: (v) => `${(num(v) * 100).toFixed(0)}%`,
    dotDuration: (v) => `${(num(v) * 100).toFixed(0)}%`,
    vampirism: (v) => `${(num(v) * 100).toFixed(0)}%`,
    knockback: (v) => `${(num(v) * 100).toFixed(0)}%`,
    pickupRadius: (v) => num(v, 2).toFixed(1)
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