import * as THREE from 'three';

/**
 * GraphicsContext
 * Manages the core Three.js components: Scene, Camera, and Renderer.
 * Handles viewport resizing and provides a unified graphics entry point.
 */
export class GraphicsContext {
    constructor() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color('#1a1a1a');
        this.scene.fog = new THREE.Fog('#1a1a1a', 40, 120);

        this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 200);

        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = false;
        document.body.appendChild(this.renderer.domElement);

        window.addEventListener('resize', () => this.onWindowResize());
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }
}