// This file holds the default configuration "DNA"
// These values are tweaked by the UI and read by the Character class

export const params = {
    // Scene Settings
    numberOfCharacters: 1,
    shadows: true,
    backgroundColor: '#87CEEB',
    groundColor: '#7ec850',

    // Geometry
    headScale: 1.0,
    torsoWidth: 1.0,
    torsoHeight: 1.0,
    limbWidth: 1.0,
    limbLength: 1.0,

    // Appearance
    skinColor: '#ffccaa',
    shirtColor: '#ff5555',
    pantsColor: '#5555ff',
    outlineColor: '#000000',
    outlineThickness: 0.03,

    // Animation: General
    animationState: 'Walk', // Idle, Walk, Run

    // Animation: Walk Tuning
    walkSpeed: 5.0,
    walkStepHeight: 0.5,
    walkStride: 0.8,
    walkArmSwing: 0.8,
    walkHipBob: 0.1,

    // Animation: Run Tuning
    runSpeed: 10.0,
    runStepHeight: 0.8,
    runStride: 1.2,
    runArmSwing: 1.5,
    runHipBob: 0.2,

    // Tools
    savePreset: function() {
        const json = JSON.stringify(params, null, 2);
        console.log(json);
        alert("Preset JSON logged to console!");
    }
};