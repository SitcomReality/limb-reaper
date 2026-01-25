import * as THREE from 'three';
import { EnemyCharacter } from './EnemyCharacter.js';
import { ENEMY_TYPES } from './configs/EnemyConfigs.js';

export class SpawnManager {
    constructor(scene) {
        this.scene = scene;
        this.enemies = [];
        this.spawnQueue = [];
        this.spawnTimer = 0;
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