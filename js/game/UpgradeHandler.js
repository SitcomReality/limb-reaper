/**
 * Manages shop triggers, upgrade selection logic, 
 * and the bridge between GameManager state and the UpgradeManager.
 */
export class UpgradeHandler {
    constructor(gameManager) {
        this.gm = gameManager;
        this.refreshCount = 0;
        this.baseRefreshCost = 10;
    }

    getRefreshCost() {
        return this.baseRefreshCost + 3 + (this.gm.waveNumber * 5) + (this.refreshCount * 8);
    }

    triggerForge() {
        this.gm.waitingForNextWave = true;
        
        // If this was a boss victory and we haven't offered weapon effects yet, do that first
        if (this.gm.isBossVictory) {
            this.gm.isBossVictory = false; // Consume the flag
            this.triggerWeaponEffects();
            return;
        }

        this.refreshCount = 0;
        
        // Generate stat upgrade offers
        const upgrades = this.gm.upgradeManager.getRandomUpgrades(4, true, window.playerRef, this.gm.meat, this.gm.waveNumber);
        this.gm.currentOffers = upgrades;
        
        this.gm.setState('FORGING');
        this.gm.saveGame(window.playerRef);
    }

    triggerWeaponEffects() {
        // Called when boss head is collected
        const effects = this.gm.upgradeManager.getRandomWeaponEffects(3, window.playerRef);
        this.gm.currentOffers = effects;
        this.gm.setState('WEAPON_EFFECTS');
    }

    refreshForge(player) {
        const cost = this.getRefreshCost();
        if (this.gm.meat < cost) return;

        this.gm.meat -= cost;
        this.gm.runStats.meatSpent += cost;
        this.gm.runStats.rerollsUsed++;
        this.refreshCount++;
        
        const upgrades = this.gm.upgradeManager.getRandomUpgrades(4, true, player, this.gm.meat, this.gm.waveNumber);
        this.gm.currentOffers = upgrades;
        
        // Re-trigger state logic to refresh UI
        this.gm.setState('FORGING');
    }

    startForging(player) {
        this.gm.waitingForNextWave = true;
        
        // Generate and persist upgrade offers (with health)
        const upgrades = this.gm.upgradeManager.getRandomUpgrades(4, true, player, this.gm.meat, this.gm.waveNumber);
        this.gm.currentOffers = upgrades;
        
        this.gm.setState('FORGING');
        
        // Save state at start of forging
        this.gm.saveGame(player);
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
        
        if (this.gm.meat < cost) {
            this.gm.audioManager.playSound('hit', 0.05);
            return null;
        }

        // Apply upgrade
        this.gm.upgradeManager.applyUpgrade(player, upgradeId, upgrade, slotIndex);
        
        this.gm.meat -= cost;
        this.gm.runStats.meatSpent += cost;
        this.gm.audioManager.playSound('level_up');

        try {
            this.gm.ui?.hideHealthPreview?.();
        } catch (e) {}
        
        this.gm.currentOffers[offerIndex] = null;
        this.gm.saveGame(player);
        
        // If we just picked a weapon effect, now show the regular stat upgrades
        if (this.gm.state === 'WEAPON_EFFECTS') {
            this.triggerForge();
        } else {
            this.gm.setState(this.gm.state);
        }
        
        return 'SUCCESS';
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