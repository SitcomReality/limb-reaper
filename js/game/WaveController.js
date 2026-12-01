import { WaveManager } from '../WaveManager.js';
import { RunManager } from './RunManager.js';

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

    reset(waveNumber, durationOverride = null) {
        const omenBonus = this.gm.omenManager?.durationBonus || 0;
        this.duration = (durationOverride !== null && durationOverride !== undefined)
            ? durationOverride
            : WaveManager.waveDuration(waveNumber) + omenBonus;
        this.timer = this.duration;
        this.elapsed = 0;
        this.isBossWave = RunManager.isBossWave(waveNumber);
        this.bossTimeFrozen = false;
    }

    update(delta) {
        if (this.gm.state !== 'PLAYING') return false;

        this.elapsed += delta;

        // Decrease timer, clamping at 0
        const prevTimer = this.timer;
        this.timer = Math.max(0, this.timer - delta);

        // If timer is 0, normal waves end immediately. 
        // Boss waves persist until the boss head is collected.
        if (this.timer <= 0) {
            this.timer = 0;
            
            // On the frame the timer hits 0 in a boss wave, force the spawn manager to flush the queue
            // to ensure the boss appears exactly when the skull icon shows up.
            if (this.isBossWave && prevTimer > 0) {
                this.gm.spawnManager.forceSpawnRemaining(this.gm.player.root.position);
            }

            if (!this.isBossWave) {
                return true; // Wave completed
            }
        }

        return false;
    }
}