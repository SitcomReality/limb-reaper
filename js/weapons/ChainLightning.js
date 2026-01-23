import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class ChainLightning extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'chain_lightning';
        this.name = 'Chain Lightning';
        this.type = 'projectile';
        this.lightningLines = []; // stores { line, life, maxLife }
    }

    getStats() {
        return {
            damage: 18 + (this.level * 6),
            cooldown: Math.max(1.5, 4.0 - (this.level * 0.4)),
            range: 10,
            chains: 2 + this.level,
            color: '#ffff00'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+1 Chain';
        if (level === 3) return '+Damage';
        if (level === 4) return '+1 Chain';
        if (level === 5) return 'Massive Chains';
        return 'Stats Increased';
    }

    needsTarget() { return true; }

    update(delta, attackManager, enemies) {
        super.update(delta, attackManager, enemies);
        // Keep lightning lines alive and fade them out
        for (let i = this.lightningLines.length - 1; i >= 0; i--) {
            const bolt = this.lightningLines[i];
            bolt.life -= delta;
            if (bolt.life <= 0) {
                this.scene.remove(bolt.line);
                bolt.line.geometry.dispose();
                bolt.line.material.dispose();
                this.lightningLines.splice(i, 1);
            } else {
                const alpha = bolt.life / bolt.maxLife;
                bolt.line.material.opacity = alpha;
            }
        }
    }

    fire(attackManager, target, stats) {
        const hitTargets = [];
        this.chainHit(attackManager, target, stats, stats.chains, hitTargets);
    }

    /**
     * chainHit: Accepts either an EnemyCharacter (with takeDamage) or a "position-only" target
     * (e.g. a temporary fake target created by Weapon.fire). If a position-only target is given
     * we resolve it to the nearest active enemy before applying damage or drawing the bolt.
     */
    chainHit(attackManager, target, stats, chainsLeft, hitTargets) {
        if (chainsLeft <= 0) return;

        // Resolve target to an actual enemy object if necessary
        let realTarget = null;

        // If target has takeDamage, assume it's a valid EnemyCharacter
        if (target && typeof target.takeDamage === 'function') {
            realTarget = target;
        } else {
            // Attempt to extract a position from the provided target (support multiple shapes)
            let pos = null;
            if (target && target.root && target.root.position) {
                pos = target.root.position.clone();
            } else if (target && target.position) {
                pos = (target.position.clone) ? target.position.clone() : new THREE.Vector3(target.position.x || 0, target.position.y || 0, target.position.z || 0);
            } else {
                // As a last resort, use owner's forward offset
                pos = this.owner.root.position.clone().add(new THREE.Vector3(0, 0, stats.range || 10));
            }

            // Find nearest active enemy near that position within a reasonable search radius
            const candidates = this.findNearbyEnemies(pos, stats.range * 1.5);
            realTarget = candidates.find(e => e && e.state === 'ACTIVE') || null;
        }

        if (!realTarget) return;
        if (hitTargets.includes(realTarget)) return;

        // Visual bolt: draw a line from owner to resolved real target
        const points = [];
        points.push(this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)));
        points.push(realTarget.root.position.clone().add(new THREE.Vector3(0, 1, 0)));
        const geo = new THREE.BufferGeometry().setFromPoints(points);
        const mat = new THREE.LineBasicMaterial({
            color: stats.color,
            linewidth: 3,
            transparent: true,
            opacity: 1
        });
        const line = new THREE.Line(geo, mat);
        this.scene.add(line);
        this.lightningLines.push({ line, life: 0.3, maxLife: 0.3 });

        // Damage the real enemy
        const result = realTarget.takeDamage(stats.damage);
        // Mark as hit to avoid re-targeting in chains
        hitTargets.push(realTarget);

        // Find next target and continue chaining
        if (chainsLeft > 1) {
            const neighbors = this.findNearbyEnemies(realTarget.root.position, stats.range * 1.5);
            const nextTarget = neighbors.find(e => !hitTargets.includes(e) && e.state === 'ACTIVE') || null;
            if (nextTarget) {
                // Slight delay for visual pacing between chains
                setTimeout(() => {
                    this.chainHit(attackManager, nextTarget, stats, chainsLeft - 1, hitTargets);
                }, 100);
            }
        }
    }

    findNearbyEnemies(position, range) {
        if (!window.gameManagerRef) return [];
        const enemies = window.gameManagerRef.getEnemies();
        return enemies.filter(e => {
            return e.root.position.distanceTo(position) < range;
        }).sort((a, b) => {
            return a.root.position.distanceTo(position) - b.root.position.distanceTo(position);
        });
    }
}