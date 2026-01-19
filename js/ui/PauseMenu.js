import { createButton } from './UIUtils.js';

export class PauseMenu {
    constructor(parent, gameManager, audioManager) {
        this.element = document.createElement('div');
        this.element.id = 'pause-menu';
        this.element.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.8);
            backdrop-filter: blur(5px);
            display: none;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            pointer-events: auto;
            color: white;
            z-index: 100;
        `;

        const title = document.createElement('h2');
        title.textContent = 'PAUSED';
        title.style.cssText = `
            font-size: 3em;
            margin-bottom: 40px;
            letter-spacing: 3px;
        `;

        const menuContainer = document.createElement('div');
        menuContainer.style.cssText = `
            display: flex;
            flex-direction: column;
            gap: 20px;
            width: 250px;
        `;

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