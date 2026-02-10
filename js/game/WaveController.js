import * as THREE from 'three';

/**
 * Handles the logic for wave timing, duration, and boss-phase freezing.
 */
export class WaveController {
    constructor(gameManager) {
        this.gm = gameManager;
        this.timer = 0;
        this.duration = 60;
        this.elapsed = 0;
        this.isBossWave = false;
        this.bossTimeFrozen = false;
    }

    reset(waveNumber) {
        this.timer = this.duration;
        this.elapsed = 0;
        this.isBossWave = waveNumber % 3 === 0;
        this.bossTimeFrozen = false;
    }

    update(delta) {
        if (this.gm.state !== 'PLAYING') return false;

        this.elapsed += delta;

        // Decrease timer, clamping at 0
        this.timer = Math.max(0, this.timer - delta);

        // If timer is 0, normal waves end immediately. 
        // Boss waves persist until the boss head is collected.
        if (this.timer <= 0 && !this.isBossWave) {
            this.timer = 0;
            return true; // Wave completed
        }

        return false;
    }
}