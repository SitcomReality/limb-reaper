import { WEAPON_EFFECTS } from '../upgrades/UpgradeData.js';
import { familyOf, MAX_EFFECTS_PER_SLOT, effectCount } from '../build/EffectFamilies.js';

/**
 * UpgradeHandler
 * Turns forge UI actions into economy transactions and player changes.
 * All prices are read from the offer object, never recomputed here, so the
 * number on the card is the number the player pays.
 */
export class UpgradeHandler {
    constructor(gameManager) {
        this.gm = gameManager;
        this.refreshCount = 0;
    }

    getRefreshCost() {
        const base = 20 + 6 * Math.max(1, this.gm.waveNumber);
        return Math.floor(base * Math.pow(2, this.refreshCount));
    }

    triggerForge() {
        this.gm.waitingForNextWave = true;
        this.refreshCount = 0;

        this.gm.currentOffers = this.gm.upgradeManager.getRandomUpgrades(
            4, true, window.playerRef, this.gm.meat, this.gm.waveNumber
        );

        this.gm.setState('FORGING');
        this.gm.saveGame(window.playerRef);
    }

    triggerWeaponEffects() {
        // Legacy boss flow; the relic screen replaces this in v3.
        const effects = this.gm.upgradeManager.getRandomWeaponEffects(3, window.playerRef, this.gm.waveNumber);
        this.gm.currentOffers = effects;
        this.gm.setState('WEAPON_EFFECTS');
    }

    refreshForge(player) {
        const cost = this.getRefreshCost();
        if (!this.gm.economy.spendMeat(cost)) return false;

        this.gm.runStats.rerollsUsed++;
        this.refreshCount++;

        this.gm.currentOffers = this.gm.upgradeManager.getRandomUpgrades(
            4, true, player, this.gm.meat, this.gm.waveNumber
        );
        this.gm.setState('FORGING');
        this.gm.saveGame(player);
        return true;
    }

    startForging(player) {
        this.triggerForge();
    }

    skipForge(player) {
        this.gm.finishForging(player);
    }

    selectUpgrade(upgradeId, player, slotIndex = -1) {
        const offerIndex = this.gm.currentOffers.findIndex(u => u && u.id === upgradeId);
        let upgrade = offerIndex !== -1 ? this.gm.currentOffers[offerIndex] : null;

        if (!upgrade) {
            upgrade = this.gm.upgradeManager.availableUpgrades[upgradeId];
            if (upgradeId === 'health_restore_choice') {
                upgrade = this.gm.upgradeManager.lastOfferedHealth;
            }
        }
        if (!upgrade) return null;

        const cost = (typeof upgrade.actualCost === 'number') ? upgrade.actualCost : (upgrade.cost || 0);
        const dustCost = upgrade.dustCost || 0;

        if (this.gm.economy.meat < cost || this.gm.economy.dust < dustCost) {
            this.gm.audioManager.playSound('hit', 0.05);
            return null;
        }

        if (upgrade.type === 'health' && player.currentHealth >= player.stats.maxHealth) {
            this.gm.audioManager.playSound('hit', 0.05);
            return null;
        }

        if (slotIndex < 0 && (upgrade.type === 'weapon_effect' || upgrade.type === 'capstone')) {
            return null;
        }

        const result = this.gm.upgradeManager.applyUpgrade(player, upgradeId, upgrade, slotIndex);
        if (!result) {
            this.gm.audioManager.playSound('hit', 0.05);
            return null;
        }

        if (dustCost > 0) this.gm.economy.spendDust(dustCost);
        this.gm.economy.spendMeat(cost);
        this.gm.audioManager.playSound('level_up');

        this.gm.ui?.hideHealthPreview?.();

        if (offerIndex !== -1) this.gm.currentOffers[offerIndex] = null;
        this.gm.saveGame(player);

        if (this.gm.state === 'WEAPON_EFFECTS') {
            this.triggerForge();
        } else {
            this.gm.setState(this.gm.state);
        }

        return 'SUCCESS';
    }

    /** Free: clear a slot's effects and capstone, and forget them in the save. */
    reforgeSlot(slotIndex) {
        const player = window.playerRef;
        if (!player) return false;

        player.reforgeSlot(slotIndex);
        this.gm.upgradeManager.appliedUpgrades = this.gm.upgradeManager.appliedUpgrades.filter(entry =>
            !(entry.slotIndex !== undefined && entry.slotIndex === slotIndex)
        );

        this.gm.audioManager.playSound('hit', 0.4);
        this.gm.saveGame(player);
        this.gm.setState(this.gm.state);
        return true;
    }

    /** 1 Bone Dust: add one random family effect to a chosen slot. */
    graftSlot(slotIndex) {
        const player = window.playerRef;
        if (!player) return false;

        const weapon = player.weapons[slotIndex];
        if (!weapon) return false;
        if (effectCount(weapon) >= MAX_EFFECTS_PER_SLOT) {
            this.gm.audioManager.playSound('hit', 0.05);
            return false;
        }

        if (!this.gm.economy.spendDust(1)) {
            this.gm.audioManager.playSound('hit', 0.05);
            return false;
        }

        const pool = Object.values(WEAPON_EFFECTS).filter(effect => familyOf(effect.id));
        const choice = pool[Math.floor(Math.random() * pool.length)];
        const applied = player.addWeaponEffect(choice.id, slotIndex);
        if (!applied) {
            this.gm.economy.addDust(1);
            return false;
        }

        this.gm.upgradeManager.appliedUpgrades.push({
            id: choice.id,
            type: 'weapon_effect',
            slotIndex,
            name: `${choice.name} (Slot ${slotIndex + 1})`,
            wave: this.gm.upgradeManager.appliedUpgrades.length + 1
        });

        this.gm.audioManager.playSound('level_up');
        this.gm.saveGame(player);
        this.gm.setState(this.gm.state);
        return true;
    }

    completeWave(player) {
        if (this.gm.state !== 'PLAYING') return;

        // Wave-clear pay lands before the spectacle so the player sees the
        // number while the arena is still theirs.
        this.gm.economy.awardWaveClear(this.gm.waveNumber);

        this.gm.attackManager.clear();

        // Enter victory spectacle instead of immediate shop
        this.gm.startWaveCompleteSpectacle();
    }
}
