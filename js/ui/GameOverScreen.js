import { createButton, el } from './UIUtils.js';
import { img } from '../utils/AssetManager.js';

export class GameOverScreen {
    constructor(parent) {
        this.statsDisplay = el('div', { className: 'stats-display' });

        // Root element
        this.element = el('div', { id: 'game-over', className: 'game-over' });
        
        // Title
        this.element.appendChild(el('h1', { innerHTML: `<img src="${img('/img/icons/ui/skull_white.png')}" style="height: 1em; vertical-align: middle;"> GAME OVER` }));

        // Stats area
        this.element.appendChild(this.statsDisplay);

        // Restart button
        const restartBtn = createButton('RESTART', () => location.reload());
        restartBtn.innerHTML = `<img src="${img('/img/icons/ui/arrow_cycle_red.png')}" class="btn-icon"> RESTART`;
        restartBtn.style.padding = '15px 40px';
        this.element.appendChild(restartBtn);

        parent.appendChild(this.element);
    }

    show(stats) {
        this.element.style.display = 'flex';
        const displayedWaves = Math.max(0, (typeof stats.waves === 'number' ? stats.waves : 0) - 1);
        this.statsDisplay.innerHTML = `
            <div>Waves Survived: ${displayedWaves}</div>
            <div>Enemies Killed: ${stats.kills}</div>
        `;
    }

    hide() {
        this.element.style.display = 'none';
    }
}