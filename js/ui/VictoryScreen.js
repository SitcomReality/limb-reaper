import { createButton, el } from './UIUtils.js';
import { img } from '../utils/AssetManager.js';

function formatTime(seconds) {
    const total = Math.max(0, Math.round(seconds || 0));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Victory screen for the end of a 9-wave night.
 */
export class VictoryScreen {
    constructor(parent) {
        this.statsDisplay = el('div', { className: 'stats-display' });

        this.element = el('div', { id: 'victory-screen', className: 'victory-screen' });

        this.element.appendChild(el('div', {
            className: 'victory-kicker',
            textContent: 'THE NIGHT HARVEST IS OVER'
        }));
        this.element.appendChild(el('h1', {
            className: 'victory-title',
            innerHTML: `<img src="${img('/img/icons/ui/crown.png')}" style="height: 0.9em; vertical-align: middle;"> THE LAST SHEAF FALLS`
        }));

        this.element.appendChild(this.statsDisplay);

        this.teethLine = el('div', { className: 'victory-teeth' });
        this.element.appendChild(this.teethLine);

        const restartBtn = createButton('BEGIN A NEW NIGHT', () => location.reload());
        restartBtn.innerHTML = `<img src="${img('/img/icons/ui/arrow_cycle_green.png')}" class="btn-icon"> BEGIN A NEW NIGHT`;
        restartBtn.classList.add('victory-restart');
        this.element.appendChild(restartBtn);

        parent.appendChild(this.element);
    }

    show(summary = {}) {
        this.element.style.display = 'flex';

        const time = formatTime(summary.timeElapsed);
        this.statsDisplay.innerHTML = `
            <div><span>Waves cleared</span><b>${summary.wavesCleared || 0} / ${summary.totalWaves || 9}</b></div>
            <div><span>Enemies killed</span><b>${summary.kills || 0}</b></div>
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

export { formatTime };
