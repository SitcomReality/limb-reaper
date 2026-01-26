import { GraphicsContext } from './core/GraphicsContext.js';
import { CameraSystem } from './core/CameraSystem.js';
import { WorldEnvironment } from './core/WorldEnvironment.js';

import { GameManager } from './GameManager.js';
import { InputManager } from './InputManager.js';
import { UI } from './UI.js';
import { AudioManager } from './AudioManager.js';
import { SaveManager } from './SaveManager.js';
import { ShadowManager } from './ShadowManager.js';
import { BalanceTool } from '../dev/BalanceTool.js';
import { EnvironmentManager } from './EnvironmentManager.js';
import { UIBridge } from './game/UIBridge.js';

// Lightweight bootstrap that composes the refactored subsystems and preserves previous behavior.

const gfx = new GraphicsContext();
const scene = gfx.scene;
const camera = gfx.camera;
const renderer = gfx.renderer;

// Core systems
const audioManager = new AudioManager();
const saveManager = new SaveManager();
const shadowManager = new ShadowManager(scene);
const environmentManager = new EnvironmentManager(scene, shadowManager);
const gameManager = new GameManager(scene, audioManager, saveManager, shadowManager, environmentManager);

// UI and input
const ui = new UI(gameManager, audioManager);
gameManager.ui = ui;
const inputManager = new InputManager();

// Optional tools & debug
const balanceTool = new BalanceTool();
window.balanceToolRef = balanceTool;
window.gameManagerRef = gameManager;

// Camera wrapper
const cameraSystem = new CameraSystem(camera);

// Wire UI <-> Game using UIBridge (encapsulates previous wiring)
const uiBridge = new UIBridge(gameManager, ui, scene);

// Restore global playerRef when UIBridge creates player (UIBridge still sets window.playerRef)
let player = window.playerRef || null;

// Input escape handling (preserve previous semantics)
inputManager.onEscape = () => {
    if (gameManager.state === 'PLAYING') gameManager.pauseGame();
    else if (gameManager.state === 'PAUSED') gameManager.resumeGame();
};

// Balance tool hotkey (B)
window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'b' && window.playerRef) {
        balanceTool.toggle(window.playerRef, gameManager);
    }
});

// Main loop
const clock = new (window.THREE ? window.THREE.Clock : (typeof THREE !== 'undefined' ? THREE.Clock : class { constructor(){ this._t=performance.now() } getDelta(){ return 0.016 } getElapsedTime(){ return 0 } }))();

function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta ? clock.getDelta() : 0.016;
    const time = clock.getElapsedTime ? clock.getElapsedTime() : performance.now() / 1000;

    // Ensure local player ref stays updated with potential reinitialization
    player = window.playerRef || player;

    // Update input-driven camera
    cameraSystem.update(delta, inputManager, player ? player.root.position : null);

    // Update game manager (handles spawn/attack/limbs/particles)
    gameManager.update(delta, player, time);

    // Update shadow projector based on player if available
    if (player && shadowManager) {
        shadowManager.update(player.root.position);
    } else if (shadowManager) {
        shadowManager.update(new THREE.Vector3(0, 0, 0));
    }

    // Update environment (no-op heavy logic inside if not needed)
    if (environmentManager && player) {
        environmentManager.update(player.root.position);
    }

    // UI updates that rely on current game/player state
    if (ui) {
        if (player) {
            ui.updateHealth(player.currentHealth, player.stats.maxHealth);
            ui.updateStats(player);
            ui.updateWeapons(player.weapons);
        }
        ui.updateKills(gameManager.killCount);
        ui.updateWave(gameManager.waveNumber);
        ui.updateHeads(gameManager.headsCollected);
        ui.updateLimbs(gameManager.limbsCollected);
        ui.updateTimer(gameManager.waveTimer);
        ui.updateFloatingText(delta, camera);
    }

    // Render
    gfx.render();
}

window.addEventListener('resize', () => {
    gfx.onWindowResize?.();
});

// Start state
gameManager.setState('START_MENU');
animate();