import * as THREE from 'three';

export const SPRITE_SIZE = 128;
export const ATLAS_SIZE = 1024;
export const GRID_SIZE = 8;

/**
 * Definitions for the different sprites drawn into the atlas.
 * Each sprite is 128x128, arranged in an 8x8 grid (64 sprites max).
 */
export const SPRITE_DEFS = [
    // Original sprites (enhanced)
    { name: 'fireball', draw: (ctx, x, y) => {
        // Multi-layered fireball with core, flare, and smoke
        const centerX = x + 64, centerY = y + 64;
        
        // Outer glow/smoke
        const smokeGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 64);
        smokeGrad.addColorStop(0, 'rgba(50, 20, 5, 0.3)');
        smokeGrad.addColorStop(0.4, 'rgba(100, 40, 10, 0.2)');
        smokeGrad.addColorStop(0.7, 'rgba(200, 80, 20, 0.1)');
        smokeGrad.addColorStop(1, 'rgba(255, 100, 0, 0)');
        ctx.fillStyle = smokeGrad;
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
        
        // Main fire body
        const fireGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 50);
        fireGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        fireGrad.addColorStop(0.15, 'rgba(255, 255, 180, 1)');
        fireGrad.addColorStop(0.35, 'rgba(255, 200, 50, 1)');
        fireGrad.addColorStop(0.55, 'rgba(255, 120, 0, 0.9)');
        fireGrad.addColorStop(0.75, 'rgba(255, 60, 0, 0.6)');
        fireGrad.addColorStop(1, 'rgba(200, 20, 0, 0)');
        ctx.fillStyle = fireGrad;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 48, 0, Math.PI * 2);
        ctx.fill();
        
        // Core highlight
        const coreGrad = ctx.createRadialGradient(centerX - 8, centerY - 8, 0, centerX - 8, centerY - 8, 20);
        coreGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        coreGrad.addColorStop(0.5, 'rgba(255, 255, 200, 0.8)');
        coreGrad.addColorStop(1, 'rgba(255, 200, 100, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(centerX - 8, centerY - 8, 18, 0, Math.PI * 2);
        ctx.fill();
        
        // Flame licks (procedural)
        ctx.strokeStyle = 'rgba(255, 150, 0, 0.8)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2 + Math.random() * 0.3;
            const length = 35 + Math.random() * 15;
            ctx.beginPath();
            ctx.moveTo(centerX + Math.cos(angle) * 30, centerY + Math.sin(angle) * 30);
            ctx.lineTo(centerX + Math.cos(angle) * (30 + length), centerY + Math.sin(angle) * (30 + length));
            ctx.stroke();
        }
    }},
    { name: 'ice', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Frost aura
        const auraGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 64);
        auraGrad.addColorStop(0, 'rgba(200, 240, 255, 0.4)');
        auraGrad.addColorStop(0.5, 'rgba(100, 200, 255, 0.2)');
        auraGrad.addColorStop(1, 'rgba(50, 150, 255, 0)');
        ctx.fillStyle = auraGrad;
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
        
        // Crystalline shard shape
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(centerX, y + 8);
        ctx.lineTo(x + 20, centerY - 10);
        ctx.lineTo(x + 12, centerY + 30);
        ctx.lineTo(centerX, y + 120);
        ctx.lineTo(x + 116, centerY + 30);
        ctx.lineTo(x + 108, centerY - 10);
        ctx.closePath();
        ctx.fill();
        
        // Inner ice gradient
        const iceGrad = ctx.createLinearGradient(x, y, x + 128, y + 128);
        iceGrad.addColorStop(0, 'rgba(180, 230, 255, 1)');
        iceGrad.addColorStop(0.3, 'rgba(100, 255, 200, 0.8)');
        iceGrad.addColorStop(0.7, 'rgba(50, 200, 255, 0.6)');
        iceGrad.addColorStop(1, 'rgba(20, 150, 255, 0.3)');
        ctx.fillStyle = iceGrad;
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
        ctx.globalCompositeOperation = 'source-over';
        
        // Glint highlights
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(centerX, y + 12);
        ctx.lineTo(centerX, centerY + 40);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 30, centerY + 10);
        ctx.lineTo(x + 98, centerY + 10);
        ctx.stroke();
    }},
    { name: 'soul', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Ethereal glow
        const glowGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 64);
        glowGrad.addColorStop(0, 'rgba(255, 200, 255, 0.5)');
        glowGrad.addColorStop(0.4, 'rgba(200, 100, 255, 0.3)');
        glowGrad.addColorStop(0.7, 'rgba(150, 50, 255, 0.15)');
        glowGrad.addColorStop(1, 'rgba(100, 0, 200, 0)');
        ctx.fillStyle = glowGrad;
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
        
        // Soul core - swirling double spiral
        const coreGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 40);
        coreGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        coreGrad.addColorStop(0.2, 'rgba(255, 150, 255, 1)');
        coreGrad.addColorStop(0.5, 'rgba(200, 50, 255, 0.8)');
        coreGrad.addColorStop(0.8, 'rgba(150, 0, 255, 0.5)');
        coreGrad.addColorStop(1, 'rgba(100, 0, 200, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 38, 0, Math.PI * 2);
        ctx.fill();
        
        // Spectral wisps
        ctx.strokeStyle = 'rgba(255, 200, 255, 0.7)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const startR = 20, endR = 50;
            ctx.beginPath();
            ctx.moveTo(centerX + Math.cos(angle) * startR, centerY + Math.sin(angle) * startR);
            // Curved wisp
            const cpAngle = angle + 0.5;
            ctx.quadraticCurveTo(
                centerX + Math.cos(cpAngle) * 45, centerY + Math.sin(cpAngle) * 45,
                centerX + Math.cos(angle + 0.3) * endR, centerY + Math.sin(angle + 0.3) * endR
            );
            ctx.stroke();
        }
        
        // Central eye
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 8, 0, Math.PI * 2);
        ctx.fill();
    }},
    { name: 'spark', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Electric core
        const grad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 64);
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(0.2, 'rgba(255, 255, 100, 1)');
        grad.addColorStop(0.5, 'rgba(255, 220, 0, 0.8)');
        grad.addColorStop(0.8, 'rgba(255, 180, 0, 0.4)');
        grad.addColorStop(1, 'rgba(255, 150, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
        
        // Lightning bolts
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 5; i++) {
            const angle = (i / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            let cx = centerX, cy = centerY;
            for (let seg = 0; seg < 4; seg++) {
                cx += Math.cos(angle + (Math.random() - 0.5) * 0.8) * 12;
                cy += Math.sin(angle + (Math.random() - 0.5) * 0.8) * 12;
                ctx.lineTo(cx, cy);
            }
            ctx.stroke();
        }
    }},
    { name: 'boom', draw: (ctx, x, y) => {
        ctx.save();
        ctx.translate(x + 64, y + 64);
        // Draw a jagged comic-style burst
        ctx.fillStyle = 'white';
        ctx.beginPath();
        const spikes = 16;
        for (let i = 0; i < spikes * 2; i++) {
            const angle = (i / (spikes * 2)) * Math.PI * 2;
            const radius = i % 2 === 0 ? 60 : 28;
            ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
        }
        ctx.closePath();
        ctx.fill();
        
        // Inner burst
        ctx.fillStyle = 'rgba(255, 255, 200, 0.8)';
        ctx.beginPath();
        for (let i = 0; i < spikes * 2; i++) {
            const angle = (i / (spikes * 2)) * Math.PI * 2 + 0.1;
            const radius = i % 2 === 0 ? 35 : 15;
            ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
        }
        ctx.closePath();
        ctx.fill();
        
        // Radial speed lines
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 12; i++) {
            const angle = (i / 12) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(angle) * 40, Math.sin(angle) * 40);
            ctx.lineTo(Math.cos(angle) * 60, Math.sin(angle) * 60);
            ctx.stroke();
        }
        ctx.restore();
    }},
    { name: 'orb', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Outer ring
        const ringGrad = ctx.createRadialGradient(centerX, centerY, 35, centerX, centerY, 64);
        ringGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        ringGrad.addColorStop(0.3, 'rgba(200, 255, 255, 0.4)');
        ringGrad.addColorStop(0.6, 'rgba(100, 255, 255, 0.6)');
        ringGrad.addColorStop(1, 'rgba(0, 229, 255, 0)');
        ctx.fillStyle = ringGrad;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 60, 0, Math.PI * 2);
        ctx.fill();
        
        // Main orb body
        const orbGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 45);
        orbGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        orbGrad.addColorStop(0.3, 'rgba(200, 255, 255, 1)');
        orbGrad.addColorStop(0.6, 'rgba(0, 229, 255, 0.8)');
        orbGrad.addColorStop(1, 'rgba(0, 180, 255, 0)');
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 42, 0, Math.PI * 2);
        ctx.fill();
        
        // Arcane runes orbiting
        ctx.strokeStyle = 'rgba(0, 229, 255, 0.8)';
        ctx.lineWidth = 2;
        for (let r = 0; r < 3; r++) {
            const radius = 25 + r * 8;
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
            ctx.setLineDash([8, 8]);
            ctx.lineDashOffset = r * 5;
            ctx.stroke();
        }
        ctx.setLineDash([]);
        
        // Central core
        ctx.fillStyle = 'rgba(255, 255, 255, 1)';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 8, 0, Math.PI * 2);
        ctx.fill();
    }},
    
    // NEW SPECTACULAR SPRITES
    
    // Lightning bolt - for chain lightning
    { name: 'lightning', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Electric aura
        const auraGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 64);
        auraGrad.addColorStop(0, 'rgba(200, 240, 255, 0.4)');
        auraGrad.addColorStop(0.4, 'rgba(100, 200, 255, 0.2)');
        auraGrad.addColorStop(1, 'rgba(50, 150, 255, 0)');
        ctx.fillStyle = auraGrad;
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
        
        // Main lightning bolt (vertical)
        ctx.strokeStyle = 'rgba(100, 220, 255, 1)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(centerX, y + 10);
        let lx = centerX, ly = y + 10;
        for (let seg = 0; seg < 8; seg++) {
            lx += (Math.random() - 0.5) * 20;
            ly += 14;
            ctx.lineTo(lx, ly);
        }
        ctx.stroke();
        
        // Branching
        ctx.strokeStyle = 'rgba(150, 230, 255, 0.7)';
        ctx.lineWidth = 2;
        for (let b = 0; b < 3; b++) {
            const branchY = y + 25 + b * 25;
            const branchX = centerX + (Math.random() - 0.5) * 20;
            ctx.beginPath();
            ctx.moveTo(branchX, branchY);
            let bx = branchX, by = branchY;
            for (let seg = 0; seg < 3; seg++) {
                bx += (Math.random() - 0.5) * 15;
                by += 10 + Math.random() * 10;
                ctx.lineTo(bx, by);
            }
            ctx.stroke();
        }
        
        // Core glow
        ctx.strokeStyle = 'rgba(255, 255, 255, 1)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(centerX, y + 10);
        lx = centerX; ly = y + 10;
        for (let seg = 0; seg < 8; seg++) {
            lx += (Math.random() - 0.5) * 8;
            ly += 14;
            ctx.lineTo(lx, ly);
        }
        ctx.stroke();
    }},
    
    // Arcane rune - for magic projectiles
    { name: 'arcane', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Outer glow
        const glowGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 64);
        glowGrad.addColorStop(0, 'rgba(255, 200, 255, 0.3)');
        glowGrad.addColorStop(0.4, 'rgba(200, 100, 255, 0.15)');
        glowGrad.addColorStop(1, 'rgba(150, 50, 255, 0)');
        ctx.fillStyle = glowGrad;
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
        
        // Outer circle
        ctx.strokeStyle = 'rgba(255, 150, 255, 0.8)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 50, 0, Math.PI * 2);
        ctx.stroke();
        
        // Inner hexagram
        ctx.strokeStyle = 'rgba(255, 200, 255, 1)';
        ctx.lineWidth = 2;
        // Upward triangle
        ctx.beginPath();
        ctx.moveTo(centerX, centerY - 35);
        ctx.lineTo(centerX - 30, centerY + 18);
        ctx.lineTo(centerX + 30, centerY + 18);
        ctx.closePath();
        ctx.stroke();
        // Downward triangle
        ctx.beginPath();
        ctx.moveTo(centerX, centerY + 35);
        ctx.lineTo(centerX - 30, centerY - 18);
        ctx.lineTo(centerX + 30, centerY - 18);
        ctx.closePath();
        ctx.stroke();
        
        // Central circle
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 15, 0, Math.PI * 2);
        ctx.stroke();
        
        // Rune dots
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
            const r = 22;
            ctx.beginPath();
            ctx.arc(centerX + Math.cos(angle) * r, centerY + Math.sin(angle) * r, 3, 0, Math.PI * 2);
            ctx.fill();
        }
    }},
    
    // Spectral wisp - for soul/ghost effects
    { name: 'wisp', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Ethereal trail shape (teardrop)
        const trailGrad = ctx.createLinearGradient(x, y + 128, x, y);
        trailGrad.addColorStop(0, 'rgba(200, 150, 255, 0)');
        trailGrad.addColorStop(0.3, 'rgba(180, 100, 255, 0.2)');
        trailGrad.addColorStop(0.6, 'rgba(150, 50, 255, 0.5)');
        trailGrad.addColorStop(1, 'rgba(255, 200, 255, 1)');
        ctx.fillStyle = trailGrad;
        ctx.beginPath();
        ctx.moveTo(centerX, y + 120);
        ctx.bezierCurveTo(x + 10, centerY + 40, x + 10, centerY - 20, centerX, y + 10);
        ctx.bezierCurveTo(x + 118, centerY - 20, x + 118, centerY + 40, centerX, y + 120);
        ctx.closePath();
        ctx.fill();
        
        // Inner swirl
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            const offset = (i - 1) * 8;
            ctx.moveTo(centerX + offset, y + 110);
            ctx.bezierCurveTo(centerX + offset - 15, centerY + 30, centerX + offset + 15, centerY - 10, centerX + offset, y + 15);
            ctx.stroke();
        }
        
        // Core sparkle
        ctx.fillStyle = 'rgba(255, 255, 255, 1)';
        ctx.beginPath();
        ctx.arc(centerX, y + 20, 6, 0, Math.PI * 2);
        ctx.fill();
        
        // Trailing particles
        ctx.fillStyle = 'rgba(200, 150, 255, 0.7)';
        for (let i = 0; i < 5; i++) {
            const px = centerX + (Math.random() - 0.5) * 30;
            const py = y + 80 + Math.random() * 30;
            const pr = 2 + Math.random() * 3;
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.fill();
        }
    }},
    
    // Crystal shard - for ice/piercing
    { name: 'crystal', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Frost aura
        const auraGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 64);
        auraGrad.addColorStop(0, 'rgba(200, 240, 255, 0.5)');
        auraGrad.addColorStop(0.5, 'rgba(100, 220, 255, 0.2)');
        auraGrad.addColorStop(1, 'rgba(50, 200, 255, 0)');
        ctx.fillStyle = auraGrad;
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
        
        // Main crystal facets
        const facets = [
            // Center large shard
            [[centerX, y + 15], [x + 20, centerY], [centerX, y + 110], [x + 108, centerY]],
            // Left shard
            [[x + 30, centerY - 10], [x + 5, centerY + 20], [x + 15, centerY + 50], [x + 45, centerY + 10]],
            // Right shard
            [[x + 98, centerY - 10], [x + 123, centerY + 20], [x + 113, centerY + 50], [x + 83, centerY + 10]],
            // Top small
            [[centerX - 10, y + 30], [centerX, y + 5], [centerX + 10, y + 30], [centerX, y + 15]],
            // Bottom small
            [[centerX - 10, y + 95], [centerX, y + 120], [centerX + 10, y + 95], [centerX, y + 80]],
        ];
        
        // Draw facets with varying opacity
        facets.forEach((pts, i) => {
            const opacity = i === 0 ? 0.9 : 0.6;
            const hue = i === 0 ? 190 : (i === 1 ? 200 : 180);
            ctx.fillStyle = `hsla(${hue}, 80%, ${i === 0 ? 70 : 60}%, ${opacity})`;
            ctx.strokeStyle = `hsla(${hue}, 80%, 90%, ${opacity + 0.1})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j][0], pts[j][1]);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        });
        
        // Highlight edges
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 1;
        // Center shard highlights
        ctx.beginPath();
        ctx.moveTo(centerX, y + 15);
        ctx.lineTo(centerX, y + 110);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 20, centerY);
        ctx.lineTo(x + 108, centerY);
        ctx.stroke();
    }},
    
    // Fire stream - for fire projectiles
    { name: 'flame', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Flame shape (elongated teardrop)
        const flameGrad = ctx.createLinearGradient(x, y + 128, x, y);
        flameGrad.addColorStop(0, 'rgba(100, 20, 0, 0)');
        flameGrad.addColorStop(0.2, 'rgba(200, 60, 0, 0.3)');
        flameGrad.addColorStop(0.4, 'rgba(255, 120, 0, 0.7)');
        flameGrad.addColorStop(0.6, 'rgba(255, 180, 50, 0.9)');
        flameGrad.addColorStop(0.8, 'rgba(255, 255, 200, 1)');
        flameGrad.addColorStop(1, 'rgba(255, 255, 255, 1)');
        ctx.fillStyle = flameGrad;
        ctx.beginPath();
        ctx.moveTo(centerX, y + 120);
        ctx.bezierCurveTo(x + 5, centerY + 40, x + 5, centerY - 10, centerX, y + 8);
        ctx.bezierCurveTo(x + 123, centerY - 10, x + 123, centerY + 40, centerX, y + 120);
        ctx.closePath();
        ctx.fill();
        
        // Inner flame (hotter core)
        const coreGrad = ctx.createLinearGradient(x, y + 128, x, y);
        coreGrad.addColorStop(0, 'rgba(255, 100, 0, 0)');
        coreGrad.addColorStop(0.3, 'rgba(255, 150, 0, 0.5)');
        coreGrad.addColorStop(0.6, 'rgba(255, 220, 50, 1)');
        coreGrad.addColorStop(1, 'rgba(255, 255, 255, 1)');
        ctx.fillStyle = coreGrad;
        ctx.globalCompositeOperation = 'lighter';
        ctx.beginPath();
        ctx.moveTo(centerX, y + 100);
        ctx.bezierCurveTo(x + 30, centerY + 30, x + 30, centerY - 10, centerX, y + 15);
        ctx.bezierCurveTo(x + 98, centerY - 10, x + 98, centerY + 30, centerX, y + 100);
        ctx.closePath();
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        
        // Ember flecks
        ctx.fillStyle = 'rgba(255, 180, 0, 0.8)';
        for (let i = 0; i < 8; i++) {
            const px = centerX + (Math.random() - 0.5) * 50;
            const py = y + 30 + Math.random() * 80;
            const pr = 1 + Math.random() * 2;
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.fill();
        }
    }},
    
    // Void sphere - for dark/void effects
    { name: 'void', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Void aura (dark with purple edges)
        const voidGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 64);
        voidGrad.addColorStop(0, 'rgba(50, 0, 80, 0.6)');
        voidGrad.addColorStop(0.4, 'rgba(80, 0, 120, 0.4)');
        voidGrad.addColorStop(0.7, 'rgba(100, 20, 150, 0.2)');
        voidGrad.addColorStop(1, 'rgba(120, 40, 180, 0)');
        ctx.fillStyle = voidGrad;
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
        
        // Event horizon ring
        ctx.strokeStyle = 'rgba(180, 100, 255, 0.8)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 45, 0, Math.PI * 2);
        ctx.stroke();
        
        // Inner darkness
        const darkGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 40);
        darkGrad.addColorStop(0, 'rgba(10, 0, 20, 1)');
        darkGrad.addColorStop(0.5, 'rgba(20, 0, 40, 1)');
        darkGrad.addColorStop(1, 'rgba(40, 0, 80, 0.8)');
        ctx.fillStyle = darkGrad;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 38, 0, Math.PI * 2);
        ctx.fill();
        
        // Swirling void particles
        ctx.fillStyle = 'rgba(180, 100, 255, 0.7)';
        for (let i = 0; i < 12; i++) {
            const angle = (i / 12) * Math.PI * 2;
            const r = 15 + Math.random() * 20;
            const px = centerX + Math.cos(angle) * r;
            const py = centerY + Math.sin(angle) * r;
            const pr = 1 + Math.random() * 2;
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Central singularity
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 3, 0, Math.PI * 2);
        ctx.fill();
    }},
    
    // Energy beam - for beam-like projectiles
    { name: 'beam', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Beam core (horizontal)
        const beamGrad = ctx.createLinearGradient(x, y, x + 128, y);
        beamGrad.addColorStop(0, 'rgba(100, 200, 255, 0)');
        beamGrad.addColorStop(0.1, 'rgba(100, 200, 255, 0.5)');
        beamGrad.addColorStop(0.4, 'rgba(200, 240, 255, 1)');
        beamGrad.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
        beamGrad.addColorStop(0.6, 'rgba(200, 240, 255, 1)');
        beamGrad.addColorStop(0.9, 'rgba(100, 200, 255, 0.5)');
        beamGrad.addColorStop(1, 'rgba(100, 200, 255, 0)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(x, centerY - 20, SPRITE_SIZE, 40);
        
        // Energy particles along beam
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        for (let i = 0; i < 10; i++) {
            const px = x + 10 + i * 10 + (Math.random() - 0.5) * 5;
            const py = centerY + (Math.random() - 0.5) * 25;
            const pr = 1 + Math.random() * 3;
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Outer glow
        const glowGrad = ctx.createLinearGradient(x, y, x + 128, y);
        glowGrad.addColorStop(0, 'rgba(100, 200, 255, 0)');
        glowGrad.addColorStop(0.2, 'rgba(100, 200, 255, 0.2)');
        glowGrad.addColorStop(0.5, 'rgba(150, 220, 255, 0.4)');
        glowGrad.addColorStop(0.8, 'rgba(100, 200, 255, 0.2)');
        glowGrad.addColorStop(1, 'rgba(100, 200, 255, 0)');
        ctx.fillStyle = glowGrad;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillRect(x, centerY - 35, SPRITE_SIZE, 70);
        ctx.globalCompositeOperation = 'source-over';
    }},
    
    // Rune circle - for magical area effects
    { name: 'rune', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Outer ring with runic symbols
        ctx.strokeStyle = 'rgba(255, 220, 100, 0.9)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 50, 0, Math.PI * 2);
        ctx.stroke();
        
        // Inner ring
        ctx.strokeStyle = 'rgba(255, 255, 150, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 35, 0, Math.PI * 2);
        ctx.stroke();
        
        // Runic symbols (simplified)
        ctx.fillStyle = 'rgba(255, 220, 100, 0.9)';
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const r = 42;
            const sx = centerX + Math.cos(angle) * r;
            const sy = centerY + Math.sin(angle) * r;
            
            // Draw a simple rune shape (triangle + line)
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(angle + Math.PI / 2);
            ctx.beginPath();
            ctx.moveTo(0, -8);
            ctx.lineTo(-6, 6);
            ctx.lineTo(6, 6);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(0, -3);
            ctx.lineTo(0, 8);
            ctx.stroke();
            ctx.restore();
        }
        
        // Central power symbol
        const coreGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 20);
        coreGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        coreGrad.addColorStop(0.5, 'rgba(255, 240, 100, 1)');
        coreGrad.addColorStop(1, 'rgba(255, 200, 50, 0.5)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 18, 0, Math.PI * 2);
        ctx.fill();
        
        // Pentagram
        ctx.strokeStyle = 'rgba(255, 180, 0, 1)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
            const r = 12;
            const px = centerX + Math.cos(angle) * r;
            const py = centerY + Math.sin(angle) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
    }},
    
    // Blood droplet - for blood/lifesteal effects
    { name: 'blood', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Blood aura
        const auraGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 64);
        auraGrad.addColorStop(0, 'rgba(180, 0, 0, 0.3)');
        auraGrad.addColorStop(0.5, 'rgba(150, 0, 20, 0.15)');
        auraGrad.addColorStop(1, 'rgba(120, 0, 30, 0)');
        ctx.fillStyle = auraGrad;
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
        
        // Droplet shape
        const bloodGrad = ctx.createLinearGradient(x, y + 128, x, y);
        bloodGrad.addColorStop(0, 'rgba(180, 0, 0, 1)');
        bloodGrad.addColorStop(0.4, 'rgba(200, 20, 20, 1)');
        bloodGrad.addColorStop(0.7, 'rgba(220, 40, 40, 0.9)');
        bloodGrad.addColorStop(1, 'rgba(255, 100, 100, 0)');
        ctx.fillStyle = bloodGrad;
        ctx.beginPath();
        ctx.moveTo(centerX, y + 115);
        ctx.bezierCurveTo(x + 10, centerY + 35, x + 10, centerY - 15, centerX, y + 10);
        ctx.bezierCurveTo(x + 118, centerY - 15, x + 118, centerY + 35, centerX, y + 115);
        ctx.closePath();
        ctx.fill();
        
        // Highlight
        ctx.fillStyle = 'rgba(255, 100, 100, 0.6)';
        ctx.globalCompositeOperation = 'lighter';
        ctx.beginPath();
        ctx.moveTo(centerX, y + 90);
        ctx.bezierCurveTo(x + 25, centerY + 20, x + 25, centerY - 5, centerX, y + 20);
        ctx.bezierCurveTo(x + 103, centerY - 5, x + 103, centerY + 20, centerX, y + 90);
        ctx.closePath();
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        
        // Splatter dots
        ctx.fillStyle = 'rgba(200, 20, 20, 0.7)';
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2;
            const r = 40 + Math.random() * 15;
            const px = centerX + Math.cos(angle) * r;
            const py = centerY + Math.sin(angle) * r;
            const pr = 1.5 + Math.random() * 2;
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.fill();
        }
    }},
    
    // Spectral skull - for death/necrotic effects
    { name: 'skull', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Death aura
        const auraGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 64);
        auraGrad.addColorStop(0, 'rgba(100, 255, 100, 0.3)');
        auraGrad.addColorStop(0.5, 'rgba(50, 200, 50, 0.15)');
        auraGrad.addColorStop(1, 'rgba(0, 150, 0, 0)');
        ctx.fillStyle = auraGrad;
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
        
        // Skull shape
        ctx.fillStyle = 'rgba(200, 255, 200, 0.9)';
        // Cranium
        ctx.beginPath();
        ctx.arc(centerX, centerY - 10, 28, Math.PI, 0, true);
        ctx.lineTo(centerX + 28, centerY + 25);
        ctx.lineTo(centerX - 28, centerY + 25);
        ctx.closePath();
        ctx.fill();
        
        // Jaw
        ctx.beginPath();
        ctx.moveTo(centerX - 20, centerY + 25);
        ctx.lineTo(centerX - 15, centerY + 45);
        ctx.lineTo(centerX + 15, centerY + 45);
        ctx.lineTo(centerX + 20, centerY + 25);
        ctx.closePath();
        ctx.fill();
        
        // Eye sockets
        ctx.fillStyle = 'rgba(0, 50, 0, 1)';
        ctx.beginPath();
        ctx.arc(centerX - 12, centerY - 5, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(centerX + 12, centerY - 5, 8, 0, Math.PI * 2);
        ctx.fill();
        
        // Nose
        ctx.beginPath();
        ctx.moveTo(centerX, centerY + 2);
        ctx.lineTo(centerX - 4, centerY + 12);
        ctx.lineTo(centerX + 4, centerY + 12);
        ctx.closePath();
        ctx.fill();
        
        // Teeth
        ctx.strokeStyle = 'rgba(0, 50, 0, 1)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 4; i++) {
            const tx = centerX - 12 + i * 8;
            ctx.beginPath();
            ctx.moveTo(tx, centerY + 30);
            ctx.lineTo(tx, centerY + 42);
            ctx.stroke();
        }
        
        // Glowing eyes
        ctx.fillStyle = 'rgba(100, 255, 100, 1)';
        ctx.beginPath();
        ctx.arc(centerX - 12, centerY - 5, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(centerX + 12, centerY - 5, 3, 0, Math.PI * 2);
        ctx.fill();
    }},
    
    // Star burst - for critical/explosive effects
    { name: 'star', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Outer glow
        const glowGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 64);
        glowGrad.addColorStop(0, 'rgba(255, 255, 200, 0.5)');
        glowGrad.addColorStop(0.4, 'rgba(255, 230, 100, 0.3)');
        glowGrad.addColorStop(1, 'rgba(255, 200, 50, 0)');
        ctx.fillStyle = glowGrad;
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
        
        // Multi-pointed star
        const spikes = 12;
        const outerR = 55, innerR = 20;
        ctx.fillStyle = 'rgba(255, 255, 255, 1)';
        ctx.beginPath();
        for (let i = 0; i < spikes * 2; i++) {
            const angle = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
            const radius = i % 2 === 0 ? outerR : innerR;
            ctx.lineTo(centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius);
        }
        ctx.closePath();
        ctx.fill();
        
        // Inner star
        ctx.fillStyle = 'rgba(255, 240, 100, 1)';
        ctx.beginPath();
        for (let i = 0; i < spikes * 2; i++) {
            const angle = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
            const radius = i % 2 === 0 ? 35 : 12;
            ctx.lineTo(centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius);
        }
        ctx.closePath();
        ctx.fill();
        
        // Core
        const coreGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 15);
        coreGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        coreGrad.addColorStop(0.5, 'rgba(255, 255, 200, 1)');
        coreGrad.addColorStop(1, 'rgba(255, 220, 50, 0.8)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 14, 0, Math.PI * 2);
        ctx.fill();
        
        // Sparkle crosses
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2;
            const r1 = 50, r2 = 65;
            ctx.beginPath();
            ctx.moveTo(centerX + Math.cos(angle) * r1, centerY + Math.sin(angle) * r1);
            ctx.lineTo(centerX + Math.cos(angle) * r2, centerY + Math.sin(angle) * r2);
            ctx.stroke();
        }
    }},
    
    // Hex tech - for technological/construct effects
    { name: 'hextech', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Circuit glow
        const circuitGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 64);
        circuitGrad.addColorStop(0, 'rgba(100, 255, 200, 0.4)');
        circuitGrad.addColorStop(0.5, 'rgba(50, 220, 180, 0.2)');
        circuitGrad.addColorStop(1, 'rgba(0, 180, 150, 0)');
        ctx.fillStyle = circuitGrad;
        ctx.fillRect(x, y, SPRITE_SIZE, SPRITE_SIZE);
        
        // Hexagonal frame
        ctx.strokeStyle = 'rgba(100, 255, 200, 0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2 - Math.PI / 6;
            const px = centerX + Math.cos(angle) * 45;
            const py = centerY + Math.sin(angle) * 45;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        
        // Inner hex
        ctx.strokeStyle = 'rgba(150, 255, 220, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2 - Math.PI / 6;
            const px = centerX + Math.cos(angle) * 25;
            const py = centerY + Math.sin(angle) * 25;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        
        // Circuit lines
        ctx.strokeStyle = 'rgba(100, 255, 200, 0.8)';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        // Center cross
        ctx.beginPath();
        ctx.moveTo(centerX - 20, centerY);
        ctx.lineTo(centerX + 20, centerY);
        ctx.moveTo(centerX, centerY - 20);
        ctx.lineTo(centerX, centerY + 20);
        ctx.stroke();
        
        // Corner nodes
        ctx.fillStyle = 'rgba(100, 255, 200, 1)';
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2 - Math.PI / 6;
            const px = centerX + Math.cos(angle) * 35;
            const py = centerY + Math.sin(angle) * 35;
            ctx.beginPath();
            ctx.arc(px, py, 4, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Central core
        const coreGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 12);
        coreGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        coreGrad.addColorStop(0.5, 'rgba(150, 255, 220, 1)');
        coreGrad.addColorStop(1, 'rgba(100, 255, 200, 0.8)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 10, 0, Math.PI * 2);
        ctx.fill();
    }},
    
    // Comet - for high-speed projectiles
    { name: 'comet', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Comet head
        const headGrad = ctx.createRadialGradient(centerX - 40, centerY, 0, centerX - 40, centerY, 30);
        headGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        headGrad.addColorStop(0.3, 'rgba(255, 255, 200, 1)');
        headGrad.addColorStop(0.6, 'rgba(255, 200, 100, 0.8)');
        headGrad.addColorStop(1, 'rgba(255, 150, 50, 0)');
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.arc(centerX - 40, centerY, 28, 0, Math.PI * 2);
        ctx.fill();
        
        // Comet tail
        const tailGrad = ctx.createLinearGradient(x + 128, centerY, x, centerY);
        tailGrad.addColorStop(0, 'rgba(255, 100, 50, 0)');
        tailGrad.addColorStop(0.2, 'rgba(255, 150, 50, 0.4)');
        tailGrad.addColorStop(0.5, 'rgba(255, 200, 100, 0.7)');
        tailGrad.addColorStop(0.8, 'rgba(255, 255, 150, 1)');
        tailGrad.addColorStop(1, 'rgba(255, 255, 255, 1)');
        ctx.fillStyle = tailGrad;
        ctx.beginPath();
        ctx.moveTo(centerX - 25, centerY - 15);
        ctx.bezierCurveTo(centerX + 10, centerY - 5, centerX + 30, centerY + 5, centerX + 60, centerY);
        ctx.bezierCurveTo(centerX + 30, centerY - 5, centerX + 10, centerY + 5, centerX - 25, centerY + 15);
        ctx.closePath();
        ctx.fill();
        
        // Tail particles
        ctx.fillStyle = 'rgba(255, 255, 200, 0.8)';
        for (let i = 0; i < 10; i++) {
            const px = centerX - 20 + Math.random() * 60;
            const py = centerY + (Math.random() - 0.5) * 20;
            const pr = 1 + Math.random() * 2;
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Head highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(centerX - 45, centerY - 8, 6, 0, Math.PI * 2);
        ctx.fill();
    }},
    
    // Arcane missile - for magic missiles
    { name: 'missile', draw: (ctx, x, y) => {
        const centerX = x + 64, centerY = y + 64;
        
        // Missile body (elongated)
        const bodyGrad = ctx.createLinearGradient(x, y, x + 128, y);
        bodyGrad.addColorStop(0, 'rgba(150, 100, 255, 0)');
        bodyGrad.addColorStop(0.2, 'rgba(180, 120, 255, 0.6)');
        bodyGrad.addColorStop(0.5, 'rgba(220, 180, 255, 1)');
        bodyGrad.addColorStop(0.8, 'rgba(180, 120, 255, 0.6)');
        bodyGrad.addColorStop(1, 'rgba(150, 100, 255, 0)');
        ctx.fillStyle = bodyGrad;
        ctx.fillRect(x + 10, centerY - 15, 108, 30);
        
        // Runes along body
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        for (let i = 0; i < 5; i++) {
            const rx = x + 20 + i * 20;
            ctx.beginPath();
            ctx.arc(rx, centerY, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(150, 100, 255, 1)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(rx, centerY, 6, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // Tip
        const tipGrad = ctx.createRadialGradient(x + 10, centerY, 0, x + 10, centerY, 15);
        tipGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        tipGrad.addColorStop(0.5, 'rgba(255, 220, 255, 1)');
        tipGrad.addColorStop(1, 'rgba(200, 150, 255, 0)');
        ctx.fillStyle = tipGrad;
        ctx.beginPath();
        ctx.arc(x + 10, centerY, 12, 0, Math.PI * 2);
        ctx.fill();
        
        // Trailing magic particles
        ctx.fillStyle = 'rgba(200, 150, 255, 0.7)';
        for (let i = 0; i < 8; i++) {
            const px = x + 115 + Math.random() * 10;
            const py = centerY + (Math.random() - 0.5) * 25;
            const pr = 1 + Math.random() * 2;
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.fill();
        }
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