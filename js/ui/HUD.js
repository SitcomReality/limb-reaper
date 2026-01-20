export class HUD {
    constructor(parent, onPause) {
        this.element = document.createElement('div');
        this.element.id = 'hud';
        this.element.className = 'hud';

        const topBar = document.createElement('div');
        topBar.className = 'hud-top-bar';

        const healthContainer = document.createElement('div');
        healthContainer.className = 'health-container';
        
        const healthLabel = document.createElement('div');
        healthLabel.textContent = 'HEALTH';
        healthLabel.className = 'health-label';
        
        const healthBarBg = document.createElement('div');
        healthBarBg.className = 'health-bar-bg';
        
        this.healthBar = document.createElement('div');
        this.healthBar.className = 'health-bar';
        
        healthBarBg.appendChild(this.healthBar);
        healthContainer.appendChild(healthLabel);
        healthContainer.appendChild(healthBarBg);

        this.waveDisplay = document.createElement('div');
        this.waveDisplay.className = 'wave-display';
        this.waveDisplay.textContent = 'Wave 1';

        const rightSide = document.createElement('div');
        rightSide.className = 'hud-right';

        this.headDisplay = document.createElement('div');
        this.headDisplay.className = 'head-display';
        this.headDisplay.innerHTML = `<div class="health-label">HEADS</div><div class="wave-display" style="margin:0">0/0</div>`;

        this.killDisplay = document.createElement('div');
        this.killDisplay.className = 'kill-display';
        this.killDisplay.innerHTML = `<div class="health-label">KILLS</div><div class="wave-display" style="margin:0">0</div>`;

        const pauseBtn = document.createElement('button');
        pauseBtn.innerHTML = '&#10074;&#10074;';
        pauseBtn.className = 'pause-btn';
        pauseBtn.onclick = onPause;

        rightSide.appendChild(this.headDisplay);
        rightSide.appendChild(this.killDisplay);
        rightSide.appendChild(pauseBtn);

        topBar.appendChild(healthContainer);
        topBar.appendChild(this.waveDisplay);
        topBar.appendChild(rightSide);
        
        this.element.appendChild(topBar);

        // Indicator container for off-screen heads
        this.indicatorContainer = document.createElement('div');
        this.indicatorContainer.className = 'indicator-container';
        this.element.appendChild(this.indicatorContainer);
        this.indicators = [];

        parent.appendChild(this.element);
    }

    updateIndicators(offscreenHeads) {
        // Reuse or create arrow elements
        while (this.indicators.length < offscreenHeads.length) {
            const arrow = document.createElement('div');
            arrow.className = 'hud-arrow';
            this.indicatorContainer.appendChild(arrow);
            this.indicators.push(arrow);
        }

        // Hide unused arrows
        for (let i = 0; i < this.indicators.length; i++) {
            this.indicators[i].style.display = i < offscreenHeads.length ? 'block' : 'none';
        }

        // Position active arrows
        offscreenHeads.forEach((head, i) => {
            const arrow = this.indicators[i];
            const { x, y, angle } = head;
            
            // Map NDC (-1 to 1) to screen percentage (0 to 100)
            const screenX = (x * 0.5 + 0.5) * 100;
            const screenY = ((-y) * 0.5 + 0.5) * 100; // Invert Y for screen space

            arrow.style.left = `${screenX}%`;
            arrow.style.top = `${screenY}%`;
            arrow.style.transform = `translate(-50%, -50%) rotate(${angle}rad)`;
        });
    }

    show() {
        this.element.style.display = 'block';
    }

    hide() {
        this.element.style.display = 'none';
    }

    updateHealth(current, max) {
        const percent = (current / max) * 100;
        this.healthBar.style.width = `${percent}%`;
        if (percent > 60) this.healthBar.style.background = '#4CAF50';
        else if (percent > 30) this.healthBar.style.background = '#FFA500';
        else this.healthBar.style.background = '#ff4444';
    }

    updateWave(wave) {
        this.waveDisplay.textContent = `Wave ${wave}`;
    }

    updateKills(kills) {
        this.killDisplay.innerHTML = `<div style="font-size: 0.8em;">KILLS</div><div style="font-size: 1.5em; font-weight: bold;">${kills}</div>`;
    }

    updateHeads(collected, required) {
        this.headDisplay.innerHTML = `<div class="health-label">HEADS</div><div class="wave-display" style="margin:0">${collected}/${required}</div>`;
        // Pulse effect if we have enough
        if (collected >= required && required > 0) {
            this.headDisplay.style.color = '#ffff00';
        } else {
            this.headDisplay.style.color = '#ff8888';
        }
    }
}