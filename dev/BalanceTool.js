import * as THREE from 'three';
import { EnemyCharacter } from '../js/enemies/core/EnemyCharacter.js';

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
            <div style="position: absolute; top: 14px; right: 20px; display: flex; gap: 8px;">
                <button id="win-wave-btn" style="padding: 8px 10px; background: #00AA00; border: none; color: white; cursor: pointer; font-weight: bold;">WIN WAVE</button>
                <button id="give-meat-btn" style="padding: 8px 10px; background: #FFAA00; border: none; color: white; cursor: pointer; font-weight: bold;">+1000 MEAT</button>
                <button id="kill-player-btn" style="padding: 8px 10px; background: #CC0033; border: none; color: white; cursor: pointer; font-weight: bold;">KILL PLAYER</button>
                <button id="close-balance-tool" style="padding: 8px 10px; background: #777777; border: none; color: white; cursor: pointer;">CLOSE [B]</button>
            </div>
        `;
        this.element.appendChild(header);

        this.contentArea = document.createElement('div');
        this.element.appendChild(this.contentArea);

        document.body.appendChild(this.element);

        document.getElementById('close-balance-tool').onclick = () => this.hide();

        // Dev controls
        const winBtn = document.getElementById('win-wave-btn');
        if (winBtn) {
            winBtn.onclick = () => {
                const gm = window.gameManagerRef;
                if (!gm) return;
                // Force wave to end quickly: set remaining timer to 1 second so finish flow triggers
                gm.waveTimer = 1;
                // If not currently playing, let user know by nudging state (no-op otherwise)
                if (gm.state === 'PLAYING') {
                    // Ensure the manager processes the imminent completion (wave loop will call completeWave)
                    console.info('[BalanceTool] waveTimer set to 1s');
                }
            };
        }

        const meatBtn = document.getElementById('give-meat-btn');
        if (meatBtn) {
            meatBtn.onclick = () => {
                const gm = window.gameManagerRef;
                if (!gm) return;
                gm.meat = (gm.meat || 0) + 1000;
                if (gm.runStatsManager && gm.runStatsManager.currentStats) {
                    gm.runStatsManager.currentStats.meatCollected = (gm.runStatsManager.currentStats.meatCollected || 0) + 1000;
                }
                if (gm.ui) gm.ui.updateMeat(gm.meat);
                console.info('[BalanceTool] gave player 1000 meat');
            };
        }

        const killBtn = document.getElementById('kill-player-btn');
        if (killBtn) {
            killBtn.onclick = () => {
                const gm = window.gameManagerRef;
                const player = window.playerRef;
                if (!gm || !player) return;
                // Reduce player health to zero and trigger death sequence
                player.currentHealth = 0;
                gm.startDeathSequence();
                console.info('[BalanceTool] player health set to 0, death sequence started');
            };
        }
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

        const totalDPS = this.calculateTotalDPS(player);

        const html = `
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                <div>
                    <h2 style="color: #00ffff;">📊 Character Stats</h2>
                    ${this.renderCharacterStats(player)}
                </div>
                <div>
                    <h2 style="color: #ffff00;">⚔️ Weapon Analysis</h2>
                    ${this.renderWeaponAnalysis(player)}
                </div>
            </div>
            <div style="margin-top: 20px;">
                <h2 style="color: #ff00ff;">💎 Potential Upgrade Impact</h2>
                ${this.renderUpgradeImpact(player, gameManager, totalDPS)}
            </div>
            <div style="margin-top: 20px;">
                <h2 style="color: #ff8800;">🎯 DPS & Time-to-Kill (Wave ${gameManager ? gameManager.waveNumber : 1})</h2>
                ${this.renderDPSAnalysis(player, gameManager, totalDPS)}
            </div>
            <div style="margin-top: 20px;">
                <h2 style="color: #ff4444;">📈 Balance Recommendations</h2>
                ${this.renderRecommendations(player, gameManager, totalDPS)}
            </div>
            <div style="margin-top: 20px; background: rgba(0,0,0,0.3); padding: 15px; border-radius: 5px; border: 1px solid #444;">
                <h2 style="color: #ffffff;">📋 Export & Debug</h2>
                <button id="copy-balance-json" 
                        style="padding: 12px 24px; background: #0066ff; border: none; color: white; cursor: pointer; font-weight: bold; border-radius: 4px;">
                    Copy Build JSON to Clipboard
                </button>
                <p style="font-size: 0.8em; margin-top: 10px; color: #888;">Use this JSON to report balance bugs or save player builds for regression testing.</p>
            </div>
        `;

        this.contentArea.innerHTML = html;

        // Attach clipboard handler safely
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

    calculateTotalDPS(player) {
        let rawDPS = 0;
        player.weapons.forEach(w => {
            const stats = w.getStats();
            const effectiveCooldown = (stats.cooldown || 1) / player.stats.attackSpeed;
            const effectiveDamage = (stats.damage || 0) * player.stats.damageMult;
            const count = stats.count || 1;
            rawDPS += (effectiveDamage * count) / effectiveCooldown;
        });

        const critMultiplier = 1 + (player.stats.critChance * (player.stats.critDamage - 1));
        return rawDPS * critMultiplier;
    }

    renderDPSAnalysis(player, gameManager, totalDPS) {
        const enemyTypes = ['basic', 'fast', 'tank', 'boss'];
        const wave = gameManager ? gameManager.waveNumber : 1;

        const rows = enemyTypes.map(type => {
            const enemyConfig = this.getEnemyConfig(type);
            // Health scales with wave (conceptual scaling if not already implemented)
            const health = enemyConfig.maxHealth * (1 + (wave - 1) * 0.2); 
            const ttk = health / totalDPS;
            const enemySpeed = enemyConfig.moveSpeed;
            const engagementTime = 10 / enemySpeed; 
            
            let status = '✅ SAFE';
            let bgColor = 'rgba(0,255,0,0.15)';
            
            if (ttk > engagementTime) {
                status = '💀 LETHAL';
                bgColor = 'rgba(255,0,0,0.3)';
            } else if (ttk > engagementTime * 0.7) {
                status = '⚠️ TENSE';
                bgColor = 'rgba(255,165,0,0.2)';
            } else if (ttk < engagementTime * 0.1) {
                status = '⚡ OVERKILL';
                bgColor = 'rgba(0,180,255,0.2)';
            }

            return `
                <tr style="background: ${bgColor}; border-bottom: 1px solid #333;">
                    <td style="padding: 10px;">${type.toUpperCase()}</td>
                    <td>${health.toFixed(0)}</td>
                    <td>${enemySpeed}</td>
                    <td>${ttk.toFixed(2)}s</td>
                    <td>${engagementTime.toFixed(2)}s</td>
                    <td style="font-weight: bold;">${status}</td>
                </tr>
            `;
        }).join('');

        return `
            <p><strong>Combined Theoretical DPS:</strong> <span style="font-size: 1.2em; color: #fff;">${totalDPS.toFixed(1)}</span></p>
            <p style="font-size: 0.85em; opacity: 0.8; margin-bottom: 10px;">(Calculated based on 10 unit engagement distance and current wave scaling)</p>
            <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                <thead>
                    <tr style="background: rgba(255,255,255,0.15);">
                        <th style="padding: 10px; text-align: left;">Enemy</th>
                        <th style="text-align: left;">Health</th>
                        <th style="text-align: left;">Speed</th>
                        <th style="text-align: left;">TTK</th>
                        <th style="text-align: left;">Approach</th>
                        <th style="text-align: left;">Assessment</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        `;
    }

    renderUpgradeImpact(player, gameManager, currentDPS) {
        if (!gameManager || !gameManager.upgradeManager) return '<p>Upgrade data unavailable.</p>';
        
        // We look specifically at Common vs Legendary Damage to show the "magnitude problem"
        const baseDmgIncr = 0.15; // From UpgradeManager
        const legendaryMult = 6.0;
        
        const nextCommonDPS = currentDPS * (1 + baseDmgIncr);
        const nextLegendaryDPS = currentDPS * (1 + baseDmgIncr * legendaryMult);
        
        const commonGain = nextCommonDPS - currentDPS;
        const legendaryGain = nextLegendaryDPS - currentDPS;

        return `
            <div style="background: rgba(255,255,255,0.03); padding: 15px; border-radius: 8px; border: 1px solid #444;">
                <p><strong>Damage Upgrade Analysis:</strong></p>
                <div style="display: flex; gap: 20px; margin-top: 10px;">
                    <div style="flex: 1; border-left: 3px solid #fff; padding-left: 10px;">
                        <span style="color: #fff;">Common (+15%):</span><br/>
                        <span style="font-size: 1.2em;">+${commonGain.toFixed(1)} DPS</span>
                    </div>
                    <div style="flex: 1; border-left: 3px solid #ff8000; padding-left: 10px;">
                        <span style="color: #ff8000;">Legendary (+90%):</span><br/>
                        <span style="font-size: 1.2em; color: #ff8000;">+${legendaryGain.toFixed(1)} DPS</span>
                    </div>
                </div>
                <p style="margin-top: 15px; font-size: 0.9em; color: ${legendaryGain > currentDPS * 0.5 ? '#ff4444' : '#88ff88'};">
                    ${legendaryGain > currentDPS * 0.5 
                        ? '⚠️ ALERT: A single Legendary upgrade currently grants >50% power spike. This may cause sudden trivialization of content.' 
                        : '✅ Balanced: Single upgrades provide meaningful but non-breaking power jumps.'}
                </p>
            </div>
        `;
    }

    renderRecommendations(player, gameManager, totalDPS) {
        const recommendations = [];
        const s = player.stats;
        const wave = gameManager ? gameManager.waveNumber : 1;

        // Dynamic DPS Scaling check
        const expectedDPS = 30 + (wave * 15);
        if (totalDPS < expectedDPS * 0.5) recommendations.push('❌ CRITICAL: DPS is severely behind wave curve. Player likely to soft-lock.');
        if (totalDPS < expectedDPS) recommendations.push('⚠️ LOW: DPS is slightly below curve for this wave.');
        if (totalDPS > expectedDPS * 4) recommendations.push('🚨 OVERPOWERED: Player is shredding content. Consider reducing upgrade magnitudes.');

        // Stat Cap & Bloat Checks
        if (s.moveSpeed < 3) recommendations.push('⚠️ SLUGGISH: Movement speed is low. Arena navigation will feel frustrating.');
        if (s.moveSpeed > 7) recommendations.push('⚠️ SPEED BLOAT: Movement speed is too high. Control precision will suffer.');

        if (s.critChance > 0.7) recommendations.push('⛔ CRIT BLOAT: Crit chance > 70% makes criticals predictable and boring.');
        if (s.dodge > 0.4) recommendations.push('⛔ DODGE BLOAT: Dodge > 40% makes player effectively invincible. Cap suggested at 30%.');
        
        if (s.damageMult > 5.0) recommendations.push('🔺 MULTIPLIER BLOAT: Damage multiplier > 500% creates extreme scaling sensitivity.');

        if (player.weapons.length < 2 && wave > 3) recommendations.push('💡 VARIETY: Player still has only 1 weapon. Check drop rates/shop prices.');
        
        const hasSoulBolt = player.weapons.some(w => w.id === 'soul_bolt');
        if (hasSoulBolt) recommendations.push('✨ IDENTITY: Soul Bolt multi-shot (innate) is active. Scaling: 1 + 2*Lvl.');

        if (recommendations.length === 0) {
            recommendations.push('✅ STABLE: Build is within acceptable bounds for current content.');
        }

        return '<ul style="padding-left: 20px;">' + recommendations.map(r => `
            <li style="margin: 8px 0; color: ${r.includes('❌') || r.includes('🚨') || r.includes('⛔') ? '#ff4444' : '#ffcc00'};">
                ${r}
            </li>
        `).join('') + '</ul>';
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
        // Collect a rich dataset that defines the "rules" of the current game balance
        // as well as the specific player state.
        return {
            context: {
                timestamp: new Date().toISOString(),
                wave: gameManager ? gameManager.waveNumber : 0,
                enemyScalingFormula: "Health = Base * (1 + (wave - 1) * 0.2)",
                headsCollected: gameManager ? gameManager.headsCollected : 0,
                killCount: gameManager ? gameManager.killCount : 0
            },
            player: {
                type: player.type,
                stats: player.stats,
                weapons: player.weapons.map(w => ({
                    id: w.id,
                    name: w.name,
                    level: w.level,
                    type: w.type,
                    currentEffectiveStats: w.getStats()
                })),
                upgradeHistory: gameManager && gameManager.upgradeManager ? gameManager.upgradeManager.appliedUpgrades : []
            },
            definitions: {
                enemies: EnemyCharacter.ENEMY_TYPES,
                upgradePool: gameManager && gameManager.upgradeManager ? 
                    Object.values(gameManager.upgradeManager.availableUpgrades).map(u => ({
                        id: u.id,
                        name: u.name,
                        type: u.type,
                        rarity: u.rarity,
                        weight: u.weight,
                        baseCost: u.cost
                    })) : []
            },
            dpsAnalysis: {
                calculatedTotalDPS: this.calculateTotalDPS(player),
                ttkProjections: ['basic', 'fast', 'tank', 'boss'].map(type => {
                    const cfg = this.getEnemyConfig(type);
                    const wave = gameManager ? gameManager.waveNumber : 1;
                    const health = cfg.maxHealth * (1 + (wave - 1) * 0.2);
                    return {
                        enemy: type,
                        projectedHealth: health,
                        ttkSeconds: health / this.calculateTotalDPS(player)
                    };
                })
            }
        };
    }
}