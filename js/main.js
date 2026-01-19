import * as THREE from 'three';
import { PlayerCharacter } from './PlayerCharacter.js';
import { GameManager } from './GameManager.js';
import { InputManager } from './InputManager.js';
import { UI } from './UI.js';

// --- Scene Setup ---
const scene = new THREE.Scene();
scene.background = new THREE.Color('#1a1a1a');
scene.fog = new THREE.Fog('#1a1a1a', 10, 40);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);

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

// --- Game Manager ---
const gameManager = new GameManager(scene);
const inputManager = new InputManager();
const ui = new UI(gameManager);

let player = null;

// Camera follows player
let cameraAzimuth = 0;
let cameraDistance = 15; // Increased default zoom distance
const minDistance = 5;
const maxDistance = 30;
const cameraTarget = new THREE.Vector3();

function updateCamera(delta, targetPos = null) {
    // Consume deltas even if no player to keep the state clean
    const deltas = inputManager.consumeDeltas();
    
    // Update azimuth and distance based on input
    cameraAzimuth += deltas.azimuth;
    cameraDistance += deltas.zoom;
    cameraDistance = THREE.MathUtils.clamp(cameraDistance, minDistance, maxDistance);

    // If we had any input, log the new camera state
    if (deltas.azimuth !== 0 || deltas.zoom !== 0) {
        console.log('[Camera] Updated Azimuth/Distance:', { azimuth: cameraAzimuth.toFixed(4), distance: cameraDistance.toFixed(4) });
    }

    // If no target provided and no player, we still want to see the camera move,
    // so fall back to world origin instead of returning early.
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
    
    // For debugging the "stuck" behavior, set the position directly so any
    // change in azimuth/zoom is immediately visible.
    camera.position.copy(cameraTarget);
    camera.lookAt(target.x, target.y + 1, target.z);
}

// --- Character Selection ---
ui.onCharacterSelect = (characterType) => {
    // Create player
    player = new PlayerCharacter(scene, characterType);
    gameManager.selectedCharacter = characterType;
    
    // Initial Camera Sync
    const height = cameraDistance * 0.8; 
    const radius = cameraDistance * 0.6;
    camera.position.set(
        player.root.position.x + Math.sin(cameraAzimuth) * radius,
        player.root.position.y + height,
        player.root.position.z + Math.cos(cameraAzimuth) * radius
    );
    
    // Start first wave
    gameManager.startWave();
    ui.showHUD();
    ui.updateWave(gameManager.waveNumber);
};

// --- Game State Updates ---
gameManager.onStateChange = (state) => {
    switch (state) {
        case 'CHARACTER_SELECT':
            ui.showCharacterSelect();
            break;
        case 'PLAYING':
            ui.showHUD();
            break;
        case 'GAME_OVER':
            ui.showGameOver({
                waves: gameManager.waveNumber,
                kills: gameManager.killCount
            });
            break;
    }
};

// --- Main Loop ---
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const time = clock.getElapsedTime();
    const delta = clock.getDelta();

    if (gameManager.state === 'PLAYING' && player) {
        // Input
        const moveDir = inputManager.getMoveDirection();
        player.setMoveDirection(moveDir.x, moveDir.y);

        // Debug: log when we think the player should be moving
        if (moveDir.x !== 0 || moveDir.y !== 0) {
            console.log('[Player] moveDir:', moveDir, 'position BEFORE:', {
                x: player.root.position.x.toFixed(3),
                y: player.root.position.y.toFixed(3),
                z: player.root.position.z.toFixed(3)
            });
        }
        
        // Update player
        player.updateCharacter(time, delta, gameManager.attackManager, gameManager.spawnManager.enemies, cameraAzimuth);
        
        // Debug: confirm that the player root actually moved this frame
        if (moveDir.x !== 0 || moveDir.y !== 0) {
            console.log('[Player] position AFTER:', {
                x: player.root.position.x.toFixed(3),
                y: player.root.position.y.toFixed(3),
                z: player.root.position.z.toFixed(3)
            });
        }
        
        // Update game manager
        gameManager.update(delta, player, time);
        
        // Update enemies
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

        // Debug: log camera position and distance while playing
        console.log('[Camera] position:', {
            x: camera.position.x.toFixed(3),
            y: camera.position.y.toFixed(3),
            z: camera.position.z.toFixed(3),
            distance: cameraDistance.toFixed(3),
            azimuth: cameraAzimuth.toFixed(3)
        });
        
        ui.updateHealth(player.currentHealth, player.stats.maxHealth);
        ui.updateKills(gameManager.killCount);
    } else if (gameManager.state === 'CHARACTER_SELECT') {
        // Allow user to rotate camera even in character select, 
        // using a dummy origin as the target
        updateCamera(delta, new THREE.Vector3(0, 0, 0));
    } else {
        // Still consume deltas in other states to avoid buildup
        inputManager.consumeDeltas();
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
ui.showCharacterSelect();
animate();