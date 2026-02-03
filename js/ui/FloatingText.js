import * as THREE from 'three';

const COLOR_MAP = {
    'damage-player': '#FF4444',
    'damage-enemy': '#FF8A33',
    'damage-crit': '#FF8A33',
    'healing': '#00FFCC',
    'pickup-boss': '#00FFAA',
    'pickup-head': '#00FF88',
    'pickup-limb': '#66CC99'
};

/**
 * FloatingTextManager
 * Redesigned to use Canvas-based rendering instead of DOM elements.
 * Drastically reduces layout thrashing and garbage collection in combat.
 */
export class FloatingTextManager {
    constructor(parent) {
        this.canvas = document.createElement('canvas');
        this.canvas.id = 'floating-text-canvas';
        this.canvas.style.cssText = 'position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 100;';
        parent.appendChild(this.canvas);
        
        this.ctx = this.canvas.getContext('2d');
        this.activeTexts = [];
        this._vector = new THREE.Vector3();
        
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = window.innerWidth * dpr;
        this.canvas.height = window.innerHeight * dpr;
        this.ctx.scale(dpr, dpr);
    }

    /**
     * @param {string} text 
     * @param {THREE.Vector3} worldPos 
     * @param {object} options { color, className, duration, velocity, size }
     */
    spawn(text, worldPos, options = {}) {
        const baseColor = options.color || COLOR_MAP[options.className] || '#ffffff';
        const isCrit = options.className === 'damage-crit';
        const isRainbow = options.className === 'pickup-boss';

        const velocity = options.velocity || new THREE.Vector2(
            (Math.random() - 0.5) * 120,
            -180 - Math.random() * 120
        );

        const worldJitter = 0.25;
        const jitteredPos = worldPos.clone().add(new THREE.Vector3(
            (Math.random() - 0.5) * worldJitter,
            (Math.random() - 0.5) * worldJitter,
            (Math.random() - 0.5) * worldJitter
        ));

        this.activeTexts.push({
            text,
            worldPos: jitteredPos,
            life: options.duration || 1.0,
            maxLife: options.duration || 1.0,
            velocity,
            offset: new THREE.Vector2(0, 0),
            color: baseColor,
            fontSize: options.size || (isCrit ? '28px' : '18px'),
            isCrit,
            isRainbow
        });
    }

    update(delta, camera) {
        const width = window.innerWidth;
        const height = window.innerHeight;
        const widthHalf = width / 2;
        const heightHalf = height / 2;

        this.ctx.clearRect(0, 0, width, height);

        for (let i = this.activeTexts.length - 1; i >= 0; i--) {
            const item = this.activeTexts[i];
            item.life -= delta;

            if (item.life <= 0) {
                this.activeTexts.splice(i, 1);
                continue;
            }

            item.offset.x += item.velocity.x * delta;
            item.offset.y += item.velocity.y * delta;

            this._vector.copy(item.worldPos);
            this._vector.project(camera);

            if (this._vector.z > 1) continue;

            const x = (this._vector.x * widthHalf) + widthHalf;
            const y = -(this._vector.y * heightHalf) + heightHalf;

            const age = 1.0 - (item.life / item.maxLife);
            const scale = age < 0.2 ? (age / 0.2) * 1.2 : (1.2 - (age - 0.2) * 0.25);
            const opacity = age > 0.7 ? (1.0 - (age - 0.7) / 0.3) : 1.0;

            this.ctx.save();
            this.ctx.translate(x + item.offset.x, y + item.offset.y);
            this.ctx.scale(scale, scale);
            this.ctx.globalAlpha = Math.max(0, opacity);

            // Text Style
            let color = item.color;
            if (item.isRainbow) {
                const hue = (Date.now() * 0.002) % 1.0;
                color = `hsl(${hue * 360}, 100%, 60%)`;
            }

            this.ctx.font = `900 ${item.fontSize} "Fredoka One", sans-serif`;
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';

            // Outline
            this.ctx.strokeStyle = '#000000';
            this.ctx.lineWidth = 6;
            this.ctx.strokeText(item.text, 0, 0);

            // Glow for crits/pickups
            if (item.isCrit || item.isRainbow) {
                this.ctx.shadowColor = color;
                this.ctx.shadowBlur = item.isCrit ? 15 : 10;
            }

            this.ctx.fillStyle = color;
            this.ctx.fillText(item.text, 0, 0);
            this.ctx.restore();
        }
    }
}