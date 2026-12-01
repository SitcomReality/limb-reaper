import { createButton, el } from './UIUtils.js';
import { img } from '../utils/AssetManager.js';

export class StartScreen {
    constructor(parent, onNewGame, onContinue, gameManager, onOssuary = null) {
        this.element = document.createElement('div');
        this.element.id = 'start-screen';
        this.element.className = 'start-screen';

        // Title: use image logo with accessible text fallback
        const logoImg = el('img', {
            src: img('/img/limbreaper.jpg'),
            alt: 'Limb Reaper',
            loading: 'eager',
            style: {
                width: 'min(92vw, 1200px)',
                maxHeight: '500px',
                objectFit: 'contain',
                display: 'block',
                margin: '0 auto 24px'
            }
        });

        const fallback = el('div', {
            textContent: 'Limb Reaper',
            style: {
                fontSize: '2.6em', color: '#e74c3c', textShadow: '0 0 20px #c0392b',
                letterSpacing: '5px', textAlign: 'center', display: 'none'
            }
        });

        logoImg.addEventListener('error', () => {
            logoImg.style.display = 'none';
            fallback.style.display = 'block';
        });

        const title = el('div', { className: 'main-title' }, [logoImg, fallback]);
        const menuContainer = el('div', { className: 'menu-container' });

        this.continueBtn = createButton('CONTINUE', onContinue);
        this.continueBtn.style.display = 'none'; 
        
        const newGameBtn = createButton('NEW GAME', onNewGame);

        const ossuaryBtn = createButton('THE OSSUARY', () => onOssuary?.());
        ossuaryBtn.classList.add('ossuary-btn');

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

        this.teethLine = el('div', { className: 'start-teeth' });

        menuContainer.appendChild(this.continueBtn);
        menuContainer.appendChild(newGameBtn);
        menuContainer.appendChild(ossuaryBtn);
        menuContainer.appendChild(this.teethLine);
        menuContainer.appendChild(this.resetBtn);
        
        this.element.appendChild(title);
        this.element.appendChild(menuContainer);
        parent.appendChild(this.element);
        this.gameManager = gameManager;
    }

    show(hasSave) {
        this.element.style.display = 'flex';
        this.continueBtn.style.display = hasSave ? 'block' : 'none';
        // Show clear save only if save exists
        this.resetBtn.style.display = hasSave ? 'block' : 'none';
        const teeth = this.gameManager?.meta?.teeth || 0;
        this.teethLine.innerHTML = `<img src="${img('/img/icons/ui/skull_cream.png')}" class="hud-icon-sm"> ${teeth} GOLD TEETH`;
    }

    hide() {
        this.element.style.display = 'none';
    }
}