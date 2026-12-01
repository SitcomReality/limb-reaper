import * as THREE from 'three';
import { GraphicsContext } from './core/GraphicsContext.js';
import { WorldEnvironment } from './core/WorldEnvironment.js';
import { CameraSystem } from './core/CameraSystem.js';
import { GameManager } from './GameManager.js';
import { InputManager } from './InputManager.js';
import { UI } from './UI.js';
import { AudioManager } from './AudioManager.js';
import { SaveManager } from './SaveManager.js';
import { ShadowManager } from './ShadowManager.js';
import { EnvironmentManager } from './EnvironmentManager.js';
import { UIBridge } from './game/UIBridge.js';
import { ContactHandler } from './game/ContactHandler.js';
import { IndicatorSystem } from './game/IndicatorSystem.js';
import { BalanceTool } from '../dev/BalanceTool.js';
import { DevTool } from '../dev/DevTool.js';
import { createLoadingOverlay, preload } from './utils/AssetManager.js';

// Dev tools are opt-in: a ?dev=1 query flag or a local dev origin.
// They must not ship active in the production build (known issue M1/M2).
const DEV_ORIGINS = ['localhost', '127.0.0.1', '::1'];
const devEnabled = new URLSearchParams(location.search).has('dev')
    || DEV_ORIGINS.includes(location.hostname);

/**
 * entry point for "Heads or Fails".
 * Orchestrates core systems and handles the main animation loop.
 */

// Show loading overlay immediately, before the start screen appears.
const loadingOverlay = createLoadingOverlay();

// --- Foundation ---
const graphics = new GraphicsContext();
const world = new WorldEnvironment(graphics.scene);
const cameraSystem = new CameraSystem(graphics.camera);

// --- Sub-Systems ---
const audioManager = new AudioManager();
const saveManager = new SaveManager();
const shadowManager = new ShadowManager(graphics.scene);
const environmentManager = new EnvironmentManager(graphics.scene, shadowManager);
const gameManager = new GameManager(graphics.scene, audioManager, saveManager, shadowManager, environmentManager);
gameManager.setCamera(graphics.camera);
const ui = new UI(gameManager, audioManager);
const inputManager = new InputManager();
let balanceTool = null;
let devTool = null;
if (devEnabled) {
    balanceTool = new BalanceTool();
    devTool = new DevTool();
    window.balanceToolRef = balanceTool;
    window.devToolRef = devTool;
}

// Glue GameManager and UI events together
const uiBridge = new UIBridge(gameManager, ui, graphics.scene);
gameManager.ui = ui; // circular ref for damage feedback

// Logic modules
const contactHandler = new ContactHandler(gameManager, ui);
const indicatorSystem = new IndicatorSystem(graphics.camera, ui);

// Global refs for debugging and tools
window.gameManagerRef = gameManager;
window.graphicsRef = graphics;

// --- Animation Loop ---
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    const time = clock.getElapsedTime();
    const player = uiBridge.player;

    if (player) {
        const scaledDelta = delta * gameManager.timeScale;
        
        if (gameManager.state === 'PLAYING' || gameManager.state === 'DYING' || gameManager.state === 'WINNING') {
            // Player Input & Physics
            const moveDir = gameManager.state === 'PLAYING' ? inputManager.getMoveDirection() : { x: 0, y: 0 };
            player.setMoveDirection(moveDir.x, moveDir.y);
            player.updateCharacter(time, scaledDelta, gameManager.attackManager, gameManager.spawnManager.enemies, cameraSystem.getAzimuth(), environmentManager);
            
            // Global Game Logic
            gameManager.update(delta, player, time);
            shadowManager.update(player.root.position);
            
            // Collision: Player vs Enemies
            contactHandler.update(delta, time, player);
            
            // View
            cameraSystem.update(delta, inputManager, player.root.position);
            
            // Off-screen visuals
            indicatorSystem.update(gameManager.limbs);
        } else {
            // Paused/Menu/Upgrade state
            inputManager.consumeDeltas();
            cameraSystem.update(delta, inputManager, player.root.position);
        }

        // Always sync HUD if player exists, even in menus, to keep tabs/stats responsive
        ui.updateHealth(player.currentHealth, player.stats.maxHealth);
        ui.updateWave(gameManager.waveNumber); 
        ui.updateMeat(gameManager.meat);
        ui.updateDust(gameManager.dust);
        ui.updateChain(gameManager.economy.chain);
        ui.updateOmen(gameManager.omenManager?.active?.name || '');
        ui.updateRelics(player);
        ui.updateTimer(gameManager.waveTimer);
        ui.updateStats(player);
        ui.updateWeapons(player.weapons || []);
        
    } else {
        // No player yet (Start Menu / Char Select)
        inputManager.consumeDeltas();
        cameraSystem.update(delta, inputManager, null);
    }

    // Project and render 2D/3D overlays
    ui.updateFloatingText(delta, graphics.camera);
    graphics.render();

    // Test hook: set once the first frame has actually been drawn.
    if (!window.__APP_READY__) window.__APP_READY__ = true;
}

// Global Event Listeners
inputManager.onEscape = () => {
    if (gameManager.state === 'PLAYING') gameManager.pauseGame();
    else if (gameManager.state === 'PAUSED') gameManager.resumeGame();
};

window.addEventListener('keydown', (e) => {
    if (!devEnabled) return;
    if (e.key.toLowerCase() === 'b' && uiBridge.player && balanceTool) {
        balanceTool.toggle(uiBridge.player, gameManager);
    }
    if (e.key.toLowerCase() === 'v' && devTool) {
        devTool.toggle();
    }
});

// Kickoff: preload startup images, then reveal start menu and begin rendering.
preload(loadingOverlay).then(() => {
    loadingOverlay.remove();
    gameManager.setState('START_MENU');
    animate();
});