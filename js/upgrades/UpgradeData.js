import { Fireball, SpinningBlades, LightningNova, IceShard, Whirlwind, SoulBolt, PoisonCloud, ChainLightning } from '../Weapons.js';

export const RARITIES = [
    { name: 'common', multiplier: 1.0, color: '#B3E6FF', weight: 100, cost: 40 },
    { name: 'uncommon', multiplier: 1.5, color: '#4DD0E1', weight: 40, cost: 64 },
    { name: 'rare', multiplier: 2.0, color: '#00BFFF', weight: 15, cost: 96 },
    { name: 'epic', multiplier: 2.5, color: '#9C7FFF', weight: 5, cost: 144 },
    { name: 'legendary', multiplier: 3.0, color: '#00E6AC', weight: 1, cost: 200 }
];

export const STAT_DEFINITIONS = [
    { key: 'maxHealth', name: 'Max Health', desc: 'Increase maximum health', baseIncr: 10 },
    { key: 'damageMult', name: 'Global Damage', desc: 'Increase damage multiplier', baseIncr: 0.05 },
    { key: 'moveSpeed', name: 'Move Speed', desc: 'Move faster across the arena', baseIncr: 0.1 },
    { key: 'attackSpeed', name: 'Attack Speed', desc: 'Attack more frequently', baseIncr: 0.05 },
    { key: 'dodge', name: 'Dodge Chance', desc: 'Chance to avoid incoming damage', baseIncr: 0.02 },
    { key: 'range', name: 'Range Modifier', desc: 'Increase effective weapon range', baseIncr: 0.05 },
    { key: 'critChance', name: 'Crit Chance', desc: 'Increase chance for double damage', baseIncr: 0.02 },
    { key: 'critDamage', name: 'Crit Damage', desc: 'Increase critical hit damage multiplier', baseIncr: 0.1 },
    { key: 'aoeRadius', name: 'Splash Radius', desc: 'Increase area of effect size', baseIncr: 0.05 },
    { key: 'aoeDamage', name: 'Splash Damage', desc: 'Increase damage of area effects', baseIncr: 0.05 },
    { key: 'dotDamage', name: 'DoT Potency', desc: 'Damage over time ticks harder', baseIncr: 0.1 },
    { key: 'dotDuration', name: 'DoT Duration', desc: 'Damage over time lasts longer', baseIncr: 0.15 },
    { key: 'vampirism', name: 'Life Leech', desc: 'Heal from damage dealt', baseIncr: 0.005 },
    { key: 'knockback', name: 'Knockback', desc: 'Push enemies further back', baseIncr: 0.1 },
    { key: 'luck', name: 'Luck', desc: 'Higher chance for rare upgrades', baseIncr: 0.05 },
    { key: 'pickupRadius', name: 'Magnetism', desc: 'Pick up limbs from further away', baseIncr: 0.5 }
];

export const WEAPON_UPGRADES = {
    spinning_blades: {
        id: 'spinning_blades',
        name: 'Spinning Blades',
        description: 'Orbital blades that damage enemies',
        type: 'ability',
        rarity: 'rare',
        weight: 15,
        cost: 160,
        upgradeCost: 80,
        weaponClass: SpinningBlades
    },
    lightning_nova: {
        id: 'lightning_nova',
        name: 'Lightning Nova',
        description: 'Periodic area damage around you',
        type: 'ability',
        rarity: 'rare',
        weight: 15,
        cost: 200,
        upgradeCost: 96,
        weaponClass: LightningNova
    },
    ice_shard: {
        id: 'ice_shard',
        name: 'Ice Shard',
        description: 'Shoots piercing ice shards',
        type: 'ability',
        rarity: 'rare',
        weight: 15,
        cost: 120,
        upgradeCost: 64,
        weaponClass: IceShard
    },
    fireball: {
        id: 'fireball',
        name: 'Fireball',
        description: 'Hurl explosive fireballs',
        type: 'ability',
        rarity: 'rare',
        weight: 15,
        cost: 120,
        upgradeCost: 64,
        weaponClass: Fireball
    },
    whirlwind: {
        id: 'whirlwind',
        name: 'Whirlwind',
        description: 'Spinning area damage around you',
        type: 'ability',
        rarity: 'rare',
        weight: 15,
        cost: 144,
        upgradeCost: 72,
        weaponClass: Whirlwind
    },
    soul_bolt: {
        id: 'soul_bolt',
        name: 'Soul Bolt',
        description: 'Rapid homing projectiles',
        type: 'ability',
        rarity: 'rare',
        weight: 15,
        cost: 160,
        upgradeCost: 80,
        weaponClass: SoulBolt
    },
    poison_cloud: {
        id: 'poison_cloud',
        name: 'Poison Cloud',
        description: 'Deploy toxic area denial',
        type: 'ability',
        rarity: 'rare',
        weight: 15,
        cost: 176,
        upgradeCost: 88,
        weaponClass: PoisonCloud
    },
    chain_lightning: {
        id: 'chain_lightning',
        name: 'Chain Lightning',
        description: 'Bolts that jump between enemies',
        type: 'ability',
        rarity: 'epic',
        weight: 8,
        cost: 240,
        upgradeCost: 120,
        weaponClass: ChainLightning
    }
};