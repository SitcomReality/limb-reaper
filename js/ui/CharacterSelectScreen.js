export class CharacterSelectScreen {
    constructor(parent, onSelect) {
        this.element = document.createElement('div');
        this.element.id = 'character-select';
        this.element.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.9);
            display: none;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            pointer-events: auto;
        `;

        const title = document.createElement('h1');
        title.textContent = 'Choose Your Fighter';
        title.style.cssText = `
            color: white;
            font-size: 2.5em;
            margin-bottom: 40px;
            text-align: center;
        `;
        this.element.appendChild(title);

        const buttonContainer = document.createElement('div');
        buttonContainer.style.cssText = `
            display: flex;
            gap: 30px;
            flex-wrap: wrap;
            justify-content: center;
            max-width: 600px;
        `;

        const characters = [
            { id: 'brawler', name: 'Brawler', description: 'High damage, slow attacks, single target' },
            { id: 'pyromancer', name: 'Pyromancer', description: 'Fast attacks, AoE and DoT focused' }
        ];

        characters.forEach(char => {
            const button = document.createElement('button');
            button.style.cssText = `
                background: white;
                border: none;
                padding: 30px;
                border-radius: 10px;
                cursor: pointer;
                transition: transform 0.2s;
                min-width: 200px;
                pointer-events: auto;
                font-family: inherit;
            `;
            button.onmouseenter = () => button.style.transform = 'scale(1.05)';
            button.onmouseleave = () => button.style.transform = 'scale(1)';
            
            const name = document.createElement('div');
            name.textContent = char.name;
            name.style.cssText = `
                font-size: 1.5em;
                font-weight: bold;
                margin-bottom: 10px;
            `;
            
            const desc = document.createElement('div');
            desc.textContent = char.description;
            desc.style.cssText = `
                font-size: 0.9em;
                color: #666;
            `;
            
            button.appendChild(name);
            button.appendChild(desc);
            button.onclick = () => onSelect(char.id);
            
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