import { img } from '../utils/AssetManager.js';

/**
 * Boss reward: pick one relic. No skip — the boss paid for it.
 */
export class RelicScreen {
    constructor(parent, onPick) {
        this.element = document.createElement('div');
        this.element.id = 'relic-screen';
        this.element.className = 'relic-screen';

        const kicker = document.createElement('div');
        kicker.className = 'relic-kicker';
        kicker.textContent = 'THE BOSS LEAVES SOMETHING BEHIND';

        const title = document.createElement('h2');
        title.className = 'screen-title relic-title';
        title.textContent = 'TAKE ONE RELIC';

        const subtitle = document.createElement('div');
        subtitle.className = 'relic-subtitle';
        subtitle.textContent = 'It will change how the next waves play.';

        this.cards = document.createElement('div');
        this.cards.className = 'relic-grid';

        this.element.appendChild(kicker);
        this.element.appendChild(title);
        this.element.appendChild(subtitle);
        this.element.appendChild(this.cards);

        parent.appendChild(this.element);
        this.onPick = onPick;
    }

    show(relics = []) {
        this.cards.innerHTML = '';
        relics.forEach(relic => {
            const card = document.createElement('button');
            card.className = 'relic-card';
            card.dataset.id = relic.id;
            card.style.setProperty('--relic-color', relic.color || '#FFD75E');

            const iconWrap = document.createElement('div');
            iconWrap.className = 'relic-icon-wrap';
            const icon = document.createElement('img');
            icon.className = 'relic-icon';
            icon.src = img(relic.icon || '/img/icons/ui/star_gold.png');
            iconWrap.appendChild(icon);
            card.appendChild(iconWrap);

            const tag = document.createElement('div');
            tag.className = 'relic-tag';
            tag.textContent = 'RELIC';
            card.appendChild(tag);

            const name = document.createElement('div');
            name.className = 'relic-name';
            name.textContent = relic.name;
            card.appendChild(name);

            const desc = document.createElement('div');
            desc.className = 'relic-desc';
            desc.textContent = relic.description;
            card.appendChild(desc);

            card.onclick = () => this.onPick?.(relic.id);
            this.cards.appendChild(card);
        });

        this.element.style.display = 'flex';
    }

    hide() {
        this.element.style.display = 'none';
    }
}
