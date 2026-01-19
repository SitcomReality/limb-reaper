export class InputManager {
    constructor() {
        this.keys = {};
        this.moveX = 0;
        this.moveY = 0;
        this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        
        this.setupKeyboard();
        
        if (this.isMobile) {
            this.setupMobileControls();
        }
    }

    setupKeyboard() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            this.updateMovement();
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
            this.updateMovement();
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