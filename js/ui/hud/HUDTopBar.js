import { img } from '../../utils/AssetManager.js';
import { RunManager } from '../../game/RunManager.js';

export class HUDTopBar {
    constructor(parent, onPause) {
        this.element = document.createElement('div');
        this.element.className = 'hud-top-bar';

        // Health Section
        const healthContainer = document.createElement('div');
        healthContainer.className = 'health-container';
        
        const healthTop = document.createElement('div');
        healthTop.style.display = 'flex';
        healthTop.style.justifyContent = 'space-between';
        healthTop.style.alignItems = 'baseline';

        const healthLabel = document.createElement('div');
        healthLabel.textContent = 'HP';
        healthLabel.className = 'health-label';
        
        this.healthText = document.createElement('div');
        this.healthText.className = 'health-text';
        this.healthText.textContent = '0/0';
        
        healthTop.appendChild(healthLabel);
        healthTop.appendChild(this.healthText);

        const healthBarBg = document.createElement('div');
        healthBarBg.className = 'health-bar-bg';
        
        this.healthBar = document.createElement('div');
        this.healthBar.className = 'health-bar';

        this.healthBarPreview = document.createElement('div');
        this.healthBarPreview.className = 'health-bar-preview';
        
        healthBarBg.appendChild(this.healthBar);
        healthBarBg.appendChild(this.healthBarPreview);
        healthContainer.appendChild(healthTop);
        healthContainer.appendChild(healthBarBg);

        // Wave & Timer
        this.waveBlock = document.createElement('div');
        this.waveBlock.className = 'wave-block';

        this.waveDisplay = document.createElement('div');
        this.waveDisplay.className = 'wave-display';
        this.waveDisplay.textContent = `WAVE 1 / ${RunManager.TOTAL_WAVES}`;

        this.actDisplay = document.createElement('div');
        this.actDisplay.className = 'act-display';
        this.actDisplay.textContent = RunManager.actLabel(1);

        this.omenDisplay = document.createElement('div');
        this.omenDisplay.className = 'omen-display';
        this.omenDisplay.style.display = 'none';

        this.waveBlock.appendChild(this.waveDisplay);
        this.waveBlock.appendChild(this.actDisplay);
        this.waveBlock.appendChild(this.omenDisplay);

        this.timerDisplay = document.createElement('div');
        this.timerDisplay.className = 'timer-display';
        this.timerDisplay.textContent = '90';

        // Right side (Meat & Pause)
        const rightSide = document.createElement('div');
        rightSide.className = 'hud-right';

        this.chainDisplay = document.createElement('div');
        this.chainDisplay.className = 'chain-display';
        this.chainDisplay.style.display = 'none';
        this.chainDisplay.textContent = '×2';

        this.dustDisplay = document.createElement('div');
        this.dustDisplay.className = 'dust-display';
        this.dustDisplay.innerHTML = `<img src="${img('/img/icons/ui/skull_cream.png')}" class="hud-icon-sm" alt="Bone Dust"> <div class="dust-value">0</div>`;

        this.meatDisplay = document.createElement('div');
        this.meatDisplay.className = 'meat-display';
        this.meatDisplay.innerHTML = `<img src="${img('/img/icons/ui/meatchunk.png')}" class="hud-icon-sm" alt="Meat"> <div class="wave-display" style="margin:0">0</div>`;

        const pauseBtn = document.createElement('button');
        pauseBtn.innerHTML = `<img src="${img('/img/icons/ui/cog.png')}" class="hud-icon" alt="Pause">`;
        pauseBtn.className = 'pause-btn';
        pauseBtn.onclick = onPause;

        rightSide.appendChild(this.chainDisplay);
        rightSide.appendChild(this.dustDisplay);
        rightSide.appendChild(this.meatDisplay);
        rightSide.appendChild(pauseBtn);

        this.element.appendChild(healthContainer);
        this.element.appendChild(this.waveBlock);
        this.element.appendChild(this.timerDisplay);
        this.element.appendChild(rightSide);
        
        parent.appendChild(this.element);
    }

    updateHealth(current, max) {
        const percent = (max > 0) ? (current / max) * 100 : 0;
        this.healthBar.style.width = `${percent}%`;
        
        if (percent > 60) this.healthBar.style.background = '#33DD22';
        else if (percent > 30) this.healthBar.style.background = '#FFA500';
        else this.healthBar.style.background = '#ff4444';

        const cur = Math.max(0, Math.floor(current));
        const ma = Math.max(1, Math.floor(max));
        this.healthText.textContent = `${cur} / ${ma}`;
    }

    showHealthPreview(percent) {
        const currentPercent = parseFloat(this.healthBar.style.width) || 0;
        const healPercent = Math.min(percent * 100, 100 - currentPercent);
        this.healthBarPreview.style.left = `${currentPercent}%`;
        this.healthBarPreview.style.width = `${healPercent}%`;
        this.healthBarPreview.style.display = 'block';
    }

    hideHealthPreview() {
        this.healthBarPreview.style.display = 'none';
    }

    updateWave(wave) {
        const shown = Math.max(1, Math.min(wave || 1, RunManager.TOTAL_WAVES));
        if (this._lastWave === shown) return;
        this._lastWave = shown;
        this.waveDisplay.textContent = `WAVE ${shown} / ${RunManager.TOTAL_WAVES}`;
        this.actDisplay.textContent = RunManager.actLabel(shown);
    }

    updateMeat(collected) {
        const value = Math.max(0, Math.floor(collected || 0));
        if (this._lastMeat === value) return;
        this._lastMeat = value;
        const valueNode = this.meatDisplay.querySelector('.wave-display');
        if (valueNode) {
            valueNode.textContent = String(value);
        }
    }

    updateDust(dust) {
        const value = Math.max(0, Math.floor(dust || 0));
        if (this._lastDust === value) return;
        this._lastDust = value;
        const valueNode = this.dustDisplay.querySelector('.dust-value');
        if (valueNode) valueNode.textContent = String(value);
        this.dustDisplay.classList.toggle('has-dust', value > 0);
    }

    updateOmen(name) {
        const label = name ? `OMEN: ${name.toUpperCase()}` : '';
        if (this._lastOmen === label) return;
        this._lastOmen = label;
        this.omenDisplay.style.display = label ? 'block' : 'none';
        this.omenDisplay.textContent = label;
    }

    updateChain(chain) {
        const value = Math.max(0, Math.floor(chain || 0));
        if (this._lastChain === value) return;
        this._lastChain = value;
        if (value < 2) {
            this.chainDisplay.style.display = 'none';
            return;
        }
        this.chainDisplay.style.display = 'block';
        this.chainDisplay.textContent = `×${value}`;
        this.chainDisplay.classList.toggle('hot', value >= 10);
        // Restart the pop animation.
        this.chainDisplay.classList.remove('pop');
        void this.chainDisplay.offsetWidth;
        this.chainDisplay.classList.add('pop');
    }

    updateTimer(timeRemaining) {
        const seconds = Math.ceil(timeRemaining);
        
        if (seconds <= 0) {
            // Show ominous skull when time is up in a boss fight
            this.timerDisplay.innerHTML = `<img src="${img('/img/icons/ui/skull_cream.png')}" style="height: 1em; width: auto; vertical-align: middle; filter: drop-shadow(0 0 5px #ff0000);">`;
            this.timerDisplay.style.color = '#ff4444';
            this.timerDisplay.style.transform = `scale(${1.2 + Math.sin(Date.now() * 0.005) * 0.1})`;
            return;
        }

        this.timerDisplay.textContent = seconds;
        
        if (seconds <= 10) {
            this.timerDisplay.style.color = '#ff4444';
            this.timerDisplay.style.transform = `scale(${1 + Math.sin(Date.now() * 0.01) * 0.1})`;
        } else if (seconds <= 30) {
            this.timerDisplay.style.color = '#FFA500';
            this.timerDisplay.style.transform = 'scale(1)';
        } else {
            this.timerDisplay.style.color = 'white';
            this.timerDisplay.style.transform = 'scale(1)';
        }
    }

    setWaveContext(isPlaying) {
        this.timerDisplay.style.display = isPlaying ? 'block' : 'none';
    }
}