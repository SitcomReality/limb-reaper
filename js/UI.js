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

        // Sub-screens and HUD
        this.startScreen = new StartScreen(this.container, () => this.onNewGame?.(), () => this.onContinue?.(), this.gameManager);
        this.characterSelect = new CharacterSelectScreen(this.container, (type) => this.onCharacterSelect?.(type));
        this.hud = new HUD(this.container, () => this.gameManager.pauseGame());
        this.upgradeScreen = new UpgradeScreen(this.container, (id) => this.onUpgradeSelect?.(id), () => this.onUpgradeSkip?.(), () => this.gameManager.upgradeHandler.refreshShop(window.playerRef));
        this.waveReady = new WaveReadyScreen(this.container, () => this.onWaveStartConfirm?.());
        this.pauseMenu = new PauseMenu(this.container, this.gameManager, this.audioManager);
        this.gameOver = new GameOverScreen(this.container);
        this.floatingText = new FloatingTextManager(this.container);

        // Brief full-screen hit flash for player damage feedback
        this._hitFlash = document.createElement('div');
        this._hitFlash.id = 'hit-flash';
        this._hitFlash.style.cssText = `
            position: fixed;
            left: 0; top: 0; right: 0; bottom: 0;
            pointer-events: none;
            background: radial-gradient(circle at 50% 35%, rgba(255,140,80,0.25) 0%, rgba(255,0,0,0.12) 30%, rgba(0,0,0,0) 60%);
            opacity: 0;
            transition: opacity 160ms ease-out;
            z-index: 10005;
            mix-blend-mode: screen;
        `;
        document.body.appendChild(this._hitFlash);

        // Small camera-shake state for visual punch (applied by main loop consumer UI.updateFloatingText)
        this._shake = { intensity: 0, decay: 6.0 };

        // helper to trigger hit flash + modest shake
        this._triggerHitFlash = (intensity = 1.0) => {
            // Flash briefly
            const peak = Math.min(1, 0.6 * intensity);
            this._hitFlash.style.transition = 'none';
            this._hitFlash.style.opacity = String(peak);
            // Force reflow to ensure transition applies
            void this._hitFlash.offsetWidth;
            this._hitFlash.style.transition = 'opacity 160ms ease-out';
            // fade quickly
            requestAnimationFrame(() => {
                this._hitFlash.style.opacity = '0';
            });
            // Set shake intensity
            this._shake.intensity = Math.max(this._shake.intensity, 0.5 * intensity);
        };

        // Expose a small API so other systems (e.g. GameManager) could trigger it too
        this.triggerHitFlash = (intensity) => this._triggerHitFlash(intensity || 1.0);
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
        this.hud.previewStats(null, null);
    }

    showUpgrades(upgrades, isBossWave, meatAvailable, player, nextWave, refreshCost = 0) {
        this.hideAll();
        this.hud.show();
        this.hud.setWaveContext(false);
        this.hud.toggleCollapse(true); // Force collapse to save space during upgrading/shopping
        
        // Ensure HUD reflects current player state
        if (player) {
            this.updateWeapons(player.weapons);
            this.updateStats(player);
        }

        this.upgradeScreen.show(upgrades, isBossWave, meatAvailable, player, nextWave, refreshCost);
        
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
        
        // Spawn floating damage text
        this.floatingText.spawn(text, position, {
            className,
            duration: 0.8,
            size: isCrit ? '1.8em' : '1.2em'
        });

        // Trigger a brief visual flash and subtle UI shake to emphasize player damage
        // Stronger intensity for player hits; scale by crit
        const intensity = (isPlayer ? 1.0 : 0.6) * (isCrit ? 1.6 : 1.0);
        // Use the internal helper if available
        if (this.triggerHitFlash) this.triggerHitFlash(intensity);

        // Additionally, spawn a small, cheap impact particle burst near player's head for tactile feedback
        try {
            if (this.gameManager && this.gameManager.particleManager) {
                this.gameManager.particleManager.spawnImpact(position.clone().add(new (window.THREE || require('three')).Vector3(0, 1.2, 0)), '#FF8A33', 4);
            }
        } catch (e) {
            // graceful fallback: ignore if THREE not available in this scope
            try {
                if (this.gameManager && this.gameManager.particleManager) {
                    this.gameManager.particleManager.spawnImpact(position.clone().add(new THREE.Vector3(0, 1.2, 0)), '#FF8A33', 4);
                }
            } catch (ignored) {}
        }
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
     * startWorldPos: THREE.Vector3
     * amount: integer (used to update HUD and determine animation styling)
     */
    animateMeatPickup(startWorldPos, amount = 1) {
        // Defensive guards
        try {
            const camera = this.gameManager && this.gameManager.camera;
            const hudTarget = this.hud && this.hud.topBar && this.hud.topBar.meatDisplay;
            if (!camera || !hudTarget) {
                // Ensure HUD numeric updates still happen
                this.updateMeat(this.gameManager.meat);
                return;
            }

            // Project world pos to screen coords
            const pos = startWorldPos.clone();
            const ndc = pos.project(camera);
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const startX = (ndc.x * 0.5 + 0.5) * vw;
            const startY = (-ndc.y * 0.5 + 0.5) * vh;

            // Target position: center of meatDisplay element
            const targetRect = hudTarget.getBoundingClientRect();
            const endX = targetRect.left + targetRect.width * 0.5;
            const endY = targetRect.top + targetRect.height * 0.5;

            // Create sprite element
            const img = document.createElement('img');
            img.src = '/img/icons/ui/meatchunk.png';
            img.style.position = 'fixed';
            img.style.left = '0px';
            img.style.top = '0px';
            img.style.width = '28px';
            img.style.height = '28px';
            img.style.pointerEvents = 'none';
            img.style.transform = `translate(${startX - 14}px, ${startY - 14}px) scale(1)`;
            img.style.transition = 'transform 0.9s cubic-bezier(0.2,0.9,0.2,1), opacity 0.9s';
            img.style.zIndex = '10001';
            document.body.appendChild(img);

            // Slight delay so CSS transition applies
            requestAnimationFrame(() => {
                // Move to HUD target and shrink/fade as it arrives
                img.style.transform = `translate(${endX - 12}px, ${endY - 12}px) scale(0.4)`;
                img.style.opacity = '0.9';
            });

            // After reaching HUD, continue a short pop & fade out upward to give "added to count" feeling
            setTimeout(() => {
                // Update HUD count now that meat has been added
                this.updateMeat(this.gameManager.meat);

                // small pop and fly upward
                img.style.transition = 'transform 0.6s cubic-bezier(0.2,0.9,0.2,1), opacity 0.6s';
                img.style.transform = `translate(${endX - 32}px, ${endY - 80}px) scale(0.2) rotate(-10deg)`;
                img.style.opacity = '0';
            }, 900);

            // Cleanup after animation
            setTimeout(() => {
                if (img && img.parentNode) img.parentNode.removeChild(img);
                // Ensure HUD text is synchronized
                this.updateMeat(this.gameManager.meat);
            }, 1600);
        } catch (e) {
            console.warn('animateMeatPickup failed', e);
            this.updateMeat(this.gameManager.meat);
        }
    }

    updateFloatingText(delta, camera) {
        this.floatingText.update(delta, camera);
    }

    showSlotSelection(upgrade, player, onSelect) {
        const overlay = document.createElement('div');
        overlay.className = 'slot-selection-overlay';
        overlay.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.85); display: flex; flex-direction: column;
            align-items: center; justify-content: center; z-index: 1000; pointer-events: auto;
        `;

        const title = document.createElement('h2');
        title.textContent = `REPLACE A WEAPON WITH ${upgrade.name.toUpperCase()}`;
        title.style.color = '#F5F5F5';
        title.style.marginBottom = '30px';
        title.style.textAlign = 'center';
        overlay.appendChild(title);

        const btnContainer = document.createElement('div');
        btnContainer.style.cssText = 'display: flex; gap: 20px;';

        player.weapons.forEach((w, i) => {
            const btn = document.createElement('button');
            btn.className = 'ui-btn';
            btn.innerHTML = `<span style="font-size: 0.6em; opacity: 0.7;">Slot ${i+1}</span><br>${w.name}`;
            btn.onclick = () => {
                onSelect(i);
                document.body.removeChild(overlay);
            };
            btnContainer.appendChild(btn);
        });

        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'ui-btn';
        cancelBtn.style.background = '#444';
        cancelBtn.style.marginTop = '40px';
        cancelBtn.textContent = 'CANCEL';
        cancelBtn.onclick = () => document.body.removeChild(overlay);

        overlay.appendChild(btnContainer);
        overlay.appendChild(cancelBtn);
        document.body.appendChild(overlay);
    }
}