import * as THREE from 'three';

export class BalanceTool {
    constructor() {
        this.element = null;
        this.isVisible = false;
        this.selectedCharacter = null;
        this.selectedWeapon = null;
        this.waveNumber = 1;
        this.createUI();
    }

    createUI() {
        this.element = document.createElement('div');
        this.element.id = 'balance-tool';
        this.element.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 90%;
            max-width: 1200px;
            max-height: 90vh;
            background: rgba(20, 20, 20, 0.98);
            border: 3px solid #00ff00;
            border-radius: 10px;
            padding: 20px;
            color: #00ff00;
            font-family: monospace;
            overflow-y: auto;
            z-index: 10000;
            display: none;
        `;

        const header = document.createElement('div');
        header.innerHTML = `
            <h1 style="margin: 0 0 20px 0; font-size: 2em;">⚖️ BALANCE ANALYZER</h1>
            <button id="close-balance-tool" style="position: absolute; top: 20px; right: 20px; padding: 10px 20px; background: #ff0000; border: none; color: white; cursor: pointer;">CLOSE [B]</button>
        `;
        this.element.appendChild(header);

        this.contentArea = document.createElement('div');
        this.element.appendChild(this.contentArea);

        document.body.appendChild(this.element);

        document.getElementById('close-balance-tool').onclick = () => this.hide();
    }

    show(player, gameManager) {
        this.isVisible = true;
        this.element.style.display = 'block';
        this.render(player, gameManager);
    }

    hide() {
        this.isVisible = false;
        this.element.style.display = 'none';
    }

    toggle(player, gameManager) {
        if (this.isVisible) {
            this.hide();
        } else {
            this.show(player, gameManager);
        }
    }

    render(player, gameManager) {
        if (!player) {
            this.contentArea.innerHTML = '<p>No active player. Start a game first.</p>';
            return;
        }

        const html = `
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                <div>
                    <h2>📊 Character Stats</h2>
                    ${this.renderCharacterStats(player)}
                </div>
                <div>
                    <h2>⚔️ Weapon Analysis</h2>
                    ${this.renderWeaponAnalysis(player)}
                </div>
            </div>
            <div style="margin-top: 20px;">
                <h2>🎯 DPS & Time-to-Kill</h2>
                ${this.renderDPSAnalysis(player, gameManager)}
            </div>
            <div style="margin-top: 20px;">
                <h2>📈 Balance Recommendations</h2>
                ${this.renderRecommendations(player, gameManager)}
            </div>
            <div style="margin-top: 20px;">
                <h2>📋 Export Data</h2>
                <button id="copy-balance-json" 
                        style="padding: 10px 20px; background: #0066ff; border: none; color: white; cursor: pointer;">
                    Copy JSON to Clipboard
                </button>
            </div>
        `;

        this.contentArea.innerHTML = html;

        // Attach clipboard handler safely (avoid embedding large JSON into inline HTML)
        const btn = document.getElementById('copy-balance-json');
        if (btn) {
            btn.addEventListener('click', () => {
                try {
                    const data = this.exportData(player, gameManager);
                    const json = JSON.stringify(data, null, 2);
                    navigator.clipboard.writeText(json).catch((err) => {
                        console.error('Clipboard write failed', err);
                        alert('Failed to copy to clipboard.');
                    });
                } catch (err) {
                    console.error('Failed to prepare export JSON', err);
                    alert('Failed to prepare JSON for copy.');
                }
            });
        }
    }

    renderCharacterStats(player) {
        const s = player.stats;
        return `
            <div style="background: rgba(255,255,255,0.05); padding: 10px; border-radius: 5px;">
                <p><strong>Type:</strong> ${player.type}</p>
                <p><strong>Health:</strong> ${player.currentHealth.toFixed(0)} / ${s.maxHealth.toFixed(0)}</p>
                <p><strong>Damage Mult:</strong> ${(s.damageMult * 100).toFixed(0)}%</p>
                <p><strong>Attack Speed:</strong> ${(s.attackSpeed * 100).toFixed(0)}%</p>
                <p><strong>Move Speed:</strong> ${s.moveSpeed.toFixed(2)}</p>
                <p><strong>Range:</strong> ${(s.range * 100).toFixed(0)}%</p>
                <p><strong>Crit:</strong> ${(s.critChance * 100).toFixed(1)}% (${(s.critDamage * 100).toFixed(0)}% dmg)</p>
                <p><strong>Dodge:</strong> ${(s.dodge * 100).toFixed(0)}%</p>
                <p><strong>Vampirism:</strong> ${(s.vampirism * 100).toFixed(1)}%</p>
            </div>
        `;
    }

    renderWeaponAnalysis(player) {
        if (!player.weapons || player.weapons.length === 0) {
            return '<p>No weapons equipped.</p>';
        }

        return player.weapons.map((w, i) => {
            const stats = w.getStats();
            const effectiveCooldown = (stats.cooldown || 1) / player.stats.attackSpeed;
            const effectiveDamage = (stats.damage || 0) * player.stats.damageMult;
            const dps = effectiveDamage / effectiveCooldown;

            return `
                <div style="background: rgba(255,255,255,0.05); padding: 10px; border-radius: 5px; margin-bottom: 10px;">
                    <h3>${w.name} (Lvl ${w.level})</h3>
                    <p><strong>Type:</strong> ${w.type}</p>
                    <p><strong>Base Damage:</strong> ${stats.damage || 0}</p>
                    <p><strong>Effective Damage:</strong> ${effectiveDamage.toFixed(1)}</p>
                    <p><strong>Cooldown:</strong> ${effectiveCooldown.toFixed(2)}s</p>
                    <p><strong>DPS:</strong> ${dps.toFixed(1)}</p>
                    ${stats.count ? `<p><strong>Projectiles:</strong> ${stats.count}</p>` : ''}
                    ${stats.piercing ? `<p><strong>Piercing:</strong> Yes</p>` : ''}
                </div>
            `;
        }).join('');
    }

    renderDPSAnalysis(player, gameManager) {
        const enemyTypes = ['basic', 'fast', 'tank', 'boss'];
        const wave = gameManager ? gameManager.waveNumber : 1;

        let totalDPS = 0;
        player.weapons.forEach(w => {
            const stats = w.getStats();
            const effectiveCooldown = (stats.cooldown || 1) / player.stats.attackSpeed;
            const effectiveDamage = (stats.damage || 0) * player.stats.damageMult;
            const count = stats.count || 1;
            totalDPS += (effectiveDamage * count) / effectiveCooldown;
        });

        // Adjust for crit
        const critMultiplier = 1 + (player.stats.critChance * (player.stats.critDamage - 1));
        totalDPS *= critMultiplier;

        const rows = enemyTypes.map(type => {
            const enemyConfig = this.getEnemyConfig(type);
            const ttk = enemyConfig.maxHealth / totalDPS;
            const enemySpeed = enemyConfig.moveSpeed;
            const engagementTime = 10 / enemySpeed; // Assume 10 unit approach distance
            const willSurvive = ttk > engagementTime;

            return `
                <tr style="background: ${willSurvive ? 'rgba(255,0,0,0.2)' : 'rgba(0,255,0,0.2)'};">
                    <td style="padding: 8px;">${type.toUpperCase()}</td>
                    <td>${enemyConfig.maxHealth}</td>
                    <td>${enemySpeed}</td>
                    <td>${ttk.toFixed(2)}s</td>
                    <td>${engagementTime.toFixed(2)}s</td>
                    <td>${willSurvive ? '⚠️ DANGEROUS' : '✅ SAFE'}</td>
                </tr>
            `;
        }).join('');

        return `
            <p><strong>Total Theoretical DPS:</strong> ${totalDPS.toFixed(1)} (with ${(critMultiplier * 100).toFixed(0)}% crit mult)</p>
            <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                <thead>
                    <tr style="background: rgba(255,255,255,0.1);">
                        <th style="padding: 8px; text-align: left;">Enemy Type</th>
                        <th>Health</th>
                        <th>Speed</th>
                        <th>Time to Kill</th>
                        <th>Approach Time</th>
                        <th>Assessment</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        `;
    }

    renderRecommendations(player, gameManager) {
        const recommendations = [];
        const s = player.stats;

        // DPS check
        let totalDPS = 0;
        player.weapons.forEach(w => {
            const stats = w.getStats();
            const effectiveCooldown = (stats.cooldown || 1) / s.attackSpeed;
            const effectiveDamage = (stats.damage || 0) * s.damageMult;
            totalDPS += effectiveDamage / effectiveCooldown;
        });

        if (totalDPS < 50) recommendations.push('⚠️ DPS too low - increase base weapon damage or attack speed');
        if (totalDPS > 300) recommendations.push('⚠️ DPS too high - reduce damage or increase cooldowns');

        if (s.moveSpeed < 3) recommendations.push('⚠️ Movement too slow - increase base speed');
        if (s.moveSpeed > 6) recommendations.push('⚠️ Movement too fast - reduce speed for better control');

        if (s.critChance > 0.5) recommendations.push('⚠️ Crit chance too high - cap at 50%');
        if (s.dodge > 0.3) recommendations.push('⚠️ Dodge too high - cap at 30%');

        if (player.weapons.length < 2) recommendations.push('💡 Consider adding a second weapon for variety');

        if (recommendations.length === 0) {
            recommendations.push('✅ Balance looks reasonable - test in gameplay');
        }

        return '<ul>' + recommendations.map(r => `<li style="margin: 5px 0;">${r}</li>`).join('') + '</ul>';
    }

    getEnemyConfig(type) {
        const configs = {
            basic: { maxHealth: 20, moveSpeed: 2.5 },
            fast: { maxHealth: 10, moveSpeed: 4.5 },
            tank: { maxHealth: 60, moveSpeed: 1.5 },
            boss: { maxHealth: 200, moveSpeed: 2.0 }
        };
        return configs[type] || configs.basic;
    }

    exportData(player, gameManager) {
        return {
            character: player.type,
            wave: gameManager ? gameManager.waveNumber : 0,
            stats: player.stats,
            weapons: player.weapons.map(w => ({
                id: w.id,
                name: w.name,
                level: w.level,
                stats: w.getStats()
            })),
            timestamp: new Date().toISOString()
        };
    }
}