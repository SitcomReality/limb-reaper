import * as THREE from 'three';

export const ENEMY_ABILITIES = {
    melee: {
        id: 'melee',
        range: 2.0,
        cooldown: 1.5,
        perform: (enemy, gameManager) => {
            const player = gameManager.player || window.playerRef;
            if (!player) return;
            
            const dist = enemy.root.position.distanceTo(player.root.position);
            // Allow slightly larger hit radius than activation radius to account for movement delay
            if (dist <= 2.5) { 
                 // Visual Swing Feedback
                 enemy.root.position.add(player.root.position.clone().sub(enemy.root.position).normalize().multiplyScalar(0.4));
                 
                 // Process via unified combat handler
                 gameManager.combatHandler.processHit(enemy, player, {
                     damage: enemy.stats.damage * (enemy.getDamageFactor?.() ?? 1),
                     knockback: 4.0,
                     hitSound: 'hit',
                     position: player.root.position.clone().add(new THREE.Vector3(0, 1, 0))
                 });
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
            const dmg = enemy.stats.damage * 4.0;
            
            // Visuals
            gameManager.particleManager.spawnAoE(enemy.root.position, range, '#FF2200');
            gameManager.audioManager.playSound('explode');
            
            const dist = enemy.root.position.distanceTo(player.root.position);
            if (dist <= range) {
                 gameManager.combatHandler.processHit(enemy, player, {
                     damage: dmg,
                     knockback: 15.0,
                     hitSound: null, // Explode sound already played
                     skipMitigation: false
                 });
            }
            
            // Bomber dies (self-destruct)
            // Use direct takeDamage to bypass mitigation checks or just force kill
            enemy.takeDamage(99999);
            gameManager.combatHandler.onEnemyKilled(enemy);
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
            
            const speed = 3.5;
            const dmg = enemy.stats.damage * (enemy.getDamageFactor?.() ?? 1);
            
            gameManager.attackManager.addAttack({
                mesh: null,
                position: startPos,
                velocity: dir.multiplyScalar(speed),
                life: 3.0,
                damage: dmg,
                owner: enemy,
                ownerType: 'ENEMY',
                radius: 0.3,
                hitColor: '#FF0000',
                fxRef: gameManager.fxManager.spawnBillboard({
                    sprite: 'orb',
                    position: startPos,
                    velocity: dir.multiplyScalar(speed),
                    scale: 0.5,
                    color: '#FF0000',
                    life: 3.0
                })
            });
            gameManager.audioManager.playSound('shoot_fire', 1.5);
        }
    },
    snipe: {
        id: 'snipe',
        range: 22.0,
        cooldown: 5.0,
        perform: (enemy, gameManager) => {
            const player = gameManager.player || window.playerRef;
            if (!player) return;

            const startPos = enemy.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
            const targetPos = player.root.position.clone().add(new THREE.Vector3(0, 0.5, 0));
            const toTarget = targetPos.clone().sub(startPos);
            const length = toTarget.length();
            const dir = toTarget.clone().normalize();

            // Fairness: the dark shows you where it is aiming before it fires.
            const beamGeo = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(0, 0, 0),
                new THREE.Vector3(0, 0, length)
            ]);
            const beamMat = new THREE.LineBasicMaterial({
                color: 0xFF00FF,
                transparent: true,
                opacity: 0.65
            });
            const beam = new THREE.Line(beamGeo, beamMat);
            beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);

            gameManager.attackManager.addAttack({
                mesh: beam,
                position: startPos,
                life: 0.75,
                owner: enemy,
                ownerType: 'TELEGRAPH',
                radius: 0.05,
                hitColor: '#FF00FF',
                onUpdate: (att) => {
                    att.mesh.material.opacity = 0.35 + Math.sin(att.age * 28) * 0.3;
                },
                onExpire: () => {
                    // A corpse does not get to finish its shot.
                    if (!enemy || enemy.state === 'DEAD' || enemy.state === 'DYING') return;
                    const dmg = enemy.stats.damage * 2.0 * (enemy.getDamageFactor?.() ?? 1);
                    const speed = 3.2;
                    gameManager.attackManager.addAttack({
                        mesh: null,
                        position: startPos,
                        velocity: dir.clone().multiplyScalar(speed),
                        life: 2.0,
                        damage: dmg,
                        owner: enemy,
                        ownerType: 'ENEMY',
                        radius: 0.5,
                        hitColor: '#FF00FF',
                        fxRef: gameManager.fxManager.spawnBillboard({
                            sprite: 'orb',
                            position: startPos,
                            velocity: dir.clone().multiplyScalar(speed),
                            scale: 0.8,
                            color: '#FF00FF',
                            life: 2.0
                        })
                    });
                    gameManager.audioManager.playSound('shoot_lightning', 0.6);
                }
            });
            gameManager.audioManager.playSound('shoot_lightning', 0.25);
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