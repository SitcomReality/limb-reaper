import * as THREE from 'three';
import { EnemyCharacter } from './enemies/core/EnemyCharacter.js';

export class SpawnManager {
    constructor(scene) {
        this.scene = scene;
        this.enemies = [];
        this.spawnQueue = [];
        this.spawnTimer = 0;
        this.waveModifiers = null;
        this.waveNumber = 1;
    }

    setWaveNumber(waveNumber) {
        this.waveNumber = Math.max(1, waveNumber || 1);
    }

    setWaveModifiers(mods) {
        this.waveModifiers = mods || null;
    }

    applyWaveModifiers(enemy) {
        if (!enemy) return;
        const wave = this.waveNumber || 1;
        const mods = this.waveModifiers;

        // Ordinary enemies grow with the night. Bosses carry their own stats.
        if (!enemy.type.startsWith('boss')) {
            const healthMult = 1 + 0.09 * (wave - 1);
            const damageMult = 1 + 0.06 * (wave - 1);
            enemy.stats.maxHealth = Math.round(enemy.stats.maxHealth * healthMult);
            enemy.currentHealth = enemy.stats.maxHealth;
            enemy.stats.damage *= damageMult;
            enemy.stats.worth = Math.round(enemy.stats.worth * (1 + 0.05 * (wave - 1)));
        }

        if (!mods) return;
        if (mods.enemySpeedMult) enemy.stats.moveSpeed *= mods.enemySpeedMult;
        if (mods.enemyDamageMult) enemy.stats.damage *= mods.enemyDamageMult;
        if (mods.enemyHealthMult) {
            enemy.stats.maxHealth = Math.round(enemy.stats.maxHealth * mods.enemyHealthMult);
            enemy.currentHealth = enemy.stats.maxHealth;
        }
        if (mods.severBonus) enemy.severBonus = (enemy.severBonus || 0) + mods.severBonus;
    }

    queueSpawn(enemyType, delay = 0) {
        this.spawnQueue.push({
            type: enemyType,
            delay: delay,
            timer: 0
        });
    }

    spawnEnemy(enemyType, playerPos) {
        // Random angle around player
        const angle = Math.random() * Math.PI * 2;
        
        // Distance between min and max (off-screen)
        const minDist = 12;
        const maxDist = 15;
        const distance = minDist + Math.random() * (maxDist - minDist);
        
        // Calculate spawn position
        const x = playerPos.x + Math.cos(angle) * distance;
        const z = playerPos.z + Math.sin(angle) * distance;
        
        const enemy = new EnemyCharacter(this.scene, enemyType, x, z);
        this.applyWaveModifiers(enemy);
        this.enemies.push(enemy);
        return enemy;
    }

    update(delta, playerPos) {
        // Process spawn queue
        for (let i = this.spawnQueue.length - 1; i >= 0; i--) {
            const spawn = this.spawnQueue[i];
            spawn.timer += delta;
            
            if (spawn.timer >= spawn.delay) {
                this.spawnEnemy(spawn.type, playerPos);
                this.spawnQueue.splice(i, 1);
            }
        }
    }

    /**
     * Instantly spawns everything remaining in the queue.
     * Used to snap-spawn the boss when the timer hits zero.
     */
    forceSpawnRemaining(playerPos) {
        while (this.spawnQueue.length > 0) {
            const spawn = this.spawnQueue.shift();
            this.spawnEnemy(spawn.type, playerPos);
        }
    }

    getActiveEnemies() {
        return this.enemies.filter(e => e.state !== 'DEAD');
    }

    removeEnemy(enemy, shadowManager) {
        const index = this.enemies.indexOf(enemy);
        if (index > -1) {
            this.enemies.splice(index, 1);
            enemy.dispose(shadowManager);
        }
    }

    clear(shadowManager) {
        this.enemies.forEach(enemy => enemy.dispose(shadowManager));
        this.enemies = [];
        this.spawnQueue = [];
    }

    stopSpawning() {
        this.spawnQueue = [];
    }
}