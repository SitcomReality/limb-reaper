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
            (Math.random() - 0.5) * 120, // Random horizontal drift
            -180 - Math.random() * 120   // Upward float velocity
        );

        // Add a slight random initial offset to world position
        const worldJitter = 0.25;
        const jitteredPos = worldPos.clone().add(new THREE.Vector3(
            (Math.random() - 0.5) * worldJitter,
            (Math.random() - 0.5) * worldJitter,
            (Math.random() - 0.5) * worldJitter
        ));

        this.activeTexts.push({
            el,
            worldPos: jitteredPos,
            life: options.duration || 1.0,
            maxLife: options.duration || 1.0,
            velocity,
            offset: new THREE.Vector2(0, 0)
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

            // Apply drift/velocity in screen space
            item.offset.x += item.velocity.x * delta;
            item.offset.y += item.velocity.y * delta;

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

            // Animation timing
            const age = 1.0 - (item.life / item.maxLife);
            const scale = age < 0.2 ? (age / 0.2) * 1.2 : (1.2 - (age - 0.2) * 0.25);
            const opacity = age > 0.7 ? (1.0 - (age - 0.7) / 0.3) : 1.0;

            // Combine base projection with animated offset
            item.el.style.transform = `translate(-50%, -50%) translate(${x + item.offset.x}px, ${y + item.offset.y}px) scale(${scale})`;
            item.el.style.opacity = opacity;
        }
    }
}