import { DeathQuake, Fireball, IceShard, Whirlwind, SoulBolt } from '../Weapons.js';

export const CHARACTER_TYPES = {
    slaughterer: {
        name: 'The Butcher',
        description: 'A relentless engine of gore. Excels at high-impact close quarters combat.',
        weaponClass: DeathQuake,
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
            moveSpeed: 4.2,
            attackSpeed: 1.0,
            range: 1.0,
            knockback: 2.0,
            critChance: 0.15,
            critDamage: 2.5
        }
    },
    inferno_witch: {
        name: 'Solar Disciple',
        description: 'Harnesses the searing radiance of the sun to incinerate distant threats.',
        weaponClass: Fireball,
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
            moveSpeed: 4.0,
            attackSpeed: 1.4,
            range: 0.85,
            aoeRadius: 1.3,
            dotDamage: 1.5,
            luck: 1.3
        }
    },
    frost_reaper: {
        name: 'Asylum Stalker',
        description: 'A spectral hunter from the frozen wastes. Slows enemies before shattering them.',
        weaponClass: IceShard,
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
            moveSpeed: 4.3,
            attackSpeed: 1.5,
            range: 1.1,
            piercing: 1,
            critChance: 0.12,
            critDamage: 2.0
        }
    },
    berserker: {
        name: 'Tumor Brute',
        description: 'A mass of twitching muscle and rage. Whirls through crowds with reckless abandon.',
        weaponClass: Whirlwind,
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
            vampirism: 0.08,
            critChance: 0.18,
            critDamage: 2.8
        }
    },
    necromancer: {
        name: 'Void Knight',
        description: 'A guardian of the empty spaces. Fires homing bolts of condensed darkness.',
        weaponClass: SoulBolt,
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
            moveSpeed: 3.8,
            attackSpeed: 0.9,
            range: 1.0,
            luck: 1.1
        }
    }
};