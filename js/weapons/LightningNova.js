import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class LightningNova extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'lightning_nova';
        this.name = 'Lightning Nova';
        this.type = 'area';
    }

    getStats() {
        return {
            damage: 20 + (this.level * 5),
            cooldown: Math.max(0.5, 3.0 - (this.level * 0.4)),
            radius: 3.0 + (this.level * 0.5),
            color: '#00E6FF'
        };
    }

    getLevelDescription(level) {
        return level % 2 === 0 ? '+Damage, -Cooldown' : '+Radius';
    }

    update(delta, attackManager, enemies) {
        super.update(delta, attackManager, enemies);
    }

    fire(attackManager, target, stats) {
        const geo = new THREE.RingGeometry(0.1, stats.radius, 32);
        geo.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({ 
            color: stats.color, 
            transparent: true, 
            opacity: 0.8,
            side: THREE.DoubleSide
        });
        const mesh = new THREE.Mesh(geo, mat);
        
        attackManager.addAttack({
            mesh: mesh,
            position: this.owner.root.position.clone().add(new THREE.Vector3(0, 0.1, 0)),
            life: 0.3,
            damage: stats.damage,
            owner: this.owner,
            piercing: true,
            isPersistent: false,
            radius: stats.radius,
            hitColor: '#FFF200',
            hitSound: 'shoot_lightning',
            onUpdate: (att, dt) => {
                att.mesh.material.opacity -= dt * 3;
                att.mesh.scale.multiplyScalar(1.0 + dt * 2);
                att.position.copy(this.owner.root.position).add(new THREE.Vector3(0, 0.1, 0));
            }
        });
    }
}