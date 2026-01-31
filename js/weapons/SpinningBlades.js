import * as THREE from 'three';
import { Weapon } from './Weapon.js';

export class SpinningBlades extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'spinning_blades';
        this.name = 'Spinning Blades';
        this.type = 'orbiting';
        this.activeAttacks = [];

        // Debug visual: red circle showing the effective blade radius
        this._debugRadiusMesh = null;
        this._scene = scene;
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

    _ensureDebugRadius() {
        if (this._debugRadiusMesh) return;
        const geo = new THREE.CircleGeometry(1, 48);
        geo.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({
            color: 0xff0000,
            transparent: true,
            opacity: 0.28,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.y = 0.05;
        mesh.renderOrder = 1000;
        this._scene.add(mesh);
        this._debugRadiusMesh = mesh;
    }

    update(delta, attackManager, enemies) {
        // Purge any attacks that were cleared from the scene (e.g. by AttackManager.clear at wave start)
        this.activeAttacks = this.activeAttacks.filter(a => a.life > 0 && a.mesh && a.mesh.parent);

        const stats = this.getMappedStats();
        const time = performance.now() / 1000;

        // Ensure we have correct number of blades
        if (this.activeAttacks.length < stats.count) {
            // Blade Geometry: A long strip extending from center
            // We use a plane, pivot it so one end is at 0,0
            const bladeGeo = new THREE.PlaneGeometry(1, 1);
            bladeGeo.translate(0.5, 0, 0); // Shift so the origin is at the 'left' edge of the strip
            bladeGeo.rotateX(-Math.PI / 2); // Lay flat on ground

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

            // Add a vertical gradient for the "motion blur" feel
            const motionBlur = ctx.createLinearGradient(0, 0, 0, 128);
            motionBlur.addColorStop(0, 'rgba(255, 255, 255, 0)');   // Top (trail edge)
            motionBlur.addColorStop(0.8, 'rgba(255, 255, 255, 0.1)'); 
            motionBlur.addColorStop(0.95, 'rgba(255, 255, 255, 1)'); // Bottom (leading edge)
            motionBlur.addColorStop(1, 'rgba(255, 255, 255, 0)');

            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, 256, 128);
            
            ctx.globalCompositeOperation = 'destination-in';
            ctx.fillStyle = motionBlur;
            ctx.fillRect(0, 0, 256, 128);

            const texture = new THREE.CanvasTexture(canvas);
            const mat = new THREE.MeshBasicMaterial({ 
                map: texture, 
                transparent: true, 
                blending: THREE.AdditiveBlending,
                side: THREE.DoubleSide,
                depthWrite: false
            });
            
            const mesh = new THREE.Mesh(bladeGeo, mat);

            const attack = attackManager.addAttack({
                mesh: mesh,
                position: new THREE.Vector3(),
                life: 999999, // Persistent
                damage: stats.damage,
                owner: this.owner,
                piercing: true,
                isPersistent: true,
                hitInterval: 0.01, // Instant direct damage: hit as fast as possible
                shape: 'obb', // Use OBB for long strip collision
                width: 0.6,   // Base width (thickness)
                length: 1.0,  // Base length (will be scaled)
                onUpdate: (att, dt) => {
                    // Update visuals if needed (pulsing etc)
                }
            });
            this.activeAttacks.push(attack);
        }

        // Update positions and orientations
        const playerPos = this.owner.root.position;

        // Debug: ensure and update radius visual
        this._ensureDebugRadius();
        const bladeRadius = (stats.range || stats.radius || this.getStats().radius);
        if (this._debugRadiusMesh) {
            this._debugRadiusMesh.position.set(playerPos.x, 0.05, playerPos.z);
            // Circle geometry radius is 1, so scale X/Z to desired radius
            this._debugRadiusMesh.scale.set(bladeRadius, 1, bladeRadius);
        }

        this.activeAttacks.forEach((attack, index) => {
            attack.damage = stats.damage; 
            attack.critChance = stats.critChance;
            attack.critDamage = stats.critDamage;

            // Orbit logic
            const angleStep = (Math.PI * 2) / this.activeAttacks.length;
            const angle = time * stats.speed + (index * angleStep);
            
            // Orbiting blades extend from player out to radius
            const bladeLength = stats.radius;
            const bladeWidth = 0.5; // Fixed width, no longer mapped to stats
            
            // Visual length should match hitbox — reduce the visible strip to half the previous visual length
            const visualLength = bladeLength * 0.5;
            if (attack.mesh) attack.mesh.scale.set(visualLength, 1, bladeWidth);
            
            // Set OBB hit box info (kept as the logical blade length)
            attack.length = bladeLength;
            attack.width = bladeWidth;
            attack.rotationY = -angle; // Map orbit angle to OBB rotation
            
            // Visual rotation matches OBB
            attack.rotation = { x: 0, y: -angle, z: 0 };
            
            // The OBB center is at playerPos + half-length in the current direction,
            // but the visual pivot is at the inner edge therefore visual center sits at quarter-length.
            const dirX = Math.cos(angle);
            const dirZ = Math.sin(angle);
            attack.position.set(
                playerPos.x + dirX * (bladeLength / 2),
                1,
                playerPos.z + dirZ * (bladeLength / 2)
            );
        });
    }
}