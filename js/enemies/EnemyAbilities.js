import * as THREE from 'three';

export const ENEMY_ABILITIES = {
    melee: {
        id: 'melee',
        range: 2.0,
        cooldown: 1.5,
        perform: (enemy, gameManager) => {
            const player = gameManager.player || window.playerRef;
            if (!player) return;
            
            // Check exact distance to be sure, although caller does rough check
            const dist = enemy.root.position.distanceTo(player.root.position);
            // Allow slightly larger hit radius than activation radius to account for movement delay
            if (dist <= 2.5) { 
                 const dmg = enemy.stats.damage;
                 const dodgeChance = player.stats.dodge || 0;
                 
                 // Visual Swing Feedback
                 enemy.root.position.add(player.root.position.clone().sub(enemy.root.position).normalize().multiplyScalar(0.4));
                 
                 if (Math.random() >= dodgeChance) {
                     player.takeDamage(dmg);
                     // Floating text from the player's perspective
                     if (gameManager.ui) {
                         gameManager.ui.showDamage(Math.floor(dmg), player.root.position.clone().add(new THREE.Vector3(0, 2, 0)), true);
                     }
                     gameManager.audioManager.playSound('hit', 0.5);
                     
                     // Knockback Player
                     const pushDir = player.root.position.clone().sub(enemy.root.position).normalize();
                     player.velocity.add(pushDir.multiplyScalar(4.0));
                 } else {
                     if (gameManager.ui) {
                         gameManager.ui.floatingText.spawn("DODGE", player.root.position.clone().add(new THREE.Vector3(0, 2, 0)), { color: '#ffffff', duration: 0.5 });
                     }
                 }
            }
        }
    },
    explode: {
        id: 'explode',
        range: 1.5,
        cooldown: 0.1,
        perform: (enemy, gameManager) => {
            const player = gameManager.player || window.playerRef;
            const range = 4.0;
            const dmg = enemy.stats.damage * 4.0; // High burst
            
            gameManager.particleManager.spawnAoE(enemy.root.position, range, '#FF2200');
            gameManager.audioManager.playSound('explode');
            
            const dist = enemy.root.position.distanceTo(player.root.position);
            if (dist <= range) {
                 const dodgeChance = player.stats.dodge || 0;
                 if (Math.random() >= dodgeChance) {
                     player.takeDamage(dmg);
                     if (gameManager.ui) {
                        gameManager.ui.showDamage(Math.floor(dmg), player.root.position.clone().add(new THREE.Vector3(0, 2, 0)), true);
                     }
                     const pushDir = player.root.position.clone().sub(enemy.root.position).normalize();
                     player.velocity.add(pushDir.multiplyScalar(15));
                 }
            }
            // Bomber dies
            enemy.takeDamage(99999);
        }
    },
    shoot: {
        id: 'shoot',
        range: 12.0,
        cooldown: 2.5,
        perform: (enemy, gameManager) => {
            const player = gameManager.player || window.playerRef;
            const startPos = enemy.root.position.clone().add(new THREE.Vector3(0, 1.0, 0));
            const targetPos = player.root.position.clone().add(new THREE.Vector3(0, 0.5, 0));
            const dir = targetPos.sub(startPos).normalize();
            
            // Reduced projectile speed so players can visually track and dodge
            const speed = 5.0;
            const dmg = enemy.stats.damage;
            
            // Use a high-contrast pale-yellow for enemy projectiles so they stand out from enemy bodies
            const projColor = '#FFFF66';

            gameManager.attackManager.addAttack({
                mesh: null,
                position: startPos,
                velocity: dir.multiplyScalar(speed),
                life: 4.0, // slightly longer life so slower projectiles persist long enough
                damage: dmg,
                owner: enemy,
                ownerType: 'ENEMY',
                radius: 0.3,
                hitColor: projColor,
                fxRef: gameManager.fxManager.spawnBillboard({
                    sprite: 'orb',
                    position: startPos,
                    velocity: dir.multiplyScalar(speed),
                    scale: 0.6,
                    color: projColor,
                    life: 4.0
                })
            });
            gameManager.audioManager.playSound('shoot_fire', 1.2);
        }
    },
    snipe: {
        id: 'snipe',
        range: 22.0,
        cooldown: 5.0,
        perform: (enemy, gameManager) => {
            const player = gameManager.player || window.playerRef;
            const startPos = enemy.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
            const targetPos = player.root.position.clone().add(new THREE.Vector3(0, 0.5, 0));
            const dir = targetPos.sub(startPos).normalize();
            
            // Lower snipe projectile speed to make telegraphed shots dodgeable
            const speed = 9.0;
            const dmg = enemy.stats.damage * 2.0;
            
            // Distinct warm-orange color for heavy snipe bolts
            const projColor = '#FFAA00';
            
             gameManager.attackManager.addAttack({
                mesh: null, 
                position: startPos,
                velocity: dir.multiplyScalar(speed),
                life: 3.0,
                damage: dmg,
                owner: enemy,
                ownerType: 'ENEMY',
                radius: 0.6,
                hitColor: projColor,
                fxRef: gameManager.fxManager.spawnBillboard({
                    sprite: 'orb',
                    position: startPos,
                    velocity: dir.multiplyScalar(speed),
                    scale: 0.9,
                    color: projColor,
                    life: 3.0
                })
            });
             gameManager.audioManager.playSound('shoot_lightning', 0.6);
        }
    },
    summon: {
        id: 'summon',
        range: 15.0,
        cooldown: 12.0,
        perform: (enemy, gameManager) => {
            const player = gameManager.player || window.playerRef;
            if (!player) return;

            for(let i=0; i<3; i++) {
                const angle = (i / 3) * Math.PI * 2;
                const offset = new THREE.Vector3(Math.cos(angle)*2, 0, Math.sin(angle)*2);
                const pos = enemy.root.position.clone().add(offset);
                const minion = gameManager.spawnManager.spawnEnemy('basic', player.root.position);
                if (minion) {
                    minion.root.position.copy(pos);
                    minion.state = 'SPAWNING';
                    minion.spawnTimer = 0;
                }
            }
            gameManager.particleManager.spawnAoE(enemy.root.position, 3, '#AA00FF');
            if (gameManager.ui) {
                gameManager.ui.floatingText.spawn("SUMMON", enemy.root.position.clone().add(new THREE.Vector3(0, 3, 0)), { color: '#AA00FF' });
            }
        }
    },
    teleport: {
        id: 'teleport',
        range: 12.0,
        cooldown: 6.0,
        perform: (enemy, gameManager) => {
            const player = gameManager.player || window.playerRef;
            const angle = Math.random() * Math.PI * 2;
            const dist = 5.0;
            const targetPos = player.root.position.clone().add(new THREE.Vector3(Math.cos(angle)*dist, 0, Math.sin(angle)*dist));
            
            gameManager.particleManager.spawnAoE(enemy.root.position, 1, '#00FFFF');
            enemy.root.position.copy(targetPos);
            gameManager.particleManager.spawnAoE(targetPos, 1, '#00FFFF');
            if (gameManager.ui) {
                gameManager.ui.floatingText.spawn("BLINK", enemy.root.position.clone().add(new THREE.Vector3(0, 3, 0)), { color: '#00FFFF' });
            }
        }
    },
    shield: {
        id: 'shield',
        range: 30.0,
        cooldown: 15.0,
        perform: (enemy, gameManager) => {
            enemy.isShielded = true;
            enemy.shieldTimer = 5.0;
            if (!enemy.shieldMesh) {
                const geo = new THREE.SphereGeometry(1.2, 16, 16);
                const mat = new THREE.MeshBasicMaterial({ color: 0x0088FF, transparent: true, opacity: 0.3, wireframe: true });
                enemy.shieldMesh = new THREE.Mesh(geo, mat);
                enemy.root.add(enemy.shieldMesh);
            }
            enemy.shieldMesh.visible = true;
            if (gameManager.ui) {
                gameManager.ui.floatingText.spawn("SHIELD", enemy.root.position.clone().add(new THREE.Vector3(0, 3, 0)), { color: '#0088FF' });
            }
        }
    }
};