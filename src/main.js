// 主入口：组装所有模块，运行主循环
import * as THREE from 'three';

import { CHUNK_W, CHUNK_D, EYE_HEIGHT } from './config/constants.js';
import {
  createRenderer, createScene, createCamera, addLights, handleResize,
} from './render/sceneSetup.js';
import { getAtlasTexture } from './render/atlas.js';
import { World } from './world/world.js';
import { getHeightAt } from './world/terrain.js';
import { Player } from './player/player.js';
import { Controls } from './player/controls.js';
import { physicsStep } from './player/physics.js';
import { Editor } from './interaction/editor.js';
import { Hotbar } from './ui/hotbar.js';
import { Hud } from './ui/hud.js';
import { createCrosshair } from './ui/crosshair.js';
import { PauseMenu } from './ui/pauseMenu.js';
import { EntityManager } from './entity/entityManager.js';
import { FpsCounter } from './util/perf.js';
import { div } from './util/math.js';

// === Three.js 基础设施 ===
const renderer = createRenderer();
const scene = createScene();
const camera = createCamera();
addLights(scene);
handleResize(camera, renderer);

// === 方块材质（共用 atlas）===
const atlasTexture = getAtlasTexture();
const opaqueMat = new THREE.MeshLambertMaterial({
  map: atlasTexture,
  side: THREE.FrontSide,
});
const transparentMat = new THREE.MeshLambertMaterial({
  map: atlasTexture,
  side: THREE.DoubleSide,
  transparent: true,
  alphaTest: 0.1,
  depthWrite: false,
});

// === 世界 ===
const world = new World(scene, opaqueMat, transparentMat);

// === 玩家 ===
const player = new Player();
// 找到 (0, 0) 的地表高度，把玩家放在它顶上（最低 2，防止落到底以下）
const spawnHeight = getHeightAt(0, 0);
player.position.set(0.5, Math.max(2, spawnHeight + 2), 0.5);
// 玩家可视化 mesh 加入 scene（默认隐藏；切第三人称时显示）
scene.add(player.mesh);

// 立刻加载玩家四周 chunk，确保站位下方有地
const spawnCx = div(Math.floor(player.position.x), CHUNK_W);
const spawnCz = div(Math.floor(player.position.z), CHUNK_D);
world.ensureSpawnArea(spawnCx, spawnCz, 2);

// === 控制 + 交互 + UI ===
const controls = new Controls(camera, renderer.domElement, player);
const hotbar = new Hotbar();
const hud = new Hud();
const editor = new Editor(camera, world, player, controls, hotbar);
createCrosshair();
new PauseMenu(controls);

// === 实体（动物）===
const entityManager = new EntityManager(scene, world);

// === 主循环 ===
const clock = new THREE.Clock();
const fpsCounter = new FpsCounter(60);

function tick() {
  // dt 夹紧在 [0, 0.05]，防止 tab 切回时大跳
  const dt = Math.min(clock.getDelta(), 0.05);
  fpsCounter.tick(dt);

  // 1) 控制输入 → 期望速度
  controls.applyInputs(camera);

  // 2) 物理（仅在锁定时步进，避免菜单时持续重力）
  if (controls.isLocked) {
    physicsStep(player, dt, world);
    // 安全网：意外穿底时复位到上空
    if (player.position.y < -10) {
      const respawnY = Math.max(2, getHeightAt(Math.floor(player.position.x), Math.floor(player.position.z)) + 2);
      player.position.y = respawnY + 30;
      player.velocity.set(0, 0, 0);
    }
  }

  // 3) 同步相机到眼睛位置（按视角模式分两种）
  const eye = player.getEyePosition(_tmpEye);

  // 驱动小人动作（idle/walk/run/jump），任意视角下都驱动
  // —— 即使第一人称不可见，每帧几次 sin/赋值开销可忽略
  player.updateAnimation(dt);

  if (player.viewMode === 'first') {
    camera.position.copy(eye);
  } else {
    // 第三人称：相机在玩家后方 THIRD_PERSON_DIST 处
    // 取相机当前 forward（PointerLockControls 已写入 rotation）
    camera.getWorldDirection(_tmpForward);
    _tmpBack.copy(_tmpForward).negate();

    // raycast 检测后方障碍：若有方块，相机贴近其前 0.3
    _camRay.set(eye, _tmpBack);
    _camRay.far = THIRD_PERSON_DIST;
    const hits = _camRay.intersectObjects(world.getAllChunkMeshes(), false);
    const back = (hits.length > 0)
      ? Math.max(0.6, hits[0].distance - 0.3)
      : THIRD_PERSON_DIST;
    camera.position.copy(eye).addScaledVector(_tmpBack, back);

    // 玩家 mesh 跟随 + 朝向相机水平方向（让头朝向移动方向）
    player.mesh.position.copy(player.position);
    const yaw = Math.atan2(_tmpForward.x, _tmpForward.z);
    player.mesh.rotation.y = yaw;
  }

  // 4) 流式加载 / 重建 mesh
  const cx = div(Math.floor(player.position.x), CHUNK_W);
  const cz = div(Math.floor(player.position.z), CHUNK_D);
  world.streamChunks(cx, cz);
  world.rebuildDirtyMeshes(cx, cz);

  // 5) 实体（动物）更新（仅在锁定时，避免菜单暂停时还在动）
  if (controls.isLocked) {
    entityManager.update(dt, player);
  }

  // 6) 渲染
  renderer.render(scene, camera);

  // 7) HUD
  hud.update(fpsCounter.fps, player, hotbar, entityManager.count);

  requestAnimationFrame(tick);
}

const _tmpEye = new THREE.Vector3();
const _tmpForward = new THREE.Vector3();
const _tmpBack = new THREE.Vector3();
const _camRay = new THREE.Raycaster();
const THIRD_PERSON_DIST = 4;

// 启动
tick();

// 暴露到 window 方便调试
window.__mycraft = { world, player, controls, hotbar, scene, camera };
