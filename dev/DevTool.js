/**
 * DevTool
 * Discrete interface for developer cheats and state manipulation.
 * Accessed via the 'V' key.
 */
export class DevTool {
    constructor() {
        this.element = null;
        this.isVisible = false;
        this.createUI();
    }

    createUI() {
        this.element = document.createElement('div');
        this.element.id = 'dev-tool-panel';

        this.element.innerHTML = `
            <div class="dev-header">
                <h2>DEv TOOL</h2>
                <span class="dev-key-hint">V</span>
            </div>
            <div class="dev-btn-group">
                <button id="dev-win" class="dev-btn dev-btn-win">WIN WAVE (1s)</button>
                <button id="dev-kill-all" class="dev-btn dev-btn-kill-all">KILL ALL ENEMIES</button>
                <button id="dev-meat" class="dev-btn dev-btn-meat">+1000 MEAT</button>
                <button id="dev-kill" class="dev-btn dev-btn-kill-player">KILL PLAYER</button>
                <button id="dev-debug-weapons" class="dev-btn dev-btn-debug">LOG WEAPON STATE</button>
            </div>
            <div class="dev-footer">
                CHEATS ENABLED
            </div>
        `;

        document.body.appendChild(this.element);

        this.element.querySelector('#dev-win').onclick = () => {
            const gm = window.gameManagerRef;
            if (gm) {
                // Set timer to 1 second remaining so it triggers the transition logic naturally
                gm.waveTimer = 1.0;
                console.info('[DevTool] Advancing wave timer to 1s');
            }
        };

        this.element.querySelector('#dev-kill-all').onclick = () => {
            const gm = window.gameManagerRef;
            if (gm) {
                gm.killAllEnemies();
                console.info('[DevTool] Killing all enemies');
            }
        };

        this.element.querySelector('#dev-meat').onclick = () => {
            const gm = window.gameManagerRef;
            if (gm) {
                gm.meat += 1000;
                gm.runStatsManager.stats.meatCollected += 1000;
                gm.ui?.updateMeat(gm.meat);
                console.info('[DevTool] Granted 1000 meat');
            }
        };

        this.element.querySelector('#dev-kill').onclick = () => {
            const gm = window.gameManagerRef;
            const player = window.playerRef;
            if (gm && player) {
                player.currentHealth = 0;
                gm.startDeathSequence();
                console.info('[DevTool] Triggering player death');
            }
        };

        this.element.querySelector('#dev-debug-weapons').onclick = () => {
            const player = window.playerRef;
            if (!player) {
                console.warn('[DevTool] No player found to debug.');
                return;
            }
            console.group('%c 🛠️ WEAPON DEBUG REPORT ', 'background: #00838F; color: white; font-weight: bold;');
            player.weapons.forEach((w, i) => {
                const stats = w.getStats();
                const mapped = w.getMappedStats();
                console.group(`Slot ${i + 1}: ${w.name} (${w.id})`);
                console.log('Level:', w.level);
                console.log('Enabled:', w.enabled);
                console.log('Raw Effects Object:', { ...w.effects });
                console.log('Base Stats:', stats);
                console.log('Mapped Stats (Applied):', mapped);
                console.groupEnd();
            });
            console.log('Player Global Stats:', { ...player.stats });
            console.groupEnd();
            alert('Weapon state logged to browser console (F12).');
        };
        
        // Add hover effects
        this.element.querySelectorAll('.dev-btn').forEach(btn => {
            btn.onmouseenter = () => btn.style.opacity = '0.8';
            btn.onmouseleave = () => btn.style.opacity = '1.0';
        });
    }

    toggle() {
        this.isVisible = !this.isVisible;
        this.element.style.display = this.isVisible ? 'block' : 'none';
        
        // If balance tool is open, maybe close it? (User preference)
        if (this.isVisible && window.balanceToolRef?.isVisible) {
            window.balanceToolRef.hide();
        }
    }
}