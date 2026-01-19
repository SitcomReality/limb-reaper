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
grid.material.opacity = 0.3;
grid.material.transparent = true;
scene.add(grid);

// --- Game Manager ---
const gameManager = new GameManager(scene);
const inputManager = new InputManager();
const ui = new UI(gameManager);

let player = null;

// Camera follows player
const cameraOffset = new THREE.Vector3(0, 8, 6);
const cameraTarget = new THREE.Vector3();

function updateCamera(delta) {
    if (!player) return;
    
    // Target position
    cameraTarget.copy(player.root.position).add(cameraOffset);
    
    // Smooth follow
    camera.position.lerp(cameraTarget, 5 * delta);
    camera.lookAt(player.root.position.x, player.root.position.y + 1, player.root.position.z);
}

// --- Character Selection ---
ui.onCharacterSelect = (characterType) => {
    // Create player
    player = new PlayerCharacter(scene, characterType);
    gameManager.selectedCharacter = characterType;
    
    // Position camera
    camera.position.copy(player.root.position).add(cameraOffset);
    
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
        
        // Update player (movement + auto-attack)
        player.updateCharacter(time, delta, gameManager.attackManager, gameManager.spawnManager.enemies);
        
        // Update game manager (spawns, waves, attacks, particles, gore)
        gameManager.update(delta, player, time);
        
        // Update enemies
        const enemies = gameManager.getEnemies();
        enemies.forEach(enemy => {
            enemy.updateEnemy(time, delta, player.root.position);
            
            // Basic melee damage to player
            const dist = enemy.root.position.distanceTo(player.root.position);
            if (enemy.state === 'ACTIVE' && dist < 1.2) {
                if (player.takeDamage(enemy.stats.damage * delta)) {
                    gameManager.gameOver();
                }
            }
        });
        
        // Update camera
        updateCamera(delta);
        
        // Update UI
        ui.updateHealth(player.currentHealth, player.stats.maxHealth);
        ui.updateKills(gameManager.killCount);
    } else if (gameManager.state === 'CHARACTER_SELECT') {
        // Idle camera movement for character select
        camera.position.x = Math.sin(time * 0.3) * 2;
        camera.position.y = 6;
        camera.position.z = 8 + Math.cos(time * 0.3) * 2;
        camera.lookAt(0, 1, 0);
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