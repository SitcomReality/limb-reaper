/**
 * Manages shop triggers, upgrade selection logic, 
 * and the bridge between GameManager state and the UpgradeManager.
 */
export class UpgradeHandler {
    constructor(gameManager) {
        this.gm = gameManager;
    }

    triggerShop() {
        this.gm.setState('SHOPPING');
        this.gm.waitingForNextWave = true;
        
        // Generate and persist shop offers
        const upgrades = this.gm.upgradeManager.getRandomUpgrades(3, true, window.playerRef, this.gm.headsCollected);
        this.gm.currentOffers = upgrades;
        
        // Save state at start of shop
        this.gm.saveGame(window.playerRef);
        
        const nextWave = this.gm.waveNumber + 1;
        this.gm.onShowUpgrades?.(upgrades, true, this.gm.headsCollected, window.playerRef, nextWave);
    }

    startUpgrading(player) {
        this.gm.setState('UPGRADING');
        this.gm.waitingForNextWave = true;
        
        // Generate and persist upgrade offers (with health)
        const upgrades = this.gm.upgradeManager.getRandomUpgrades(3, false, player, this.gm.headsCollected);
        this.gm.currentOffers = upgrades;
        
        // Save state at start of upgrading
        this.gm.saveGame(player);
        
        const nextWave = this.gm.waveNumber + 1;
        this.gm.onShowUpgrades?.(upgrades, false, this.gm.headsCollected, player, nextWave);
    }

    skipUpgrade(player) {
        if (this.gm.state === 'SHOPPING') {
            // Done shopping, move to upgrade screen
            this.startUpgrading(player);
        } else {
            // Should theoretically not happen for normal upgrades (mandatory), 
            // but if we add a skip button later, it goes to wave ready.
            this.gm.finishUpgrading(player);
        }
    }

    selectUpgrade(upgradeId, player) {
        // Find the upgrade object from current offers to ensure we use the persisted cost/data
        let upgrade = this.gm.currentOffers.find(u => u.id === upgradeId);
        
        // Fallback to pool if not found (shouldn't happen with correct persistence)
        if (!upgrade) {
             upgrade = this.gm.upgradeManager.availableUpgrades[upgradeId];
             if (upgradeId === 'health_restore_choice') {
                 upgrade = this.gm.upgradeManager.lastOfferedHealth;
             }
        }

        if (!upgrade) return null;
        
        // Use the actualCost stamped on the offer
        const cost = (typeof upgrade.actualCost === 'number') ? upgrade.actualCost : (upgrade.cost || 0);
        
        if (this.gm.headsCollected < cost) {
            this.gm.audioManager.playSound('hit', 0.05);
            return null;
        }
        
        this.gm.headsCollected -= cost;
        const result = this.gm.upgradeManager.applyUpgrade(player, upgradeId, upgrade);
        
        this.gm.audioManager.playSound('level_up');
        
        if (this.gm.state === 'SHOPPING') {
            // Refresh shop offers (reroll)
            const newUpgrades = this.gm.upgradeManager.getRandomUpgrades(3, true, player, this.gm.headsCollected);
            this.gm.currentOffers = newUpgrades;
            
            // Save state after purchase
            this.gm.saveGame(player);
            
            const nextWave = this.gm.waveNumber + 1;
            this.gm.onShowUpgrades?.(newUpgrades, true, this.gm.headsCollected, player, nextWave);
        } else {
            // Normal upgrade selected - move to next wave
            this.gm.finishUpgrading(player);
        }
        
        return result;
    }

    completeWave(player) {
        this.gm.spawnManager.clear();
        this.gm.attackManager.clear();
        this.gm.particleManager.clear();
        this.gm.shadowManager.clear();
        this.gm.limbHandler.clear();
        
        // If coming from normal wave, go straight to upgrade
        // If coming from boss pick up, triggerShop handles it.
        // But wait, completeWave is called by timer expiry or manual trigger.
        // Boss pickup calls triggerShop directly.
        // Normal waves call completeWave via timer.
        
        // So we only need to start upgrading here.
        this.startUpgrading(player);
    }
}