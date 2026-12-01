import { createButton, el } from './UIUtils.js';
import { img } from '../utils/AssetManager.js';
import { formatTime } from './VictoryScreen.js';

export class GameOverScreen {
    constructor(parent) {
        this.statsDisplay = el('div', { className: 'stats-display' });

        // Root element
        this.element = el('div', { id: 'game-over', className: 'game-over' });
        
        // Title
        this.element.appendChild(el('h1', { innerHTML: `<img src="${img('/img/icons/ui/skull_white.png')}" style="height: 1em; vertical-align: middle;"> THE HARVEST ENDS` }));

        this.subtitle = el('div', { className: 'game-over-subtitle', textContent: 'The field keeps what it takes.' });
        this.element.appendChild(this.subtitle);

        // Stats area
        this.element.appendChild(this.statsDisplay);

        this.teethLine = el('div', { className: 'victory-teeth' });
        this.element.appendChild(this.teethLine);

        // Restart button
        const restartBtn = createButton('NEW RUN', () => location.reload());
        restartBtn.innerHTML = `<img src="${img('/img/icons/ui/arrow_cycle_red.png')}" class="btn-icon"> NEW RUN`;
        restartBtn.style.padding = '15px 40px';
        this.element.appendChild(restartBtn);

        parent.appendChild(this.element);
    }

    show(summary = {}) {
        this.element.style.display = 'flex';
        const waves = Math.max(0, summary.wavesCleared ?? ((summary.waves || 0) - 1));
        const kills = summary.kills ?? 0;
        const time = formatTime(summary.timeElapsed || 0);

        this.statsDisplay.innerHTML = `
            <div><span>Waves survived</span><b>${waves} / ${summary.totalWaves || 9}</b></div>
            <div><span>Enemies killed</span><b>${kills}</b></div>
            <div><span>Bosses felled</span><b>${summary.bossesKilled || 0}</b></div>
            <div><span>Meat harvested</span><b>${summary.meatCollected || 0}</b></div>
            <div><span>Bone dust</span><b>${summary.dustEarned || 0}</b></div>
            <div><span>Heads taken</span><b>${summary.heads || 0}</b></div>
            <div><span>Limbs collected</span><b>${summary.limbs || 0}</b></div>
            <div><span>Night length</span><b>${time}</b></div>
        `;

        this.teethLine.innerHTML = `<img src="${img('/img/icons/ui/skull_cream.png')}" class="hud-icon-sm"> +${summary.teethEarned || 0} TEETH CARRIED INTO THE OSSUARY`;
    }

    hide() {
        this.element.style.display = 'none';
    }
}
