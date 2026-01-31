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
        logoImg.src = '/img/limbreaper.jpg';
        logoImg.alt = 'Limb Reaper';
        // Allow the logo to dominate the top of the screen: wide but capped for very large displays
        logoImg.style.width = 'min(92vw, 1200px)';
        logoImg.style.maxHeight = '500px';
        logoImg.style.objectFit = 'contain';
        logoImg.style.display = 'block';
        logoImg.style.margin = '0 auto 24px';
        logoImg.loading = 'eager';

        // Plain-text fallback in case image is loading or fails — visually hidden but available to assistive tech
        const fallback = document.createElement('div');
        fallback.textContent = 'Limb Reaper';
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
        
        this.resetBtn = createButton('CLEAR SAVE', () => {
             if(confirm("Delete save data?")) {
                 gameManager.saveManager.deleteSave();
                 location.reload();
             }
        });
        this.resetBtn.style.fontSize = '0.8em';
        this.resetBtn.style.opacity = '0.7';
        // Initially hide; visibility controlled by .show()
        this.resetBtn.style.display = 'none';

        menuContainer.appendChild(this.continueBtn);
        menuContainer.appendChild(newGameBtn);
        menuContainer.appendChild(this.resetBtn);
        
        this.element.appendChild(title);
        this.element.appendChild(menuContainer);
        parent.appendChild(this.element);
    }

    show(hasSave) {
        this.element.style.display = 'flex';
        this.continueBtn.style.display = hasSave ? 'block' : 'none';
        // Show clear save only if save exists
        this.resetBtn.style.display = hasSave ? 'block' : 'none';
    }

    hide() {
        this.element.style.display = 'none';
    }
}