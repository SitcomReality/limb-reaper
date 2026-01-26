import * as THREE from 'three';
import { WaveManager } from './WaveManager.js';
import { SpawnManager } from './SpawnManager.js';
import { AttackManager } from './AttackManager.js';
import { ParticleManager } from './ParticleManager.js';
import { PhysicsLimb } from './PhysicsLimb.js';
import { UpgradeManager } from './UpgradeManager.js';
import { ShadowManager } from './ShadowManager.js';

export class GameManager {
    constructor(scene, audioManager, saveManager, shadowManager = null, environmentManager = null) {
        this.scene = scene;
        this.audioManager = audioManager;
        this.saveManager = saveManager;
        this.shadowManager = shadowManager || new ShadowManager(scene);
        this.environmentManager = environmentManager;
        this.ui = null; // Set via main.js
        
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
        this.headsCollected = 0; // Currency
        this.limbsCollected = 0; // Resource
        this.waitingForNextWave = false;
        this.waveTimer = 0;
        this.waveDuration = 90;
        this.elapsedWaveTime = 0;
        this.isBossWave = false;
        this.bossTimeFrozen = false;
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
            headsCollected: this.headsCollected,
            limbsCollected: this.limbsCollected,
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
        this.headsCollected = data.headsCollected || 0;
        this.limbsCollected = data.limbsCollected || 0;
        this.selectedCharacter = data.characterType;
        this.upgradeManager.appliedUpgrades = data.upgrades || [];
        
        // Return data needed to reconstruct player
        return data;
    }

    startNewGame(characterType) {
        this.saveManager.deleteSave();
        this.waveNumber = 0;
        this.killCount = 0;
        this.headsCollected = 0;
        this.limbsCollected = 0;
        this.upgradeManager = new UpgradeManager();
        this.selectedCharacter = characterType;
        
        this.startWave();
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
        // We do NOT save here anymore. Saving happens after upgrades are confirmed/skipped.
        this.spawnManager.clear();
        this.attackManager.clear();
        this.particleManager.clear();
        this.shadowManager.clear();
        
        // Properly dispose of all active limbs/heads
        this.limbs.forEach(limb => limb.dispose());
        this.limbs = []; 
        
        // Flag that we are between waves so the upgrade selection starts the next one
        this.waitingForNextWave = true;
        
        // Show stat upgrades (not abilities)
        this.setState('UPGRADING');
        const upgrades = this.upgradeManager.getRandomUpgrades(3, false, player, this.headsCollected);
        this.onShowUpgrades?.(upgrades, false, this.headsCollected);
    }
    
    selectUpgrade(upgradeId, player) {
        let upgrade = this.upgradeManager.availableUpgrades[upgradeId];
        
        // Handle health restore choice which is dynamic and not in availableUpgrades pool
        if (upgradeId === 'health_restore_choice') {
            upgrade = this.upgradeManager.lastOfferedHealth;
        }

        if (!upgrade) return null;
        
        let cost = (this.upgradeManager && this.upgradeManager.offeredCosts && this.upgradeManager.offeredCosts[upgradeId] != null)
            ? this.upgradeManager.offeredCosts[upgradeId]
            : (upgrade.cost || 0);

        if (upgrade.type === 'ability') {
            const existing = player.getWeapon(upgrade.id);
            if (existing) {
                if (this.upgradeManager && this.upgradeManager.offeredCosts && this.upgradeManager.offeredCosts[upgradeId] != null) {
                    cost = this.upgradeManager.offeredCosts[upgradeId];
                } else {
                    cost = upgrade.upgradeCost || Math.ceil(upgrade.cost * 0.5);
                }
            }
        }
        
        if (this.headsCollected < cost) {
            this.audioManager.playSound('hit', 0.05);
            return null;
        }
        
        this.headsCollected -= cost;
        const result = this.upgradeManager.applyUpgrade(player, upgradeId);
        
        this.audioManager.playSound('level_up');
        this.finishUpgrading(player);
        
        return result;
    }

    skipUpgrade() {
        this.finishUpgrading(window.playerRef);
    }

    finishUpgrading(player) {
        // Transition to Wave Ready screen instead of starting immediately
        this.setState('WAVE_READY');
        this.waitingForNextWave = false;
        
        // This is the ONLY place we save now (excluding start screen/quit)
        // This ensures saving happens after the player has made their choice.
        this.saveGame(player);
    }

    gameOver() {
        this.setState('GAME_OVER');
        this.saveManager.deleteSave();
        this.spawnManager.clear();
        this.shadowManager.clear();
    }

    // --- Updates ---

    update(delta, player, time) {
        if (this.state !== 'PLAYING') return;
        
        // Track elapsed wave time
        this.elapsedWaveTime += delta;

        // For non-boss waves, timer counts down and ends the wave
        if (!this.isBossWave || !this.bossTimeFrozen) {
            this.waveTimer -= delta;
        }

        // On boss waves, freeze the timer once the main boss should have spawned (60s)
        if (this.isBossWave && !this.bossTimeFrozen && this.elapsedWaveTime >= 60) {
            this.bossTimeFrozen = true;
        }

        if (!this.isBossWave && this.waveTimer <= 0) {
            this.waveTimer = 0;
            this.completeWave(player);
            return;
        }

        const playerPos = player.root.position;

        // Update Managers
        this.spawnManager.update(delta, playerPos);
        
        this.attackManager.update(delta, this.spawnManager.enemies, player, (enemy, attack) => {
            this.handleAttackHit(player, enemy, attack);
        }, this.environmentManager);

        // Update environment
        if (this.environmentManager) {
            this.environmentManager.update(playerPos);
        }
        
        // DoT Processing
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
                    if (result.isDead) this.onEnemyKilled(enemy);
                }
            }
        });

        this.particleManager.update(delta);

        // Update limbs
        for (let i = this.limbs.length - 1; i >= 0; i--) {
            const limb = this.limbs[i];
            if (!limb.update(delta, playerPos)) {
                // If it was being collected, we already counted it in collectHead call
                limb.dispose();
                this.limbs.splice(i, 1);
            }
        }
        
        // Check for collection (Heads and Limbs)
        for (let i = this.limbs.length - 1; i >= 0; i--) {
            const limb = this.limbs[i];
            if (limb.isCollectible && !limb.isCollected && limb.life > 0) {
                const dx = playerPos.x - limb.mesh.position.x;
                const dz = playerPos.z - limb.mesh.position.z;
                const distSq = dx * dx + dz * dz;
                
                // Effective radius for magnet pickup
                const pickupRadiusSq = limb.isHead ? 6.25 : 2.25; // Heads (2.5^2) vs Limbs (1.5^2)

                if (distSq < pickupRadiusSq) {
                    limb.isCollected = true;
                    this.collectLimb(limb);
                    // Spawn collection burst
                    this.particleManager.spawnImpact(playerPos, limb.isHead ? '#ffaa00' : '#ffffff', 5);
                }
            }
        }
    }

    collectLimb(limb) {
        if (limb.type === 'boss_head') {
            this.headsCollected += 10;
            this.audioManager.playSound('hit', 0.1); 
            this.waitingForNextWave = true;
            this.triggerShop();
        } else if (limb.isHead) {
            this.headsCollected++;
            this.audioManager.playSound('hit', 2.0);
        } else {
            // Regular limb
            this.limbsCollected++;
            // Softer sound
            this.audioManager.playSound('hit', 2.5);
        }
    }

    triggerShop() {
        this.setState('UPGRADING');
        const upgrades = this.upgradeManager.getRandomUpgrades(3, true, window.playerRef, this.headsCollected);
        this.onShowUpgrades?.(upgrades, true, this.headsCollected);
    }
    
    spawnLimb(limbData, isHead = false, type = 'basic') {
        const force = new THREE.Vector3(
            (Math.random() - 0.5) * 10,
            Math.random() * 10 + 5,
            (Math.random() - 0.5) * 10
        );
        
        const options = {
            isCollectible: isHead, // Legacy param mapping: previously this meant "is head". Now we use it to distinguish.
            type: type
        };

        const limb = new PhysicsLimb(this.scene, limbData.geometry, limbData.material, limbData.worldPosition, force, options, this.shadowManager);
        this.limbs.push(limb);
    }

    handleAttackHit(player, enemy, attack) {
        // Skip damage if hitting environment (pillar)
        if (enemy.state === 'PILLAR') {
            // Only trigger AoE, no direct damage or effects
            if (attack.aoeRadius > 0) {
                this.triggerAoE(attack.position, attack, player);
            }
            return;
        }
        
        // 1. Direct Hit Damage
        let damage = attack.damage || 0;
        
        if (damage > 0) {
            let isCrit = false;
            const pStats = player.stats;

            if (pStats.critChance && Math.random() < pStats.critChance) {
                damage *= (pStats.critDamage || 2.0);
                isCrit = true;
            }
            
            // Apply Damage
            // Capture integer delta to display only actual integer HP changes
            const prevEnemyHP = enemy.currentHealth;
            const result = enemy.takeDamage(damage);
            enemy.triggerHitEffect();

            // Compute integer health lost (so tiny fractional ticks that don't change integer HP aren't shown)
            const intLost = Math.floor(prevEnemyHP) - Math.floor(enemy.currentHealth);
            if (this.ui && intLost > 0) {
                this.ui.showDamage(intLost, enemy.root.position.clone().add(new THREE.Vector3(0, 2, 0)), false, isCrit);
            }

            this.particleManager.spawnBlood(attack.position, 3);
            
            if (result.severed) {
                this.spawnLimb(result.severed);
                this.audioManager.playSound('sever', 0.1);
            }
            if (result.isDead) {
                this.onEnemyKilled(enemy);
            }
            
            // Lifesteal: compute actual integer healed shown to player only if whole-integer HP increased
            if (pStats.vampirism > 0) {
                const healRequested = damage * pStats.vampirism;
                const prevPlayerHP = player.currentHealth;
                player.heal(healRequested);
                const intHealed = Math.floor(player.currentHealth) - Math.floor(prevPlayerHP);
                if (this.ui && intHealed > 0) {
                    this.ui.showHealing(intHealed, enemy.root.position.clone().add(new THREE.Vector3(0, 2.8, 0)));
                }
            }

            // Knockback
            const knockDir = enemy.root.position.clone().sub(player.root.position).normalize().setY(0);
            enemy.root.position.add(knockDir.multiplyScalar(pStats.knockback * 0.15));
        }

        // 2. Trigger AoE
        if (attack.aoeRadius > 0) {
            this.triggerAoE(attack.position, attack, player);
        }

        // Sound & FX
        const hitSound = attack.hitSound || 'hit';
        this.audioManager.playSound(hitSound, 0.2);
        if (attack.hitColor) {
            this.particleManager.spawnImpact(attack.position, attack.hitColor, 4);
        }
    }

    triggerAoE(position, attack, player) {
        const radius = attack.aoeRadius;
        const radiusSq = radius * radius;
        const damage = attack.aoeDamage || 0;
        const dotDmg = attack.dotDamage || 0;
        const dotDur = attack.dotDuration || 0;

        // Visual
        this.particleManager.spawnAoE(position, radius, attack.hitColor || '#ffffff');

        // Logic
        this.spawnManager.enemies.forEach(enemy => {
            if (enemy.state !== 'ACTIVE') return;
            
            const dx = enemy.root.position.x - position.x;
            const dz = enemy.root.position.z - position.z;
            const distSq = dx * dx + dz * dz;

            if (distSq <= radiusSq) {
                // Apply Instant AoE Damage
                if (damage > 0) {
                    const prevEnemyHP = enemy.currentHealth;
                    const result = enemy.takeDamage(damage);
                    const intLost = Math.floor(prevEnemyHP) - Math.floor(enemy.currentHealth);
                    if (this.ui && intLost > 0) {
                        this.ui.showDamage(intLost, enemy.root.position.clone().add(new THREE.Vector3(0, 2.2, 0)), false, false);
                    }
                    if (result.isDead) this.onEnemyKilled(enemy);
                }

                // Apply DoT
                if (dotDmg > 0 && dotDur > 0) {
                    enemy.applyDoT(dotDmg, dotDur);
                }
            }
        });
    }

    onEnemyKilled(enemy) {
        this.killCount++;

        // When the main boss dies, stop any future spawns this wave
        if (enemy.type === 'boss') {
            this.spawnManager.stopSpawning();
        }

        this.audioManager.playSound('explode', 0.3);
        this.particleManager.spawnBlood(enemy.root.position.clone().add(new THREE.Vector3(0, 0.5, 0)), 15);
        
        // Sever all remaining parts
        ['head', 'lArm', 'rArm', 'lLeg', 'rLeg'].forEach(partName => {
            const data = enemy.severPart(partName);
            if (data) {
                // Only the head is a collectible
                const isHead = (partName === 'head');
                let type = 'basic';
                if (isHead && enemy.type === 'boss') type = 'boss_head';
                
                this.spawnLimb(data, isHead, type);
            }
        });

        setTimeout(() => {
            this.spawnManager.removeEnemy(enemy, this.shadowManager);
        }, 100);
    }

    getEnemies() {
        return this.spawnManager.enemies;
    }
}