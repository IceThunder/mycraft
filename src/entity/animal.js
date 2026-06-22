// 动物：身体 + 头双色立方体，随机游走 + 撞墙跳跃
import * as THREE from 'three';
import { Entity } from './entity.js';
import { GRAVITY, TERMINAL_VELOCITY } from '../config/constants.js';
import { isSolid } from '../blocks/blockRegistry.js';

// 类型配置
const ANIMAL_TYPES = {
  chicken: {
    color:     0xfff066,  // 黄色身体
    headColor: 0xe85a3a,  // 红色（鸡冠）
    size:  { x: 0.45, y: 0.55, z: 0.45 },
    speed: 1.6,
    headSize: 0.35,
  },
  cat: {
    color:     0xd97a2a,  // 橙色身体
    headColor: 0x6e2a00,  // 深棕（脸）
    size:  { x: 0.55, y: 0.45, z: 0.55 },
    speed: 2.6,
    headSize: 0.4,
  },
};

const WANDER_MIN_TIME = 2;
const WANDER_MAX_TIME = 5;
const JUMP_SPEED = 6;
const JUMP_COOLDOWN = 1.2;

export class Animal extends Entity {
  constructor(scene, type) {
    super(scene);
    this.type = type;
    const cfg = ANIMAL_TYPES[type];
    this.size = cfg.size;
    this.speed = cfg.speed;
    this._cfg = cfg;
    this.wanderAngle = Math.random() * Math.PI * 2;
    this.wanderTimer = 0;
    this.jumpCooldown = 0;
  }

  createMesh() {
    const group = new THREE.Group();
    // 身体
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(this.size.x, this.size.y, this.size.z),
      new THREE.MeshLambertMaterial({ color: this._cfg.color }),
    );
    body.position.y = this.size.y / 2;
    group.add(body);
    // 头
    const hs = this._cfg.headSize;
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(hs, hs, hs),
      new THREE.MeshLambertMaterial({ color: this._cfg.headColor }),
    );
    head.position.set(0, this.size.y + hs * 0.3, this.size.z * 0.45);
    group.add(head);
    // 尾巴（小立方体，只对猫）
    if (this.type === 'cat') {
      const tail = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.1, 0.35),
        new THREE.MeshLambertMaterial({ color: this._cfg.color }),
      );
      tail.position.set(0, this.size.y * 0.7, -this.size.z * 0.55);
      group.add(tail);
    }
    return group;
  }

  update(dt, world) {
    // === 1. Wander AI：定时随机换方向 ===
    this.wanderTimer -= dt;
    if (this.wanderTimer <= 0) {
      this.wanderAngle = Math.random() * Math.PI * 2;
      this.wanderTimer = WANDER_MIN_TIME + Math.random() * (WANDER_MAX_TIME - WANDER_MIN_TIME);
    }
    const wishX = Math.cos(this.wanderAngle) * this.speed;
    const wishZ = Math.sin(this.wanderAngle) * this.speed;

    // === 2. 重力 ===
    this.velocity.y += GRAVITY * dt;
    if (this.velocity.y < TERMINAL_VELOCITY) this.velocity.y = TERMINAL_VELOCITY;

    // === 3. 分轴移动 + 碰撞 ===
    const wallX = !this._moveAxis(world, 'x', wishX * dt);
    const wallZ = !this._moveAxis(world, 'z', wishZ * dt);
    const wallY = !this._moveAxis(world, 'y', this.velocity.y * dt);

    if (wallY) {
      if (this.velocity.y < 0) this.onGround = true;
      this.velocity.y = 0;
    }

    // === 4. 撞墙 → 跳跃 或 转向 ===
    this.jumpCooldown -= dt;
    if ((wallX || wallZ) && this.onGround && this.jumpCooldown <= 0) {
      this.velocity.y = JUMP_SPEED;
      this.onGround = false;
      this.jumpCooldown = JUMP_COOLDOWN;
      // 强制下次循环立刻换方向
      if (this.wanderTimer > 0.6) this.wanderTimer = 0.6;
    } else if (wallX || wallZ) {
      // 已无法跳：换方向
      this.wanderTimer = 0;
    }

    // === 5. 接地检测（脚下 0.05 试探）===
    this.onGround = this._collides(this.position.x, this.position.y - 0.05, this.position.z, world);

    // === 6. 安全网：掉到底以下 → 销毁（让 manager 重 spawn）===
    if (this.position.y < -10) {
      this.alive = false;
      this.destroy();
      return;
    }

    // === 7. 同步 mesh ===
    if (this.mesh) {
      this.mesh.position.copy(this.position);
      this.mesh.rotation.y = -this.wanderAngle;
    }
  }

  // 沿某轴尝试位移 delta；成功返回 true，碰撞返回 false 且不移动
  _moveAxis(world, axis, delta) {
    if (delta === 0) return true;
    const old = this.position[axis];
    this.position[axis] = old + delta;
    if (this._collides(this.position.x, this.position.y, this.position.z, world)) {
      this.position[axis] = old;
      return false;
    }
    return true;
  }

  _collides(px, py, pz, world) {
    const hx = this.size.x / 2;
    const hz = this.size.z / 2;
    const x0 = Math.floor(px - hx);
    const x1 = Math.ceil(px + hx) - 1;
    const y0 = Math.floor(py);
    const y1 = Math.ceil(py + this.size.y) - 1;
    const z0 = Math.floor(pz - hz);
    const z1 = Math.ceil(pz + hz) - 1;
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        for (let z = z0; z <= z1; z++) {
          if (isSolid(world.getBlock(x, y, z))) return true;
        }
      }
    }
    return false;
  }
}
