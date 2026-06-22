// 场景基础设施：renderer、scene、camera、灯光、fog
import * as THREE from 'three';
import { RENDER_DISTANCE, CHUNK_W, SKY_COLOR, FOG_NEAR_RATIO, EYE_HEIGHT } from '../config/constants.js';

export function createRenderer() {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(SKY_COLOR);
  document.body.appendChild(renderer.domElement);
  return renderer;
}

export function createScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY_COLOR);
  // fog 远端 = 视距末端，近端按比例
  const farDist = RENDER_DISTANCE * CHUNK_W;
  scene.fog = new THREE.Fog(SKY_COLOR, farDist * FOG_NEAR_RATIO, farDist);
  return scene;
}

export function createCamera() {
  const farDist = RENDER_DISTANCE * CHUNK_W * 1.2;
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, farDist);
  camera.position.set(0, EYE_HEIGHT, 0);
  return camera;
}

export function addLights(scene) {
  // 半球光：天空蓝 + 地面棕
  const hemi = new THREE.HemisphereLight(0xb1d6ff, 0x5a4030, 0.7);
  scene.add(hemi);

  // 方向光（太阳）
  const sun = new THREE.DirectionalLight(0xffffff, 0.9);
  sun.position.set(40, 80, 20);
  scene.add(sun);

  // 环境光基础亮度
  const amb = new THREE.AmbientLight(0xffffff, 0.25);
  scene.add(amb);
}

// 窗口尺寸变化时同步相机和 renderer
export function handleResize(camera, renderer) {
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}
