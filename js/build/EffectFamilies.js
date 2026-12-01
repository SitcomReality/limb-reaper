/**
 * EffectFamilies
 * Effects belong to three families. A slot that holds three effects of one
 * family can be offered that family's capstone.
 */
export const MAX_EFFECTS_PER_SLOT = 4;
export const CAPSTONE_THRESHOLD = 3;

export const FAMILIES = {
    pyre: {
        id: 'pyre',
        name: 'PYRE',
        color: '#FF7A2E',
        icon: '/img/icons/cloud_thunderstorm.png',
        blurb: 'Burn, blast, deny ground.'
    },
    storm: {
        id: 'storm',
        name: 'STORM',
        color: '#38D9FF',
        icon: '/img/icons/lightning_blue.png',
        blurb: 'Chain, arc, fill the screen.'
    },
    rend: {
        id: 'rend',
        name: 'REND',
        color: '#8CFF5A',
        icon: '/img/icons/sword.png',
        blurb: 'Pierce, wound, take more limbs.'
    }
};

/** Every offered effect belongs to exactly one family. */
export const EFFECT_FAMILY = {
    enable_aoe: 'pyre',
    enable_dot: 'pyre',
    trail: 'pyre',
    lingering_zone: 'pyre',
    chaining: 'storm',
    aura: 'storm',
    multi_projectile: 'storm',
    piercing: 'rend',
    execute: 'rend',
    lifesteal: 'rend',
    harvest: 'rend'
};

export function familyOf(effectId) {
    return EFFECT_FAMILY[effectId] || null;
}

export function familyMeta(effectId) {
    const id = typeof effectId === 'string' ? familyOf(effectId) : effectId;
    return FAMILIES[id] || null;
}

/**
 * weapon.effects stores flattened stat keys (aoeRadius, dotDamage, ...).
 * weapon.appliedEffects stores the card ids that produced them, which is what
 * builds, caps and reforge history are counted from.
 */
const STAT_KEY_TO_EFFECT = {
    targeting: 'targeting',
    aoeRadius: 'enable_aoe', aoeDamage: 'enable_aoe',
    dotDamage: 'enable_dot', dotDuration: 'enable_dot',
    zoneSize: 'lingering_zone', zoneDuration: 'lingering_zone',
    chains: 'chaining',
    piercing: 'piercing',
    count: 'multi_projectile',
    trail: 'trail',
    aura: 'aura',
    lifesteal: 'lifesteal',
    execute: 'execute',
    harvest: 'harvest'
};

export function appliedEffectIds(weapon) {
    if (!weapon) return [];
    if (weapon.appliedEffects && Object.keys(weapon.appliedEffects).length) {
        return Object.keys(weapon.appliedEffects);
    }
    // Legacy saves: infer cards from the flattened stat keys.
    const ids = new Set();
    for (const key of Object.keys(weapon.effects || {})) {
        const id = STAT_KEY_TO_EFFECT[key];
        if (id) ids.add(id);
    }
    return [...ids];
}

export function familyCounts(weapon) {
    const counts = { pyre: 0, storm: 0, rend: 0 };
    for (const id of appliedEffectIds(weapon)) {
        const family = familyOf(id);
        if (family) counts[family] += 1;
    }
    return counts;
}

export function dominantFamily(weapon) {
    const counts = familyCounts(weapon);
    let best = null;
    for (const [family, count] of Object.entries(counts)) {
        if (count >= CAPSTONE_THRESHOLD && (!best || count > best.count)) {
            best = { family, count };
        }
    }
    return best;
}

export function isCapstoneEligible(weapon) {
    return !!weapon && !weapon.capstone && !!dominantFamily(weapon);
}

export function effectCount(weapon) {
    return appliedEffectIds(weapon).length;
}
