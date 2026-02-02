import * as THREE from 'three';
import { CollisionUtils } from '../utils/CollisionUtils.js';

/**
 * Handles all combat-related logic including hit detection, 
 * AoE effects, damage calculations, and enemy death events.
 */
export class CombatHandler {
    constructor(gameManager) {
        this.gm = gameManager;
    }

    handleAttackHit(player, enemy, attack) {
        if (enemy.state === 'PILLAR') {
            if (attack.aoeRadius > 0) {
                this.triggerAoE(attack.position, attack, player);
            }
            return;
        }
        
        let damage = attack.damage || 0;
        if (damage > 0) {
            let isCrit = false;
            const pStats = player.stats;

            // Use mapped crit stats from attack object if provided, otherwise fallback to player globals
            const critChance = attack.critChance !== undefined ? attack.critChance : (pStats.critChance || 0);
            const critDamage = attack.critDamage !== undefined ? attack.critDamage : (pStats.critDamage || 2.0);

            if (critChance > 0 && Math.random() < critChance) {
                damage *= critDamage;
                isCrit = true;
            }
            
            const prevEnemyHP = enemy.currentHealth;
            const result = enemy.takeDamage(damage);
            enemy.triggerHitEffect();

            const actualDamage = prevEnemyHP - enemy.currentHealth;
            if (actualDamage > 0) {
                // Update run stats
                this.gm.runStats.totalDamageDealt += actualDamage;
            }

            const intLost = Math.floor(prevEnemyHP) - Math.floor(enemy.currentHealth);
            if (this.gm.ui && intLost > 0) {
                this.gm.ui.showDamage(intLost, enemy.root.position.clone().add(new THREE.Vector3(0, 2, 0)), false, isCrit);
            }

            this.gm.particleManager.spawnBlood(attack.position, 3);
            
            if (result.severed) {
                this.gm.limbHandler.spawnLimb(result.severed);
                this.gm.audioManager.playSound('sever', 0.1);
            }
            if (result.isDead) {
                this.onEnemyKilled(enemy);
            }
            
            if (pStats.vampirism > 0) {
                const healRequested = damage * pStats.vampirism;
                const prevPlayerHP = player.currentHealth;
                player.heal(healRequested);
                const intHealed = Math.floor(player.currentHealth) - Math.floor(prevPlayerHP);
                if (this.gm.ui && intHealed > 0) {
                    this.gm.ui.showHealing(intHealed, enemy.root.position.clone().add(new THREE.Vector3(0, 2.8, 0)));
                }
            }

            const knockDir = enemy.root.position.clone().sub(player.root.position).normalize().setY(0);
            enemy.root.position.add(knockDir.multiplyScalar(pStats.knockback * 0.15));
        }

        if (attack.aoeRadius > 0) {
            this.triggerAoE(attack.position, attack, player);
        }

        const hitSound = attack.hitSound || 'hit';
        this.gm.audioManager.playSound(hitSound, 0.2);
        if (attack.hitColor) {
            this.gm.particleManager.spawnImpact(attack.position, attack.hitColor, 4);
        }
    }

    triggerAoE(position, attack, player) {
        const radius = attack.aoeRadius;
        const radiusSq = radius * radius;
        const damage = attack.aoeDamage || 0;
        const dotDmg = attack.dotDamage || 0;
        const dotDur = attack.dotDuration || 0;

        this.gm.particleManager.spawnAoE(position, radius, attack.hitColor || '#ffffff');

        const aoeCircle = { x: position.x, z: position.z, radius: radius };
        this.gm.spawnManager.enemies.forEach(enemy => {
            if (enemy.state !== 'ACTIVE') return;
            
            const enemyCircle = { x: enemy.root.position.x, z: enemy.root.position.z, radius: enemy.radius || 0.4 };
            if (CollisionUtils.checkCircleCircle(aoeCircle, enemyCircle)) {
                if (damage > 0) {
                    const prevEnemyHP = enemy.currentHealth;
                    const result = enemy.takeDamage(damage);
                    const intLost = Math.floor(prevEnemyHP) - Math.floor(enemy.currentHealth);
                    
                    const actualDamage = prevEnemyHP - enemy.currentHealth;
                    if (actualDamage > 0) {
                        this.gm.runStats.totalDamageDealt += actualDamage;
                    }

                    if (this.gm.ui && intLost > 0) {
                        this.gm.ui.showDamage(intLost, enemy.root.position.clone().add(new THREE.Vector3(0, 2.2, 0)), false, false);
                    }
                    if (result.isDead) this.onEnemyKilled(enemy);
                }

                if (dotDmg > 0 && dotDur > 0) {
                    enemy.applyDoT(dotDmg, dotDur);
                }
            }
        });
    }

    onEnemyKilled(enemy) {
        this.gm.killCount++;

        if (enemy.type === 'boss') {
            this.gm.spawnManager.stopSpawning();
        }

        this.gm.audioManager.playSound('explode', 0.3);
        this.gm.particleManager.spawnBlood(enemy.root.position.clone().add(new THREE.Vector3(0, 0.5, 0)), 15);
        
        ['head', 'lArm', 'rArm', 'lLeg', 'rLeg'].forEach(partName => {
            const data = enemy.severPart(partName);
            if (data) {
                const isHead = (partName === 'head');
                let type = 'basic';
                if (isHead && enemy.type === 'boss') type = 'boss_head';
                this.gm.limbHandler.spawnLimb(data, isHead, type);
            }
        });

        setTimeout(() => {
            this.gm.spawnManager.removeEnemy(enemy, this.gm.shadowManager);
        }, 100);
    }
}