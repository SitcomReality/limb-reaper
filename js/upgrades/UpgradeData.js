export const WEAPON_EFFECTS = {
    targeting: {
        id: 'targeting',
        name: 'Auto-Targeting',
        description: 'Projectiles track nearest enemy',
        rarity: 'uncommon',
        apply: (weapon) => {
            if (!weapon.effects) weapon.effects = {};
            weapon.effects.targeting = true;
        }
    },
    enable_aoe: {
        id: 'enable_aoe',
        name: 'Enable AoE',
        description: 'Projectiles explode on impact',
        rarity: 'uncommon',
        apply: (weapon) => {
            if (!weapon.effects) weapon.effects = {};
            if (!weapon.effects.aoeRadius) weapon.effects.aoeRadius = 2.0;
            else weapon.effects.aoeRadius += 0.5;
            if (!weapon.effects.aoeDamage) weapon.effects.aoeDamage = 0.5;
            else weapon.effects.aoeDamage += 0.2;
        }
    },
    enable_dot: {
        id: 'enable_dot',
        name: 'Enable DoT',
        description: 'Attacks apply damage over time',
        rarity: 'uncommon',
        apply: (weapon) => {
            if (!weapon.effects) weapon.effects = {};
            if (!weapon.effects.dotDamage) weapon.effects.dotDamage = 3;
            else weapon.effects.dotDamage += 2;
            if (!weapon.effects.dotDuration) weapon.effects.dotDuration = 2.0;
            else weapon.effects.dotDuration += 0.5;
        }
    },
    lingering_zone: {
        id: 'lingering_zone',
        name: 'Lingering Zone',
        description: 'Creates damage zones on impact',
        rarity: 'rare',
        apply: (weapon) => {
            if (!weapon.effects) weapon.effects = {};
            if (!weapon.effects.zoneSize) weapon.effects.zoneSize = 1.5;
            else weapon.effects.zoneSize += 0.5;
            if (!weapon.effects.zoneDuration) weapon.effects.zoneDuration = 2.0;
            else weapon.effects.zoneDuration += 0.5;
        }
    },
    chaining: {
        id: 'chaining',
        name: 'Chain Lightning',
        description: 'Hits jump to nearby enemies',
        rarity: 'rare',
        apply: (weapon) => {
            if (!weapon.effects) weapon.effects = {};
            if (!weapon.effects.chains) weapon.effects.chains = 2;
            else weapon.effects.chains += 1;
        }
    },
    piercing: {
        id: 'piercing',
        name: 'Piercing',
        description: 'Projectiles pass through enemies',
        rarity: 'common',
        apply: (weapon) => {
            if (!weapon.effects) weapon.effects = {};
            if (!weapon.effects.piercing) weapon.effects.piercing = 1;
            else weapon.effects.piercing += 1;
        }
    },
    multi_projectile: {
        id: 'multi_projectile',
        name: 'Multi-Shot',
        description: 'Fire additional projectiles',
        rarity: 'uncommon',
        apply: (weapon) => {
            if (!weapon.effects) weapon.effects = {};
            if (!weapon.effects.count) weapon.effects.count = 1;
            else weapon.effects.count += 1;
        }
    },
    trail: {
        id: 'trail',
        name: 'Blazing Trail',
        description: 'Leaves damaging zones along flight path',
        rarity: 'rare',
        apply: (weapon) => {
            if (!weapon.effects) weapon.effects = {};
            if (!weapon.effects.trail) weapon.effects.trail = { interval: 0.15, damage: 0.3, size: 1.0, duration: 0.8 };
            else {
                weapon.effects.trail.damage += 0.2;
                weapon.effects.trail.duration += 0.3;
            }
        }
    },
    aura: {
        id: 'aura',
        name: 'Damaging Aura',
        description: 'Projectile damages nearby enemies',
        rarity: 'rare',
        apply: (weapon) => {
            if (!weapon.effects) weapon.effects = {};
            if (!weapon.effects.aura) weapon.effects.aura = { radius: 1.5, damage: 0.4 };
            else {
                weapon.effects.aura.radius += 0.3;
                weapon.effects.aura.damage += 0.2;
            }
        }
    },
    lifesteal: {
        id: 'lifesteal',
        name: 'Life Drain',
        description: 'Heal from damage dealt',
        rarity: 'rare',
        apply: (weapon) => {
            if (!weapon.effects) weapon.effects = {};
            if (!weapon.effects.lifesteal) weapon.effects.lifesteal = 0.05;
            else weapon.effects.lifesteal += 0.03;
        }
    }
};

export const RARITIES = [
    { name: 'common', multiplier: 1.0, color: '#FFFFFF', weight: 100, cost: 15 },
    { name: 'uncommon', multiplier: 1.5, color: '#33FF00', weight: 40, cost: 25 },
    { name: 'rare', multiplier: 2.0, color: '#00E5FF', weight: 15, cost: 40 },
    { name: 'epic', multiplier: 2.5, color: '#FF00FF', weight: 5, cost: 60 },
    { name: 'legendary', multiplier: 3.0, color: '#FFD700', weight: 1, cost: 90 }
];

export const STAT_DEFINITIONS = [
    { key: 'maxHealth', name: 'Max Health', desc: 'Increase maximum health', baseIncr: 8, type: 'flat' },
    { key: 'damageMult', name: 'Global Damage', desc: 'Increase damage multiplier', baseIncr: 0.035 },
    { key: 'moveSpeed', name: 'Move Speed', desc: 'Move faster across the arena', baseIncr: 0.05, type: 'flat' },
    { key: 'attackSpeed', name: 'Attack Speed', desc: 'Attack more frequently', baseIncr: 0.03 },
    { key: 'dodge', name: 'Dodge Chance', desc: 'Chance to avoid incoming damage', baseIncr: 0.015 },
    { key: 'range', name: 'Range Modifier', desc: 'Increase effective weapon range', baseIncr: 0.04 },
    { key: 'critChance', name: 'Crit Chance', desc: 'Increase chance for critical hits', baseIncr: 0.015 },
    { key: 'critDamage', name: 'Crit Damage', desc: 'Increase critical hit damage multiplier', baseIncr: 0.08 },
    { key: 'aoeRadius', name: 'Splash Radius', desc: 'Increase area of effect size (requires AoE effect)', baseIncr: 0.04 },
    { key: 'aoeDamage', name: 'Splash Damage', desc: 'Increase damage of area effects (requires AoE effect)', baseIncr: 0.04 },
    { key: 'dotDamage', name: 'DoT Potency', desc: 'Damage over time ticks harder (requires DoT effect)', baseIncr: 0.08 },
    { key: 'dotDuration', name: 'DoT Duration', desc: 'Damage over time lasts longer (requires DoT effect)', baseIncr: 0.1 },
    { key: 'knockback', name: 'Knockback', desc: 'Push enemies further back', baseIncr: 0.05 },
    { key: 'luck', name: 'Luck', desc: 'Higher chance for rare upgrades', baseIncr: 0.04 },
    { key: 'pickupRadius', name: 'Magnetism', desc: 'Pick up limbs from further away', baseIncr: 0.4, type: 'flat' }
];

