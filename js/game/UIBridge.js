import { PlayerCharacter } from '../PlayerCharacter.js';

/**
 * UIBridge
 * Acts as the glue between UI events and GameManager/Player logic.
 * Decouples main.js from specific UI implementation details.
 */
export class UIBridge {
    constructor(gameManager, ui, scene) {
        this.gm = gameManager;
        this.ui = ui;
        this.scene = scene;
        this.player = null;

        this.setupHandlers();
    }

    setupHandlers() {
        this.ui.onNewGame = () => {
            this.gm.setState('WEAPON_SELECT');
        };

        this.ui.onContinue = () => {
            const data = this.gm.loadGame();
            if (data) {
                this.initPlayer(data.characterType, data);
                this.gm.upgradeManager.reapplyUpgrades(this.player);
                this.syncHUD();
                
                // Resume based on state
                if (data.state === 'FORGING' || data.state === 'WAVE_READY') {
                    this.gm.setState(data.state);
                } else {
                    // Default to pre-wave interstitial if interrupted during play or in an unknown state
                    // We decrement waveNumber because startWave() will increment it back to the current wave
                    this.gm.waveNumber = Math.max(0, data.waveNumber - 1);
                    this.gm.setState('WAVE_READY');
                }
            } else {
                this.gm.setState('WEAPON_SELECT');
            }
        };

        this.ui.onWeaponSelect = (weaponId) => {
            this.initPlayer('base_character', weaponId);
            this.gm.startNewGame(weaponId);
        };

        this.gm.onShowUpgrades = (upgrades, isBossWave, headsAvailable, player, nextWave, refreshCost = 0) => {
            this.ui.showUpgrades(upgrades, isBossWave, headsAvailable, player, nextWave, refreshCost);
        };

        this.ui.onUpgradeSelect = (upgradeId) => {
            this.gm.selectUpgrade(upgradeId, this.player);
        };

        this.ui.onUpgradeSkip = () => {
            this.gm.skipUpgrade();
        };

        this.ui.onWaveStartConfirm = () => {
            this.gm.startWave();
        };

        this.gm.onStateChange = (state) => {
            this.handleStateChange(state);
        };
    }

    initPlayer(type, weaponId = null, data = null) {
        if (this.player) {
            this.player.dispose();
        }
        this.player = new PlayerCharacter(this.scene, type, weaponId);
        this.gm.player = this.player;
        window.playerRef = this.player;

        if (data) {
            this.player.stats = data.stats;
            this.player.currentHealth = data.currentHealth;
        }
    }

    syncHUD() {
        // Just update values in the HUD components, don't force it to show
        // because we might be on a menu screen.
        this.ui.updateWave(this.gm.waveNumber);
        this.ui.updateMeat(this.gm.meat);
        if (this.player) {
            this.ui.updateHealth(this.player.currentHealth, this.player.stats.maxHealth);
            this.ui.updateStats(this.player);
            this.ui.updateWeapons(this.player.weapon ? [this.player.weapon] : []);
        }
    }

    handleStateChange(state) {
        switch (state) {
            case 'START_MENU':
                this.ui.showStartScreen(this.gm.saveManager.hasSave());
                break;
            case 'WEAPON_SELECT':
                this.ui.showWeaponSelect();
                break;
            case 'PLAYING':
                this.ui.showHUD();
                break;
            case 'PAUSED':
                this.ui.showPauseMenu();
                break;
            case 'FORGING':
                if (this.gm.currentOffers && this.gm.currentOffers.length > 0) {
                    this.ui.showForge(this.gm.currentOffers, this.gm.meat, this.player, this.gm.waveNumber + 1, this.gm.upgradeHandler.getRefreshCost());
                }
                break;
            case 'WAVE_READY':
                this.ui.showWaveReady(this.gm.waveNumber, this.player);
                break;
            case 'GAME_OVER':
                this.ui.showGameOver({
                    waves: this.gm.waveNumber,
                    kills: this.gm.killCount
                });
                break;
        }
    }
}