import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class MeleePummel extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'death_quake';
        this.name = 'Death Quake';
        this.type = 'melee';
    }

    getStats() {
        let dmg = 25 + (this.level - 1) * 10;
        if (this.level >= 5) dmg *= 2;
        
        const baseLen = 4.0 + (this.level >= 4 ? 2.0 : 0);

        return {
            damage: dmg,
            cooldown: Math.max(0.2, 1.0 - (this.level * 0.1)),
            range: baseLen, // Use the visual length as the targeting range
            width: 2.0,
            length: baseLen,
            color: '#ffaa00'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+10 Damage';
        if (level === 3) return 'Faster Attacks';
        if (level === 4) return '+50% Range';
        if (level === 5) return 'Double Damage';
        return 'Stats Increased';
    }

    needsTarget() { return true; }

    fire(attackManager, target, stats) {
        const pStats = this.owner.stats;
        const playerPos = this.owner.root.position.clone().add(new THREE.Vector3(0, 0.2, 0));
        
        // Direction towards target (or random if none), forced to be horizontal
        const dir = (target && target.root) ? new THREE.Vector3().subVectors(target.root.position, this.owner.root.position) :
                           new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5);
        dir.y = 0;
        dir.normalize();

        // Incorporate player modifiers
        const finalLength = stats.length * (pStats.range || 1.0);
        const finalWidth = stats.width * (pStats.aoeRadius || 1.0);

        // Position the center of the rectangle halfway along its projected length
        const centerPos = playerPos.clone().add(dir.clone().multiplyScalar(finalLength / 2));
        
        // Create rectangle geometry
        const geo = new THREE.BoxGeometry(finalWidth, 0.4, finalLength);
        const mat = new THREE.MeshStandardMaterial({ color: stats.color, transparent: true, opacity: 0.5 });
        const mesh = new THREE.Mesh(geo, mat);
        
        // Orient rectangle forward from its new center
        mesh.lookAt(centerPos.clone().add(dir));
        
        attackManager.addAttack({
            mesh: mesh,
            position: centerPos,
            life: 0.8, // Preserve and slightly extend the lingering effect
            damage: stats.damage,
            owner: this.owner,
            piercing: true,
            isPersistent: false,
            radius: finalLength * 0.6, // Collision sphere is now centered in the middle of the quake area
            hitColor: '#ffffff',
            hitSound: 'impact_heavy'
        });
    }
}