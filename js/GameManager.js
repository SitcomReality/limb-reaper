import * as THREE from 'three';
import { WaveManager } from './WaveManager.js';
import { SpawnManager } from './SpawnManager.js';
import { AttackManager } from './AttackManager.js';
import { ParticleManager } from './ParticleManager.js';
import { UpgradeManager } from './UpgradeManager.js';
import { ShadowManager } from './ShadowManager.js';

import { CombatHandler } from './game/CombatHandler.js';
import { LimbHandler } from './game/LimbHandler.js';
import { UpgradeHandler } from './game/UpgradeHandler.js';
import { FXManager } from './FXManager.js';

export class GameManager {
    constructor(scene, audioManager, saveManager, shadowManager = null, environmentManager = null) {
        this.scene = scene;
        this.audioManager = audioManager;
        this.saveManager = saveManager;
        this.shadowManager = shadowManager || new ShadowManager(scene);
        this.environmentManager = environmentManager;
        this.ui = null; // Set via main.js
        
        this.state = 'START_MENU';
        this.waveNumber = 0;
        this.killCount = 0;
        this.selectedCharacter = null;
        this.waveStartTime = 0;
        this.currentOffers = []; // Persist offers for save/load
        
        this.runStats = this.createEmptyRunStats();

        this.waveManager = new WaveManager();
        this.spawnManager = new SpawnManager(scene);
        this.attackManager = new AttackManager(scene);
        this.particleManager = new ParticleManager(scene);
        this.upgradeManager = new UpgradeManager();
        this.fxManager = new FXManager(scene);
        
        // Camera will be set by main.js after initialization
        this.camera = null;
        
        this.meat = 0;
        this.waitingForNextWave = false;
        this.waveTimer = 0;
        this.waveDuration = 60;
        this.elapsedWaveTime = 0;
        this.isBossWave = false;
        this.bossTimeFrozen = false;

        // Sub-Handlers
        this.combatHandler = new CombatHandler(this);
        this.limbHandler = new LimbHandler(this);
        this.upgradeHandler = new UpgradeHandler(this);
    }

    createEmptyRunStats() {
        return {
            runId: Math.random().toString(36).substr(2, 9),
            startTime: Date.now(),
            timeElapsed: 0,
            totalDamageDealt: 0,
            totalDamageTaken: 0,
            meatCollected: 0,
            meatSpent: 0,
            rerollsUsed: 0,
            closestCallHealth: Infinity,
            waveStats: [] // { wave, kills, time, damageTaken }
        };
    }

    /** Accessor for external systems like main.js to query limbs */
    get limbs() {
        return this.limbHandler.limbs;
    }

    setState(newState) {
        this.state = newState;
        this.onStateChange?.(newState);
    }

    // --- Save/Load Logic ---
    saveGame(player) {
        if (!player) return;
        
        // Clean stats to avoid floating point ugliness
        const cleanStats = {};
        for (const [key, val] of Object.entries(player.stats)) {
            if (typeof val === 'number') {
                cleanStats[key] = Math.round(val * 1000) / 1000;
            } else {
                cleanStats[key] = val;
            }
        }
        
        // Update run stats with current totals before saving
        this.runStats.timeElapsed = (Date.now() - this.runStats.startTime) / 1000;
        this.runStats.kills = this.killCount; // Sync kill count

        const data = {
            saveVersion: 2,
            seed: this.runStats.seed || Math.floor(Math.random() * 1000000),
            timestamp: Date.now(),
            runId: this.runStats.runId,

            // Core State
            state: this.state,
            waveNumber: this.waveNumber,
            characterType: player.type,

            // Resources
            currentHealth: Math.round(player.currentHealth * 10) / 10,
            meat: this.meat,
            
            // Stats & Abilities
            stats: cleanStats, // Flattened stats (Base + Modifiers applied)
            abilities: player.weapons.map((w, i) => ({
                id: w.id,
                level: w.level,
                type: w.type,
                slot: i
            })),
            
            // Progression
            upgrades: this.upgradeManager.appliedUpgrades,
            currentOffers: this.currentOffers,

            // Analytics
            runStats: this.runStats
        };
        
        this.saveManager.save(data);
    }

    loadGame() {
        const data = this.saveManager.load();
        if (!data) return null;
        
        // Handle migration / different versions if needed (currently assuming v1 or v2 compatibility)
        this.state = data.state || 'START_MENU';
        this.waveNumber = data.waveNumber;
        this.meat = data.meat || 0;
        this.selectedCharacter = data.characterType;
        this.upgradeManager.appliedUpgrades = data.upgrades || [];
        this.currentOffers = data.currentOffers || [];
        
        if (data.runStats) {
            this.runStats = data.runStats;
            this.killCount = data.runStats.kills || data.killCount || 0;
        } else {
            // Migration for v1 saves
            this.killCount = data.killCount || 0;
            this.runStats = this.createEmptyRunStats();
            this.runStats.kills = this.killCount;
        }

        // Return data needed to reconstruct player
        return data;
    }

    startNewGame(characterType) {
        this.saveManager.deleteSave();
        this.waveNumber = 0;
        this.killCount = 0;
        this.meat = 0;
        this.upgradeManager = new UpgradeManager();
        this.selectedCharacter = characterType;
        this.currentOffers = [];
        this.runStats = this.createEmptyRunStats();
        
        // Go to pre-wave interstitial instead of starting immediately
        this.setState('WAVE_READY');
        this.saveGame(window.playerRef);
    }

    // --- Gameplay Flow ---

    startWave() {
        this.waveNumber++;
        this.waveStartTime = performance.now();
        this.waveTimer = this.waveDuration;
        this.elapsedWaveTime = 0;
        this.isBossWave = this.waveNumber % 3 === 0;
        this.bossTimeFrozen = false;

        // Ensure player is centered at 0,0 at the beginning of each wave if present
        if (window.playerRef && window.playerRef.root) {
            window.playerRef.root.position.set(0, 0, 0);
            if (window.playerRef.velocity && typeof window.playerRef.velocity.set === 'function') {
                window.playerRef.velocity.set(0, 0, 0);
            }
            // Reset rotation/targetRotation so facing is stable
            if (typeof window.playerRef.targetRotation !== 'undefined') {
                window.playerRef.targetRotation = 0;
                window.playerRef.root.rotation.y = 0;
            }
        }
        
        const waveConfig = this.waveManager.startWave(this.waveNumber);

        waveConfig.forEach(spawn => {
            this.spawnManager.queueSpawn(spawn.type, spawn.delay);
        });
        
        // Generate environment for this wave
        if (this.environmentManager) {
            this.environmentManager.generate(this.waveNumber * 1000);
        }
        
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
        this.upgradeHandler.completeWave(player);
    }
    
    selectUpgrade(upgradeId, player) {
        return this.upgradeHandler.selectUpgrade(upgradeId, player);
    }

    skipUpgrade() {
        this.upgradeHandler.skipUpgrade(window.playerRef);
    }

    finishUpgrading(player) {
        this.setState('WAVE_READY');
        this.waitingForNextWave = false;
        this.currentOffers = [];
        this.saveGame(player);
    }

    gameOver() {
        this.setState('GAME_OVER');
        this.saveManager.deleteSave();
        this.spawnManager.clear();
        this.shadowManager.clear();
        this.limbHandler.clear();
    }

    // --- Updates ---

    setCamera(camera) {
        this.camera = camera;
        if (this.attackManager) {
            this.attackManager.setCamera(camera);
        }
        if (this.fxManager) {
            this.fxManager.camera = camera;
        }
    }
    
    update(delta, player, time) {
        if (this.state !== 'PLAYING') return;
        
        this.elapsedWaveTime += delta;

        if (!this.isBossWave || !this.bossTimeFrozen) {
            this.waveTimer -= delta;
        }

        if (this.isBossWave && !this.bossTimeFrozen && this.elapsedWaveTime >= 60) {
            this.bossTimeFrozen = true;
        }

        if (!this.isBossWave && this.waveTimer <= 0) {
            this.waveTimer = 0;
            this.completeWave(player);
            return;
        }

        const playerPos = player.root.position;

        this.spawnManager.update(delta, playerPos);
        
        this.attackManager.update(delta, this.spawnManager.enemies, player, (enemy, attack) => {
            this.combatHandler.handleAttackHit(player, enemy, attack);
        }, this.environmentManager);

        if (this.environmentManager) {
            this.environmentManager.update(playerPos);
        }
        
        this.spawnManager.enemies.forEach(enemy => {
            if (enemy.state === 'ACTIVE') {
                const dotDamage = enemy.updateDoTs(delta);
                if (dotDamage > 0) {
                    const prevEnemyHP = enemy.currentHealth;
                    const result = enemy.takeDamage(dotDamage);
                    const intLost = Math.floor(prevEnemyHP) - Math.floor(enemy.currentHealth);
                    if (this.ui && intLost > 0) {
                        this.ui.showDamage(intLost, enemy.root.position.clone().add(new THREE.Vector3(0, 2.5, 0)), false, false);
                    }
                    if (result.isDead) this.combatHandler.onEnemyKilled(enemy);
                }
            }
        });

        this.particleManager.update(delta);
        this.fxManager.update(delta);
        this.limbHandler.update(delta, player);

        // Check for player death
        if (player.currentHealth <= 0 && this.state === 'PLAYING') {
            this.gameOver();
        }
    }

    getEnemies() {
        return this.spawnManager.enemies;
    }
}