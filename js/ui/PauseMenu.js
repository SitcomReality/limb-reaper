import { createButton } from './UIUtils.js';

export class PauseMenu {
    constructor(parent, gameManager, audioManager) {
        this.element = document.createElement('div');
        this.element.id = 'pause-menu';
        this.element.className = 'pause-menu';

        const title = document.createElement('h2');
        title.textContent = 'PAUSED';

        const menuContainer = document.createElement('div');
        menuContainer.className = 'menu-container';

        const resumeBtn = createButton('RESUME', () => gameManager.resumeGame());
        
        const volumeBtn = createButton('MUTE AUDIO', (e) => {
            const isMuted = audioManager.toggleMute();
            e.target.textContent = isMuted ? 'UNMUTE AUDIO' : 'MUTE AUDIO';
        });

        const quitBtn = createButton('QUIT TO TITLE', () => {
             gameManager.saveGame(window.playerRef); 
             location.reload();
        });

        menuContainer.appendChild(resumeBtn);
        menuContainer.appendChild(volumeBtn);
        menuContainer.appendChild(quitBtn);

        this.element.appendChild(title);
        this.element.appendChild(menuContainer);
        parent.appendChild(this.element);
    }

    show() {
        this.element.style.display = 'flex';
    }

    hide() {
        this.element.style.display = 'none';
    }
}