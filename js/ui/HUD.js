export class HUD {
    constructor(parent, onPause) {
        this.element = document.createElement('div');
        this.element.id = 'hud';
        this.element.style.cssText = `
            position: absolute;
            top: 20px;
            left: 0;
            width: 100%;
            padding: 0 20px;
            box-sizing: border-box;
            display: none;
            pointer-events: none; 
        `;

        const topBar = document.createElement('div');
        topBar.style.cssText = `
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: rgba(0, 0, 0, 0.5);
            padding: 15px 20px;
            border-radius: 10px;
            color: white;
            pointer-events: auto; 
        `;

        const healthContainer = document.createElement('div');
        healthContainer.style.cssText = `flex: 1; max-width: 300px;`;
        
        const healthLabel = document.createElement('div');
        healthLabel.textContent = 'HEALTH';
        healthLabel.style.cssText = `font-size: 0.8em; margin-bottom: 5px;`;
        
        const healthBarBg = document.createElement('div');
        healthBarBg.style.cssText = `
            width: 100%; height: 20px; background: rgba(255, 255, 255, 0.2);
            border-radius: 10px; overflow: hidden;
        `;
        
        this.healthBar = document.createElement('div');
        this.healthBar.style.cssText = `
            width: 100%; height: 100%; background: #4CAF50;
            transition: width 0.3s, background 0.3s;
        `;
        
        healthBarBg.appendChild(this.healthBar);
        healthContainer.appendChild(healthLabel);
        healthContainer.appendChild(healthBarBg);

        this.waveDisplay = document.createElement('div');
        this.waveDisplay.style.cssText = `font-size: 1.5em; font-weight: bold; margin: 0 20px;`;
        this.waveDisplay.textContent = 'Wave 1';

        const rightSide = document.createElement('div');
        rightSide.style.cssText = 'display: flex; align-items: center; gap: 20px;';

        this.headDisplay = document.createElement('div');
        this.headDisplay.style.cssText = `text-align: right; color: #ff8888;`;
        this.headDisplay.innerHTML = `<div style="font-size: 0.8em;">HEADS</div><div style="font-size: 1.5em; font-weight: bold;">0/0</div>`;

        this.killDisplay = document.createElement('div');
        this.killDisplay.style.cssText = `text-align: right;`;
        this.killDisplay.innerHTML = `<div style="font-size: 0.8em;">KILLS</div><div style="font-size: 1.5em; font-weight: bold;">0</div>`;

        const pauseBtn = document.createElement('button');
        pauseBtn.innerHTML = '&#10074;&#10074;';
        pauseBtn.style.cssText = `
            background: transparent; border: 2px solid rgba(255,255,255,0.5);
            color: white; width: 40px; height: 40px; border-radius: 50%;
            cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 12px;
        `;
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
        this.indicatorContainer.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
        `;
        this.element.appendChild(this.indicatorContainer);
        this.indicators = [];

        parent.appendChild(this.element);
    }

    updateIndicators(offscreenHeads) {
        // Reuse or create arrow elements
        while (this.indicators.length < offscreenHeads.length) {
            const arrow = document.createElement('div');
            arrow.style.cssText = `
                position: absolute;
                width: 0; 
                height: 0; 
                border-left: 10px solid transparent;
                border-right: 10px solid transparent;
                border-bottom: 20px solid #ff4444;
                filter: drop-shadow(0 0 5px rgba(255, 0, 0, 0.5));
                pointer-events: none;
                z-index: 5;
            `;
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
        this.headDisplay.innerHTML = `<div style="font-size: 0.8em;">HEADS</div><div style="font-size: 1.5em; font-weight: bold;">${collected}/${required}</div>`;
        // Pulse effect if we have enough
        if (collected >= required && required > 0) {
            this.headDisplay.style.color = '#ffff00';
        } else {
            this.headDisplay.style.color = '#ff8888';
        }
    }
}