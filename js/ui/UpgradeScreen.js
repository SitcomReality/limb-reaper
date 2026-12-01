import { img } from '../utils/AssetManager.js';
import { RunManager } from '../game/RunManager.js';
import { buildForgeOfferCard } from './forge/ForgeOfferCard.js';
import { renderForgeSlots } from './forge/ForgeSlotRows.js';
import { openSlotPicker } from './forge/SlotPicker.js';

/**
 * The Blood Forge. One screen, one purchase at a time:
 * offers -> slot (if needed) -> spent. Slots below show what the build is.
 */
export class UpgradeScreen {
    constructor(parent, onUpgradeSelect, onSkip, onRefresh) {
        this.onUpgradeSelect = onUpgradeSelect;
        this.onSkip = onSkip;
        this.onRefresh = onRefresh;
        this.onReforge = null;
        this.onGraft = null;

        this.player = null;
        this.meat = 0;
        this.dust = 0;
        this.currentUpgrades = [];
        this.screenType = 'stat';

        this.element = document.createElement('div');
        this.element.id = 'upgrade-screen';
        this.element.className = 'upgrade-screen';

        this.header = document.createElement('div');
        this.header.className = 'upgrade-header';

        this.title = document.createElement('h2');
        this.title.className = 'upgrade-title';
        this.title.textContent = 'THE BLOOD FORGE';

        this.subtitle = document.createElement('div');
        this.subtitle.className = 'forge-subtitle';

        this.header.appendChild(this.title);
        this.header.appendChild(this.subtitle);

        this.body = document.createElement('div');
        this.body.className = 'forge-body';

        this.purse = document.createElement('div');
        this.purse.className = 'forge-purse';

        this.offers = document.createElement('div');
        this.offers.className = 'forge-offers';

        this.services = document.createElement('div');
        this.services.className = 'forge-services';

        this.slots = document.createElement('div');
        this.slots.className = 'forge-slots';

        this.body.appendChild(this.purse);
        this.body.appendChild(this.offers);
        this.body.appendChild(this.services);
        this.body.appendChild(this.slots);

        this.actions = document.createElement('div');
        this.actions.className = 'upgrade-actions';

        this.continueBtn = document.createElement('button');
        this.continueBtn.className = 'ui-btn forge-continue';
        this.continueBtn.textContent = 'LEAVE THE FORGE';
        this.continueBtn.onclick = () => this.onSkip?.();

        this.actions.appendChild(this.continueBtn);

        this.element.appendChild(this.header);
        this.element.appendChild(this.body);
        this.element.appendChild(this.actions);

        parent.appendChild(this.element);
    }

    show(upgrades, screenType = 'stat', meatAvailable = 0, player = null, nextWave = 1, refreshCost = 0, dustAvailable = 0) {
        this.element.style.display = 'flex';
        this.screenType = screenType;
        this.player = player;
        this.currentUpgrades = upgrades || [];
        this.meat = meatAvailable;
        this.dust = dustAvailable;
        this.nextWave = nextWave;
        this.refreshCost = refreshCost;

        const offers = this.currentUpgrades.filter(Boolean);

        if (screenType === 'effect') {
            this.title.textContent = 'A BOSS FALLS';
            this.subtitle.textContent = 'Take one of its gifts.';
            this.purse.style.display = 'none';
            this.services.style.display = 'none';
            this.slots.innerHTML = '';
            this.continueBtn.textContent = 'SKIP';
            this.renderOffers(offers);
            return;
        }

        const cleared = Math.max(1, nextWave - 1);
        this.title.textContent = 'THE BLOOD FORGE';
        this.subtitle.textContent = `AFTER WAVE ${cleared} / ${RunManager.TOTAL_WAVES} — ${RunManager.actLabel(nextWave)}`;
        this.purse.style.display = 'flex';
        this.services.style.display = 'flex';
        this.continueBtn.textContent = 'LEAVE THE FORGE';

        this.renderPurse();
        this.renderOffers(offers);
        this.renderServices();
        this.renderSlots();
    }

    renderPurse() {
        this.purse.innerHTML = `
            <span class="purse-meat"><img src="${img('/img/icons/ui/meatchunk.png')}" class="hud-icon-sm" alt="Meat"> ${Math.floor(this.meat)} MEAT</span>
            <span class="purse-dust"><img src="${img('/img/icons/ui/skull_cream.png')}" class="hud-icon-sm" alt="Bone Dust"> ${Math.floor(this.dust)} DUST</span>
        `;
    }

    renderOffers(offers) {
        this.offers.innerHTML = '';
        if (!offers.length) {
            const empty = document.createElement('div');
            empty.className = 'forge-empty';
            empty.textContent = 'The forge is cold.';
            this.offers.appendChild(empty);
            return;
        }

        offers.forEach(upgrade => {
            this.offers.appendChild(buildForgeOfferCard(upgrade, {
                meat: this.meat,
                dust: this.dust,
                player: this.player,
                onPurchase: (offer) => this.purchase(offer)
            }));
        });
    }

    purchase(upgrade) {
        if (upgrade.type === 'weapon_effect' || upgrade.type === 'capstone') {
            this.showSlotSelection(upgrade);
            return;
        }
        const result = this.onUpgradeSelect?.(upgrade.id, -1);
        if (!result) this.deny();
    }

    deny() {
        this.element.classList.remove('forge-denied');
        void this.element.offsetWidth;
        this.element.classList.add('forge-denied');
        setTimeout(() => this.element.classList.remove('forge-denied'), 320);
    }

    renderServices() {
        this.services.innerHTML = '';

        const reroll = document.createElement('button');
        reroll.className = 'ui-btn forge-reroll';
        reroll.innerHTML = `<img src="${img('/img/icons/ui/arrow_cycle_green.png')}" class="btn-icon"> REROLL (${this.refreshCost} MEAT)`;
        const canReroll = this.meat >= this.refreshCost;
        reroll.disabled = !canReroll;
        reroll.style.opacity = canReroll ? '1' : '0.45';
        reroll.onclick = () => this.onRefresh?.();
        this.services.appendChild(reroll);

        const hint = document.createElement('div');
        hint.className = 'forge-hint';
        hint.textContent = 'Reforge is free. Graft costs 1 dust.';
        this.services.appendChild(hint);
    }

    renderSlots() {
        renderForgeSlots(this.slots, this.player, {
            dust: this.dust,
            onGraft: this.onGraft,
            onReforge: this.onReforge
        });
    }

    showSlotSelection(upgrade) {
        openSlotPicker(upgrade, this.player, {
            onSelect: (id, slotIndex) => this.onUpgradeSelect?.(id, slotIndex),
            onDeny: () => this.deny()
        });
    }

    hide() {
        this.element.style.display = 'none';
        document.querySelectorAll('.slot-selection-overlay').forEach(el => el.remove());
    }
}
