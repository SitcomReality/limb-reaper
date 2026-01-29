export class HUD {
    constructor(parent, onPause) {
        this.element = document.createElement('div');
        this.element.id = 'hud';
        this.element.className = 'hud';

        // Top bar - universal across all screens
        const topBar = document.createElement('div');
        topBar.className = 'hud-top-bar';

        const healthContainer = document.createElement('div');
        healthContainer.className = 'health-container';
        
        const healthTop = document.createElement('div');
        healthTop.style.display = 'flex';
        healthTop.style.justifyContent = 'space-between';
        healthTop.style.alignItems = 'baseline';

        const healthLabel = document.createElement('div');
        healthLabel.textContent = 'HP';
        healthLabel.className = 'health-label';
        
        this.healthText = document.createElement('div');
        this.healthText.className = 'health-text';
        this.healthText.textContent = '0/0';
        
        healthTop.appendChild(healthLabel);
        healthTop.appendChild(this.healthText);

        const healthBarBg = document.createElement('div');
        healthBarBg.className = 'health-bar-bg';
        
        this.healthBar = document.createElement('div');
        this.healthBar.className = 'health-bar';

        this.healthBarPreview = document.createElement('div');
        this.healthBarPreview.className = 'health-bar-preview';
        
        healthBarBg.appendChild(this.healthBar);
        healthBarBg.appendChild(this.healthBarPreview);
        healthContainer.appendChild(healthTop);
        healthContainer.appendChild(healthBarBg);

        this.waveDisplay = document.createElement('div');
        this.waveDisplay.className = 'wave-display';
        this.waveDisplay.textContent = 'Wave 1';

        this.timerDisplay = document.createElement('div');
        this.timerDisplay.className = 'timer-display';
        this.timerDisplay.textContent = '90';

        const rightSide = document.createElement('div');
        rightSide.className = 'hud-right';

        this.meatDisplay = document.createElement('div');
        this.meatDisplay.className = 'meat-display';
        this.meatDisplay.innerHTML = `<div class="health-label">MEAT</div><div class="wave-display" style="margin:0">0</div>`;

        const pauseBtn = document.createElement('button');
        pauseBtn.innerHTML = '&#10074;&#10074;';
        pauseBtn.className = 'pause-btn';
        pauseBtn.onclick = onPause;

        rightSide.appendChild(this.meatDisplay);
        rightSide.appendChild(pauseBtn);

        topBar.appendChild(healthContainer);
        topBar.appendChild(this.waveDisplay);
        topBar.appendChild(this.timerDisplay);
        topBar.appendChild(rightSide);
        
        this.element.appendChild(topBar);

        // Canvas-based indicator system
        this.indicatorCanvas = document.createElement('canvas');
        this.indicatorCanvas.id = 'hud-indicator-canvas';
        this.indicatorCanvas.style.cssText = 'position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none;';
        this.element.appendChild(this.indicatorCanvas);
        this.ctx = this.indicatorCanvas.getContext('2d');
        
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());

        // Bottom bar - collapsible with tabs
        this.bottomBar = document.createElement('div');
        this.bottomBar.className = 'hud-bottom-bar';
        
        // Tab controls
        this.tabControls = document.createElement('div');
        this.tabControls.className = 'hud-tabs';
        
        this.statsTab = document.createElement('button');
        this.statsTab.className = 'hud-tab active';
        this.statsTab.textContent = 'Stats';
        this.statsTab.onclick = () => this.switchTab('stats');
        
        this.weaponsTab = document.createElement('button');
        this.weaponsTab.className = 'hud-tab';
        this.weaponsTab.textContent = 'Weapons';
        this.weaponsTab.onclick = () => this.switchTab('weapons');
        
        this.collapseBtn = document.createElement('button');
        this.collapseBtn.className = 'hud-collapse-btn';
        this.collapseBtn.innerHTML = '▼';
        this.collapseBtn.onclick = () => this.toggleCollapse();
        
        this.tabControls.appendChild(this.statsTab);
        this.tabControls.appendChild(this.weaponsTab);
        this.tabControls.appendChild(this.collapseBtn);
        
        // Content panels
        this.statsPanel = document.createElement('div');
        this.statsPanel.className = 'stats-panel';
        this.lastStatsSignature = '';
        
        this.weaponSlots = document.createElement('div');
        this.weaponSlots.className = 'weapon-slots';
        
        this.bottomBar.appendChild(this.tabControls);
        this.bottomBar.appendChild(this.statsPanel);
        this.bottomBar.appendChild(this.weaponSlots);
        this.element.appendChild(this.bottomBar);

        this.currentTab = 'stats';
        this.isCollapsed = false;
        this.updateBottomBarVisibility();

        parent.appendChild(this.element);
    }

    switchTab(tab) {
        this.currentTab = tab;
        if (this.isCollapsed) {
            this.toggleCollapse(false);
        }
        this.statsTab.classList.toggle('active', tab === 'stats');
        this.weaponsTab.classList.toggle('active', tab === 'weapons');
        this.updateBottomBarVisibility();
    }

    toggleCollapse(forceValue) {
        this.isCollapsed = (forceValue !== undefined) ? forceValue : !this.isCollapsed;
        this.bottomBar.classList.toggle('collapsed', this.isCollapsed);
        this.collapseBtn.innerHTML = this.isCollapsed ? '▲' : '▼';
        this.updateBottomBarVisibility();
    }

    updateBottomBarVisibility() {
        if (this.isCollapsed) {
            this.statsPanel.style.display = 'none';
            this.weaponSlots.style.display = 'none';
        } else {
            this.statsPanel.style.display = this.currentTab === 'stats' ? 'grid' : 'none';
            this.weaponSlots.style.display = this.currentTab === 'weapons' ? 'flex' : 'none';
        }
    }

    showHealthPreview(percent) {
        if (!this.healthBarPreview) return;
        const currentPercent = parseFloat(this.healthBar.style.width) || 0;
        const healPercent = Math.min(percent * 100, 100 - currentPercent);
        this.healthBarPreview.style.left = `${currentPercent}%`;
        this.healthBarPreview.style.width = `${healPercent}%`;
        this.healthBarPreview.style.display = 'block';
    }

    hideHealthPreview() {
        if (this.healthBarPreview) {
            this.healthBarPreview.style.display = 'none';
        }
    }

    resizeCanvas() {
        const dpr = window.devicePixelRatio || 1;
        this.indicatorCanvas.width = window.innerWidth * dpr;
        this.indicatorCanvas.height = window.innerHeight * dpr;
        this.ctx.scale(dpr, dpr);
    }

    updateIndicators(offscreenHeads) {
        const width = window.innerWidth;
        const height = window.innerHeight;
        
        // Clear canvas
        this.ctx.clearRect(0, 0, width, height);
        
        if (offscreenHeads.length === 0) return;

        offscreenHeads.forEach(head => {
            const { x, y, angle, lifePercent, isBoss } = head;
            
            // Convert NDC to screen space
            const screenX = (x * 0.5 + 0.5) * width;
            const screenY = ((-y) * 0.5 + 0.5) * height;

            // Calculate visuals
            const baseSize = isBoss ? 20 : 12;
            const scale = 0.6 + (lifePercent * 0.6);
            const size = baseSize * scale;
            
            let opacity = 0.4 + (lifePercent * 0.6);
            if (lifePercent < 0.3) {
                opacity *= (Math.sin(Date.now() * 0.015) * 0.5 + 0.5);
            }

            this.ctx.save();
            this.ctx.translate(screenX, screenY);
            this.ctx.rotate(angle);
            this.ctx.globalAlpha = opacity;

            // Draw Triangle/Arrow
            this.ctx.beginPath();
            this.ctx.moveTo(0, -size * 1.5); // Tip
            this.ctx.lineTo(-size, size);    // Left base
            this.ctx.lineTo(size, size);     // Right base
            this.ctx.closePath();

            // Style based on boss status
            if (isBoss) {
                // Rainbow effect for boss head indicators
                const hue = (Date.now() * 0.001) % 1.0;
                const rainbowColor = `hsl(${hue * 360}, 100%, 60%)`;
                this.ctx.fillStyle = rainbowColor;
                this.ctx.shadowBlur = 20;
                this.ctx.shadowColor = rainbowColor;
            } else {
                this.ctx.fillStyle = '#00DDFF';
                this.ctx.shadowBlur = 12;
                this.ctx.shadowColor = '#00DDFF';
            }

            this.ctx.fill();
            
            // Add a "timer" line inside the arrow
            this.ctx.beginPath();
            this.ctx.strokeStyle = 'white';
            this.ctx.lineWidth = 2;
            this.ctx.moveTo(-size * 0.5, size * 0.4);
            this.ctx.lineTo(size * 0.5 * (lifePercent * 2 - 1), size * 0.4);
            this.ctx.stroke();

            this.ctx.restore();
        });
    }

    show() {
        this.element.style.display = 'block';
    }

    hide() {
        this.element.style.display = 'none';
    }

    updateHealth(current, max) {
        const percent = (max > 0) ? (current / max) * 100 : 0;
        this.healthBar.style.width = `${percent}%`;
        if (percent > 60) this.healthBar.style.background = '#4CAF50';
        else if (percent > 30) this.healthBar.style.background = '#FFA500';
        else this.healthBar.style.background = '#ff4444';

        if (this.healthText) {
            const cur = Math.max(0, Math.floor(current));
            const ma = Math.max(1, Math.floor(max));
            this.healthText.textContent = `${cur} / ${ma}`;
        }
    }

    updateWave(wave) {
        this.waveDisplay.textContent = `Wave ${wave}`;
    }

    // Update the consolidated "MEAT" display in the top-right HUD
    updateMeat(collected) {
        try {
            const valueNode = this.meatDisplay.querySelector('.wave-display');
            if (valueNode) {
                valueNode.textContent = String(Math.max(0, Math.floor(collected || 0)));
            } else {
                // Fallback: update innerHTML if structure changed
                this.meatDisplay.innerHTML = `<div class="health-label">MEAT</div><div class="wave-display" style="margin:0">${Math.max(0, Math.floor(collected || 0))}</div>`;
            }
        } catch (e) {
            // Defensive: avoid throwing during HUD updates
            console.warn('[HUD] Failed to update meat display', e);
        }
    }

    // Legacy counters removed — keep no-op safely in case other systems call them.
    updateKills(kills) {
        // intentionally left blank; kills are no longer displayed in the top-bar
    }

    updateHeads(collected) {
        // intentionally left blank; heads are now part of consolidated 'meat'
    }

    updateLimbs(collected) {
        // intentionally left blank; limbs are now part of consolidated 'meat'
    }

    previewStats(player, changes) {
        this.renderStats(player, changes);
    }

    updateStats(player) {
        this.renderStats(player, null);
    }

    renderStats(player, previewChanges = null) {
        if (!player || !player.stats) return;
        const s = player.stats;

        // Build a simple signature so we only touch the DOM when something actually changes
        const signature = [
            s.maxHealth, s.damageMult, s.luck, s.moveSpeed, s.attackSpeed,
            s.dodge, s.range, s.critChance, s.critDamage, s.piercing,
            s.aoeRadius, s.aoeDamage, s.dotDamage, s.dotDuration,
            s.vampirism, s.knockback,
            previewChanges ? JSON.stringify(previewChanges) : ''
        ].join('|');

        if (signature === this.lastStatsSignature) return;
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
            knockback: (v) => v.toFixed(2)
        };

        const labels = {
            maxHealth: 'Max Health', damageMult: 'Damage Mult', luck: 'Luck',
            moveSpeed: 'Move Speed', attackSpeed: 'Attack Speed', dodge: 'Dodge',
            range: 'Range', critChance: 'Crit Chance', critDamage: 'Crit Damage',
            piercing: 'Piercing', aoeRadius: 'AoE Radius', aoeDamage: 'AoE Damage',
            dotDamage: 'DoT Damage', dotDuration: 'DoT Duration', vampirism: 'Vampirism',
            knockback: 'Knockback'
        };

        let html = '';
        for (const [key, label] of Object.entries(labels)) {
            const current = s[key];
            const change = previewChanges ? previewChanges[key] : null;
            const fmt = formatters[key];
            
            let valueHtml = `<span>${fmt(current)}</span>`;
            let rowClass = 'stat-row';

            if (change !== undefined && change !== null) {
                const newVal = current + change;
                const deltaStr = (change > 0 ? '+' : '') + ((key.includes('Mult') || key.includes('Chance') || key.includes('Damage') && key !== 'dotDamage' && key !== 'maxHealth') ? (change * 100).toFixed(0) + '%' : (Number.isInteger(change) ? change : change.toFixed(1)));
                valueHtml = `<span class="stat-preview">${fmt(newVal)} <span class="stat-delta">(${deltaStr})</span></span>`;
                rowClass += ' highlighted';
            }

            html += `<div class="${rowClass}"><span>${label}</span>${valueHtml}</div>`;
        }

        this.statsPanel.innerHTML = html;
    }

    updateWeapons(weapons) {
        const weaponIds = weapons.map(w => `${w.id}-${w.level}`).join('|');
        if (this._lastWeaponIds !== weaponIds) {
            this._lastWeaponIds = weaponIds;
            this.weaponSlots.innerHTML = '';
            this._weaponSlotNodes = [];
            weapons.forEach((w, i) => {
                const slot = document.createElement('div');
                slot.className = 'weapon-slot';
                slot.innerHTML = `
                    <div class="weapon-title">${w.name} (Lvl ${w.level})</div>
                    <div class="weapon-desc">${w.getLevelDescription(w.level)}</div>
                    <div class="weapon-progress-bg">
                        <div class="weapon-progress-bar"></div>
                    </div>
                `;
                this.weaponSlots.appendChild(slot);
                this._weaponSlotNodes.push(slot.querySelector('.weapon-progress-bar'));
            });
        }

        weapons.forEach((w, i) => {
            const bar = this._weaponSlotNodes[i];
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

    updateTimer(timeRemaining) {
        const seconds = Math.ceil(timeRemaining);
        this.timerDisplay.textContent = seconds;
        
        if (seconds <= 10) {
            this.timerDisplay.style.color = '#ff4444';
            this.timerDisplay.style.transform = `scale(${1 + Math.sin(Date.now() * 0.01) * 0.1})`;
        } else if (seconds <= 30) {
            this.timerDisplay.style.color = '#FFA500';
            this.timerDisplay.style.transform = 'scale(1)';
        } else {
            this.timerDisplay.style.color = 'white';
            this.timerDisplay.style.transform = 'scale(1)';
        }
    }

    setWaveContext(isPlaying) {
        // Show/hide timer based on context
        this.timerDisplay.style.display = isPlaying ? 'block' : 'none';
    }
}