import { CollisionUtils } from '../utils/CollisionUtils.js';
import * as THREE from 'three';

/**
 * ContactHandler
 * Extracts player vs enemy physical contact logic.
 */
export class ContactHandler {
    constructor(gameManager, ui) {
        this.gm = gameManager;
        this.ui = ui;
    }

    update(delta, time, player) {
        const enemies = this.gm.getEnemies();
        enemies.forEach(enemy => {
            enemy.updateEnemy(time, delta, player.root.position, this.gm.shadowManager, this.gm.environmentManager);
            
            const isColliding = CollisionUtils.checkCircleCircle(
                { x: player.root.position.x, z: player.root.position.z, radius: player.radius },
                { x: enemy.root.position.x, z: enemy.root.position.z, radius: enemy.radius }
            );

            if (enemy.state === 'ACTIVE' && isColliding) {
                this.processEnemyContact(delta, time, player, enemy);
            }
        });
    }

    processEnemyContact(delta, time, player, enemy) {
        const dmg = enemy.stats.damage * delta;
        const dodgeChance = player.stats.dodge || 0;
        
        if (Math.random() >= dodgeChance) {
            const prevPlayerHP = player.currentHealth;
            const died = player.takeDamage(dmg);
            
            const actualDamage = prevPlayerHP - player.currentHealth;
            if (actualDamage > 0) {
                this.gm.runStats.totalDamageTaken += actualDamage;
                if (player.currentHealth < this.gm.runStats.closestCallHealth) {
                    this.gm.runStats.closestCallHealth = player.currentHealth;
                }
            }

            const intLost = Math.floor(prevPlayerHP) - Math.floor(player.currentHealth);
            
            if (intLost > 0 && (!player._lastDamageTextTime || time - player._lastDamageTextTime > 0.5)) {
                this.ui.showDamage(intLost, player.root.position.clone().add(new THREE.Vector3(0, 2, 0)), true);
                player._lastDamageTextTime = time;
            }
            
            if (died) {
                this.gm.gameOver();
            }
        }
    }
}