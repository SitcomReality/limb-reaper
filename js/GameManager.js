import { WaveManager } from './WaveManager.js';
import { SpawnManager } from './SpawnManager.js';

export class GameManager {
    constructor(scene) {
        this.scene = scene;
        this.state = 'CHARACTER_SELECT'; // CHARACTER_SELECT, PLAYING, WAVE_COMPLETE, UPGRADING, GAME_OVER
        this.waveNumber = 0;
        this.killCount = 0;
        this.selectedCharacter = null;
        this.isPaused = false;
        this.waveStartTime = 0;
        
        this.waveManager = new WaveManager();
        this.spawnManager = new SpawnManager(scene);
    }

    setState(newState) {
        this.state = newState;
        this.onStateChange?.(newState);
    }

    startWave() {
        this.waveNumber++;
        this.waveStartTime = performance.now();
        
        // Get wave configuration and queue spawns
        const waveConfig = this.waveManager.startWave(this.waveNumber);
        waveConfig.forEach(spawn => {
            this.spawnManager.queueSpawn(spawn.type, spawn.delay);
        });
        
        this.setState('PLAYING');
    }

    completeWave() {
        this.setState('WAVE_COMPLETE');
        // Auto-start next wave after brief delay
        setTimeout(() => this.startWave(), 2000);
    }

    gameOver() {
        this.setState('GAME_OVER');
        this.spawnManager.clear();
    }

    incrementKills() {
        this.killCount++;
    }

    update(delta, playerPos) {
        if (this.state !== 'PLAYING') return;
        
        // Update spawn manager
        this.spawnManager.update(delta, playerPos);
        
        // Check wave completion
        const activeEnemies = this.spawnManager.getActiveEnemies();
        if (activeEnemies.length === 0 && this.spawnManager.spawnQueue.length === 0) {
            this.completeWave();
        }
    }

    getEnemies() {
        return this.spawnManager.enemies;
    }
}