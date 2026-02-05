/**
 * TouchControls
 * Encapsulates joystick creation and HUD avoidance logic for mobile devices.
 * Decouples DOM-heavy mobile input from the core InputManager.
 */
export class TouchControls {
    constructor() {
        this.x = 0;
        this.y = 0;
        this.active = false;
        this._hudObserver = null;
        this._container = null;
    }

    async init() {
        try {
            const nipplejs = await import('https://esm.sh/nipplejs@0.10.1');
            
            this._container = this._createContainer();
            this._setupHudAvoidance();
            
            const manager = nipplejs.default.create({
                zone: this._container,
                mode: 'static',
                position: { left: '50%', top: '50%' },
                color: 'rgba(255, 255, 255, 0.5)',
                size: 120
            });

            manager.on('move', (evt, data) => {
                if (data.angle) {
                    const angle = data.angle.radian;
                    const force = Math.min(data.force, 2) / 2;
                    // Provide normalized X/Y for movement
                    this.x = Math.cos(angle) * force;
                    this.y = Math.sin(angle) * force;
                    this.active = true;
                }
            });

            manager.on('end', () => {
                this.x = 0;
                this.y = 0;
                this.active = false;
            });
        } catch (err) {
            console.error("[TouchControls] Failed to load nipplejs", err);
        }
    }

    _createContainer() {
        const div = document.createElement('div');
        div.id = 'joystick';
        div.style.cssText = `
            position: fixed;
            bottom: 40px;
            left: 40px;
            width: 120px;
            height: 120px;
            z-index: 1000;
            touch-action: none;
            transition: bottom 220ms cubic-bezier(0.2,0.9,0.2,1);
        `;
        document.body.appendChild(div);
        return div;
    }

    _setupHudAvoidance() {
        let isAdjusting = false;

        const adjust = () => {
            if (isAdjusting || !this._container) return;
            isAdjusting = true;

            try {
                const bottomBar = document.querySelector('.hud-bottom-bar');
                if (!bottomBar || bottomBar.classList.contains('collapsed')) {
                    this._container.style.bottom = '40px';
                } else {
                    const rect = bottomBar.getBoundingClientRect();
                    const margin = 18;
                    const estimatedHeight = window.innerWidth < 768 ? 160 : 200;
                    const height = rect.height > 50 ? rect.height : estimatedHeight;
                    this._container.style.bottom = `${Math.max(40, height + margin)}px`;
                }
                
                // NippleJS caches offsets; trigger resizes to force it to recalculate
                window.dispatchEvent(new Event('resize'));
                setTimeout(() => window.dispatchEvent(new Event('resize')), 250);
            } catch (e) {
                this._container.style.bottom = '40px';
            } finally {
                isAdjusting = false;
            }
        };

        window.addEventListener('resize', adjust);

        // Observe HUD changes to slide joystick
        const initSync = () => {
            const bottomBar = document.querySelector('.hud-bottom-bar');
            if (bottomBar) {
                this._hudObserver = new MutationObserver(adjust);
                this._hudObserver.observe(bottomBar, { attributes: true, attributeFilter: ['class'] });
                adjust();
            } else {
                setTimeout(initSync, 100);
            }
        };
        initSync();
    }

    dispose() {
        if (this._hudObserver) this._hudObserver.disconnect();
        if (this._container && this._container.parentNode) {
            this._container.parentNode.removeChild(this._container);
        }
    }
}