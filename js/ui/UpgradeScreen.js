import { StatPanel } from './StatPanel.js';
import { WeaponPanel } from './WeaponPanel.js';

const STAT_ICONS = {
    maxHealth: '/img/icons/heart.png',
    damageMult: '/img/icons/bicep.png',
    luck: '/img/icons/clover.png',
    moveSpeed: '/img/icons/skip.png',
    attackSpeed: '/img/icons/lightning_blue.png',
    dodge: '/img/icons/shield.png',
    range: '/img/icons/magnifying_glass.png',
    critChance: '/img/icons/target_red.png',
    critDamage: '/img/icons/target_gold.png',
    piercing: '/img/icons/sword.png',
    aoeRadius: '/img/icons/cloud.png',
    aoeDamage: '/img/icons/cloud_thunderstorm.png',
    dotDamage: '/img/icons/clock_gold.png',
    dotDuration: '/img/icons/clock_red.png',
    vampirism: '/img/icons/heart_broken.png',
    knockback: '/img/icons/hammer.png',
    pickupRadius: '/img/icons/magnet.png'
};

export class UpgradeScreen {
    constructor(parent, onUpgradeSelect, onSkip, onRefresh) {
        this.onUpgradeSelect = onUpgradeSelect;
        this.onSkip = onSkip;
        this.onRefresh = onRefresh;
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

        // Actions Bar - now moved into content area for better flow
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

        this.refreshBtn = document.createElement('button');
        this.refreshBtn.className = 'ui-btn upgrade-refresh-btn';
        this.refreshBtn.onclick = () => this.onRefresh?.();
        this.refreshBtn.textContent = 'Refresh';

        this.actionsBar.appendChild(this.confirmBtn);
        this.actionsBar.appendChild(this.refreshBtn);
        this.actionsBar.appendChild(this.skipBtn);

        this.element.appendChild(this.header);
        this.element.appendChild(this.content);
        this.content.appendChild(this.actionsBar); // Appended inside content to follow the grid
    }

    show(upgrades, isBossWave, meatAvailable = 0, player = null, nextWave = 1, refreshCost = 0) {
        this.element.style.display = 'flex';
        this.isBossWave = isBossWave;
        this.player = player;
        this.currentUpgrades = upgrades;
        this.meatAvailable = meatAvailable;
        this.selectedUpgrade = null;
        
        this.title.textContent = isBossWave ? 'SHOP' : 'UPGRADE';

        this.confirmBtn.textContent = isBossWave ? 'PURCHASE' : 'CONFIRM';
        this.confirmBtn.disabled = true;
        this.confirmBtn.style.opacity = '0.5';

        // Shop specific controls
        if (isBossWave) {
            this.skipBtn.style.display = 'block';
            this.refreshBtn.style.display = 'block';
            const canRefresh = meatAvailable >= refreshCost;
            this.refreshBtn.innerHTML = `<img src="/img/icons/ui/arrow_cycle_green.png" class="btn-icon"> Refresh (${refreshCost})`;
            this.refreshBtn.disabled = !canRefresh;
            this.refreshBtn.style.opacity = canRefresh ? '1' : '0.5';
        } else {
            this.skipBtn.style.display = 'none';
            this.refreshBtn.style.display = 'none';
        }

        this.renderCards(upgrades, meatAvailable);
        
        // Reset Previews
        this.onHealthPreviewCancel?.();
        this.onStatPreview?.(null);
    }

    renderCards(upgrades, meatAvailable) {
        this.cardsContainer.innerHTML = '';
        
        upgrades.forEach((upgrade, index) => {
            const cardClass = this.isBossWave ? 'shop-item' : 'upgrade-card';
            const card = document.createElement('button');
            card.classList.add(cardClass);
            
            if (!upgrade) {
                card.classList.add('sold-out');
                card.innerHTML = '<div class="sold-text">SOLD</div>';
                this.cardsContainer.appendChild(card);
                return;
            }

            const canAfford = meatAvailable >= (upgrade.actualCost || 0);
            card.classList.add(upgrade.type);
            card.dataset.id = upgrade.id;
            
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
            name.className = 'upgrade-name';
            if (upgrade.type === 'ability') {
                const targetLevel = (upgrade.currentLevel || 0) + 1;
                name.innerHTML = `${upgrade.name}<br><span style="font-size: 0.7em; color: #FFF200;">Lvl ${upgrade.currentLevel || 0} → ${targetLevel}</span>`;
            } else {
                name.textContent = upgrade.name;
            }
            
            const costShouldShow = this.isBossWave || (upgrade.actualCost && upgrade.actualCost > 0);
            if (costShouldShow) {
                const cost = document.createElement('div');
                cost.className = 'upgrade-cost';
                const costText = upgrade.isUpgrade ? `Upgrade: ${upgrade.actualCost} MEAT` : `Buy: ${upgrade.actualCost} MEAT`;
                cost.textContent = costText;
                cost.style.cssText = 'font-weight: bold; margin: 4px 0; color: ' + (canAfford ? '#4CAF50' : '#ff4444');
                card.appendChild(cost);
            }
            
            const iconPath = upgrade.type === 'stat' ? STAT_ICONS[upgrade.statKey] : 
                             upgrade.type === 'health' ? '/img/icons/heart.png' :
                             '/img/icons/ui/star_blue.png';

            if (iconPath) {
                const icon = document.createElement('img');
                icon.src = iconPath;
                icon.className = 'upgrade-icon-main';
                card.appendChild(icon);
            }

            const desc = document.createElement('div');
            desc.textContent = upgrade.description;
            desc.className = 'upgrade-desc';
            
            card.appendChild(rarity);
            if (this.isBossWave) {
                card.appendChild(name);
            }
            card.appendChild(desc);
            
            if (canAfford) {
                card.onclick = () => this.selectUpgrade(upgrade, card);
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
            // Clear any stat highlighting
            this.onStatPreview?.(null);
        } 
        else if (upgrade.type === 'stat' && upgrade.statKey && upgrade.amount) {
            this.onStatPreview?.({ [upgrade.statKey]: upgrade.amount });
            // Clear health preview
            this.onHealthPreviewCancel?.();
        }
        else {
            // Clear both previews for other types
            this.onHealthPreviewCancel?.();
            this.onStatPreview?.(null);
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