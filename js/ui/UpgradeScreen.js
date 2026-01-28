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
        // Main content area (no duplicate top bar)
        this.content = document.createElement('div');
        this.content.className = 'upgrade-content';

        // Upgrade cards area
        this.cardsArea = document.createElement('div');
        this.cardsArea.className = 'upgrade-cards-area';
        
        this.title = document.createElement('h2');
        this.title.className = 'upgrade-title';
        
        this.cardsContainer = document.createElement('div');
        this.cardsContainer.className = 'upgrade-grid';
        
        this.cardsArea.appendChild(this.title);
        this.cardsArea.appendChild(this.cardsContainer);

        // Preview/confirm panel
        this.previewPanel = document.createElement('div');
        this.previewPanel.className = 'upgrade-preview-panel';
        this.previewPanel.style.display = 'none';
        this.previewPanel.innerHTML = `
            <h3>Confirm Selection</h3>
            <div class="preview-content"></div>
            <div class="preview-actions">
                <button class="preview-confirm ui-btn">Confirm</button>
                <button class="preview-cancel ui-btn">Cancel</button>
            </div>
        `;
        
        this.content.appendChild(this.cardsArea);
        this.content.appendChild(this.previewPanel);

        // Bottom action
        this.skipBtn = document.createElement('button');
        this.skipBtn.className = 'ui-btn upgrade-skip-btn';
        this.skipBtn.onclick = () => this.onSkip?.();

        this.previewPanel.querySelector('.preview-confirm').onclick = () => this.confirmSelection();
        this.previewPanel.querySelector('.preview-cancel').onclick = () => this.cancelSelection();

        this.element.appendChild(this.content);
        this.element.appendChild(this.skipBtn);
    }

    show(upgrades, isBossWave, headsAvailable = 0, player = null, nextWave = 1) {
        this.element.style.display = 'flex';
        this.isBossWave = isBossWave;
        this.player = player;
        this.currentUpgrades = upgrades;
        this.headsAvailable = headsAvailable;
        
        this.title.textContent = isBossWave ? 'SHOP' : 'UPGRADE';

        // Skip button
        if (isBossWave) {
            this.skipBtn.style.display = 'block';
            this.skipBtn.textContent = 'Finish Shopping';
        } else {
            this.skipBtn.style.display = 'none';
        }

        this.renderCards(upgrades, headsAvailable);
        this.selectedUpgrade = null;
        this.previewPanel.style.display = 'none';
    }

    renderCards(upgrades, headsAvailable) {
        this.cardsContainer.innerHTML = '';
        
        upgrades.forEach(upgrade => {
            const canAfford = headsAvailable >= (upgrade.actualCost || 0);
            const cardClass = this.isBossWave ? 'shop-item' : 'upgrade-card';
            
            const card = document.createElement('button');
            card.classList.add(cardClass, upgrade.type);
            if (!canAfford && this.isBossWave) {
                card.classList.add('unaffordable');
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
            
            const costShouldShow = this.isBossWave || (upgrade.actualCost && upgrade.actualCost > 0);
            if (costShouldShow) {
                const cost = document.createElement('div');
                cost.className = 'upgrade-cost';
                const costText = upgrade.isUpgrade ? `Upgrade: ${upgrade.actualCost} MEAT` : `Cost: ${upgrade.actualCost} MEAT`;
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
            
            if (canAfford) {
                card.onclick = () => this.selectUpgrade(upgrade);
            }
            
            this.cardsContainer.appendChild(card);
        });
    }

    selectUpgrade(upgrade) {
        this.selectedUpgrade = upgrade;
        this.showPreview(upgrade);
    }

    showPreview(upgrade) {
        const previewContent = this.previewPanel.querySelector('.preview-content');
        const confirmBtn = this.previewPanel.querySelector('.preview-confirm');
        
        // Reset defaults
        confirmBtn.disabled = false;
        confirmBtn.style.opacity = '1';
        confirmBtn.textContent = 'Confirm';

        if (!this.player) return;

        // Notify external HUD for health preview
        if (upgrade.type === 'health') {
            const healAmount = Math.round(this.player.stats.maxHealth * upgrade.percent);
            
            // Disable if full health
            if (this.player.currentHealth >= this.player.stats.maxHealth) {
                confirmBtn.disabled = true;
                confirmBtn.style.opacity = '0.5';
                confirmBtn.textContent = 'Health Full';
            }

            previewContent.innerHTML = `
                <p>Restore <strong style="color: #33DD22">${healAmount} HP</strong></p>
            `;

            // Trigger health preview on HUD
            if (this.onHealthPreview) {
                this.onHealthPreview(upgrade.percent);
            }
        } else if (upgrade.type === 'stat') {
            // No preview changes needed for stat panel
            previewContent.innerHTML = `<p>Selecting <strong>${upgrade.name}</strong></p>`;
        } else if (upgrade.type === 'ability') {
            previewContent.innerHTML = `
                <p>Selecting <strong>${upgrade.name}</strong></p>
                <p>${upgrade.description}</p>
            `;
        }
        
        this.previewPanel.style.display = 'flex';
    }

    confirmSelection() {
        if (this.selectedUpgrade) {
            this.onUpgradeSelect?.(this.selectedUpgrade.id);
            
            // For shop, stay open; for upgrade, close happens in onUpgradeSelect handler
            if (this.isBossWave) {
                this.previewPanel.style.display = 'none';
                this.selectedUpgrade = null;
                // Refresh to update after purchase
                // (GameManager will call show again with updated data)
            }
        }
    }

    cancelSelection() {
        this.selectedUpgrade = null;
        this.previewPanel.style.display = 'none';

        // Hide health preview
        if (this.onHealthPreviewCancel) {
            this.onHealthPreviewCancel();
        }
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