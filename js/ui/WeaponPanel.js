/**
 * Collapsible weapon display panel
 */
export class WeaponPanel {
    constructor() {
        this.element = document.createElement('div');
        this.element.className = 'weapon-panel';
        this.expandedWeapons = new Set();
    }

    update(weapons, player) {
        if (!weapons || weapons.length === 0) {
            this.element.innerHTML = '<div class="no-weapons">No weapons equipped</div>';
            return;
        }

        this.element.innerHTML = weapons.map((w, i) => {
            const isExpanded = this.expandedWeapons.has(i);
            const baseStats = w.getStats();
            // Mapped stats include player stats + weapon effects (AoE, DoT, etc.)
            const mappedStats = (typeof w.getMappedStats === 'function') ? w.getMappedStats() : baseStats;
            
            // For display:
            // - "Base" rows show raw weapon config
            // - "Effective" rows show mapped values (already including player stats & effects)
            const stats = mappedStats;
            const effectiveDamage = stats.damage || 0;
            const effectiveCooldown = stats.cooldown || 0;
            const effectiveRange = stats.range || 0;

            const headerHTML = `
                <div class="weapon-header" data-weapon-index="${i}">
                    <div class="weapon-title">${w.name} (Lvl ${w.level})</div>
                    <div class="weapon-toggle">${isExpanded ? '▼' : '▶'}</div>
                </div>
                <div class="weapon-progress-bg">
                    <div class="weapon-progress-bar" data-weapon-index="${i}"></div>
                </div>
            `;

            if (!isExpanded) {
                return `<div class="weapon-slot" data-index="${i}">${headerHTML}</div>`;
            }

            const detailsHTML = `
                <div class="weapon-details">
                    <div class="weapon-stat-row"><span>Type:</span><span>${w.type}</span></div>
                    <div class="weapon-stat-row"><span>Base Damage:</span><span>${(baseStats.damage || 0).toFixed(1)}</span></div>
                    <div class="weapon-stat-row"><span>Effective Damage:</span><span>${effectiveDamage.toFixed(1)}</span></div>
                    <div class="weapon-stat-row"><span>Cooldown:</span><span>${effectiveCooldown.toFixed(2)}s</span></div>
                    ${stats.range ? `<div class="weapon-stat-row"><span>Range:</span><span>${effectiveRange.toFixed(1)}</span></div>` : ''}
                    ${stats.count ? `<div class="weapon-stat-row"><span>Projectiles:</span><span>${stats.count}</span></div>` : ''}
                    ${(stats.piercing || 0) ? `<div class="weapon-stat-row"><span>Piercing:</span><span>${stats.piercing > 0 ? stats.piercing : 'Yes'}</span></div>` : ''}
                    ${(stats.aoeRadius || 0) ? `<div class="weapon-stat-row"><span>AoE Radius:</span><span>${stats.aoeRadius.toFixed(1)}</span></div>` : ''}
                    ${(stats.aoeDamage || 0) ? `<div class="weapon-stat-row"><span>AoE Damage:</span><span>${stats.aoeDamage.toFixed(1)}</span></div>` : ''}
                    ${(stats.dotDamage || 0) ? `<div class="weapon-stat-row"><span>DoT Damage:</span><span>${stats.dotDamage.toFixed(1)}/s</span></div>` : ''}
                    ${(stats.dotDuration || 0) ? `<div class="weapon-stat-row"><span>DoT Duration:</span><span>${stats.dotDuration.toFixed(1)}s</span></div>` : ''}
                </div>
            `;

            return `<div class="weapon-slot expanded" data-index="${i}">${headerHTML}${detailsHTML}</div>`;
        }).join('');

        // Attach click handlers
        this.element.querySelectorAll('.weapon-header').forEach(header => {
            header.onclick = () => {
                const idx = parseInt(header.dataset.weaponIndex);
                if (this.expandedWeapons.has(idx)) {
                    this.expandedWeapons.delete(idx);
                } else {
                    this.expandedWeapons.add(idx);
                }
                this.update(weapons, player);
            };
        });

        // Update progress bars
        weapons.forEach((w, i) => {
            const bar = this.element.querySelector(`.weapon-progress-bar[data-weapon-index="${i}"]`);
            if (bar) {
                const progress = w.getCycleProgress?.() || 0;
                const state = w.getCycleState?.() || 'cooldown';
                
                if (state === 'active') {
                    bar.style.width = `${progress * 100}%`;
                    bar.style.backgroundColor = '#ffcc00';
                } else {
                    bar.style.width = `${(1 - progress) * 100}%`;
                    bar.style.backgroundColor = '#4CAF50';
                }
            }
        });
    }
}