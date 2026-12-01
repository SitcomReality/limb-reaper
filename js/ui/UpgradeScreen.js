import { STAT_ICONS } from './hud/HUDConstants.js';
import { img } from '../utils/AssetManager.js';
import { WEAPON_EFFECTS } from '../upgrades/UpgradeData.js';
import { FAMILIES, familyOf, familyCounts, dominantFamily, isCapstoneEligible, appliedEffectIds, effectCount, MAX_EFFECTS_PER_SLOT } from '../build/EffectFamilies.js';
import { capstoneForFamily } from '../build/Capstones.js';
import { RunManager } from '../game/RunManager.js';

const TYPE_LABEL = {
    weapon_effect: 'EFFECT',
    capstone: 'CAPSTONE',
    temper: 'TEMPER',
    health: 'PATCH-UP',
    stat: 'TEMPER'
};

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
            this.offers.appendChild(this.buildCard(upgrade));
        });
    }

    buildCard(upgrade) {
        const family = upgrade.family || (upgrade.type === 'weapon_effect' ? familyOf(upgrade.id) : null);
        const familyMeta = family ? FAMILIES[family] : null;

        const card = document.createElement('button');
        card.className = `forge-card forge-${upgrade.type || 'stat'}`;
        card.dataset.id = upgrade.id;
        if (familyMeta) {
            card.classList.add('family-card');
            card.style.setProperty('--family-color', familyMeta.color);
        }

        const meatCost = upgrade.actualCost || 0;
        const dustCost = upgrade.dustCost || 0;
        const canAfford = this.meat >= meatCost && this.dust >= dustCost;

        const isFullHealth = upgrade.type === 'health' && this.player &&
            this.player.currentHealth >= this.player.stats.maxHealth;

        if (!canAfford) card.classList.add('unaffordable');
        if (isFullHealth) card.classList.add('unaffordable');

        const top = document.createElement('div');
        top.className = 'forge-card-top';
        const type = document.createElement('span');
        type.className = 'forge-card-type';
        type.textContent = familyMeta ? `${familyMeta.name} ${TYPE_LABEL[upgrade.type] || 'EFFECT'}` : (TYPE_LABEL[upgrade.type] || 'OFFER');
        top.appendChild(type);
        card.appendChild(top);

        const iconRow = document.createElement('div');
        iconRow.className = 'forge-card-icon-row';
        const icon = document.createElement('img');
        icon.className = 'forge-card-icon';
        if (upgrade.type === 'capstone') {
            icon.src = img('/img/icons/ui/crown.png');
        } else if (upgrade.type === 'health') {
            icon.src = img('/img/icons/ui/plus.png');
        } else if (upgrade.type === 'weapon_effect' && familyMeta) {
            icon.src = img(familyMeta.icon);
        } else if (upgrade.statKey && STAT_ICONS[upgrade.statKey]) {
            icon.src = STAT_ICONS[upgrade.statKey];
        } else {
            icon.src = img('/img/icons/ui/star_gold.png');
        }
        iconRow.appendChild(icon);
        card.appendChild(iconRow);

        const name = document.createElement('div');
        name.className = 'forge-card-name';
        name.textContent = upgrade.name;
        card.appendChild(name);

        const desc = document.createElement('div');
        desc.className = 'forge-card-desc';
        desc.textContent = upgrade.description || '';
        card.appendChild(desc);

        const cost = document.createElement('div');
        cost.className = 'forge-card-cost';
        if (isFullHealth) {
            cost.textContent = 'HEALTH FULL';
        } else {
            const parts = [];
            if (dustCost > 0) parts.push(`${dustCost} DUST`);
            if (meatCost > 0) parts.push(`${meatCost} MEAT`);
            cost.textContent = parts.join(' + ') || 'FREE';
            cost.style.color = canAfford ? '#B9E7A0' : '#FF6B6B';
        }
        card.appendChild(cost);

        if (upgrade.type === 'capstone') {
            const note = document.createElement('div');
            note.className = 'forge-card-note';
            note.textContent = 'Choose the slot it belongs to.';
            card.appendChild(note);
        }

        if (canAfford && !isFullHealth) {
            card.onclick = () => this.purchase(upgrade);
        }

        return card;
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
        this.slots.innerHTML = '';
        if (!this.player || !Array.isArray(this.player.weapons)) return;

        const heading = document.createElement('div');
        heading.className = 'forge-slots-title';
        heading.textContent = 'YOUR ARMS';
        this.slots.appendChild(heading);

        this.player.weapons.forEach((weapon, index) => {
            const counts = familyCounts(weapon);
            const capstone = weapon.capstone ? capstoneForFamily(weapon.capstone) : null;
            const effectIds = appliedEffectIds(weapon);

            const row = document.createElement('div');
            row.className = 'forge-slot';

            const head = document.createElement('div');
            head.className = 'forge-slot-head';
            const name = document.createElement('span');
            name.className = 'forge-slot-name';
            name.textContent = `SLOT ${index + 1} — ${weapon.name}`;
            head.appendChild(name);

            if (capstone) {
                const cap = document.createElement('span');
                cap.className = 'forge-capstone-chip';
                cap.textContent = capstone.name;
                head.appendChild(cap);
            } else {
                const dominant = dominantFamily(weapon);
                if (isCapstoneEligible(weapon)) {
                    const ready = document.createElement('span');
                    ready.className = 'forge-capstone-ready';
                    ready.textContent = `CAPSTONE READY — ${FAMILIES[dominant.family].name} ${dominant.count}/${3}`;
                    head.appendChild(ready);
                }
            }
            row.appendChild(head);

            const chips = document.createElement('div');
            chips.className = 'forge-slot-chips';
            if (!effectIds.length) {
                const none = document.createElement('span');
                none.className = 'forge-chip-empty';
                none.textContent = 'No effects';
                chips.appendChild(none);
            } else {
                effectIds.forEach(id => {
                    const meta = FAMILIES[familyOf(id)];
                    const chip = document.createElement('span');
                    chip.className = 'forge-chip';
                    if (meta) {
                        chip.style.borderColor = meta.color;
                        chip.style.color = meta.color;
                    }
                    chip.textContent = WEAPON_EFFECTS[id]?.name || id;
                    chips.appendChild(chip);
                });
            }
            row.appendChild(chips);

            const reads = document.createElement('div');
            reads.className = 'forge-slot-reads';
            Object.entries(counts).forEach(([family, count]) => {
                if (!count) return;
                const meta = FAMILIES[family];
                const read = document.createElement('span');
                read.className = 'family-read';
                read.style.color = meta.color;
                read.textContent = `${meta.name} ${count}/3`;
                reads.appendChild(read);
            });
            row.appendChild(reads);

            const actions = document.createElement('div');
            actions.className = 'forge-slot-actions';

            const graft = document.createElement('button');
            graft.className = 'ui-btn forge-slot-btn';
            graft.textContent = 'GRAFT (1 DUST)';
            graft.disabled = this.dust < 1 || effectCount(weapon) >= MAX_EFFECTS_PER_SLOT;
            graft.style.opacity = graft.disabled ? '0.4' : '1';
            graft.onclick = () => this.onGraft?.(index);
            actions.appendChild(graft);

            const reforge = document.createElement('button');
            reforge.className = 'ui-btn forge-slot-btn forge-reforge';
            reforge.textContent = 'REFORGE (FREE)';
            reforge.disabled = effectCount(weapon) === 0 && !weapon.capstone;
            reforge.style.opacity = reforge.disabled ? '0.4' : '1';
            reforge.onclick = () => this.onReforge?.(index);
            actions.appendChild(reforge);

            row.appendChild(actions);
            this.slots.appendChild(row);
        });
    }

    showSlotSelection(upgrade) {
        const overlay = document.createElement('div');
        overlay.className = 'slot-selection-overlay';

        const panel = document.createElement('div');
        panel.className = 'slot-selection-panel';

        const title = document.createElement('h2');
        title.className = 'slot-selection-title';
        title.textContent = upgrade.type === 'capstone' ? 'WHERE DOES IT BLOOM?' : 'CHOOSE A SLOT';
        panel.appendChild(title);

        const sub = document.createElement('div');
        sub.className = 'slot-selection-sub';
        sub.textContent = upgrade.name;
        panel.appendChild(sub);

        const list = document.createElement('div');
        list.className = 'slot-btn-container';

        (this.player?.weapons || []).forEach((weapon, index) => {
            const counts = familyCounts(weapon);
            const dominant = dominantFamily(weapon);
            const appliedCount = effectCount(weapon);

            let eligible = true;
            let stateText = `${appliedCount}/${MAX_EFFECTS_PER_SLOT} EFFECTS`;

            if (upgrade.type === 'capstone') {
                eligible = isCapstoneEligible(weapon) && dominant?.family === upgrade.family;
                stateText = eligible
                    ? `READY — ${FAMILIES[upgrade.family].name} ${dominant.count}/3`
                    : `${FAMILIES[upgrade.family].name} ${counts[upgrade.family]}/3`;
            } else {
                const already = !!(weapon.appliedEffects && weapon.appliedEffects[upgrade.id]);
                eligible = already || appliedCount < MAX_EFFECTS_PER_SLOT;
                if (weapon.capstone) stateText += ` • ${capstoneForFamily(weapon.capstone).name}`;
            }

            const btn = document.createElement('button');
            btn.className = 'ui-btn slot-btn';
            btn.disabled = !eligible;
            btn.style.opacity = eligible ? '1' : '0.4';
            btn.innerHTML = `<span class="slot-label">SLOT ${index + 1}</span><span class="slot-weapon">${weapon.name}</span><span class="slot-state">${stateText}</span>`;
            if (eligible) {
                btn.onclick = () => {
                    document.body.removeChild(overlay);
                    const result = this.onUpgradeSelect?.(upgrade.id, index);
                    if (!result) this.deny();
                };
            }
            list.appendChild(btn);
        });

        panel.appendChild(list);

        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'ui-btn slot-cancel-btn';
        cancelBtn.textContent = 'CANCEL';
        cancelBtn.onclick = () => {
            if (overlay.parentNode) document.body.removeChild(overlay);
        };
        panel.appendChild(cancelBtn);

        overlay.appendChild(panel);
        overlay.onclick = (event) => {
            if (event.target === overlay && overlay.parentNode) document.body.removeChild(overlay);
        };
        document.body.appendChild(overlay);
    }

    hide() {
        this.element.style.display = 'none';
        document.querySelectorAll('.slot-selection-overlay').forEach(el => el.remove());
    }
}
