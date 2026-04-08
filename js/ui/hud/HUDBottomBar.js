import { HUDStatsPanel } from './HUDStatsPanel.js';
import { HUDWeaponPanel } from './HUDWeaponPanel.js';
import { img } from '../../utils/AssetManager.js';

// removed const STAT_FORMATTERS = {}
// removed const STAT_ICONS = {}
// removed const PERCENTAGE_STATS = []
// removed const WEAPON_FIELDS_CONFIG = {}

export class HUDBottomBar {
    constructor(parent) {
        this.element = document.createElement('div');
        this.element.className = 'hud-bottom-bar';
        
        // Tab controls
        this.tabControls = document.createElement('div');
        this.tabControls.className = 'hud-tabs';
        
        this.statsTab = document.createElement('button');
        this.statsTab.className = 'hud-tab active';
        this.statsTab.innerHTML = `<img src="${img('/img/icons/ui/stats.png')}" class="tab-icon"> Stats`;
        this.statsTab.onclick = () => this.switchTab('stats');

        this.attackTabs = [];
        for (let i = 0; i < 2; i++) {
            const tab = document.createElement('button');
            tab.className = 'hud-tab';
            tab.innerHTML = `<img src="${img('/img/icons/ui/axe.png')}" class="tab-icon"><span class="tab-label">Atk ${i + 1}</span><div class="tab-progress"></div>`;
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
        this.collapseBtn.innerHTML = `<img src="${img('/img/icons/ui/arrow_up_green.png')}" class="collapse-icon">`;
        this.collapseBtn.onclick = () => this.toggleCollapse();
        
        this.tabControls.appendChild(this.statsTab);
        this.tabControls.appendChild(this.collapseBtn);
        
        // Panels
        this.statsPanel = new HUDStatsPanel(this.element);
        this.weaponPanel = new HUDWeaponPanel(this.element);
        
        this.element.appendChild(this.tabControls);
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
            this.statsPanel.hide();
            this.weaponPanel.hide();
        } else {
            if (this.currentTab === 'stats') {
                this.statsPanel.show();
                this.weaponPanel.hide();
            } else {
                this.statsPanel.hide();
                this.weaponPanel.show();
            }
        }
    }

    renderStats(player, previewChanges = null) {
        this.statsPanel.render(player, previewChanges);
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
                    this.weaponPanel.render(weapon, player, previewChanges);
                }
            } else {
                tab.element.style.opacity = '0.3';
                tab.element.style.pointerEvents = 'none';
                tab.label.textContent = 'Empty';
                bar.style.width = '0%';
                if (i === activeWeaponIdx) {
                    this.weaponPanel.render(null);
                }
            }
        });
    }

    // removed renderWeaponDetails() {}
}