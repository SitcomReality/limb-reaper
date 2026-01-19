export class UpgradeScreen {
    constructor(parent, onUpgradeSelect) {
        this.onUpgradeSelect = onUpgradeSelect;
        this.element = document.createElement('div');
        this.element.id = 'upgrade-screen';
        this.element.style.cssText = `
            position: absolute; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0, 0, 0, 0.95); display: none;
            flex-direction: column; align-items: center; justify-content: center; pointer-events: auto;
        `;

        this.title = document.createElement('h2');
        this.title.style.cssText = `color: white; font-size: 2em; margin-bottom: 40px;`;
        this.element.appendChild(this.title);

        this.container = document.createElement('div');
        this.container.style.cssText = `
            display: flex; gap: 20px; flex-wrap: wrap; justify-content: center; max-width: 900px;
        `;
        this.element.appendChild(this.container);
        parent.appendChild(this.element);
    }

    show(upgrades, isBossWave) {
        this.element.style.display = 'flex';
        this.title.textContent = isBossWave ? 'Choose an Ability!' : 'Choose an Upgrade';
        this.container.innerHTML = '';
        
        upgrades.forEach(upgrade => {
            const card = document.createElement('button');
            card.style.cssText = `
                background: ${upgrade.type === 'ability' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'white'};
                color: ${upgrade.type === 'ability' ? 'white' : 'black'};
                border: none; padding: 30px 20px; border-radius: 15px;
                cursor: pointer; transition: transform 0.2s, box-shadow 0.2s;
                min-width: 250px; max-width: 280px; pointer-events: auto;
                box-shadow: 0 4px 6px rgba(0,0,0,0.3); font-family: inherit;
            `;
            
            card.onmouseenter = () => {
                card.style.transform = 'translateY(-5px) scale(1.02)';
                card.style.boxShadow = '0 8px 15px rgba(0,0,0,0.4)';
            };
            card.onmouseleave = () => {
                card.style.transform = 'translateY(0) scale(1)';
                card.style.boxShadow = '0 4px 6px rgba(0,0,0,0.3)';
            };
            
            const name = document.createElement('div');
            name.textContent = upgrade.name;
            name.style.cssText = `font-size: 1.4em; font-weight: bold; margin-bottom: 15px;`;
            
            const rarity = document.createElement('div');
            rarity.textContent = upgrade.rarity.toUpperCase();
            rarity.style.cssText = `font-size: 0.7em; opacity: 0.7; margin-bottom: 10px; letter-spacing: 1px;`;
            
            const desc = document.createElement('div');
            desc.textContent = upgrade.description;
            desc.style.cssText = `font-size: 1em; line-height: 1.4; opacity: 0.9;`;
            
            card.appendChild(rarity);
            card.appendChild(name);
            card.appendChild(desc);
            card.onclick = () => this.onUpgradeSelect?.(upgrade.id);
            this.container.appendChild(card);
        });
    }

    hide() {
        this.element.style.display = 'none';
    }
}