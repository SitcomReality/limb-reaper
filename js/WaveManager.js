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
        const duration = 60;
        const bossDelay = 60;
        
        const baseInterval = Math.max(0.4, 3.0 - (waveNumber * 0.15));
        let currentTime = 0;
        
        while (currentTime < duration) {
            let currentInterval = baseInterval;
            if (currentTime < 30) currentInterval = baseInterval * (1.5 - (currentTime / 60));
            else if (currentTime < 60) currentInterval = baseInterval * 0.8;
            else currentInterval = baseInterval * 1.2;

            if (isBossWave && currentTime >= bossDelay && currentTime < duration) {
                currentInterval *= 2.0;
            }

            currentTime += currentInterval;
            if (currentTime >= duration) break;

            const type = this.pickEnemyType(waveNumber);
            enemies.push({ type: type, delay: currentTime });
        }

        if (isBossWave) {
            const numBosses = 1 + Math.floor((waveNumber - 3) / 6);
            
            let bossType = 'boss';
            if (waveNumber === 6) bossType = 'boss_summoner';
            else if (waveNumber === 9) bossType = 'boss_teleport';
            else if (waveNumber === 12) bossType = 'boss_shield';
            else if (waveNumber > 12) {
                const types = ['boss', 'boss_summoner', 'boss_teleport', 'boss_shield'];
                bossType = types[Math.floor(Math.random() * types.length)];
            }

            enemies.push({ type: bossType, delay: bossDelay });

            for (let i = 1; i < numBosses; i++) {
                const miniDelay = Math.max(10, bossDelay - 10 - (i - 1) * 5);
                enemies.push({ type: 'boss_mini', delay: miniDelay });
            }
        }

        enemies.sort((a, b) => a.delay - b.delay);
        return enemies;
    }

    pickEnemyType(waveNumber) {
        const rand = Math.random();
        if (waveNumber === 1) return 'basic';
        if (waveNumber < 4) {
            if (rand < 0.2) return 'fast';
            if (rand < 0.25) return 'ranged_1';
            return 'basic';
        }
        if (waveNumber < 8) {
            if (rand < 0.15) return 'tank';
            if (rand < 0.35) return 'fast';
            if (rand < 0.45) return 'ranged_1';
            if (rand < 0.50) return 'bomber';
            return 'basic';
        }
        if (rand < 0.20) return 'tank';
        if (rand < 0.40) return 'fast';
        if (rand < 0.55) return 'ranged_1';
        if (rand < 0.65) return 'ranged_2';
        if (rand < 0.75) return 'bomber';
        return 'basic';
    }
}