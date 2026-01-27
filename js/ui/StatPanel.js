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
            s.vampirism, s.knockback, previewChanges ? JSON.stringify(previewChanges) : ''
        ].join('|');

        if (signature === this.lastStatsSignature) return;
        this.lastStatsSignature = signature;

        const stats = [
            { label: 'Max Health', key: 'maxHealth', format: (v) => Math.floor(v) },
            { label: 'Damage Mult', key: 'damageMult', format: (v) => `${(v * 100).toFixed(0)}%` },
            { label: 'Luck', key: 'luck', format: (v) => `${(v * 100).toFixed(0)}%` },
            { label: 'Move Speed', key: 'moveSpeed', format: (v) => v.toFixed(1) },
            { label: 'Attack Speed', key: 'attackSpeed', format: (v) => `${(v * 100).toFixed(0)}%` },
            { label: 'Dodge', key: 'dodge', format: (v) => `${(v * 100).toFixed(0)}%` },
            { label: 'Range', key: 'range', format: (v) => `${(v * 100).toFixed(0)}%` },
            { label: 'Crit Chance', key: 'critChance', format: (v) => `${(v * 100).toFixed(0)}%` },
            { label: 'Crit Damage', key: 'critDamage', format: (v) => `${(v * 100).toFixed(0)}%` },
            { label: 'Piercing', key: 'piercing', format: (v) => v },
            { label: 'AoE Radius', key: 'aoeRadius', format: (v) => `${(v * 100).toFixed(0)}%` },
            { label: 'AoE Damage', key: 'aoeDamage', format: (v) => `${(v * 100).toFixed(0)}%` },
            { label: 'DoT Damage', key: 'dotDamage', format: (v) => `${(v * 100).toFixed(0)}%` },
            { label: 'DoT Duration', key: 'dotDuration', format: (v) => `${(v * 100).toFixed(0)}%` },
            { label: 'Vampirism', key: 'vampirism', format: (v) => `${(v * 100).toFixed(0)}%` },
            { label: 'Knockback', key: 'knockback', format: (v) => v.toFixed(2) }
        ];

        this.element.innerHTML = stats.map(({ label, key, format }) => {
            const currentVal = s[key];
            const preview = previewChanges && previewChanges[key];
            
            if (preview !== undefined && preview !== null) {
                const newVal = currentVal + preview;
                // Format delta text sensibly for numbers, otherwise fall back to string
                let deltaText;
                if (typeof preview === 'number') {
                    // Show integers without decimals, floats with up to 2 decimals
                    deltaText = (Math.abs(preview % 1) < 1e-9) ? preview.toFixed(0) : preview.toFixed(2);
                } else {
                    deltaText = String(preview);
                }

                return `
                    <div class="stat-row">
                        <span>${label}</span>
                        <span class="stat-preview">${format(newVal)} <span class="stat-delta">(+${deltaText})</span></span>
                    </div>
                `;
            }
            
            return `
                <div class="stat-row">
                    <span>${label}</span><span>${format(currentVal)}</span>
                </div>
            `;
        }).join('');
    }
}