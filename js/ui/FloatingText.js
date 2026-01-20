import * as THREE from 'three';

export class FloatingTextManager {
    constructor(parent) {
        this.container = document.createElement('div');
        this.container.id = 'floating-text-container';
        this.container.style.cssText = 'position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; overflow: hidden;';
        parent.appendChild(this.container);
        
        this.activeTexts = [];
        this._vector = new THREE.Vector3();
    }

    /**
     * @param {string} text 
     * @param {THREE.Vector3} worldPos 
     * @param {object} options { color, className, duration, velocity, size }
     */
    spawn(text, worldPos, options = {}) {
        const el = document.createElement('div');
        el.className = `floating-text ${options.className || ''}`;
        el.textContent = text;
        
        if (options.color) el.style.color = options.color;
        if (options.size) el.style.fontSize = options.size;
        
        this.container.appendChild(el);

        const velocity = options.velocity || new THREE.Vector2(
            (Math.random() - 0.5) * 100,
            -150 - Math.random() * 100
        );

        this.activeTexts.push({
            el,
            worldPos: worldPos.clone(),
            life: options.duration || 1.0,
            maxLife: options.duration || 1.0,
            velocity,
            screenPos: new THREE.Vector2()
        });
    }

    update(delta, camera) {
        const widthHalf = window.innerWidth / 2;
        const heightHalf = window.innerHeight / 2;

        for (let i = this.activeTexts.length - 1; i >= 0; i--) {
            const item = this.activeTexts[i];
            item.life -= delta;

            if (item.life <= 0) {
                this.container.removeChild(item.el);
                this.activeTexts.splice(i, 1);
                continue;
            }

            // Move in screen space
            item.velocity.y += 400 * delta; // Gravity-like pull downwards? No, usually floating text goes up.
            // Let's make it float up actually
            const upwardVelocity = item.velocity.y * delta;
            const sidewardVelocity = item.velocity.x * delta;

            // Project 3D to 2D
            this._vector.copy(item.worldPos);
            this._vector.project(camera);

            // Hide if behind camera
            if (this._vector.z > 1) {
                item.el.style.display = 'none';
                continue;
            } else {
                item.el.style.display = 'block';
            }

            const x = (this._vector.x * widthHalf) + widthHalf;
            const y = -(this._vector.y * heightHalf) + heightHalf;

            // Apply lifetime offsets
            const age = 1.0 - (item.life / item.maxLife);
            const floatY = -age * 100; // Float up 100px over lifetime
            
            // Animation: Pop in scale
            const scale = age < 0.2 ? (age / 0.2) * 1.2 : (1.2 - (age - 0.2) * 0.25);
            const opacity = age > 0.7 ? (1.0 - (age - 0.7) / 0.3) : 1.0;

            item.el.style.transform = `translate(-50%, -50%) translate(${x}px, ${y + floatY}px) scale(${scale})`;
            item.el.style.opacity = opacity;
        }
    }
}