import { STAT_ICONS } from './hud/HUDConstants.js';
import { img } from '../utils/AssetManager.js';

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
        this.refreshBtn.textContent = 'Reroll';

        this.actionsBar.appendChild(this.confirmBtn);
        this.actionsBar.appendChild(this.refreshBtn);
        this.actionsBar.appendChild(this.skipBtn);

        // Reforge: free effect lock-in killer (design doc step 3)
        this.reforgeSection = document.createElement('div');
        this.reforgeSection.className = 'reforge-section';

        this.element.appendChild(this.header);

        // Forge effects get their own strip above the stat grid: they are the
        // identity decision, not a second row buried under the stat cards.
        this.effectsStrip = document.createElement('div');
        this.effectsStrip.className = 'forge-effects';
        this.effectsStrip.style.display = 'none';
        this.element.appendChild(this.effectsStrip);

        this.element.appendChild(this.content);
        // Actions + reforge live OUTSIDE the scroll area so they are
        // always visible (sticky-in-scroll misrenders in Firefox).
        this.element.appendChild(this.reforgeSection);
        this.element.appendChild(this.actionsBar);
    }

    /**
     * Per-slot "clear all effects" rows. Free, so players can dump a bad
     * build identity and re-forge without losing meat.
     */
    renderReforge(player) {
        this.reforgeSection.innerHTML = '';
        if (!player || !Array.isArray(player.weapons)) return;

        const title = document.createElement('div');
        title.className = 'reforge-title';
        title.textContent = 'REFORGE — clear a slot’s effects (free)';
        this.reforgeSection.appendChild(title);

        player.weapons.forEach((w, i) => {
            const effects = Object.keys(w.effects || {});
            const row = document.createElement('div');
            row.className = 'reforge-row';

            const label = document.createElement('span');
            label.className = 'reforge-slot';
            label.textContent = `Slot ${i + 1}: ${w.name}${effects.length ? ' — ' + effects.length + ' modifier' + (effects.length > 1 ? 's' : '') : ' (unmodified)'}`;
            row.appendChild(label);

            const btn = document.createElement('button');
            btn.className = 'ui-btn reforge-btn';
            btn.textContent = 'CLEAR EFFECTS';
            btn.disabled = effects.length === 0;
            btn.style.opacity = effects.length === 0 ? '0.4' : '1';
            btn.onclick = () => this.onReforge?.(i);
            row.appendChild(btn);

            this.reforgeSection.appendChild(row);
        });
    }

    show(upgrades, screenType = 'stat', meatAvailable = 0, player = null, nextWave = 1, refreshCost = 0) {
        this.element.style.display = 'flex';
        this.screenType = screenType;
        this.player = player;
        this.currentUpgrades = upgrades;
        this.meatAvailable = meatAvailable;
        this.selectedUpgrade = null;
        this.selectedSlot = -1;
        
        if (screenType === 'effect') {
            this.element.style.background = 'radial-gradient(circle at 50% 50%, rgba(163, 53, 238, 0.15) 0%, transparent 50%), #1A1A1A';
            this.title.textContent = 'CHOOSE WEAPON EFFECT';
            this.confirmBtn.textContent = 'EQUIP';
            this.skipBtn.textContent = 'Skip';
            this.refreshBtn.style.display = 'none';
        } else {
            this.element.style.background = 'radial-gradient(circle at 30% 40%, rgba(255, 136, 0, 0.12) 0%, transparent 50%), radial-gradient(circle at 70% 60%, rgba(51, 221, 34, 0.1) 0%, transparent 50%), #1A1A1A';
            this.title.textContent = 'THE FORGE';
            this.confirmBtn.textContent = 'PURCHASE';
            this.skipBtn.textContent = 'Continue';
            this.refreshBtn.style.display = 'block';
            const canRefresh = meatAvailable >= refreshCost;
            this.refreshBtn.innerHTML = `<img src="${img('/img/icons/ui/arrow_cycle_green.png')}" class="btn-icon"> Reroll (${refreshCost})`;
            this.refreshBtn.disabled = !canRefresh;
            this.refreshBtn.style.opacity = canRefresh ? '1' : '0.5';
        }

        this.confirmBtn.disabled = true;
        this.confirmBtn.style.opacity = '0.5';
        this.skipBtn.style.display = 'block';

        if (screenType === 'stat') {
            const offers = upgrades || [];
            const effects = offers.filter(u => u && u.type === 'weapon_effect');
            const stats = offers.filter(u => !u || u.type !== 'weapon_effect');
            this.renderEffectStrip(effects, meatAvailable);
            this.renderCards(stats, meatAvailable);
            this.renderReforge(player);
        } else {
            this.hideEffectStrip();
            this.renderCards(upgrades, meatAvailable);
            this.reforgeSection.innerHTML = '';
        }

        this.onHealthPreviewCancel?.();
        this.onStatPreview?.(null);
    }

    /** Compact, always-visible strip for the two forge effect offers. */
    renderEffectStrip(effects, meatAvailable) {
        this.effectsStrip.innerHTML = '';
        if (!effects.length) {
            this.effectsStrip.style.display = 'none';
            return;
        }
        this.effectsStrip.style.display = 'flex';

        const title = document.createElement('div');
        title.className = 'forge-effects-title';
        title.textContent = 'SIGNATURE EFFECTS — change how the run plays';
        this.effectsStrip.appendChild(title);

        const row = document.createElement('div');
        row.className = 'forge-effects-row';

        effects.forEach(upgrade => {
            const cost = upgrade.actualCost || 0;
            const canAfford = meatAvailable >= cost;

            const card = document.createElement('button');
            card.className = 'forge-effect-card';
            card.dataset.id = upgrade.id;
            if (!canAfford) card.classList.add('unaffordable');

            const icon = document.createElement('img');
            icon.className = 'forge-effect-icon';
            icon.src = img('/img/icons/ui/star_gold.png');

            const body = document.createElement('span');
            body.className = 'forge-effect-body';
            const name = document.createElement('span');
            name.className = 'forge-effect-name';
            name.textContent = upgrade.name;
            const desc = document.createElement('span');
            desc.className = 'forge-effect-desc';
            desc.textContent = upgrade.description;
            body.appendChild(name);
            body.appendChild(desc);

            const costEl = document.createElement('span');
            costEl.className = 'forge-effect-cost';
            costEl.textContent = cost === 0 ? 'FREE' : `${cost} MEAT`;
            costEl.style.color = canAfford ? '#4CAF50' : '#ff4444';

            card.appendChild(icon);
            card.appendChild(body);
            card.appendChild(costEl);

            if (canAfford) card.onclick = () => this.selectUpgrade(upgrade, card);
            row.appendChild(card);
        });

        this.effectsStrip.appendChild(row);
    }

    hideEffectStrip() {
        this.effectsStrip.style.display = 'none';
        this.effectsStrip.innerHTML = '';
    }

    renderCards(upgrades, meatAvailable) {
        this.cardsContainer.innerHTML = '';
        
        upgrades.forEach((upgrade, index) => {
            const cardClass = this.screenType === 'effect' ? 'shop-item' : 'upgrade-card';
            const card = document.createElement('button');
            card.classList.add(cardClass);
            
            if (!upgrade) {
                card.classList.add('sold-out');
                card.innerHTML = '<div class="sold-text">SOLD</div>';
                this.cardsContainer.appendChild(card);
                return;
            }

            const cost = upgrade.actualCost || 0;
            const canAfford = this.screenType === 'effect' ? true : (meatAvailable >= cost);
            card.classList.add(upgrade.type);
            card.dataset.id = upgrade.id;
            
            if (!canAfford && this.screenType !== 'effect') {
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
            
            if (this.screenType === 'stat' && upgrade.actualCost !== undefined && upgrade.actualCost >= 0) {
                const costEl = document.createElement('div');
                costEl.className = 'upgrade-cost';
                const costText = upgrade.actualCost === 0 ? 'FREE' : `${upgrade.actualCost} MEAT`;
                costEl.textContent = costText;
                costEl.style.cssText = 'font-weight: bold; margin: 4px 0; color: ' + (canAfford ? '#4CAF50' : '#ff4444');
                card.appendChild(costEl);
            }
            
            const desc = document.createElement('div');
            desc.textContent = upgrade.description;
            desc.className = 'upgrade-desc';
            
            card.appendChild(rarity);
            const iconPath = upgrade.type === 'stat' ? STAT_ICONS[upgrade.statKey] :
                             upgrade.type === 'health' ? img('/img/icons/ui/plus.png') :
                             upgrade.type === 'weapon_upgrade' ? img('/img/icons/ui/arrow_up_gold.png') :
                             upgrade.type === 'weapon_effect' ? img('/img/icons/ui/star_gold.png') :
                             img('/img/icons/ui/star_blue.png');

            if (iconPath) {
                const icon = document.createElement('img');
                icon.src = iconPath;
                icon.className = 'upgrade-icon-main';
                card.appendChild(icon);
            }

            if (true) {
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
        
        const allCards = this.element.querySelectorAll('.upgrade-card, .forge-effect-card');
        allCards.forEach(c => c.classList.remove('selected'));
        cardElement.classList.add('selected');

        this.onHealthPreviewCancel?.();
        this.onStatPreview?.(null);

        this.confirmBtn.disabled = false;
        this.confirmBtn.style.opacity = '1';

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
        if (!this.selectedUpgrade) return;

        if (this.screenType === 'effect' || this.selectedUpgrade.type === 'weapon_effect') {
            // Show slot selection
            this.showSlotSelection();
        } else {
            this.onUpgradeSelect?.(this.selectedUpgrade.id, -1);
            this.selectedUpgrade = null;
        }
    }

    showSlotSelection() {
        const overlay = document.createElement('div');
        overlay.className = 'slot-selection-overlay';

        const title = document.createElement('h2');
        title.className = 'slot-selection-title';
        title.textContent = `UPGRADE WEAPON SLOT`;
        overlay.appendChild(title);

        const btnContainer = document.createElement('div');
        btnContainer.className = 'slot-btn-container';

        (this.player?.weapons || []).forEach((w, i) => {
            const btn = document.createElement('button');
            btn.className = 'ui-btn slot-btn';
            btn.innerHTML = `<span class="slot-label">Slot ${i+1}</span>${w.name}`;
            btn.onclick = () => {
                const upgradeId = this.selectedUpgrade.id;
                this.selectedUpgrade = null;
                if (overlay.parentNode) document.body.removeChild(overlay);
                this.onUpgradeSelect?.(upgradeId, i);
            };
            btnContainer.appendChild(btn);
        });

        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'ui-btn slot-cancel-btn';
        cancelBtn.textContent = 'CANCEL';
        cancelBtn.onclick = () => {
            if (overlay.parentNode) document.body.removeChild(overlay);
        };

        overlay.appendChild(btnContainer);
        overlay.appendChild(cancelBtn);
        document.body.appendChild(overlay);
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