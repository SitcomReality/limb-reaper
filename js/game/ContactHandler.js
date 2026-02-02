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
            // Pass gameManager for ability logic
            enemy.updateEnemy(time, delta, player.root.position, this.gm.shadowManager, this.gm.environmentManager, this.gm);
            
            // Physics Pushing Only - No Damage Here
            const isColliding = CollisionUtils.checkCircleCircle(
                { x: player.root.position.x, z: player.root.position.z, radius: player.radius },
                { x: enemy.root.position.x, z: enemy.root.position.z, radius: enemy.radius }
            );

            if (enemy.state === 'ACTIVE' && isColliding) {
                this.processPhysicsPush(player, enemy);
            }
        });
    }

    processPhysicsPush(player, enemy) {
        // Simple separation logic to prevent stacking inside the player
        const dx = player.root.position.x - enemy.root.position.x;
        const dz = player.root.position.z - enemy.root.position.z;
        const distSq = dx*dx + dz*dz;
        const dist = Math.sqrt(distSq);
        
        if (dist > 0.01) {
            const pushFactor = 0.05; // Soft push
            const pushX = (dx / dist) * pushFactor;
            const pushZ = (dz / dist) * pushFactor;
            
            // Push enemy away (player is heavier/controlled by input mostly)
            enemy.root.position.x -= pushX * 2;
            enemy.root.position.z -= pushZ * 2;
            
            // Slight nudge to player?
            // player.velocity.x += pushX * 5;
            // player.velocity.z += pushZ * 5;
        }
    }
}