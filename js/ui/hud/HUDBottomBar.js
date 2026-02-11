const STAT_FORMATTERS = {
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
    knockback: (v) => `${(v * 100).toFixed(0)}%`,
    pickupRadius: (v) => v.toFixed(1)
};

const STAT_ICONS = {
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

const PERCENTAGE_STATS = [
    'damageMult', 'luck', 'attackSpeed', 'dodge', 'range',
    'critChance', 'critDamage', 'aoeRadius', 'aoeDamage',
    'dotDamage', 'dotDuration', 'vampirism', 'knockback'
];

const WEAPON_FIELDS_CONFIG = {
    common: [
        { label: "Damage", key: "damage", fmt: (v) => v.toFixed(1), triggers: ['damageMult', 'maxHealth', 'vampirism'] },
        { label: "Cooldown", key: "cooldown", fmt: (v) => v.toFixed(2) + 's', triggers: ['attackSpeed'] },
        { label: "Range", key: "range", fmt: (v) => v.toFixed(1), triggers: ['range'] },
        { label: "Projectiles", key: "count", fmt: (v) => v, triggers: [] },
        { label: "AoE", key: "aoeRadius", fmt: (v) => v > 0 ? "ON" : "OFF", triggers: ['aoeRadius'] },
        { label: "DoT", key: "dotDamage", fmt: (v) => v > 0 ? "ON" : "OFF", triggers: ['dotDamage'] },
        { label: "Lingering", key: "zoneSize", fmt: (v, stats) => v > 0 ? "ON" : "OFF", triggers: ['aoeRadius', 'dotDuration'] },
        { label: "Chaining", key: "chains", fmt: (v) => v > 0 ? v : "OFF", triggers: [] },
        { label: "Piercing", key: "piercing", fmt: (v) => v > 0 ? v : "OFF", triggers: [] }
    ],
    ground: [
        { label: "Area Length", key: "range", fmt: (v) => v.toFixed(1), triggers: ['range', 'moveSpeed', 'pickupRadius'] },
        { label: "Area Width", key: "aoeRadius", fmt: (v) => v.toFixed(1), triggers: ['aoeRadius'] },
        { label: "Tick Rate", key: "hitInterval", fmt: (v) => (1 / v).toFixed(2) + '/s', triggers: ['dotDamage', 'attackSpeed'] },
        { label: "Area Duration", key: "duration", fmt: (v) => v.toFixed(1) + 's', triggers: ['dotDuration'] }
    ],
    orbiting: [
        { label: "Blade Length", key: "range", fmt: (v) => v.toFixed(1), triggers: ['range', 'pickupRadius', 'moveSpeed'] },
        { label: "Spin Speed", key: "speed", fmt: (v) => v.toFixed(1), triggers: ['attackSpeed', 'moveSpeed'] }
    ],
    aura: [
        { label: "Radius", key: "range", fmt: (v) => v.toFixed(1), triggers: ['range', 'aoeRadius', 'pickupRadius'] },
        { label: "Tick Rate", key: "hitInterval", fmt: (v) => (1 / v).toFixed(2) + '/s', triggers: ['dotDamage', 'attackSpeed'] },
        { label: "Duration", key: "duration", fmt: (v) => v.toFixed(1) + 's', triggers: ['dotDuration'] }
    ],
    nova: [
        { label: "Radius", key: "range", fmt: (v) => v.toFixed(1), triggers: ['range', 'aoeRadius', 'pickupRadius'] },
        { label: "Splash Dmg", key: "aoeDamage", fmt: (v) => v.toFixed(1), triggers: ['aoeDamage', 'damageMult'] }
    ],
    projectile: [
        { label: "Range", key: "range", fmt: (v) => v.toFixed(1), triggers: ['range', 'pickupRadius', 'moveSpeed'] },
        { label: "Projectiles", key: "count", fmt: (v) => v, triggers: ['piercing'] },
        { label: "Piercing", key: "piercing", fmt: (v) => v ? 'Yes' : 'No', triggers: ['piercing'] }
    ]
};

export class HUDBottomBar {
    constructor(parent) {
        this.element = document.createElement('div');
        this.element.className = 'hud-bottom-bar';
        
        // Tab controls
        this.tabControls = document.createElement('div');
        this.tabControls.className = 'hud-tabs';
        
        this.statsTab = document.createElement('button');
        this.statsTab.className = 'hud-tab active';
        this.statsTab.innerHTML = '<img src="/img/icons/ui/stats.png" class="tab-icon"> Stats';
        this.statsTab.onclick = () => this.switchTab('stats');

        this.attackTabs = [];
        for (let i = 0; i < 2; i++) {
            const tab = document.createElement('button');
            tab.className = 'hud-tab';
            tab.innerHTML = `<img src="/img/icons/ui/axe.png" class="tab-icon"><span class="tab-label">Atk ${i + 1}</span><div class="tab-progress"></div>`;
            tab.onclick = () => this.switchTab(`weapon-${i}`);
            this.tabControls.appendChild(tab);
            this.attackTabs.push({
                element: tab,
                progressBar: tab.querySelector('.tab-progress'),
                label: tab.querySelector('.tab-label')
            });
        }
        
        this.collapseBtn = document.createElement('button');
        this.collapseBtn.className = 'hud-collapse-btn';
        this.collapseBtn.innerHTML = '<img src="/img/icons/ui/arrow_up_green.png" class="collapse-icon">';
        this.collapseBtn.onclick = () => this.toggleCollapse();
        
        this.tabControls.appendChild(this.statsTab);
        this.tabControls.appendChild(this.collapseBtn);
        
        // Panels
        this.statsPanel = document.createElement('div');
        this.statsPanel.className = 'stats-panel';
        this.weaponSlots = document.createElement('div');
        this.weaponSlots.className = 'weapon-slots';
        
        this.element.appendChild(this.tabControls);
        this.element.appendChild(this.statsPanel);
        this.element.appendChild(this.weaponSlots);
        parent.appendChild(this.element);

        this.currentTab = 'stats';
        this.isCollapsed = false;
        this.lastStatsSignature = '';
        this._lastWeaponContentSignature = '';
        
        this.updateVisibility();
    }

    switchTab(tab) {
        this.currentTab = tab;
        if (this.isCollapsed) {
            this.toggleCollapse(false);
        }
        this.statsTab.classList.toggle('active', tab === 'stats');
        this.attackTabs.forEach((t, i) => {
            t.element.classList.toggle('active', tab === `weapon-${i}`);
        });
        this.updateVisibility();
    }

    toggleCollapse(forceValue) {
        this.isCollapsed = (forceValue !== undefined) ? forceValue : !this.isCollapsed;
        this.element.classList.toggle('collapsed', this.isCollapsed);
        // collapseBtn icon rotates via CSS
        this.updateVisibility();
    }

    updateVisibility() {
        if (this.isCollapsed) {
            this.statsPanel.style.display = 'none';
            this.weaponSlots.style.display = 'none';
        } else {
            this.statsPanel.style.display = this.currentTab === 'stats' ? 'grid' : 'none';
            const isWeaponTab = this.currentTab.startsWith('weapon-');
            this.weaponSlots.style.display = isWeaponTab ? 'flex' : 'none';
        }
    }

    renderStats(player, previewChanges = null) {
        if (!player || !player.stats) return;
        const s = player.stats;

        const signature = [
            s.maxHealth, s.damageMult, s.luck, s.moveSpeed, s.attackSpeed,
            s.dodge, s.range, s.critChance, s.critDamage, s.piercing,
            s.aoeRadius, s.aoeDamage, s.dotDamage, s.dotDuration,
            s.vampirism, s.knockback, s.pickupRadius,
            previewChanges ? JSON.stringify(previewChanges) : ''
        ].join('|');

        if (signature === this.lastStatsSignature && !previewChanges) return;
        this.lastStatsSignature = signature;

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

        this.statsPanel.innerHTML = html;

        // Auto-scroll to highlighted stat if one exists
        if (previewChanges) {
            requestAnimationFrame(() => {
                const highlighted = this.statsPanel.querySelector('.stat-row.highlighted');
                if (highlighted) {
                    highlighted.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            });
        }
    }

    updateWeapons(weapons = [], player, previewChanges = null) {
        const activeWeaponIdx = this.currentTab.startsWith('weapon-') ? parseInt(this.currentTab.split('-')[1]) : -1;
        
        this.attackTabs.forEach((tab, i) => {
            const weapon = Array.isArray(weapons) ? weapons[i] : null;
            const bar = tab.progressBar;
            
            if (weapon) {
                tab.element.style.opacity = '1';
                tab.element.style.pointerEvents = 'auto';
                tab.label.textContent = `Atk ${i + 1}`;
                
                const progress = weapon.getCycleProgress?.() || 0;
                const state = weapon.getCycleState?.() || 'cooldown';
                
                if (state === 'active') {
                    bar.style.width = `${progress * 100}%`;
                    bar.style.backgroundColor = '#ffcc00';
                } else {
                    bar.style.width = `${(1 - progress) * 100}%`;
                    bar.style.backgroundColor = '#33DD22';
                }

                if (i === activeWeaponIdx) {
                    const effectsStr = weapon.effects ? JSON.stringify(weapon.effects) : '';
                    const signature = `${weapon.id}-${weapon.level}-${this.currentTab}-${effectsStr}-${weapon.enabled}-${previewChanges ? JSON.stringify(previewChanges) : ''}`;
                    if (this._lastWeaponContentSignature !== signature) {
                        this._lastWeaponContentSignature = signature;
                        this.renderWeaponDetails(weapon, player, previewChanges);
                    }
                }
            } else {
                tab.element.style.opacity = '0.3';
                tab.element.style.pointerEvents = 'none';
                tab.label.textContent = 'Empty';
                bar.style.width = '0%';
                if (i === activeWeaponIdx) {
                    this.weaponSlots.innerHTML = '<div class="no-weapons">Empty Slot</div>';
                    this._lastWeaponContentSignature = 'empty';
                }
            }
        });
    }

    renderWeaponDetails(weapon, player, previewChanges = null) {
        const pStats = player ? player.stats : {};
        const getWeaponMapped = (ps) => {
            const original = weapon.owner.stats;
            weapon.owner.stats = ps;
            const m = weapon.getMappedStats();
            weapon.owner.stats = original;
            return m;
        };

        const currentMapped = getWeaponMapped(pStats);
        let previewMapped = null;
        let affectedStatKeys = new Set();
        if (previewChanges) {
            const simulated = { ...pStats };
            for (const key in previewChanges) {
                simulated[key] += previewChanges[key];
                affectedStatKeys.add(key);
            }
            previewMapped = getWeaponMapped(simulated);
        }

        const renderRow = (label, key, formatter, triggers) => {
            const curVal = currentMapped[key];
            const isAffected = triggers.some(t => affectedStatKeys.has(t)) || affectedStatKeys.has('damageMult');
            let valueHtml = `<span>${formatter(curVal, currentMapped)}</span>`;
            let rowClass = "weapon-stat-row";

            if (isAffected && previewMapped) {
                const newVal = previewMapped[key];
                if (Math.abs(newVal - curVal) > 0.0001) {
                    const diff = newVal - curVal;
                    const diffStr = (diff > 0 ? '+' : '') + (Number.isInteger(diff) ? diff : diff.toFixed(2));
                    valueHtml = `<span class="stat-preview">${formatter(newVal, previewMapped)} <span class="stat-delta">(${diffStr})</span></span>`;
                    rowClass += " highlighted";
                }
            }
            return `<div class="${rowClass}"><span>${label}:</span>${valueHtml}</div>`;
        };

        const fields = [
            ...WEAPON_FIELDS_CONFIG.common.map(f => ({ ...f, isDynamic: true })),
            { label: "Trail", key: "trail", fmt: (v) => v ? "ON" : "OFF", triggers: [], isDynamic: true },
            { label: "Aura", key: "aura", fmt: (v) => v ? "ON" : "OFF", triggers: [], isDynamic: true }
        ];

        const rows = fields.map(f => f.isDynamic ? renderRow(f.label, f.key, f.fmt, f.triggers) : `<div class="weapon-stat-row"><span>${f.label}:</span><span>${f.val}</span></div>`);

        const isEnabled = (weapon.enabled === undefined) ? true : weapon.enabled;
        this.weaponSlots.innerHTML = `
            <div class="weapon-slot" style="border:none; background:transparent; width: 100%;">
                <div class="weapon-header-row">
                    <div class="weapon-title" style="font-size: 1.2em;">${weapon.name} (Lvl ${weapon.level})</div>
                    <button class="ui-btn weapon-toggle-btn" id="weapon-toggle-btn" style="background: ${isEnabled ? '#33DD22' : '#777'};">
                        ${isEnabled ? 'ENABLED' : 'DISABLED'}
                    </button>
                </div>
                <div class="weapon-details" style="background: transparent; border: none; padding: 0;">
                    ${rows.join('')}
                </div>
            </div>
        `;

        // Wire up toggle button to flip weapon.enabled and refresh UI
        const btn = this.weaponSlots.querySelector('#weapon-toggle-btn');
        if (btn) {
            btn.onclick = () => {
                weapon.enabled = !((weapon.enabled === undefined) ? true : weapon.enabled);
                // Re-render the weapon details to reflect new state
                const signature = `${weapon.id}-${weapon.level}-${this.currentTab}-${previewChanges ? JSON.stringify(previewChanges) : ''}-${weapon.enabled}`;
                this._lastWeaponContentSignature = signature;
                this.renderWeaponDetails(weapon, player, previewChanges);
                // Also refresh top-bar attack tabs/progress so state is consistent
                // (we assume HUDBottomBar.updateWeapons will be called externally, but call update here to be safe)
                this.updateVisibility();
            };
        }
    }
}