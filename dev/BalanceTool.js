import { BalanceAnalyzer } from './BalanceAnalyzer.js';

/**
 * BalanceTool
 * UI orchestrator for performance and balance analysis.
 * Accessed via the 'B' key.
 */
export class BalanceTool {
    constructor() {
        this.element = null;
        this.isVisible = false;
        this.analyzer = new BalanceAnalyzer();
        this.createUI();
    }

    createUI() {
        this.element = document.createElement('div');
        this.element.id = 'balance-tool-panel';
        this.element.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 90%;
            max-width: 1000px;
            max-height: 85vh;
            background: rgba(10, 10, 15, 0.98);
            border: 3px solid #00E5FF;
            border-radius: 16px;
            padding: 30px;
            color: #00E5FF;
            font-family: 'Fredoka One', monospace;
            overflow-y: auto;
            z-index: 10000;
            display: none;
            box-shadow: 0 0 50px rgba(0, 229, 255, 0.3);
            pointer-events: auto;
        `;

        document.body.appendChild(this.element);
    }

    show(player, gameManager) {
        this.isVisible = true;
        this.element.style.display = 'block';
        
        if (window.devToolRef?.isVisible) {
            window.devToolRef.toggle();
        }
        
        this.render(player, gameManager);
    }

    hide() {
        this.isVisible = false;
        this.element.style.display = 'none';
    }

    toggle(player, gameManager) {
        if (this.isVisible) this.hide();
        else this.show(player, gameManager);
    }

    render(player, gameManager) {
        if (!player) {
            this.element.innerHTML = '<h1>BALANCE ANALYZER</h1><p>Start a game to analyze build metrics.</p>';
            return;
        }

        const totalDPS = this.analyzer.calculateTotalDPS(player);
        const ttkData = this.analyzer.getTTKData(player, gameManager, totalDPS);
        const recommendations = this.analyzer.getRecommendations(player, gameManager, totalDPS);

        this.element.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:20px;">
                <h1 style="margin:0; font-size:2em;">⚖️ BALANCE ANALYZER</h1>
                <button id="close-balance" style="background:#00E5FF; color:#000; border:none; padding:8px 16px; border-radius:8px; cursor:pointer; font-weight:bold;">CLOSE [B]</button>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 30px;">
                <section>
                    <h2 style="color: #fff; font-size: 1.2em; border-bottom: 2px solid #333; padding-bottom: 10px;">📊 PLAYER STATS</h2>
                    ${this.renderStats(player)}
                </section>
                <section>
                    <h2 style="color: #fff; font-size: 1.2em; border-bottom: 2px solid #333; padding-bottom: 10px;">⚔️ WEAPON DPS</h2>
                    ${this.renderWeapons(player)}
                </section>
            </div>

            <section style="margin-top:30px;">
                <h2 style="color: #fff; font-size: 1.2em; border-bottom: 2px solid #333; padding-bottom: 10px;">🎯 TIME TO KILL (WAVE ${gameManager?.waveNumber || 1})</h2>
                ${this.renderTTK(ttkData, totalDPS)}
            </section>

            <section style="margin-top:30px; background: rgba(255,255,255,0.05); padding: 20px; border-radius: 12px;">
                <h2 style="color: #fff; font-size: 1.2em;">📈 RECOMMENDATIONS</h2>
                <ul style="margin: 10px 0; padding-left: 20px;">
                    ${recommendations.map(r => `<li style="margin:5px 0; color: ${r.includes('✅') ? '#00ff00' : '#ffcc00'}">${r}</li>`).join('')}
                </ul>
            </section>

            <div style="margin-top:30px; display:flex; gap:15px;">
                <button id="copy-build" style="flex:1; padding:15px; background: #00E5FF; color:#000; border:none; border-radius:10px; cursor:pointer; font-weight:bold;">COPY BUILD JSON</button>
            </div>
        `;

        this.element.querySelector('#close-balance').onclick = () => this.hide();
        this.element.querySelector('#copy-build').onclick = () => {
            const data = this.analyzer.exportBuild(player, gameManager);
            navigator.clipboard.writeText(JSON.stringify(data, null, 2));
            alert('Build JSON copied to clipboard!');
        };
    }

    renderStats(player) {
        const s = player.stats;
        return `
            <div style="font-size:0.9em; opacity:0.8; line-height:1.6;">
                <div>HEALTH: ${player.currentHealth.toFixed(0)}/${s.maxHealth.toFixed(0)}</div>
                <div>DAMAGE: ${(s.damageMult * 100).toFixed(0)}%</div>
                <div>SPEED: ${s.moveSpeed.toFixed(1)}</div>
                <div>CRIT: ${(s.critChance * 100).toFixed(1)}% (${(s.critDamage * 100).toFixed(0)}% dmg)</div>
                <div>DODGE: ${(s.dodge * 100).toFixed(0)}%</div>
            </div>
        `;
    }

    renderWeapons(player) {
        return player.weapons.map(w => {
            const s = w.getStats();
            const effDmg = (s.damage || 0) * (player.stats.damageMult || 1);
            const effCD = (s.cooldown || 1) / (player.stats.attackSpeed || 1);
            const dps = (effDmg * (s.count || 1)) / effCD;
            return `<div style="margin-bottom:10px;"><strong>${w.name}</strong>: ${dps.toFixed(1)} DPS</div>`;
        }).join('');
    }

    renderTTK(data, totalDPS) {
        return `
            <p>COMBINED DPS: <span style="font-size:1.4em; color:#fff;">${totalDPS.toFixed(1)}</span></p>
            <table style="width:100%; text-align:left; border-collapse:collapse; margin-top:10px;">
                <tr style="opacity:0.6; font-size:0.8em;"><th>ENEMY</th><th>HP</th><th>TTK</th><th>STATUS</th></tr>
                ${data.map(d => `
                    <tr style="border-bottom: 1px solid #222;">
                        <td style="padding:8px 0;">${d.type.toUpperCase()}</td>
                        <td>${d.health.toFixed(0)}</td>
                        <td>${d.ttk.toFixed(2)}s</td>
                        <td style="color:${d.color}">${d.status}</td>
                    </tr>
                `).join('')}
            </table>
        `;
    }
}