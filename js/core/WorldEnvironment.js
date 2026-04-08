import * as THREE from 'three';
import { img } from '../utils/AssetManager.js';

/**
 * WorldEnvironment
 * Sets up the static parts of the world: Ground plane, static lighting, and global fog.
 */
export class WorldEnvironment {
    constructor(scene) {
        this.scene = scene;
        this.initLighting();
        this.initGround();
    }

    initLighting() {
        // Very dim ambient to allow player light to dominate
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.005);
        this.scene.add(ambientLight);
    }

    initGround() {
        const planeGeo = new THREE.PlaneGeometry(500, 500);
        const textureLoader = new THREE.TextureLoader();
        const grassTex = textureLoader.load(img('/img/texture_bluerock.jpg'));
        
        grassTex.wrapS = THREE.RepeatWrapping;
        grassTex.wrapT = THREE.RepeatWrapping;
        grassTex.repeat.set(50, 50);
        grassTex.anisotropy = 4;

        const planeMat = new THREE.MeshStandardMaterial({
            map: grassTex,
            roughness: 1.0,
            metalness: 0.0
        });
        
        const plane = new THREE.Mesh(planeGeo, planeMat);
        plane.rotation.x = -Math.PI / 2;
        plane.receiveShadow = true;
        this.scene.add(plane);
        this.ground = plane;
    }
}