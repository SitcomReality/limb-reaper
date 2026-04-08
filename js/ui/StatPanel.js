import { STAT_ICONS, STAT_FORMATTERS } from './hud/HUDConstants.js';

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

        const icons = STAT_ICONS;
        const formatters = STAT_FORMATTERS;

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
                    <div class="stat-row">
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