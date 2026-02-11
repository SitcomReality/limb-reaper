import { CHARACTER_TYPES } from '../player/CharacterConfigs.js';

export class CharacterSelectScreen {
    constructor(parent, onSelect) {
        this.element = document.createElement('div');
        this.element.id = 'character-select';
        this.element.className = 'character-select';

        const title = document.createElement('h1');
        title.textContent = 'Choose Your Fighter';
        title.className = 'screen-title';
        this.element.appendChild(title);

        const scrollContainer = document.createElement('div');
        scrollContainer.className = 'char-scroll-container';

        const buttonContainer = document.createElement('div');
        buttonContainer.className = 'char-grid';

        const STAT_ICONS = {
            maxHealth: '/img/icons/heart.png',
            damageMult: '/img/icons/bicep.png',
            moveSpeed: '/img/icons/skip.png',
            attackSpeed: '/img/icons/lightning_blue.png',
            knockback: '/img/icons/hammer.png',
            vampirism: '/img/icons/heart_broken.png',
            critChance: '/img/icons/target_red.png',
            critDamage: '/img/icons/target_gold.png',
            piercing: '/img/icons/sword.png',
            dotDamage: '/img/icons/clock_gold.png',
            dotDuration: '/img/icons/clock_red.png',
            aoeRadius: '/img/icons/cloud.png'
        };

        Object.keys(CHARACTER_TYPES).forEach(id => {
            const config = CHARACTER_TYPES[id];
            const button = document.createElement('button');
            button.className = 'char-card';
            button.style.setProperty('--accent', config.appearance.accentColor);
            
            const glow = document.createElement('div');
            glow.className = 'char-glow';
            
            const name = document.createElement('div');
            name.textContent = config.name;
            name.className = 'char-name';
            
            const shortDesc = document.createElement('div');
            shortDesc.textContent = config.shortDesc || config.description;
            shortDesc.className = 'char-short-desc';

            // Weapon display
            const weaponDiv = document.createElement('div');
            weaponDiv.className = 'char-weapon';
            const weaponName = config.weaponClass ? (new config.weaponClass({ stats: {} }, null)).name : "Dual Projectiles";
            weaponDiv.innerHTML = `<img src="/img/icons/ui/star_blue.png" class="char-stat-icon"> ${weaponName}`;

            // Best stats display
            const statsDiv = document.createElement('div');
            statsDiv.className = 'char-stats';
            if (config.bestStats) {
                config.bestStats.forEach(statKey => {
                    const icon = STAT_ICONS[statKey];
                    if (icon) {
                        const img = document.createElement('img');
                        img.src = icon;
                        img.className = 'char-stat-icon';
                        img.title = statKey;
                        statsDiv.appendChild(img);
                    }
                });
            }
            
            button.appendChild(glow);
            button.appendChild(name);
            button.appendChild(shortDesc);
            button.appendChild(weaponDiv);
            button.appendChild(statsDiv);
            button.onclick = () => onSelect(id);
            
            buttonContainer.appendChild(button);
        });

        scrollContainer.appendChild(buttonContainer);
        this.element.appendChild(scrollContainer);
        parent.appendChild(this.element);
    }

    show() {
        this.element.style.display = 'flex';
    }

    hide() {
        this.element.style.display = 'none';
    }
}