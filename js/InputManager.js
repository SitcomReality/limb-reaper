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
                console.log('[InputManager] pointerdown ignored: target is interactive UI', e.target.tagName);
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

            console.log('[InputManager] pointerdown registered', { clientX: e.clientX, target: e.target?.tagName });
        });

        window.addEventListener('pointermove', (e) => {
            if (this.isDragging) {
                const dx = e.clientX - this.lastPointerX;
                // Accumulate rotation delta
                this.azimuthDelta -= dx * 0.015;
                this.lastPointerX = e.clientX;
                // Use log instead of debug to ensure visibility in standard console levels
                if (Math.abs(dx) > 0) {
                    console.log('[InputManager] Dragging camera:', { dx, currentAzimuthDelta: this.azimuthDelta.toFixed(4) });
                }
            }
        });

        window.addEventListener('pointerup', (e) => {
            if (this.isDragging) {
                console.log('[InputManager] pointerup: stopping drag');
                this.isDragging = false;
            }
        });

        window.addEventListener('pointercancel', () => {
            if (this.isDragging) {
                console.log('[InputManager] pointercancel: stopping drag');
                this.isDragging = false;
            }
        });

        window.addEventListener('wheel', (e) => {
            // Zoom sensitivity
            this.zoomDelta += e.deltaY * 0.015;
            console.log('[InputManager] wheel zoom:', { deltaY: e.deltaY, totalZoomDelta: this.zoomDelta.toFixed(4) });
        }, { passive: true });

        // Pinch to zoom still needs touch events as pointer events are separate per-finger
        window.addEventListener('touchstart', (e) => {
            if (e.touches.length === 2) {
                this.lastPinchDist = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
                console.log('[InputManager] touch pinch started', { lastPinchDist: this.lastPinchDist.toFixed(2) });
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
                console.log('[InputManager] pinch zooming:', { delta: delta.toFixed(2), totalZoomDelta: this.zoomDelta.toFixed(4) });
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
            `;
            document.body.appendChild(joystickContainer);

            const manager = nipplejs.default.create({
                zone: joystickContainer,
                mode: 'static',
                position: { left: '50%', top: '50%' },
                color: 'rgba(255, 255, 255, 0.5)',
                size: 120
            });

            manager.on('move', (evt, data) => {
                if (data.angle) {
                    const angle = data.angle.radian;
                    const force = Math.min(data.force, 2) / 2;
                    this.joyMoveX = Math.cos(angle) * force;
                    this.joyMoveY = -Math.sin(angle) * force;
                }
            });

            manager.on('end', () => {
                this.joyMoveX = 0;
                this.joyMoveY = 0;
            });
        } catch (err) {
            console.error("Failed to load nipplejs", err);
        }
    }

    updateKeyboardMovement() {
        let x = 0;
        let y = 0;
        if (this.keys['w']) y -= 1;
        if (this.keys['s']) y += 1;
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
        
        console.log('[InputManager] consuming deltas:', { azimuth: deltas.azimuth.toFixed(4), zoom: deltas.zoom.toFixed(4) });
        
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