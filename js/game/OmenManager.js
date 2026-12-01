import { OMENS, omenById, pickOmens } from '../build/Omens.js';

/**
 * OmenManager
 * Holds the chosen omen for the next wave, applies its spawn modifiers, and
 * clears it when the wave ends. Persisted by id so CONTINUE is cheap.
 */
export class OmenManager {
    constructor(gameManager) {
        this.gm = gameManager;
        this.activeId = null;
        this.pendingId = null;
        this.choices = [];
    }

    reset() {
        this.activeId = null;
        this.pendingId = null;
        this.choices = [];
        this.gm.spawnManager?.setWaveModifiers(null);
    }

    serialize() {
        return {
            activeOmen: this.activeId,
            pendingOmen: this.pendingId,
            omenChoices: this.choices.map(omen => omen.id)
        };
    }

    restore(data = {}) {
        this.activeId = data.activeOmen || null;
        this.pendingId = data.pendingOmen || null;
        this.choices = (data.omenChoices || []).map(id => omenById(id)).filter(Boolean);
        this.gm.spawnManager?.setWaveModifiers(this.active?.mods || null);
    }

    get active() {
        return this.activeId ? omenById(this.activeId) : null;
    }

    get pending() {
        return this.pendingId ? omenById(this.pendingId) : null;
    }

    get mods() {
        return this.active?.mods || {};
    }

    get meatMultiplier() { return this.mods.meatMult || 1; }
    get headMultiplier() { return this.mods.headMult || 1; }
    get pickupRadiusMultiplier() { return this.mods.pickupRadiusMult || 1; }
    get dustBonus() { return this.mods.dustBonus || 0; }
    get spawnBonus() { return this.mods.spawnBonus || 0; }
    get durationBonus() { return this.mods.durationBonus || 0; }
    get severBonus() { return this.mods.severBonus || 0; }

    offerChoices(count = 2) {
        this.choices = pickOmens(count);
        this.pendingId = null;
        this.gm.setState('OMEN_SELECT');
        this.gm.saveGame(window.playerRef);
    }

    choose(omenId) {
        if (!this.choices.some(omen => omen.id === omenId)) return null;
        this.pendingId = omenId;
        this.choices = [];
        this.gm.audioManager?.playSound('level_up');
        this.gm.setState('WAVE_READY');
        this.gm.saveGame(window.playerRef);
        return 'SUCCESS';
    }

    beginWave(player) {
        this.activeId = this.pendingId;
        this.pendingId = null;
        this.choices = [];
        this.gm.spawnManager?.setWaveModifiers(this.active?.mods || null);

        if (this.active?.mods?.healStart && player) {
            const amount = player.stats.maxHealth * this.active.mods.healStart;
            player.heal(amount);
            const pos = player.root.position.clone();
            pos.y += 3.0;
            this.gm.ui?.floatingText?.spawn(`+${Math.round(amount)}`, pos, {
                color: '#B7FF8C',
                size: '1.4em',
                duration: 1.4
            });
        }
        return this.active;
    }

    endWave() {
        this.activeId = null;
        this.gm.spawnManager?.setWaveModifiers(null);
    }
}
