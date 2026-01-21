export class WaveManager {
    constructor() {
        this.currentWave = 0;
    }

    startWave(waveNumber) {
        this.currentWave = waveNumber;
        return this.generateWaveSchedule(waveNumber);
    }

    generateWaveSchedule(waveNumber) {
        const enemies = [];
        const isBossWave = waveNumber % 3 === 0;
        const duration = 90;
        const bossDelay = 60;
        
        // Calculate spawn rate based on wave number
        // Start slower, get faster
        // Base spawn interval decreases as wave increases
        const baseInterval = Math.max(0.5, 3.0 - (waveNumber * 0.15));
        
        let currentTime = 0;
        
        while (currentTime < duration) {
            // determine spawn density at this time
            // 0-30s: ramping up
            // 30-60s: peak
            // 60-90s: cooldown
            let currentInterval = baseInterval;
            
            if (currentTime < 30) {
                currentInterval = baseInterval * (1.5 - (currentTime / 60)); // 1.5x down to 1.0x
            } else if (currentTime < 60) {
                currentInterval = baseInterval * 0.8; // Peak intensity
            } else {
                currentInterval = baseInterval * 1.2; // Cooldown
            }

            // If boss is active (after main boss arrival on boss wave), reduce trash spawns
            if (isBossWave && currentTime >= bossDelay && currentTime < duration) {
                currentInterval *= 2.0;
            }

            currentTime += currentInterval;
            if (currentTime >= duration) break;

            // Pick enemy type
            const type = this.pickEnemyType(waveNumber);
            enemies.push({
                type: type,
                delay: currentTime
            });
        }

        // Add Boss on boss waves
        if (isBossWave) {
            const numBosses = 1 + Math.floor((waveNumber - 3) / 6);

            // Main boss at 60s
            enemies.push({
                type: 'boss',
                delay: bossDelay
            });

            // Any additional bosses become weaker mini-bosses that arrive slightly earlier
            for (let i = 1; i < numBosses; i++) {
                const miniDelay = Math.max(10, bossDelay - 10 - (i - 1) * 5);
                enemies.push({
                    type: 'boss_mini',
                    delay: miniDelay
                });
            }
        }

        // Sort by delay
        enemies.sort((a, b) => a.delay - b.delay);
        
        return enemies;
    }

    pickEnemyType(waveNumber) {
        const rand = Math.random();
        
        if (waveNumber === 1) return 'basic';
        
        if (waveNumber < 4) {
            if (rand < 0.2) return 'fast';
            return 'basic';
        }
        
        if (waveNumber < 8) {
            if (rand < 0.15) return 'tank';
            if (rand < 0.4) return 'fast';
            return 'basic';
        }
        
        // High waves
        if (rand < 0.25) return 'tank';
        if (rand < 0.5) return 'fast';
        return 'basic';
    }
}