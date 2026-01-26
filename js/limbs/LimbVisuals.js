import * as THREE from 'three';
import { LIFETIME_CONSTANTS } from './LimbConstants.js';

export class LimbVisuals {
    constructor(scene, mesh, type, isHead) {
        this.scene = scene;
        this.mesh = mesh;
        this.type = type;
        this.isHead = isHead;
        
        this.highlight = null;
        this.createHighlight();
    }

    createHighlight() {
        if (this.isHead) {
            // Original Head Highlight (Circle)
            const color = this.type === 'boss_head' ? 0xffaa00 : 0xff3333;
            const ringGeo = new THREE.RingGeometry(0.4, 0.5, 16);
            ringGeo.rotateX(-Math.PI / 2);
            const ringMat = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 0.6,
                side: THREE.DoubleSide
            });
            this.highlight = new THREE.Mesh(ringGeo, ringMat);
            
            // Inner fill
            const innerGeo = new THREE.CircleGeometry(0.4, 16);
            innerGeo.rotateX(-Math.PI / 2);
            const innerMat = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 0.3,
                side: THREE.DoubleSide
            });
            this.highlightFill = new THREE.Mesh(innerGeo, innerMat);
            this.scene.add(this.highlightFill);
        } else {
            // Limb Highlight (Ellipse) - Less prominent
            // Limbs are roughly 0.3 x 1.0 units (capsule). 
            // We want an ellipse that surrounds this footprint.
            
            const shape = new THREE.Shape();
            // Create ellipse path
            shape.absellipse(0, 0, 0.3, 0.7, 0, Math.PI * 2, false, 0);
            
            // Create a line geometry for the ring
            const points = shape.getPoints(24);
            const geometry = new THREE.BufferGeometry().setFromPoints(points);
            geometry.rotateX(Math.PI / 2); // Lay flat
            
            const material = new THREE.LineBasicMaterial({ 
                color: 0xffffff, 
                transparent: true, 
                opacity: 0.3 
            });
            
            this.highlight = new THREE.LineLoop(geometry, material);
            
            // No fill for limbs to keep them subtle
            this.highlightFill = null;
        }

        if (this.highlight) {
            this.highlight.position.y = 0.02;
            this.scene.add(this.highlight);
        }
    }

    update(delta, remainingLife, maxLife) {
        if (!this.highlight) return;

        // Sync position
        this.highlight.position.x = this.mesh.position.x;
        this.highlight.position.z = this.mesh.position.z;
        if (this.highlightFill) {
            this.highlightFill.position.copy(this.highlight.position);
            this.highlightFill.position.y = 0.01;
        }

        // Sync rotation for limbs (ellipses need to match limb orientation)
        if (!this.isHead) {
            // We need to extract the Y-rotation (yaw) of the limb mesh
            // This is approximate but good enough for a ground projection
            const euler = new THREE.Euler().setFromQuaternion(this.mesh.quaternion, 'YXZ');
            this.highlight.rotation.y = euler.y;
        }

        // Pulse animation for expiring items
        // Limbs: only last 1 second pulse
        // Heads: last 5 seconds pulse (legacy behavior) or adjust?
        // Prompt said: "Use same... animation... but only show this expiry animation for 1s"
        
        const expiryThreshold = this.isHead ? 5.0 : LIFETIME_CONSTANTS.EXPIRY_WARNING;
        
        if (remainingLife < expiryThreshold && this.type !== 'boss_head') {
            const urgency = 1.0 - (remainingLife / expiryThreshold);
            const blinkSpeed = 10 + urgency * 20;
            
            const pulse = (Math.sin(Date.now() * 0.001 * blinkSpeed) * 0.5 + 0.5);
            
            // Opacity Blink
            if (this.highlight.material) {
                this.highlight.material.opacity = (this.isHead ? 0.8 : 0.3) * pulse;
            }
            if (this.highlightFill && this.highlightFill.material) {
                this.highlightFill.material.opacity = 0.4 * pulse;
            }
            
            // Size Pulse (Mesh itself)
            const scalePulse = 1.0 + Math.sin(Date.now() * 0.001 * blinkSpeed) * 0.15;
            this.mesh.scale.setScalar(scalePulse * Math.min(1.0, remainingLife * 2));
        } else {
             // Reset scales if needed, though usually stable
             if (remainingLife < 1.0 && !this.isHead) {
                 // Shrink out for limbs
                 this.mesh.scale.setScalar(Math.max(0.01, remainingLife));
             }
        }
        
        // Heads have a "timer" visual on the fill
        if (this.isHead && this.highlightFill) {
            const lifePercent = Math.max(0, remainingLife / maxLife);
            this.highlightFill.scale.setScalar(lifePercent);
        }
    }

    dispose() {
        if (this.highlight) {
            this.scene.remove(this.highlight);
            if (this.highlight.geometry) this.highlight.geometry.dispose();
            if (this.highlight.material) this.highlight.material.dispose();
        }
        if (this.highlightFill) {
            this.scene.remove(this.highlightFill);
            if (this.highlightFill.geometry) this.highlightFill.geometry.dispose();
            if (this.highlightFill.material) this.highlightFill.material.dispose();
        }
    }
}