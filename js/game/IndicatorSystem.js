import * as THREE from 'three';

/**
 * IndicatorSystem
 * Manages off-screen UI elements (like arrows pointing to heads).
 */
export class IndicatorSystem {
    constructor(camera, ui) {
        this.camera = camera;
        this.ui = ui;
    }

    update(limbs) {
        const offscreenHeads = [];
        const padding = 0.05; // NDC padding
        
        limbs.forEach(limb => {
            if (limb.isIndicatorVisible) {
                const headData = this.calculateIndicator(limb, padding);
                if (headData) offscreenHeads.push(headData);
            }
        });

        this.ui.updateIndicators(offscreenHeads);
    }

    calculateIndicator(limb, padding) {
        const pos = limb.mesh.position.clone().project(this.camera);
        const isOffscreen = pos.z > 1 || Math.abs(pos.x) > 1 || Math.abs(pos.y) > 1;
        
        if (!isOffscreen) return null;

        let dx = pos.x;
        let dy = pos.y;
        
        if (pos.z > 1) {
            dx *= -1;
            dy *= -1;
        }
        
        const angle = Math.atan2(dx, dy);
        const slope = dx / dy;
        let edgeX, edgeY;
        
        if (Math.abs(dx) > Math.abs(dy)) {
            edgeX = dx > 0 ? 1 - padding : -1 + padding;
            edgeY = edgeX / slope;
        } else {
            edgeY = dy > 0 ? 1 - padding : -1 + padding;
            edgeX = edgeY * slope;
        }

        edgeX = Math.max(-1 + padding, Math.min(1 - padding, edgeX));
        edgeY = Math.max(-1 + padding, Math.min(1 - padding, edgeY));

        const lifePercent = (limb.limbType === 'boss_head') 
            ? 1.0 
            : Math.max(0, limb.life / limb.maxLife);

        return {
            x: edgeX,
            y: edgeY,
            angle: -angle + Math.PI,
            lifePercent: lifePercent,
            isBoss: limb.limbType === 'boss_head'
        };
    }
}