// 玩家控制：键盘 + PointerLockControls
// 将键盘状态转为期望水平速度；空格触发跳跃；ESC 解锁
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { WALK_SPEED, RUN_SPEED, JUMP_SPEED } from '../config/constants.js';

export class Controls {
  constructor(camera, domElement, player) {
    this.player = player;
    this.pointerLock = new PointerLockControls(camera, domElement);
    this.keys = new Set();
    this.jumpQueued = false;

    // 键盘事件
    window.addEventListener('keydown', (e) => {
      // 视角切换（V 键）—— 单独处理，不进入 keys 集合
      if (e.code === 'KeyV') {
        e.preventDefault();
        this.player.toggleViewMode();
        return;
      }
      const k = normKey(e);
      if (k === null) return;
      this.keys.add(k);
      if (k === 'Space') this.jumpQueued = true;
    });
    window.addEventListener('keyup', (e) => {
      const k = normKey(e);
      if (k === null) return;
      this.keys.delete(k);
    });
    window.addEventListener('blur', () => this.keys.clear());
  }

  // === 锁定与解锁 ===
  lock() {
    this.pointerLock.lock();
  }
  unlock() {
    this.pointerLock.unlock();
  }
  get isLocked() {
    return this.pointerLock.isLocked;
  }
  onLock(cb)   { this.pointerLock.addEventListener('lock', cb); }
  onUnlock(cb) { this.pointerLock.addEventListener('unlock', cb); }

  // 每帧调用：把按键状态写入 player.wishVelX/Z 与处理跳跃
  // camera 用于取水平 forward / right
  applyInputs(camera) {
    if (!this.pointerLock.isLocked) {
      this.player.wishVelX = 0;
      this.player.wishVelZ = 0;
      this.jumpQueued = false;
      return;
    }

    const fwd = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const right = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const speed = running ? RUN_SPEED : WALK_SPEED;

    // 计算水平 forward 与 right
    const forwardVec = _tmpForward;
    camera.getWorldDirection(forwardVec);
    forwardVec.y = 0;
    if (forwardVec.lengthSq() < 1e-6) {
      this.player.wishVelX = 0;
      this.player.wishVelZ = 0;
    } else {
      forwardVec.normalize();
      // right = forward × up
      const rightVec = _tmpRight;
      rightVec.crossVectors(forwardVec, _UP);
      // 合成（归一化以避免斜对角更快）
      const moveX = forwardVec.x * fwd + rightVec.x * right;
      const moveZ = forwardVec.z * fwd + rightVec.z * right;
      const len = Math.hypot(moveX, moveZ);
      if (len > 0) {
        this.player.wishVelX = (moveX / len) * speed;
        this.player.wishVelZ = (moveZ / len) * speed;
      } else {
        this.player.wishVelX = 0;
        this.player.wishVelZ = 0;
      }
    }

    // 跳跃：必须在地面 + 上一帧 Y 速度近 0
    if (this.jumpQueued && this.player.onGround) {
      this.player.velocity.y = JUMP_SPEED;
      this.player.onGround = false;
    }
    this.jumpQueued = false;
  }
}

// 把键盘事件归一为 KeyboardEvent.code（保留 Shift 区分左右、Space 等）
function normKey(e) {
  const c = e.code;
  if (!c) return null;
  if (c === 'KeyW' || c === 'KeyA' || c === 'KeyS' || c === 'KeyD') return c;
  if (c === 'Space') return c;
  if (c === 'ShiftLeft' || c === 'ShiftRight') return c;
  return null;
}

// 复用 tmp Vector 避免每帧分配
const _UP = new THREE.Vector3(0, 1, 0);
const _tmpForward = new THREE.Vector3();
const _tmpRight = new THREE.Vector3();
