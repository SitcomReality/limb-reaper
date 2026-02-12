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
            <div class="balance-header">
                <h1>⚖️ BALANCE ANALYZER</h1>
                <button id="close-balance" class="balance-close-btn">CLOSE [B]</button>
            </div>

            <div class="balance-grid">
                <section>
                    <h2 class="balance-section-title">📊 PLAYER STATS</h2>
                    ${this.renderStats(player)}
                </section>
                <section>
                    <h2 class="balance-section-title">⚔️ WEAPON DPS</h2>
                    ${this.renderWeapons(player)}
                </section>
            </div>

            <section style="margin-top:30px;">
                <h2 class="balance-section-title">🎯 TIME TO KILL (WAVE ${gameManager?.waveNumber || 1})</h2>
                ${this.renderTTK(ttkData, totalDPS)}
            </section>

            <section class="balance-recommendations">
                <h2 style="color: #fff; font-size: 1.2em;">📈 RECOMMENDATIONS</h2>
                <ul>
                    ${recommendations.map(r => `<li style="color: ${r.includes('✅') ? '#00ff00' : '#ffcc00'}">${r}</li>`).join('')}
                </ul>
            </section>

            <button id="copy-build" class="balance-copy-btn">COPY BUILD JSON</button>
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
            <div class="balance-stats-list">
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
            <table class="balance-ttk-table">
                <tr><th>ENEMY</th><th>HP</th><th>TTK</th><th>STATUS</th></tr>
                ${data.map(d => `
                    <tr>
                        <td>${d.type.toUpperCase()}</td>
                        <td>${d.health.toFixed(0)}</td>
                        <td>${d.ttk.toFixed(2)}s</td>
                        <td style="color:${d.color}">${d.status}</td>
                    </tr>
                `).join('')}
            </table>
        `;
    }
}