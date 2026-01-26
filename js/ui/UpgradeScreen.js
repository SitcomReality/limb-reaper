export class UpgradeScreen {
    constructor(parent, onUpgradeSelect, onSkip) {
        this.onUpgradeSelect = onUpgradeSelect;
        this.onSkip = onSkip;
        this.element = document.createElement('div');
        this.element.id = 'upgrade-screen';
        this.element.className = 'upgrade-screen';

        this.title = document.createElement('h2');
        this.element.appendChild(this.title);

        this.container = document.createElement('div');
        this.container.className = 'upgrade-grid';
        this.element.appendChild(this.container);

        this.skipBtn = document.createElement('button');
        this.skipBtn.className = 'ui-btn';
        this.skipBtn.style.cssText = 'margin-top: 40px; width: auto; padding: 10px 40px; opacity: 0.7;';
        this.skipBtn.onclick = () => this.onSkip?.();
        this.element.appendChild(this.skipBtn);

        parent.appendChild(this.element);
    }

    show(upgrades, isBossWave, headsAvailable = 0) {
        // For standard (non-boss) upgrade screens the player must pick an upgrade to close.
        // For boss/shop screens we present a "Finish shopping" button that closes the shop when pressed.
        this.element.style.display = 'flex';
        this.title.textContent = isBossWave ? `Shop - Heads: ${headsAvailable}` : `Upgrade - Heads: ${headsAvailable}`;
        this.container.innerHTML = '';

        // Configure the finish/skip button: only visible for boss/shop screens
        if (isBossWave) {
            this.skipBtn.style.display = 'block';
            this.skipBtn.textContent = 'Finish shopping';
            this.skipBtn.disabled = false; // always enabled so player can finish even if unaffordable
        } else {
            // Hide the button for regular upgrade screens so the only way to close is selecting an upgrade
            this.skipBtn.style.display = 'none';
        }
        
        upgrades.forEach(upgrade => {
            const canAfford = headsAvailable >= (upgrade.actualCost || 0);
            
            const card = document.createElement('button');
            card.classList.add('upgrade-card', upgrade.type);
            if (!canAfford && isBossWave) {
                // In shop context, mark unaffordable items but keep them visible; user can still finish shopping.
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
            
            // Display cost only when in shop (isBossWave) or when there's a non-zero cost.
            // This hides redundant "Cost: 0 heads" on normal upgrade screens.
            const costShouldShow = isBossWave || (upgrade.actualCost && upgrade.actualCost > 0);
            if (costShouldShow) {
                const cost = document.createElement('div');
                cost.className = 'upgrade-cost';
                const costText = upgrade.isUpgrade ? `Upgrade: ${upgrade.actualCost} heads` : `Cost: ${upgrade.actualCost} heads`;
                cost.textContent = costText;
                cost.style.cssText = 'font-weight: bold; margin: 8px 0; color: ' + (canAfford ? '#4CAF50' : '#ff4444');
                card.appendChild(cost);
            }
            
            const desc = document.createElement('div');
            desc.textContent = upgrade.description;
            desc.className = 'upgrade-desc';
            
            card.appendChild(rarity);
            card.appendChild(name);
            card.appendChild(desc);
            
            // Only allow clicking when affordable; for non-boss upgrades they should always be free (actualCost 0)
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