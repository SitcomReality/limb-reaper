import * as THREE from 'three';
import { LIFETIME_CONSTANTS } from './LimbConstants.js';

export class LimbVisuals {
    constructor(scene, mesh, type, isHead) {
        this.scene = scene;
        this.mesh = mesh;
        this.type = type;
        this.isHead = isHead;
        
        this.highlight = null;
        this.highlightFill = null;
        this.createHighlight();
    }

    createHighlight() {
        if (this.isHead) {
            // Head Highlight (Circle) - Boss heads get rainbow effect
            const color = this.type === 'boss_head' ? 0xFF00FF : 0x00DDFF;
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
            
            // Boss heads get extra rainbow ring
            if (this.type === 'boss_head') {
                const outerRingGeo = new THREE.RingGeometry(0.5, 0.65, 16);
                outerRingGeo.rotateX(-Math.PI / 2);
                const outerRingMat = new THREE.MeshBasicMaterial({
                    color: 0xFF0000,
                    transparent: true,
                    opacity: 0.8,
                    side: THREE.DoubleSide
                });
                this.rainbowRing = new THREE.Mesh(outerRingGeo, outerRingMat);
                this.rainbowRing.position.y = 0.03;
                this.scene.add(this.rainbowRing);
            }
        } else {
            // Limb Highlight (Ellipse) - Less prominent
            // Limbs are roughly 0.3 x 1.0 units (capsule). 
            // We want an ellipse that surrounds this footprint.

            const shape = new THREE.Shape();
            // Create ellipse path (xRadius, yRadius)
            shape.absellipse(0, 0, 0.3, 0.7, 0, Math.PI * 2, false, 0);
            
            // Create a line geometry for the ring
            const points = shape.getPoints(48);
            const geometry = new THREE.BufferGeometry().setFromPoints(points);
            // Lay flat onto XZ plane
            geometry.rotateX(Math.PI / 2);
            // Rotate 90 degrees so the ellipse's long axis aligns with limb long axis (we'll still orient to the limb yaw)
            geometry.rotateY(Math.PI / 2);
            
            const material = new THREE.LineBasicMaterial({ 
                color: 0x00DDFF, 
                transparent: true, 
                opacity: 0.4 
            });
            
            this.highlight = new THREE.LineLoop(geometry, material);
            
            // No fill for limbs to keep them subtle
            this.highlightFill = null;
        }

        if (this.highlight) {
            // default height above ground; actual x/z position will be adjusted each frame to center along mesh
            this.highlight.position.y = 0.02;
            this.scene.add(this.highlight);
        }
    }

    update(delta, remainingLife, maxLife) {
        if (!this.highlight) return;

        // Special handling for player head light (visuals only)
        if (this.type === 'player_head' && window.playerRef?.mysticHead) {
            // Sync the mystic head meshes to this limb mesh's transform
            const mh = window.playerRef.mysticHead;
            mh.headGroup.position.copy(this.mesh.position);
            mh.headGroup.quaternion.copy(this.mesh.quaternion);
            mh.headGroup.scale.copy(this.mesh.scale);
        }
        
        // Rainbow color cycling for boss heads
        if (this.type === 'boss_head' && this.rainbowRing) {
            const time = Date.now() * 0.001;
            const hue = (time * 0.5) % 1.0;
            this.rainbowRing.material.color.setHSL(hue, 1.0, 0.5);
            this.rainbowRing.position.x = this.highlight.position.x;
            this.rainbowRing.position.z = this.highlight.position.z;
        }

        // Compute the mesh's local geometry center and transform it to world to center the highlight along capsule length.
        // We recompute bounding box if necessary to handle scaled/modified geometries.
        let worldCenter = this.mesh.position.clone();
        try {
            const geom = this.mesh.geometry;
            if (geom && geom.boundingBox === null) {
                geom.computeBoundingBox();
            }
            if (geom && geom.boundingBox) {
                const localCenter = new THREE.Vector3();
                geom.boundingBox.getCenter(localCenter);
                // localCenter is in geometry local space; convert to world
                this.mesh.localToWorld(localCenter);
                worldCenter.copy(localCenter);
            }
        } catch (e) {
            // Fallback: use mesh position if anything goes wrong
            worldCenter.copy(this.mesh.position);
        }

        // Sync position to the computed center (only X/Z; keep a small fixed Y)
        this.highlight.position.x = worldCenter.x;
        this.highlight.position.z = worldCenter.z;
        if (this.highlightFill) {
            this.highlightFill.position.set(worldCenter.x, 0.01, worldCenter.z);
        }

        // Sync rotation for limbs (ellipses need to match limb orientation)
        if (!this.isHead) {
            // Extract yaw from mesh quaternion to orient the ellipse
            const euler = new THREE.Euler().setFromQuaternion(this.mesh.quaternion, 'YXZ');
            // The geometry was rotated by +90° on Y in createHighlight, so subtract that here
            this.highlight.rotation.y = euler.y;
        } else {
            // Heads remain flat and not rotated by limb orientation
            this.highlight.rotation.y = 0;
        }

        // Pulse animation for expiring items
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
            this.mesh.scale.setScalar(scalePulse * Math.min(1.0, Math.max(0.01, remainingLife * 2)));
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
        if (this.rainbowRing) {
            this.scene.remove(this.rainbowRing);
            if (this.rainbowRing.geometry) this.rainbowRing.geometry.dispose();
            if (this.rainbowRing.material) this.rainbowRing.material.dispose();
        }
    }
}