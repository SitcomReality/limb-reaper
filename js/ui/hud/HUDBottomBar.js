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

        // Check if signature matches but also force re-render if we need to scroll to a new preview
        if (signature === this.lastStatsSignature && !previewChanges) return;
        this.lastStatsSignature = signature;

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
            knockback: (v) => `${(v * 100).toFixed(0)}%`,
            pickupRadius: (v) => v.toFixed(1)
        };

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

        const PERCENTAGE_STATS = [
            'damageMult', 'luck', 'attackSpeed', 'dodge', 'range',
            'critChance', 'critDamage', 'aoeRadius', 'aoeDamage',
            'dotDamage', 'dotDuration', 'vampirism', 'knockback'
        ];

        let html = '';
        for (const [key, iconPath] of Object.entries(icons)) {
            const current = s[key];
            const change = previewChanges ? previewChanges[key] : null;
            const fmt = formatters[key];
            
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

    updateWeapons(weapons, player, previewChanges = null) {
        const activeWeaponIdx = this.currentTab.startsWith('weapon-') ? parseInt(this.currentTab.split('-')[1]) : -1;
        
        this.attackTabs.forEach((tab, i) => {
            const weapon = weapons[i];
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
                    const signature = `${weapon.id}-${weapon.level}-${this.currentTab}-${previewChanges ? JSON.stringify(previewChanges) : ''}`;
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

        // Helper to get mapped stats for a given player stats object
        const getWeaponMapped = (ps) => {
            const originalOwnerStats = weapon.owner.stats;
            weapon.owner.stats = ps; // temporarily swap to compute
            const m = weapon.getMappedStats();
            weapon.owner.stats = originalOwnerStats; // restore
            return m;
        };

        const currentMapped = getWeaponMapped(pStats);
        
        let previewMapped = null;
        let affectedStatKeys = new Set();
        if (previewChanges) {
            const simulatedStats = { ...pStats };
            for (const key in previewChanges) {
                simulatedStats[key] += previewChanges[key];
                affectedStatKeys.add(key);
            }
            previewMapped = getWeaponMapped(simulatedStats);
        }

        const rows = [];
        const addRow = (label, key, formatter = (v) => v.toFixed(1), playerStatTriggers = []) => {
            const currentVal = currentMapped[key];
            const isAffected = playerStatTriggers.some(trigger => affectedStatKeys.has(trigger)) || affectedStatKeys.has('damageMult') || (key === 'damage' && affectedStatKeys.has('dotDuration'));
            
            let valueHtml = `<span>${formatter(currentVal)}</span>`;
            let rowClass = "weapon-stat-row";

            if (isAffected && previewMapped) {
                const newVal = previewMapped[key];
                if (Math.abs(newVal - currentVal) > 0.0001) {
                    const diff = newVal - currentVal;
                    const diffStr = (diff > 0 ? '+' : '') + (Number.isInteger(diff) ? diff : diff.toFixed(2));
                    valueHtml = `<span class="stat-preview">${formatter(newVal)} <span class="stat-delta">(${diffStr})</span></span>`;
                    rowClass += " highlighted";
                }
            }
            rows.push(`<div class="${rowClass}"><span>${label}:</span>${valueHtml}</div>`);
        };

        // Common
        rows.push(`<div class="weapon-stat-row"><span>Type:</span><span>${weapon.type}</span></div>`);
        addRow("Damage", "damage", (v) => v.toFixed(1), ['damageMult', 'dotDuration']);
        
        // Cooldown is irrelevant for persistent orbiting weapons
        if (weapon.type !== 'orbiting') {
            addRow("Cooldown", "cooldown", (v) => v.toFixed(2) + 's', ['attackSpeed']);
        }

        addRow("Crit Chance", "critChance", (v) => (v * 100).toFixed(1) + '%', ['critChance', 'aoeDamage']);
        addRow("Crit Damage", "critDamage", (v) => (v * 100).toFixed(0) + '%', ['critDamage', 'piercing']);

        // Type Specific Display
        if (weapon.type === 'ground') {
            addRow("Area Length", "range", (v) => v.toFixed(1), ['range']);
            addRow("Area Width", "aoeRadius", (v) => v.toFixed(1), ['aoeRadius']);
            addRow("Tick Rate", "hitInterval", (v) => (1 / v).toFixed(2) + '/s', ['dotDamage']);
        } else if (weapon.type === 'orbiting') {
            addRow("Blade Length", "range", (v) => v.toFixed(1), ['range']);
            addRow("Spin Speed", "speed", (v) => v.toFixed(1), ['attackSpeed']);
        } else if (weapon.type === 'aura') {
            addRow("Radius", "range", (v) => v.toFixed(1), ['range', 'aoeRadius']);
            addRow("Tick Rate", "hitInterval", (v) => (1 / v).toFixed(2) + '/s', ['dotDamage']);
            addRow("Duration", "duration", (v) => v.toFixed(1) + 's', ['dotDuration']);
        } else if (weapon.type === 'nova') {
            addRow("Radius", "range", (v) => v.toFixed(1), ['range', 'aoeRadius']);
        } else {
            // Projectile
            if (currentMapped.range) addRow("Range", "range", (v) => v.toFixed(1), ['range']);
            if (currentMapped.count) rows.push(`<div class="weapon-stat-row"><span>Projectiles:</span><span>${currentMapped.count}</span></div>`);
            if (currentMapped.piercing) rows.push(`<div class="weapon-stat-row"><span>Piercing:</span><span>Yes</span></div>`);
        }

        // Add an enable/disable toggle for testing each weapon
        const isEnabled = (weapon.enabled === undefined) ? true : weapon.enabled;
        const toggleLabel = isEnabled ? 'ENABLED' : 'DISABLED';
        const toggleColor = isEnabled ? '#33DD22' : '#777';

        this.weaponSlots.innerHTML = `
            <div class="weapon-slot" style="border:none; background:transparent; width: 100%;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <div class="weapon-title" style="font-size: 1.2em; border-bottom: 2px solid rgba(255,136,0,0.3); padding-bottom: 4px;">
                        ${weapon.name} (Lvl ${weapon.level})
                    </div>
                    <button class="ui-btn" id="weapon-toggle-btn" style="min-width: 110px; max-width: 140px; padding:6px 10px; font-size:0.9em; background: ${toggleColor}; border: 2px solid #0A0A0A;">
                        ${toggleLabel}
                    </button>
                </div>
                <div class="weapon-details" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; background: transparent; border: none; padding: 0;">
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