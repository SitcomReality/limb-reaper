import { createButton } from './UIUtils.js';

export class WaveReadyScreen {
    constructor(parent, onStartWave) {
        this.element = document.createElement('div');
        this.element.id = 'wave-ready-screen';
        this.element.className = 'wave-ready-screen';
        this.element.style.display = 'none';

        this.title = document.createElement('h2');
        this.title.className = 'screen-title';
        
        this.statsSummary = document.createElement('div');
        this.statsSummary.className = 'stats-summary';
        this.statsSummary.style.cssText = 'margin-bottom: 40px; color: #aaa; text-align: center; font-family: monospace; line-height: 1.6;';

        const startBtn = createButton('START NEXT WAVE', onStartWave);
        startBtn.style.padding = '20px 60px';
        startBtn.style.fontSize = '1.5em';

        this.element.appendChild(this.title);
        this.element.appendChild(this.statsSummary);
        this.element.appendChild(startBtn);
        parent.appendChild(this.element);
    }

    show(waveNumber, player) {
        this.element.style.display = 'flex';
        this.title.textContent = `PREPARE FOR WAVE ${waveNumber + 1}`;
        
        if (player) {
            this.statsSummary.innerHTML = `
                <div>HEALTH: ${Math.floor(player.currentHealth)} / ${Math.floor(player.stats.maxHealth)}</div>
                <div>DAMAGE: ${(player.stats.damageMult * 100).toFixed(0)}%</div>
                <div>WEAPONS: ${player.weapons.length}</div>
            `;
        }
    }

    hide() {
        this.element.style.display = 'none';
    }
}