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
            tab.innerHTML = `<img src="/img/icons/ui/sword.png" class="tab-icon"><span class="tab-label">Atk ${i + 1}</span><div class="tab-progress"></div>`;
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
            knockback: (v) => v.toFixed(2),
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

        let html = '';
        for (const [key, iconPath] of Object.entries(icons)) {
            const current = s[key];
            const change = previewChanges ? previewChanges[key] : null;
            const fmt = formatters[key];
            
            let valueHtml = `<span>${fmt(current)}</span>`;
            let rowClass = 'stat-row';

            if (change !== undefined && change !== null) {
                const newVal = current + change;
                // Determine if this stat displays as a percentage by key (formatters can return numbers)
                const percentKeys = [
                    'damageMult','luck','attackSpeed','dodge','range',
                    'critChance','critDamage','aoeRadius','aoeDamage',
                    'dotDamage','dotDuration','vampirism'
                ];
                const isPct = percentKeys.includes(key);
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

    updateWeapons(weapons, player) {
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
                    const signature = `${weapon.id}-${weapon.level}-${this.currentTab}`;
                    if (this._lastWeaponContentSignature !== signature) {
                        this._lastWeaponContentSignature = signature;
                        this.renderWeaponDetails(weapon, player);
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

    renderWeaponDetails(weapon, player) {
        const stats = weapon.getStats();
        const pStats = player ? player.stats : {};
        
        const effectiveDamage = (stats.damage || 0) * (pStats.damageMult || 1);
        const effectiveCooldown = (stats.cooldown || 1) / (pStats.attackSpeed || 1);
        const effectiveRange = (stats.range || 5) * (pStats.range || 1);

        this.weaponSlots.innerHTML = `
            <div class="weapon-slot" style="border:none; background:transparent; width: 100%;">
                <div class="weapon-title" style="font-size: 1.2em; border-bottom: 2px solid rgba(255,136,0,0.3); padding-bottom: 4px; margin-bottom: 8px;">
                    ${weapon.name} (Lvl ${weapon.level})
                </div>
                <div class="weapon-details" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; background: transparent; border: none; padding: 0;">
                    <div class="weapon-stat-row"><span>Type:</span><span>${weapon.type}</span></div>
                    <div class="weapon-stat-row"><span>Base Dmg:</span><span>${(stats.damage || 0).toFixed(1)}</span></div>
                    <div class="weapon-stat-row"><span>Effective Dmg:</span><span>${effectiveDamage.toFixed(1)}</span></div>
                    <div class="weapon-stat-row"><span>Cooldown:</span><span>${effectiveCooldown.toFixed(2)}s</span></div>
                    ${stats.range ? `<div class="weapon-stat-row"><span>Range:</span><span>${effectiveRange.toFixed(1)}</span></div>` : ''}
                    ${stats.count ? `<div class="weapon-stat-row"><span>Projectiles:</span><span>${stats.count}</span></div>` : ''}
                    ${stats.piercing ? `<div class="weapon-stat-row"><span>Piercing:</span><span>Yes</span></div>` : ''}
                    ${stats.aoeRadius ? `<div class="weapon-stat-row"><span>AoE Radius:</span><span>${stats.aoeRadius.toFixed(1)}</span></div>` : ''}
                </div>
            </div>
        `;
    }
}