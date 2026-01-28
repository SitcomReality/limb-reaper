import { StatPanel } from './StatPanel.js';
import { WeaponPanel } from './WeaponPanel.js';

export class UpgradeScreen {
    constructor(parent, onUpgradeSelect, onSkip) {
        this.onUpgradeSelect = onUpgradeSelect;
        this.onSkip = onSkip;
        this.selectedUpgrade = null;
        this.isBossWave = false;

        this.element = document.createElement('div');
        this.element.id = 'upgrade-screen';
        this.element.className = 'upgrade-screen';

        this.createLayout();
        parent.appendChild(this.element);
    }

    createLayout() {
        // Header
        this.header = document.createElement('div');
        this.header.className = 'upgrade-header';
        this.title = document.createElement('h2');
        this.title.className = 'upgrade-title';
        this.header.appendChild(this.title);

        // Scrollable content
        this.content = document.createElement('div');
        this.content.className = 'upgrade-content';
        
        this.cardsContainer = document.createElement('div');
        this.cardsContainer.className = 'upgrade-grid';
        this.content.appendChild(this.cardsContainer);

        // Fixed Actions Bar
        this.actionsBar = document.createElement('div');
        this.actionsBar.className = 'upgrade-actions';
        
        this.confirmBtn = document.createElement('button');
        this.confirmBtn.className = 'ui-btn upgrade-confirm-btn';
        this.confirmBtn.onclick = () => this.confirmSelection();
        this.confirmBtn.disabled = true;
        this.confirmBtn.style.opacity = '0.5';

        this.skipBtn = document.createElement('button');
        this.skipBtn.className = 'ui-btn upgrade-skip-btn';
        this.skipBtn.onclick = () => this.onSkip?.();
        this.skipBtn.textContent = 'Finish Shopping';

        this.actionsBar.appendChild(this.confirmBtn);
        this.actionsBar.appendChild(this.skipBtn);

        this.element.appendChild(this.header);
        this.element.appendChild(this.content);
        this.element.appendChild(this.actionsBar);
    }

    show(upgrades, isBossWave, headsAvailable = 0, player = null, nextWave = 1) {
        this.element.style.display = 'flex';
        this.isBossWave = isBossWave;
        this.player = player;
        this.currentUpgrades = upgrades;
        this.headsAvailable = headsAvailable;
        this.selectedUpgrade = null;
        
        this.title.textContent = isBossWave ? 'SHOP' : 'UPGRADE';

        this.confirmBtn.textContent = isBossWave ? 'PURCHASE' : 'CONFIRM';
        this.confirmBtn.disabled = true;
        this.confirmBtn.style.opacity = '0.5';

        // Skip button logic
        if (isBossWave) {
            this.skipBtn.style.display = 'block';
        } else {
            this.skipBtn.style.display = 'none';
        }

        this.renderCards(upgrades, headsAvailable);
        
        // Reset Previews
        this.onHealthPreviewCancel?.();
        this.onStatPreview?.(null);
    }

    renderCards(upgrades, headsAvailable) {
        // Ensure we compare numeric meat values only
        const meatAvailable = Number(headsAvailable) || 0;

        this.cardsContainer.innerHTML = '';
        
        upgrades.forEach((upgrade, index) => {
            const price = (typeof upgrade.actualCost === 'number') ? upgrade.actualCost : (Number(upgrade.actualCost) || 0);
            const canAfford = meatAvailable >= price;
            const cardClass = this.isBossWave ? 'shop-item' : 'upgrade-card';
            
            const card = document.createElement('button');
            card.classList.add(cardClass, upgrade.type);
            card.dataset.id = upgrade.id;
            
            // In shop (boss purchases) show unaffordable styling; otherwise keep cards interactive for free stat upgrades
            if (!canAfford && this.isBossWave) {
                card.classList.add('unaffordable');
                card.disabled = true;
                card.setAttribute('aria-disabled', 'true');
            } else {
                card.disabled = false;
                card.removeAttribute('aria-disabled');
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
            
            // Display cost in MEAT where applicable
            const costShouldShow = this.isBossWave || (price > 0);
            if (costShouldShow) {
                const cost = document.createElement('div');
                cost.className = 'upgrade-cost';
                const costText = upgrade.isUpgrade ? `Upgrade: ${price} MEAT` : `Cost: ${price} MEAT`;
                cost.textContent = costText;
                cost.style.cssText = 'font-weight: bold; margin: 8px 0; color: ' + (canAfford ? '#4CAF50' : '#ff4444');
                card.appendChild(cost);
            }
            
            const desc = document.createElement('div');
            desc.textContent = upgrade.description;
            desc.className = 'upgrade-desc';
            
            card.appendChild(rarity);
            card.appendChild(desc);
            
            // Only attach selection handler if affordable (or free stat upgrade)
            if (canAfford || !this.isBossWave) {
                card.onclick = () => this.selectUpgrade(upgrade, card);
            } else {
                card.onclick = null;
            }
            
            this.cardsContainer.appendChild(card);
        });
    }

    selectUpgrade(upgrade, cardElement) {
        this.selectedUpgrade = upgrade;
        
        // Visual selection
        const allCards = this.cardsContainer.querySelectorAll('button');
        allCards.forEach(c => c.classList.remove('selected'));
        cardElement.classList.add('selected');

        // Reset all previews first
        this.onHealthPreviewCancel?.();
        this.onStatPreview?.(null);

        // Update Button State
        this.confirmBtn.disabled = false;
        this.confirmBtn.style.opacity = '1';
        this.confirmBtn.textContent = this.isBossWave ? 'PURCHASE' : 'CONFIRM';

        // Triggers for specific types
        if (upgrade.type === 'health') {
            if (this.player && this.player.currentHealth >= this.player.stats.maxHealth) {
                this.confirmBtn.disabled = true;
                this.confirmBtn.style.opacity = '0.5';
                this.confirmBtn.textContent = 'Health Full';
            }
            this.onHealthPreview?.(upgrade.percent);
        } 
        else if (upgrade.type === 'stat' && upgrade.statKey && upgrade.amount) {
            this.onStatPreview?.({ [upgrade.statKey]: upgrade.amount });
        }
    }

    confirmSelection() {
        if (this.selectedUpgrade) {
            this.onUpgradeSelect?.(this.selectedUpgrade.id);
            this.selectedUpgrade = null;
        }
    }

    cancelSelection() {
        // Not used in new flow
    }

    getStatDefinition(key) {
        const defs = {
            maxHealth: { baseIncr: 10 },
            damageMult: { baseIncr: 0.05 },
            moveSpeed: { baseIncr: 0.1 },
            attackSpeed: { baseIncr: 0.05 },
            dodge: { baseIncr: 0.02 },
            range: { baseIncr: 0.05 },
            critChance: { baseIncr: 0.02 },
            critDamage: { baseIncr: 0.1 },
            aoeRadius: { baseIncr: 0.05 },
            aoeDamage: { baseIncr: 0.05 },
            dotDamage: { baseIncr: 0.1 },
            dotDuration: { baseIncr: 0.15 },
            vampirism: { baseIncr: 0.005 },
            knockback: { baseIncr: 0.1 },
            luck: { baseIncr: 0.05 },
            pickupRadius: { baseIncr: 0.5 }
        };
        return defs[key];
    }

    getRarityData(rarity) {
        const rarities = {
            common: { multiplier: 1.0 },
            uncommon: { multiplier: 1.5 },
            rare: { multiplier: 2.0 },
            epic: { multiplier: 2.5 },
            legendary: { multiplier: 3.0 }
        };
        return rarities[rarity] || rarities.common;
    }

    hide() {
        this.element.style.display = 'none';
    }
}