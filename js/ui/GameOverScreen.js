import { createButton, el } from './UIUtils.js';

export class GameOverScreen {
    constructor(parent) {
        this.statsDisplay = el('div', { className: 'stats-display' });

        this.element = el('div', { id: 'game-over', className: 'game-over' }, [
            el('h1', { 
                innerHTML: '<img src="/img/icons/ui/skull_white.png" style="height: 1em; vertical-align: middle;"> GAME OVER' 
            }),
            this.statsDisplay,
            createButton('', () => location.reload()).then(btn => {
                btn.innerHTML = '<img src="/img/icons/ui/arrow_cycle_red.png" class="btn-icon"> RESTART';
                btn.style.padding = '15px 40px';
                return btn;
            })
        ]);
        
        // Use declarative construction where possible, fixing the button then-chain quirk for simple el call
        this.element.innerHTML = '';
        this.element.appendChild(el('h1', { innerHTML: '<img src="/img/icons/ui/skull_white.png" style="height: 1em; vertical-align: middle;"> GAME OVER' }));
        this.element.appendChild(this.statsDisplay);
        
        const restartBtn = createButton('RESTART', () => location.reload());
        restartBtn.innerHTML = '<img src="/img/icons/ui/arrow_cycle_red.png" class="btn-icon"> RESTART';
        restartBtn.style.padding = '15px 40px';
        this.element.appendChild(restartBtn);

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