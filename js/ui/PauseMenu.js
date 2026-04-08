import { createButton } from './UIUtils.js';
import { img } from '../utils/AssetManager.js';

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
        resumeBtn.innerHTML = `<img src="${img('/img/icons/ui/arrow_up_green.png')}" class="btn-icon" style="transform: rotate(90deg)"> RESUME`;
        
        const volumeBtn = createButton('MUTE AUDIO', (e) => {
            const isMuted = audioManager.toggleMute();
            this.updateVolumeButton(e.target, isMuted);
        });
        this.updateVolumeButton(volumeBtn, audioManager.muted);

        const quitBtn = createButton('QUIT TO TITLE', () => {
             gameManager.saveGame(window.playerRef); 
             location.reload();
        });
        quitBtn.innerHTML = `<img src="${img('/img/icons/ui/x_red.png')}" class="btn-icon"> QUIT`;

        menuContainer.appendChild(resumeBtn);
        menuContainer.appendChild(volumeBtn);
        menuContainer.appendChild(quitBtn);

        this.element.appendChild(title);
        this.element.appendChild(menuContainer);
        parent.appendChild(this.element);
    }

    updateVolumeButton(btn, isMuted) {
        btn.innerHTML = `<img src="${img(`/img/icons/ui/music_${isMuted ? 'off' : 'on'}.png`)}" class="btn-icon"> ${isMuted ? 'UNMUTE' : 'MUTE'}`;
    }

    show() {
        this.element.style.display = 'flex';
    }

    hide() {
        this.element.style.display = 'none';
    }
}