import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class SpinningBlades extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'spinning_blades';
        this.name = 'Spinning Blades';
        this.type = 'orbiting';
        this.activeAttacks = [];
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

        // Ensure we have correct number of blades
        if (this.activeAttacks.length < stats.count) {
            // Blade Geometry: A long strip extending from center
            // Pivot is at (0,0,0), geometry extends along +Z
            // Create blade geometry whose back edge sits at the origin and extends only in +Z,
            // so scaling in Z projects the visual forward from the player's pivot.
            const bladeGeo = new THREE.PlaneGeometry(1, 1);
            // Rotate the plane into XZ then translate along its local +Z so the local origin becomes the back edge.
            // Rotating first ensures the subsequent translation moves the geometry along the plane's correct local axis,
            // preventing the visual from being centered on both sides of the player.
            bladeGeo.rotateX(-Math.PI / 2); // Lay flat on XZ plane
            bladeGeo.translate(0, 0, 0.5);  // Shift so local origin sits at the back edge (blade extends +Z)

            // Create a custom texture for the blade with trail/blur
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 128;
            const ctx = canvas.getContext('2d');
            
            // Draw a stylish energy blade with a trailing edge
            const gradient = ctx.createLinearGradient(0, 0, 256, 0);
            gradient.addColorStop(0, 'rgba(0, 229, 255, 0)');    // Center fade
            gradient.addColorStop(0.2, 'rgba(0, 229, 255, 0.4)'); // Mid blade
            gradient.addColorStop(0.9, 'rgba(255, 255, 255, 1)'); // Sharp tip
            gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');   // Very tip fade

            // We'll use multiple draw operations for better reliability across browsers
            ctx.clearRect(0, 0, 256, 128);
            
            // Outer glow
            const glowGrad = ctx.createLinearGradient(0, 64, 256, 64);
            glowGrad.addColorStop(0, 'rgba(0, 229, 255, 0)');
            glowGrad.addColorStop(0.5, 'rgba(0, 229, 255, 0.3)');
            glowGrad.addColorStop(0.9, 'rgba(0, 229, 255, 0.6)');
            glowGrad.addColorStop(1, 'rgba(0, 229, 255, 0)');
            ctx.fillStyle = glowGrad;
            ctx.fillRect(0, 0, 256, 128);
            
            // Sharp leading edge
            const edgeGrad = ctx.createLinearGradient(0, 64, 256, 64);
            edgeGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
            edgeGrad.addColorStop(0.7, 'rgba(255, 255, 255, 0.5)');
            edgeGrad.addColorStop(0.9, 'rgba(255, 255, 255, 1)');
            edgeGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = edgeGrad;
            ctx.fillRect(0, 54, 256, 20);

            const texture = new THREE.CanvasTexture(canvas);
            texture.needsUpdate = true;

            // Use single-sided material so the blade is visually present only on the forward face,
            // preventing the appearance of a symmetric "both-sides" blade.
            const mat = new THREE.MeshBasicMaterial({ 
                map: texture, 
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