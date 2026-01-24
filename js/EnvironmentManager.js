import * as THREE from 'three';

/**
 * EnvironmentManager
 * Procedurally generates and manages environmental features (pillars, obstacles, etc.)
 * Features are distributed spatially using a grid-based system with jitter for variety.
 * Supports collision detection, shadow casting, and view frustum culling.
 */
export class EnvironmentManager {
    constructor(scene, shadowManager) {
        this.scene = scene;
        this.shadowManager = shadowManager;
        this.pillars = [];
        this.pillarMeshes = [];
        
        // Spatial grid for efficient collision queries
        this.gridSize = 10;
        this.spatialGrid = new Map();
        
        // Material cache for performance
        this.pillarMaterial = new THREE.MeshStandardMaterial({
            color: '#2a2a2a',
            roughness: 0.8,
            metalness: 0.2
        });
    }

    /**
     * Generate pillars for a new wave
     * Creates a procedural distribution of pillars within the playable area
     */
    generate(seed = Math.random()) {
        this.clear();
        
        // Seeded random for reproducibility within a wave
        let rng = this.seededRandom(seed);
        
        // Generate pillars in a grid with Poisson-like spacing
        const worldSize = 100; // Generate in a 100x100 area
        const minSpacing = 8; // Minimum distance between pillars
        const maxPillars = 50;
        
        const candidates = [];
        
        // Grid-based generation with jitter
        const gridStep = minSpacing;
        for (let x = -worldSize / 2; x < worldSize / 2; x += gridStep) {
            for (let z = -worldSize / 2; z < worldSize / 2; z += gridStep) {
                // Skip center area (spawn zone)
                const distFromCenter = Math.sqrt(x * x + z * z);
                if (distFromCenter < 15) continue;
                
                // Random chance to place pillar (creates sparsity)
                if (rng() > 0.15) continue;
                
                // Add jitter to position
                const jitterX = (rng() - 0.5) * gridStep * 0.8;
                const jitterZ = (rng() - 0.5) * gridStep * 0.8;
                
                const pos = {
                    x: x + jitterX,
                    z: z + jitterZ
                };
                
                // Random dimensions
                const width = 0.5 + rng() * 1.5; // 0.5 to 2.0
                const depth = 0.5 + rng() * 1.5;
                const height = 3 + rng() * 8; // 3 to 11 units tall
                
                candidates.push({ pos, width, depth, height });
                
                if (candidates.length >= maxPillars) break;
            }
            if (candidates.length >= maxPillars) break;
        }
        
        // Create pillar objects
        candidates.forEach(c => this.createPillar(c.pos.x, c.pos.z, c.width, c.depth, c.height));
    }
    
    /**
     * Simple seeded random number generator
     */
    seededRandom(seed) {
        let s = seed;
        return () => {
            s = Math.sin(s) * 10000;
            return s - Math.floor(s);
        };
    }
    
    /**
     * Create a single pillar
     */
    createPillar(x, z, width, depth, height) {
        const geometry = new THREE.BoxGeometry(width, height, depth);
        const mesh = new THREE.Mesh(geometry, this.pillarMaterial);
        mesh.position.set(x, height / 2, z);
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        mesh.frustumCulled = true; // Enable frustum culling for performance
        
        this.scene.add(mesh);
        this.pillarMeshes.push(mesh);
        
        const pillar = {
            x: x,
            z: z,
            width: width,
            depth: depth,
            height: height,
            mesh: mesh,
            shadowId: null
        };
        
        // Register shadow
        if (this.shadowManager) {
            pillar.shadowId = this.shadowManager.addShadowCaster({ pillar });
        }
        
        this.pillars.push(pillar);
        
        // Add to spatial grid
        this.addToGrid(pillar);
        
        return pillar;
    }
    
    /**
     * Add pillar to spatial grid for fast collision queries
     */
    addToGrid(pillar) {
        const gx = Math.floor(pillar.x / this.gridSize);
        const gz = Math.floor(pillar.z / this.gridSize);
        const key = `${gx},${gz}`;
        
        if (!this.spatialGrid.has(key)) {
            this.spatialGrid.set(key, []);
        }
        this.spatialGrid.get(key).push(pillar);
    }
    
    /**
     * Get nearby pillars for collision testing
     */
    getNearbyPillars(x, z, radius = 5) {
        const nearby = [];
        const gxMin = Math.floor((x - radius) / this.gridSize);
        const gxMax = Math.floor((x + radius) / this.gridSize);
        const gzMin = Math.floor((z - radius) / this.gridSize);
        const gzMax = Math.floor((z + radius) / this.gridSize);
        
        for (let gx = gxMin; gx <= gxMax; gx++) {
            for (let gz = gzMin; gz <= gzMax; gz++) {
                const key = `${gx},${gz}`;
                const cell = this.spatialGrid.get(key);
                if (cell) {
                    nearby.push(...cell);
                }
            }
        }
        
        return nearby;
    }
    
    /**
     * Test if a position collides with any pillar
     * Returns collision info or null
     */
    checkCollision(x, z, radius = 0.6) {
        const nearby = this.getNearbyPillars(x, z);
        
        for (const pillar of nearby) {
            // AABB collision test
            const halfWidth = pillar.width / 2 + radius;
            const halfDepth = pillar.depth / 2 + radius;
            
            const dx = Math.abs(x - pillar.x);
            const dz = Math.abs(z - pillar.z);
            
            if (dx < halfWidth && dz < halfDepth) {
                // Collision detected - calculate push-out vector
                const overlapX = halfWidth - dx;
                const overlapZ = halfDepth - dz;
                
                let pushX = 0, pushZ = 0;
                if (overlapX < overlapZ) {
                    pushX = (x > pillar.x ? overlapX : -overlapX);
                } else {
                    pushZ = (z > pillar.z ? overlapZ : -overlapZ);
                }
                
                return {
                    pillar: pillar,
                    pushX: pushX,
                    pushZ: pushZ
                };
            }
        }
        
        return null;
    }
    
    /**
     * Check if a projectile hits a pillar
     */
    checkProjectileCollision(position, radius = 0.3) {
        const nearby = this.getNearbyPillars(position.x, position.z);
        
        for (const pillar of nearby) {
            const halfWidth = pillar.width / 2 + radius;
            const halfDepth = pillar.depth / 2 + radius;
            
            const dx = Math.abs(position.x - pillar.x);
            const dz = Math.abs(position.z - pillar.z);
            
            // Infinite height collision (Doom-style)
            if (dx < halfWidth && dz < halfDepth) {
                return pillar;
            }
        }
        
        return null;
    }
    
    /**
     * Update pillar shadows based on player position
     */
    update(playerPos) {
        if (!this.shadowManager) return;
        
        this.pillars.forEach(pillar => {
            if (pillar.shadowId !== null) {
                // Calculate vector from player to pillar
                const dx = pillar.x - playerPos.x;
                const dz = pillar.z - playerPos.z;
                const dist = Math.sqrt(dx*dx + dz*dz);
                const angleToLight = Math.atan2(dx, dz);
                const angleAway = angleToLight + Math.PI;
                
                // --- Projected Width Calculation ---
                // Pillar is axis-aligned (Rot=0). Width is X-size, Depth is Z-size.
                // If angleToLight is 0 (Light at +Z), we look at Front Face (Width). Cos(0)=1.
                // If angleToLight is 90 (Light at +X), we look at Side Face (Depth). Sin(90)=1.
                // Apparent Width = Width * |cos(a)| + Depth * |sin(a)|
                const apparentWidth = pillar.width * Math.abs(Math.cos(angleToLight)) + 
                                      pillar.depth * Math.abs(Math.sin(angleToLight));
                
                // --- Shadow Length Calculation ---
                // Shadow Length scales with distance from light
                const lightHeight = 12.0; // Virtual light height
                // Simple perspective projection scaling
                const shadowLength = pillar.height * (dist / lightHeight);
                
                this.shadowManager.updateShadow(
                    pillar.shadowId,
                    new THREE.Vector3(pillar.x, 0, pillar.z),
                    angleAway,
                    apparentWidth,
                    Math.max(1.0, shadowLength), // Minimum length to prevent popping
                    true
                );
            }
        });
    }
    
    /**
     * Clear all pillars
     */
    clear() {
        this.pillarMeshes.forEach(mesh => {
            this.scene.remove(mesh);
        });
        
        this.pillars.forEach(pillar => {
            if (pillar.shadowId !== null && this.shadowManager) {
                this.shadowManager.removeShadowCaster(pillar.shadowId);
            }
        });
        
        this.pillars = [];
        this.pillarMeshes = [];
        this.spatialGrid.clear();
    }
    
    /**
     * Dispose of all resources
     */
    dispose() {
        this.clear();
        if (this.pillarMaterial) {
            this.pillarMaterial.dispose();
        }
    }
}