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
        stats: { maxHealth: 20, damage: 10, moveSpeed: 2.0, worth: 10 },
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
        stats: { maxHealth: 10, damage: 8, moveSpeed: 3.8, worth: 15 },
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
        stats: { maxHealth: 60, damage: 25, moveSpeed: 1.2, worth: 25 },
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
        stats: { maxHealth: 15, damage: 20, moveSpeed: 4.5, worth: 20 },
        abilities: ['explode'],
        spawnDuration: 0.4
    },
    ranged_1: {
        name: 'Walker',
        appearance: {
            skinColor: '#FFDD00', shirtColor: '#222222', pantsColor: '#111111',
            outlineColor: '#FF4400', outlineThickness: 0.05,
            headScale: 1.0, torsoWidth: 0.7, torsoHeight: 1.2, limbWidth: 0.6, limbLength: 1.4,
            animationState: 'Idle', walkSpeed: 3.0, runSpeed: 4.0,
            runStride: 0.8, runArmSwing: 0.5, runHipBob: 0.1
        },
        stats: { maxHealth: 25, damage: 12, moveSpeed: 1.7, worth: 18 },
        abilities: ['shoot'],
        spawnDuration: 0.8
    },
    ranged_2: {
        name: 'Sniper',
        appearance: {
            skinColor: '#000000', shirtColor: '#111111', pantsColor: '#000000',
            outlineColor: '#FF00FF', outlineThickness: 0.08,
            headScale: 0.7, torsoWidth: 1.0, torsoHeight: 0.6, limbWidth: 1.0, limbLength: 0.8,
            animationState: 'Idle', walkSpeed: 1.0, runSpeed: 1.0,
            runStride: 0.5, runArmSwing: 0.2, runHipBob: 0.05
        },
        stats: { maxHealth: 40, damage: 25, moveSpeed: 0.4, worth: 30 },
        abilities: ['snipe'],
        spawnDuration: 1.5
    },
    boss: {
        name: 'The Bone Warden',
        appearance: {
            skinColor: '#FF8800', shirtColor: '#FF0000', pantsColor: '#000000',
            outlineColor: '#000000', outlineThickness: 0.05,
            headScale: 1.5, torsoWidth: 1.6, torsoHeight: 1.4, limbWidth: 1.4, limbLength: 1.2,
            animationState: 'Idle', walkSpeed: 5.0, runSpeed: 9.0,
            runStride: 1.0, runArmSwing: 1.3, runHipBob: 0.18
        },
        stats: { maxHealth: 300, damage: 40, moveSpeed: 2.0, worth: 100 },
        abilities: ['melee'],
        spawnDuration: 2.0
    },
    boss_summoner: {
        name: 'The Choir',
        appearance: {
            skinColor: '#AA00FF', shirtColor: '#440088', pantsColor: '#110033',
            outlineColor: '#000000', outlineThickness: 0.05,
            headScale: 1.6, torsoWidth: 1.3, torsoHeight: 1.6, limbWidth: 1.0, limbLength: 1.4,
            animationState: 'Idle', walkSpeed: 4.0, runSpeed: 7.0,
            runStride: 1.2, runArmSwing: 1.5, runHipBob: 0.2
        },
        stats: { maxHealth: 560, damage: 34, moveSpeed: 1.6, worth: 180 },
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
        stats: { maxHealth: 220, damage: 35, moveSpeed: 3.2, worth: 150 },
        abilities: ['teleport', 'melee'],
        spawnDuration: 1.5
    },
    boss_shield: {
        name: 'The Ossuary',
        appearance: {
            skinColor: '#555555', shirtColor: '#222222', pantsColor: '#000000',
            outlineColor: '#FFFFFF', outlineThickness: 0.06,
            headScale: 1.4, torsoWidth: 1.8, torsoHeight: 1.4, limbWidth: 1.6, limbLength: 1.2,
            animationState: 'Idle', walkSpeed: 3.0, runSpeed: 6.0,
            runStride: 0.8, runArmSwing: 1.0, runHipBob: 0.1
        },
        stats: { maxHealth: 400, damage: 45, moveSpeed: 1.5, worth: 200 },
        abilities: ['shield', 'melee'],
        spawnDuration: 2.5
    },
    boss_final: {
        name: 'The Last Sheaf',
        appearance: {
            skinColor: '#D9FFB0', shirtColor: '#2F4A1E', pantsColor: '#1B2A12',
            outlineColor: '#F4FFD6', outlineThickness: 0.07,
            headScale: 1.8, torsoWidth: 1.9, torsoHeight: 1.8, limbWidth: 1.7, limbLength: 1.5,
            animationState: 'Idle', walkSpeed: 4.0, runSpeed: 8.0,
            runStride: 1.0, runArmSwing: 1.4, runHipBob: 0.2
        },
        stats: { maxHealth: 1800, damage: 55, moveSpeed: 1.5, worth: 500 },
        abilities: ['melee', 'summon', 'snipe'],
        spawnDuration: 3.0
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
        stats: { maxHealth: 150, damage: 25, moveSpeed: 2.4, worth: 60 },
        abilities: ['melee'],
        spawnDuration: 1.5
    },

    // ---------------------------------------------------------------
    // Weird multi-limbed enemies — built from simple geometric parts,
    // but not bipedal. Each rig is data-driven (params.parts).
    // ---------------------------------------------------------------

    arachnid: {
        name: 'Spindle',
        appearance: {
            skinColor: '#0A0A0A', shirtColor: '#111111', pantsColor: '#050505',
            outlineColor: '#440000', outlineThickness: 0.07,
            animationStyle: 'arachnid',
            animationState: 'Idle', walkSpeed: 6.0, runSpeed: 9.5,
            runStride: 1.0, runArmSwing: 0.0, runHipBob: 0.04,
            parts: [
                { name: 'cephalothorax', parent: 'hips', position: [0, 0.15, 0], geometry: 'box', material: 'shirt', size: [0.75, 0.5, 1.0], order: 1 },
                { name: 'abdomen', parent: 'cephalothorax', position: [0, -0.45, 0.6], geometry: 'sphere', material: 'shirt', radius: 0.5, order: 2 },
                { name: 'head', parent: 'cephalothorax', position: [0, 0.4, -0.6], geometry: 'sphere', material: 'skin', radius: 0.22, severable: true, limbType: 'head', side: 'center', order: 3 },
                // Left legs (4), joints on the left side of the cephalothorax
                { name: 'lLeg1', parent: 'cephalothorax', position: [-0.42, 0.1, -0.35], geometry: 'capsule', material: 'pants', radius: 0.07, length: 0.95, severable: true, limbType: 'leg', side: 'left', order: 4 },
                { name: 'lLeg2', parent: 'cephalothorax', position: [-0.42, 0.1, 0.0], geometry: 'capsule', material: 'pants', radius: 0.07, length: 1.0, severable: true, limbType: 'leg', side: 'left', order: 5 },
                { name: 'lLeg3', parent: 'cephalothorax', position: [-0.42, 0.1, 0.35], geometry: 'capsule', material: 'pants', radius: 0.07, length: 0.95, severable: true, limbType: 'leg', side: 'left', order: 6 },
                { name: 'lLeg4', parent: 'cephalothorax', position: [-0.42, 0.1, 0.7], geometry: 'capsule', material: 'pants', radius: 0.07, length: 0.9, severable: true, limbType: 'leg', side: 'left', order: 7 },
                // Right legs (4), mirror of the left
                { name: 'rLeg1', parent: 'cephalothorax', position: [0.42, 0.1, -0.35], geometry: 'capsule', material: 'pants', radius: 0.07, length: 0.95, severable: true, limbType: 'leg', side: 'right', order: 8 },
                { name: 'rLeg2', parent: 'cephalothorax', position: [0.42, 0.1, 0.0], geometry: 'capsule', material: 'pants', radius: 0.07, length: 1.0, severable: true, limbType: 'leg', side: 'right', order: 9 },
                { name: 'rLeg3', parent: 'cephalothorax', position: [0.42, 0.1, 0.35], geometry: 'capsule', material: 'pants', radius: 0.07, length: 0.95, severable: true, limbType: 'leg', side: 'right', order: 10 },
                { name: 'rLeg4', parent: 'cephalothorax', position: [0.42, 0.1, 0.7], geometry: 'capsule', material: 'pants', radius: 0.07, length: 0.9, severable: true, limbType: 'leg', side: 'right', order: 11 }
            ],
            severableParts: ['head', 'lLeg1', 'rLeg1', 'lLeg2', 'rLeg2', 'lLeg3', 'rLeg3', 'lLeg4', 'rLeg4'],
            legParts: ['lLeg1', 'rLeg1', 'lLeg2', 'rLeg2', 'lLeg3', 'rLeg3', 'lLeg4', 'rLeg4']
        },
        stats: { maxHealth: 22, damage: 12, moveSpeed: 3.2, worth: 18 },
        abilities: ['melee'],
        spawnDuration: 0.5
    },

    centipede: {
        name: 'Crawl',
        appearance: {
            skinColor: '#2D1B00', shirtColor: '#5C2E00', pantsColor: '#1A0F00',
            outlineColor: '#8B4513', outlineThickness: 0.06,
            animationStyle: 'centipede',
            animationState: 'Idle', walkSpeed: 4.0, runSpeed: 6.5,
            runStride: 0.9, runArmSwing: 0.0, runHipBob: 0.03,
            parts: [
                { name: 'head', parent: 'hips', position: [0, 0.2, -0.4], geometry: 'sphere', material: 'skin', radius: 0.3, severable: true, limbType: 'head', side: 'center', order: 1 },
                { name: 'seg1', parent: 'hips', position: [0, 0.2, 0.0], geometry: 'capsule', material: 'shirt', radius: 0.28, length: 0.7, order: 2 },
                { name: 'seg2', parent: 'hips', position: [0, 0.2, 0.7], geometry: 'capsule', material: 'shirt', radius: 0.28, length: 0.7, severable: true, limbType: 'segment', side: 'center', order: 3 },
                { name: 'seg3', parent: 'hips', position: [0, 0.2, 1.4], geometry: 'capsule', material: 'shirt', radius: 0.28, length: 0.7, severable: true, limbType: 'segment', side: 'center', order: 4 },
                { name: 'seg4', parent: 'hips', position: [0, 0.2, 2.1], geometry: 'capsule', material: 'shirt', radius: 0.28, length: 0.7, severable: true, limbType: 'segment', side: 'center', order: 5 },
                { name: 'seg5', parent: 'hips', position: [0, 0.2, 2.8], geometry: 'capsule', material: 'shirt', radius: 0.28, length: 0.7, severable: true, limbType: 'segment', side: 'center', order: 6 },
                // Legs: two per segment, splayed left/right
                { name: 's1l', parent: 'seg1', position: [-0.3, -0.05, 0], geometry: 'capsule', material: 'pants', radius: 0.06, length: 0.55, severable: true, limbType: 'leg', side: 'left', order: 7 },
                { name: 's1r', parent: 'seg1', position: [0.3, -0.05, 0], geometry: 'capsule', material: 'pants', radius: 0.06, length: 0.55, severable: true, limbType: 'leg', side: 'right', order: 8 },
                { name: 's2l', parent: 'seg2', position: [-0.3, -0.05, 0], geometry: 'capsule', material: 'pants', radius: 0.06, length: 0.55, severable: true, limbType: 'leg', side: 'left', order: 9 },
                { name: 's2r', parent: 'seg2', position: [0.3, -0.05, 0], geometry: 'capsule', material: 'pants', radius: 0.06, length: 0.55, severable: true, limbType: 'leg', side: 'right', order: 10 },
                { name: 's3l', parent: 'seg3', position: [-0.3, -0.05, 0], geometry: 'capsule', material: 'pants', radius: 0.06, length: 0.55, severable: true, limbType: 'leg', side: 'left', order: 11 },
                { name: 's3r', parent: 'seg3', position: [0.3, -0.05, 0], geometry: 'capsule', material: 'pants', radius: 0.06, length: 0.55, severable: true, limbType: 'leg', side: 'right', order: 12 },
                { name: 's4l', parent: 'seg4', position: [-0.3, -0.05, 0], geometry: 'capsule', material: 'pants', radius: 0.06, length: 0.55, severable: true, limbType: 'leg', side: 'left', order: 13 },
                { name: 's4r', parent: 'seg4', position: [0.3, -0.05, 0], geometry: 'capsule', material: 'pants', radius: 0.06, length: 0.55, severable: true, limbType: 'leg', side: 'right', order: 14 },
                { name: 's5l', parent: 'seg5', position: [-0.3, -0.05, 0], geometry: 'capsule', material: 'pants', radius: 0.06, length: 0.55, severable: true, limbType: 'leg', side: 'left', order: 15 },
                { name: 's5r', parent: 'seg5', position: [0.3, -0.05, 0], geometry: 'capsule', material: 'pants', radius: 0.06, length: 0.55, severable: true, limbType: 'leg', side: 'right', order: 16 }
            ],
            severableParts: ['head', 'seg2', 'seg3', 'seg4', 'seg5'],
            legParts: ['s1l', 's1r', 's2l', 's2r', 's3l', 's3r', 's4l', 's4r', 's5l', 's5r']
        },
        stats: { maxHealth: 40, damage: 10, moveSpeed: 2.6, worth: 22 },
        abilities: ['melee'],
        spawnDuration: 0.7
    },

    octopus: {
        name: 'Maw',
        appearance: {
            skinColor: '#4A004A', shirtColor: '#2A002A', pantsColor: '#1A001A',
            outlineColor: '#AA00AA', outlineThickness: 0.06,
            animationStyle: 'octopus',
            animationState: 'Idle', walkSpeed: 2.0, runSpeed: 3.5,
            runStride: 0.6, runArmSwing: 0.0, runHipBob: 0.08,
            parts: [
                { name: 'mantle', parent: 'hips', position: [0, 0.5, 0], geometry: 'sphere', material: 'shirt', radius: 0.5, order: 1 },
                { name: 'head', parent: 'mantle', position: [0, -0.2, -0.55], geometry: 'sphere', material: 'skin', radius: 0.3, severable: true, limbType: 'head', side: 'center', order: 2 },
                // 8 tentacles radiating from the mantle
                { name: 'tent1', parent: 'mantle', position: [-0.45, -0.1, -0.3], geometry: 'capsule', material: 'pants', radius: 0.1, length: 1.4, severable: true, limbType: 'tentacle', side: 'left', order: 3 },
                { name: 'tent2', parent: 'mantle', position: [0.45, -0.1, -0.3], geometry: 'capsule', material: 'pants', radius: 0.1, length: 1.4, severable: true, limbType: 'tentacle', side: 'right', order: 4 },
                { name: 'tent3', parent: 'mantle', position: [-0.45, -0.1, 0.0], geometry: 'capsule', material: 'pants', radius: 0.1, length: 1.5, severable: true, limbType: 'tentacle', side: 'left', order: 5 },
                { name: 'tent4', parent: 'mantle', position: [0.45, -0.1, 0.0], geometry: 'capsule', material: 'pants', radius: 0.1, length: 1.5, severable: true, limbType: 'tentacle', side: 'right', order: 6 },
                { name: 'tent5', parent: 'mantle', position: [-0.45, -0.1, 0.3], geometry: 'capsule', material: 'pants', radius: 0.1, length: 1.4, severable: true, limbType: 'tentacle', side: 'left', order: 7 },
                { name: 'tent6', parent: 'mantle', position: [0.45, -0.1, 0.3], geometry: 'capsule', material: 'pants', radius: 0.1, length: 1.4, severable: true, limbType: 'tentacle', side: 'right', order: 8 },
                { name: 'tent7', parent: 'mantle', position: [0.0, -0.1, 0.5], geometry: 'capsule', material: 'pants', radius: 0.1, length: 1.6, severable: true, limbType: 'tentacle', side: 'center', order: 9 },
                { name: 'tent8', parent: 'mantle', position: [0.0, -0.1, -0.65], geometry: 'capsule', material: 'pants', radius: 0.1, length: 1.3, severable: true, limbType: 'tentacle', side: 'center', order: 10 }
            ],
            severableParts: ['head', 'tent1', 'tent2', 'tent3', 'tent4', 'tent5', 'tent6', 'tent7', 'tent8'],
            armParts: ['tent1', 'tent2', 'tent3', 'tent4', 'tent5', 'tent6', 'tent7', 'tent8'],
            legParts: []
        },
        stats: { maxHealth: 30, damage: 14, moveSpeed: 1.6, worth: 20 },
        abilities: ['melee'],
        spawnDuration: 0.6
    },

    centaur: {
        name: 'Ironclad',
        appearance: {
            skinColor: '#D9A066', shirtColor: '#554433', pantsColor: '#332211',
            outlineColor: '#000000', outlineThickness: 0.05,
            animationStyle: 'centaur',
            animationState: 'Idle', walkSpeed: 5.0, runSpeed: 8.0,
            runStride: 1.1, runArmSwing: 1.4, runHipBob: 0.15,
            parts: [
                // Humanoid upper body
                { name: 'torso', parent: 'hips', position: [0, 0.5, 0], geometry: 'box', material: 'shirt', size: [0.7, 0.9, 0.5], order: 1 },
                { name: 'head', parent: 'torso', position: [0, 0.6, 0], geometry: 'sphere', material: 'skin', radius: 0.3, severable: true, limbType: 'head', side: 'center', order: 2 },
                { name: 'lArm', parent: 'torso', position: [-0.45, 0.2, 0], geometry: 'capsule', material: 'shirt', radius: 0.12, length: 0.7, severable: true, limbType: 'arm', side: 'left', order: 3 },
                { name: 'rArm', parent: 'torso', position: [0.45, 0.2, 0], geometry: 'capsule', material: 'shirt', radius: 0.12, length: 0.7, severable: true, limbType: 'arm', side: 'right', order: 4 },
                // Four horse legs on the hips (centaur body)
                { name: 'lLeg1', parent: 'hips', position: [-0.35, -0.4, -0.25], geometry: 'capsule', material: 'pants', radius: 0.14, length: 0.9, severable: true, limbType: 'leg', side: 'left', order: 5 },
                { name: 'rLeg1', parent: 'hips', position: [0.35, -0.4, -0.25], geometry: 'capsule', material: 'pants', radius: 0.14, length: 0.9, severable: true, limbType: 'leg', side: 'right', order: 6 },
                { name: 'lLeg2', parent: 'hips', position: [-0.35, -0.4, 0.25], geometry: 'capsule', material: 'pants', radius: 0.14, length: 0.9, severable: true, limbType: 'leg', side: 'left', order: 7 },
                { name: 'rLeg2', parent: 'hips', position: [0.35, -0.4, 0.25], geometry: 'capsule', material: 'pants', radius: 0.14, length: 0.9, severable: true, limbType: 'leg', side: 'right', order: 8 }
            ],
            severableParts: ['head', 'lArm', 'rArm', 'lLeg1', 'rLeg1', 'lLeg2', 'rLeg2'],
            legParts: ['lLeg1', 'rLeg1', 'lLeg2', 'rLeg2'],
            armParts: ['lArm', 'rArm']
        },
        stats: { maxHealth: 70, damage: 22, moveSpeed: 2.8, worth: 35 },
        abilities: ['melee'],
        spawnDuration: 1.0
    }
};