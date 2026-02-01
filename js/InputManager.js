export class InputManager {
    constructor() {
        this.keys = {};
        this.kbMoveX = 0;
        this.kbMoveY = 0;
        this.joyMoveX = 0;
        this.joyMoveY = 0;
        
        this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        
        // Camera controls
        this.azimuthDelta = 0;
        this.zoomDelta = 0;
        this.isDragging = false;
        this.lastPointerX = 0;
        this.lastPinchDist = 0;

        this.setupKeyboard();
        this.setupPointerCamera();
        
        if (this.isMobile) {
            this.setupMobileControls();
        }
    }

    setupKeyboard() {
        const handleKey = (e, isDown) => {
            const key = e.key.toLowerCase();
            this.keys[key] = isDown;
            
            // Map arrows to wasd
            if (key === 'arrowup') this.keys['w'] = isDown;
            if (key === 'arrowdown') this.keys['s'] = isDown;
            if (key === 'arrowleft') this.keys['a'] = isDown;
            if (key === 'arrowright') this.keys['d'] = isDown;
            
            this.updateKeyboardMovement();
            
            // Escape handler
            if (isDown && key === 'escape') {
                this.onEscape?.();
            }
        };

        // Attach keyboard listeners once, using the event object correctly
        window.addEventListener('keydown', (e) => handleKey(e, true));
        window.addEventListener('keyup', (e) => handleKey(e, false));
    }

    setupPointerCamera() {
        // Use pointer events for unified mouse/touch handling
        window.addEventListener('pointerdown', (e) => {
            // Safely check for buttons or interactive UI components
            const isInteractive = e.target && e.target.closest && (e.target.closest('button') || e.target.closest('#joystick'));
            if (isInteractive) {
                return;
            }
            
            this.isDragging = true;
            this.lastPointerX = e.clientX;
            
            // Capture pointer to ensure move/up events are caught even if leaving the element
            try {
                if (e.target && e.target.setPointerCapture) {
                    e.target.setPointerCapture(e.pointerId);
                }
            } catch (err) {
                console.warn('[InputManager] Failed to setPointerCapture', err);
            }
        });

        window.addEventListener('pointermove', (e) => {
            if (this.isDragging) {
                const dx = e.clientX - this.lastPointerX;
                // Accumulate rotation delta
                this.azimuthDelta -= dx * 0.015;
                this.lastPointerX = e.clientX;
                // Use log instead of debug to ensure visibility in standard console levels
                // dragging, no debug log
            }
        });

        window.addEventListener('pointerup', (e) => {
            if (this.isDragging) {
                this.isDragging = false;
            }
        });

        window.addEventListener('pointercancel', () => {
            if (this.isDragging) {
                this.isDragging = false;
            }
        });

        window.addEventListener('wheel', (e) => {
            // Zoom sensitivity
            this.zoomDelta += e.deltaY * 0.015;
        }, { passive: true });

        // Pinch to zoom still needs touch events as pointer events are separate per-finger
        window.addEventListener('touchstart', (e) => {
            if (e.touches.length === 2) {
                this.lastPinchDist = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
            }
        }, { passive: true });

        window.addEventListener('touchmove', (e) => {
            if (e.touches.length === 2) {
                const dist = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
                const delta = this.lastPinchDist - dist;
                this.zoomDelta += delta * 0.05;
                this.lastPinchDist = dist;
            }
        }, { passive: true });
    }

    async setupMobileControls() {
        try {
            const nipplejs = await import('https://esm.sh/nipplejs@0.10.1');
            
            const joystickContainer = document.createElement('div');
            joystickContainer.id = 'joystick';
            joystickContainer.style.cssText = `
                position: fixed;
                bottom: 40px;
                left: 40px;
                width: 120px;
                height: 120px;
                z-index: 1000;
                touch-action: none;
                transition: bottom 220ms cubic-bezier(0.2,0.9,0.2,1);
            `;
            document.body.appendChild(joystickContainer);

            // Store manager so we can recreate it whenever the container moves.
            this._nippleModule = nipplejs.default;
            this._nippleManager = null;

            const createManager = () => {
                // If there is an existing manager, destroy it cleanly first.
                try {
                    if (this._nippleManager && typeof this._nippleManager.destroy === 'function') {
                        this._nippleManager.destroy();
                    }
                } catch (e) {
                    console.warn('Failed to destroy existing nipple manager', e);
                }

                // Create a fresh manager attached to the (possibly moved) container.
                this._nippleManager = this._nippleModule.create({
                    zone: joystickContainer,
                    mode: 'static',
                    position: { left: '50%', top: '50%' },
                    color: 'rgba(255, 255, 255, 0.5)',
                    size: 120
                });

                // Wire up events (rebind after recreate)
                this._nippleManager.on('move', (evt, data) => {
                    if (data.angle) {
                        const angle = data.angle.radian;
                        const force = Math.min(data.force, 2) / 2;
                        // Invert vertical axis so pushing joystick up produces positive forward (y > 0)
                        this.joyMoveX = Math.cos(angle) * force;
                        this.joyMoveY = Math.sin(angle) * force;
                    }
                });

                this._nippleManager.on('end', () => {
                    this.joyMoveX = 0;
                    this.joyMoveY = 0;
                });
            };

            // Helper to adjust joystick vertical position based on bottom HUD bar
            const adjustJoystickForHud = () => {
                try {
                    const bottomBar = document.querySelector('.hud-bottom-bar');
                    if (!bottomBar) {
                        joystickContainer.style.bottom = '40px';
                    } else {
                        const isCollapsed = bottomBar.classList.contains('collapsed');
                        if (isCollapsed) {
                            joystickContainer.style.bottom = '40px';
                        } else {
                            // Move joystick above the expanded bottom bar, with a small margin
                            const rect = bottomBar.getBoundingClientRect();
                            const margin = 18;
                            const newBottom = Math.max(40, rect.height + margin);
                            joystickContainer.style.bottom = `${newBottom}px`;
                        }
                    }

                    // IMPORTANT: Recreate the nipple manager after the container has moved so the internal
                    // touch coordinate mapping (which is computed at creation) matches the new position.
                    // Small delay ensures CSS transition completes and layout is updated.
                    requestAnimationFrame(() => {
                        // give one frame for layout, then recreate
                        createManager();
                    });
                } catch (e) {
                    joystickContainer.style.bottom = '40px';
                    requestAnimationFrame(createManager);
                }
            };

            // Initial creation
            createManager();

            // Initial adjustment and on window resize
            adjustJoystickForHud();
            window.addEventListener('resize', adjustJoystickForHud);

            // Observe class changes on HUD bottom bar so joystick can slide out of the way
            const observeHud = () => {
                const bottomBar = document.querySelector('.hud-bottom-bar');
                if (!bottomBar) return null;
                const mo = new MutationObserver(mutations => {
                    for (const m of mutations) {
                        if (m.type === 'attributes' && m.attributeName === 'class') {
                            adjustJoystickForHud();
                        }
                    }
                });
                mo.observe(bottomBar, { attributes: true, attributeFilter: ['class'] });
                return mo;
            };

            const hudObserver = observeHud();

            // Clean-up if needed when page unloads
            window.addEventListener('beforeunload', () => {
                try {
                    if (hudObserver) hudObserver.disconnect();
                    if (this._nippleManager && typeof this._nippleManager.destroy === 'function') {
                        this._nippleManager.destroy();
                    }
                } catch (e) {}
            });
        } catch (err) {
            console.error("Failed to load nipplejs", err);
        }
    }

    updateKeyboardMovement() {
        let x = 0;
        let y = 0;
        // Swap W/S so W produces a positive forward value (works with camera-relative mapping)
        if (this.keys['w']) y += 1;
        if (this.keys['s']) y -= 1;
        if (this.keys['a']) x -= 1;
        if (this.keys['d']) x += 1;
        
        // Normalize keyboard vector
        if (x !== 0 || y !== 0) {
            const len = Math.sqrt(x * x + y * y);
            this.kbMoveX = x / len;
            this.kbMoveY = y / len;
        } else {
            this.kbMoveX = 0;
            this.kbMoveY = 0;
        }
    }

    consumeDeltas() {
        if (this.azimuthDelta === 0 && this.zoomDelta === 0) {
            return { azimuth: 0, zoom: 0 };
        }

        const deltas = {
            azimuth: this.azimuthDelta,
            zoom: this.zoomDelta
        };
        
        this.azimuthDelta = 0;
        this.zoomDelta = 0;
        return deltas;
    }

    getMoveDirection() {
        // Priority to keyboard if active, else joystick
        if (this.kbMoveX !== 0 || this.kbMoveY !== 0) {
            return { x: this.kbMoveX, y: this.kbMoveY };
        }
        return { x: this.joyMoveX, y: this.joyMoveY };
    }

    dispose() {}
}