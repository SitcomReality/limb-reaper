import { img } from '../../utils/AssetManager.js';

export class HUDIndicatorCanvas {
    constructor(parent) {
        this.element = document.createElement('canvas');
        this.element.id = 'hud-indicator-canvas';
        this.element.style.cssText = 'position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none;';
        parent.appendChild(this.element);
        
        this.ctx = this.element.getContext('2d');
        this.resize();
        window.addEventListener('resize', () => this.resize());

        this.meatImage = new Image();
        this.meatImage.src = img('/img/icons/ui/meatchunk.png');
        this.meatAnimations = [];
        this._lastTime = performance.now();
    }

    addMeatAnimation(worldPos, camera, targetRect) {
        const pos = worldPos.clone().project(camera);
        if (pos.z > 1) return; // Skip if behind camera

        this.meatAnimations.push({
            startX: (pos.x * 0.5 + 0.5) * window.innerWidth,
            startY: (-pos.y * 0.5 + 0.5) * window.innerHeight,
            targetX: targetRect.left + targetRect.width * 0.5,
            targetY: targetRect.top + targetRect.height * 0.5,
            life: 0,
            duration: 0.8
        });
    }

    updateMeatAnimations(delta) {
        if (this.meatAnimations.length === 0) return;
        
        for (let i = this.meatAnimations.length - 1; i >= 0; i--) {
            const anim = this.meatAnimations[i];
            anim.life += delta;
            const t = Math.min(1, anim.life / anim.duration);
            
            // Cubic out ease for movement
            const et = 1 - Math.pow(1 - t, 3);
            
            const curX = anim.startX + (anim.targetX - anim.startX) * et;
            const curY = anim.startY + (anim.targetY - anim.startY) * et;
            
            const scale = 1.0 + Math.sin(t * Math.PI) * 0.5 - (t * 0.6); 
            const opacity = t > 0.8 ? (1 - t) / 0.2 : 1.0;

            this.ctx.save();
            this.ctx.globalAlpha = opacity;
            const size = 32 * scale;
            
            this.ctx.translate(curX, curY);
            this.ctx.rotate(t * 3);
            this.ctx.drawImage(this.meatImage, -size/2, -size/2, size, size);
            this.ctx.restore();

            if (t >= 1) {
                this.meatAnimations.splice(i, 1);
            }
        }
    }

    resize() {
        const dpr = window.devicePixelRatio || 1;
        this.element.width = window.innerWidth * dpr;
        this.element.height = window.innerHeight * dpr;
        this.ctx.scale(dpr, dpr);
    }

    update(offscreenHeads) {
        const width = window.innerWidth;
        const height = window.innerHeight;
        const now = performance.now();
        const delta = Math.min(0.1, (now - this._lastTime) / 1000);
        this._lastTime = now;

        this.ctx.clearRect(0, 0, width, height);
        
        this.updateMeatAnimations(delta);

        if (offscreenHeads.length === 0) return;

        offscreenHeads.forEach(head => {
            const { x, y, angle, lifePercent, isBoss } = head;
            const screenX = (x * 0.5 + 0.5) * width;
            const screenY = ((-y) * 0.5 + 0.5) * height;

            const baseSize = isBoss ? 20 : 12;
            const scale = 0.6 + (lifePercent * 0.6);
            const size = baseSize * scale;
            
            let opacity = 0.4 + (lifePercent * 0.6);
            if (lifePercent < 0.3) {
                opacity *= (Math.sin(Date.now() * 0.015) * 0.5 + 0.5);
            }

            this.ctx.save();
            this.ctx.translate(screenX, screenY);
            this.ctx.rotate(angle);
            this.ctx.globalAlpha = opacity;

            this.ctx.beginPath();
            this.ctx.moveTo(0, -size * 1.5);
            this.ctx.lineTo(-size, size);
            this.ctx.lineTo(size, size);
            this.ctx.closePath();

            if (isBoss) {
                const hue = (Date.now() * 0.001) % 1.0;
                const rainbowColor = `hsl(${hue * 360}, 100%, 60%)`;
                this.ctx.fillStyle = rainbowColor;
                this.ctx.shadowBlur = 20;
                this.ctx.shadowColor = rainbowColor;
            } else {
                this.ctx.fillStyle = '#00DDFF';
                this.ctx.shadowBlur = 12;
                this.ctx.shadowColor = '#00DDFF';
            }

            this.ctx.fill();
            
            this.ctx.beginPath();
            this.ctx.strokeStyle = 'white';
            this.ctx.lineWidth = 2;
            this.ctx.moveTo(-size * 0.5, size * 0.4);
            this.ctx.lineTo(size * 0.5 * (lifePercent * 2 - 1), size * 0.4);
            this.ctx.stroke();

            this.ctx.restore();
        });
    }
}