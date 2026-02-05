import { TouchControls } from './input/TouchControls.js';

/**
 * InputManager
 * Centralizes input handling for keyboard and camera.
 * Delegates mobile touch/joystick logic to TouchControls module.
 */
export class InputManager {
    constructor() {
        this.keys = {};
        this.kbMoveX = 0;
        this.kbMoveY = 0;
        
        this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        this.touch = null;
        
        // Camera controls state
        this.azimuthDelta = 0;
        this.zoomDelta = 0;
        this.isDragging = false;
        this.lastPointerX = 0;
        this.lastPinchDist = 0;

        this._initListeners();
        
        if (this.isMobile) {
            this.touch = new TouchControls();
            this.touch.init();
        }
    }

    _initListeners() {
        // Keyboard
        window.addEventListener('keydown', (e) => this._handleKeyEvent(e, true));
        window.addEventListener('keyup', (e) => this._handleKeyEvent(e, false));

        // Pointer (Mouse/Touch Camera)
        window.addEventListener('pointerdown', (e) => this._handlePointerDown(e));
        window.addEventListener('pointermove', (e) => this._handlePointerMove(e));
        window.addEventListener('pointerup', () => this.isDragging = false);
        window.addEventListener('pointercancel', () => this.isDragging = false);

        // Zoom
        window.addEventListener('wheel', (e) => {
            this.zoomDelta += e.deltaY * 0.015;
        }, { passive: true });

        // Pinch Zoom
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
                this.zoomDelta += (this.lastPinchDist - dist) * 0.05;
                this.lastPinchDist = dist;
            }
        }, { passive: true });
    }

    _handleKeyEvent(e, isDown) {
        const key = e.key.toLowerCase();
        this.keys[key] = isDown;
        
        // Map arrows to WASD
        if (key === 'arrowup') this.keys['w'] = isDown;
        if (key === 'arrowdown') this.keys['s'] = isDown;
        if (key === 'arrowleft') this.keys['a'] = isDown;
        if (key === 'arrowright') this.keys['d'] = isDown;
        
        this.updateKeyboardMovement();
        
        if (isDown && key === 'escape') {
            this.onEscape?.();
        }
    }

    _handlePointerDown(e) {
        const isInteractive = e.target && e.target.closest && (e.target.closest('button') || e.target.closest('#joystick'));
        if (isInteractive) return;
        
        this.isDragging = true;
        this.lastPointerX = e.clientX;
        
        try {
            if (e.target && e.target.setPointerCapture) {
                e.target.setPointerCapture(e.pointerId);
            }
        } catch (err) {}
    }

    _handlePointerMove(e) {
        if (this.isDragging) {
            const dx = e.clientX - this.lastPointerX;
            this.azimuthDelta -= dx * 0.015;
            this.lastPointerX = e.clientX;
        }
    }

    updateKeyboardMovement() {
        let x = 0, y = 0;
        if (this.keys['w']) y += 1;
        if (this.keys['s']) y -= 1;
        if (this.keys['a']) x -= 1;
        if (this.keys['d']) x += 1;
        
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
        const deltas = { azimuth: this.azimuthDelta, zoom: this.zoomDelta };
        this.azimuthDelta = 0;
        this.zoomDelta = 0;
        return deltas;
    }

    getMoveDirection() {
        if (this.kbMoveX !== 0 || this.kbMoveY !== 0) {
            return { x: this.kbMoveX, y: this.kbMoveY };
        }
        if (this.touch && this.touch.active) {
            return { x: this.touch.x, y: this.touch.y };
        }
        return { x: 0, y: 0 };
    }

    dispose() {
        if (this.touch) this.touch.dispose();
    }
}