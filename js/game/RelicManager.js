import { RELICS, relicById } from '../build/Relics.js';

/**
 * RelicManager
 * Applies and tracks the boss relics for one run. Stat changes happen once, at
 * acquisition; flags are rebuilt from the save on CONTINUE.
 */
export class RelicManager {
    constructor(gameManager) {
        this.gm = gameManager;
        this.ids = [];
        this.killCounter = 0;
        this.reviveUsed = false;
        this.freeRerollUsed = false;
    }

    reset() {
        this.ids = [];
        this.killCounter = 0;
        this.reviveUsed = false;
        this.freeRerollUsed = false;
    }

    restore(ids = []) {
        this.ids = (Array.isArray(ids) ? ids : []).filter(id => !!RELICS[id]);
        this.killCounter = 0;
    }

    restoreState(state = {}) {
        this.reviveUsed = !!state.reviveUsed;
        this.freeRerollUsed = !!state.freeRerollUsed;
    }

    serializeState() {
        return { reviveUsed: this.reviveUsed, freeRerollUsed: this.freeRerollUsed };
    }

    has(id) {
        return this.ids.includes(id);
    }

    get meatMultiplier() {
        return this.has('butchers_due') ? 1.4 : 1;
    }

    get headMultiplier() {
        return this.has('widows_bell') ? 2 : 1;
    }

    get pickupRadiusMultiplier() {
        let mult = 1;
        if (this.has('meat_hook')) mult *= 1.5;
        if (this.has('lamp_of_vigil')) mult *= 1.1;
        return mult;
    }

    get glowMultiplier() {
        return this.has('lamp_of_vigil') ? 1.3 : 1;
    }

    availablePool() {
        return Object.values(RELICS).filter(relic => {
            if (this.has(relic.id)) return false;
            if (relic.unlockCost === 0) return true;
            return !!this.gm.meta?.hasUnlock('relics', relic.id);
        });
    }

    pickChoices(count = 3) {
        const pool = this.availablePool();
        for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        return pool.slice(0, count);
    }

    add(id, player, options = {}) {
        if (this.has(id)) return false;
        const relic = relicById(id);
        if (!relic) return false;

        this.ids.push(id);
        if (player) {
            if (!Array.isArray(player.relics)) player.relics = [];
            player.relics = [...this.ids];
            if (options.applyStats !== false) this.applyAcquisition(relic, player);
        }
        this.applyVisuals(player);

        if (!options.silent) {
            const pos = player?.root?.position?.clone?.() || null;
            if (pos) {
                pos.y += 3.0;
                this.gm.ui?.floatingText?.spawn(relic.name.toUpperCase(), pos, {
                    color: relic.color,
                    size: '1.4em',
                    duration: 1.6
                });
            }
            this.gm.audioManager?.playSound('level_up');
        }
        return true;
    }

    /** Rebuild flags after loading a save; stats are already in the save. */
    attach(player) {
        this.ids = this.ids.filter(id => !!RELICS[id]);
        if (player) player.relics = [...this.ids];
        this.applyVisuals(player);
    }

    applyAcquisition(relic, player) {
        if (!player) return;
        if (relic.id === 'butchers_due') {
            player.stats.maxHealth = Math.max(20, Math.round(player.stats.maxHealth * 0.85));
            player.currentHealth = Math.min(player.currentHealth, player.stats.maxHealth);
        }
        if (relic.id === 'long_thirst') {
            player.stats.vampirism += 0.05;
        }
    }

    applyVisuals(player) {
        if (player?.mysticHead?.setGlowMultiplier) {
            player.mysticHead.setGlowMultiplier(this.glowMultiplier);
        }
    }

    /** Second Heart: intercept death once. */
    consumeRevive(player) {
        if (!this.has('second_heart') || this.reviveUsed || !player) return false;

        this.reviveUsed = true;
        player.currentHealth = Math.max(1, Math.round(player.stats.maxHealth * 0.6));
        player.mysticHead?.setFade?.(1.0);

        this.gm.audioManager?.playSound('level_up');
        this.gm.particleManager?.spawnAoE(player.root.position.clone(), 3.0, '#FF5555');
        const pos = player.root.position.clone();
        pos.y += 3.0;
        this.gm.ui?.floatingText?.spawn('SECOND HEART', pos, {
            color: '#FF5555',
            size: '1.8em',
            duration: 2.0
        });
        return true;
    }

    beginForge() {
        this.freeRerollUsed = false;
    }

    canFreeReroll() {
        return this.has('bone_dice') && !this.freeRerollUsed;
    }

    consumeFreeReroll() {
        this.freeRerollUsed = true;
    }

    onKill(enemy, position) {
        if (!this.gm.player) return;
        const player = this.gm.player;

        if (this.has('long_thirst')) {
            player.heal(1);
        }

        if (this.has('grave_bloom')) {
            this.killCounter += 1;
            if (this.killCounter % 10 === 0) {
                player.heal(12);
                const pos = position.clone();
                pos.y += 2.4;
                this.gm.ui?.floatingText?.spawn('+12', pos, {
                    color: '#B7FF8C',
                    size: '1.1em',
                    duration: 0.9
                });
                this.gm.particleManager?.spawnImpact(position, '#B7FF8C', 10);
            }
        }

        if (this.has('carrion_burst') && Math.random() < 0.25) {
            this.gm.particleManager?.spawnAoE(position, 2.5, '#B06BFF');
            this.gm.combatHandler?.triggerAoE(position, {
                aoeRadius: 2.5,
                aoeDamage: 60,
                position: position.clone(),
                hitColor: '#B06BFF'
            }, player);
        }
    }

    onPlayerHit(attacker, damage) {
        if (!this.has('thorn_rosary') || !attacker || attacker === this.gm.player) return;
        if (!attacker.root || attacker.state !== 'ACTIVE' || damage <= 0) return;

        const reflected = Math.round(damage * 1.2);
        const result = attacker.takeDamage(reflected);
        attacker.triggerHitEffect?.();
        this.gm.particleManager?.spawnImpact(attacker.root.position.clone(), '#FF9A6A', 8);

        if (result && result.isDead) {
            this.gm.combatHandler?.onEnemyKilled(attacker);
        }
    }

    onHeadPickup(player) {
        if (this.has('widows_bell') && player) {
            player.heal(3);
        }
    }
}
