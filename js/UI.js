export class UI {
    constructor(gameManager, audioManager) {
        this.gameManager = gameManager;
        this.audioManager = audioManager;
        this.createUI();
    }

    createUI() {
        // Main UI Container
        this.container = document.createElement('div');
        this.container.id = 'ui-container';
        this.container.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            font-family: 'Noto Sans', sans-serif;
            z-index: 10;
        `;
        document.body.appendChild(this.container);

        // Screens
        this.createStartScreen();
        this.createCharacterSelect();
        this.createHUD();
        this.createUpgradeScreen();
        this.createPauseMenu();
        this.createGameOver();
    }

    createStartScreen() {
        this.startScreen = document.createElement('div');
        this.startScreen.id = 'start-screen';
        this.startScreen.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(10, 10, 15, 0.95);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            pointer-events: auto;
            color: white;
        `;

        const title = document.createElement('h1');
        title.textContent = 'LIMB REAPER';
        title.style.cssText = `
            font-size: 4em;
            margin-bottom: 60px;
            color: #e74c3c;
            text-shadow: 0 0 20px #c0392b;
            letter-spacing: 5px;
            text-align: center;
        `;

        const menuContainer = document.createElement('div');
        menuContainer.style.cssText = `
            display: flex;
            flex-direction: column;
            gap: 20px;
            width: 250px;
        `;

        this.continueBtn = this.createButton('CONTINUE', () => this.onContinue?.());
        this.continueBtn.style.display = 'none'; // Hidden by default
        
        const newGameBtn = this.createButton('NEW GAME', () => this.onNewGame?.());
        
        // Add a clean reset button just in case
        const resetBtn = this.createButton('CLEAR SAVE', () => {
             if(confirm("Delete save data?")) {
                 this.gameManager.saveManager.deleteSave();
                 location.reload();
             }
        });
        resetBtn.style.fontSize = '0.8em';
        resetBtn.style.opacity = '0.7';

        menuContainer.appendChild(this.continueBtn);
        menuContainer.appendChild(newGameBtn);
        menuContainer.appendChild(resetBtn);
        
        this.startScreen.appendChild(title);
        this.startScreen.appendChild(menuContainer);
        this.container.appendChild(this.startScreen);
    }

    createPauseMenu() {
        this.pauseMenu = document.createElement('div');
        this.pauseMenu.id = 'pause-menu';
        this.pauseMenu.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.8);
            backdrop-filter: blur(5px);
            display: none;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            pointer-events: auto;
            color: white;
            z-index: 100;
        `;

        const title = document.createElement('h2');
        title.textContent = 'PAUSED';
        title.style.cssText = `
            font-size: 3em;
            margin-bottom: 40px;
            letter-spacing: 3px;
        `;

        const menuContainer = document.createElement('div');
        menuContainer.style.cssText = `
            display: flex;
            flex-direction: column;
            gap: 20px;
            width: 250px;
        `;

        const resumeBtn = this.createButton('RESUME', () => this.gameManager.resumeGame());
        
        const volumeBtn = this.createButton('MUTE AUDIO', (e) => {
            const isMuted = this.audioManager.toggleMute();
            e.target.textContent = isMuted ? 'UNMUTE AUDIO' : 'MUTE AUDIO';
        });

        const quitBtn = this.createButton('QUIT TO TITLE', () => {
             this.gameManager.saveGame(window.playerRef); // Hacky ref to player for saving on quit
             location.reload();
        });

        menuContainer.appendChild(resumeBtn);
        menuContainer.appendChild(volumeBtn);
        menuContainer.appendChild(quitBtn);

        this.pauseMenu.appendChild(title);
        this.pauseMenu.appendChild(menuContainer);
        this.container.appendChild(this.pauseMenu);
    }

    createButton(text, onClick) {
        const btn = document.createElement('button');
        btn.textContent = text;
        btn.style.cssText = `
            background: transparent;
            color: white;
            border: 2px solid white;
            padding: 15px 0;
            font-size: 1.2em;
            font-weight: bold;
            cursor: pointer;
            transition: all 0.2s;
            font-family: inherit;
        `;
        
        btn.onmouseenter = () => {
            btn.style.background = 'white';
            btn.style.color = 'black';
        };
        btn.onmouseleave = () => {
            btn.style.background = 'transparent';
            btn.style.color = 'white';
        };
        
        btn.onclick = (e) => {
            // this.audioManager.playSound('click'); 
            onClick(e);
        };
        
        return btn;
    }

    createCharacterSelect() {
        this.characterSelect = document.createElement('div');
        this.characterSelect.id = 'character-select';
        this.characterSelect.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.9);
            display: none;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            pointer-events: auto;
        `;

        const title = document.createElement('h1');
        title.textContent = 'Choose Your Fighter';
        title.style.cssText = `
            color: white;
            font-size: 2.5em;
            margin-bottom: 40px;
            text-align: center;
        `;
        this.characterSelect.appendChild(title);

        const buttonContainer = document.createElement('div');
        buttonContainer.style.cssText = `
            display: flex;
            gap: 30px;
            flex-wrap: wrap;
            justify-content: center;
            max-width: 600px;
        `;

        // Create character buttons
        const characters = ['brawler', 'pyromancer'];
        characters.forEach(type => {
            const config = this.getCharacterConfig(type);
            const button = document.createElement('button');
            button.style.cssText = `
                background: white;
                border: none;
                padding: 30px;
                border-radius: 10px;
                cursor: pointer;
                transition: transform 0.2s;
                min-width: 200px;
                pointer-events: auto;
                font-family: inherit;
            `;
            button.onmouseenter = () => button.style.transform = 'scale(1.05)';
            button.onmouseleave = () => button.style.transform = 'scale(1)';
            
            const name = document.createElement('div');
            name.textContent = config.name;
            name.style.cssText = `
                font-size: 1.5em;
                font-weight: bold;
                margin-bottom: 10px;
            `;
            
            const desc = document.createElement('div');
            desc.textContent = config.description;
            desc.style.cssText = `
                font-size: 0.9em;
                color: #666;
            `;
            
            button.appendChild(name);
            button.appendChild(desc);
            button.onclick = () => this.onCharacterSelected(type);
            
            buttonContainer.appendChild(button);
        });

        this.characterSelect.appendChild(buttonContainer);
        this.container.appendChild(this.characterSelect);
    }

    createHUD() {
        this.hud = document.createElement('div');
        this.hud.id = 'hud';
        this.hud.style.cssText = `
            position: absolute;
            top: 20px;
            left: 0;
            width: 100%;
            padding: 0 20px;
            box-sizing: border-box;
            display: none;
            pointer-events: none; 
        `;

        // Top bar
        const topBar = document.createElement('div');
        topBar.style.cssText = `
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: rgba(0, 0, 0, 0.5);
            padding: 15px 20px;
            border-radius: 10px;
            color: white;
            pointer-events: auto; 
        `;

        // Health bar
        const healthContainer = document.createElement('div');
        healthContainer.style.cssText = `
            flex: 1;
            max-width: 300px;
        `;
        
        const healthLabel = document.createElement('div');
        healthLabel.textContent = 'HEALTH';
        healthLabel.style.cssText = `
            font-size: 0.8em;
            margin-bottom: 5px;
        `;
        
        const healthBarBg = document.createElement('div');
        healthBarBg.style.cssText = `
            width: 100%;
            height: 20px;
            background: rgba(255, 255, 255, 0.2);
            border-radius: 10px;
            overflow: hidden;
        `;
        
        this.healthBar = document.createElement('div');
        this.healthBar.style.cssText = `
            width: 100%;
            height: 100%;
            background: #4CAF50;
            transition: width 0.3s, background 0.3s;
        `;
        
        healthBarBg.appendChild(this.healthBar);
        healthContainer.appendChild(healthLabel);
        healthContainer.appendChild(healthBarBg);

        // Wave number
        this.waveDisplay = document.createElement('div');
        this.waveDisplay.style.cssText = `
            font-size: 1.5em;
            font-weight: bold;
            margin: 0 20px;
        `;
        this.waveDisplay.textContent = 'Wave 1';

        // Pause Button & Kill Counter Wrapper
        const rightSide = document.createElement('div');
        rightSide.style.cssText = 'display: flex; align-items: center; gap: 20px;';

        this.killDisplay = document.createElement('div');
        this.killDisplay.style.cssText = `
            text-align: right;
        `;
        this.killDisplay.innerHTML = `
            <div style="font-size: 0.8em;">KILLS</div>
            <div style="font-size: 1.5em; font-weight: bold;">0</div>
        `;

        const pauseBtn = document.createElement('button');
        pauseBtn.innerHTML = '&#10074;&#10074;'; // Pause icon
        pauseBtn.style.cssText = `
            background: transparent;
            border: 2px solid rgba(255,255,255,0.5);
            color: white;
            width: 40px;
            height: 40px;
            border-radius: 50%;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
        `;
        pauseBtn.onclick = () => this.gameManager.pauseGame();

        rightSide.appendChild(this.killDisplay);
        rightSide.appendChild(pauseBtn);

        topBar.appendChild(healthContainer);
        topBar.appendChild(this.waveDisplay);
        topBar.appendChild(rightSide);
        
        this.hud.appendChild(topBar);
        this.container.appendChild(this.hud);
    }

    createUpgradeScreen() {
        this.upgradeScreen = document.createElement('div');
        this.upgradeScreen.id = 'upgrade-screen';
        this.upgradeScreen.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.95);
            display: none;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            pointer-events: auto;
        `;

        this.upgradeTitle = document.createElement('h2');
        this.upgradeTitle.textContent = 'Choose an Upgrade';
        this.upgradeTitle.style.cssText = `
            color: white;
            font-size: 2em;
            margin-bottom: 40px;
        `;
        this.upgradeScreen.appendChild(this.upgradeTitle);

        this.upgradeContainer = document.createElement('div');
        this.upgradeContainer.style.cssText = `
            display: flex;
            gap: 20px;
            flex-wrap: wrap;
            justify-content: center;
            max-width: 900px;
        `;
        this.upgradeScreen.appendChild(this.upgradeContainer);

        this.container.appendChild(this.upgradeScreen);
    }

    createGameOver() {
        this.gameOver = document.createElement('div');
        this.gameOver.id = 'game-over';
        this.gameOver.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.9);
            display: none;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            pointer-events: auto;
            color: white;
        `;

        const title = document.createElement('h1');
        title.textContent = 'GAME OVER';
        title.style.cssText = `
            font-size: 3em;
            margin-bottom: 20px;
            color: #ff4444;
        `;

        this.gameOverStats = document.createElement('div');
        this.gameOverStats.style.cssText = `
            font-size: 1.2em;
            margin-bottom: 40px;
            text-align: center;
        `;

        const restartButton = this.createButton('RESTART', () => location.reload());
        restartButton.style.padding = '15px 40px';

        this.gameOver.appendChild(title);
        this.gameOver.appendChild(this.gameOverStats);
        this.gameOver.appendChild(restartButton);
        this.container.appendChild(this.gameOver);
    }

    getCharacterConfig(type) {
        return {
            brawler: {
                name: 'Brawler',
                description: 'High damage, slow attacks, single target'
            },
            pyromancer: {
                name: 'Pyromancer',
                description: 'Fast attacks, AoE and DoT focused'
            }
        }[type];
    }

    onCharacterSelected(type) {
        this.onCharacterSelect?.(type);
    }

    // --- Show/Hide Logic ---

    hideAll() {
        const screens = [
            this.startScreen, 
            this.characterSelect, 
            this.hud, 
            this.upgradeScreen, 
            this.pauseMenu, 
            this.gameOver
        ];
        screens.forEach(s => s.style.display = 'none');
    }

    showStartScreen(hasSave) {
        this.hideAll();
        this.startScreen.style.display = 'flex';
        this.continueBtn.style.display = hasSave ? 'block' : 'none';
    }

    showPauseMenu() {
        // Overlay HUD
        this.hud.style.display = 'block';
        this.pauseMenu.style.display = 'flex';
    }

    showCharacterSelect() {
        this.hideAll();
        this.characterSelect.style.display = 'flex';
    }

    showHUD() {
        this.hideAll();
        this.hud.style.display = 'block';
    }

    showUpgrades(upgrades, isBossWave) {
        this.hideAll();
        this.upgradeScreen.style.display = 'flex';
        
        this.upgradeTitle.textContent = isBossWave ? 'Choose an Ability!' : 'Choose an Upgrade';
        this.upgradeContainer.innerHTML = '';
        
        upgrades.forEach(upgrade => {
            const card = document.createElement('button');
            card.style.cssText = `
                background: ${upgrade.type === 'ability' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'white'};
                color: ${upgrade.type === 'ability' ? 'white' : 'black'};
                border: none;
                padding: 30px 20px;
                border-radius: 15px;
                cursor: pointer;
                transition: transform 0.2s, box-shadow 0.2s;
                min-width: 250px;
                max-width: 280px;
                pointer-events: auto;
                box-shadow: 0 4px 6px rgba(0,0,0,0.3);
                font-family: inherit;
            `;
            
            card.onmouseenter = () => {
                card.style.transform = 'translateY(-5px) scale(1.02)';
                card.style.boxShadow = '0 8px 15px rgba(0,0,0,0.4)';
            };
            card.onmouseleave = () => {
                card.style.transform = 'translateY(0) scale(1)';
                card.style.boxShadow = '0 4px 6px rgba(0,0,0,0.3)';
            };
            
            const name = document.createElement('div');
            name.textContent = upgrade.name;
            name.style.cssText = `
                font-size: 1.4em;
                font-weight: bold;
                margin-bottom: 15px;
            `;
            
            const rarity = document.createElement('div');
            rarity.textContent = upgrade.rarity.toUpperCase();
            rarity.style.cssText = `
                font-size: 0.7em;
                opacity: 0.7;
                margin-bottom: 10px;
                letter-spacing: 1px;
            `;
            
            const desc = document.createElement('div');
            desc.textContent = upgrade.description;
            desc.style.cssText = `
                font-size: 1em;
                line-height: 1.4;
                opacity: 0.9;
            `;
            
            card.appendChild(rarity);
            card.appendChild(name);
            card.appendChild(desc);
            card.onclick = () => this.onUpgradeSelect?.(upgrade.id);
            
            this.upgradeContainer.appendChild(card);
        });
    }

    showGameOver(stats) {
        this.hideAll();
        this.gameOver.style.display = 'flex';
        
        this.gameOverStats.innerHTML = `
            <div>Waves Survived: ${stats.waves}</div>
            <div>Enemies Killed: ${stats.kills}</div>
        `;
    }

    updateHealth(current, max) {
        const percent = (current / max) * 100;
        this.healthBar.style.width = `${percent}%`;
        
        if (percent > 60) {
            this.healthBar.style.background = '#4CAF50';
        } else if (percent > 30) {
            this.healthBar.style.background = '#FFA500';
        } else {
            this.healthBar.style.background = '#ff4444';
        }
    }

    updateWave(wave) {
        this.waveDisplay.textContent = `Wave ${wave}`;
    }

    updateKills(kills) {
        this.killDisplay.innerHTML = `
            <div style="font-size: 0.8em;">KILLS</div>
            <div style="font-size: 1.5em; font-weight: bold;">${kills}</div>
        `;
    }
}