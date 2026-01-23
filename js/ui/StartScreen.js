import { createButton } from './UIUtils.js';

export class StartScreen {
    constructor(parent, onNewGame, onContinue, gameManager) {
        this.element = document.createElement('div');
        this.element.id = 'start-screen';
        this.element.className = 'start-screen';

        const title = document.createElement('h1');
        title.textContent = 'Heads or Fails';
        title.className = 'main-title';

        const menuContainer = document.createElement('div');
        menuContainer.className = 'menu-container';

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