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

    triggerShop() {
        this.gm.setState('SHOPPING');
        this.gm.waitingForNextWave = true;
        this.refreshCount = 0; // Reset refresh counter for this shop visit
        
        // Generate and persist shop offers
        const upgrades = this.gm.upgradeManager.getRandomUpgrades(3, true, window.playerRef, this.gm.meat, this.gm.waveNumber);
        this.gm.currentOffers = upgrades;
        
        // Save state at start of shop
        this.gm.saveGame(window.playerRef);
        
        const nextWave = this.gm.waveNumber + 1;
        this.gm.onShowUpgrades?.(upgrades, true, this.gm.meat, window.playerRef, nextWave, this.getRefreshCost());
    }

    refreshShop(player) {
        const cost = this.getRefreshCost();
        if (this.gm.meat < cost) return;

        this.gm.meat -= cost;
        this.refreshCount++;
        
        const upgrades = this.gm.upgradeManager.getRandomUpgrades(3, true, player, this.gm.meat, this.gm.waveNumber);
        this.gm.currentOffers = upgrades;
        
        const nextWave = this.gm.waveNumber + 1;
        this.gm.onShowUpgrades?.(upgrades, true, this.gm.meat, player, nextWave, this.getRefreshCost());
    }

    startUpgrading(player) {
        this.gm.setState('UPGRADING');
        this.gm.waitingForNextWave = true;
        
        // Generate and persist upgrade offers (with health)
        const upgrades = this.gm.upgradeManager.getRandomUpgrades(3, false, player, this.gm.meat, this.gm.waveNumber);
        this.gm.currentOffers = upgrades;
        
        // Save state at start of upgrading
        this.gm.saveGame(player);
        
        const nextWave = this.gm.waveNumber + 1;
        this.gm.onShowUpgrades?.(upgrades, false, this.gm.meat, player, nextWave);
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

    selectUpgrade(upgradeId, player, targetSlot = -1) {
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

        // Handle Weapon Slotting Logic
        if (upgrade.type === 'ability') {
            const existing = player.getWeapon(upgrade.id);
            if (!existing) {
                // It's a NEW weapon
                if (player.weapons.length < 2) {
                    // Empty slot available - UpgradeManager's applyUpgrade will handle adding it
                    this.gm.upgradeManager.applyUpgrade(player, upgradeId, upgrade);
                } else {
                    // Both slots full, replace chosen slot
                    if (targetSlot === -1) {
                        // Request slot selection UI from game manager
                        this.gm.ui.showSlotSelection(upgrade, player, (slot) => {
                            this.selectUpgrade(upgradeId, player, slot);
                        });
                        return 'WAITING_FOR_SLOT';
                    } else {
                        // Use the selected slot
                        this.gm.upgradeManager.applyUpgrade(player, upgradeId, upgrade, targetSlot);
                    }
                }
            } else {
                // It's an upgrade to existing - UpgradeManager handles it
                this.gm.upgradeManager.applyUpgrade(player, upgradeId, upgrade);
            }
        } else {
            // Standard stat upgrade (including health restore)
            this.gm.upgradeManager.applyUpgrade(player, upgradeId, upgrade);
            // If this was a health restore offer, cancel the HUD health preview so the yellow preview marker is removed
            if (upgrade && upgrade.type === 'health' && this.gm.ui && typeof this.gm.ui.hideHealthPreview === 'function') {
                this.gm.ui.hideHealthPreview();
            }
        }
        
        this.gm.meat -= cost;
        this.gm.audioManager.playSound('level_up');
        
        if (this.gm.state === 'SHOPPING') {
            // Mark item as sold in current offers
            this.gm.currentOffers[offerIndex] = null;
            this.gm.saveGame(player);
            
            const nextWave = this.gm.waveNumber + 1;
            this.gm.onShowUpgrades?.(this.gm.currentOffers, true, this.gm.meat, player, nextWave, this.getRefreshCost());
        } else {
            this.gm.finishUpgrading(player);
        }
        
        return 'SUCCESS';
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