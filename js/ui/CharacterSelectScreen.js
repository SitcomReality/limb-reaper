export class CharacterSelectScreen {
    constructor(parent, onSelect) {
        this.element = document.createElement('div');
        this.element.id = 'character-select';
        this.element.className = 'character-select';

        const title = document.createElement('h1');
        title.textContent = 'Choose Your Fighter';
        title.className = 'screen-title';
        this.element.appendChild(title);

        const buttonContainer = document.createElement('div');
        buttonContainer.className = 'char-grid';

        import { CHARACTER_TYPES } from '../player/CharacterConfigs.js';

        Object.keys(CHARACTER_TYPES).forEach(id => {
            const config = CHARACTER_TYPES[id];
            const button = document.createElement('button');
            button.className = 'char-card';
            button.style.setProperty('--accent', config.appearance.accentColor);
            
            const glow = document.createElement('div');
            glow.className = 'char-glow';
            
            const name = document.createElement('div');
            name.textContent = config.name;
            name.className = 'char-name';
            
            const desc = document.createElement('div');
            desc.textContent = config.description;
            desc.className = 'char-desc';
            
            button.appendChild(glow);
            button.appendChild(name);
            button.appendChild(desc);
            button.onclick = () => onSelect(id);
            
            buttonContainer.appendChild(button);
        });

        this.element.appendChild(buttonContainer);
        parent.appendChild(this.element);
    }

    show() {
        this.element.style.display = 'flex';
    }

    hide() {
        this.element.style.display = 'none';
    }
}