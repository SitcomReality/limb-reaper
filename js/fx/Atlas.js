import * as THREE from 'three';

export const SPRITE_SIZE = 128;
export const ATLAS_SIZE = 512;
export const GRID_SIZE = 4;

/**
 * Definitions for the different sprites drawn into the atlas.
 */
export const SPRITE_DEFS = [
    { name: 'fireball', draw: (ctx, x, y) => {
        const gradient = ctx.createRadialGradient(x + 64, y + 64, 0, x + 64, y + 64, 64);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.3, 'rgba(255, 200, 0, 1)');
        gradient.addColorStop(0.7, 'rgba(0, 229, 255, 0.8)');
        gradient.addColorStop(1, 'rgba(0, 229, 255, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
    }},
    { name: 'ice', draw: (ctx, x, y) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(x + 64, y);
        ctx.lineTo(x + 32, y + 128);
        ctx.lineTo(x + 96, y + 128);
        ctx.closePath();
        ctx.fill();
        const gradient = ctx.createLinearGradient(x, y, x, y + 128);
        gradient.addColorStop(0, 'rgba(179, 230, 255, 1)');
        gradient.addColorStop(0.5, 'rgba(51, 255, 0, 0.8)');
        gradient.addColorStop(1, 'rgba(51, 255, 0, 0.3)');
        ctx.fillStyle = gradient;
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
        ctx.globalCompositeOperation = 'source-over';
    }},
    { name: 'soul', draw: (ctx, x, y) => {
        const gradient = ctx.createRadialGradient(x + 64, y + 64, 0, x + 64, y + 64, 64);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.4, 'rgba(255, 0, 255, 1)');
        gradient.addColorStop(0.8, 'rgba(153, 102, 255, 0.6)');
        gradient.addColorStop(1, 'rgba(153, 102, 255, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
    }},
    { name: 'spark', draw: (ctx, x, y) => {
        const gradient = ctx.createRadialGradient(x + 64, y + 64, 0, x + 64, y + 64, 64);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.5, 'rgba(255, 242, 0, 0.8)');
        gradient.addColorStop(1, 'rgba(255, 242, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
    }},
    { name: 'boom', draw: (ctx, x, y) => {
        ctx.save();
        ctx.translate(x + 64, y + 64);
        // Draw a jagged comic-style burst
        ctx.fillStyle = 'white';
        ctx.beginPath();
        const spikes = 12;
        for (let i = 0; i < spikes * 2; i++) {
            const angle = (i / (spikes * 2)) * Math.PI * 2;
            const radius = i % 2 === 0 ? 60 : 30;
            ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
        }
        ctx.closePath();
        ctx.fill();
        
        // Internal jagged line
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let i = 0; i < spikes * 2; i++) {
            const angle = (i / (spikes * 2)) * Math.PI * 2;
            const radius = i % 2 === 0 ? 40 : 20;
            ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
    }},
    { name: 'orb', draw: (ctx, x, y) => {
        const gradient = ctx.createRadialGradient(x + 64, y + 64, 0, x + 64, y + 64, 60);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.8)');
        gradient.addColorStop(0.8, 'rgba(0, 0, 0, 0.5)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x + 64, y + 64, 50, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x + 64, y + 64, 40, 0, Math.PI * 2);
        ctx.stroke();
    }}
];

/**
 * Procedurally generates a sprite atlas texture on a canvas.
 * Returns the texture and a map of sprite metadata (names to UV offsets).
 */
export function generateAtlas() {
    const canvas = document.createElement('canvas');
    canvas.width = ATLAS_SIZE;
    canvas.height = ATLAS_SIZE;
    const ctx = canvas.getContext('2d');

    const spriteMap = new Map();

    SPRITE_DEFS.forEach((sprite, i) => {
        const col = i % GRID_SIZE;
        const row = Math.floor(i / GRID_SIZE);
        sprite.draw(ctx, col * SPRITE_SIZE, row * SPRITE_SIZE);
        
        // UV calculation (v-axis is inverted for Three.js default texture coordinates)
        const uvOffset = new THREE.Vector2(col / GRID_SIZE, (GRID_SIZE - 1 - row) / GRID_SIZE);
        spriteMap.set(sprite.name, { ...sprite, uvOffset });
    });

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    
    return { texture, spriteMap };
}