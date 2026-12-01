import { PlayerCharacter } from '../PlayerCharacter.js';
import { RELICS } from '../build/Relics.js';
import { pickBoons, applyBoon } from '../player/Boons.js';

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
            this.initPlayer();
            this.gm.setState('BOON_SELECT');
        };

        this.ui.onRelicSelect = (relicId) => {
            return this.gm.upgradeHandler.selectRelic(relicId, this.player);
        };

        this.ui.onOmenSelect = (omenId) => {
            return this.gm.omenManager.choose(omenId);
        };

        this.ui.onUnlock = (kind, id, cost) => {
            const ok = this.gm.meta.unlock(kind, id, cost);
            if (ok) this.ui.refreshOssuary();
            return ok;
        };

        this.ui.onBoonSelect = (boon) => {
            // startNewGame() resets the upgrade manager, so the boon's signature
            // effect is recorded in the fresh run's upgrade history afterwards —
            // reapplyUpgrades() then restores it when a save is continued.
            this.gm.startNewGame();
            if (!this.player) return;
            applyBoon(this.player, boon);
            if (boon.effectId) {
                this.gm.upgradeManager.appliedUpgrades.push({
                    id: boon.effectId,
                    slotIndex: boon.effectSlot,
                    name: `${boon.name} — signature`,
                    wave: 0
                });
            }
            this.gm.relicManager.attach(this.player);
            this.syncHUD();
            this.gm.saveGame(this.player);
        };

        this.ui.onBoonSkip = () => {
            this.gm.startNewGame();
        };

        this.ui.onContinue = () => {
            const data = this.gm.loadGame();
            if (data) {
                this.initPlayer(data);
                this.gm.upgradeManager.reapplyUpgrades(this.player);
                this.gm.relicManager.attach(this.player);
                this.syncHUD();
                
                if (data.state === 'RELIC_SELECT') {
                    this.gm.upgradeHandler.triggerRelicChoice();
                } else if (data.state === 'OMEN_SELECT') {
                    this.gm.setState('OMEN_SELECT');
                } else if (data.state === 'FORGING' || data.state === 'WAVE_READY' || data.state === 'WEAPON_EFFECTS') {
                    this.gm.setState(data.state);
                } else {
                    this.gm.waveNumber = Math.max(0, data.waveNumber - 1);
                    this.gm.setState('WAVE_READY');
                }
            } else {
                this.initPlayer();
                this.gm.startNewGame();
            }
        };

        this.ui.onUpgradeSelect = (upgradeId, slotIndex) => {
            return this.gm.selectUpgrade(upgradeId, this.player, slotIndex);
        };

        this.ui.onReforge = (slotIndex) => {
            return this.gm.upgradeHandler.reforgeSlot(slotIndex);
        };

        this.ui.onGraft = (slotIndex) => {
            return this.gm.upgradeHandler.graftSlot(slotIndex);
        };

        this.ui.onUpgradeSkip = () => {
            if (this.gm.state === 'WEAPON_EFFECTS') {
                this.gm.completeWave(this.player);
            } else {
                this.gm.skipForge();
            }
        };

        this.ui.onWaveStartConfirm = () => {
            this.gm.startWave();
        };

        this.gm.onStateChange = (state) => {
            this.handleStateChange(state);
        };
    }

    initPlayer(data = null) {
        if (this.player) {
            this.player.dispose();
        }
        this.player = new PlayerCharacter(this.scene);
        this.gm.player = this.player;
        window.playerRef = this.player;

        if (data) {
            this.player.stats = data.stats;
            this.player.currentHealth = data.currentHealth;
        }
    }

    syncHUD() {
        this.ui.updateWave(this.gm.waveNumber);
        this.ui.updateMeat(this.gm.meat);
        this.ui.updateDust(this.gm.dust);
        this.ui.updateChain(this.gm.economy?.chain || 0);
        if (this.player) {
            this.ui.updateHealth(this.player.currentHealth, this.player.stats.maxHealth);
            this.ui.updateStats(this.player);
            this.ui.updateWeapons(this.player.weapons || []);
        }
    }

    handleStateChange(state) {
        switch (state) {
            case 'START_MENU':
                this.ui.showStartScreen(this.gm.saveManager.hasSave());
                break;
            case 'BOON_SELECT':
                this.ui.showBoonScreen(pickBoons(3, this.gm.meta));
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
            case 'WEAPON_EFFECTS':
                if (this.gm.currentOffers && this.gm.currentOffers.length > 0) {
                    this.ui.showWeaponEffects(this.gm.currentOffers, this.player);
                }
                break;
            case 'RELIC_SELECT': {
                const relics = (this.gm.currentRelicChoices || []).map(id => RELICS[id]).filter(Boolean);
                if (relics.length) this.ui.showRelicSelect(relics);
                break;
            }
            case 'OMEN_SELECT':
                if (this.gm.omenManager.choices.length) {
                    this.ui.showOmenSelect(this.gm.omenManager.choices);
                }
                break;
            case 'WAVE_READY':
                this.ui.showWaveReady(this.gm.waveNumber, this.player, this.gm.omenManager.pending);
                break;
            case 'GAME_OVER':
                this.ui.showGameOver(this.gm.lastSummary || this.gm.buildRunSummary(false));
                break;
            case 'VICTORY':
                this.ui.showVictory(this.gm.lastSummary || this.gm.buildRunSummary(true));
                break;
        }
    }
}