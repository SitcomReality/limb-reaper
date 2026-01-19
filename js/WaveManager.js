export class WaveManager {
    constructor() {
        this.currentWave = 0;
    }

    getWaveConfig(waveNumber) {
        const isBossWave = waveNumber % 3 === 0;
        
        if (isBossWave) {
            return this.getBossWave(waveNumber);
        } else {
            return this.getNormalWave(waveNumber);
        }
    }

    getNormalWave(waveNumber) {
        const baseEnemies = 5 + Math.floor(waveNumber / 2);
        
        // Mix of enemy types based on wave
        const enemies = [];
        
        if (waveNumber === 1) {
            // First wave: all basic, spawn slowly
            for (let i = 0; i < 5; i++) {
                enemies.push({
                    type: 'basic',
                    delay: i * 2.0
                });
            }
        } else if (waveNumber < 5) {
            // Early waves: mostly basic, some fast
            for (let i = 0; i < baseEnemies; i++) {
                const type = Math.random() < 0.7 ? 'basic' : 'fast';
                enemies.push({
                    type: type,
                    delay: i * 1.5
                });
            }
        } else if (waveNumber < 10) {
            // Mid waves: mix of all types
            for (let i = 0; i < baseEnemies; i++) {
                const rand = Math.random();
                let type = 'basic';
                if (rand < 0.3) type = 'fast';
                else if (rand < 0.5) type = 'tank';
                
                enemies.push({
                    type: type,
                    delay: i * 1.0
                });
            }
        } else {
            // Late waves: harder enemies, faster spawns
            for (let i = 0; i < baseEnemies; i++) {
                const rand = Math.random();
                let type = 'tank';
                if (rand < 0.3) type = 'fast';
                else if (rand < 0.6) type = 'basic';
                
                enemies.push({
                    type: type,
                    delay: i * 0.7
                });
            }
        }
        
        return enemies;
    }

    getBossWave(waveNumber) {
        const numBosses = Math.max(1, Math.floor(waveNumber / 6));
        const enemies = [];
        
        // Spawn boss(es)
        for (let i = 0; i < numBosses; i++) {
            enemies.push({
                type: 'boss',
                delay: i * 3.0
            });
        }
        
        // Add some basic enemies as support
        const supportCount = Math.floor(waveNumber / 3);
        for (let i = 0; i < supportCount; i++) {
            enemies.push({
                type: Math.random() < 0.5 ? 'basic' : 'fast',
                delay: numBosses * 3.0 + i * 1.5
            });
        }
        
        return enemies;
    }

    startWave(waveNumber) {
        this.currentWave = waveNumber;
        return this.getWaveConfig(waveNumber);
    }
}