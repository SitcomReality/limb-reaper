import { StartScreen } from './ui/StartScreen.js';
import { PauseMenu } from './ui/PauseMenu.js';
import { CharacterSelectScreen } from './ui/CharacterSelectScreen.js';
import { HUD } from './ui/HUD.js';
import { UpgradeScreen } from './ui/UpgradeScreen.js';
import { WaveReadyScreen } from './ui/WaveReadyScreen.js';
import { GameOverScreen } from './ui/GameOverScreen.js';
import { FloatingTextManager } from './ui/FloatingText.js';

export class UI {
    constructor(gameManager, audioManager) {
        this.gameManager = gameManager;
        this.audioManager = audioManager;
        this.createUI();
    }

    createUI() {
        this.container = document.createElement('div');
        this.container.id = 'ui-container';
        document.body.appendChild(this.container);

        this.startScreen = new StartScreen(this.container, () => this.onNewGame?.(), () => this.onContinue?.(), this.gameManager);
        this.characterSelect = new CharacterSelectScreen(this.container, (type) => this.onCharacterSelect?.(type));
        this.hud = new HUD(this.container, () => this.gameManager.pauseGame());
        this.upgradeScreen = new UpgradeScreen(this.container, (id) => this.onUpgradeSelect?.(id), () => this.onUpgradeSkip?.());
        this.waveReady = new WaveReadyScreen(this.container, () => this.onWaveStartConfirm?.());
        this.pauseMenu = new PauseMenu(this.container, this.gameManager, this.audioManager);
        this.gameOver = new GameOverScreen(this.container);
        this.floatingText = new FloatingTextManager(this.container);
    }

    hideAll() {
        this.startScreen.hide();
        this.characterSelect.hide();
        this.hud.hide();
        this.upgradeScreen.hide();
        this.waveReady.hide();
        this.pauseMenu.hide();
        this.gameOver.hide();
    }

    showStartScreen(hasSave) {
        this.hideAll();
        this.startScreen.show(hasSave);
    }

    showPauseMenu() {
        this.hud.show();
        this.pauseMenu.show();
    }

    showCharacterSelect() {
        this.hideAll();
        this.characterSelect.show();
    }

    showHUD() {
        this.hideAll();
        this.hud.show();
        this.hud.setWaveContext(true);
    }

    showUpgrades(upgrades, isBossWave, headsAvailable, player, nextWave) {
        this.hideAll();
        this.hud.show();
        this.hud.setWaveContext(false);
        this.hud.toggleCollapse(true); // Force collapse to save space during upgrading/shopping
        this.upgradeScreen.show(upgrades, isBossWave, headsAvailable, player, nextWave);
        
        // Wire up health preview callbacks
        this.upgradeScreen.onHealthPreview = (percent) => this.hud.showHealthPreview(percent);
        this.upgradeScreen.onHealthPreviewCancel = () => this.hud.hideHealthPreview();
        
        // Wire up stat preview callbacks
        this.upgradeScreen.onStatPreview = (changes) => this.hud.previewStats(player, changes);
    }

    showWaveReady(waveNumber, player) {
        this.hideAll();
        this.hud.show();
        this.hud.setWaveContext(false);
        this.waveReady.show(waveNumber, player);
    }

    showGameOver(stats) {
        this.hideAll();
        this.gameOver.show(stats);
    }

    updateHealth(current, max) { this.hud.updateHealth(current, max); }
    updateIndicators(heads) { this.hud.updateIndicators(heads); }
    updateWave(wave) { this.hud.updateWave(wave); }
    updateMeat(collected) { this.hud.updateMeat(collected); }
    updateTimer(time) { this.hud.updateTimer(time); }

    updateStats(player) { this.hud.updateStats(player); }
    updateWeapons(weapons) { this.hud.updateWeapons(weapons); }

    showDamage(amount, position, isPlayer, isCrit = false) {
        const text = Math.ceil(amount).toString();
        let className = isPlayer ? 'damage-player' : 'damage-enemy';
        if (isCrit) className = 'damage-crit';
        
        this.floatingText.spawn(text, position, {
            className,
            duration: 0.8,
            size: isCrit ? '1.8em' : '1.2em'
        });
    }

    showHealing(amount, position) {
        const val = Math.ceil(amount);
        if (val <= 0) return;
        const text = `+${val}`;
        
        this.floatingText.spawn(text, position, {
            className: 'healing',
            duration: 1.0,
            size: '1.1em'
        });
    }

    updateFloatingText(delta, camera) {
        this.floatingText.update(delta, camera);
    }
}