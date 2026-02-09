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
        
        this.meat = 0;
        this.waitingForNextWave = false;
        this.waveTimer = 0;
        this.waveDuration = 60;
        this.elapsedWaveTime = 0;
        this.isBossWave = false;
        this.bossTimeFrozen = false;
        
        this.timeScale = 1.0;
        this.sequenceTimer = 0;

        // Sub-Handlers
        this.combatHandler = new CombatHandler(this);
        this.limbHandler = new LimbHandler(this);
        this.upgradeHandler = new UpgradeHandler(this);
    }

    /** Accessor for legacy compatibility */
    get runStats() {
        return this.runStatsManager.stats;
    }

    get limbs() {
        return this.limbHandler.limbs;
    }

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
        this.meat = data.meat || 0;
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

    startNewGame(characterType) {
        this.saveManager.deleteSave();
        this.waveNumber = 0;
        this.killCount = 0;
        this.meat = 0;
        this.upgradeManager = new UpgradeManager();
        this.selectedCharacter = characterType;
        this.currentOffers = [];
        this.runStatsManager.reset();
        
        this.setState('WAVE_READY');
        this.saveGame(window.playerRef);
    }

    startWave() {
        this.waveNumber++;
        this.waveTimer = this.waveDuration;
        this.elapsedWaveTime = 0;
        this.isBossWave = this.waveNumber % 3 === 0;
        this.bossTimeFrozen = false;

        if (window.playerRef && window.playerRef.root) {
            window.playerRef.root.position.set(0, 0, 0);
            if (window.playerRef.velocity) window.playerRef.velocity.set(0, 0, 0);
            if (window.playerRef.targetRotation !== undefined) {
                window.playerRef.targetRotation = 0;
                window.playerRef.root.rotation.y = 0;
            }
            // Ensure player light is restored if it was faded out during spectacle or death
            if (window.playerRef.mysticHead) {
                window.playerRef.mysticHead.setFade(1.0);
            }
        }
        
        const waveConfig = this.waveManager.startWave(this.waveNumber);
        waveConfig.forEach(spawn => this.spawnManager.queueSpawn(spawn.type, spawn.delay));
        
        if (this.environmentManager) {
            this.environmentManager.generate(this.waveNumber * 1000);
        }
        
        this.setState('PLAYING');
    }

    pauseGame() { if (this.state === 'PLAYING') this.setState('PAUSED'); }
    resumeGame() { if (this.state === 'PAUSED') this.setState('PLAYING'); }

    completeWave(player) { this.upgradeHandler.completeWave(player); }
    selectUpgrade(upgradeId, player) { return this.upgradeHandler.selectUpgrade(upgradeId, player); }
    skipUpgrade() { this.upgradeHandler.skipUpgrade(window.playerRef); }
    
    finishUpgrading(player) {
        this.setState('WAVE_READY');
        this.waitingForNextWave = false;
        this.currentOffers = [];
        this.saveGame(player);
    }

    startDeathSequence() {
        if (this.state === 'DYING') return;
        this.setState('DYING');
        this.timeScale = 0.02; // Deep slow mo
        this.sequenceTimer = 6; // Longer sequence

        // Stop all active combat effects
        this.attackManager.clear();
        
        if (window.playerRef) {
            // Disable all weapons to stop new projectiles/auras from spawning
            window.playerRef.weapons.forEach(w => w.deactivate());

            // Spawn limbs but KEEP the head and torso attached to player so the mystic head light remains active
            const limbsToSever = ['lArm', 'rArm', 'lLeg', 'rLeg'];
            limbsToSever.forEach(p => {
                const data = window.playerRef.severPart(p);
                if (data) {
                    // Pass 'player_limb' type to trigger higher ejection forces and longer lifetime
                    this.limbHandler.spawnLimb(data, false, 'player_limb');
                }
            });
            
            // Initialize falling physics for player
            window.playerRef.deathVelocity = new THREE.Vector3(0, 5, 0); // Initial upward bounce
            window.playerRef.deathRotVelocity = new THREE.Vector3(
                (Math.random() - 0.5) * 2,
                (Math.random() - 0.5) * 2,
                (Math.random() - 0.5) * 2
            );
        }
    }

    startWaveCompleteSpectacle() {
        this.setState('WINNING');
        this.sequenceTimer = 3.5; // Shorter, punchier spectacle
        
        // Stop any incoming enemy attacks immediately
        this.attackManager.attacks.forEach(att => {
            if (att.ownerType === 'ENEMY') att.life = 0;
        });

        // Immediate feedback: Banner and Sound
        if (this.ui && window.playerRef) {
            const pos = window.playerRef.root.position.clone().add(new THREE.Vector3(0, 3, 0));
            this.ui.floatingText.spawn("WAVE CLEAR!", pos, { color: '#33DD22', size: '2.5em', duration: 2.0 });
            this.audioManager.playSound('level_up');
        }
        
        // Explode all remaining enemies
        const enemies = [...this.spawnManager.enemies];
        enemies.forEach(e => {
            if (e.state === 'ACTIVE') {
                e.takeDamage(99999);
                this.combatHandler.onEnemyKilled(e);
            }
        });
    }

    gameOver() {
        this.setState('GAME_OVER');
        this.saveManager.deleteSave();
        this.spawnManager.clear();
        this.shadowManager.clear();
        this.limbHandler.clear();
        this.timeScale = 1.0;
    }

    setCamera(camera) {
        this.camera = camera;
        if (this.attackManager) this.attackManager.setCamera(camera);
        if (this.fxManager) this.fxManager.camera = camera;
    }
    
    update(delta, player, time) {
        // Handle Sequences
        if (this.state === 'DYING') {
            const prevTimer = this.sequenceTimer;
            this.sequenceTimer -= delta;
            
            // Start screen fade halfway through death sequence
            if (prevTimer > 3.0 && this.sequenceTimer <= 3.0) {
                this.ui?.showDeathFade?.(3.0);
            }

            // Phases:
            // 6.5 - 4.5: Deep Slow Mo (Physics Exploding)
            // 4.5 - 2.5: Ramping back to Normal Speed
            // 2.5 - 0.0: Normal speed landing
            if (this.sequenceTimer > 4.5) {
                this.timeScale = THREE.MathUtils.lerp(this.timeScale, 0.1, delta * 3.0);
            } else if (this.sequenceTimer > 2.5) {
                this.timeScale = THREE.MathUtils.lerp(this.timeScale, 1.0, delta * 1.5);
            } else {
                this.timeScale = 1.0;
            }
            
            // Update player head physics (falling)
            if (player && player.deathVelocity) {
                const scaledDelta = delta * this.timeScale;
                
                // Apply gravity
                player.deathVelocity.y -= 22 * scaledDelta;
                
                // Update position
                player.root.position.add(player.deathVelocity.clone().multiplyScalar(scaledDelta));
                
                // Ground collision
                if (player.root.position.y <= 0.4) {
                    player.root.position.y = 0.4;
                    player.deathVelocity.y *= -0.3; // Bounce damping
                    player.deathVelocity.x *= 0.7; // Friction
                    player.deathVelocity.z *= 0.7;
                }
                
                // Rotation for tumbling effect
                if (player.deathRotVelocity) {
                    player.root.rotation.x += player.deathRotVelocity.x * scaledDelta;
                    player.root.rotation.y += player.deathRotVelocity.y * scaledDelta;
                    player.root.rotation.z += player.deathRotVelocity.z * scaledDelta;
                }
            }
            
            // Flicker/Fade Player Head Light (now directly on player)
            if (player && player.mysticHead) {
                let flicker = 1.0;
                
                // Sequence is 6.5s long. 
                // 6.5 -> 5.0: Solid light aftermath.
                // 5.0 -> 1.5: Cinematic "dying machine" flicker.
                // 1.5 -> 0.0: Final darkness.
                
                if (this.sequenceTimer < 1.5) {
                    flicker = 0;
                } else if (this.sequenceTimer < 5.0) {
                    // Probability of being "ON" decreases as timer goes from 5.0 to 1.5
                    const struggleProgress = (this.sequenceTimer - 1.5) / 3.5; // 1 (timer=5) down to 0 (timer=1.5)
                    
                    // High-frequency interference pattern
                    const noise = Math.sin(this.sequenceTimer * 45) * Math.cos(this.sequenceTimer * 22) + 
                                  Math.sin(this.sequenceTimer * 8.5) * 1.5;
                    
                    // As struggleProgress goes down, threshold goes up, making flicker=1 less likely
                    const threshold = (1.0 - struggleProgress) * 4.0 - 1.0;
                    flicker = noise > threshold ? 1.0 : 0.0;
                    
                    // Force a few final desperate gasps of light just before flatlining
                    if (this.sequenceTimer > 1.6 && this.sequenceTimer < 1.7) flicker = 1.0;
                    if (this.sequenceTimer > 1.85 && this.sequenceTimer < 1.95) flicker = 1.0;
                }
                
                player.mysticHead.setFade(flicker);
            }

            if (this.sequenceTimer <= 0) {
                this.gameOver();
                return;
            }
        }

        if (this.state === 'WINNING') {
            const prevTimer = this.sequenceTimer;
            this.sequenceTimer -= delta;
            
            // Trigger black screen fade 1.0s before shop transition
            if (prevTimer > 1.0 && this.sequenceTimer <= 1.0) {
                this.ui?.showDeathFade?.(1.0);
            }

            // Fade player light
            if (player && player.mysticHead) {
                const fade = Math.max(0, this.sequenceTimer / 3.5);
                player.mysticHead.setFade(fade);
            }

            if (this.sequenceTimer <= 0) {
                this.upgradeHandler.triggerShop();
                return;
            }
        }

        if (this.state !== 'PLAYING' && this.state !== 'DYING' && this.state !== 'WINNING') return;
        
        const scaledDelta = delta * this.timeScale;
        
        if (this.state === 'PLAYING') {
            this.elapsedWaveTime += scaledDelta;

            if (!this.isBossWave || !this.bossTimeFrozen) {
                this.waveTimer -= scaledDelta;
            }

            if (this.isBossWave && !this.bossTimeFrozen && this.elapsedWaveTime >= 60) {
                this.bossTimeFrozen = true;
            }

            if (this.waveTimer <= 0) {
                // Conclude if it's a normal wave or if the timer has slipped into negatives (safety fallback)
                if (!this.isBossWave || this.waveTimer < 0) {
                    this.waveTimer = 0;
                    this.completeWave(player);
                    return;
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

        if (player.currentHealth <= 0 && this.state === 'PLAYING') {
            this.startDeathSequence();
        }
    }

    getEnemies() {
        return this.spawnManager.enemies;
    }
}