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

    show(upgrades, isBossWave, headsAvailable = 0) {
        this.element.style.display = 'flex';
        this.title.textContent = isBossWave ? `Shop - Heads: ${headsAvailable}` : `Upgrade - Heads: ${headsAvailable}`;
        this.container.innerHTML = '';
        
        upgrades.forEach(upgrade => {
            const canAfford = headsAvailable >= upgrade.actualCost;
            
            const card = document.createElement('button');
            card.classList.add('upgrade-card', upgrade.type);
            if (!canAfford) {
                card.classList.add('unaffordable');
                card.disabled = true;
            }
            
            if (upgrade.rarity) {
                card.setAttribute('rarity', upgrade.rarity);
                if (upgrade.rarityColor) {
                    card.style.borderColor = upgrade.rarityColor;
                }
            }
            
            const rarity = document.createElement('div');
            rarity.textContent = upgrade.rarity ? upgrade.rarity.toUpperCase() : '';
            rarity.className = 'upgrade-rarity';
            
            const name = document.createElement('div');
            name.textContent = upgrade.name;
            name.className = 'upgrade-name';
            
            const cost = document.createElement('div');
            cost.className = 'upgrade-cost';
            const costText = upgrade.isUpgrade ? `Upgrade: ${upgrade.actualCost} heads` : `Cost: ${upgrade.actualCost} heads`;
            cost.textContent = costText;
            cost.style.cssText = 'font-weight: bold; margin: 8px 0; color: ' + (canAfford ? '#4CAF50' : '#ff4444');
            
            const desc = document.createElement('div');
            desc.textContent = upgrade.description;
            desc.className = 'upgrade-desc';
            
            card.appendChild(rarity);
            card.appendChild(name);
            card.appendChild(cost);
            card.appendChild(desc);
            
            if (canAfford) {
                card.onclick = () => this.onUpgradeSelect?.(upgrade.id);
            }
            
            this.container.appendChild(card);
        });
    }

    hide() {
        this.element.style.display = 'none';
    }
}