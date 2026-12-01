import * as THREE from 'three';
import { Character } from '../../Character.js';
import { ENEMY_TYPES } from '../data/EnemyConfigs.js';
import { ENEMY_ABILITIES } from '../EnemyAbilities.js';
import { EnemyStatusHandler } from '../systems/EnemyStatusHandler.js';

export class EnemyCharacter extends Character {
    static ENEMY_TYPES = ENEMY_TYPES;

    constructor(scene, enemyType, x, z) {
        const config = ENEMY_TYPES[enemyType];
        super(scene, config.appearance, x, z);
        
        this.type = enemyType;
        this.stats = { ...config.stats };
        this.currentHealth = this.stats.maxHealth;
        this.radius = 0.4 * (config.appearance.torsoWidth || 1.0);
        this.state = 'SPAWNING'; 
        this.spawnTimer = 0;
        this.spawnDuration = config.spawnDuration || 0.5;
        this.velocity = new THREE.Vector3();
        this.targetRotation = 0;
        
        // Systems
        this.status = new EnemyStatusHandler(this);
        this.abilityCooldowns = {};
        this.abilities = config.abilities || ['melee'];
        this.enraged = false;
        this.markedTimer = 0;
        this.markRing = null;

        // Animation start state
        this.root.position.y = -2;
        this.root.scale.set(0.1, 0.1, 0.1);
        this.shadowId = null;
    }

    applyDoT(damage, duration) {
        this.status.applyDoT(damage, duration);
    }

    updateDoTs(delta) {
        return this.status.update(delta);
    }

    get isShielded() { return this.status.isShielded; }

    updateSpawning(delta) {
        this.spawnTimer += delta;
        const progress = Math.min(this.spawnTimer / this.spawnDuration, 1);
        this.root.position.y = THREE.MathUtils.lerp(-2, 0, progress);
        this.root.scale.setScalar(THREE.MathUtils.lerp(0.1, 1, progress));
        
        if (progress >= 1) {
            this.state = 'ACTIVE';
            this.params.animationState = 'Run';
        }
    }

    moveToward(targetPos, delta, environmentManager = null) {
        if (this.state !== 'ACTIVE') return;

        const toTarget = new THREE.Vector3().subVectors(targetPos, this.root.position);
        toTarget.y = 0;
        const dist = toTarget.length();

        let stopRange = 1.0; 
        if (this.abilities.length > 0) {
            const firstAbi = ENEMY_ABILITIES[this.abilities[0]];
            if (firstAbi) stopRange = firstAbi.range * 0.7;
        }
        const stopRadius = Math.max(0.4, stopRange);

        if (dist <= stopRadius) {
            const desiredRotation = Math.atan2(toTarget.x, toTarget.z);
            this.root.rotation.y = THREE.MathUtils.lerp(this.root.rotation.y, desiredRotation, 8 * delta);
            this.velocity.set(0, 0, 0);
        } else {
            const direction = toTarget.normalize();
            const maxStep = this.stats.moveSpeed * this.getMoveSpeedFactor() * delta;
            const distanceToCover = Math.max(0, dist - stopRadius);
            const step = Math.min(maxStep, distanceToCover);
            const movement = direction.clone().multiplyScalar(step);

            const newX = this.root.position.x + movement.x;
            const newZ = this.root.position.z + movement.z;
            
            if (environmentManager) {
                const collision = environmentManager.checkCollision(newX, newZ, 0.5);
                if (collision) {
                    if (Math.abs(collision.pushX) > 0) this.root.position.z = newZ;
                    else this.root.position.x = newX;
                } else {
                    this.root.position.x = newX;
                    this.root.position.z = newZ;
                }
            } else {
                this.root.position.x = newX;
                this.root.position.z = newZ;
            }
            this.velocity.copy(direction).multiplyScalar(step / Math.max(delta, 1e-6));
            this.targetRotation = Math.atan2(direction.x, direction.z);
            this.root.rotation.y = THREE.MathUtils.lerp(this.root.rotation.y, this.targetRotation, 10 * delta);
        }
    }

    takeDamage(amount) {
        let dmg = amount;
        if (this.isShielded) dmg *= 0.1;
        
        const prev = this.currentHealth;
        this.currentHealth = Math.max(0, this.currentHealth - dmg);
        const applied = prev - this.currentHealth;

        this.root.position.y += 0.1;

        let severed = null;
        if (!this.isShielded && dmg > 5 && Math.random() < 0.3 + (this.severBonus || 0)) {
            const limbs = this.getSeverableParts().filter(l => !this.severedParts.has(l));
            if (limbs.length > 0) {
                const part = limbs[Math.floor(Math.random() * limbs.length)];
                severed = this.severPart(part);
                if (severed) this.onPartSevered(part);
            }
        }
        
        if (this.currentHealth <= 0) {
            this.state = 'DYING';
            return { isDead: true, severed: severed, appliedDamage: applied };
        }
        return { isDead: false, severed: severed, appliedDamage: applied };
    }

    /** Speed drops as legs are lost. Wounds are information. */
    getMoveSpeedFactor() {
        const lostLegs = this.getLegParts().filter(p => this.severedParts.has(p)).length;
        const totalLegs = this.getLegParts().length;
        if (totalLegs === 0) return 1;
        if (lostLegs >= totalLegs) return 0.25;
        if (lostLegs >= totalLegs / 2) return 0.5;
        if (lostLegs >= 1) return 0.75;
        return 1;
    }

    /** Losing arms weakens attacks; losing both silences ranged enemies. */
    getDamageFactor() {
        const lostArms = this.getArmParts().filter(p => this.severedParts.has(p)).length;
        const totalArms = this.getArmParts().length;
        if (totalArms === 0) return 1;
        if (lostArms >= totalArms) return 0.35;
        if (lostArms >= totalArms / 2) return 0.65;
        return 1;
    }

    hasRangedArms() {
        const arms = this.getArmParts();
        return arms.length === 0 || !arms.every(p => this.severedParts.has(p));
    }

    onPartSevered(part) {
        if (!this.root || !this.root.parent) return;
        const label = part === 'lArm' || part === 'rArm' ? 'DISARMED' : 'HAMSTRUNG';
        const pos = this.root.position.clone();
        pos.y += 2.1;
        const gm = window.gameManagerRef;
        gm?.ui?.floatingText?.spawn(label, pos, {
            color: part.includes('Arm') ? '#FF9A6A' : '#C9B8FF',
            size: '0.75em',
            duration: 0.7
        });
    }

    setMarked(duration = 5) {
        if (!this.markRing) {
            const geo = new THREE.RingGeometry(0.58, 0.72, 20);
            geo.rotateX(-Math.PI / 2);
            const mat = new THREE.MeshBasicMaterial({
                color: 0x8CFF5A,
                transparent: true,
                opacity: 0.7,
                side: THREE.DoubleSide,
                depthWrite: false
            });
            this.markRing = new THREE.Mesh(geo, mat);
            this.markRing.position.y = 0.03;
            this.root.add(this.markRing);
        }
        this.markedTimer = Math.max(this.markedTimer, duration);
        this.markRing.visible = true;
    }

    updateMarked(delta) {
        if (this.markedTimer <= 0) {
            if (this.markRing) this.markRing.visible = false;
            return;
        }
        this.markedTimer = Math.max(0, this.markedTimer - delta);
        if (this.markRing) {
            this.markRing.visible = true;
            this.markRing.rotation.y += delta * 2.0;
            this.markRing.material.opacity = 0.45 + Math.sin(Date.now() * 0.008) * 0.25;
        }
    }

    updateEnemy(time, delta, playerPos, shadowManager, environmentManager = null, gameManager = null) {
        this.updateMarked(delta);

        if (this.state === 'SPAWNING') {
            this.updateSpawning(delta);
        } else if (this.state === 'ACTIVE') {
            this.checkEnrage(gameManager);

            this.moveToward(playerPos, delta, environmentManager);
            
            if (gameManager) {
                this.abilities.forEach(abilityId => {
                    const abiDef = ENEMY_ABILITIES[abilityId];
                    if (!abiDef) return;

                    if (!this.abilityCooldowns[abilityId]) this.abilityCooldowns[abilityId] = 0;
                    this.abilityCooldowns[abilityId] -= delta;

                    if (this.abilityCooldowns[abilityId] <= 0) {
                        const dist = this.root.position.distanceTo(playerPos);
                        const needsArms = (abilityId === 'shoot' || abilityId === 'snipe');
                        if (needsArms && !this.hasRangedArms()) {
                            this.abilityCooldowns[abilityId] = abiDef.cooldown;
                            return;
                        }
                        if (dist <= abiDef.range) {
                            if (abilityId === 'shield') {
                                this.status.applyShield(5.0);
                                if (gameManager.ui) gameManager.ui.floatingText.spawn("SHIELD", this.root.position.clone().add(new THREE.Vector3(0, 3, 0)), { color: '#0088FF' });
                            } else {
                                abiDef.perform(this, gameManager);
                            }
                            this.abilityCooldowns[abilityId] = abiDef.cooldown;
                        }
                    }
                } );
            }
        }
        
        this.status.update(delta);

        if (this.state === 'SPAWNING') {
             // Spawning handles scale manually
        } else {
             this.baseScale.setScalar(1.0); 
        }

        this.update(time, delta);

        if (shadowManager) {
            if (this.shadowId === null) {
                const appearance = ENEMY_TYPES[this.type].appearance;
                this.shadowId = shadowManager.addShadowCaster({
                    object: this.root,
                    size: new THREE.Vector2(appearance.torsoWidth * 0.8, 0.6),
                    height: appearance.torsoHeight + 0.5,
                    groundDistance: () => this.root.position.y
                });
            }
            const isVisible = this.state === 'ACTIVE' || this.state === 'SPAWNING';
            shadowManager.updateCasterParams(this.shadowId, { visible: isVisible });
        }
    }

    /** The final boss changes the fight once, at half health. */
    checkEnrage(gameManager) {
        if (this.type !== 'boss_final' || this.enraged) return;
        if (this.currentHealth > this.stats.maxHealth * 0.5) return;

        this.enraged = true;
        this.stats.moveSpeed *= 1.3;
        this.abilityCooldowns = {};

        if (!gameManager) return;
        gameManager.audioManager.playSound('impact_heavy', 0.8);
        gameManager.particleManager.spawnAoE(this.root.position.clone(), 6, '#D9FFB0');
        gameManager.ui?.floatingText?.spawn(
            'THE LAST SHEAF ENRAGES',
            this.root.position.clone().add(new THREE.Vector3(0, 4.5, 0)),
            { color: '#D9FFB0', size: '2.0em', duration: 2.4 }
        );

        // It is made of what you left behind. So it brings some of it.
        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2;
            const minion = gameManager.spawnManager.spawnEnemy('basic', gameManager.player.root.position);
            if (minion) {
                minion.root.position.set(
                    this.root.position.x + Math.cos(angle) * 3.2,
                    0,
                    this.root.position.z + Math.sin(angle) * 3.2
                );
                minion.state = 'SPAWNING';
                minion.spawnTimer = 0;
            }
        }
    }

    dispose(shadowManager) {
        if (this.markRing) {
            this.root.remove(this.markRing);
            this.markRing.geometry?.dispose();
            this.markRing.material?.dispose();
            this.markRing = null;
        }
        super.dispose();
        this.status.dispose();
        if (this.shadowId !== null && shadowManager) {
            shadowManager.removeShadowCaster(this.shadowId);
            this.shadowId = null;
        }
    }
}