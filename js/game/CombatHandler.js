import * as THREE from 'three';
import { CollisionUtils } from '../utils/CollisionUtils.js';

/**
 * CombatHandler
 * Centralized processor for all damage, hit detection, and death events.
 * Handles both Player hitting Enemies and Enemies hitting Player.
 */
export class CombatHandler {
    constructor(gameManager) {
        this.gm = gameManager;
    }

    /**
     * Central entry point for processing a hit.
     * @param {Object} source - The attacker (Player or Enemy entity)
     * @param {Object} target - The victim (Player or Enemy entity)
     * @param {Object} attackData - Details about the attack
     * @param {number} attackData.damage - Base damage amount
     * @param {boolean} [attackData.isCrit] - Whether it is a critical hit (optional override)
     * @param {number} [attackData.critChance] - Chance to crit (if isCrit not pre-decided)
     * @param {number} [attackData.critDamage] - Multiplier for crit (if isCrit not pre-decided)
     * @param {THREE.Vector3} [attackData.position] - World position of impact
     * @param {number} [attackData.knockback] - Knockback force magnitude
     * @param {string} [attackData.hitSound] - Sound ID to play
     * @param {string} [attackData.hitColor] - Particle color
     * @param {boolean} [attackData.skipMitigation] - Ignore dodge/shield
     */
    processHit(source, target, attackData) {
        if (!target || target.state === 'DEAD' || target.state === 'DYING') return;

        // Handle Special "Pillar" Target (Environment)
        if (target.state === 'PILLAR') {
            if (attackData.aoeRadius > 0) {
                this.triggerAoE(attackData.position || target.root.position, attackData, source);
            }
            return;
        }

        const isPlayerVictim = (target === this.gm.player);

        // Player is invincible if game is not in active PLAYING state (e.g. victory or death sequence)
        if (isPlayerVictim && this.gm.state !== 'PLAYING') return;
        
        // --- Defense / Mitigation Phase ---
        if (isPlayerVictim) {
            const dodgeChance = target.stats.dodge || 0;
            if (!attackData.skipMitigation && Math.random() < dodgeChance) {
                this.gm.ui?.floatingText.spawn("DODGE", target.root.position.clone().add(new THREE.Vector3(0, 2, 0)), { color: '#ffffff', duration: 0.5 });
                return; // Hit avoided
            }
        } else {
            // Enemy Defense
            // (Enemies currently have no dodge stats, but shielding is handled in takeDamage)
        }

        // --- Damage Calculation Phase ---
        let damage = attackData.damage || 0;
        let isCrit = attackData.isCrit || false;

        // If attacker is player, calculate crits if not already done
        if (source && source === this.gm.player && !isCrit) {
            const pStats = source.stats;
            const critChance = (attackData.critChance !== undefined) ? attackData.critChance : (pStats.critChance || 0);
            const critMult = (attackData.critDamage !== undefined) ? attackData.critDamage : (pStats.critDamage || 2.0);
            
            if (critChance > 0 && pStats && Math.random() < critChance) {
                damage *= critMult;
                isCrit = true;
            }
        }

        // --- Application Phase ---
        if (damage > 0) {
            const prevHP = target.currentHealth;
            
            // Apply damage to entity
            // For enemies, takeDamage returns detailed result object. For player, we assume simple reduction.
            let result = { isDead: false, severed: null };
            
            if (isPlayerVictim) {
                target.takeDamage(damage);
                if (target.currentHealth <= 0) result.isDead = true;
                this.gm.runStatsManager.addDamageTaken(prevHP - target.currentHealth, target.currentHealth);
                this.gm.audioManager.playSound('hit', 0.5); // Player hit sound
            } else {
                result = target.takeDamage(damage);
                target.triggerHitEffect(); // Flash
                this.gm.runStatsManager.addDamageDealt(prevHP - target.currentHealth);
            }

            // --- Visual Feedback Phase ---
            const hitPos = attackData.position || target.root.position.clone().add(new THREE.Vector3(0, 1, 0));
            const intDmg = Math.floor(prevHP) - Math.floor(target.currentHealth);
            
            if (this.gm.ui && intDmg > 0) {
                const uiPos = target.root.position.clone().add(new THREE.Vector3(0, isPlayerVictim ? 2 : 2.5, 0));
                this.gm.ui.showDamage(intDmg, uiPos, isPlayerVictim, isCrit);
            }

            // Hit FX
            const hitColor = attackData.hitColor || (isPlayerVictim ? '#FF0000' : '#FFFFFF');
            this.gm.particleManager.spawnImpact(hitPos, hitColor, 4);
            if (!isPlayerVictim) {
                this.gm.particleManager.spawnBlood(hitPos, 3);
            }

            // Hit Sound
            if (attackData.hitSound) {
                this.gm.audioManager.playSound(attackData.hitSound, 0.2);
            } else if (!isPlayerVictim) {
                this.gm.audioManager.playSound('hit', 0.2);
            }

            // Vampirism (Player Attacking)
            if (source && source === this.gm.player && source.stats && source.stats.vampirism > 0) {
                this.handleVampirism(source, damage, target.root.position);
            }
            
            // Weapon-specific Lifesteal
            if (attackData.lifesteal && attackData.lifesteal > 0 && source && source === this.gm.player) {
                this.handleVampirism(source, damage * attackData.lifesteal, target.root.position);
            }

            // Knockback
            if (attackData.knockback !== 0 && !isPlayerVictim) { // Don't knockback player for now, handled by input mainly
                const knockStrength = attackData.knockback || (source && source.stats ? source.stats.knockback : 0);
                if (knockStrength > 0 && source && source.root) {
                    const knockDir = target.root.position.clone().sub(source.root.position).normalize().setY(0);
                    target.root.position.add(knockDir.multiplyScalar(knockStrength * 0.15));
                }
            } else if (isPlayerVictim && attackData.knockback && source && source.root) {
                 const knockDir = target.root.position.clone().sub(source.root.position).normalize().setY(0);
                 target.velocity.add(knockDir.multiplyScalar(attackData.knockback));
            }

            // Death Handling
            if (result.severed) {
                this.gm.limbHandler.spawnLimb(result.severed);
                this.gm.audioManager.playSound('sever', 0.1);
            }
            if (result.isDead) {
                if (isPlayerVictim) {
                    this.gm.startDeathSequence();
                } else {
                    this.onEnemyKilled(target);
                }
            }
        }

        // --- Post-Hit Effects Phase ---

        // Trigger AoE
        if (attackData.aoeRadius > 0) {
            this.triggerAoE(attackData.position || target.root.position, attackData, source);
        }

        // Trigger Chain Lightning (only for player weapons)
        if (!isPlayerVictim && attackData.chains > 0 && !attackData._hasChainedThisTick) {
            // Prevent recursive chain loops within the same logic tick
            attackData._hasChainedThisTick = true;
            this.handleChain(source, target, attackData);
        }

        // Trigger Lingering Zone
        if (!isPlayerVictim && attackData.zoneSize > 0 && !attackData.isPersistent) {
            this.spawnLingeringZone(attackData.position || target.root.position, attackData, source);
        }
    }

    handleChain(source, target, attackData) {
        const enemies = this.gm.getEnemies();
        const chainRange = 6.0;
        const chainRangeSq = chainRange * chainRange;
        
        // Find nearest enemy that isn't the target
        let nearest = null;
        let minDistSq = Infinity;
        
        enemies.forEach(enemy => {
            if (enemy === target || enemy.state !== 'ACTIVE') return;
            const distSq = target.root.position.distanceToSquared(enemy.root.position);
            if (distSq < chainRangeSq && distSq < minDistSq) {
                minDistSq = distSq;
                nearest = enemy;
            }
        });

        if (nearest) {
            // Visual for chain
            this.gm.particleManager.spawnImpact(target.root.position, attackData.hitColor || '#ffffff', 2);
            
            // Recursive hit with reduced chains
            const nextAttackData = {
                ...attackData,
                chains: attackData.chains - 1,
                damage: attackData.damage * 0.8, // Falloff
                aoeRadius: 0, // Don't re-trigger massive AoE on every jump
                _hasChainedThisTick: false 
            };
            
            this.processHit(source, nearest, nextAttackData);
        }
    }

    spawnLingeringZone(position, attackData, source) {
        const geo = new THREE.CircleGeometry(attackData.zoneSize, 24);
        geo.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({
            color: attackData.hitColor || '#ffffff',
            transparent: true,
            opacity: 0.4,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const mesh = new THREE.Mesh(geo, mat);
        
        this.gm.attackManager.addAttack({
            mesh: mesh,
            position: position.clone().add(new THREE.Vector3(0, 0.1, 0)),
            life: attackData.zoneDuration || 2.0,
            damage: attackData.damage * 0.3, // Continuous low damage
            owner: source,
            piercing: true,
            isPersistent: true,
            hitInterval: 0.4,
            radius: attackData.zoneSize,
            onUpdate: (att, dt) => {
                att.mesh.material.opacity = (att.life / (attackData.zoneDuration || 2.0)) * 0.4;
            }
        });
    }

    triggerAoE(position, attackData, source) {
        const radius = attackData.aoeRadius;
        const damage = attackData.aoeDamage || 0;
        const dotDmg = attackData.dotDamage || 0;
        const dotDur = attackData.dotDuration || 0;

        // Visual
        this.gm.particleManager.spawnAoE(position, radius, attackData.hitColor || '#ffffff');

        // Logic
        const aoeCircle = { x: position.x, z: position.z, radius: radius };
        
        // Currently AoE only hits Enemies (Player AoE friendly fire is OFF)
        if (source === this.gm.player) {
            const enemies = this.gm.getEnemies();
            enemies.forEach(enemy => {
                if (enemy.state !== 'ACTIVE') return;
                
                const enemyCircle = { x: enemy.root.position.x, z: enemy.root.position.z, radius: enemy.radius || 0.4 };
                if (CollisionUtils.checkCircleCircle(aoeCircle, enemyCircle)) {
                    // Recursive call to process hit with stripped data to avoid infinite loops
                    // (Ensure aoeRadius is 0 in recursive call)
                    this.processHit(source, enemy, {
                        damage: damage,
                        position: enemy.root.position.clone(),
                        hitColor: attackData.hitColor,
                        hitSound: null, // Don't spam sound for every AoE hit
                        aoeRadius: 0 // Prevent recursion
                    });

                    if (dotDmg > 0 && dotDur > 0) {
                        enemy.applyDoT(dotDmg, dotDur);
                    }
                }
            });
        }
    }

    handleVampirism(player, damageDealt, visualPos) {
        const amount = damageDealt * player.stats.vampirism;
        if (amount <= 0) return;
        
        const prevHP = player.currentHealth;
        player.heal(amount);
        const intHealed = Math.floor(player.currentHealth) - Math.floor(prevHP);
        
        if (this.gm.ui && intHealed > 0) {
            this.gm.ui.showHealing(intHealed, visualPos.clone().add(new THREE.Vector3(0, 2.8, 0)));
        }
    }

    onEnemyKilled(enemy) {
        this.gm.runStatsManager.addKill();

        // Identify if this is a main boss (any boss variant that isn't a mini-boss)
        const isMainBoss = enemy.type.startsWith('boss') && enemy.type !== 'boss_mini';

        if (isMainBoss) {
            this.gm.spawnManager.stopSpawning();
        }

        this.gm.audioManager.playSound('explode', 0.3);
        this.gm.particleManager.spawnBlood(enemy.root.position.clone().add(new THREE.Vector3(0, 0.5, 0)), 15);
        
        ['head', 'lArm', 'rArm', 'lLeg', 'rLeg'].forEach(partName => {
            const data = enemy.severPart(partName);
            if (data) {
                const isHead = (partName === 'head');
                let type = 'basic';
                // Only the main bosses drop the special boss_head which ends the wave
                if (isHead && isMainBoss) type = 'boss_head';
                this.gm.limbHandler.spawnLimb(data, isHead, type);
            }
        });

        setTimeout(() => {
            this.gm.spawnManager.removeEnemy(enemy, this.gm.shadowManager);
        }, 100);
    }

    // Compatibility method for AttackManager callback
    handleAttackHit(source, target, attack) {
        // Forward to the new pipeline
        this.processHit(source, target, attack);
    }
}