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
        this.element.style.cssText = `
            position: fixed; 
            top: 20px; 
            left: 20px;
            background: rgba(30, 0, 0, 0.95); 
            border: 2px solid #ff4444;
            padding: 20px; 
            border-radius: 12px; 
            color: #ff4444;
            font-family: 'Fredoka One', monospace; 
            z-index: 10001; 
            display: none;
            box-shadow: 0 10px 30px rgba(0,0,0,0.8);
            width: 240px;
            pointer-events: auto;
        `;

        this.element.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px;">
                <h2 style="margin:0; font-size:1.2em;">DEv TOOL</h2>
                <span style="font-size:0.7em; background:#ff4444; color:#000; padding:2px 6px; border-radius:4px;">V</span>
            </div>
            <div style="display:flex; flex-direction:column; gap:12px">
                <button id="dev-win" class="dev-btn" style="background:#ff4444; color:#fff; border:none; padding:10px; cursor:pointer; font-weight:bold; border-radius:6px; transition: opacity 0.2s;">WIN WAVE (1s)</button>
                <button id="dev-kill-all" class="dev-btn" style="background:#800000; color:#fff; border:none; padding:10px; cursor:pointer; font-weight:bold; border-radius:6px; transition: opacity 0.2s;">KILL ALL ENEMIES</button>
                <button id="dev-meat" class="dev-btn" style="background:#ffa500; color:#fff; border:none; padding:10px; cursor:pointer; font-weight:bold; border-radius:6px; transition: opacity 0.2s;">+1000 MEAT</button>
                <button id="dev-kill" class="dev-btn" style="background:#000; color:#ff4444; border:1px solid #ff4444; padding:10px; cursor:pointer; font-weight:bold; border-radius:6px; transition: opacity 0.2s;">KILL PLAYER</button>
                <button id="dev-debug-weapons" class="dev-btn" style="background:#00838F; color:#fff; border:none; padding:10px; cursor:pointer; font-weight:bold; border-radius:6px; transition: opacity 0.2s;">LOG WEAPON STATE</button>
            </div>
            <div style="margin-top:15px; font-size:0.75em; opacity:0.6; text-align:center;">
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