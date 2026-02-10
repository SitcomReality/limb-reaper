import { DeathQuake, Fireball, SpinningBlades, LightningNova, IceShard, Whirlwind, SoulBolt, PoisonCloud, ChainLightning, StickyBomb, OrbitalMines, VortexBeam, MeteorShower, BoneShards } from '../Weapons.js';

export const WEAPON_EFFECTS = {
    aoe_blast: {
        id: 'aoe_blast',
        name: 'AoE Blast',
        description: 'Adds area damage on hit',
        cost: 150,
        rarity: 'uncommon',
        apply: (weapon) => {
            const stats = weapon.getStats();
            if (!stats.aoeRadius) stats.aoeRadius = 1.5;
            else stats.aoeRadius *= 1.3;
            if (!stats.aoeDamage) stats.aoeDamage = stats.damage * 0.5;
            else stats.aoeDamage *= 1.2;
        }
    },
    burning_dot: {
        id: 'burning_dot',
        name: 'Burning',
        description: 'Adds damage over time',
        cost: 120,
        rarity: 'uncommon',
        apply: (weapon) => {
            const stats = weapon.getStats();
            if (!stats.dotDamage) stats.dotDamage = stats.damage * 0.3;
            else stats.dotDamage *= 1.3;
            if (!stats.dotDuration) stats.dotDuration = 2.0;
            else stats.dotDuration += 0.5;
        }
    },
    piercing: {
        id: 'piercing',
        name: 'Piercing',
        description: 'Projectiles pierce enemies',
        cost: 100,
        rarity: 'common',
        apply: (weapon) => {
            const stats = weapon.getStats();
            stats.pierce = true;
        }
    },
    multi_shot: {
        id: 'multi_shot',
        name: 'Multi-Shot',
        description: 'Fire additional projectiles',
        cost: 180,
        rarity: 'rare',
        apply: (weapon) => {
            const stats = weapon.getStats();
            if (!stats.count) stats.count = 2;
            else stats.count += 1;
        }
    },
    chain: {
        id: 'chain',
        name: 'Chain Lightning',
        description: 'Hits jump to nearby enemies',
        cost: 220,
        rarity: 'rare',
        apply: (weapon) => {
            const stats = weapon.getStats();
            if (!stats.chains) stats.chains = 2;
            else stats.chains += 1;
        }
    },
    homing: {
        id: 'homing',
        name: 'Homing',
        description: 'Projectiles seek enemies',
        cost: 150,
        rarity: 'uncommon',
        apply: (weapon) => {
            const stats = weapon.getStats();
            stats.homing = true;
        }
    }
};

export const RARITIES = [
    { name: 'common', multiplier: 1.0, color: '#FFFFFF', weight: 100, cost: 40 },
    { name: 'uncommon', multiplier: 1.5, color: '#33FF00', weight: 40, cost: 64 },
    { name: 'rare', multiplier: 2.0, color: '#00E5FF', weight: 15, cost: 96 },
    { name: 'epic', multiplier: 2.5, color: '#FF00FF', weight: 5, cost: 144 },
    { name: 'legendary', multiplier: 3.0, color: '#FFD700', weight: 1, cost: 200 }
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
    { key: 'aoeRadius', name: 'Splash Radius', desc: 'Increase area of effect size', baseIncr: 0.04 },
    { key: 'aoeDamage', name: 'Splash Damage', desc: 'Increase damage of area effects', baseIncr: 0.04 },
    { key: 'dotDamage', name: 'DoT Potency', desc: 'Damage over time ticks harder', baseIncr: 0.08 },
    { key: 'dotDuration', name: 'DoT Duration', desc: 'Damage over time lasts longer', baseIncr: 0.1 },
    { key: 'vampirism', name: 'Life Leech', desc: 'Heal from damage dealt', baseIncr: 0.003 },
    { key: 'knockback', name: 'Knockback', desc: 'Push enemies further back', baseIncr: 0.05 },
    { key: 'luck', name: 'Luck', desc: 'Higher chance for rare upgrades', baseIncr: 0.04 },
    { key: 'pickupRadius', name: 'Magnetism', desc: 'Pick up limbs from further away', baseIncr: 0.4, type: 'flat' }
];

export const WEAPON_UPGRADES = {
    spinning_blades: {
        id: 'spinning_blades',
        name: 'Spinning Blades',
        description: 'Orbital blades that damage enemies',
        type: 'ability',
        rarity: 'rare',
        weight: 15,
        cost: 250,
        upgradeCost: 150,
        weaponClass: SpinningBlades
    },
    lightning_nova: {
        id: 'lightning_nova',
        name: 'Lightning Nova',
        description: 'Periodic area damage around you',
        type: 'ability',
        rarity: 'rare',
        weight: 15,
        cost: 300,
        upgradeCost: 200,
        weaponClass: LightningNova
    },
    ice_shard: {
        id: 'ice_shard',
        name: 'Ice Shard',
        description: 'Shoots piercing ice shards',
        type: 'ability',
        rarity: 'rare',
        weight: 15,
        cost: 220,
        upgradeCost: 120,
        weaponClass: IceShard
    },
    fireball: {
        id: 'fireball',
        name: 'Fireball',
        description: 'Hurl explosive fireballs',
        type: 'ability',
        rarity: 'rare',
        weight: 15,
        cost: 220,
        upgradeCost: 120,
        weaponClass: Fireball
    },
    whirlwind: {
        id: 'whirlwind',
        name: 'Whirlwind',
        description: 'Spinning area damage around you',
        type: 'ability',
        rarity: 'rare',
        weight: 15,
        cost: 240,
        upgradeCost: 140,
        weaponClass: Whirlwind
    },
    soul_bolt: {
        id: 'soul_bolt',
        name: 'Soul Bolt',
        description: 'Rapid homing projectiles',
        type: 'ability',
        rarity: 'rare',
        weight: 15,
        cost: 250,
        upgradeCost: 150,
        weaponClass: SoulBolt
    },
    poison_cloud: {
        id: 'poison_cloud',
        name: 'Poison Cloud',
        description: 'Deploy toxic area denial',
        type: 'ability',
        rarity: 'rare',
        weight: 15,
        cost: 260,
        upgradeCost: 160,
        weaponClass: PoisonCloud
    },
    chain_lightning: {
        id: 'chain_lightning',
        name: 'Chain Lightning',
        description: 'Bolts that jump between enemies',
        type: 'ability',
        rarity: 'epic',
        weight: 8,
        cost: 450,
        upgradeCost: 250,
        weaponClass: ChainLightning
    },
    sticky_bomb: {
        id: 'sticky_bomb',
        name: 'Sticky Bomb',
        description: 'Creates knockback zones on impact',
        type: 'ability',
        rarity: 'uncommon',
        weight: 25,
        cost: 180,
        upgradeCost: 100,
        weaponClass: StickyBomb
    },
    orbital_mines: {
        id: 'orbital_mines',
        name: 'Orbital Mines',
        description: 'Exploding mines that orbit you',
        type: 'ability',
        rarity: 'rare',
        weight: 15,
        cost: 280,
        upgradeCost: 160,
        weaponClass: OrbitalMines
    },
    vortex_beam: {
        id: 'vortex_beam',
        name: 'Vortex Beam',
        description: 'Pulls and damages enemies',
        type: 'ability',
        rarity: 'rare',
        weight: 15,
        cost: 260,
        upgradeCost: 150,
        weaponClass: VortexBeam
    },
    meteor_shower: {
        id: 'meteor_shower',
        name: 'Meteor Shower',
        description: 'Rain down burning meteors',
        type: 'ability',
        rarity: 'epic',
        weight: 10,
        cost: 380,
        upgradeCost: 220,
        weaponClass: MeteorShower
    },
    bone_shards: {
        id: 'bone_shards',
        name: 'Bone Shards',
        description: 'Piercing multi-shot with lifesteal',
        type: 'ability',
        rarity: 'uncommon',
        weight: 25,
        cost: 200,
        upgradeCost: 110,
        weaponClass: BoneShards
    },
    death_quake: {
        id: 'death_quake',
        name: 'Death Quake',
        description: 'Melee slam that cracks the earth',
        type: 'ability',
        rarity: 'uncommon',
        weight: 20,
        cost: 220,
        upgradeCost: 120,
        weaponClass: DeathQuake
    }
};