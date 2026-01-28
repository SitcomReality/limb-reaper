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
        // Top bar with health and currency
        this.topBar = document.createElement('div');
        this.topBar.className = 'upgrade-top-bar';
        
        this.healthContainer = document.createElement('div');
        this.healthContainer.className = 'upgrade-health';
        this.healthContainer.innerHTML = `
            <div class="health-label">HEALTH</div>
            <div class="health-bar-bg">
                <div class="health-bar"></div>
                <div class="health-bar-preview"></div>
            </div>
        `;
        
        this.currencyDisplay = document.createElement('div');
        this.currencyDisplay.className = 'upgrade-currency';
        this.currencyDisplay.innerHTML = `<div class="currency-label">HEADS</div><div class="currency-value">0</div>`;
        
        this.waveInfo = document.createElement('div');
        this.waveInfo.className = 'upgrade-wave-info';
        
        this.topBar.appendChild(this.healthContainer);
        this.topBar.appendChild(this.waveInfo);
        this.topBar.appendChild(this.currencyDisplay);

        // Main content area
        this.content = document.createElement('div');
        this.content.className = 'upgrade-content';

        // Left sidebar: Stats and Weapons
        this.sidebar = document.createElement('div');
        this.sidebar.className = 'upgrade-sidebar';
        
        this.statPanel = new StatPanel();
        this.weaponPanel = new WeaponPanel();
        
        this.sidebar.appendChild(this.statPanel.element);
        this.sidebar.appendChild(this.weaponPanel.element);

        // Center: Upgrade cards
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
        
        this.content.appendChild(this.sidebar);
        this.content.appendChild(this.cardsArea);
        this.content.appendChild(this.previewPanel);

        // Bottom action
        this.skipBtn = document.createElement('button');
        this.skipBtn.className = 'ui-btn upgrade-skip-btn';
        this.skipBtn.onclick = () => this.onSkip?.();

        this.element.appendChild(this.topBar);
        this.element.appendChild(this.content);
        this.element.appendChild(this.skipBtn);

        // Attach preview handlers
        this.previewPanel.querySelector('.preview-confirm').onclick = () => this.confirmSelection();
        this.previewPanel.querySelector('.preview-cancel').onclick = () => this.cancelSelection();
    }

    show(upgrades, isBossWave, headsAvailable = 0, player = null, nextWave = 1) {
        this.element.style.display = 'flex';
        this.isBossWave = isBossWave;
        this.player = player;
        this.currentUpgrades = upgrades;
        
        this.title.textContent = isBossWave ? 'SHOP' : 'UPGRADE';
        
        // Update top bar
        const isBoss = (nextWave % 3 === 0);
        this.waveInfo.innerHTML = `
            <div class="wave-label">NEXT WAVE</div>
            <div class="wave-number">${nextWave}${isBoss ? ' <span class="boss-label">BOSS</span>' : ''}</div>
        `;
        
        this.currencyDisplay.querySelector('.currency-value').textContent = headsAvailable;
        
        if (player) {
            const healthPercent = (player.currentHealth / player.stats.maxHealth) * 100;
            const healthBar = this.healthContainer.querySelector('.health-bar');
            healthBar.style.width = `${healthPercent}%`;
            
            this.statPanel.update(player);
            this.weaponPanel.update(player.weapons, player);
        }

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
        const previewBar = this.healthContainer.querySelector('.health-bar-preview');
        
        // Reset defaults
        confirmBtn.disabled = false;
        confirmBtn.style.opacity = '1';
        confirmBtn.textContent = 'Confirm';
        if (previewBar) previewBar.style.display = 'none';

        if (!this.player) return;
        
        if (upgrade.type === 'stat') {
            // Calculate stat changes
            const changes = {};
            if (upgrade.statKey) {
                const def = this.getStatDefinition(upgrade.statKey);
                if (def) {
                    const rarity = upgrade.rarity || 'common';
                    const rarityData = this.getRarityData(rarity);
                    changes[upgrade.statKey] = def.baseIncr * rarityData.multiplier;
                }
            }
            
            this.statPanel.update(this.player, changes);
            previewContent.innerHTML = `<p>Selecting <strong>${upgrade.name}</strong></p>`;
        } else if (upgrade.type === 'ability') {
            previewContent.innerHTML = `
                <p>Selecting <strong>${upgrade.name}</strong></p>
                <p>${upgrade.description}</p>
            `;
        } else if (upgrade.type === 'health') {
            const healAmount = Math.round(this.player.stats.maxHealth * upgrade.percent);
            
            // Visual highlight for health restore
            if (previewBar) {
                const currentPercent = (this.player.currentHealth / this.player.stats.maxHealth) * 100;
                const healPercent = upgrade.percent * 100;
                const cappedHealPercent = Math.min(healPercent, 100 - currentPercent);
                
                previewBar.style.left = `${currentPercent}%`;
                previewBar.style.width = `${cappedHealPercent}%`;
                previewBar.style.display = 'block';
            }

            // Disable if full health
            if (this.player.currentHealth >= this.player.stats.maxHealth) {
                confirmBtn.disabled = true;
                confirmBtn.style.opacity = '0.5';
                confirmBtn.textContent = 'Health Full';
            }

            previewContent.innerHTML = `
                <p>Restore <strong style="color: #33DD22">${healAmount} HP</strong></p>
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
        
        const previewBar = this.healthContainer.querySelector('.health-bar-preview');
        if (previewBar) previewBar.style.display = 'none';

        if (this.player) {
            this.statPanel.update(this.player);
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