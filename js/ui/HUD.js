import { HUDTopBar } from './hud/HUDTopBar.js';
import { HUDIndicatorCanvas } from './hud/HUDIndicatorCanvas.js';
import { HUDBottomBar } from './hud/HUDBottomBar.js';
import { RELICS } from '../build/Relics.js';
import { img } from '../utils/AssetManager.js';

export class HUD {
    constructor(parent, onPause) {
        this.element = document.createElement('div');
        this.element.id = 'hud';
        this.element.className = 'hud';

        this.topBar = new HUDTopBar(this.element, onPause);
        this.indicatorCanvas = new HUDIndicatorCanvas(this.element);
        this.bottomBar = new HUDBottomBar(this.element);

        this.relicStrip = document.createElement('div');
        this.relicStrip.className = 'hud-relic-strip';
        this.relicStrip.style.display = 'none';
        this.element.appendChild(this.relicStrip);
        this._relicSignature = '';

        this._activeStatPreview = null;

        parent.appendChild(this.element);
    }

    show() { this.element.style.display = 'block'; }
    hide() { this.element.style.display = 'none'; }

    updateHealth(current, max) { this.topBar.updateHealth(current, max); }
    showHealthPreview(percent) { this.topBar.showHealthPreview(percent); }
    hideHealthPreview() { this.topBar.hideHealthPreview(); }
    updateWave(wave) { this.topBar.updateWave(wave); }
    updateMeat(collected) { this.topBar.updateMeat(collected); }
    updateDust(dust) { this.topBar.updateDust(dust); }
    updateChain(chain) { this.topBar.updateChain(chain); }
    updateOmen(name) { this.topBar.updateOmen(name); }

    updateRelics(player) {
        const ids = Array.isArray(player?.relics) ? player.relics : [];
        const signature = ids.join('|');
        if (signature === this._relicSignature) return;
        this._relicSignature = signature;

        this.relicStrip.innerHTML = '';
        if (!ids.length) {
            this.relicStrip.style.display = 'none';
            return;
        }
        this.relicStrip.style.display = 'flex';
        ids.forEach(id => {
            const relic = RELICS[id];
            if (!relic) return;
            const chip = document.createElement('div');
            chip.className = 'hud-relic-chip';
            chip.style.borderColor = relic.color || '#FFD75E';
            chip.title = `${relic.name} — ${relic.description}`;
            const icon = document.createElement('img');
            icon.src = img(relic.icon || '/img/icons/ui/star_gold.png');
            chip.appendChild(icon);
            this.relicStrip.appendChild(chip);
        });
    }
    updateTimer(timeRemaining) { this.topBar.updateTimer(timeRemaining); }
    setWaveContext(isPlaying) { this.topBar.setWaveContext(isPlaying); }

    updateIndicators(offscreenHeads) { this.indicatorCanvas.update(offscreenHeads); }

    previewStats(player, changes) {
        this._activeStatPreview = changes;
        this.bottomBar.renderStats(player, changes);
        if (player) {
            this.bottomBar.updateWeapons(player.weapons || [], player, changes);
        }
    }
    updateStats(player) {
        this.bottomBar.renderStats(player, this._activeStatPreview);
    }
    updateWeapons(weapons) { this.bottomBar.updateWeapons(weapons, window.playerRef, this._activeStatPreview); }
    toggleCollapse(forceValue) { this.bottomBar.toggleCollapse(forceValue); }
    
    // Legacy counters (no-op)
    updateKills(kills) {}
    updateHeads(collected) {}
    updateLimbs(collected) {}
}