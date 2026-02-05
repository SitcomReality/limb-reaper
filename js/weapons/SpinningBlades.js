import * as THREE from 'three';
import { Weapon } from './Weapon.js';

let cachedBladeTex = null;
function getBladeTexture() {
    if (cachedBladeTex) return cachedBladeTex;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const glowGrad = ctx.createLinearGradient(0, 64, 256, 64);
    glowGrad.addColorStop(0, 'rgba(0, 229, 255, 0)');
    glowGrad.addColorStop(0.5, 'rgba(0, 229, 255, 0.3)');
    glowGrad.addColorStop(0.9, 'rgba(0, 229, 255, 0.6)');
    glowGrad.addColorStop(1, 'rgba(0, 229, 255, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, 256, 128);
    const edgeGrad = ctx.createLinearGradient(0, 64, 256, 64);
    edgeGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    edgeGrad.addColorStop(0.7, 'rgba(255, 255, 255, 0.5)');
    edgeGrad.addColorStop(0.9, 'rgba(255, 255, 255, 1)');
    edgeGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 54, 256, 20);
    cachedBladeTex = new THREE.CanvasTexture(canvas);
    return cachedBladeTex;
}

export class SpinningBlades extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'spinning_blades';
        this.name = 'Spinning Blades';
        this.type = 'orbiting';
        this.activeAttacks = [];
    }

    getMappedStats() {
        const mapped = super.getMappedStats();
        const p = this.owner.stats;
        const s = this.getStats();

        mapped.critDamage += (p.piercing || 0) * 0.1;
        mapped.critChance += Math.max(0, (p.aoeDamage || 1.0) - 1.0) * 0.2;
        mapped.damage *= (p.dotDuration || 1.0);
        mapped.range = (s.radius || 2.5) * (p.range || 1.0);
        mapped.radius = (s.radius || 2.5) * (p.range || 1.0);
        mapped.aoeRadius = (p.aoeRadius || 1.0); // Size multiplier
        mapped.speed = (s.speed || 2.0) * (p.attackSpeed || 1.0);
        mapped.count = (s.count || 1);
        
        return mapped;
    }

    getStats() {
        return {
            damage: 8 + (this.level * 2),
            count: 1 + Math.floor((this.level - 1) / 2),
            speed: 2.0 + (this.level * 0.3),
            radius: 2.5 + (this.level * 0.2),
            color: '#00E5FF'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+Damage, +Speed';
        if (level === 3) return '+1 Blade';
        if (level === 4) return '+Radius';
        if (level === 5) return '+1 Blade, Piercing';
        return 'Stats Increased';
    }

    update(delta, attackManager, enemies) {
        // Purge any attacks that were cleared from the scene (e.g. by AttackManager.clear at wave start)
        this.activeAttacks = this.activeAttacks.filter(a => a.life > 0 && a.mesh.parent);

        const stats = this.getMappedStats();
        const time = performance.now() / 1000;

        if (this.activeAttacks.length < stats.count) {
            const bladeGeo = new THREE.PlaneGeometry(1, 1);
            bladeGeo.rotateX(-Math.PI / 2);
            bladeGeo.translate(0, 0, 0.5);

            const mat = new THREE.MeshBasicMaterial({ 
                map: getBladeTexture(), 
                transparent: true, 
                blending: THREE.AdditiveBlending,
                side: THREE.FrontSide,
                depthWrite: false
            });
            
            const mesh = new THREE.Mesh(bladeGeo, mat);
            // Ensure visual priority for transparent energy effects
            mesh.renderOrder = 5;

            const attack = attackManager.addAttack({
                mesh: mesh,
                position: new THREE.Vector3(),
                rotation: { x: 0, y: 0, z: 0 },
                life: 999999, // Persistent
                damage: stats.damage,
                owner: this.owner,
                piercing: true,
                isPersistent: true,
                hitInterval: 0.4, // Increased from 0.01 to feel more like distinct 'hits' rather than constant tick
                shape: 'obb', // Use OBB for long strip collision
                width: 0.6,   // Base width (thickness)
                length: 1.0,  // Base length (will be scaled)
                manualMeshPositioning: true,
                onUpdate: (att, dt) => {
                    // Manual positioning to keep the blade starting at the player's pivot
                    if (att.mesh && this.owner) {
                        // Lift slightly to avoid z-fighting with ground and ensure visibility
                        att.mesh.position.copy(this.owner.root.position).add(new THREE.Vector3(0, 0.15, 0));
                        if (att.rotation) att.mesh.rotation.y = att.rotation.y;
                    }
                }
            });
            this.activeAttacks.push(attack);
        }

        // Update positions and orientations
        const playerPos = this.owner.root.position;
        this.activeAttacks.forEach((attack, index) => {
            attack.damage = stats.damage; 
            attack.critChance = stats.critChance;
            attack.critDamage = stats.critDamage;

            // Orbit logic
            const angleStep = (Math.PI * 2) / this.activeAttacks.length;
            const angle = time * stats.speed + (index * angleStep);
            
            // Orbiting blades extend from player out to radius
            const bladeLength = stats.radius;
            const bladeWidth = 0.6; // Matches OBB width
            
            // Synchronize visual with mechanical reach.
            // The mesh extends along +Z in its local space.
            attack.mesh.scale.set(bladeWidth, 1, bladeLength);
            
            // Set OBB hit box info (mechanical reach)
            attack.length = bladeLength;
            attack.width = bladeWidth;
            
            // Standard coordinate system alignment: X = sin(angle), Z = cos(angle)
            // for clockwise rotation where 0 is north (+Z).
            const dirX = Math.sin(angle);
            const dirZ = Math.cos(angle);
            
            // The OBB logic in AttackManager expects the position to be the center of the rectangle.
            // Our rectangle extends from player (0) to bladeLength. Its center is at half-length.
            attack.position.set(
                playerPos.x + dirX * (bladeLength * 0.5),
                1.0,
                playerPos.z + dirZ * (bladeLength * 0.5)
            );

            // Set rotation for both visual and collision (OBB)
            attack.rotationY = angle; 
            attack.rotation = { x: 0, y: angle, z: 0 };
        });
    }
}