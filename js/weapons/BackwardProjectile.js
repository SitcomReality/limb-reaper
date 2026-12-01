import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class BackwardProjectile extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'backward_projectile';
        this.name = 'Retreat Fire';
        this.type = 'projectile';
        this.slotIndex = 0;
        this.description = 'Fires away from the nearest enemy — kite and shoot';
    }

    getStats() {
        return {
            damage: 8,
            cooldown: 1.2,
            range: 12,
            speed: 7,
            count: 1,
            color: '#FF6600'
        };
    }

    getLevelDescription(level) {
        return `Level ${level} - Damage increased`;
    }

    getProjectileVisuals(stats) {
        // Determine visual style based on effects
        const hasChains = (stats.chains || 0) > 0;
        const hasAura = stats.aura && stats.aura.radius > 0;
        const hasTrail = stats.trail && stats.trail.damage > 0;
        const hasAoE = (stats.aoeRadius || 0) > 0;
        const hasDot = (stats.dotDamage || 0) > 0;
        const hasLifesteal = (stats.lifesteal || 0) > 0;
        const hasPiercing = (stats.piercing || 0) > 0;
        const isCapstone = stats.capstone;
        
        // Capstone-specific visuals
        if (isCapstone === 'storm') {
            return { sprite: 'missile', rotationSpeed: 0, pulseSpeed: 1.5, scale: 0.55, color: '#38D9FF', trailSprite: 'spark', trailInterval: 0.05 };
        }
        if (isCapstone === 'pyre') {
            return { sprite: 'comet', rotationSpeed: 0, pulseSpeed: 1.5, scale: 0.5, color: '#FF7A2E', trailSprite: 'flame', trailInterval: 0.04 };
        }
        if (isCapstone === 'rend') {
            return { sprite: 'hextech', rotationSpeed: 2, pulseSpeed: 1, scale: 0.45, color: '#8CFF5A', trailSprite: 'crystal', trailInterval: 0.06 };
        }
        
        // Effect-based visuals (priority order)
        if (hasChains) {
            return { sprite: 'spark', rotationSpeed: 3, pulseSpeed: 1, scale: 0.5, color: stats.color || '#FFF200', trailSprite: 'spark', trailInterval: 0.05 };
        }
        if (hasAura) {
            return { sprite: 'rune', rotationSpeed: 1, pulseSpeed: 1, scale: 0.5, color: stats.color || '#FFDC00', trailSprite: 'wisp', trailInterval: 0.06 };
        }
        if (hasTrail) {
            return { sprite: 'flame', rotationSpeed: 0, pulseSpeed: 2, scale: 0.5, color: stats.color || '#FF7A2E', trailSprite: 'flame', trailInterval: 0.04 };
        }
        if (hasAoE) {
            return { sprite: 'boom', rotationSpeed: 0.5, pulseSpeed: 1, scale: 0.5, color: stats.color || '#FF7A2E', trailSprite: 'spark', trailInterval: 0.08 };
        }
        if (hasDot) {
            return { sprite: 'wisp', rotationSpeed: 1, pulseSpeed: 0.5, scale: 0.45, color: stats.color || '#FF00FF', trailSprite: 'wisp', trailInterval: 0.07 };
        }
        if (hasLifesteal) {
            return { sprite: 'blood', rotationSpeed: 0, pulseSpeed: 1, scale: 0.45, color: stats.color || '#FF0099', trailSprite: 'blood', trailInterval: 0.06 };
        }
        if (hasPiercing) {
            return { sprite: 'crystal', rotationSpeed: 2, pulseSpeed: 0.5, scale: 0.4, color: stats.color || '#8CFF5A', trailSprite: 'crystal', trailInterval: 0.06 };
        }
        
        // Default - enhanced fireball with pulse
        return { sprite: 'fireball', rotationSpeed: 0, pulseSpeed: 1.5, scale: 0.4, color: stats.color || '#FF6600', trailSprite: 'spark', trailInterval: 0.08 };
    }

    fire(attackManager, target, stats) {
        const count = stats.count || 1;
        const visuals = this.getProjectileVisuals(stats);
        
        for (let i = 0; i < count; i++) {
            const spread = count > 1 ? (i - (count - 1) / 2) * 0.15 : 0;

            // Kite weapon: fire AWAY from the current target (the nearest
            // enemy), so retreating still shoots what chases you. With no
            // target, fall back to behind the player's facing.
            let dir;
            if (target && target.root) {
                const baseDir = new THREE.Vector3().subVectors(this.owner.root.position, target.root.position).setY(0).normalize();
                dir = baseDir.applyAxisAngle(new THREE.Vector3(0, 1, 0), spread);
            } else {
                dir = new THREE.Vector3(
                    -Math.sin(this.owner.root.rotation.y + spread),
                    0,
                    -Math.cos(this.owner.root.rotation.y + spread)
                ).normalize();
            }

            const velocity = dir.multiplyScalar(stats.speed);
            const spawnPos = this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0));

            let fxRef = null;
            if (window.gameManagerRef?.fxManager) {
                fxRef = window.gameManagerRef.fxManager.spawnBillboard({
                    sprite: visuals.sprite,
                    position: spawnPos,
                    velocity: velocity,
                    scale: visuals.scale,
                    color: visuals.color,
                    life: 2.0,
                    rotationSpeed: visuals.rotationSpeed,
                    pulseSpeed: visuals.pulseSpeed
                });
            }

            attackManager.addAttack({
                mesh: null,
                position: spawnPos,
                velocity: velocity,
                life: 2.0,
                damage: stats.damage,
                aoeRadius: stats.aoeRadius,
                aoeDamage: stats.aoeDamage,
                dotDamage: stats.dotDamage,
                dotDuration: stats.dotDuration,
                piercing: stats.piercing,
                trail: stats.trail,
                aura: stats.aura,
                chains: stats.chains,
                lifesteal: stats.lifesteal,
                execute: stats.execute,
                harvestChance: stats.harvestChance,
                capstone: stats.capstone,
                owner: this.owner,
                radius: 0.3,
                maxRange: stats.range,
                hitColor: visuals.color,
                fxRef: fxRef,
                weaponSlot: this.slotIndex,
                // Trail visual config
                trailSprite: visuals.trailSprite,
                trailInterval: visuals.trailInterval,
                onHit: (enemy, attack) => {
                    if (stats.zoneSize > 0 && window.gameManagerRef) {
                        this.spawnLingeringZone(attack.position, stats, window.gameManagerRef.attackManager);
                    }
                }
            });
        }
    }

    spawnLingeringZone(position, stats, attackManager) {
        const geo = new THREE.CircleGeometry(stats.zoneSize, 32);
        geo.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({
            color: stats.color,
            transparent: true,
            opacity: 0.4,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const mesh = new THREE.Mesh(geo, mat);
        attackManager.addAttack({
            mesh: mesh,
            position: position.clone().add(new THREE.Vector3(0, 0.1, 0)),
            life: stats.zoneDuration,
            damage: stats.damage * 0.5,
            owner: this.owner,
            piercing: true,
            isPersistent: true,
            hitInterval: 0.4,
            radius: stats.zoneSize,
            weaponSlot: this.slotIndex,
            onUpdate: (att, dt) => {
                att.mesh.material.opacity = 0.2 + Math.sin(att.age * 10) * 0.1;
            }
        });
    }
}