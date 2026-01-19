import * as THREE from 'three';
import { PlayerCharacter } from './PlayerCharacter.js';
import { GameManager } from './GameManager.js';
import { InputManager } from './InputManager.js';
import { UI } from './UI.js';
import { AudioManager } from './AudioManager.js';
import { SaveManager } from './SaveManager.js';

// --- Scene Setup ---
const scene = new THREE.Scene();
scene.background = new THREE.Color('#1a1a1a');
// Move fog start and end farther out so the ground remains visible when zoomed out
scene.fog = new THREE.Fog('#1a1a1a', 40, 120);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 200);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// --- Lighting ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
dirLight.position.set(5, 10, 7);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.camera.left = -20;
dirLight.shadow.camera.right = 20;
dirLight.shadow.camera.top = 20;
dirLight.shadow.camera.bottom = -20;
scene.add(dirLight);

// --- Ground ---
const planeGeo = new THREE.PlaneGeometry(100, 100);
const planeMat = new THREE.MeshStandardMaterial({ color: '#2a2a2a' });
const plane = new THREE.Mesh(planeGeo, planeMat);
plane.rotation.x = -Math.PI / 2;
plane.receiveShadow = true;
scene.add(plane);

// Grid helper
const grid = new THREE.GridHelper(100, 100, 0x444444, 0x333333);
grid.material.opacity = 0.5;
grid.material.transparent = true;
scene.add(grid);

// Add some environment markers for better movement reference
const markerGeo = new THREE.BoxGeometry(0.5, 0.2, 0.5);
const markerMat = new THREE.MeshStandardMaterial({ color: '#333' });
for (let i = 0; i < 50; i++) {
    const marker = new THREE.Mesh(markerGeo, markerMat);
    marker.position.set((Math.random() - 0.5) * 60, 0.1, (Math.random() - 0.5) * 60);
    marker.receiveShadow = true;
    scene.add(marker);
}

// --- Systems Init ---
const audioManager = new AudioManager();
const saveManager = new SaveManager();
const gameManager = new GameManager(scene, audioManager, saveManager);
const ui = new UI(gameManager, audioManager);
const inputManager = new InputManager();

let player = null;

// Camera configuration
let cameraAzimuth = 0;
let cameraDistance = 15;
const minDistance = 5;
const maxDistance = 30;
const cameraTarget = new THREE.Vector3();

// --- Initialization Logic ---

function initPlayer(type, data = null) {
    if (player) {
        player.dispose();
        player = null;
    }

    player = new PlayerCharacter(scene, type);
    
    // Global ref for UI/Saving (hacky but effective)
    window.playerRef = player;
    
    if (data) {
        // Restore stats
        player.stats = data.stats;
        player.currentHealth = data.currentHealth;
        player.abilities = data.abilities;
    }
}

function updateCamera(delta, targetPos = null) {
    const deltas = inputManager.consumeDeltas();
    
    cameraAzimuth += deltas.azimuth;
    cameraDistance += deltas.zoom;
    cameraDistance = THREE.MathUtils.clamp(cameraDistance, minDistance, maxDistance);

    const target = targetPos || (player ? player.root.position : new THREE.Vector3(0, 0, 0));

    const height = cameraDistance * 0.8; 
    const radius = cameraDistance * 0.6;
    
    const offsetX = Math.sin(cameraAzimuth) * radius;
    const offsetZ = Math.cos(cameraAzimuth) * radius;
    
    cameraTarget.set(
        target.x + offsetX,
        target.y + height,
        target.z + offsetZ
    );
    
    camera.position.copy(cameraTarget);
    camera.lookAt(target.x, target.y + 1, target.z);
}

// --- UI Event Handlers ---

ui.onNewGame = () => {
    gameManager.setState('CHARACTER_SELECT');
};

ui.onContinue = () => {
    const data = gameManager.loadGame();
    if (data) {
        initPlayer(data.characterType, data);
        gameManager.startWave(); // Will start next wave based on loaded number
        ui.showHUD();
        ui.updateWave(gameManager.waveNumber);
        ui.updateKills(gameManager.killCount);
    } else {
        gameManager.setState('CHARACTER_SELECT');
    }
};

ui.onCharacterSelect = (characterType) => {
    initPlayer(characterType);
    gameManager.startNewGame(characterType);
    ui.showHUD();
    ui.updateWave(gameManager.waveNumber);
};

gameManager.onShowUpgrades = (upgrades, isBossWave) => {
    ui.showUpgrades(upgrades, isBossWave);
};

ui.onUpgradeSelect = (upgradeId) => {
    gameManager.selectUpgrade(upgradeId, player);
};

// --- Game State Updates ---
gameManager.onStateChange = (state) => {
    switch (state) {
        case 'START_MENU':
            ui.showStartScreen(saveManager.hasSave());
            break;
        case 'CHARACTER_SELECT':
            ui.showCharacterSelect();
            break;
        case 'PLAYING':
            ui.showHUD();
            break;
        case 'PAUSED':
            ui.showPauseMenu();
            break;
        case 'WAVE_COMPLETE':
            // Handled via onShowUpgrades
            break;
        case 'GAME_OVER':
            ui.showGameOver({
                waves: gameManager.waveNumber,
                kills: gameManager.killCount
            });
            break;
    }
};

// Input handling for pause
inputManager.onEscape = () => {
    if (gameManager.state === 'PLAYING') gameManager.pauseGame();
    else if (gameManager.state === 'PAUSED') gameManager.resumeGame();
};

// --- Main Loop ---
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    const time = clock.getElapsedTime();

    if (gameManager.state === 'PLAYING' && player) {
        const moveDir = inputManager.getMoveDirection();
        player.setMoveDirection(moveDir.x, moveDir.y);
        player.updateCharacter(time, delta, gameManager.attackManager, gameManager.spawnManager.enemies, cameraAzimuth);
        
        gameManager.update(delta, player, time);
        
        // Player/Enemy Collision
        const enemies = gameManager.getEnemies();
        enemies.forEach(enemy => {
            enemy.updateEnemy(time, delta, player.root.position);
            const dist = enemy.root.position.distanceTo(player.root.position);
            if (enemy.state === 'ACTIVE' && dist < 1.2) {
                if (player.takeDamage(enemy.stats.damage * delta)) {
                    gameManager.gameOver();
                }
            }
        });
        
        updateCamera(delta);
        
        ui.updateHealth(player.currentHealth, player.stats.maxHealth);
        ui.updateKills(gameManager.killCount);
        ui.updateWave(gameManager.waveNumber); 
        ui.updateHeads(gameManager.headsCollected, gameManager.headsRequired);
        
    } else {
        // When paused or in menu, still allow camera orbit but no character movement
        inputManager.consumeDeltas();
        if (gameManager.state !== 'PLAYING') {
            updateCamera(delta, player ? player.root.position : null);
        }
    }

    renderer.render(scene, camera);
}

// --- Resize Handler ---
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Start
gameManager.setState('START_MENU');
animate();