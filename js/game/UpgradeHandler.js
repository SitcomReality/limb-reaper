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
        // Increased base cost and more aggressive scaling per wave and per use
        return this.baseRefreshCost + 5 + (this.gm.waveNumber * 12) + (this.refreshCount * 25);
    }

    triggerForge() {
        this.gm.setState('FORGING');
        this.gm.waitingForNextWave = true;
        this.refreshCount = 0;
        
        // Generate forge offers
        const upgrades = this.gm.upgradeManager.getRandomUpgrades(4, true, window.playerRef, this.gm.meat, this.gm.waveNumber);
        this.gm.currentOffers = upgrades;
        
        // Save state at start of forge
        this.gm.saveGame(window.playerRef);
        
        const nextWave = this.gm.waveNumber + 1;
        this.gm.onShowForge?.(upgrades, this.gm.meat, window.playerRef, nextWave, this.getRefreshCost());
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
        
        const nextWave = this.gm.waveNumber + 1;
        this.gm.onShowForge?.(upgrades, this.gm.meat, player, nextWave, this.getRefreshCost());
    }

    startForging(player) {
        this.gm.setState('FORGING');
        this.gm.waitingForNextWave = true;
        
        // Generate and persist upgrade offers (with health)
        const upgrades = this.gm.upgradeManager.getRandomUpgrades(4, true, player, this.gm.meat, this.gm.waveNumber);
        this.gm.currentOffers = upgrades;
        
        // Save state at start of forging
        this.gm.saveGame(player);
        
        const nextWave = this.gm.waveNumber + 1;
        this.gm.onShowForge?.(upgrades, this.gm.meat, player, nextWave, this.getRefreshCost());
    }

    skipForge(player) {
        this.gm.finishForging(player);
    }

    selectUpgrade(upgradeId, player) {
        // Find the index in currentOffers to mark it as sold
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

        // Apply upgrade through manager
        this.gm.upgradeManager.applyUpgrade(player, upgradeId, upgrade);
        
        this.gm.meat -= cost;
        this.gm.runStats.meatSpent += cost;
        this.gm.audioManager.playSound('level_up');

        // Ensure any HUD previews (like health preview) are cleared immediately after purchase
        try {
            this.gm.ui?.hideHealthPreview?.();
        } catch (e) {
            // defensive: ignore if UI not present
        }
        
        // Mark item as sold
        this.gm.currentOffers[offerIndex] = null;
        this.gm.saveGame(player);
        
        const nextWave = this.gm.waveNumber + 1;
        this.gm.onShowForge?.(this.gm.currentOffers, this.gm.meat, player, nextWave, this.getRefreshCost());
        
        return 'SUCCESS';
    }

    completeWave(player) {
        this.gm.attackManager.clear();
        
        // Enter victory spectacle instead of immediate shop
        this.gm.startWaveCompleteSpectacle();
    }
}