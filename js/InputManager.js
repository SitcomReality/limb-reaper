export class InputManager {
    constructor() {
        this.keys = {};
        this.moveX = 0;
        this.moveY = 0;
        this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        
        // Camera controls
        this.azimuthDelta = 0;
        this.zoomDelta = 0;
        this.isDragging = false;
        this.lastMouseX = 0;
        this.lastPinchDist = 0;

        this.setupKeyboard();
        this.setupMouseCamera();
        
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
            
            this.updateMovement();
        };

        window.addEventListener('keydown', (e) => handleKey(e, true));
        window.addEventListener('keyup', (e) => handleKey(e, false));
    }

    setupMouseCamera() {
        window.addEventListener('mousedown', (e) => {
            // Only rotate if not clicking on active UI elements like buttons
            if (e.target.closest('button')) return;
            
            this.isDragging = true;
            this.lastMouseX = e.clientX;
        });

        window.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                const dx = e.clientX - this.lastMouseX;
                this.azimuthDelta -= dx * 0.01;
                this.lastMouseX = e.clientX;
            }
        });

        window.addEventListener('mouseup', () => {
            this.isDragging = false;
        });

        window.addEventListener('wheel', (e) => {
            // Zoom sensitivity
            this.zoomDelta += e.deltaY * 0.01;
        }, { passive: true });

        // Mobile touch camera (rotation + pinch)
        window.addEventListener('touchstart', (e) => {
            if (e.target.tagName !== 'CANVAS') return;
            
            if (e.touches.length === 1) {
                this.isDragging = true;
                this.lastMouseX = e.touches[0].clientX;
            } else if (e.touches.length === 2) {
                this.lastPinchDist = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
            }
        });

        window.addEventListener('touchmove', (e) => {
            if (e.touches.length === 1 && this.isDragging) {
                const dx = e.touches[0].clientX - this.lastMouseX;
                this.azimuthDelta -= dx * 0.01;
                this.lastMouseX = e.touches[0].clientX;
            } else if (e.touches.length === 2) {
                const dist = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
                const delta = this.lastPinchDist - dist;
                this.zoomDelta += delta * 0.05;
                this.lastPinchDist = dist;
            }
        }, { passive: false });

        window.addEventListener('touchend', () => {
            this.isDragging = false;
        });
    }

    async setupMobileControls() {
        // Dynamically import nipplejs
        const nipplejs = await import('https://esm.sh/nipplejs@0.10.1');
        
        const joystickContainer = document.createElement('div');
        joystickContainer.id = 'joystick';
        joystickContainer.style.cssText = `
            position: fixed;
            bottom: 40px;
            left: 40px;
            width: 120px;
            height: 120px;
            z-index: 100;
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
            const angle = data.angle.radian;
            const force = Math.min(data.force, 2) / 2;
            
            this.moveX = Math.cos(angle) * force;
            this.moveY = -Math.sin(angle) * force;
        });

        manager.on('end', () => {
            this.moveX = 0;
            this.moveY = 0;
        });
    }

    updateMovement() {
        let x = 0;
        let y = 0;

        if (this.keys['w']) y -= 1;
        if (this.keys['s']) y += 1;
        if (this.keys['a']) x -= 1;
        if (this.keys['d']) x += 1;

        this.moveX = x;
        this.moveY = y;
    }

    getMoveDirection() {
        return { x: this.moveX, y: this.moveY };
    }

    dispose() {
        // Clean up if needed
    }
}