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

        const characters = [
            { id: 'slaughterer', name: 'Slaughterer', description: 'Brutal melee. Close-range dominance.' },
            { id: 'inferno_witch', name: 'Inferno Witch', description: 'Relentless fire magic. Burns everything.' },
            { id: 'frost_reaper', name: 'Frost Reaper', description: 'Freezing projectiles. Slows and shatters.' },
            { id: 'berserker', name: 'Berserker', description: 'Rage-fueled attacks. Risk and reward.' },
            { id: 'necromancer', name: 'Necromancer', description: 'Summons the dead. Overwhelming numbers.' }
        ];

        characters.forEach(char => {
            const button = document.createElement('button');
            button.className = 'char-card';
            
            const name = document.createElement('div');
            name.textContent = char.name;
            name.className = 'char-name';
            
            const desc = document.createElement('div');
            desc.textContent = char.description;
            desc.className = 'char-desc';
            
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