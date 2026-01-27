/**
 * Manages shop triggers, upgrade selection logic, 
 * and the bridge between GameManager state and the UpgradeManager.
 */
export class UpgradeHandler {
    constructor(gameManager) {
        this.gm = gameManager;
    }

    triggerShop() {
        this.gm.setState('UPGRADING');
        const upgrades = this.gm.upgradeManager.getRandomUpgrades(3, true, window.playerRef, this.gm.headsCollected);
        const nextWave = this.gm.waveNumber + 1;
        this.gm.onShowUpgrades?.(upgrades, true, this.gm.headsCollected, window.playerRef, nextWave);
    }

    selectUpgrade(upgradeId, player) {
        let upgrade = this.gm.upgradeManager.availableUpgrades[upgradeId];
        if (upgradeId === 'health_restore_choice') {
            upgrade = this.gm.upgradeManager.lastOfferedHealth;
        }

        if (!upgrade) return null;
        
        let cost = (this.gm.upgradeManager.offeredCosts && this.gm.upgradeManager.offeredCosts[upgradeId] != null)
            ? this.gm.upgradeManager.offeredCosts[upgradeId]
            : (upgrade.cost || 0);

        if (upgrade.type === 'ability') {
            const existing = player.getWeapon(upgrade.id);
            if (existing) {
                cost = (this.gm.upgradeManager.offeredCosts && this.gm.upgradeManager.offeredCosts[upgradeId] != null)
                    ? this.gm.upgradeManager.offeredCosts[upgradeId]
                    : (upgrade.upgradeCost || Math.ceil(upgrade.cost * 0.5));
            }
        }
        
        if (this.gm.headsCollected < cost) {
            this.gm.audioManager.playSound('hit', 0.05);
            return null;
        }
        
        this.gm.headsCollected -= cost;
        const result = this.gm.upgradeManager.applyUpgrade(player, upgradeId);
        
        this.gm.audioManager.playSound('level_up');
        
        // For shop (boss wave), re-show with updated data
        const isBossWave = this.gm.waveNumber % 3 === 0;
        if (isBossWave) {
            const upgrades = this.gm.upgradeManager.getRandomUpgrades(3, true, player, this.gm.headsCollected);
            const nextWave = this.gm.waveNumber + 1;
            this.gm.onShowUpgrades?.(upgrades, true, this.gm.headsCollected, player, nextWave);
        } else {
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
        
        this.gm.waitingForNextWave = true;
        this.gm.setState('UPGRADING');
        const upgrades = this.gm.upgradeManager.getRandomUpgrades(3, false, player, this.gm.headsCollected);
        const nextWave = this.gm.waveNumber + 1;
        this.gm.onShowUpgrades?.(upgrades, false, this.gm.headsCollected, player, nextWave);
    }
}