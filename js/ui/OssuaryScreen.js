import { img } from '../utils/AssetManager.js';
import { buildBoons } from '../player/Boons.js';
import { RELICS } from '../build/Relics.js';
import { ENEMY_TYPES } from '../enemies/data/EnemyConfigs.js';

const ENEMY_LABELS = Object.fromEntries(
    Object.entries(ENEMY_TYPES).map(([id, cfg]) => [id, cfg.name || id])
);

/**
 * The Ossuary: records, the gallery, and teeth unlocks.
 * Teeth buy variety only — no unlock makes a run stronger.
 */
export class OssuaryScreen {
    constructor(parent, onBack, onUnlock) {
        this.onBack = onBack;
        this.onUnlock = onUnlock;
        this.meta = null;

        this.element = document.createElement('div');
        this.element.id = 'ossuary-screen';
        this.element.className = 'ossuary-screen';

        this.header = document.createElement('div');
        this.header.className = 'ossuary-header';

        const kicker = document.createElement('div');
        kicker.className = 'ossuary-kicker';
        kicker.textContent = 'WHAT THE NIGHT LEFT BEHIND';

        const title = document.createElement('h1');
        title.className = 'ossuary-title';
        title.textContent = 'THE OSSUARY';

        this.teethLine = document.createElement('div');
        this.teethLine.className = 'ossuary-teeth';

        this.header.appendChild(kicker);
        this.header.appendChild(title);
        this.header.appendChild(this.teethLine);

        this.body = document.createElement('div');
        this.body.className = 'ossuary-body';

        this.backBtn = document.createElement('button');
        this.backBtn.className = 'ui-btn ossuary-back';
        this.backBtn.textContent = 'BACK TO THE DOOR';
        this.backBtn.onclick = () => this.onBack?.();

        this.element.appendChild(this.header);
        this.element.appendChild(this.body);
        this.element.appendChild(this.backBtn);

        parent.appendChild(this.element);
    }

    show(meta) {
        this.meta = meta;
        this.element.style.display = 'flex';
        this.render();
    }

    refresh() {
        if (this.meta) this.render();
    }

    render() {
        const meta = this.meta;
        const data = meta?.data || {};
        this.teethLine.innerHTML = `<img src="${img('/img/icons/ui/skull_cream.png')}" class="hud-icon-sm"> ${meta?.teeth || 0} GOLD TEETH`;

        this.body.innerHTML = '';

        const records = document.createElement('section');
        records.className = 'ossuary-section ossuary-records';
        records.innerHTML = `
            <h2>RECORDS</h2>
            <div class="ossuary-record-grid">
                <div><span>Runs</span><b>${data.runs || 0}</b></div>
                <div><span>Victories</span><b>${data.victories || 0}</b></div>
                <div><span>Best wave</span><b>${data.bestWave || 0} / 9</b></div>
                <div><span>Best kills</span><b>${data.bestKills || 0}</b></div>
                <div><span>Total kills</span><b>${data.totalKills || 0}</b></div>
                <div><span>Total meat</span><b>${data.totalMeat || 0}</b></div>
                <div><span>Heads taken</span><b>${data.totalHeads || 0}</b></div>
                <div><span>Limbs taken</span><b>${data.totalLimbs || 0}</b></div>
            </div>
        `;
        this.body.appendChild(records);

        const gallery = document.createElement('section');
        gallery.className = 'ossuary-section ossuary-gallery';
        const galleryEntries = Object.entries(data.gallery || {})
            .sort((a, b) => b[1] - a[1]);
        const galleryHtml = galleryEntries.length
            ? galleryEntries.map(([type, count]) => `
                <div class="gallery-row"><span>${ENEMY_LABELS[type] || type}</span><b>${count}</b></div>
            `).join('')
            : '<div class="ossuary-empty">No specimens yet. The gallery fills as you cut.</div>';
        gallery.innerHTML = `<h2>GALLERY</h2><div class="gallery-list">${galleryHtml}</div>`;
        this.body.appendChild(gallery);

        const unlocks = document.createElement('section');
        unlocks.className = 'ossuary-section ossuary-unlocks';
        unlocks.innerHTML = '<h2>UNLOCKS</h2><p class="ossuary-blurb">Teeth buy new things to play with. They never buy power.</p>';

        unlocks.appendChild(this.renderUnlockGroup('BOONS', buildBoons().map(boon => ({
            id: boon.key,
            name: boon.name,
            description: boon.shortDesc || boon.description,
            cost: boon.unlockCost || 0,
            icon: '/img/icons/ui/star_green.png'
        })), 'boons'));

        unlocks.appendChild(this.renderUnlockGroup('RELICS', Object.values(RELICS).map(relic => ({
            id: relic.id,
            name: relic.name,
            description: relic.description,
            cost: relic.unlockCost || 0,
            icon: relic.icon
        })), 'relics'));

        this.body.appendChild(unlocks);
    }

    renderUnlockGroup(title, items, kind) {
        const group = document.createElement('div');
        group.className = 'unlock-group';

        const heading = document.createElement('h3');
        heading.textContent = title;
        group.appendChild(heading);

        const grid = document.createElement('div');
        grid.className = 'unlock-grid';

        items.forEach(item => {
            const purchased = this.meta?.hasUnlock(kind, item.id);
            const isDefault = item.cost === 0;
            const unlocked = purchased || isDefault;

            const card = document.createElement('div');
            card.className = 'unlock-card';
            if (unlocked) card.classList.add('unlocked');

            const icon = document.createElement('img');
            icon.className = 'unlock-icon';
            icon.src = img(item.icon || '/img/icons/ui/star_gold.png');
            card.appendChild(icon);

            const name = document.createElement('div');
            name.className = 'unlock-name';
            name.textContent = item.name;
            card.appendChild(name);

            const desc = document.createElement('div');
            desc.className = 'unlock-desc';
            desc.textContent = item.description;
            card.appendChild(desc);

            const action = document.createElement('button');
            action.className = 'ui-btn unlock-btn';
            if (unlocked) {
                action.textContent = isDefault && !purchased ? 'AVAILABLE' : 'UNLOCKED';
                action.disabled = true;
                action.style.opacity = '0.55';
            } else {
                action.textContent = `UNLOCK — ${item.cost} TEETH`;
                action.disabled = (this.meta?.teeth || 0) < item.cost;
                action.style.opacity = action.disabled ? '0.45' : '1';
                action.onclick = () => {
                    if (this.onUnlock?.(kind, item.id, item.cost)) {
                        this.render();
                    }
                };
            }
            card.appendChild(action);
            grid.appendChild(card);
        });

        group.appendChild(grid);
        return group;
    }

    hide() {
        this.element.style.display = 'none';
    }
}
