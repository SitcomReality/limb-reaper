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

        // Player-side conditional damage: execute wounded targets, punish marks.
        if (!isPlayerVictim && source === this.gm.player) {
            if (attackData.execute > 0 && target.stats?.maxHealth) {
                const healthFraction = target.currentHealth / target.stats.maxHealth;
                if (healthFraction <= 0.4) damage *= (1 + attackData.execute);
            }
            if (target.markedTimer > 0) damage *= 1.35;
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
                // Web slow from arachnid
                if (attackData.web && typeof target.slowTimer === 'number') {
                    target.slowTimer = 2.5;
                }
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

            // Enhanced Hit FX based on attack type
            const hitColor = attackData.hitColor || (isPlayerVictim ? '#FF0000' : '#FFFFFF');
            this.spawnEnhancedHitEffects(hitPos, hitColor, attackData, isCrit, !isPlayerVictim);

            // Hit Sound
            if (attackData.hitSound) {
                this.gm.audioManager.playSound(attackData.hitSound, 0.2);
            } else if (!isPlayerVictim) {
                this.gm.audioManager.playSound('hit', 0.2);
            }

            // Weapon Lifesteal (Player Attacking)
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
                // A part cut off before the killing blow is a 2-meat pickup:
                // the reason to fight at an angle rather than straight on.
                this.gm.limbHandler.spawnLimb(result.severed, false, 'basic', true);
                this.gm.audioManager.playSound('sever', 0.1);
            }
            if (result.isDead) {
                if (isPlayerVictim) {
                    this.gm.startDeathSequence();
                } else {
                    this.onEnemyKilled(target, attackData);
                }
            }

            // Thorn Rosary reflects after the hit has landed.
            if (isPlayerVictim && source && source !== target) {
                const taken = Math.max(0, prevHP - target.currentHealth);
                if (taken > 0) this.gm.relicManager?.onPlayerHit(source, taken);
            }

            // Apply DoT to primary target if applicable
            if (!isPlayerVictim && attackData.dotDamage > 0 && attackData.dotDuration > 0) {
                target.applyDoT(attackData.dotDamage, attackData.dotDuration);
            }

            // Chaining logic for any weapon with the property
            if (!isPlayerVictim && attackData.chains > 0) {
                this.triggerChain(target, attackData, source);
            }

            // Capstone hooks. Storm counts every hit, including kills; the
            // mark and the extra sever need a survivor.
            if (!isPlayerVictim && source === this.gm.player) {
                if (attackData.capstone === 'storm') {
                    this.handleStormCapstone(source, attackData);
                }
                if (target.state === 'ACTIVE') {
                    if (attackData.harvestChance > 0 && Math.random() < attackData.harvestChance) {
                        this.severExtraLimb(target, source);
                    }
                    if (attackData.capstone === 'rend' && typeof target.setMarked === 'function') {
                        target.setMarked(5);
                    }
                }
            }
        }

        // Trigger AoE Chain
        if (attackData.aoeRadius > 0) {
            this.triggerAoE(attackData.position || target.root.position, attackData, source);
        }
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

    onEnemyKilled(enemy, attackData = null) {
        // Death can be signalled by more than one system (direct hit, dev
        // cheat, wave-clear spectacle). Reward and dismember exactly once.
        if (enemy._deathHandled) return;
        enemy._deathHandled = true;

        const deathPos = enemy.root.position.clone();

        this.gm.runStatsManager.addKill(enemy.type);

        // Identify if this is a main boss (any boss variant that isn't a mini-boss)
        const isMainBoss = enemy.type.startsWith('boss') && enemy.type !== 'boss_mini';

        if (isMainBoss) {
            this.gm.spawnManager.stopSpawning();
            this.gm.runStatsManager.addBossKill();
        }

        // Kill meat + boss dust are the core of the run economy.
        this.gm.economy.awardKill(enemy);
        if (isMainBoss) {
            this.gm.economy.awardBossDust(enemy.type === 'boss_final', deathPos.clone().add(new THREE.Vector3(0, 3, 0)));
        }

        // Reaper's Due: a marked corpse pays a tithe.
        if (enemy.markedTimer > 0) {
            const bonusPos = deathPos.clone();
            bonusPos.y += 2.2;
            this.gm.economy.addMeat(15, bonusPos, { size: '1.15em' });
            this.gm.particleManager.spawnImpact(deathPos, '#8CFF5A', 12);
        }

        // Relic kill triggers (Grave Bloom, Long Thirst, Carrion Burst).
        this.gm.relicManager?.onKill(enemy, deathPos);

        // Conflagration: the kill becomes a fire pool.
        if (attackData && attackData.capstone === 'pyre') {
            const weapon = this.gm.player?.weapons?.[attackData.weaponSlot];
            const weaponDamage = weapon?.getMappedStats?.().damage || 10;
            this.gm.particleManager.spawnAoE(deathPos, 2.6, '#FF7A2E');
            this.triggerAoE(deathPos, {
                aoeRadius: 2.6,
                aoeDamage: weaponDamage * 0.5,
                position: deathPos.clone(),
                hitColor: '#FF7A2E'
            }, this.gm.player);
            this.gm.attackManager.spawnGroundZone({
                position: deathPos,
                radius: 2.2,
                duration: 3.0,
                damage: weaponDamage * 0.25,
                color: '#FF7A2E',
                owner: this.gm.player,
                weaponSlot: attackData.weaponSlot
            });
            this.gm.audioManager.playSound('explode', 0.2);
        }

        this.gm.audioManager.playSound('explode', 0.3);
        this.gm.particleManager.spawnBlood(enemy.root.position.clone().add(new THREE.Vector3(0, 0.5, 0)), 15);
        
        // Sever every severable part on the rig and drop them as physics loot.
        const severable = enemy.getSeverableParts ? enemy.getSeverableParts() : ['head', 'lArm', 'rArm', 'lLeg', 'rLeg'];
        severable.forEach(partName => {
            const data = enemy.severPart(partName);
            if (data) {
                const isHead = enemy.parts[partName]?.part?.limbType === 'head' || partName === 'head';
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

    /** Harvest Edge: cut an extra part off a survivor. */
    severExtraLimb(enemy, source) {
        const options = (enemy.getSeverableParts ? enemy.getSeverableParts() : ['lArm', 'rArm', 'lLeg', 'rLeg'])
            .filter(p => !enemy.severedParts.has(p) && enemy.parts[p]?.part?.limbType !== 'head');
        if (!options.length) return;
        const part = options[Math.floor(Math.random() * options.length)];
        const data = enemy.severPart(part);
        if (!data) return;

        this.gm.limbHandler.spawnLimb(data, false, 'basic', true);
        this.gm.audioManager.playSound('sever', 0.15);
        if (typeof enemy.onPartSevered === 'function') enemy.onPartSevered(part);

        const pos = enemy.root.position.clone();
        pos.y += 2.2;
        this.gm.ui?.floatingText?.spawn('SEVERED', pos, { color: '#8CFF5A', size: '0.8em', duration: 0.6 });
    }

    /** Tempest: every third hit from a storm-capstone weapon calls a nova. */
    handleStormCapstone(source, attackData) {
        const weapon = source?.weapons?.[attackData.weaponSlot];
        if (!weapon) return;

        weapon._stormHits = (weapon._stormHits || 0) + 1;
        if (weapon._stormHits % 3 !== 0) return;

        const baseDamage = (weapon.getMappedStats?.().damage || 10) * 0.7;
        const origin = source.root.position.clone();
        const targets = this.gm.getEnemies()
            .filter(e => e.state === 'ACTIVE' && e.root.position.distanceToSquared(origin) <= 81)
            .slice(0, 5);

        this.gm.particleManager.spawnAoE(origin, 3.4, '#38D9FF');
        const textPos = origin.clone();
        textPos.y += 3.2;
        this.gm.ui?.floatingText?.spawn('TEMPEST', textPos, { color: '#38D9FF', size: '1.2em', duration: 0.9 });
        this.gm.audioManager.playSound('shoot_lightning', 0.4);

        targets.forEach(target => {
            const hitPos = target.root.position.clone();
            hitPos.y += 1.2;
            this.gm.particleManager.spawnImpact(hitPos, '#38D9FF', 8);
            this.processHit(source, target, {
                damage: baseDamage,
                position: target.root.position.clone(),
                hitColor: '#38D9FF',
                hitSound: null,
                aoeRadius: 0,
                aoeDamage: 0,
                capstone: null
            });
        });
    }

    // Compatibility method for AttackManager callback
    handleAttackHit(source, target, attack) {
        // Forward to the new pipeline
        this.processHit(source, target, attack);
    }

    triggerChain(target, attackData, source) {
        const chainsLeft = attackData.chains;
        if (chainsLeft <= 0) return;

        // Track history to avoid hitting the same enemy twice in a chain
        const history = attackData.chainHistory || [];
        if (!history.includes(target)) {
            history.push(target);
        }

        const enemies = this.gm.getEnemies();
        const rangeSq = 225; // 15 unit jump radius
        const sourcePos = target.root.position;

        // Find nearest active enemy that isn't already hit in this chain history
        let nextTarget = null;
        let minDistSq = rangeSq;

        enemies.forEach(e => {
            if (e.state === 'ACTIVE' && !history.includes(e)) {
                const dSq = e.root.position.distanceToSquared(sourcePos);
                if (dSq < minDistSq) {
                    minDistSq = dSq;
                    nextTarget = e;
                }
            }
        });

        if (nextTarget) {
            const startPos = sourcePos.clone().add(new THREE.Vector3(0, 1.0, 0));
            const endPos = nextTarget.root.position.clone().add(new THREE.Vector3(0, 1.0, 0));
            const dir = endPos.sub(startPos).normalize();
            
            // Jump projectile properties
            const jumpSpeed = 22;
            const velocity = dir.multiplyScalar(jumpSpeed);
            const hitColor = attackData.hitColor || '#38D9FF';
            const distance = startPos.distanceTo(endPos);

            // Spawn the "jumping" projectile with spectacular lightning visual
            const fxRef = this.gm.fxManager?.spawnBillboard({
                sprite: 'lightning',
                position: startPos,
                velocity: velocity,
                scale: 0.8,
                color: hitColor,
                life: distance / jumpSpeed * 1.2, // Life based on distance
                rotationSpeed: 4, // Fast rotation for electric feel
                pulseSpeed: 2 // Strong pulsing
            });

            this.gm.attackManager.addAttack({
                mesh: null,
                position: startPos,
                velocity: velocity,
                life: distance / jumpSpeed * 1.2,
                damage: (attackData.damage || 10) * 0.85, // 15% damage decay per jump
                chains: chainsLeft - 1,
                chainHistory: [...history], // Clone history for this branch
                owner: source,
                radius: 0.5,
                hitColor: hitColor,
                aoeRadius: 0, // Disable AoE on jumps to prevent recursive explosions
                hitSound: 'shoot_lightning',
                fxRef: fxRef,
                weaponSlot: attackData.weaponSlot,
                capstone: attackData.capstone
            });

            // Spawn additional branching lightning particles for visual flair
            if (this.gm.fxManager && chainsLeft > 1) {
                this.spawnChainBranches(startPos, endPos, hitColor, chainsLeft);
            }
        }
    }

    spawnChainBranches(startPos, endPos, color, chainsLeft) {
        const midPoint = startPos.clone().lerp(endPos, 0.5);
        const dir = endPos.clone().sub(startPos).normalize();
        const perp = new THREE.Vector3(-dir.z, 0, dir.x); // Perpendicular in XZ plane
        
        // Spawn 2-3 branching arcs
        const branchCount = Math.min(3, chainsLeft);
        for (let i = 0; i < branchCount; i++) {
            const side = (i % 2 === 0 ? 1 : -1) * (0.5 + Math.random() * 0.5);
            const branchOffset = perp.clone().multiplyScalar(side * 3);
            const branchPos = midPoint.clone().add(branchOffset).add(new THREE.Vector3(0, 0.5 + Math.random() * 1, 0));
            
            // Brief branching arc visual
            this.gm.fxManager.spawnBillboard({
                sprite: 'spark',
                position: branchPos,
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 2,
                    Math.random() * 3 + 1,
                    (Math.random() - 0.5) * 2
                ),
                scale: 0.3 + Math.random() * 0.2,
                color: color,
                life: 0.3 + Math.random() * 0.2,
                rotationSpeed: 6,
                pulseSpeed: 3
            });
            
            // Small lightning bolt at branch point
            this.gm.fxManager.spawnBillboard({
                sprite: 'lightning',
                position: branchPos,
                velocity: new THREE.Vector3(0, 0, 0),
                scale: 0.4,
                color: color,
                life: 0.2,
                rotationSpeed: 8,
                pulseSpeed: 4
            });
        }
    }

    spawnEnhancedHitEffects(position, color, attackData, isCrit, isEnemy) {
        if (!this.gm.fxManager && !this.gm.particleManager) return;
        
        const hasChains = attackData.chains > 0;
        const hasAoE = attackData.aoeRadius > 0;
        const hasDot = attackData.dotDamage > 0;
        const hasLifesteal = attackData.lifesteal > 0;
        const isCapstone = attackData.capstone;
        const isChainJump = attackData.chainHistory && attackData.chainHistory.length > 0;
        
        // Base impact
        this.gm.particleManager.spawnImpact(position, color, isCrit ? 8 : 4);
        if (isEnemy) {
            this.gm.particleManager.spawnBlood(position, isCrit ? 6 : 3);
        }
        
        // Capstone-specific hit effects
        if (isCapstone === 'storm' || hasChains || isChainJump) {
            this.spawnStormHitEffects(position, color, isCrit);
        } else if (isCapstone === 'pyre') {
            this.spawnPyreHitEffects(position, color, isCrit);
        } else if (isCapstone === 'rend') {
            this.spawnRendHitEffects(position, color, isCrit);
        } else if (hasAoE) {
            this.spawnAoEHitEffects(position, color, attackData.aoeRadius, isCrit);
        } else if (hasDot) {
            this.spawnDotHitEffects(position, color);
        } else if (hasLifesteal) {
            this.spawnLifestealHitEffects(position);
        } else {
            // Standard enhanced hit
            this.spawnStandardHitEffects(position, color, isCrit);
        }
    }

    spawnStormHitEffects(position, color, isCrit) {
        // Electric arc burst
        this.gm.fxManager.spawnBillboard({
            sprite: 'lightning',
            position: position.clone(),
            velocity: new THREE.Vector3(0, 0, 0),
            scale: isCrit ? 1.2 : 0.8,
            color: color,
            life: 0.3,
            rotationSpeed: 10,
            pulseSpeed: 5
        });
        
        // Spark burst
        for (let i = 0; i < (isCrit ? 8 : 5); i++) {
            this.gm.fxManager.spawnBillboard({
                sprite: 'spark',
                position: position.clone().add(new THREE.Vector3(
                    (Math.random() - 0.5) * 0.5,
                    Math.random() * 0.5,
                    (Math.random() - 0.5) * 0.5
                )),
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 8,
                    Math.random() * 6 + 2,
                    (Math.random() - 0.5) * 8
                ),
                scale: 0.4 + Math.random() * 0.3,
                color: color,
                life: 0.4 + Math.random() * 0.3,
                rotationSpeed: 5 + Math.random() * 5,
                pulseSpeed: 2 + Math.random() * 2
            });
        }
        
        // Electric ring
        this.gm.fxManager.spawnBillboard({
            sprite: 'rune',
            position: position.clone().add(new THREE.Vector3(0, 0.1, 0)),
            velocity: new THREE.Vector3(0, 0, 0),
            scale: 0.6,
            color: color,
            life: 0.4,
            rotationSpeed: 3,
            pulseSpeed: 2
        });
    }

    spawnPyreHitEffects(position, color, isCrit) {
        // Fire explosion
        this.gm.fxManager.spawnBillboard({
            sprite: 'boom',
            position: position.clone(),
            velocity: new THREE.Vector3(0, 0, 0),
            scale: isCrit ? 1.0 : 0.7,
            color: color,
            life: 0.4,
            rotationSpeed: 2,
            pulseSpeed: 2
        });
        
        // Flame particles
        for (let i = 0; i < (isCrit ? 10 : 6); i++) {
            this.gm.fxManager.spawnBillboard({
                sprite: 'flame',
                position: position.clone().add(new THREE.Vector3(
                    (Math.random() - 0.5) * 0.5,
                    Math.random() * 0.5,
                    (Math.random() - 0.5) * 0.5
                )),
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 6,
                    Math.random() * 8 + 3,
                    (Math.random() - 0.5) * 6
                ),
                scale: 0.4 + Math.random() * 0.3,
                color: color,
                life: 0.5 + Math.random() * 0.3,
                rotationSpeed: 0,
                pulseSpeed: 2 + Math.random() * 2
            });
        }
        
        // Ember ring
        this.gm.fxManager.spawnBillboard({
            sprite: 'star',
            position: position.clone().add(new THREE.Vector3(0, 0.1, 0)),
            velocity: new THREE.Vector3(0, 0, 0),
            scale: 0.5,
            color: color,
            life: 0.3,
            rotationSpeed: 1,
            pulseSpeed: 1.5
        });
    }

    spawnRendHitEffects(position, color, isCrit) {
        // Crystal shatter
        this.gm.fxManager.spawnBillboard({
            sprite: 'crystal',
            position: position.clone(),
            velocity: new THREE.Vector3(0, 0, 0),
            scale: isCrit ? 1.0 : 0.7,
            color: color,
            life: 0.4,
            rotationSpeed: 5,
            pulseSpeed: 2
        });
        
        // Crystal shards
        for (let i = 0; i < (isCrit ? 8 : 5); i++) {
            this.gm.fxManager.spawnBillboard({
                sprite: 'crystal',
                position: position.clone().add(new THREE.Vector3(
                    (Math.random() - 0.5) * 0.5,
                    Math.random() * 0.5,
                    (Math.random() - 0.5) * 0.5
                )),
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 10,
                    Math.random() * 5 + 2,
                    (Math.random() - 0.5) * 10
                ),
                scale: 0.3 + Math.random() * 0.2,
                color: color,
                life: 0.4 + Math.random() * 0.2,
                rotationSpeed: 4 + Math.random() * 4,
                pulseSpeed: 1 + Math.random() * 1
            });
        }
        
        // Hextech pulse
        this.gm.fxManager.spawnBillboard({
            sprite: 'hextech',
            position: position.clone().add(new THREE.Vector3(0, 0.1, 0)),
            velocity: new THREE.Vector3(0, 0, 0),
            scale: 0.6,
            color: color,
            life: 0.3,
            rotationSpeed: 2,
            pulseSpeed: 2
        });
    }

    spawnAoEHitEffects(position, color, radius, isCrit) {
        // Boom burst
        this.gm.fxManager.spawnBillboard({
            sprite: 'boom',
            position: position.clone(),
            velocity: new THREE.Vector3(0, 0, 0),
            scale: (radius / 3) * (isCrit ? 1.2 : 0.8),
            color: color,
            life: 0.4,
            rotationSpeed: 1,
            pulseSpeed: 2
        });
        
        // Ring expansion
        this.gm.fxManager.spawnBillboard({
            sprite: 'rune',
            position: position.clone().add(new THREE.Vector3(0, 0.1, 0)),
            velocity: new THREE.Vector3(0, 0, 0),
            scale: 0.5,
            color: color,
            life: 0.5,
            rotationSpeed: 1,
            pulseSpeed: 1
        });
    }

    spawnDotHitEffects(position, color) {
        // Soul/wisp effect
        this.gm.fxManager.spawnBillboard({
            sprite: 'wisp',
            position: position.clone().add(new THREE.Vector3(0, 0.5, 0)),
            velocity: new THREE.Vector3(0, 2, 0),
            scale: 0.5,
            color: color,
            life: 0.8,
            rotationSpeed: 1,
            pulseSpeed: 1
        });
        
        this.gm.fxManager.spawnBillboard({
            sprite: 'soul',
            position: position.clone(),
            velocity: new THREE.Vector3(0, 0, 0),
            scale: 0.4,
            color: color,
            life: 0.5,
            rotationSpeed: 2,
            pulseSpeed: 1
        });
    }

    spawnLifestealHitEffects(position) {
        // Blood droplet rising
        this.gm.fxManager.spawnBillboard({
            sprite: 'blood',
            position: position.clone().add(new THREE.Vector3(0, 0.5, 0)),
            velocity: new THREE.Vector3(0, 3, 0),
            scale: 0.4,
            color: '#FF0099',
            life: 0.6,
            rotationSpeed: 0,
            pulseSpeed: 1
        });
    }

    spawnStandardHitEffects(position, color, isCrit) {
        // Star burst for crits
        if (isCrit) {
            this.gm.fxManager.spawnBillboard({
                sprite: 'star',
                position: position.clone(),
                velocity: new THREE.Vector3(0, 0, 0),
                scale: 0.6,
                color: '#FFD700',
                life: 0.3,
                rotationSpeed: 3,
                pulseSpeed: 2
            });
        }
        
        // Standard spark burst
        for (let i = 0; i < (isCrit ? 6 : 3); i++) {
            this.gm.fxManager.spawnBillboard({
                sprite: 'spark',
                position: position.clone().add(new THREE.Vector3(
                    (Math.random() - 0.5) * 0.3,
                    Math.random() * 0.3,
                    (Math.random() - 0.5) * 0.3
                )),
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 6,
                    Math.random() * 5 + 2,
                    (Math.random() - 0.5) * 6
                ),
                scale: 0.3 + Math.random() * 0.2,
                color: color,
                life: 0.3 + Math.random() * 0.2,
                rotationSpeed: 3 + Math.random() * 3,
                pulseSpeed: 1 + Math.random() * 1
            });
        }
    }
}