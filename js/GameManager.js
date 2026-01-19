import * as THREE from 'three';
import { WaveManager } from './WaveManager.js';
import { SpawnManager } from './SpawnManager.js';
import { AttackManager } from './AttackManager.js';
import { ParticleManager } from './ParticleManager.js';
import { PhysicsLimb } from './PhysicsLimb.js';
import { UpgradeManager } from './UpgradeManager.js';

export class GameManager {
    constructor(scene, audioManager, saveManager) {
        this.scene = scene;
        this.audioManager = audioManager;
        this.saveManager = saveManager;
        
        this.state = 'START_MENU'; // START_MENU, CHARACTER_SELECT, PLAYING, PAUSED, WAVE_COMPLETE, UPGRADING, GAME_OVER
        this.waveNumber = 0;
        this.killCount = 0;
        this.selectedCharacter = null;
        this.waveStartTime = 0;
        
        this.waveManager = new WaveManager();
        this.spawnManager = new SpawnManager(scene);
        this.attackManager = new AttackManager(scene);
        this.particleManager = new ParticleManager(scene);
        this.upgradeManager = new UpgradeManager();
        this.limbs = [];
        this.headsCollected = 0;
        this.headsRequired = 0;
    }

    setState(newState) {
        this.state = newState;
        this.onStateChange?.(newState);
    }

    // --- Save/Load Logic ---
    saveGame(player) {
        if (!player) return;
        
        const data = {
            waveNumber: this.waveNumber,
            killCount: this.killCount,
            characterType: player.type,
            stats: player.stats,
            currentHealth: player.currentHealth,
            abilities: player.abilities,
            upgrades: this.upgradeManager.appliedUpgrades
        };
        
        this.saveManager.save(data);
    }

    loadGame() {
        const data = this.saveManager.load();
        if (!data) return null;
        
        this.waveNumber = data.waveNumber;
        this.killCount = data.killCount;
        this.selectedCharacter = data.characterType;
        this.upgradeManager.appliedUpgrades = data.upgrades || [];
        
        // Return data needed to reconstruct player
        return data;
    }

    startNewGame(characterType) {
        this.saveManager.deleteSave();
        this.waveNumber = 0;
        this.killCount = 0;
        this.upgradeManager = new UpgradeManager();
        this.selectedCharacter = characterType;
        
        this.startWave();
    }

    // --- Gameplay Flow ---

    startWave() {
        this.waveNumber++;
        this.waveStartTime = performance.now();
        this.headsCollected = 0;
        
        const waveConfig = this.waveManager.startWave(this.waveNumber);
        this.headsRequired = waveConfig.length;

        waveConfig.forEach(spawn => {
            this.spawnManager.queueSpawn(spawn.type, spawn.delay);
        });
        
        this.setState('PLAYING');
    }

    pauseGame() {
        if (this.state === 'PLAYING') {
            this.setState('PAUSED');
        }
    }

    resumeGame() {
        if (this.state === 'PAUSED') {
            this.setState('PLAYING');
        }
    }

    completeWave(player) {
        this.setState('WAVE_COMPLETE');
        this.saveGame(player);
        
        const isBossWave = this.waveNumber % 3 === 0;
        const upgrades = this.upgradeManager.getRandomUpgrades(3, isBossWave);
        this.onShowUpgrades?.(upgrades, isBossWave);
    }
    
    selectUpgrade(upgradeId, player) {
        const result = this.upgradeManager.applyUpgrade(player, upgradeId);
        this.saveGame(player);
        
        // Show brief result then start next wave
        setTimeout(() => {
            this.startWave();
        }, 500);
        return result;
    }

    gameOver() {
        this.setState('GAME_OVER');
        this.saveManager.deleteSave();
        this.spawnManager.clear();
    }

    // --- Updates ---

    update(delta, player, time) {
        if (this.state !== 'PLAYING') return;
        
        const playerPos = player.root.position;

        // Update Managers
        this.spawnManager.update(delta, playerPos);
        
        this.attackManager.update(delta, this.spawnManager.enemies, player, (enemy, attack) => {
            this.handleAttackHit(player, enemy, attack);
        }, player.abilities?.piercing);

        this.particleManager.update(delta);

        // Update limbs
        for (let i = this.limbs.length - 1; i >= 0; i--) {
            if (!this.limbs[i].update(delta)) {
                this.limbs[i].dispose();
                this.limbs.splice(i, 1);
            }
        }
        
        // Check for head collection
        for (let i = this.limbs.length - 1; i >= 0; i--) {
            const limb = this.limbs[i];
            if (limb.isCollectible && !limb.isCollected) {
                const dist = playerPos.distanceTo(limb.mesh.position);
                if (dist < 1.5) {
                    limb.isCollected = true;
                    this.headsCollected++;
                    this.audioManager.playSound('hit', 0.5); // Feedback sound
                }
            }
        }

        // Check wave completion: Enemies dead AND heads collected
        const activeEnemies = this.spawnManager.getActiveEnemies();
        if (activeEnemies.length === 0 && 
            this.spawnManager.spawnQueue.length === 0 && 
            this.headsCollected >= this.headsRequired) {
            this.completeWave(player);
        }
    }
    
    spawnLimb(limbData, isCollectible = false) {
        const force = new THREE.Vector3(
            (Math.random() - 0.5) * 10,
            Math.random() * 10 + 5,
            (Math.random() - 0.5) * 10
        );
        const limb = new PhysicsLimb(this.scene, limbData.geometry, limbData.material, limbData.worldPosition, force, isCollectible);
        this.limbs.push(limb);
    }

    handleAttackHit(player, enemy, attack) {
        // Crit Check
        let damage = attack.damage;
        if (player.abilities?.critChance && Math.random() < player.abilities.critChance) {
            damage *= 2;
            // Could add critical hit sound/visual here
        }
        
        const result = enemy.takeDamage(damage);
        this.particleManager.spawnBlood(attack.position, 5);
        this.audioManager.playSound('hit', 0.2);

        // Life leech
        if (player.abilities?.lifeLeech) {
            player.heal(damage * player.abilities.lifeLeech);
        }

        // Explosion ability
        if (player.abilities?.explosionRadius && result.isDead) {
            this.applyExplosion(enemy.root.position, player.abilities.explosionRadius, damage * 0.5);
        }

        // Severing
        if (result.severed) {
            this.spawnLimb(result.severed);
            this.audioManager.playSound('sever', 0.1);
        }

        if (result.isDead) {
            this.onEnemyKilled(enemy);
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
        this.audioManager.playSound('explode', 0.5); // Use explode sound for ability too
    }

    onEnemyKilled(enemy) {
        this.killCount++;
        this.audioManager.playSound('explode', 0.3);
        this.particleManager.spawnBlood(enemy.root.position.clone().add(new THREE.Vector3(0, 0.5, 0)), 15);
        
        // Sever all remaining parts
        ['head', 'lArm', 'rArm', 'lLeg', 'rLeg'].forEach(partName => {
            const data = enemy.severPart(partName);
            if (data) {
                // Only the head is a collectible
                const isHead = (partName === 'head');
                this.spawnLimb(data, isHead);
            }
        });

        setTimeout(() => {
            this.spawnManager.removeEnemy(enemy);
        }, 100);
    }

    getEnemies() {
        return this.spawnManager.enemies;
    }
}