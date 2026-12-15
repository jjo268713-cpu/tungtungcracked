// Scene assembly and WebGL rendering for the port.

import * as THREE from '../../vendor/three.module.js';

const MAX_PIXEL_RATIO = 1.5;
const MIN_PIXEL_RATIO = 0.65;

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.info.autoReset = false;
  return renderer;
}

export function createScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x14110d);
  scene.fog = new THREE.Fog(0x14110d, 14, 34);
  return scene;
}

export function createCamera() {
  return new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, 90);
}

export function createLights() {
  const ambient = new THREE.AmbientLight(0x8a7a63, 0.55);
  const moon = new THREE.DirectionalLight(0x8fb4d8, 1.6);
  moon.position.set(12, 16, 9);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.camera.left = -12;
  moon.shadow.camera.right = 12;
  moon.shadow.camera.top = 12;
  moon.shadow.camera.bottom = -12;
  moon.shadow.camera.near = 0.5;
  moon.shadow.camera.far = 32;
  moon.shadow.bias = -0.0008;
  const fill = new THREE.DirectionalLight(0xffd7a0, 0.35);
  fill.position.set(-8, 6, 4);
  return { ambient, moon, fill };
}

export function setRenderScale(renderer, scale) {
  const ratio = Math.max(MIN_PIXEL_RATIO, Math.min(MAX_PIXEL_RATIO, scale));
  renderer.setPixelRatio(ratio);
}

export function resizeRenderer(renderer, camera) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(1, height);
  camera.updateProjectionMatrix();
}

export function renderFrame(renderer, scene, camera) {
  renderer.render(scene, camera);
  renderer.info.reset();
}

export function disposeObject(object) {
  object.traverse((node) => {
    if (!node.geometry) return;
    node.geometry.dispose?.();
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) {
      if (!material) continue;
      for (const value of Object.values(material)) {
        if (value && typeof value.dispose === 'function' && value.isTexture) value.dispose();
      }
      material.dispose?.();
    }
  });
}
