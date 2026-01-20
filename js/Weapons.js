import * as THREE from 'three';

// Base Weapon Class
export class Weapon {
    constructor(owner, scene) {
        this.owner = owner;
        this.scene = scene;
        this.level = 1;
        this.cooldownTimer = 0;
        this.id = 'base_weapon';
        this.name = 'Weapon';
        this.type = 'base'; // projectile, melee, orbital, area
        this.description = '';
    }

    getStats() {
        return {
            damage: 10,
            cooldown: 1.0,
            range: 10,
            speed: 10,
            color: '#ffffff'
        };
    }

    upgrade() {
        this.level++;
        return this.getLevelDescription(this.level);
    }

    getLevelDescription(level) { return `Level ${level}`; }

    update(delta, attackManager, enemies) {
        this.cooldownTimer -= delta;
        
        // Calculate effective cooldown based on player stats
        const baseStats = this.getStats();
        // Player attack speed acts as a multiplier (higher is faster)
        // Cooldown = Base / (PlayerMultiplier)
        const effectiveCooldown = baseStats.cooldown / (this.owner.stats.attackSpeed || 1);
        
        if (this.cooldownTimer <= 0) {
            // Find target if needed
            let target = null;
            if (this.needsTarget()) {
                target = this.findTarget(enemies);
                if (!target) return; // Wait for target
            }

            this.fire(attackManager, target, baseStats);
            this.cooldownTimer = effectiveCooldown;
        }
    }

    needsTarget() { return false; }

    findTarget(enemies) {
        let nearest = null;
        let minDist = Infinity;
        const range = this.getStats().range;
        
        enemies.forEach(enemy => {
            if (enemy.state !== 'ACTIVE') return;
            const d = this.owner.root.position.distanceTo(enemy.root.position);
            if (d < range && d < minDist) {
                minDist = d;
                nearest = enemy;
            }
        });
        return nearest;
    }

    fire(attackManager, target, stats) { console.warn('Fire not implemented'); }
}

// --- Specific Weapons ---

export class MeleePummel extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'melee_pummel';
        this.name = 'Melee Pummel';
        this.type = 'melee';
    }

    getStats() {
        const stats = {
            damage: 25 + (this.level - 1) * 10,
            cooldown: Math.max(0.2, 1.0 - (this.level * 0.1)),
            range: 2.5,
            radius: 1.5,
            color: '#ffaa00'
        };
        return stats;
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
        // Create a short-lived hitbox in front of player
        const offset = new THREE.Vector3(0, 1, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.owner.root.rotation.y);
        const pos = this.owner.root.position.clone().add(offset);
        
        // Visuals
        const geo = new THREE.BoxGeometry(1, 1, 1);
        const mat = new THREE.MeshStandardMaterial({ color: stats.color, transparent: true, opacity: 0.5 });
        const mesh = new THREE.Mesh(geo, mat);
        
        attackManager.addAttack({
            mesh: mesh,
            position: pos,
            life: 0.2, // Very short life
            damage: stats.damage,
            owner: this.owner,
            piercing: true, // Hits everything in the swing
            isPersistent: false,
            radius: stats.radius
        });
    }
}

export class Fireball extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'fireball';
        this.name = 'Fireball';
        this.type = 'projectile';
    }

    getStats() {
        return {
            damage: 15 + (this.level * 5),
            cooldown: Math.max(0.3, 1.5 - (this.level * 0.1)),
            range: 15,
            speed: 15,
            count: this.level >= 3 ? 2 : 1,
            explode: this.level >= 4,
            color: '#ff4400'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+5 Damage';
        if (level === 3) return 'Double Shot';
        if (level === 4) return 'Explosive Impact';
        if (level === 5) return 'Rapid Fire';
        return 'Stats Increased';
    }

    needsTarget() { return true; }

    fire(attackManager, target, stats) {
        const count = stats.count;
        const dirToTarget = new THREE.Vector3().subVectors(target.root.position, this.owner.root.position).normalize();

        for (let i = 0; i < count; i++) {
            const geo = new THREE.SphereGeometry(0.3, 8, 8);
            const mat = new THREE.MeshStandardMaterial({ color: stats.color, emissive: '#ff2200' });
            const mesh = new THREE.Mesh(geo, mat);

            // Spread logic
            const angleOffset = count > 1 ? (i - 0.5) * 0.3 : 0;
            const dir = dirToTarget.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angleOffset);

            const velocity = dir.multiplyScalar(stats.speed);

            attackManager.addAttack({
                mesh: mesh,
                position: this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)),
                velocity: velocity,
                life: 2.0,
                damage: stats.damage,
                owner: this.owner,
                piercing: false,
                explode: stats.explode,
                radius: 0.5
            });
        }
    }
}

export class SpinningBlades extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'spinning_blades';
        this.name = 'Spinning Blades';
        this.type = 'orbital';
        this.activeAttacks = [];
    }

    getStats() {
        return {
            damage: 10 + (this.level * 3),
            count: 1 + Math.floor((this.level - 1) / 2),
            speed: 2.0 + (this.level * 0.5),
            radius: 2.0 + (this.level * 0.2),
            color: '#cccccc'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+Damage, +Speed';
        if (level === 3) return '+1 Blade';
        if (level === 4) return '+Range';
        if (level === 5) return '+1 Blade, Piercing';
        return 'Stats Increased';
    }

    // Orbitals handle their own existence in update
    update(delta, attackManager, enemies) {
        const stats = this.getStats();
        const time = performance.now() / 1000;

        // Ensure we have correct number of blades
        if (this.activeAttacks.length < stats.count) {
            const geo = new THREE.BoxGeometry(0.5, 0.1, 0.5);
            const mat = new THREE.MeshStandardMaterial({ color: stats.color, metalness: 0.8, roughness: 0.2 });
            const mesh = new THREE.Mesh(geo, mat);

            const attack = attackManager.addAttack({
                mesh: mesh,
                position: new THREE.Vector3(),
                life: 999999, // Persistent
                damage: stats.damage,
                owner: this.owner,
                piercing: true,
                isPersistent: true,
                hitInterval: 0.5,
                radius: 0.8,
                onUpdate: (att, dt) => {
                    // Update managed by weapon class, but we need this to prevent auto-move
                }
            });
            this.activeAttacks.push(attack);
        }

        // Update positions
        this.activeAttacks.forEach((attack, index) => {
            attack.damage = stats.damage; // Update real-time stats
            
            const angleStep = (Math.PI * 2) / this.activeAttacks.length;
            const angle = time * stats.speed + (index * angleStep);
            
            const x = Math.cos(angle) * stats.radius;
            const z = Math.sin(angle) * stats.radius;
            
            attack.position.copy(this.owner.root.position).add(new THREE.Vector3(x, 1, z));
            attack.rotation = { x: 0, y: -angle, z: 0 }; // Face outward
        });
    }
}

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
            color: '#00ffff'
        };
    }

    getLevelDescription(level) {
        return level % 2 === 0 ? '+Damage, -Cooldown' : '+Radius';
    }

    update(delta, attackManager, enemies) {
        super.update(delta, attackManager, enemies);
    }

    fire(attackManager, target, stats) {
        // Visual ripple
        const geo = new THREE.RingGeometry(0.1, stats.radius, 32);
        geo.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({ 
            color: stats.color, 
            transparent: true, 
            opacity: 0.8,
            side: THREE.DoubleSide
        });
        const mesh = new THREE.Mesh(geo, mat);
        
        // Logical attack
        attackManager.addAttack({
            mesh: mesh,
            position: this.owner.root.position.clone().add(new THREE.Vector3(0, 0.1, 0)), // Ground level
            life: 0.3,
            damage: stats.damage,
            owner: this.owner,
            piercing: true,
            isPersistent: false, // Hits once per activation
            radius: stats.radius,
            onUpdate: (att, dt) => {
                // Fade out
                att.mesh.material.opacity -= dt * 3;
                att.mesh.scale.multiplyScalar(1.0 + dt * 2);
                att.position.copy(this.owner.root.position).add(new THREE.Vector3(0, 0.1, 0));
            }
        });
    }
}

export class IceShard extends Weapon {
    constructor(owner, scene) {
        super(owner, scene);
        this.id = 'ice_shard';
        this.name = 'Ice Shard';
        this.type = 'projectile';
    }

    getStats() {
        return {
            damage: 12 + (this.level * 4),
            cooldown: Math.max(0.2, 0.8 - (this.level * 0.05)),
            range: 12,
            speed: 12,
            pierce: this.level >= 4,
            count: this.level >= 3 ? 2 : 1,
            color: '#aaffff'
        };
    }

    getLevelDescription(level) {
        if (level === 2) return '+Damage';
        if (level === 3) return 'Double Shard';
        if (level === 4) return 'Piercing';
        if (level === 5) return 'Shatter (Bonus Dmg)';
        return 'Stats Increased';
    }

    needsTarget() { return true; }

    fire(attackManager, target, stats) {
        const count = stats.count;
        const dirToTarget = new THREE.Vector3().subVectors(target.root.position, this.owner.root.position).normalize();

        for (let i = 0; i < count; i++) {
            const geo = new THREE.ConeGeometry(0.1, 0.5, 8);
            geo.rotateX(Math.PI / 2);
            const mat = new THREE.MeshStandardMaterial({ color: stats.color, emissive: '#004488' });
            const mesh = new THREE.Mesh(geo, mat);

            const angleOffset = count > 1 ? (i - 0.5) * 0.2 : 0;
            const dir = dirToTarget.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angleOffset);
            const velocity = dir.multiplyScalar(stats.speed);

            attackManager.addAttack({
                mesh: mesh,
                position: this.owner.root.position.clone().add(new THREE.Vector3(0, 1, 0)),
                velocity: velocity,
                life: 1.5,
                damage: stats.damage,
                owner: this.owner,
                piercing: stats.pierce,
                radius: 0.3,
                rotation: {
                    x: 0,
                    y: Math.atan2(dir.x, dir.z),
                    z: 0
                }
            });
        }
    }
}