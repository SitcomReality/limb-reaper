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

    chainHit(attackManager, target, stats, chainsLeft, hitTargets) {
        if (!target || chainsLeft <= 0 || hitTargets.includes(target)) return;

        // Visual bolt: draw a line from owner to target
        const points = [];
        points.push(this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)));
        points.push(target.root.position.clone().add(new THREE.Vector3(0, 1, 0)));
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

        // Damage the target
        const result = target.takeDamage(stats.damage);
        if (result.isDead) {
            // Enemy died, remove from future chains
        }

        // Mark as hit
        hitTargets.push(target);

        // Find next target
        if (chainsLeft > 1) {
            const enemies = this.findNearbyEnemies(target.root.position, stats.range * 1.5);
            const nextTarget = enemies.find(e => !hitTargets.includes(e) && e.state === 'ACTIVE');
            setTimeout(() => {
                this.chainHit(attackManager, nextTarget, stats, chainsLeft - 1, hitTargets);
            }, 100);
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