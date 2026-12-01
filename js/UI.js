import { StartScreen } from './ui/StartScreen.js';
import { PauseMenu } from './ui/PauseMenu.js';
import { WeaponSelectScreen } from './ui/WeaponSelectScreen.js';
import { HUD } from './ui/HUD.js';
import { UpgradeScreen } from './ui/UpgradeScreen.js';
import { WaveReadyScreen } from './ui/WaveReadyScreen.js';
import { GameOverScreen } from './ui/GameOverScreen.js';
import { VictoryScreen } from './ui/VictoryScreen.js';
import { BoonSelectScreen } from './ui/BoonSelectScreen.js';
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
        this.weaponSelect = new WeaponSelectScreen(this.container, (weaponId) => this.onWeaponSelect?.(weaponId));
        this.boonScreen = new BoonSelectScreen(this.container, (boon) => this.onBoonSelect?.(boon), () => this.onBoonSkip?.());
        this.hud = new HUD(this.container, () => this.gameManager.pauseGame());
        this.forgeScreen = new UpgradeScreen(this.container, (id, slot) => this.onUpgradeSelect?.(id, slot), () => this.onUpgradeSkip?.(), () => this.gameManager.upgradeHandler.refreshForge(window.playerRef));
        this.waveReady = new WaveReadyScreen(this.container, () => this.onWaveStartConfirm?.());
        this.pauseMenu = new PauseMenu(this.container, this.gameManager, this.audioManager);
        this.gameOver = new GameOverScreen(this.container);
        this.victory = new VictoryScreen(this.container);
        this.floatingText = new FloatingTextManager(this.container);
    }

    hideAll() {
        this.startScreen.hide();
        this.weaponSelect.hide();
        this.boonScreen.hide();
        this.hud.hide();
        this.forgeScreen.hide();
        this.waveReady.hide();
        this.pauseMenu.hide();
        this.gameOver.hide();
        this.victory.hide();
    }

    showStartScreen(hasSave) {
        this.hideAll();
        this.startScreen.show(hasSave);
    }

    showPauseMenu() {
        this.hud.show();
        this.pauseMenu.show();
    }

    showWeaponSelect() {
        this.hideAll();
        this.weaponSelect.show();
    }

    showBoonScreen(boons) {
        this.hideAll();
        this.hideFade();
        this.boonScreen.show(boons);
    }

    showHUD() {
        this.hideAll();
        this.hideFade();
        this.hud.show();
        this.hud.setWaveContext(true);
        this.hud.previewStats(null, null);
    }

    showForge(upgrades, meatAvailable, player, nextWave, refreshCost = 0) {
        this.hideAll();
        this.hideFade();
        this.hud.show();
        this.hud.setWaveContext(false);
        this.hud.toggleCollapse(true);
        
        if (player) {
            this.updateWeapons(player.weapons || []);
            this.updateStats(player);
        }

        this.forgeScreen.show(upgrades, 'stat', meatAvailable, player, nextWave, refreshCost);

        this.forgeScreen.onHealthPreview = (percent) => this.hud.showHealthPreview(percent);
        this.forgeScreen.onHealthPreviewCancel = () => this.hud.hideHealthPreview();
        this.forgeScreen.onStatPreview = (changes) => this.hud.previewStats(player, changes);
        this.forgeScreen.onReforge = (slotIndex) => {
            const weapon = player.weapons[slotIndex];
            if (weapon) weapon.effects = {};
            this.updateWeapons(player.weapons || []);
            this.forgeScreen.renderReforge(player);
        };
    }

    showWeaponEffects(effects, player) {
        this.hideAll();
        this.hideFade();
        this.hud.show();
        this.hud.setWaveContext(false);
        this.hud.toggleCollapse(true);
        
        if (player) {
            this.updateWeapons(player.weapons || []);
            this.updateStats(player);
        }

        this.forgeScreen.show(effects, 'effect', 0, player, 0, 0);
    }

    showWaveReady(waveNumber, player) {
        this.hideAll();
        this.hideFade();
        this.hud.show();
        this.hud.setWaveContext(false);
        this.waveReady.show(waveNumber, player);
    }

    showGameOver(stats) {
        this.hideAll();
        if (this.fadeOverlay) {
            this.fadeOverlay.style.transitionDuration = '0s';
            this.fadeOverlay.style.opacity = '0';
        }
        this.gameOver.show(stats);
    }

    showVictory(stats) {
        this.hideAll();
        if (this.fadeOverlay) {
            this.fadeOverlay.style.transitionDuration = '0s';
            this.fadeOverlay.style.opacity = '0';
        }
        this.victory.show(stats);
    }

    showDeathFade(duration) {
        if (!this.fadeOverlay) {
            this.fadeOverlay = document.createElement('div');
            this.fadeOverlay.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:black; opacity:0; pointer-events:none; z-index:1000; transition: opacity linear;';
            document.body.appendChild(this.fadeOverlay);
        }
        this.fadeOverlay.style.transitionDuration = `${duration}s`;
        // Trigger reflow
        this.fadeOverlay.offsetHeight;
        this.fadeOverlay.style.opacity = '1';
    }

    hideFade(duration = 0.5) {
        if (this.fadeOverlay) {
            this.fadeOverlay.style.transitionDuration = `${duration}s`;
            this.fadeOverlay.style.opacity = '0';
        }
    }

    updateHealth(current, max) { this.hud.updateHealth(current, max); }
    updateIndicators(heads) { this.hud.updateIndicators(heads); }
    updateWave(wave) { this.hud.updateWave(wave); }
    updateMeat(collected) { this.hud.updateMeat(collected); }
    updateDust(dust) { this.hud.updateDust(dust); }
    updateChain(chain) { this.hud.updateChain(chain); }
    updateTimer(time) { this.hud.updateTimer(time); }

    updateStats(player) { this.hud.updateStats(player); }
    updateWeapons(weapons) {
        this.hud.updateWeapons(weapons || [], window.playerRef, this._activeStatPreview || null);
    }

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

    /**
     * Animate a meat icon flying from a world position to the HUD meat counter.
     * Delegates to canvas-based animation system for performance.
     */
    animateMeatPickup(startWorldPos, amount = 1) {
        try {
            const camera = this.gameManager?.camera;
            const hudTarget = this.hud?.topBar?.meatDisplay;
            if (!camera || !hudTarget) {
                this.updateMeat(this.gameManager.meat);
                return;
            }

            const targetRect = hudTarget.getBoundingClientRect();
            
            // Pass world position and target DOM rect to canvas system
            this.hud.indicatorCanvas.addMeatAnimation(startWorldPos, camera, targetRect);
            
            // Snappy numeric update
            this.updateMeat(this.gameManager.meat);
        } catch (e) {
            console.warn('animateMeatPickup failed', e);
            this.updateMeat(this.gameManager.meat);
        }
    }

    updateFloatingText(delta, camera) {
        this.floatingText.update(delta, camera);
    }


}