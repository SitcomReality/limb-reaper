import { WEAPON_UPGRADES } from '../upgrades/UpgradeData.js';
import { createButton } from './UIUtils.js';

export class WeaponSelectScreen {
    constructor(parent, onSelect) {
        this.element = document.createElement('div');
        this.element.id = 'weapon-select';
        this.element.className = 'character-select';

        const title = document.createElement('h1');
        title.textContent = 'Choose Your Weapon';
        title.className = 'screen-title';
        this.element.appendChild(title);

        const desc = document.createElement('p');
        desc.textContent = 'Select a weapon to forge and upgrade throughout your run';
        desc.style.cssText = 'color: #aaa; text-align: center; margin-bottom: 30px; font-size: 1.1em;';
        this.element.appendChild(desc);

        const scrollContainer = document.createElement('div');
        scrollContainer.className = 'char-scroll-container';

        const buttonContainer = document.createElement('div');
        buttonContainer.className = 'char-grid';

        // Starter weapons selection
        const starters = ['death_quake', 'fireball', 'ice_shard', 'soul_bolt', 'whirlwind', 'spinning_blades'];
        
        starters.forEach(id => {
            const config = WEAPON_UPGRADES[id];
            const button = document.createElement('button');
            button.className = 'char-card';
            button.style.setProperty('--accent', '#FF8800');
            
            const glow = document.createElement('div');
            glow.className = 'char-glow';
            
            const name = document.createElement('div');
            name.textContent = config.name;
            name.className = 'char-name';
            
            const shortDesc = document.createElement('div');
            shortDesc.textContent = config.description;
            shortDesc.className = 'char-short-desc';

            button.appendChild(glow);
            button.appendChild(name);
            button.appendChild(shortDesc);
            button.onclick = () => onSelect(id);
            
            buttonContainer.appendChild(button);
        });

        scrollContainer.appendChild(buttonContainer);
        this.element.appendChild(scrollContainer);
        parent.appendChild(this.element);
    }

    show() {
        this.element.style.display = 'flex';
    }

    hide() {
        this.element.style.display = 'none';
    }
}