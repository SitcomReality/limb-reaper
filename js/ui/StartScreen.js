import { createButton } from './UIUtils.js';

export class StartScreen {
    constructor(parent, onNewGame, onContinue, gameManager) {
        this.element = document.createElement('div');
        this.element.id = 'start-screen';
        this.element.className = 'start-screen';

        // Title: use image logo with accessible text fallback
        const title = document.createElement('div');
        title.className = 'main-title';

        const logoImg = document.createElement('img');
        logoImg.src = '/img/headsorfails.jpg';
        logoImg.alt = 'Heads or Fails';
        logoImg.style.maxWidth = '80%';
        logoImg.style.maxHeight = '180px';
        logoImg.style.objectFit = 'contain';
        logoImg.style.display = 'block';
        logoImg.style.margin = '0 auto 24px';
        logoImg.loading = 'eager';

        // Plain-text fallback in case image is loading or fails — visually hidden but available to assistive tech
        const fallback = document.createElement('div');
        fallback.textContent = 'Heads or Fails';
        fallback.style.fontSize = '2.6em';
        fallback.style.color = '#e74c3c';
        fallback.style.textShadow = '0 0 20px #c0392b';
        fallback.style.letterSpacing = '5px';
        fallback.style.textAlign = 'center';
        fallback.style.display = 'none'; // hidden by default, shown only if image errors

        // Show fallback if image fails to load
        logoImg.addEventListener('error', () => {
            logoImg.style.display = 'none';
            fallback.style.display = 'block';
        });

        // While the image is loading, keep the fallback hidden but present for screen readers
        fallback.setAttribute('aria-hidden', 'false');

        title.appendChild(logoImg);
        title.appendChild(fallback);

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