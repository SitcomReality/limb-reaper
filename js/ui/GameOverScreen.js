import { createButton } from './UIUtils.js';

export class GameOverScreen {
    constructor(parent) {
        this.element = document.createElement('div');
        this.element.id = 'game-over';
        this.element.className = 'game-over';

        const title = document.createElement('h1');
        title.innerHTML = '<img src="/img/icons/ui/skull_white.png" style="height: 1em; vertical-align: middle;"> GAME OVER';

        this.statsDisplay = document.createElement('div');
        this.statsDisplay.className = 'stats-display';

        const restartButton = createButton('RESTART', () => location.reload());
        restartButton.innerHTML = '<img src="/img/icons/ui/arrow_cycle_red.png" class="btn-icon"> RESTART';
        restartButton.style.padding = '15px 40px';

        this.element.appendChild(title);
        this.element.appendChild(this.statsDisplay);
        this.element.appendChild(restartButton);
        parent.appendChild(this.element);
    }

    show(stats) {
        this.element.style.display = 'flex';
        this.statsDisplay.innerHTML = `
            <div>Waves Survived: ${stats.waves}</div>
            <div>Enemies Killed: ${stats.kills}</div>
        `;
    }

    hide() {
        this.element.style.display = 'none';
    }
}