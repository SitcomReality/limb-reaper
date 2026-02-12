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
    aoeRadius: (v) => `${(v * 100).toFixed(0)}%`,
    aoeDamage: (v) => `${(v * 100).toFixed(0)}%`,
    dotDamage: (v) => `${(v * 100).toFixed(0)}%`,
    dotDuration: (v) => `${(v * 100).toFixed(0)}%`,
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
    aoeRadius: '/img/icons/cloud.png',
    aoeDamage: '/img/icons/cloud_thunderstorm.png',
    dotDamage: '/img/icons/clock_gold.png',
    dotDuration: '/img/icons/clock_red.png',
    knockback: '/img/icons/hammer.png',
    pickupRadius: '/img/icons/magnet.png'
};

const PERCENTAGE_STATS = [
    'damageMult', 'luck', 'attackSpeed', 'dodge', 'range',
    'critChance', 'critDamage', 'aoeRadius', 'aoeDamage',
    'dotDamage', 'dotDuration', 'knockback'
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

        const isEnabled = (weapon.enabled === undefined) ? true : weapon.enabled;
        
        // Build effects badge list
        const effectBadges = [];
        if (currentMapped.targeting) effectBadges.push({ label: 'Targeting', icon: '/img/icons/target_red.png', color: '#00E5FF' });
        if (currentMapped.aoeRadius > 0) effectBadges.push({ label: 'AoE', icon: '/img/icons/cloud.png', color: '#FF6600' });
        if (currentMapped.dotDamage > 0) effectBadges.push({ label: 'DoT', icon: '/img/icons/clock_gold.png', color: '#FFA500' });
        if (currentMapped.piercing > 0) effectBadges.push({ label: `Pierce x${currentMapped.piercing}`, icon: '/img/icons/sword.png', color: '#33DD22' });
        if (currentMapped.chains > 0) effectBadges.push({ label: `Chain x${currentMapped.chains}`, icon: '/img/icons/lightning_blue.png', color: '#FFF200' });
        if (currentMapped.trail) effectBadges.push({ label: 'Trail', icon: '/img/icons/skip.png', color: '#0070dd' });
        if (currentMapped.aura) effectBadges.push({ label: 'Aura', icon: '/img/icons/cloud_thunderstorm.png', color: '#a335ee' });
        if (currentMapped.zoneSize > 0) effectBadges.push({ label: 'Lingering', icon: '/img/icons/clock_red.png', color: '#ff8000' });
        if (currentMapped.lifesteal > 0) effectBadges.push({ label: 'Lifesteal', icon: '/img/icons/heart_broken.png', color: '#FF0099' });

        const effectsHtml = effectBadges.length > 0 ? effectBadges.map(e => `
            <div class="weapon-effect-badge" style="background: linear-gradient(135deg, ${e.color}22, ${e.color}11); border: 2px solid ${e.color}; border-radius: 8px; padding: 6px 10px; display: flex; align-items: center; gap: 6px; font-size: 0.85em; color: ${e.color};">
                <img src="${e.icon}" style="width: 18px; height: 18px; filter: drop-shadow(0 0 4px ${e.color});"> ${e.label}
            </div>
        `).join('') : '<div style="opacity: 0.5; font-style: italic; font-size: 0.9em;">No effects equipped</div>';

        const renderStat = (label, value, icon, isHighlight = false) => {
            const hlClass = isHighlight ? ' highlighted' : '';
            return `
                <div class="weapon-stat-card${hlClass}">
                    <img src="${icon}" class="weapon-stat-icon">
                    <div class="weapon-stat-value">${value}</div>
                    <div class="weapon-stat-label">${label}</div>
                </div>
            `;
        };

        const checkHighlight = (key, triggers) => {
            if (!previewMapped) return false;
            const isAffected = triggers.some(t => affectedStatKeys.has(t)) || affectedStatKeys.has('damageMult');
            if (!isAffected) return false;
            const curVal = currentMapped[key];
            const newVal = previewMapped[key];
            return Math.abs(newVal - curVal) > 0.0001;
        };

        const statsHtml = `
            ${renderStat('Damage', currentMapped.damage.toFixed(1), '/img/icons/bicep.png', checkHighlight('damage', ['damageMult']))}
            ${renderStat('Cooldown', currentMapped.cooldown.toFixed(2) + 's', '/img/icons/lightning_blue.png', checkHighlight('cooldown', ['attackSpeed']))}
            ${renderStat('Range', currentMapped.range.toFixed(1), '/img/icons/magnifying_glass.png', checkHighlight('range', ['range']))}
            ${currentMapped.count > 1 ? renderStat('Count', currentMapped.count, '/img/icons/target_gold.png') : ''}
        `;

        this.weaponSlots.innerHTML = `
            <div class="weapon-details-panel">
                <div class="weapon-header-row">
                    <div class="weapon-title">${weapon.name} <span style="opacity: 0.6; font-size: 0.8em;">Lvl ${weapon.level}</span></div>
                    <button class="ui-btn weapon-toggle-btn" id="weapon-toggle-btn" style="background: ${isEnabled ? '#33DD22' : '#777'}; font-size: 0.85em; padding: 6px 12px;">
                        ${isEnabled ? 'ON' : 'OFF'}
                    </button>
                </div>
                <div class="weapon-stats-grid">
                    ${statsHtml}
                </div>
                <div class="weapon-effects-section">
                    <div style="font-weight: bold; margin-bottom: 8px; font-size: 0.9em; opacity: 0.8;">EFFECTS</div>
                    <div class="weapon-effects-grid">
                        ${effectsHtml}
                    </div>
                </div>
            </div>
        `;

        // Wire up toggle button
        const btn = this.weaponSlots.querySelector('#weapon-toggle-btn');
        if (btn) {
            btn.onclick = () => {
                weapon.enabled = !((weapon.enabled === undefined) ? true : weapon.enabled);
                const signature = `${weapon.id}-${weapon.level}-${this.currentTab}-${previewChanges ? JSON.stringify(previewChanges) : ''}-${weapon.enabled}`;
                this._lastWeaponContentSignature = signature;
                this.renderWeaponDetails(weapon, player, previewChanges);
                this.updateVisibility();
            };
        }
    }
}