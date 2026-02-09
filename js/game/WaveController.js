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

        if (!this.isBossWave || !this.bossTimeFrozen) {
            this.timer -= delta;
        }

        // Freeze timer after 60s in boss waves until boss dies
        if (this.isBossWave && !this.bossTimeFrozen && this.elapsed >= 60) {
            this.bossTimeFrozen = true;
        }

        if (this.timer <= 0) {
            // Conclude if it's a normal wave or if the timer has slipped into negatives
            if (!this.isBossWave || this.timer < 0) {
                this.timer = 0;
                return true; // Wave completed
            }
        }
        return false;
    }
}