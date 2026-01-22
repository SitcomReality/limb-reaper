import * as THREE from 'three';

const HEAD_LIGHT_INTENSITY = 60;
const HEAD_LIGHT_DISTANCE = 5000;
const HEAD_LIGHT_DECAY = 2.2;

const textureLoader = new THREE.TextureLoader();
const smokeTex = textureLoader.load('/img/texture_smoke.png');
smokeTex.wrapS = smokeTex.wrapT = THREE.RepeatWrapping;
const cracksTex = textureLoader.load('/img/texture_cracks.png');
cracksTex.wrapS = cracksTex.wrapT = THREE.RepeatWrapping;

export class MysticHead {
    constructor(headGroup, headMesh, color) {
        this.headGroup = headGroup;
        this.headMesh = headMesh;

        // Determination of theme color for head and light
        const themeColor = new THREE.Color(color || '#ffffff');
        themeColor.offsetHSL(0, 0.2, 0.1);

        // Point light attached to the head
        this.light = new THREE.PointLight(themeColor, HEAD_LIGHT_INTENSITY, HEAD_LIGHT_DISTANCE, HEAD_LIGHT_DECAY);
        this.light.position.set(0, 0.1, 0);
        this.headGroup.add(this.light);

        // Outer Layer (Smoke)
        this.headMesh.material = new THREE.MeshStandardMaterial({
            color: themeColor,
            map: smokeTex,
            transparent: false,
            opacity: 1.0,
            emissive: themeColor,
            emissiveIntensity: 3.0,
            side: THREE.FrontSide,
            depthWrite: false
        });
        this.headMesh.castShadow = true;
        this.headMesh.renderOrder = 11; // Ensure outer head renders after inner and world

        // Inner Layer (Cracks)
        const innerGeo = new THREE.SphereGeometry(0.39, 16, 16);
        const innerMat = new THREE.MeshStandardMaterial({
            color: themeColor,
            map: cracksTex,
            transparent: false,
            opacity: 1.0,
            emissive: themeColor,
            emissiveIntensity: 2.0,
            side: THREE.FrontSide,
            depthWrite: false
        });
        this.innerMesh = new THREE.Mesh(innerGeo, innerMat);
        this.innerMesh.renderOrder = 10; // Render inner before outer
        this.headGroup.add(this.innerMesh);
    }

    update(time, delta) {
        const pulse = 1.0 + Math.sin(time * 3) * 0.05;
        this.headMesh.scale.setScalar(pulse);

        if (this.headMesh.material.map) {
            this.headMesh.material.map.offset.x += delta * 0.15;
            this.headMesh.material.map.offset.y += delta * 0.08;
        }
        
        if (this.innerMesh && this.innerMesh.material.map) {
            this.innerMesh.material.map.offset.x -= delta * 0.25;
            this.innerMesh.material.map.offset.y += delta * 0.12;
            
            this.innerMesh.scale.setScalar(pulse);
        }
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
    }
}