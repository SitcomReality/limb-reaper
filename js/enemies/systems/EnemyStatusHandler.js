import * as THREE from 'three';

/**
 * Manages Damage over Time (DoT) and Shielding status effects for enemies.
 */
export class EnemyStatusHandler {
    constructor(owner) {
        this.owner = owner;
        this.activeDoTs = [];
        this.dotTickTimer = 0;
        this.isShielded = false;
        this.shieldTimer = 0;
        this.shieldMesh = null;
    }

    applyDoT(damage, duration) {
        if (!damage || damage <= 0) return;
        this.activeDoTs.push({
            damagePerSec: damage,
            duration: duration,
            life: duration
        });
    }

    applyShield(duration) {
        this.isShielded = true;
        this.shieldTimer = duration;
        
        if (!this.shieldMesh) {
            const geo = new THREE.SphereGeometry(1.2, 16, 16);
            const mat = new THREE.MeshBasicMaterial({ 
                color: 0x0088FF, 
                transparent: true, 
                opacity: 0.3, 
                wireframe: true 
            });
            this.shieldMesh = new THREE.Mesh(geo, mat);
            this.owner.root.add(this.shieldMesh);
        }
        this.shieldMesh.visible = true;
    }

    update(delta) {
        if (this.owner.state !== 'ACTIVE') return 0;
        
        // --- DoT Logic ---
        let totalTickDamage = 0;
        this.dotTickTimer += delta;
        const tickInterval = 0.5;

        const shouldTick = this.dotTickTimer >= tickInterval;
        if (shouldTick) {
            this.dotTickTimer = 0;
        }

        for (let i = this.activeDoTs.length - 1; i >= 0; i--) {
            const dot = this.activeDoTs[i];
            dot.life -= delta;
            
            if (shouldTick) {
                totalTickDamage += dot.damagePerSec * tickInterval;
            }

            if (dot.life <= 0) {
                this.activeDoTs.splice(i, 1);
            }
        }

        // --- Shield Logic ---
        if (this.isShielded) {
            this.shieldTimer -= delta;
            if (this.shieldTimer <= 0) {
                this.isShielded = false;
                if (this.shieldMesh) this.shieldMesh.visible = false;
            } else if (this.shieldMesh) {
                this.shieldMesh.rotation.y += delta;
            }
        }
        
        return totalTickDamage;
    }

    dispose() {
        if (this.shieldMesh) {
            if (this.shieldMesh.geometry) this.shieldMesh.geometry.dispose();
            if (this.shieldMesh.material) this.shieldMesh.material.dispose();
        }
    }
}