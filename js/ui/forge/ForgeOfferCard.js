import { STAT_ICONS } from '../hud/HUDConstants.js';
import { img } from '../../utils/AssetManager.js';
import { FAMILIES, familyOf } from '../../build/EffectFamilies.js';

const TYPE_LABEL = {
    weapon_effect: 'EFFECT',
    capstone: 'CAPSTONE',
    temper: 'TEMPER',
    health: 'PATCH-UP',
    stat: 'TEMPER'
};

/**
 * One button in the forge's offer grid. Pure presentation: affordability is
 * shown, but spending happens in UpgradeHandler so the shown price is the
 * charged price.
 */
export function buildForgeOfferCard(upgrade, { meat = 0, dust = 0, player = null, onPurchase = null } = {}) {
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
    const canAfford = meat >= meatCost && dust >= dustCost;
    const isFullHealth = upgrade.type === 'health' && player &&
        player.currentHealth >= player.stats.maxHealth;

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

    if (canAfford && !isFullHealth && onPurchase) {
        card.onclick = () => onPurchase(upgrade);
    }

    return card;
}
