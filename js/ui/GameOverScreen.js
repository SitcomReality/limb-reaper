import { createButton } from './UIUtils.js';

export class GameOverScreen {
    constructor(parent) {
        this.element = document.createElement('div');
        this.element.id = 'game-over';
        this.element.style.cssText = `
            position: absolute; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0, 0, 0, 0.9); display: none;
            flex-direction: column; align-items: center; justify-content: center;
            pointer-events: auto; color: white;
        `;

        const title = document.createElement('h1');
        title.textContent = 'GAME OVER';
        title.style.cssText = `font-size: 3em; margin-bottom: 20px; color: #ff4444;`;

        this.statsDisplay = document.createElement('div');
        this.statsDisplay.style.cssText = `font-size: 1.2em; margin-bottom: 40px; text-align: center;`;

        const restartButton = createButton('RESTART', () => location.reload());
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