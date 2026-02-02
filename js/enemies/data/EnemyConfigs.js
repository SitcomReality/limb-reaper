export const ENEMY_TYPES = {
    basic: {
        name: 'Basic',
        appearance: {
            skinColor: '#CCFF00', shirtColor: '#000000', pantsColor: '#111111', 
            outlineColor: '#000000', outlineThickness: 0.03,
            headScale: 0.9, torsoWidth: 0.9, torsoHeight: 0.9, limbWidth: 0.9, limbLength: 0.9,
            animationState: 'Idle', walkSpeed: 5.0, walkStride: 0.8, walkArmSwing: 0.8, walkHipBob: 0.1,
            runSpeed: 10.0, runStride: 1.2, runArmSwing: 1.5, runHipBob: 0.2, walkStepHeight: 0.5
        },
        stats: { maxHealth: 20, damage: 10, moveSpeed: 2.5, worth: 10 },
        abilities: ['melee'],
        spawnDuration: 0.5
    },
    fast: {
        name: 'Runner',
        appearance: {
            skinColor: '#FF00FF', shirtColor: '#FFFFFF', pantsColor: '#CCCCCC',
            outlineColor: '#000000', outlineThickness: 0.03,
            headScale: 0.8, torsoWidth: 0.7, torsoHeight: 0.8, limbWidth: 0.7, limbLength: 1.1,
            animationState: 'Idle', walkSpeed: 5.0, walkStride: 0.8, walkArmSwing: 0.8, walkHipBob: 0.1,
            runSpeed: 12.0, runStride: 1.4, runArmSwing: 1.8, runHipBob: 0.25, walkStepHeight: 0.5
        },
        stats: { maxHealth: 10, damage: 8, moveSpeed: 4.5, worth: 15 },
        abilities: ['melee'],
        spawnDuration: 0.3
    },
    tank: {
        name: 'Tank',
        appearance: {
            skinColor: '#3300FF', shirtColor: '#000000', pantsColor: '#FF0000', 
            outlineColor: '#000000', outlineThickness: 0.04,
            headScale: 1.3, torsoWidth: 1.4, torsoHeight: 1.2, limbWidth: 1.3, limbLength: 1.0,
            animationState: 'Idle', walkSpeed: 5.0, walkStride: 0.8, walkArmSwing: 0.8, walkHipBob: 0.1,
            runSpeed: 8.0, runStride: 0.9, runArmSwing: 1.2, runHipBob: 0.15, walkStepHeight: 0.5
        },
        stats: { maxHealth: 60, damage: 25, moveSpeed: 1.5, worth: 25 },
        abilities: ['melee'],
        spawnDuration: 1.0
    },
    bomber: {
        name: 'Bomber',
        appearance: {
            skinColor: '#FF2200', shirtColor: '#330000', pantsColor: '#111111',
            outlineColor: '#FF8800', outlineThickness: 0.05,
            headScale: 1.2, torsoWidth: 1.1, torsoHeight: 0.9, limbWidth: 0.8, limbLength: 1.0,
            animationState: 'Idle', walkSpeed: 6.0, runSpeed: 11.0,
            runStride: 1.4, runArmSwing: 1.8, runHipBob: 0.3
        },
        stats: { maxHealth: 15, damage: 20, moveSpeed: 5.5, worth: 20 },
        abilities: ['explode'],
        spawnDuration: 0.4
    },
    ranged_1: {
        name: 'Walker',
        appearance: {
            // Make projectile-shooting enemies visually distinct (brighter yellow shirt)
            skinColor: '#00CC44', shirtColor: '#FFD400', pantsColor: '#112211',
            outlineColor: '#000000', outlineThickness: 0.03,
            headScale: 1.0, torsoWidth: 0.7, torsoHeight: 1.2, limbWidth: 0.6, limbLength: 1.4,
            animationState: 'Idle', walkSpeed: 3.0, runSpeed: 4.0,
            runStride: 0.8, runArmSwing: 0.5, runHipBob: 0.1
        },
        stats: { maxHealth: 25, damage: 12, moveSpeed: 2.0, worth: 18 },
        abilities: ['shoot'],
        spawnDuration: 0.8
    },
    ranged_2: {
        name: 'Sniper',
        appearance: {
            // Give snipers a cyan shirt so their projectiles contrast with the melee palette
            skinColor: '#888888', shirtColor: '#00FFFF', pantsColor: '#222222',
            outlineColor: '#000000', outlineThickness: 0.04,
            headScale: 0.7, torsoWidth: 1.0, torsoHeight: 0.6, limbWidth: 1.0, limbLength: 0.8,
            animationState: 'Idle', walkSpeed: 1.0, runSpeed: 1.0,
            runStride: 0.5, runArmSwing: 0.2, runHipBob: 0.05
        },
        stats: { maxHealth: 40, damage: 25, moveSpeed: 0.5, worth: 30 },
        abilities: ['snipe'],
        spawnDuration: 1.5
    },
    boss: {
        name: 'Boss',
        appearance: {
            skinColor: '#FF8800', shirtColor: '#FF0000', pantsColor: '#000000',
            outlineColor: '#000000', outlineThickness: 0.05,
            headScale: 1.5, torsoWidth: 1.6, torsoHeight: 1.4, limbWidth: 1.4, limbLength: 1.2,
            animationState: 'Idle', walkSpeed: 5.0, runSpeed: 9.0,
            runStride: 1.0, runArmSwing: 1.3, runHipBob: 0.18
        },
        stats: { maxHealth: 300, damage: 40, moveSpeed: 2.5, worth: 100 },
        abilities: ['melee'],
        spawnDuration: 2.0
    },
    boss_summoner: {
        name: 'Summoner Boss',
        appearance: {
            skinColor: '#AA00FF', shirtColor: '#440088', pantsColor: '#110033',
            outlineColor: '#000000', outlineThickness: 0.05,
            headScale: 1.6, torsoWidth: 1.3, torsoHeight: 1.6, limbWidth: 1.0, limbLength: 1.4,
            animationState: 'Idle', walkSpeed: 4.0, runSpeed: 7.0,
            runStride: 1.2, runArmSwing: 1.5, runHipBob: 0.2
        },
        stats: { maxHealth: 250, damage: 30, moveSpeed: 2.0, worth: 150 },
        abilities: ['summon', 'shoot'],
        spawnDuration: 2.0
    },
    boss_teleport: {
        name: 'Warp Boss',
        appearance: {
            skinColor: '#00FFFF', shirtColor: '#008888', pantsColor: '#002222',
            outlineColor: '#00FFFF', outlineThickness: 0.05,
            headScale: 1.4, torsoWidth: 1.2, torsoHeight: 1.3, limbWidth: 1.1, limbLength: 1.3,
            animationState: 'Idle', walkSpeed: 6.0, runSpeed: 12.0,
            runStride: 1.4, runArmSwing: 2.0, runHipBob: 0.3
        },
        stats: { maxHealth: 220, damage: 35, moveSpeed: 4.0, worth: 150 },
        abilities: ['teleport', 'melee'],
        spawnDuration: 1.5
    },
    boss_shield: {
        name: 'Armored Boss',
        appearance: {
            skinColor: '#555555', shirtColor: '#222222', pantsColor: '#000000',
            outlineColor: '#FFFFFF', outlineThickness: 0.06,
            headScale: 1.4, torsoWidth: 1.8, torsoHeight: 1.4, limbWidth: 1.6, limbLength: 1.2,
            animationState: 'Idle', walkSpeed: 3.0, runSpeed: 6.0,
            runStride: 0.8, runArmSwing: 1.0, runHipBob: 0.1
        },
        stats: { maxHealth: 400, damage: 45, moveSpeed: 1.8, worth: 200 },
        abilities: ['shield', 'melee'],
        spawnDuration: 2.5
    },
    boss_mini: {
        name: 'Mini-Boss',
        appearance: {
            skinColor: '#FFAAAA', shirtColor: '#FF6B9D', pantsColor: '#D63384',
            outlineColor: '#000000', outlineThickness: 0.045,
            headScale: 1.3, torsoWidth: 1.4, torsoHeight: 1.3, limbWidth: 1.3, limbLength: 1.1,
            animationState: 'Idle', walkSpeed: 5.0, runSpeed: 9.5,
            runStride: 1.05, runArmSwing: 1.3, runHipBob: 0.18
        },
        stats: { maxHealth: 150, damage: 25, moveSpeed: 3.0, worth: 60 },
        abilities: ['melee'],
        spawnDuration: 1.5
    }
};