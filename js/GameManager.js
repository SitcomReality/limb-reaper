import * as THREE from 'three';
import { WaveManager } from './WaveManager.js';
import { SpawnManager } from './SpawnManager.js';
import { AttackManager } from './AttackManager.js';
import { ParticleManager } from './ParticleManager.js';
import { UpgradeManager } from './UpgradeManager.js';
import { ShadowManager } from './ShadowManager.js';
import { FXManager } from './FXManager.js';

// Modular Logic
import { CombatHandler } from './game/CombatHandler.js';
import { LimbHandler } from './game/LimbHandler.js';
import { UpgradeHandler } from './game/UpgradeHandler.js';
import { RunStatsManager } from './game/RunStatsManager.js';
import { GameStateSerializer } from './game/GameStateSerializer.js';
import { WaveController } from './game/WaveController.js';
import { SpectacleManager } from './game/SpectacleManager.js';
import { EconomyManager } from './game/EconomyManager.js';
import { RunManager } from './game/RunManager.js';
import { MetaProgress } from './meta/MetaProgress.js';
import { RelicManager } from './game/RelicManager.js';
import { OmenManager } from './game/OmenManager.js';

/**
 * GameManager
 * Core orchestrator of the game lifecycle.
 * Delegates specialized logic to sub-managers.
 */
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
        this.currentOffers = []; 
        
        // Data & State Helpers
        this.runStatsManager = new RunStatsManager();
        this.serializer = new GameStateSerializer();

        // Game Systems
        this.waveManager = new WaveManager();
        this.spawnManager = new SpawnManager(scene);
        this.attackManager = new AttackManager(scene);
        this.particleManager = new ParticleManager(scene);
        this.upgradeManager = new UpgradeManager();
        this.fxManager = new FXManager(scene);
        
        // Camera will be set by main.js after initialization
        this.camera = null;
        
        this.waitingForNextWave = false;

        // Sub-Handlers
        this.combatHandler = new CombatHandler(this);
        this.limbHandler = new LimbHandler(this);
        this.upgradeHandler = new UpgradeHandler(this);
        this.isBossVictory = false;
        this.waveController = new WaveController(this);
        this.spectacleManager = new SpectacleManager(this);
        this.economy = new EconomyManager(this);
        this.meta = new MetaProgress();
        this.relicManager = new RelicManager(this);
        this.omenManager = new OmenManager(this);
        this.currentRelicChoices = [];
        this.lastSummary = null;
        this._summaryRecorded = false;
    }

    /** Accessors for legacy/UI compatibility */
    get runStats() { return this.runStatsManager.stats; }
    get meat() { return this.economy.meat; }
    set meat(v) { this.economy.meat = v; }
    get dust() { return this.economy.dust; }
    set dust(v) { this.economy.dust = v; }
    get limbs() { return this.limbHandler.limbs; }
    get waveTimer() { return this.waveController.timer; }
    set waveTimer(v) { this.waveController.timer = v; }
    get timeScale() { return this.spectacleManager.timeScale; }
    set timeScale(v) { this.spectacleManager.timeScale = v; }

    setState(newState) {
        this.state = newState;
        this.onStateChange?.(newState);
    }

    saveGame(player) {
        if (!player) return;
        const data = this.serializer.serialize(this, player);
        this.saveManager.save(data);
    }

    loadGame() {
        const data = this.saveManager.load();
        if (!data) return null;
        
        this.state = data.state || 'START_MENU';
        this.waveNumber = data.waveNumber;
        this.economy.reset();
        this.economy.meat = data.meat || 0;
        this.economy.dust = data.dust || 0;
        this.relicManager.restore(data.relics || []);
        this.relicManager.restoreState(data.relicState || {});
        this.omenManager.restore(data.omen || {});
        this.selectedCharacter = data.characterType;
        this.upgradeManager.appliedUpgrades = data.upgrades || [];
        this.currentOffers = data.currentOffers || [];
        
        if (data.runStats) {
            this.runStatsManager.stats = data.runStats;
            this.killCount = data.runStats.kills || 0;
        } else {
            this.killCount = data.killCount || 0;
            this.runStatsManager.reset();
            this.runStatsManager.stats.kills = this.killCount;
        }

        return data;
    }

    startNewGame() {
        this.saveManager.deleteSave();
        this.waveNumber = 0;
        this.killCount = 0;
        this.economy.reset();
        this.relicManager.reset();
        this.omenManager.reset();
        this.currentRelicChoices = [];
        this.upgradeManager = new UpgradeManager();
        this.currentOffers = [];
        this.runStatsManager.reset();
        this.lastSummary = null;
        this._summaryRecorded = false;
        this.isBossVictory = false;
        
        this.setState('WAVE_READY');
        this.saveGame(window.playerRef);
    }

    selectUpgrade(upgradeId, player, slotIndex = -1) {
        return this.upgradeHandler.selectUpgrade(upgradeId, player, slotIndex);
    }

    startWave() {
        this.waveNumber++;
        this.isBossVictory = false;
        this.omenManager.beginWave(window.playerRef);
        this.economy.breakChain();
        const waveDuration = WaveManager.waveDuration(this.waveNumber) + (this.omenManager.durationBonus || 0);
        this.waveController.reset(this.waveNumber, waveDuration);
        this.spawnManager.setWaveNumber(this.waveNumber);
        this.bossAnnounced = false;

        if (window.playerRef && window.playerRef.root) {
            window.playerRef.root.position.set(0, 0, 0);
            if (window.playerRef.velocity) window.playerRef.velocity.set(0, 0, 0);
            if (window.playerRef.targetRotation !== undefined) {
                window.playerRef.targetRotation = 0;
                window.playerRef.root.rotation.y = 0;
            }
            if (window.playerRef.mysticHead) {
                window.playerRef.mysticHead.setFade(1.0);
            }
        }
        
        const waveConfig = this.waveManager.startWave(this.waveNumber, waveDuration);
        waveConfig.forEach(spawn => this.spawnManager.queueSpawn(spawn.type, spawn.delay));

        // Omen spawn tax: extra bodies, spread through the wave.
        const bonus = this.omenManager.spawnBonus;
        const latest = Math.max(5, this.waveController.duration - 5);
        for (let i = 0; i < bonus; i++) {
            const type = i % 3 === 0 ? 'fast' : 'basic';
            this.spawnManager.queueSpawn(type, 3 + Math.random() * latest);
        }
        
        if (this.environmentManager) {
            this.environmentManager.generate(this.waveNumber * 1000);
        }
        
        this.setState('PLAYING');
    }

    pauseGame() { if (this.state === 'PLAYING') this.setState('PAUSED'); }
    resumeGame() { if (this.state === 'PAUSED') this.setState('PLAYING'); }

    completeWave(player) { this.upgradeHandler.completeWave(player); }
    skipForge() { this.upgradeHandler.skipForge(window.playerRef); }
    
    finishForging(player) {
        this.waitingForNextWave = false;
        this.currentOffers = [];
        this.omenManager.offerChoices(2);
    }

    startDeathSequence() {
        if (this.state === 'DYING') return;

        // Relics get the last word before the reaper does.
        if (this.player && this.relicManager.consumeRevive(this.player)) {
            return;
        }

        this.setState('DYING');
        this.attackManager.clear();
        this.spectacleManager.startDeath(window.playerRef);
    }

    startWaveCompleteSpectacle() {
        if (this.state === 'WINNING') return;
        
        // Check if this was a boss wave
        if (this.waveController.isBossWave) {
            this.isBossVictory = true;
        }

        this.setState('WINNING');
        
        // Stop incoming enemy attacks
        this.attackManager.attacks.forEach(att => {
            if (att.ownerType === 'ENEMY') att.life = 0;
        });

        this.spectacleManager.startVictory();
    }

    /** After the wave-clear spectacle: victory on the last wave, else forge. */
    finishWaveSpectacle() {
        if (RunManager.isFinalWave(this.waveNumber)) {
            this.triggerVictory();
            return;
        }

        if (this.isBossVictory) {
            this.isBossVictory = false;
            this.upgradeHandler.triggerRelicChoice();
            return;
        }

        this.upgradeHandler.triggerForge();
    }

    buildRunSummary(victory) {
        this.runStatsManager.updateTime();
        const stats = this.runStatsManager.stats;
        const wavesCleared = victory
            ? RunManager.TOTAL_WAVES
            : Math.max(0, this.waveNumber - 1);
        const bossesKilled = stats.bossesKilled || 0;

        return {
            victory,
            wavesCleared,
            waveNumber: this.waveNumber,
            totalWaves: RunManager.TOTAL_WAVES,
            kills: stats.kills || 0,
            bossesKilled,
            meatCollected: this.economy.meatEarned,
            meatSpent: stats.meatSpent || 0,
            dustEarned: this.economy.dustEarned,
            heads: this.economy.headsTaken,
            limbs: this.economy.limbsTaken,
            timeElapsed: stats.timeElapsed || 0,
            effects: (this.upgradeManager.appliedUpgrades || []).filter(u => u && u.slotIndex >= 0).length,
            relics: this.relicManager.ids.length,
            gallery: stats.gallery || {}
        };
    }

    recordRun(summary) {
        if (this._summaryRecorded) return summary;
        this._summaryRecorded = true;
        summary.teethEarned = this.meta.recordRun(summary);
        this.lastSummary = summary;
        return summary;
    }

    triggerVictory() {
        if (this.state === 'VICTORY' || this.state === 'GAME_OVER') return;

        this.omenManager.endWave();
        this.timeScale = 1.0;
        this.attackManager.clear();
        this.spawnManager.clear(this.shadowManager);
        this.shadowManager.clear();
        this.limbHandler.clear();

        const summary = this.recordRun(this.buildRunSummary(true));
        this.saveManager.deleteSave();
        this.setState('VICTORY');
        this.lastSummary = summary;
    }

    gameOver() {
        if (this.state === 'GAME_OVER' || this.state === 'VICTORY') return;

        this.omenManager.endWave();
        const summary = this.recordRun(this.buildRunSummary(false));
        this.setState('GAME_OVER');
        this.saveManager.deleteSave();
        this.spawnManager.clear();
        this.shadowManager.clear();
        this.limbHandler.clear();
        this.timeScale = 1.0;
        this.lastSummary = summary;
    }

    setCamera(camera) {
        this.camera = camera;
        if (this.attackManager) this.attackManager.setCamera(camera);
        if (this.fxManager) this.fxManager.camera = camera;
    }
    
    update(delta, player, time) {
        // Orchestrate Spectacles (Cinematics)
        if (this.state === 'DYING' || this.state === 'WINNING') {
            this.spectacleManager.update(delta, player);
            if (this.state === 'START_MENU' || this.state === 'GAME_OVER' || this.state === 'SHOPPING') return;
        }

        if (this.state !== 'PLAYING' && this.state !== 'DYING' && this.state !== 'WINNING') return;

        const scaledDelta = delta * this.timeScale;
        
        if (this.state === 'PLAYING') {
            const waveFinished = this.waveController.update(scaledDelta);
            if (waveFinished) {
                this.completeWave(player);
                return;
            }

            // In boss waves, trigger an announcement when the timer hits zero
            if (this.waveController.isBossWave && this.waveController.timer <= 0 && !this.bossAnnounced) {
                this.bossAnnounced = true;
                if (this.ui) {
                    const pos = player.root.position.clone().add(new THREE.Vector3(0, 3, 0));
                    this.ui.floatingText.spawn("BOSS INCOMING", pos, { color: '#FF4400', size: '2.5em', duration: 2.5 });
                    this.audioManager.playSound('impact_heavy', 0.5);
                }
            }
        }

        const playerPos = player.root.position;

        this.spawnManager.update(scaledDelta, playerPos);
        
        // Pass combatHandler.processHit as the generic callback for attack collisions
        this.attackManager.update(scaledDelta, this.spawnManager.enemies, player, (target, attack) => {
            this.combatHandler.processHit(attack.owner, target, attack);
        }, this.environmentManager);

        if (this.environmentManager) {
            this.environmentManager.update(playerPos);
        }
        
        this.spawnManager.enemies.forEach(enemy => {
            if (enemy.state === 'ACTIVE') {
                const dotDamage = enemy.updateDoTs(delta);
                if (dotDamage > 0) {
                    this.combatHandler.processHit(null, enemy, {
                        damage: dotDamage,
                        hitSound: null,
                        skipMitigation: true
                    });
                }
            }
        });

        this.particleManager.update(scaledDelta);
        this.fxManager.update(scaledDelta);
        this.limbHandler.update(scaledDelta, player);
        this.economy.update(scaledDelta);

        if (player.currentHealth <= 0 && this.state === 'PLAYING') {
            this.startDeathSequence();
        }
    }

    killAllEnemies() {
        const enemies = [...this.spawnManager.enemies];
        enemies.forEach(e => {
            if (e.state === 'ACTIVE' || e.state === 'SPAWNING') {
                e.takeDamage(999999);
                this.combatHandler.onEnemyKilled(e);
            }
        });
    }

    getEnemies() {
        return this.spawnManager.enemies;
    }
}