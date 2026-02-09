import { DeathQuake, Fireball, IceShard, Whirlwind, SoulBolt } from '../Weapons.js';

import { WEAPON_UPGRADES } from '../upgrades/UpgradeData.js';

export const CHARACTER_TYPES = {
    base_character: {
        name: 'Reaper',
        description: 'Standard fighter',
        shortDesc: 'Balanced stats',
        weaponClass: null,
        bestStats: [],
        appearance: {
            skinColor: '#FFCCAA',
            shirtColor: '#FF5555',
            pantsColor: '#5555FF',
            accentColor: '#FF8800',
            outlineColor: '#000000',
            outlineThickness: 0.03,
            headScale: 1.0,
            torsoWidth: 1.0,
            torsoHeight: 1.0,
            limbWidth: 1.0,
            limbLength: 1.0,
            animationState: 'Idle',
            walkSpeed: 5.0,
            walkStride: 0.8,
            walkArmSwing: 0.8,
            walkHipBob: 0.1,
            runSpeed: 10.0,
            runStride: 1.2,
            runArmSwing: 1.5,
            runHipBob: 0.2,
            walkStepHeight: 0.5
        },
        stats: {
            maxHealth: 100,
            damageMult: 1.0,
            moveSpeed: 4.0,
            attackSpeed: 1.0,
            range: 1.0,
            critChance: 0.05,
            critDamage: 2.0,
            aoeRadius: 1.0,
            aoeDamage: 1.0,
            dotDamage: 1.0,
            dotDuration: 1.0,
            vampirism: 0,
            knockback: 1.0,
            luck: 1.0,
            pickupRadius: 2.0
        }
    },
    slaughterer: {
        name: 'The Butcher',
        description: 'High-impact melee devastation',
        shortDesc: 'Melee • Knockback • Lifesteal',
        weaponClass: DeathQuake,
        bestStats: ['knockback', 'vampirism', 'damageMult'],
        appearance: {
            skinColor: '#FF6600', // high-sat orange
            shirtColor: '#222222', // charcoal
            pantsColor: '#111111', // dark
            accentColor: '#FF3300',
            outlineColor: '#000000',
            outlineThickness: 0.03,
            headScale: 1.2,
            torsoWidth: 1.3,
            torsoHeight: 1.1,
            limbWidth: 1.2,
            limbLength: 1.0,
            animationState: 'Idle',
            walkSpeed: 5.0,
            walkStride: 0.8,
            walkArmSwing: 0.8,
            walkHipBob: 0.1,
            runSpeed: 10.0,
            runStride: 1.2,
            runArmSwing: 1.5,
            runHipBob: 0.2,
            walkStepHeight: 0.5
        },
        stats: {
            maxHealth: 150,
            damageMult: 1.5,
            moveSpeed: 4.6,
            attackSpeed: 1.0,
            range: 1.0,
            knockback: 2.0,
            critChance: 0.15,
            critDamage: 2.5,
            vampirism: 0.04
        }
    },
    inferno_witch: {
        name: 'Solar Disciple',
        description: 'Explosive area damage over time',
        shortDesc: 'Ranged • DoT • AoE',
        weaponClass: Fireball,
        bestStats: ['dotDamage', 'dotDuration', 'aoeRadius'],
        appearance: {
            skinColor: '#FF0099', // Hot pink skin
            shirtColor: '#3300FF', // Electric blue
            pantsColor: '#6600FF', // Purple
            accentColor: '#FF00FF',
            outlineColor: '#000000',
            outlineThickness: 0.03,
            headScale: 0.9,
            torsoWidth: 0.9,
            torsoHeight: 1.0,
            limbWidth: 0.9,
            limbLength: 1.0,
            animationState: 'Idle',
            walkSpeed: 5.0,
            walkStride: 0.8,
            walkArmSwing: 0.8,
            walkHipBob: 0.1,
            runSpeed: 10.0,
            runStride: 1.2,
            runArmSwing: 1.5,
            runHipBob: 0.2,
            walkStepHeight: 0.5
        },
        stats: {
            maxHealth: 80,
            damageMult: 1.0,
            moveSpeed: 3.6,
            attackSpeed: 1.4,
            range: 0.85,
            aoeRadius: 1.3,
            dotDamage: 1.7,
            dotDuration: 1.4,
            luck: 1.3
        }
    },
    frost_reaper: {
        name: 'Asylum Stalker',
        description: 'Piercing ice with massive knockback',
        shortDesc: 'Ranged • Knockback • Piercing',
        weaponClass: IceShard,
        bestStats: ['knockback', 'piercing', 'critChance'],
        appearance: {
            skinColor: '#00FFFF', // Electric Cyan
            shirtColor: '#33FF33', // Acid Green
            pantsColor: '#009966', // Seafoam
            accentColor: '#00FFCC',
            outlineColor: '#000000',
            outlineThickness: 0.03,
            headScale: 1.0,
            torsoWidth: 0.95,
            torsoHeight: 1.0,
            limbWidth: 0.95,
            limbLength: 1.05,
            animationState: 'Idle',
            walkSpeed: 5.0,
            walkStride: 0.8,
            walkArmSwing: 0.8,
            walkHipBob: 0.1,
            runSpeed: 10.0,
            runStride: 1.2,
            runArmSwing: 1.5,
            runHipBob: 0.2,
            walkStepHeight: 0.5
        },
        stats: {
            maxHealth: 90,
            damageMult: 0.9,
            moveSpeed: 3.9,
            attackSpeed: 1.5,
            range: 1.1,
            piercing: 1,
            knockback: 2.5,
            critChance: 0.12,
            critDamage: 2.0
        }
    },
    berserker: {
        name: 'Tumor Brute',
        description: 'Fast whirlwind through enemy hordes',
        shortDesc: 'Melee • Speed • AoE',
        weaponClass: Whirlwind,
        bestStats: ['moveSpeed', 'vampirism', 'critChance'],
        appearance: {
            skinColor: '#AAFF00', // Neon Yellow-Green
            shirtColor: '#FF0066', // Magenta-Red
            pantsColor: '#333333', 
            accentColor: '#AAFF00',
            outlineColor: '#000000',
            outlineThickness: 0.035,
            headScale: 1.1,
            torsoWidth: 1.25,
            torsoHeight: 1.15,
            limbWidth: 1.15,
            limbLength: 1.05,
            animationState: 'Idle',
            walkSpeed: 5.0,
            walkStride: 0.8,
            walkArmSwing: 0.8,
            walkHipBob: 0.1,
            runSpeed: 11.0,
            runStride: 1.3,
            runArmSwing: 1.6,
            runHipBob: 0.22,
            walkStepHeight: 0.5
        },
        stats: {
            maxHealth: 110,
            damageMult: 1.3,
            moveSpeed: 4.8,
            attackSpeed: 1.1,
            range: 1.0,
            vampirism: 0.05,
            critChance: 0.18,
            critDamage: 2.8
        }
    },
    necromancer: {
        name: 'Void Knight',
        description: 'Rapid multi-shot critical striker',
        shortDesc: 'Ranged • Crit • Multi-shot',
        weaponClass: SoulBolt,
        bestStats: ['critChance', 'critDamage', 'attackSpeed'],
        appearance: {
            skinColor: '#6600CC', // Deep Purple
            shirtColor: '#00FFFF', // Neon Cyan
            pantsColor: '#000000', 
            accentColor: '#9900FF',
            outlineColor: '#000000',
            outlineThickness: 0.03,
            headScale: 1.05,
            torsoWidth: 0.85,
            torsoHeight: 1.05,
            limbWidth: 0.85,
            limbLength: 0.95,
            animationState: 'Idle',
            walkSpeed: 5.0,
            walkStride: 0.8,
            walkArmSwing: 0.8,
            walkHipBob: 0.1,
            runSpeed: 9.0,
            runStride: 1.1,
            runArmSwing: 1.4,
            runHipBob: 0.18,
            walkStepHeight: 0.5
        },
        stats: {
            maxHealth: 70,
            damageMult: 0.7,
            moveSpeed: 3.4,
            attackSpeed: 0.9,
            range: 1.0,
            critChance: 0.25,
            critDamage: 2.2,
            luck: 1.1
        }
    }
};