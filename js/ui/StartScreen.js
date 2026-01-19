import { createButton } from './UIUtils.js';

export class StartScreen {
    constructor(parent, onNewGame, onContinue, gameManager) {
        this.element = document.createElement('div');
        this.element.id = 'start-screen';
        this.element.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(10, 10, 15, 0.95);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            pointer-events: auto;
            color: white;
        `;

        const title = document.createElement('h1');
        title.textContent = 'LIMB REAPER';
        title.style.cssText = `
            font-size: 4em;
            margin-bottom: 60px;
            color: #e74c3c;
            text-shadow: 0 0 20px #c0392b;
            letter-spacing: 5px;
            text-align: center;
        `;

        const menuContainer = document.createElement('div');
        menuContainer.style.cssText = `
            display: flex;
            flex-direction: column;
            gap: 20px;
            width: 250px;
        `;

        this.continueBtn = createButton('CONTINUE', onContinue);
        this.continueBtn.style.display = 'none'; 
        
        const newGameBtn = createButton('NEW GAME', onNewGame);
        
        const resetBtn = createButton('CLEAR SAVE', () => {
             if(confirm("Delete save data?")) {
                 gameManager.saveManager.deleteSave();
                 location.reload();
             }
        });
        resetBtn.style.fontSize = '0.8em';
        resetBtn.style.opacity = '0.7';

        menuContainer.appendChild(this.continueBtn);
        menuContainer.appendChild(newGameBtn);
        menuContainer.appendChild(resetBtn);
        
        this.element.appendChild(title);
        this.element.appendChild(menuContainer);
        parent.appendChild(this.element);
    }

    show(hasSave) {
        this.element.style.display = 'flex';
        this.continueBtn.style.display = hasSave ? 'block' : 'none';
    }

    hide() {
        this.element.style.display = 'none';
    }
}