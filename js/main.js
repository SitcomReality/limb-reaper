import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'lil-gui';
import { Character } from './Character.js';
import { params } from './params.js';

// --- Scene Setup ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(params.backgroundColor);
// Add some fog for depth
scene.fog = new THREE.Fog(params.backgroundColor, 10, 40);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 3, 8);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 1, 0);

// --- Lighting ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1);
dirLight.position.set(5, 10, 7);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
scene.add(dirLight);

// --- Ground ---
const planeGeo = new THREE.PlaneGeometry(100, 100);
const planeMat = new THREE.MeshStandardMaterial({ color: params.groundColor });
const plane = new THREE.Mesh(planeGeo, planeMat);
plane.rotation.x = -Math.PI / 2;
plane.receiveShadow = true;
scene.add(plane);

// Grid helper for visual reference
const grid = new THREE.GridHelper(100, 100, 0x000000, 0x000000);
grid.material.opacity = 0.1;
grid.material.transparent = true;
scene.add(grid);

// --- Characters ---
let characters = [];

function updateCharacterCount() {
    const targetCount = Math.floor(params.numberOfCharacters);
    
    // Add if needed
    while (characters.length < targetCount) {
        // Arrange in a grid or spiral
        const i = characters.length;
        const row = Math.floor(i / 10);
        const col = i % 10;
        
        // Offset centering
        const x = (col - 5) * 2 + (Math.random() * 0.5);
        const z = (row - 5) * 2 + (Math.random() * 0.5);
        
        const char = new Character(scene, params, x, z);
        characters.push(char);
    }

    // Remove if needed
    while (characters.length > targetCount) {
        const char = characters.pop();
        char.dispose();
    }
}

// Initialize with default count
updateCharacterCount();

// --- UI (lil-gui) ---
const gui = new GUI({ title: 'Sandbox Controls' });

const fScene = gui.addFolder('Scene');
fScene.add(params, 'numberOfCharacters', 1, 500, 1).onChange(updateCharacterCount).name('Character Count');
fScene.addColor(params, 'backgroundColor').onChange(c => { scene.background.set(c); scene.fog.color.set(c); });
fScene.addColor(params, 'groundColor').onChange(c => plane.material.color.set(c));

const fGeo = gui.addFolder('Geometry');
fGeo.add(params, 'headScale', 0.5, 2.0);
fGeo.add(params, 'torsoWidth', 0.5, 2.0);
fGeo.add(params, 'torsoHeight', 0.5, 2.0);
fGeo.add(params, 'limbWidth', 0.5, 2.0);
fGeo.add(params, 'limbLength', 0.5, 2.0);

const fStyle = gui.addFolder('Appearance');
fStyle.addColor(params, 'skinColor');
fStyle.addColor(params, 'shirtColor');
fStyle.addColor(params, 'pantsColor');
fStyle.addColor(params, 'outlineColor');
fStyle.add(params, 'outlineThickness', 0.0, 0.1);

const fAnim = gui.addFolder('Animation State');
fAnim.add(params, 'animationState', ['Idle', 'Walk', 'Run']);

const fWalk = gui.addFolder('Tuning: Walk');
fWalk.add(params, 'walkSpeed', 1, 20);
fWalk.add(params, 'walkStride', 0.1, 2);
fWalk.add(params, 'walkArmSwing', 0, 2);
fWalk.add(params, 'walkHipBob', 0, 0.5);

const fRun = gui.addFolder('Tuning: Run');
fRun.add(params, 'runSpeed', 1, 20);
fRun.add(params, 'runStride', 0.1, 2);
fRun.add(params, 'runArmSwing', 0, 2);
fRun.add(params, 'runHipBob', 0, 0.5);

gui.add(params, 'savePreset').name('Save Preset to Console');

// --- Main Loop ---
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const time = clock.getElapsedTime();
    const delta = clock.getDelta();

    controls.update();

    // Update all characters
    for (const char of characters) {
        char.update(time);
    }

    renderer.render(scene, camera);
}

// --- Resize Handler ---
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();