import { STAT_FORMATTERS, STAT_ICONS, PERCENTAGE_STATS } from './HUDConstants.js';

export class HUDStatsPanel {
    constructor(parent) {
        this.element = document.createElement('div');
        this.element.className = 'stats-panel';
        parent.appendChild(this.element);
        this.lastSignature = '';
    }

    render(player, previewChanges = null) {
        if (!player || !player.stats) return;
        const s = player.stats;

        const signature = [
            s.maxHealth, s.damageMult, s.luck, s.moveSpeed, s.attackSpeed,
            s.dodge, s.range, s.critChance, s.critDamage, s.piercing,
            s.aoeRadius, s.aoeDamage, s.dotDamage, s.dotDuration,
            s.vampirism, s.knockback, s.pickupRadius,
            previewChanges ? JSON.stringify(previewChanges) : ''
        ].join('|');

        if (signature === this.lastSignature && !previewChanges) return;
        this.lastSignature = signature;

        let html = '';
        for (const [key, iconPath] of Object.entries(STAT_ICONS)) {
            const current = s[key];
            const change = previewChanges ? previewChanges[key] : null;
            const fmt = STAT_FORMATTERS[key];
            
            let valueHtml = `<span>${fmt(current)}</span>`;
            let rowClass = 'stat-row';

            if (change !== undefined && change !== null) {
                const newVal = current + change;
                const isPct = PERCENTAGE_STATS.includes(key);
                const deltaVal = isPct ? (change * 100) : change;
                const deltaStr = (change > 0 ? '+' : '') + (isPct ? deltaVal.toFixed(0) + '%' : (Number.isInteger(change) ? change : change.toFixed(1)));
                valueHtml = `<span class="stat-preview">${fmt(newVal)} <span class="stat-delta">(${deltaStr})</span></span>`;
                rowClass += ' highlighted';
            }

            html += `<div class="${rowClass}"><img src="${iconPath}" class="stat-icon" title="${key}">${valueHtml}</div>`;
        }

        this.element.innerHTML = html;

        if (previewChanges) {
            requestAnimationFrame(() => {
                const highlighted = this.element.querySelector('.stat-row.highlighted');
                if (highlighted) {
                    highlighted.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            });
        }
    }

    show() { this.element.style.display = 'grid'; }
    hide() { this.element.style.display = 'none'; }
}