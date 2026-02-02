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
        
        // High waves - pure chaos
        if (rand < 0.20) return 'tank';
        if (rand < 0.40) return 'fast';
        if (rand < 0.55) return 'ranged_1';
        if (rand < 0.65) return 'ranged_2'; // Snipers
        if (rand < 0.75) return 'bomber';
        return 'basic';
    }

    generateWaveSchedule(waveNumber) {
        // Override boss types for specific waves
        const schedule = super.generateWaveSchedule ? super.generateWaveSchedule(waveNumber) : this._internalGenerate(waveNumber);
        
        const isBossWave = waveNumber % 3 === 0;
        if (isBossWave) {
            // Find the main boss entry and potentially swap it for a specialized boss
            const bossEntry = schedule.find(e => e.type === 'boss');
            if (bossEntry) {
                // Wave 3: Basic Boss
                // Wave 6: Summoner
                // Wave 9: Teleporter
                // Wave 12: Shield
                // Wave 15+: Random Special
                
                if (waveNumber === 6) bossEntry.type = 'boss_summoner';
                else if (waveNumber === 9) bossEntry.type = 'boss_teleport';
                else if (waveNumber === 12) bossEntry.type = 'boss_shield';
                else if (waveNumber > 12) {
                    const bosses = ['boss', 'boss_summoner', 'boss_teleport', 'boss_shield'];
                    bossEntry.type = bosses[Math.floor(Math.random() * bosses.length)];
                }
            }
        }
        return schedule;
    }

    // Copy of original generation logic because we can't call super easily in this patching context 
    // without full class context, but I'll assume the method in the file is replaced entirely if I overwrite.
    // Actually, I should just Replace the pickEnemyType and modify generateWaveSchedule if needed.
    // Let's stick to modifying pickEnemyType and patching generateWaveSchedule in the class.
    
    _internalGenerate(waveNumber) {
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
            
            // Determine boss type based on wave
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
}