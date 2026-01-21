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
        this.headsCollected = 0; // Total currency
        this.waitingForNextWave = false;
        this.waveTimer = 0;
        this.waveDuration = 90;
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
        // Clean up anything from the previous wave so nothing carries over
        // Remove pending spawns and active enemies
        this.spawnManager.clear();

        // Remove active attacks and their meshes
        if (this.attackManager && this.attackManager.attacks) {
            for (const atk of this.attackManager.attacks) {
                if (atk.mesh) this.scene.remove(atk.mesh);
            }
            this.attackManager.attacks = [];
        }

        // Dispose and remove any lingering limbs
        for (let i = this.limbs.length - 1; i >= 0; i--) {
            try {
                this.limbs[i].dispose();
            } catch (e) { /* ignore dispose errors */ }
        }
        this.limbs = [];

        // Clear particle instances
        if (this.particleManager && this.particleManager.particles) {
            for (const p of this.particleManager.particles) {
                if (p.mesh) {
                    this.scene.remove(p.mesh);
                    if (p.mesh.material) p.mesh.material.dispose();
                }
            }
            this.particleManager.particles = [];
        }

        // Now start the new wave
        this.waveNumber++;
        this.waveStartTime = performance.now();
        this.waveTimer = this.waveDuration;
        
        const waveConfig = this.waveManager.startWave(this.waveNumber);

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
        this.saveGame(player);
        this.spawnManager.clear();
        this.limbs = []; 
        
        // Flag that we are between waves so the upgrade selection starts the next one
        this.waitingForNextWave = true;
        
        // Show stat upgrades (not abilities)
        this.setState('UPGRADING');
        const upgrades = this.upgradeManager.getRandomUpgrades(3, false);
        this.onShowUpgrades?.(upgrades, false);
    }
    
    selectUpgrade(upgradeId, player) {
        const result = this.upgradeManager.applyUpgrade(player, upgradeId);
        
        this.audioManager.playSound('level_up');
        this.saveGame(player);
        
        if (this.waitingForNextWave) {
            this.waitingForNextWave = false;
            this.startWave();
        } else {
            // This was a mid-wave shop (from a boss head), just resume
            this.setState('PLAYING');
        }
        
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
        
        // Update Wave Timer
        this.waveTimer -= delta;
        if (this.waveTimer <= 0) {
            this.waveTimer = 0;
            this.completeWave(player);
            return;
        }

        const playerPos = player.root.position;

        // Update Managers
        this.spawnManager.update(delta, playerPos);
        
        this.attackManager.update(delta, this.spawnManager.enemies, player, (enemy, attack) => {
            this.handleAttackHit(player, enemy, attack);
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
        
        // Check for head collection
        for (let i = this.limbs.length - 1; i >= 0; i--) {
            const limb = this.limbs[i];
            if (limb.isCollectible && !limb.isCollected && limb.life > 0) {
                const dist = playerPos.distanceTo(limb.mesh.position);
                if (dist < 2.5) { // Magnetic pickup range
                    limb.isCollected = true;
                    this.collectHead(limb);
                    // Spawn collection burst
                    this.particleManager.spawnImpact(playerPos, limb.limbType === 'boss_head' ? '#ffaa00' : '#ff4444', 10);
                }
            }
        }
    }

    collectHead(limb) {
        if (limb.limbType === 'boss_head') {
            this.headsCollected += 10;
            this.audioManager.playSound('hit', 0.1); // Pitch down for heavy item
            this.triggerShop();
        } else {
            this.headsCollected++;
            this.audioManager.playSound('hit', 2.0); // High pitch for small item
        }
    }

    triggerShop() {
        this.setState('UPGRADING');
        const upgrades = this.upgradeManager.getRandomUpgrades(3, true);
        this.onShowUpgrades?.(upgrades, true);
    }
    
    spawnLimb(limbData, isCollectible = false, type = 'basic') {
        const force = new THREE.Vector3(
            (Math.random() - 0.5) * 10,
            Math.random() * 10 + 5,
            (Math.random() - 0.5) * 10
        );
        
        const options = {
            isCollectible: isCollectible,
            type: type
        };

        const limb = new PhysicsLimb(this.scene, limbData.geometry, limbData.material, limbData.worldPosition, force, options);
        this.limbs.push(limb);
    }

    handleAttackHit(player, enemy, attack) {
        // Crit Check
        let damage = attack.damage;
        let isCrit = false;
        if (player.abilities?.critChance && Math.random() < player.abilities.critChance) {
            damage *= 2;
            isCrit = true;
        }
        
        // Visual Reaction
        enemy.triggerHitEffect();

        const result = enemy.takeDamage(damage);
        
        // Spawn Floating Damage Text
        if (this.ui) {
            this.ui.showDamage(damage, enemy.root.position.clone().add(new THREE.Vector3(0, 2, 0)), false, isCrit);
        }

        // Spawn Particles based on attack type
        this.particleManager.spawnBlood(attack.position, 5);
        if (attack.hitColor) {
            this.particleManager.spawnImpact(attack.position, attack.hitColor, 4);
        }

        // Sound based on attack type
        const hitSound = attack.hitSound || 'hit';
        this.audioManager.playSound(hitSound, 0.2);
        if (isCrit) this.audioManager.playSound('hit', 0.5); // Double impact sound for crit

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
                let type = 'basic';
                if (isHead && enemy.type === 'boss') type = 'boss_head';
                
                this.spawnLimb(data, isHead, type);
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