import * as THREE from 'three';
import { Weapon } from './Weapon.js';

/**
 * SpinningBlades - Now implemented as long 2D blade planes that extend from the player
 * outward to "radius" (renamed "blade length" in the HUD). Each blade is a flat PlaneGeometry
 * whose pivot sits at the player; the visible mesh is centered halfway along its length so it
 * visually reaches from the player to the end. A canvas texture with an alpha gradient and a
 * subtle moving offset creates a trailing/blur effect. The blades remain persistent and rotate
 * around the player; damage and intervals are mapped through Weapon.getMappedStats.
 */
export class SpinningBlades extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'spinning_blades';
        this.name = 'Spinning Blades';
        this.type = 'orbiting';
        this.activeAttacks = [];
        this._bladeCache = []; // cache materials/textures for disposal
    }

    getStats() {
        return {
            damage: 8 + (this.level * 2),
            count: 1 + Math.floor((this.level - 1) / 2),
            speed: 2.0 + (this.level * 0.3),
            radius: 2.5 + (this.level * 0.2), // treated as blade length
            hitInterval: 0.25,
            color: '#00E5FF',
            bladeWidth: 0.5
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+Damage, +Speed';
        if (level === 3) return '+1 Blade';
        if (level === 4) return '+Blade Length';
        if (level === 5) return '+1 Blade, Piercing';
        return 'Stats Increased';
    }

    disposeCaches() {
        this._bladeCache.forEach(c => {
            try {
                if (c.texture) c.texture.dispose();
                if (c.material) c.material.dispose();
            } catch (e) {}
        });
        this._bladeCache = [];
    }

    createBladeMaterial(color) {
        // Create a canvas texture with alpha gradient along length to simulate blur/trail.
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');

        // Clear
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Gradient along the Y axis (length). Bright at leading edge (near player), fade to transparent.
        const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        // Leading edge: bright highlight
        grad.addColorStop(0.0, 'rgba(255,255,255,0.95)');
        grad.addColorStop(0.06, `rgba(255,255,255,0.6)`);
        // Blade body tint
        grad.addColorStop(0.12, this._tint(color, 0.95));
        grad.addColorStop(0.35, this._tint(color, 0.65));
        // Trail fade
        grad.addColorStop(0.6, this._tint(color, 0.25));
        grad.addColorStop(1.0, 'rgba(0,0,0,0.0)');

        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Add subtle streak lines to enhance motion feeling
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 8; i++) {
            const x = 8 + Math.random() * (canvas.width - 16);
            ctx.beginPath();
            ctx.moveTo(x, 8 + Math.random() * 40);
            ctx.lineTo(x - 6 + Math.random() * 12, canvas.height - 8);
            ctx.stroke();
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.ClampToEdgeWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(1, 1);

        const mat = new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            color: new THREE.Color(0xffffff)
        });

        // store for disposal
        this._bladeCache.push({ texture, material: mat });
        return { texture, material: mat };
    }

    _tint(hex, alpha = 1.0) {
        // return rgba string from hex like '#00E5FF'
        const c = new THREE.Color(hex);
        const r = Math.floor(c.r * 255);
        const g = Math.floor(c.g * 255);
        const b = Math.floor(c.b * 255);
        return `rgba(${r},${g},${b},${alpha})`;
    }

    update(delta, attackManager, enemies) {
        // Clean up any attacks removed from scene
        this.activeAttacks = this.activeAttacks.filter(a => a && a.life > 0 && a.mesh && a.mesh.parent);

        const stats = this.getMappedStats();
        const time = performance.now() / 1000;

        // Ensure correct number of blades exist
        while (this.activeAttacks.length < stats.count) {
            // Create a blade plane that is centered at half-length so its near edge aligns with player
            const bladeLength = stats.radius; // now treated as blade length
            const bladeWidth = this.getStats().bladeWidth;

            const geo = new THREE.PlaneGeometry(bladeLength, bladeWidth, 1, 1);
            // Plane is created centered; we want pivot at near end, so we translate geometry
            // such that its center sits at half-length from near edge: translate geometry by -bladeLength/2 in local Y,
            // but since plane geometry is in X,Y with rotation, we will position and rotate later.
            // To keep math simple, we'll keep geometry centered and shift mesh position when adding to scene.

            // Material with motion-ready texture
            const { texture, material } = this.createBladeMaterial(this.getStats().color);

            const mesh = new THREE.Mesh(geo, material);
            mesh.frustumCulled = false;
            mesh.renderOrder = 10;

            // Attack entry
            const attack = attackManager.addAttack({
                mesh: mesh,
                position: this.owner.root.position.clone().add(new THREE.Vector3(0, 0.5, 0)),
                life: 999999,
                damage: stats.damage,
                owner: this.owner,
                piercing: true,
                isPersistent: true,
                hitInterval: stats.hitInterval,
                radius: bladeWidth * 0.6,
                onUpdate: (att, dt) => {
                    // Animated motion handled in this weapon update loop
                }
            });

            // Store extra metadata to help positioning: bladeLength and local pivot offset
            attack._bladeMeta = {
                length: bladeLength,
                width: bladeWidth,
                tex: texture,
                mat: material,
                // hold a small phase so each blade texture offset is slightly different
                phase: Math.random() * 10
            };

            this.activeAttacks.push(attack);
        }

        // Update each blade's transform and visual animation
        this.activeAttacks.forEach((attack, index) => {
            // Map latest stats into the persistent attack
            attack.damage = stats.damage;
            attack.hitInterval = stats.hitInterval;
            attack.critChance = stats.critChance;
            attack.critDamage = stats.critDamage;

            const bladeMeta = attack._bladeMeta;
            const bladeLen = bladeMeta.length;
            const bladeW = bladeMeta.width;

            // Compute angular placement around the player
            const total = Math.max(1, this.activeAttacks.length);
            const angleStep = (Math.PI * 2) / total;
            const baseAngle = time * stats.speed;
            const angle = baseAngle + index * angleStep;

            // Position: blade should extend from player toward angle.
            // We'll position the mesh's center at half the length along the direction and rotate it to face outward.
            const dirX = Math.cos(angle);
            const dirZ = Math.sin(angle);
            const centerOffset = new THREE.Vector3(dirX * (bladeLen * 0.5), 0.5, dirZ * (bladeLen * 0.5));

            const worldCenter = this.owner.root.position.clone().add(centerOffset);
            attack.position.copy(worldCenter);

            // Orientation: plane geometry default faces +Z; rotate so its long axis aligns with direction.
            // We want plane lying flat on ground; rotateX(-PI/2), then rotateY so long axis points outward.
            attack.mesh.rotation.set(-Math.PI / 2, -angle + Math.PI / 2, 0);

            // Make the mesh scale reflect any aoeSize or player modifiers
            const sizeScale = stats.aoeRadius || 1.0;
            attack.mesh.scale.set(1 * sizeScale, 1 * sizeScale, 1);

            // Animate texture offset to create trailing blur (move texture down the blade)
            try {
                const t = bladeMeta.tex;
                bladeMeta.phase += delta * 1.8;
                if (t) {
                    t.offset.y = (bladeMeta.phase % 1.0);
                    // Slight repeat so the trail animates smoothly
                    t.repeat.set(1, 1.2);
                    t.needsUpdate = true;
                }
            } catch (e) {}

            // Keep attack.position in the attack object so AttackManager sees it
            attack.mesh.position.copy(attack.position);

            // Update hit area to be a thin rectangle: treat as circle with radius proportional to blade width
            attack.radius = Math.max(0.2, bladeW * 0.6) * (stats.aoeRadius || 1.0);
        });
    }

    // Clean up when weapon replaced/destroyed
    dispose() {
        this.disposeCaches();
        this.activeAttacks.forEach(a => {
            try {
                if (a.mesh && a.mesh.parent) a.mesh.parent.remove(a.mesh);
                if (a.mesh && a.mesh.geometry) a.mesh.geometry.dispose();
                if (a._bladeMeta && a._bladeMeta.mat) a._bladeMeta.mat.dispose();
            } catch (e) {}
        });
        this.activeAttacks = [];
    }
}