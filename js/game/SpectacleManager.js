import * as THREE from 'three';

/**
 * Manages "Cinematic" sequences like the slow-mo death and victory celebrations.
 */
export class SpectacleManager {
    constructor(gameManager) {
        this.gm = gameManager;
        this.timer = 0;
        this.timeScale = 1.0;
    }

    startDeath(player) {
        this.timer = 6.0;
        this.timeScale = 0.02;

        if (player) {
            if (player.weapon) player.weapon.deactivate();

            // Explode player limbs
            ['lArm', 'rArm', 'lLeg', 'rLeg'].forEach(p => {
                const data = player.severPart(p);
                if (data) {
                    this.gm.limbHandler.spawnLimb(data, false, 'player_limb');
                }
            });
            
            player.deathVelocity = new THREE.Vector3(0, 5, 0);
            player.deathRotVelocity = new THREE.Vector3(
                (Math.random() - 0.5) * 2,
                (Math.random() - 0.5) * 2,
                (Math.random() - 0.5) * 2
            );
        }
    }

    startVictory() {
        this.timer = 3.5;
        this.timeScale = 1.0;
        
        // UI/Audio feedback
        if (this.gm.ui && window.playerRef) {
            const pos = window.playerRef.root.position.clone().add(new THREE.Vector3(0, 3, 0));
            this.gm.ui.floatingText.spawn("WAVE CLEAR!", pos, { color: '#33DD22', size: '2.5em', duration: 2.0 });
            this.gm.audioManager.playSound('level_up');
        }
        
        // Clear screen
        const enemies = [...this.gm.spawnManager.enemies];
        enemies.forEach(e => {
            if (e.state === 'ACTIVE') {
                e.takeDamage(99999);
                this.gm.combatHandler.onEnemyKilled(e);
            }
        });
    }

    update(delta, player) {
        const prevTimer = this.timer;
        this.timer -= delta;

        if (this.gm.state === 'DYING') {
            this._updateDeathSpectacle(delta, prevTimer, player);
            if (this.timer <= 0) this.gm.gameOver();
        } else if (this.gm.state === 'WINNING') {
            this._updateVictorySpectacle(delta, prevTimer, player);
            if (this.timer <= 0) this.gm.upgradeHandler.triggerForge();
        }
    }

    _updateDeathSpectacle(delta, prevTimer, player) {
        // Trigger black screen fade halfway through
        if (prevTimer > 3.0 && this.timer <= 3.0) {
            this.gm.ui?.showDeathFade?.(3.0);
        }

        // Time manipulation
        if (this.timer > 4.5) {
            this.timeScale = THREE.MathUtils.lerp(this.timeScale, 0.1, delta * 3.0);
        } else if (this.timer > 2.5) {
            this.timeScale = THREE.MathUtils.lerp(this.timeScale, 1.0, delta * 1.5);
        } else {
            this.timeScale = 1.0;
        }
        
        if (player && player.deathVelocity) {
            const scaledDelta = delta * this.timeScale;
            player.deathVelocity.y -= 22 * scaledDelta;
            player.root.position.add(player.deathVelocity.clone().multiplyScalar(scaledDelta));
            if (player.root.position.y <= 0.4) {
                player.root.position.y = 0.4;
                player.deathVelocity.y *= -0.3;
                player.deathVelocity.multiplyScalar(0.7);
            }
            player.root.rotation.x += player.deathRotVelocity.x * scaledDelta;
            player.root.rotation.y += player.deathRotVelocity.y * scaledDelta;
            player.root.rotation.z += player.deathRotVelocity.z * scaledDelta;
        }
        
        if (player?.mysticHead) {
            player.mysticHead.setFade(this._calculateFlicker());
        }
    }

    _updateVictorySpectacle(delta, prevTimer, player) {
        if (prevTimer > 1.0 && this.timer <= 1.0) {
            this.gm.ui?.showDeathFade?.(1.0);
        }
        if (player?.mysticHead) {
            player.mysticHead.setFade(Math.max(0, this.timer / 3.5));
        }
    }

    _calculateFlicker() {
        if (this.timer < 1.5) return 0;
        if (this.timer > 5.0) return 1;
        const progress = (this.timer - 1.5) / 3.5;
        const noise = Math.sin(this.timer * 45) * Math.cos(this.timer * 22) + Math.sin(this.timer * 8.5) * 1.5;
        const threshold = (1.0 - progress) * 4.0 - 1.0;
        let flicker = noise > threshold ? 1.0 : 0.0;
        if (this.timer > 1.6 && this.timer < 1.7) flicker = 1.0;
        if (this.timer > 1.85 && this.timer < 1.95) flicker = 1.0;
        return flicker;
    }
}