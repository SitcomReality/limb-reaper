import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class ChainLightning extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'chain_lightning';
        this.name = 'Chain Lightning';
        this.type = 'projectile';
    }

    getStats() {
        return {
            damage: 18 + (this.level * 6),
            cooldown: Math.max(1.5, 4.0 - (this.level * 0.4)),
            range: 10,
            chains: 2 + this.level,
            color: '#FFFF00'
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

    fire(attackManager, target, stats) {
        const startPos = this.owner.root.position.clone().add(new THREE.Vector3(0, 1.2, 0));
        this.chainHit(attackManager, target, stats, stats.chains, [], startPos);
    }

    chainHit(attackManager, target, stats, chainsLeft, hitTargets, sourcePos) {
        if (!target || chainsLeft <= 0 || hitTargets.includes(target)) return;

        const targetPos = target.root.position.clone().add(new THREE.Vector3(0, 1.0, 0));

        // --- Create Arcing Lightning Bolt Visual ---
        const dist = sourcePos.distanceTo(targetPos);
        const boltGeo = new THREE.CylinderGeometry(0.04, 0.04, dist, 4);
        boltGeo.rotateX(Math.PI / 2); // Orient along Z so lookAt works
        
        const boltMat = new THREE.MeshBasicMaterial({ 
            color: stats.color,
            transparent: true,
            opacity: 1.0
        });
        const boltMesh = new THREE.Mesh(boltGeo, boltMat);
        
        // Position at midpoint and point at target
        const midPoint = sourcePos.clone().lerp(targetPos, 0.5);
        boltMesh.position.copy(midPoint);
        boltMesh.lookAt(targetPos);

        // Add bolt as a short-lived visual attack
        attackManager.addAttack({
            mesh: boltMesh,
            position: midPoint,
            life: 0.15,
            damage: 0,
            owner: this.owner,
            radius: 0,
            onUpdate: (att, dt) => {
                // Rapid flickering "electricity" effect
                att.mesh.scale.x = 0.5 + Math.random() * 3.0;
                att.mesh.scale.z = 0.5 + Math.random() * 3.0;
                att.mesh.material.opacity -= dt * 6;
            }
        });

        // Visual spark at hit point
        const sparkGeo = new THREE.SphereGeometry(0.25, 8, 8);
        const sparkMat = new THREE.MeshStandardMaterial({ 
            color: stats.color,
            emissive: '#FFF200',
            emissiveIntensity: 5
        });
        const sparkMesh = new THREE.Mesh(sparkGeo, sparkMat);

        attackManager.addAttack({
            mesh: sparkMesh,
            position: targetPos,
            life: 0.25,
            damage: stats.damage,
            owner: this.owner,
            piercing: false,
            radius: 0.8,
            hitColor: '#FFF200',
            hitSound: 'shoot_lightning'
        });

        // Mark as hit
        hitTargets.push(target);

        // Find next target
        if (chainsLeft > 1) {
            const enemies = this.findNearbyEnemies(target.root.position, stats.range * 1.5);
            const nextTarget = enemies.find(e => !hitTargets.includes(e) && e.state === 'ACTIVE');
            
            if (nextTarget) {
                setTimeout(() => {
                    this.chainHit(attackManager, nextTarget, stats, chainsLeft - 1, hitTargets, targetPos);
                }, 80);
            }
        }
    }

    findNearbyEnemies(position, range) {
        // Access via owner's scene - hacky but works
        if (!window.gameManagerRef) return [];
        const enemies = window.gameManagerRef.getEnemies();
        const rangeSq = range * range;
        
        return enemies.filter(e => {
            const dx = e.root.position.x - position.x;
            const dz = e.root.position.z - position.z;
            return (dx*dx + dz*dz) < rangeSq;
        }).sort((a, b) => {
            const adx = a.root.position.x - position.x;
            const adz = a.root.position.z - position.z;
            const bdx = b.root.position.x - position.x;
            const bdz = b.root.position.z - position.z;
            return (adx*adx + adz*adz) - (bdx*bdx + bdz*bdz);
        });
    }
}