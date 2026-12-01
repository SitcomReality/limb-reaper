import { img } from '../utils/AssetManager.js';

/**
 * The two doors between waves. One choice, next wave only.
 */
export class OmenScreen {
    constructor(parent, onPick) {
        this.element = document.createElement('div');
        this.element.id = 'omen-screen';
        this.element.className = 'omen-screen';

        const kicker = document.createElement('div');
        kicker.className = 'omen-kicker';
        kicker.textContent = 'THE FIELD CHANGES';

        const title = document.createElement('h2');
        title.className = 'screen-title omen-title';
        title.textContent = 'CHOOSE THE NEXT WAVE';

        const subtitle = document.createElement('div');
        subtitle.className = 'omen-subtitle';
        subtitle.textContent = 'One door. For the next wave only.';

        this.cards = document.createElement('div');
        this.cards.className = 'omen-grid';

        this.element.appendChild(kicker);
        this.element.appendChild(title);
        this.element.appendChild(subtitle);
        this.element.appendChild(this.cards);

        parent.appendChild(this.element);
        this.onPick = onPick;
    }

    show(omens = []) {
        this.cards.innerHTML = '';
        omens.forEach(omen => {
            const card = document.createElement('button');
            card.className = 'omen-card';
            card.dataset.id = omen.id;
            card.style.setProperty('--omen-color', omen.color || '#FFB86B');

            const iconWrap = document.createElement('div');
            iconWrap.className = 'omen-icon-wrap';
            const icon = document.createElement('img');
            icon.className = 'omen-icon';
            icon.src = img(omen.icon || '/img/icons/ui/questionmark.png');
            iconWrap.appendChild(icon);
            card.appendChild(iconWrap);

            const name = document.createElement('div');
            name.className = 'omen-name';
            name.textContent = omen.name;
            card.appendChild(name);

            const desc = document.createElement('div');
            desc.className = 'omen-desc';
            desc.textContent = omen.description;
            card.appendChild(desc);

            const tag = document.createElement('div');
            tag.className = 'omen-tag';
            tag.textContent = 'ONE WAVE';
            card.appendChild(tag);

            card.onclick = () => this.onPick?.(omen.id);
            this.cards.appendChild(card);
        });

        this.element.style.display = 'flex';
    }

    hide() {
        this.element.style.display = 'none';
    }
}
