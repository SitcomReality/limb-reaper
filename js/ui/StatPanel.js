/**
 * Reusable stat display panel component
 */
export class StatPanel {
    constructor() {
        this.element = document.createElement('div');
        this.element.className = 'stat-panel';
        this.lastStatsSignature = '';
    }

    update(player, previewChanges = null) {
        if (!player || !player.stats) return;
        const s = player.stats;

        const signature = [
            s.maxHealth, s.damageMult, s.luck, s.moveSpeed, s.attackSpeed,
            s.dodge, s.range, s.critChance, s.critDamage, s.piercing,
            s.aoeRadius, s.aoeDamage, s.dotDamage, s.dotDuration,
            s.vampirism, s.knockback, s.pickupRadius, previewChanges ? JSON.stringify(previewChanges) : ''
        ].join('|');

        if (signature === this.lastStatsSignature) return;
        this.lastStatsSignature = signature;

        const icons = {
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

        const formatters = {
            maxHealth: (v) => Math.floor(v),
            damageMult: (v) => `${(v * 100).toFixed(0)}%`,
            luck: (v) => `${(v * 100).toFixed(0)}%`,
            moveSpeed: (v) => v.toFixed(1),
            attackSpeed: (v) => `${(v * 100).toFixed(0)}%`,
            dodge: (v) => `${(v * 100).toFixed(0)}%`,
            range: (v) => `${(v * 100).toFixed(0)}%`,
            critChance: (v) => `${(v * 100).toFixed(0)}%`,
            critDamage: (v) => `${(v * 100).toFixed(0)}%`,
            piercing: (v) => v,
            aoeRadius: (v) => `${(v * 100).toFixed(0)}%`,
            aoeDamage: (v) => `${(v * 100).toFixed(0)}%`,
            dotDamage: (v) => `${(v * 100).toFixed(0)}%`,
            dotDuration: (v) => `${(v * 100).toFixed(0)}%`,
            vampirism: (v) => `${(v * 100).toFixed(0)}%`,
            knockback: (v) => v.toFixed(2),
            pickupRadius: (v) => v.toFixed(1)
        };

        this.element.innerHTML = Object.entries(icons).map(([key, iconPath]) => {
            const currentVal = s[key];
            const preview = previewChanges && previewChanges[key];
            const format = formatters[key];
            
            if (preview !== undefined && preview !== null) {
                const newVal = currentVal + preview;
                let deltaText;
                if (typeof preview === 'number') {
                    deltaText = (Math.abs(preview % 1) < 1e-9) ? preview.toFixed(0) : preview.toFixed(2);
                } else {
                    deltaText = String(preview);
                }

                return `
                    <div class="stat-row highlighted">
                        <img src="${iconPath}" class="stat-icon" title="${key}">
                        <span class="stat-preview">${format(newVal)} <span class="stat-delta">(+${deltaText})</span></span>
                    </div>
                `;
            }
            
            return `
                <div class="stat-row">
                    <img src="${iconPath}" class="stat-icon" title="${key}"><span>${format(currentVal)}</span>
                </div>
            `;
        }).join('');
    }
}