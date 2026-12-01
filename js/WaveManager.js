import { RunManager } from './game/RunManager.js';

export class WaveManager {
    constructor() {
        this.currentWave = 0;
    }

    startWave(waveNumber, durationOverride = null) {
        this.currentWave = waveNumber;
        return this.generateWaveSchedule(waveNumber, durationOverride);
    }

    /**
     * Wave length in seconds. Wave 1 is a short, action-dense teaser so the
     * first forge (and first build decision) lands ~20s into the run.
     */
    static waveDuration(waveNumber) {
        return RunManager.waveDuration(waveNumber);
    }

    generateWaveSchedule(waveNumber, durationOverride = null) {
        const enemies = [];
        const isBossWave = RunManager.isBossWave(waveNumber);
        const duration = durationOverride || WaveManager.waveDuration(waveNumber);
        const bossDelay = duration;

        const baseInterval = Math.max(1.0, 3.0 - (waveNumber * 0.15));

        // First enemy lands almost immediately, with a brisk-but-fair
        // opening burst so minute one never idles.
        let currentTime = 0;
        const spawnCutoff = duration - 1;

        while (currentTime < spawnCutoff) {
            let currentInterval;
            if (currentTime < 10) currentInterval = 1.6;
            else if (currentTime < 30) currentInterval = baseInterval * (1.1 - (currentTime / 120));
            else currentInterval = baseInterval * 0.8;

            currentTime += currentInterval;
            if (currentTime >= spawnCutoff) break;

            const type = this.pickEnemyType(waveNumber);
            enemies.push({ type: type, delay: currentTime });
        }

        if (isBossWave) {
            // Exactly one appointment. The Last Sheaf enrages and summons
            // its own adds at half health, so it does not need a second boss.
            enemies.push({ type: RunManager.bossTypeFor(waveNumber), delay: bossDelay });
        }

        enemies.sort((a, b) => a.delay - b.delay);
        return enemies;
    }

    pickEnemyType(waveNumber) {
        const rand = Math.random();
        if (waveNumber === 1) return 'basic';
        if (waveNumber < 4) {
            if (rand < 0.18) return 'fast';
            if (rand < 0.23) return 'ranged_1';
            if (rand < 0.25) return 'arachnid'; // first glimpse of the multi-limbed
            return 'basic';
        }
        if (waveNumber < 8) {
            if (rand < 0.12) return 'tank';
            if (rand < 0.27) return 'fast';
            if (rand < 0.37) return 'ranged_1';
            if (rand < 0.42) return 'bomber';
            if (rand < 0.52) return 'arachnid';
            if (rand < 0.62) return 'centipede';
            return 'basic';
        }
        if (rand < 0.15) return 'tank';
        if (rand < 0.30) return 'fast';
        if (rand < 0.42) return 'ranged_1';
        if (rand < 0.50) return 'ranged_2';
        if (rand < 0.57) return 'bomber';
        if (rand < 0.66) return 'arachnid';
        if (rand < 0.74) return 'centipede';
        if (rand < 0.81) return 'octopus';
        if (rand < 0.87) return 'centaur';
        return 'basic';
    }
}