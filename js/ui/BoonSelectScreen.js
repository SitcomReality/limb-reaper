import { img } from '../utils/AssetManager.js';
import { WEAPON_EFFECTS } from '../upgrades/UpgradeData.js';

/**
 * Run-start boon picker: 3 archetype cards, one click, build identity.
 * Reuses the old character configs via js/player/Boons.js.
 */
export class BoonSelectScreen {
    constructor(parent, onPick, onSkip) {
        this.element = document.createElement('div');
        this.element.id = 'boon-screen';
        this.element.className = 'boon-screen';
        this.element.style.display = 'none';

        const title = document.createElement('h2');
        title.className = 'screen-title';
        title.textContent = 'CHOOSE YOUR BOON';

        const subtitle = document.createElement('div');
        subtitle.className = 'boon-subtitle';
        subtitle.textContent = 'One choice shapes the whole run';

        this.cards = document.createElement('div');
        this.cards.className = 'boon-grid';

        this.skipBtn = document.createElement('button');
        this.skipBtn.className = 'ui-btn boon-skip-btn';
        this.skipBtn.textContent = 'SKIP (start as the plain Reaper)';
        this.skipBtn.onclick = () => onSkip?.();

        this.element.appendChild(title);
        this.element.appendChild(subtitle);
        this.element.appendChild(this.cards);
        this.element.appendChild(this.skipBtn);
        parent.appendChild(this.element);

        this.onPick = onPick;
    }

    show(boons) {
        this.cards.innerHTML = '';
        boons.forEach(boon => {
            const card = document.createElement('button');
            card.className = 'boon-card';
            card.dataset.id = boon.key;

            const name = document.createElement('div');
            name.className = 'boon-name';
            name.textContent = boon.name;

            const desc = document.createElement('div');
            desc.className = 'boon-desc';
            desc.textContent = boon.shortDesc;

            const stats = document.createElement('div');
            stats.className = 'boon-stats';
            stats.innerHTML = (boon.bestStats.length ? boon.bestStats : ['damageMult', 'maxHealth', 'moveSpeed'])
                .map(k => `<span class="boon-chip">${this.formatStat(k, boon.stats[k])}</span>`)
                .join('');

            card.appendChild(name);
            card.appendChild(desc);
            card.appendChild(stats);

            const sig = document.createElement('div');
            sig.className = 'boon-signature';
            if (boon.effectId) {
                const effect = WEAPON_EFFECTS[boon.effectId];
                sig.innerHTML = `<img src="${img('/img/icons/ui/star_gold.png')}" class="boon-star"> SIGNATURE: ${effect ? effect.name : boon.effectId}`;
            } else {
                sig.classList.add('boon-signature-none');
                sig.textContent = 'NO SIGNATURE — pure baseline';
            }
            card.appendChild(sig);

            card.onclick = () => this.onPick?.(boon);
            this.cards.appendChild(card);
        });

        this.element.style.display = 'flex';
    }

    formatStat(key, value) {
        const labels = {
            maxHealth: 'MAX HP', damageMult: 'DAMAGE', moveSpeed: 'MOVE SPEED',
            attackSpeed: 'ATK SPEED', range: 'RANGE', critChance: 'CRIT',
            critDamage: 'CRIT DMG', knockback: 'KNOCKBACK', piercing: 'PIERCE',
            vampirism: 'VAMP', aoeRadius: 'AOE', aoeDamage: 'AOE DMG',
            dotDamage: 'DoT', dotDuration: 'DoT TIME', luck: 'LUCK'
        };
        const percent = ['critChance', 'critDamage', 'vampirism', 'knockback', 'aoeDamage', 'dotDamage', 'dotDuration', 'luck'];
        const multiplier = ['damageMult', 'attackSpeed', 'range', 'aoeRadius'];
        const label = labels[key] || key;
        if (percent.includes(key)) return `${label} ${(value * 100).toFixed(0)}%`;
        if (multiplier.includes(key)) return `${label} ×${value.toFixed(2).replace(/\.?0+$/, '')}`;
        return `${label} ${value}`;
    }

    hide() { this.element.style.display = 'none'; }
}
