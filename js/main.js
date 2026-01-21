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

 // --- Ground (textured with repeating tiling grass) ---
 const planeGeo = new THREE.PlaneGeometry(100, 100);
 const textureLoader = new THREE.TextureLoader();
 const grassTex = textureLoader.load('/img/texture_bluerock.jpg');
 grassTex.wrapS = THREE.RepeatWrapping;
 grassTex.wrapT = THREE.RepeatWrapping;
 // Repeat fairly densely so it looks tiled across the plane; renderer can handle large tiling via repeat
 // Reduce tiling so the texture appears larger on the ground (4x apparent scale)
 grassTex.repeat.set(12.5, 12.5);
 grassTex.anisotropy = 4;

 const planeMat = new THREE.MeshStandardMaterial({
     map: grassTex,
     roughness: 1.0,
     metalness: 0.0
 });
 const plane = new THREE.Mesh(planeGeo, planeMat);
 plane.rotation.x = -Math.PI / 2;
 plane.receiveShadow = true;
 scene.add(plane);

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
gameManager.ui = ui; // Connect UI to manager for damage feedback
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
        // Re-apply all upgrade history to reconstruct weapons/stats
        gameManager.upgradeManager.reapplyUpgrades(player);
        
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
            // Show wave complete visual?
            break;
        case 'UPGRADING':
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
                const dmg = enemy.stats.damage * delta;
                // Dodge Check
                const dodgeChance = player.stats.dodge || 0;
                if (Math.random() >= dodgeChance) {
                    if (player.takeDamage(dmg)) {
                        gameManager.gameOver();
                    }
                }
                
                // Show player damage occasionally (as it's per-frame/DoT-style collision)
                if (!player._lastDamageTextTime || time - player._lastDamageTextTime > 0.5) {
                    ui.showDamage(enemy.stats.damage, player.root.position.clone().add(new THREE.Vector3(0, 2, 0)), true);
                    player._lastDamageTextTime = time;
                }
            }
        });
        
        updateCamera(delta);
        
        ui.updateHealth(player.currentHealth, player.stats.maxHealth);
        ui.updateKills(gameManager.killCount);
        ui.updateWave(gameManager.waveNumber); 
        ui.updateHeads(gameManager.headsCollected);
        ui.updateTimer(gameManager.waveTimer);
        ui.updateStats(player);
        ui.updateWeapons(player.weapons);
        
        // Handle off-screen head indicators
        const offscreenHeads = [];
        const padding = 0.05; // Screen edge padding in NDC
        
        gameManager.limbs.forEach(limb => {
            if (limb.isCollectible && !limb.isCollected) {
                const pos = limb.mesh.position.clone().project(camera);
                
                // Check if behind camera or outside viewport
                const isOffscreen = pos.z > 1 || Math.abs(pos.x) > 1 || Math.abs(pos.y) > 1;
                
                if (isOffscreen) {
                    let dx = pos.x;
                    let dy = pos.y;
                    
                    // If behind camera, the projection is inverted
                    if (pos.z > 1) {
                        dx *= -1;
                        dy *= -1;
                    }
                    
                    // Calculate angle for the arrow
                    const angle = Math.atan2(dx, dy);
                    
                    // Clamp to edges with padding
                    const slope = dx / dy;
                    let edgeX, edgeY;
                    
                    if (Math.abs(dx) > Math.abs(dy)) {
                        edgeX = dx > 0 ? 1 - padding : -1 + padding;
                        edgeY = edgeX / slope;
                    } else {
                        edgeY = dy > 0 ? 1 - padding : -1 + padding;
                        edgeX = edgeY * slope;
                    }

                    // Secondary clamp to ensure it doesn't leak
                    edgeX = Math.max(-1 + padding, Math.min(1 - padding, edgeX));
                    edgeY = Math.max(-1 + padding, Math.min(1 - padding, edgeY));

                    // For boss heads, ensure we supply a stable lifePercent (boss heads have infinite life)
                    const lifePercent = (limb.limbType === 'boss_head') 
                        ? 1.0 
                        : Math.max(0, limb.life / limb.maxLife);

                    offscreenHeads.push({
                        x: edgeX,
                        y: edgeY,
                        angle: -angle + Math.PI, // Offset to point outwards
                        lifePercent: lifePercent,
                        isBoss: limb.limbType === 'boss_head'
                    });
                }
            }
        });
        ui.updateIndicators(offscreenHeads);
        
    } else {
        // When paused or in menu, still allow camera orbit but no character movement
        inputManager.consumeDeltas();
        if (gameManager.state !== 'PLAYING') {
            updateCamera(delta, player ? player.root.position : null);
        }
    }

    // Update damage text projections
    ui.updateFloatingText(delta, camera);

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