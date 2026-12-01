import * as THREE from 'three';
import { img } from '../utils/AssetManager.js';

const HEAD_LIGHT_INTENSITY = 60;
const HEAD_LIGHT_DISTANCE = 5000;
const HEAD_LIGHT_DECAY = 2.2;

const textureLoader = new THREE.TextureLoader();
const smokeTex = textureLoader.load(img('/img/texture_smoke.png'));
smokeTex.wrapS = smokeTex.wrapT = THREE.RepeatWrapping;
const cracksTex = textureLoader.load(img('/img/texture_cracks.png'));
cracksTex.wrapS = cracksTex.wrapT = THREE.RepeatWrapping;

export class MysticHead {
    constructor(headGroup, headMesh, color) {
        this.headGroup = headGroup;
        this.headMesh = headMesh;

        // Determination of theme color for head and light
        const themeColor = new THREE.Color(color || '#ffffff');
        // Reduce saturation to make light more white
        const hsl = {};
        themeColor.getHSL(hsl);
        themeColor.setHSL(hsl.h, 0.4, 0.7);

        // Point light attached to the head
        this.light = new THREE.PointLight(themeColor, HEAD_LIGHT_INTENSITY, HEAD_LIGHT_DISTANCE, HEAD_LIGHT_DECAY);
        this.light.position.set(0, 0.1, 0);
        this.headGroup.add(this.light);

        // Hide original outline for the head specifically to let the glow breathe
        this.headGroup.traverse(child => {
            if (child.userData && child.userData.isOutline) {
                child.visible = false;
            }
        });

        // Inner Layer (Cracks) - The solid "magical core"
        const innerGeo = new THREE.SphereGeometry(0.38, 16, 16);
        const innerMat = new THREE.MeshStandardMaterial({
            color: 0x000000,
            emissive: themeColor,
            emissiveIntensity: 6.0,
            emissiveMap: cracksTex,
            map: cracksTex,
            transparent: false,
            side: THREE.FrontSide,
            depthWrite: true
        });
        this.innerMesh = new THREE.Mesh(innerGeo, innerMat);
        this.innerMesh.renderOrder = 15;
        this.headGroup.add(this.innerMesh);

        // Outer Layer (Smoke) - Ethereal, swirling shell
        // We use AdditiveBlending to make the "silver linings" pop against the dark world
        this.headMesh.material = new THREE.MeshStandardMaterial({
            color: 0x000000, // Black base so emissive dominates
            emissive: themeColor,
            emissiveIntensity: 12.0,
            emissiveMap: smokeTex,
            map: smokeTex,
            transparent: true,
            opacity: 0.7,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        this.headMesh.renderOrder = 20;

        // Halo Layer - A subtle extra glow
        const haloGeo = new THREE.SphereGeometry(0.45, 16, 16);
        const haloMat = new THREE.MeshBasicMaterial({
            color: themeColor,
            transparent: true,
            opacity: 0.15,
            blending: THREE.AdditiveBlending,
            side: THREE.BackSide
        });
        this.haloMesh = new THREE.Mesh(haloGeo, haloMat);
        this.headGroup.add(this.haloMesh);

        this.baseLightIntensity = HEAD_LIGHT_INTENSITY;
        this.glowMultiplier = 1.0;
        this.originalLightColor = this.light.color.clone();
        this.hitTimer = 0;
        this.hitDuration = 0.5;
        this.fadeFactor = 1.0;
    }

    detach(scene) {
        if (this.headGroup && this.headGroup.parent !== scene) {
            scene.add(this.headGroup);
            this.headGroup.visible = true;
        }
    }

    triggerHitEffect() {
        this.hitTimer = this.hitDuration;
        this.light.color.setRGB(1, 0, 0);
    }

    update(time, delta) {
        // Light color recovery
        if (this.hitTimer > 0) {
            this.hitTimer -= delta;
            const t = 1.0 - Math.max(0, this.hitTimer / this.hitDuration);
            // Ease back from Red to Original
            this.light.color.lerpColors(new THREE.Color(1, 0, 0), this.originalLightColor, t);
        }

        // Swirling texture logic
        if (this.headMesh.material.emissiveMap) {
            this.headMesh.material.emissiveMap.offset.x += delta * 0.4;
            this.headMesh.material.emissiveMap.offset.y += delta * 0.2;
            this.headMesh.rotation.y += delta * 0.5;
            this.headMesh.rotation.z += delta * 0.3;
        }
        
        if (this.innerMesh.material.emissiveMap) {
            this.innerMesh.material.emissiveMap.offset.x -= delta * 0.15;
            this.innerMesh.material.emissiveMap.offset.y -= delta * 0.1;
            this.innerMesh.rotation.y -= delta * 0.2;
        }

        // Subtle ambient flicker when alive
        if (this.fadeFactor >= 1.0) {
            const flicker = 1.0 + (Math.random() - 0.5) * 0.1 + Math.sin(time * 10) * 0.05;
            this.light.intensity = this.baseLightIntensity * flicker;
        }
    }

    setGlowMultiplier(mult) {
        this.glowMultiplier = Math.max(0.2, mult || 1);
        this.baseLightIntensity = HEAD_LIGHT_INTENSITY * this.glowMultiplier;
        if (this.fadeFactor >= 1.0) {
            this.light.intensity = this.baseLightIntensity;
        }
    }

    setFade(factor) {
        this.fadeFactor = Math.max(0, Math.min(1, factor));
        const intensity = this.fadeFactor;
        
        // Darken the actual head geometry materials as the light goes out
        this.headMesh.material.opacity = intensity * 0.7;
        this.headMesh.material.emissiveIntensity = intensity * 12.0;
        
        this.innerMesh.material.opacity = intensity;
        this.innerMesh.material.emissiveIntensity = intensity * 6.0;
        this.innerMesh.material.transparent = intensity < 1.0;
        
        this.haloMesh.material.opacity = intensity * 0.15;
        this.light.intensity = this.baseLightIntensity * intensity;
    }

    dispose() {
        if (this.light) {
            this.headGroup.remove(this.light);
        }
        if (this.innerMesh) {
            this.headGroup.remove(this.innerMesh);
            this.innerMesh.geometry.dispose();
            this.innerMesh.material.dispose();
        }
        if (this.haloMesh) {
            this.headGroup.remove(this.haloMesh);
            this.haloMesh.geometry.dispose();
            this.haloMesh.material.dispose();
        }
    }
}