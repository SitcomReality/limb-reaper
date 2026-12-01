import { createButton } from './UIUtils.js';
import { RunManager } from '../game/RunManager.js';

export class WaveReadyScreen {
    constructor(parent, onStartWave) {
        this.element = document.createElement('div');
        this.element.id = 'wave-ready-screen';
        this.element.className = 'wave-ready-screen';
        this.element.style.display = 'none';

        this.title = document.createElement('h2');
        this.title.className = 'screen-title';
        
        this.statsSummary = document.createElement('div');
        this.statsSummary.className = 'stats-summary';
        this.statsSummary.style.cssText = 'margin-bottom: 40px; color: #aaa; text-align: center; font-family: monospace; line-height: 1.6;';

        const startBtn = createButton('START NEXT WAVE', onStartWave);
        startBtn.style.padding = '20px 60px';
        startBtn.style.fontSize = '1.5em';

        this.element.appendChild(this.title);
        this.element.appendChild(this.statsSummary);
        this.element.appendChild(startBtn);
        parent.appendChild(this.element);
    }

    show(waveNumber, player, omen = null) {
        this.element.style.display = 'flex';
        const nextWave = Math.min((waveNumber || 0) + 1, RunManager.TOTAL_WAVES);
        this.title.textContent = `PREPARE FOR WAVE ${nextWave} / ${RunManager.TOTAL_WAVES}`;
        const isBoss = RunManager.isBossWave(nextWave);
        const actLine = `${RunManager.actLabel(nextWave)}${isBoss ? ` — ${RunManager.bossNameFor(nextWave).toUpperCase()}` : ''}`;
        const omenLine = omen
            ? `<div class="omen-line" style="color:${omen.color || '#FFB86B'}">OMEN: ${omen.name.toUpperCase()} — ${omen.description}</div>`
            : '';

        if (player && player.stats) {
            const curHP = Number.isFinite(player.currentHealth) ? Math.floor(player.currentHealth) : 0;
            const maxHP = Number.isFinite(player.stats.maxHealth) ? Math.floor(player.stats.maxHealth) : 0;
            const dmgPct = Number.isFinite(player.stats.damageMult) ? (player.stats.damageMult * 100).toFixed(0) : '0';
            const weapons = Array.isArray(player.weapons) ? player.weapons : [];
            const weaponCount = weapons.length;
            const effectCount = weapons.reduce((n, w) => n + Object.keys(w.effects || {}).length, 0);

            this.statsSummary.innerHTML = `
                <div class="act-line${isBoss ? ' boss-line' : ''}">${actLine}</div>
                ${omenLine}
                <div>HEALTH: ${curHP} / ${maxHP}</div>
                <div>DAMAGE: ${dmgPct}%</div>
                <div>WEAPONS: ${weaponCount} &nbsp;•&nbsp; EFFECTS: ${effectCount}</div>
            `;
        } else {
            // Fallback content when player isn't available yet
            this.statsSummary.innerHTML = `
                <div class="act-line">${actLine}</div>
                ${omenLine}
                <div>HEALTH: N/A</div>
                <div>DAMAGE: N/A</div>
                <div>WEAPONS: 0 &nbsp;•&nbsp; EFFECTS: 0</div>
            `;
        }
    }

    hide() {
        this.element.style.display = 'none';
    }
}