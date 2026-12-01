import { img } from '../../utils/AssetManager.js';

export class HUDWeaponPanel {
    constructor(parent) {
        this.element = document.createElement('div');
        this.element.className = 'weapon-slots';
        parent.appendChild(this.element);
        this.lastSignature = '';
    }

    render(weapon, player, previewChanges = null) {
        if (!weapon) {
            this.element.innerHTML = '<div class="no-weapons">Empty Slot</div>';
            this.lastSignature = 'empty';
            return;
        }

        const effectsStr = weapon.effects ? JSON.stringify(weapon.effects) : '';
        const signature = `${weapon.id}-${weapon.level}-${effectsStr}-${weapon.enabled}-${previewChanges ? JSON.stringify(previewChanges) : ''}`;
        
        if (this.lastSignature === signature) return;
        this.lastSignature = signature;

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
        
        const effectBadges = [];
        if (currentMapped.targeting) effectBadges.push({ label: 'Targeting', icon: img('/img/icons/target_red.png'), color: '#00E5FF' });
        if (currentMapped.aoeRadius > 0) effectBadges.push({ label: 'AoE', icon: img('/img/icons/cloud.png'), color: '#FF6600' });
        if (currentMapped.dotDamage > 0) effectBadges.push({ label: 'DoT', icon: img('/img/icons/clock_gold.png'), color: '#FFA500' });
        if (currentMapped.piercing > 0) effectBadges.push({ label: `Pierce x${currentMapped.piercing}`, icon: img('/img/icons/sword.png'), color: '#33DD22' });
        if (currentMapped.chains > 0) effectBadges.push({ label: `Chain x${currentMapped.chains}`, icon: img('/img/icons/lightning_blue.png'), color: '#FFF200' });
        if (currentMapped.trail) effectBadges.push({ label: 'Trail', icon: img('/img/icons/skip.png'), color: '#0070dd' });
        if (currentMapped.aura) effectBadges.push({ label: 'Aura', icon: img('/img/icons/cloud_thunderstorm.png'), color: '#a335ee' });
        if (currentMapped.zoneSize > 0) effectBadges.push({ label: 'Lingering', icon: img('/img/icons/clock_red.png'), color: '#ff8000' });
        if (currentMapped.lifesteal > 0) effectBadges.push({ label: 'Lifesteal', icon: img('/img/icons/heart_broken.png'), color: '#FF0099' });
        if (currentMapped.execute > 0) effectBadges.push({ label: 'Bone Tithe', icon: img('/img/icons/target_gold.png'), color: '#8CFF5A' });
        if (currentMapped.harvestChance > 0) effectBadges.push({ label: 'Harvest Edge', icon: img('/img/icons/sword.png'), color: '#8CFF5A' });
        if (weapon.capstone) {
            const capNames = { pyre: 'CONFLAGRATION', storm: 'TEMPEST', rend: "REAPER'S DUE" };
            effectBadges.push({ label: capNames[weapon.capstone] || 'CAPSTONE', icon: img('/img/icons/ui/crown.png'), color: '#FFD75E' });
        }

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
            return Math.abs(previewMapped[key] - currentMapped[key]) > 0.0001;
        };

        const statsHtml = `
            ${renderStat('Damage', currentMapped.damage.toFixed(1), img('/img/icons/bicep.png'), checkHighlight('damage', ['damageMult']))}
            ${renderStat('Cooldown', currentMapped.cooldown.toFixed(2) + 's', img('/img/icons/lightning_blue.png'), checkHighlight('cooldown', ['attackSpeed']))}
            ${renderStat('Range', currentMapped.range.toFixed(1), img('/img/icons/magnifying_glass.png'), checkHighlight('range', ['range']))}
            ${currentMapped.count > 1 ? renderStat('Count', currentMapped.count, img('/img/icons/target_gold.png')) : ''}
        `;

        this.element.innerHTML = `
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

        const btn = this.element.querySelector('#weapon-toggle-btn');
        if (btn) {
            btn.onclick = () => {
                weapon.enabled = !((weapon.enabled === undefined) ? true : weapon.enabled);
                this.lastSignature = ''; // Force redraw
                this.render(weapon, player, previewChanges);
            };
        }
    }

    show() { this.element.style.display = 'flex'; }
    hide() { this.element.style.display = 'none'; }
}