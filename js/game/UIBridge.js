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
            this.gm.setState('CHARACTER_SELECT');
        };

        this.ui.onContinue = () => {
            const data = this.gm.loadGame();
            if (data) {
                this.initPlayer(data.characterType, data);
                this.gm.upgradeManager.reapplyUpgrades(this.player);
                
                // Resume based on state
                if (data.state === 'WAVE_READY') {
                    this.gm.setState('WAVE_READY');
                } else if (data.state === 'SHOPPING' || data.state === 'UPGRADING') {
                    // Logic handled in handleStateChange via setState
                    this.gm.setState(data.state);
                } else {
                    // Default back to start wave if state is weird or PLAYING (interrupted)
                    this.gm.startWave(); 
                }
                this.syncHUD();
            } else {
                this.gm.setState('CHARACTER_SELECT');
            }
        };

        this.ui.onCharacterSelect = (characterType) => {
            this.initPlayer(characterType);
            this.gm.startNewGame(characterType);
            this.syncHUD();
        };

        this.gm.onShowUpgrades = (upgrades, isBossWave, headsAvailable, player, nextWave) => {
            this.ui.showUpgrades(upgrades, isBossWave, headsAvailable, player, nextWave);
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

    initPlayer(type, data = null) {
        if (this.player) {
            this.player.dispose();
        }
        this.player = new PlayerCharacter(this.scene, type);
        window.playerRef = this.player; // Keep legacy global for weapons/tools

        if (data) {
            this.player.stats = data.stats;
            this.player.currentHealth = data.currentHealth;
            this.player.abilities = data.abilities;
        }
    }

    syncHUD() {
        this.ui.showHUD();
        this.ui.updateWave(this.gm.waveNumber);
        this.ui.updateKills(this.gm.killCount);
    }

    handleStateChange(state) {
        switch (state) {
            case 'START_MENU':
                this.ui.showStartScreen(this.gm.saveManager.hasSave());
                break;
            case 'CHARACTER_SELECT':
                this.ui.showCharacterSelect();
                break;
            case 'PLAYING':
                this.ui.showHUD();
                break;
            case 'PAUSED':
                this.ui.showPauseMenu();
                break;
            case 'SHOPPING':
            case 'UPGRADING':
                // Handled via onShowUpgrades usually, but if loading from save we trigger it here
                if (this.gm.currentOffers && this.gm.currentOffers.length > 0) {
                    const isShop = (state === 'SHOPPING');
                    this.ui.showUpgrades(this.gm.currentOffers, isShop, this.gm.headsCollected, this.player, this.gm.waveNumber + 1);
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