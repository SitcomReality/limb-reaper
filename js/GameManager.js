import * as THREE from 'three';
import { WaveManager } from './WaveManager.js';
import { SpawnManager } from './SpawnManager.js';
import { AttackManager } from './AttackManager.js';
import { ParticleManager } from './ParticleManager.js';
import { PhysicsLimb } from './PhysicsLimb.js';
import { UpgradeManager } from './UpgradeManager.js';

export class GameManager {
    constructor(scene) {
        this.scene = scene;
        this.state = 'CHARACTER_SELECT'; // CHARACTER_SELECT, PLAYING, WAVE_COMPLETE, UPGRADING, GAME_OVER
        this.waveNumber = 0;
        this.killCount = 0;
        this.selectedCharacter = null;
        this.isPaused = false;
        this.waveStartTime = 0;
        
        this.waveManager = new WaveManager();
        this.spawnManager = new SpawnManager(scene);
        this.attackManager = new AttackManager(scene);
        this.particleManager = new ParticleManager(scene);
        this.upgradeManager = new UpgradeManager();
        this.limbs = [];

        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.sounds = {};
        this.loadSounds();
    }

    async loadSounds() {
        const soundFiles = ['hit.mp3', 'sever.mp3', 'explode.mp3'];
        for (const file of soundFiles) {
            try {
                const response = await fetch(file);
                const arrayBuffer = await response.arrayBuffer();
                this.sounds[file] = await this.audioContext.decodeAudioData(arrayBuffer);
            } catch (e) {
                console.warn(`Failed to load sound: ${file}`);
            }
        }
    }

    playSound(name) {
        if (!this.sounds[name]) return;
        const source = this.audioContext.createBufferSource();
        source.buffer = this.sounds[name];
        source.connect(this.audioContext.destination);
        source.start(0);
    }

    setState(newState) {
        this.state = newState;
        this.onStateChange?.(newState);
    }

    startWave() {
        this.waveNumber++;
        this.waveStartTime = performance.now();
        
        // Get wave configuration and queue spawns
        const waveConfig = this.waveManager.startWave(this.waveNumber);
        waveConfig.forEach(spawn => {
            this.spawnManager.queueSpawn(spawn.type, spawn.delay);
        });
        
        this.setState('PLAYING');
    }

    completeWave() {
        this.setState('WAVE_COMPLETE');
        
        // Show upgrade screen
        const isBossWave = this.waveNumber % 3 === 0;
        const upgrades = this.upgradeManager.getRandomUpgrades(3, isBossWave);
        this.onShowUpgrades?.(upgrades, isBossWave);
    }
    
    selectUpgrade(upgradeId, player) {
        const result = this.upgradeManager.applyUpgrade(player, upgradeId);
        this.setState('PLAYING');
        
        // Brief delay then start next wave
        setTimeout(() => this.startWave(), 500);
        return result;
    }

    gameOver() {
        this.setState('GAME_OVER');
        this.spawnManager.clear();
    }

    incrementKills() {
        this.killCount++;
    }

    update(delta, player, time) {
        if (this.state !== 'PLAYING') return;
        
        const playerPos = player.root.position;

        // Update spawn manager
        this.spawnManager.update(delta, playerPos);
        
        // Update attacks
        this.attackManager.update(delta, this.spawnManager.enemies, player, (enemy, attack) => {
            // Apply crit chance
            let damage = attack.damage;
            if (player.abilities?.critChance && Math.random() < player.abilities.critChance) {
                damage *= 2;
            }
            
            const result = enemy.takeDamage(damage);
            this.particleManager.spawnBlood(attack.position, 5);
            this.playSound('hit.mp3');

            // Life leech
            if (player.abilities?.lifeLeech) {
                player.heal(damage * player.abilities.lifeLeech);
            }

            // Explosion ability
            if (player.abilities?.explosionRadius && result.isDead) {
                this.applyExplosion(enemy.root.position, player.abilities.explosionRadius, damage * 0.5);
            }

            if (result.severed) {
                this.spawnLimb(result.severed);
                this.playSound('sever.mp3');
            }

            if (result.isDead) {
                this.onEnemyKilled(enemy);
            }
        }, player.abilities?.piercing);

        // Update particles
        this.particleManager.update(delta);

        // Update limbs
        for (let i = this.limbs.length - 1; i >= 0; i--) {
            if (!this.limbs[i].update(delta)) {
                this.limbs[i].dispose();
                this.limbs.splice(i, 1);
            }
        }
        
        // Check wave completion
        const activeEnemies = this.spawnManager.getActiveEnemies();
        if (activeEnemies.length === 0 && this.spawnManager.spawnQueue.length === 0) {
            this.completeWave();
        }
    }
    
    applyExplosion(position, radius, damage) {
        this.spawnManager.enemies.forEach(enemy => {
            if (enemy.state !== 'ACTIVE') return;
            const dist = enemy.root.position.distanceTo(position);
            if (dist < radius) {
                const result = enemy.takeDamage(damage);
                this.particleManager.spawnBlood(enemy.root.position.clone().add(new THREE.Vector3(0, 1, 0)), 3);
                if (result.isDead) {
                    this.onEnemyKilled(enemy);
                }
            }
        });
    }

    spawnLimb(limbData) {
        const force = new THREE.Vector3(
            (Math.random() - 0.5) * 10,
            Math.random() * 10 + 5,
            (Math.random() - 0.5) * 10
        );
        const limb = new PhysicsLimb(this.scene, limbData.geometry, limbData.material, limbData.worldPosition, force);
        this.limbs.push(limb);
    }

    onEnemyKilled(enemy) {
        this.killCount++;
        this.playSound('explode.mp3');
        this.particleManager.spawnBlood(enemy.root.position.clone().add(new THREE.Vector3(0, 0.5, 0)), 15);
        
        // Sever all remaining parts
        ['head', 'lArm', 'rArm', 'lLeg', 'rLeg'].forEach(partName => {
            const data = enemy.severPart(partName);
            if (data) this.spawnLimb(data);
        });

        setTimeout(() => {
            this.spawnManager.removeEnemy(enemy);
        }, 100);
    }

    getEnemies() {
        return this.spawnManager.enemies;
    }
}