export class HUDIndicatorCanvas {
    constructor(parent) {
        this.element = document.createElement('canvas');
        this.element.id = 'hud-indicator-canvas';
        this.element.style.cssText = 'position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none;';
        parent.appendChild(this.element);
        
        this.ctx = this.element.getContext('2d');
        this.resize();
        window.addEventListener('resize', () => this.resize());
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
        this.ctx.clearRect(0, 0, width, height);
        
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