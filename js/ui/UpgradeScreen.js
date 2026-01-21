export class UpgradeScreen {
    constructor(parent, onUpgradeSelect) {
        this.onUpgradeSelect = onUpgradeSelect;
        this.element = document.createElement('div');
        this.element.id = 'upgrade-screen';
        this.element.className = 'upgrade-screen';

        this.title = document.createElement('h2');
        this.element.appendChild(this.title);

        this.container = document.createElement('div');
        this.container.className = 'upgrade-grid';
        this.element.appendChild(this.container);
        parent.appendChild(this.element);
    }

    show(upgrades, isBossWave) {
        this.element.style.display = 'flex';
        this.title.textContent = isBossWave ? 'Choose an Ability!' : 'Choose an Upgrade';
        this.container.innerHTML = '';
        
        upgrades.forEach(upgrade => {
            const card = document.createElement('button');
            card.classList.add('upgrade-card', upgrade.type);
            if (upgrade.rarity) {
                card.setAttribute('rarity', upgrade.rarity);
                if (upgrade.rarityColor) {
                    card.style.borderColor = upgrade.rarityColor;
                }
            }
            
            const name = document.createElement('div');
            name.textContent = upgrade.name;
            name.className = 'upgrade-name';
            
            const rarity = document.createElement('div');
            rarity.textContent = upgrade.rarity.toUpperCase();
            rarity.className = 'upgrade-rarity';
            
            const desc = document.createElement('div');
            desc.textContent = upgrade.description;
            desc.className = 'upgrade-desc';
            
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