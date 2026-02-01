import * as THREE from 'three';

/**
 * FXManager - High-performance instanced rendering for projectiles and particles
 * Uses a single draw call per FX type instead of one per effect.
 *
 * NOTE: Added debug hooks and safer attribute updates so we can trace why billboards/particles
 * might not be visible. Call .debug.enable() in the console to show the overlay.
 */
export class FXManager {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        
        // Billboard sprites (projectiles, explosions)
        this.billboards = this.createBillboardPool(300);
        
        // Ground decals (impacts, AOE circles)
        this.decals = this.createDecalPool(200);
        
        // Simple particles (blood, debris)
        this.particles = this.createParticlePool(400);
        
        this.activeBillboards = [];
        this.activeDecals = [];
        this.activeParticles = [];

        // Reusable objects to minimize GC
        this._matrix = new THREE.Matrix4();
        this._quaternion = new THREE.Quaternion();
        this._position = new THREE.Vector3();
        this._scale = new THREE.Vector3();

        // Basic debugging utilities
        this.debug = {
            enabled: false,
            overlay: null,
            enable: () => { this.debug.enabled = true; this._ensureDebugOverlay(); },
            disable: () => { this.debug.enabled = false; this._removeDebugOverlay(); }
        };

        // Log creation to help trace initialization issues
        console.log('[FXManager] initialized', {
            billboards: this.billboards.maxCount,
            decals: this.decals.maxCount,
            particles: this.particles.maxCount
        });
    }

    _ensureDebugOverlay() {
        if (!this.debug.overlay) {
            const o = document.createElement('div');
            o.style.cssText = 'position:fixed; right:10px; top:10px; z-index:10000; background:rgba(0,0,0,0.6); color:#fff; padding:8px 10px; font-family:monospace; font-size:12px; border-radius:6px;';
            document.body.appendChild(o);
            this.debug.overlay = o;
        }
    }

    _removeDebugOverlay() {
        if (this.debug.overlay && this.debug.overlay.parentNode) {
            this.debug.overlay.parentNode.removeChild(this.debug.overlay);
            this.debug.overlay = null;
        }
    }

    _updateDebugOverlay() {
        if (!this.debug.enabled || !this.debug.overlay) return;
        const usedBB = this.activeBillboards.length;
        const freeBB = this.billboards.maxCount - (this.billboards.mesh.count || 0) + this.billboards.free.length;
        const usedP = this.activeParticles.length;
        const freeP = this.particles.maxCount - (this.particles.mesh.count || 0) + this.particles.free.length;

        this.debug.overlay.innerHTML = `
            <div><strong>FXManager</strong></div>
            <div>Billboards: active=${usedBB} poolCount=${this.billboards.mesh.count}/${this.billboards.maxCount} free=${this.billboards.free.length}</div>
            <div>Particles: active=${usedP} poolCount=${this.particles.mesh.count}/${this.particles.maxCount} free=${this.particles.free.length}</div>
            <div>Decals: poolCount=${this.decals.mesh.count}/${this.decals.maxCount} free=${this.decals.free.length}</div>
        `;
    }

    createBillboardPool(maxCount) {
        const geometry = new THREE.PlaneGeometry(1, 1);
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        
        // Draw different sprite types into atlas (4x4 grid = 16 sprite types)
        const spriteSize = 128;
        const sprites = [
            { name: 'fireball', draw: (ctx, x, y) => {
                const gradient = ctx.createRadialGradient(x + 64, y + 64, 0, x + 64, y + 64, 64);
                gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
                gradient.addColorStop(0.3, 'rgba(255, 200, 0, 1)');
                gradient.addColorStop(0.7, 'rgba(0, 229, 255, 0.8)');
                gradient.addColorStop(1, 'rgba(0, 229, 255, 0)');
                ctx.fillStyle = gradient;
                ctx.fillRect(x, y, spriteSize, spriteSize);
            }},
            { name: 'ice', draw: (ctx, x, y) => {
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.moveTo(x + 64, y);
                ctx.lineTo(x + 32, y + 128);
                ctx.lineTo(x + 96, y + 128);
                ctx.closePath();
                ctx.fill();
                const gradient = ctx.createLinearGradient(x, y, x, y + 128);
                gradient.addColorStop(0, 'rgba(179, 230, 255, 1)');
                gradient.addColorStop(0.5, 'rgba(51, 255, 0, 0.8)');
                gradient.addColorStop(1, 'rgba(51, 255, 0, 0.3)');
                ctx.fillStyle = gradient;
                ctx.globalCompositeOperation = 'multiply';
                ctx.fillRect(x, y, spriteSize, spriteSize);
                ctx.globalCompositeOperation = 'source-over';
            }},
            { name: 'soul', draw: (ctx, x, y) => {
                const gradient = ctx.createRadialGradient(x + 64, y + 64, 0, x + 64, y + 64, 64);
                gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
                gradient.addColorStop(0.4, 'rgba(255, 0, 255, 1)');
                gradient.addColorStop(0.8, 'rgba(153, 102, 255, 0.6)');
                gradient.addColorStop(1, 'rgba(153, 102, 255, 0)');
                ctx.fillStyle = gradient;
                ctx.fillRect(x, y, spriteSize, spriteSize);
            }},
            { name: 'spark', draw: (ctx, x, y) => {
                const gradient = ctx.createRadialGradient(x + 64, y + 64, 0, x + 64, y + 64, 64);
                gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
                gradient.addColorStop(0.5, 'rgba(255, 242, 0, 0.8)');
                gradient.addColorStop(1, 'rgba(255, 242, 0, 0)');
                ctx.fillStyle = gradient;
                ctx.fillRect(x, y, spriteSize, spriteSize);
            }}
        ];
        
        sprites.forEach((sprite, i) => {
            const col = i % 4;
            const row = Math.floor(i / 4);
            sprite.draw(ctx, col * spriteSize, row * spriteSize);
            // compute UV offset consistent with CanvasTexture orientation
            // canvas origin is top-left; three expects v=0 bottom, so invert row
            sprite.uvOffset = new THREE.Vector2(col * 0.25, (3 - row) * 0.25);
        });
        
        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;
        
        const material = new THREE.ShaderMaterial({
            uniforms: {
                map: { value: texture }
            },
            vertexShader: `
                attribute mat4 instanceMatrix;
                attribute vec2 uvOffset;
                attribute vec4 customColor;
                attribute float opacity;

                varying vec2 vUv;
                varying vec4 vColor;
                varying float vOpacity;
                
                void main() {
                    vUv = uv * 0.25 + uvOffset;
                    vColor = customColor;
                    vOpacity = opacity;
                    
                    // Extract local scale from the instance matrix
                    vec3 scale;
                    scale.x = length(instanceMatrix[0].xyz);
                    scale.y = length(instanceMatrix[1].xyz);
                    scale.z = length(instanceMatrix[2].xyz);
                    
                    // Compute world position then transform to view space for billboarding
                    vec4 worldPosition = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
                    vec4 mvPosition = viewMatrix * worldPosition;
                    
                    // Apply billboard expansion in view space
                    mvPosition.xyz += position * scale;
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                uniform sampler2D map;
                varying vec2 vUv;
                varying vec4 vColor;
                varying float vOpacity;
                
                void main() {
                    vec4 texColor = texture2D(map, vUv);
                    if (texColor.a < 0.02) discard;
                    gl_FragColor = texColor * vColor * vOpacity;
                }
            `,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        
        const mesh = new THREE.InstancedMesh(geometry, material, maxCount);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        
        // Custom attributes: ensure they exist and initialized to sensible defaults
        const uvOffsets = new Float32Array(maxCount * 2);
        const colors = new Float32Array(maxCount * 4);
        const opacities = new Float32Array(maxCount);
        for (let i = 0; i < maxCount; i++) {
            uvOffsets[i * 2 + 0] = 0;
            uvOffsets[i * 2 + 1] = 0;
            colors[i * 4 + 0] = 1;
            colors[i * 4 + 1] = 1;
            colors[i * 4 + 2] = 1;
            colors[i * 4 + 3] = 1;
            opacities[i] = 0;
        }
        
        mesh.geometry.setAttribute('uvOffset', new THREE.InstancedBufferAttribute(uvOffsets, 2));
        mesh.geometry.setAttribute('customColor', new THREE.InstancedBufferAttribute(colors, 4));
        mesh.geometry.setAttribute('opacity', new THREE.InstancedBufferAttribute(opacities, 1));
        
        mesh.count = 0;
        mesh.frustumCulled = false;
        this.scene.add(mesh);
        
        return { mesh, sprites, maxCount, free: [] };
    }

    createDecalPool(maxCount) {
        const geometry = new THREE.CircleGeometry(1, 32);
        geometry.rotateX(-Math.PI / 2);
        
        const material = new THREE.MeshBasicMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        
        const mesh = new THREE.InstancedMesh(geometry, material, maxCount);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        
        const colors = new Float32Array(maxCount * 4);
        const opacities = new Float32Array(maxCount);
        for (let i = 0; i < maxCount; i++) {
            colors[i*4+0]=1; colors[i*4+1]=1; colors[i*4+2]=1; colors[i*4+3]=1;
            opacities[i]=0;
        }
        
        mesh.geometry.setAttribute('customColor', new THREE.InstancedBufferAttribute(colors, 4));
        mesh.geometry.setAttribute('opacity', new THREE.InstancedBufferAttribute(opacities, 1));
        
        mesh.count = 0;
        mesh.frustumCulled = false;
        this.scene.add(mesh);
        
        return { mesh, maxCount, free: [] };
    }

    createParticlePool(maxCount) {
        const geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
        
        const material = new THREE.MeshStandardMaterial({
            transparent: true,
            depthWrite: false
        });
        
        const mesh = new THREE.InstancedMesh(geometry, material, maxCount);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        
        const colors = new Float32Array(maxCount * 3);
        const emissives = new Float32Array(maxCount * 3);
        const opacities = new Float32Array(maxCount);
        for (let i = 0; i < maxCount; i++) {
            colors[i*3+0]=1; colors[i*3+1]=1; colors[i*3+2]=1;
            emissives[i*3+0]=0; emissives[i*3+1]=0; emissives[i*3+2]=0;
            opacities[i]=0;
        }
        
        mesh.geometry.setAttribute('color', new THREE.InstancedBufferAttribute(colors, 3));
        mesh.geometry.setAttribute('emissive', new THREE.InstancedBufferAttribute(emissives, 3));
        mesh.geometry.setAttribute('opacity', new THREE.InstancedBufferAttribute(opacities, 1));
        
        mesh.count = 0;
        this.scene.add(mesh);
        
        return { mesh, maxCount, free: [] };
    }

    spawnBillboard(config) {
        const pool = this.billboards;
        
        let index;
        if (pool.free.length > 0) {
            index = pool.free.pop();
        } else if (pool.mesh.count < pool.maxCount) {
            index = pool.mesh.count++;
        } else {
            console.warn('[FXManager] Billboard pool exhausted');
            return null; // Pool exhausted
        }
        
        const sprite = pool.sprites.find(s => s.name === config.sprite) || pool.sprites[0];
        
        const fx = {
            index,
            position: config.position.clone(),
            velocity: config.velocity ? config.velocity.clone() : new THREE.Vector3(),
            scale: config.scale || 1,
            color: new THREE.Color(config.color || '#ffffff'),
            life: config.life || 1,
            maxLife: config.life || 1,
            uvOffset: sprite.uvOffset,
            rotation: config.rotation || 0,
            onUpdate: config.onUpdate
        };
        
        this.activeBillboards.push(fx);
        this.updateBillboardInstance(fx);
        
        return fx;
    }

    spawnParticle(config) {
        const pool = this.particles;
        
        let index;
        if (pool.free.length > 0) {
            index = pool.free.pop();
        } else if (pool.mesh.count < pool.maxCount) {
            index = pool.mesh.count++;
        } else {
            console.warn('[FXManager] Particle pool exhausted');
            return null;
        }
        
        const fx = {
            index,
            position: config.position.clone(),
            velocity: config.velocity || new THREE.Vector3(),
            scale: config.scale || 1,
            color: new THREE.Color(config.color || '#ffffff'),
            emissive: config.emissive || false,
            life: config.life || 1,
            maxLife: config.life || 1,
            rotation: new THREE.Euler(0, 0, 0),
            rotationVel: config.rotationVel || new THREE.Vector3()
        };
        
        this.activeParticles.push(fx);
        this.updateParticleInstance(fx);
        
        return fx;
    }

    updateBillboardInstance(fx) {
        const pool = this.billboards;
        const matrix = this._matrix;
        const position = this._position.copy(fx.position);
        const quaternion = this._quaternion.set(0, 0, 0, 1);
        const scale = this._scale.set(fx.scale, fx.scale, fx.scale);
        
        matrix.compose(position, quaternion, scale);
        try {
            pool.mesh.setMatrixAt(fx.index, matrix);
        } catch (e) {
            console.warn('[FXManager] setMatrixAt failed for billboard', e);
        }
        
        const uvAttr = pool.mesh.geometry.attributes.uvOffset;
        if (uvAttr) {
            uvAttr.setXY(fx.index, fx.uvOffset.x, fx.uvOffset.y);
            uvAttr.needsUpdate = true;
        }
        
        const colorAttr = pool.mesh.geometry.attributes.customColor;
        if (colorAttr) {
            colorAttr.setXYZW(fx.index, fx.color.r, fx.color.g, fx.color.b, 1);
            colorAttr.needsUpdate = true;
        }
        
        const opacityAttr = pool.mesh.geometry.attributes.opacity;
        if (opacityAttr) {
            const opacity = Math.max(0, Math.min(1, fx.life / fx.maxLife));
            opacityAttr.setX(fx.index, opacity);
            opacityAttr.needsUpdate = true;
        }
    }

    updateParticleInstance(fx) {
        const pool = this.particles;
        const matrix = this._matrix;
        const quaternion = this._quaternion.setFromEuler(fx.rotation);
        const scale = this._scale.set(fx.scale, fx.scale, fx.scale);
        
        matrix.compose(fx.position, quaternion, scale);
        try {
            pool.mesh.setMatrixAt(fx.index, matrix);
        } catch (e) {
            console.warn('[FXManager] setMatrixAt failed for particle', e);
        }
        
        const colorAttr = pool.mesh.geometry.attributes.color;
        if (colorAttr) {
            colorAttr.setXYZ(fx.index, fx.color.r, fx.color.g, fx.color.b);
            colorAttr.needsUpdate = true;
        }
        
        if (fx.emissive) {
            const emissiveAttr = pool.mesh.geometry.attributes.emissive;
            if (emissiveAttr) {
                emissiveAttr.setXYZ(fx.index, fx.color.r, fx.color.g, fx.color.b);
                emissiveAttr.needsUpdate = true;
            }
        }
        
        const opacityAttr = pool.mesh.geometry.attributes.opacity;
        if (opacityAttr) {
            const opacity = Math.max(0, fx.life / fx.maxLife);
            opacityAttr.setX(fx.index, opacity);
            opacityAttr.needsUpdate = true;
        }
    }

    update(delta) {
        // Update billboards
        const bbPool = this.billboards;
        for (let i = this.activeBillboards.length - 1; i >= 0; i--) {
            const fx = this.activeBillboards[i];
            fx.life -= delta;
            
            try {
                if (fx.onUpdate) {
                    fx.onUpdate(fx, delta);
                } else {
                    fx.position.add(fx.velocity.clone().multiplyScalar(delta));
                }
            } catch (e) {
                console.warn('[FXManager] billboard onUpdate error', e);
            }
            
            if (fx.life <= 0) {
                bbPool.free.push(fx.index);
                // Kill visibility for pooled instance (safely guard attributes)
                const opacityAttr = bbPool.mesh.geometry.attributes.opacity;
                if (opacityAttr) {
                    opacityAttr.setX(fx.index, 0);
                    opacityAttr.needsUpdate = true;
                }
                
                this.activeBillboards.splice(i, 1);
            } else {
                this.updateBillboardInstance(fx);
            }
        }
        
        // Update particles
        const pPool = this.particles;
        for (let i = this.activeParticles.length - 1; i >= 0; i--) {
            const fx = this.activeParticles[i];
            fx.life -= delta;
            
            fx.velocity.y -= 9.8 * delta;
            fx.position.add(fx.velocity.clone().multiplyScalar(delta));
            
            if (fx.position.y < 0.05) {
                fx.position.y = 0.05;
                fx.velocity.multiplyScalar(0.7);
            }
            
            fx.rotation.x += fx.rotationVel.x * delta;
            fx.rotation.y += fx.rotationVel.y * delta;
            fx.rotation.z += fx.rotationVel.z * delta;
            
            fx.scale = fx.life / fx.maxLife;
            
            if (fx.life <= 0) {
                pPool.free.push(fx.index);
                // Kill visibility for pooled instance (safely guard attributes)
                const opacityAttr = pPool.mesh.geometry.attributes.opacity;
                if (opacityAttr) {
                    opacityAttr.setX(fx.index, 0);
                    opacityAttr.needsUpdate = true;
                }

                this.activeParticles.splice(i, 1);
            } else {
                this.updateParticleInstance(fx);
            }
        }
        
        // Flag attributes for update safely and log counts if debugging enabled
        try {
            if (bbPool.mesh) bbPool.mesh.instanceMatrix.needsUpdate = true;
            if (bbPool.mesh && bbPool.mesh.geometry.attributes.uvOffset) bbPool.mesh.geometry.attributes.uvOffset.needsUpdate = true;
            if (bbPool.mesh && bbPool.mesh.geometry.attributes.customColor) bbPool.mesh.geometry.attributes.customColor.needsUpdate = true;
            if (bbPool.mesh && bbPool.mesh.geometry.attributes.opacity) bbPool.mesh.geometry.attributes.opacity.needsUpdate = true;
        } catch (e) {
            console.warn('[FXManager] failed flagging billboard attributes', e);
        }
        
        try {
            if (pPool.mesh) pPool.mesh.instanceMatrix.needsUpdate = true;
            if (pPool.mesh && pPool.mesh.geometry.attributes.color) pPool.mesh.geometry.attributes.color.needsUpdate = true;
            if (pPool.mesh && pPool.mesh.geometry.attributes.opacity) pPool.mesh.geometry.attributes.opacity.needsUpdate = true;
        } catch (e) {
            console.warn('[FXManager] failed flagging particle attributes', e);
        }

        // Update debug overlay if enabled
        if (this.debug.enabled) this._updateDebugOverlay();
    }

    clear() {
        this.activeBillboards = [];
        this.activeParticles = [];
        this.activeDecals = [];
        
        this.billboards.mesh.count = 0;
        this.billboards.free = [];
        
        this.particles.mesh.count = 0;
        this.particles.free = [];
        
        this.decals.mesh.count = 0;
        this.decals.free = [];

        // Remove debug overlay when clearing
        if (this.debug.enabled) this._updateDebugOverlay();
    }
}