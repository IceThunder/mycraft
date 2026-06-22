// 玩家：位置、速度、是否在地面、AABB、可视化 mesh、视角模式
// 人形 mesh 的四肢用"pivot Group"包一层，让旋转中心在关节（肩/胯），而非部件中心
import * as THREE from 'three';
import { PLAYER_HALF_X, PLAYER_HEIGHT, PLAYER_HALF_Z, EYE_HEIGHT } from '../config/constants.js';

// 关节几何参数（与 _createMesh 中数值对应）
const SHOULDER_Y = 1.3;   // 肩关节 y
const HIP_Y      = 0.55;  // 胯关节 y
const ARM_LEN    = 0.7;
const LEG_LEN    = 0.55;
const BODY_REST_Y = 0.925;

export class Player {
  constructor() {
    // position 是脚底中心点
    this.position = new THREE.Vector3(0.5, 80, 0.5);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.onGround = false;
    // 期望水平速度（由控制输入填充，每帧重置）
    this.wishVelX = 0;
    this.wishVelZ = 0;

    // === 视角与可视化 ===
    this.viewMode = 'first';     // 'first' | 'third'
    this._animPhase = 0;          // 走/跑摆动相位
    this._idleT = 0;              // idle 呼吸时间累计
    this.mesh = this._createMesh();
    this.mesh.visible = false;   // 第一人称时不渲染自身（看不到自己）
  }

  getAABB(box = new THREE.Box3()) {
    box.min.set(
      this.position.x - PLAYER_HALF_X,
      this.position.y,
      this.position.z - PLAYER_HALF_Z,
    );
    box.max.set(
      this.position.x + PLAYER_HALF_X,
      this.position.y + PLAYER_HEIGHT,
      this.position.z + PLAYER_HALF_Z,
    );
    return box;
  }

  getEyePosition(out = new THREE.Vector3()) {
    out.set(this.position.x, this.position.y + EYE_HEIGHT, this.position.z);
    return out;
  }

  toggleViewMode() {
    this.viewMode = (this.viewMode === 'first') ? 'third' : 'first';
    this.mesh.visible = (this.viewMode === 'third');
  }

  // === 每帧驱动：根据状态摆动四肢 ===
  // 状态判定：
  //   - 离地 → jump
  //   - 水平期望速度大 → run（用 Shift 时 wishVel 较大）
  //   - 水平期望速度小但非 0 → walk
  //   - 否则 → idle
  updateAnimation(dt) {
    const wishSpeed = Math.hypot(this.wishVelX, this.wishVelZ);
    let state;
    if (!this.onGround) state = 'jump';
    else if (wishSpeed > 5.5) state = 'run';
    else if (wishSpeed > 0.1) state = 'walk';
    else state = 'idle';

    if (state === 'walk') {
      this._animPhase += dt * 7;
      this._poseSwing(0.55);
      this._resetBodyBob();
    } else if (state === 'run') {
      this._animPhase += dt * 11;
      this._poseSwing(0.9);
      this._resetBodyBob();
    } else if (state === 'jump') {
      this._poseJump();
      this._resetBodyBob();
    } else {
      this._poseIdle(dt);
    }
  }

  _poseSwing(amp) {
    const s = Math.sin(this._animPhase);
    // 腿前后反相
    this.leftLeg.rotation.x  =  s * amp;
    this.rightLeg.rotation.x = -s * amp;
    // 手臂与对侧腿同相（跑步姿态）
    this.leftArm.rotation.x  = -s * amp;
    this.rightArm.rotation.x =  s * amp;
  }

  _poseJump() {
    // 双腿向后蹬、手臂向上扬
    this.leftLeg.rotation.x  = -0.35;
    this.rightLeg.rotation.x = -0.35;
    this.leftArm.rotation.x  = -1.2;
    this.rightArm.rotation.x = -1.2;
  }

  _poseIdle(dt) {
    // 四肢缓慢插值回归 0（避免从 walk 切回时突变）
    const k = Math.min(1, dt * 8);
    this.leftLeg.rotation.x  *= (1 - k);
    this.rightLeg.rotation.x *= (1 - k);
    this.leftArm.rotation.x  *= (1 - k);
    this.rightArm.rotation.x *= (1 - k);
    // 重置摆动相位让下次走动从 0 开始
    this._animPhase = 0;
    // 微小呼吸：身体上下浮动
    this._idleT += dt;
    this.body.position.y = BODY_REST_Y + Math.sin(this._idleT * 2.2) * 0.025;
  }

  _resetBodyBob() {
    // 走 / 跑 / 跳时身体回到默认 y（避免与 idle 呼吸叠加）
    if (this.body.position.y !== BODY_REST_Y) {
      this.body.position.y = BODY_REST_Y;
    }
  }

  // === 内部：构建简化的人形 mesh（脚底为原点 y=0，整体高度 1.8）===
  _createMesh() {
    const group = new THREE.Group();

    // 头（顶部）：肉色立方体
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.5, 0.5),
      new THREE.MeshLambertMaterial({ color: 0xf0c090 }),
    );
    head.position.y = 1.55;
    group.add(head);
    this.head = head;

    // 眼睛（贴在头部前方，作为 head 的子节点）
    const eyeMat = new THREE.MeshLambertMaterial({ color: 0x111111 });
    const eyeGeo = new THREE.BoxGeometry(0.08, 0.08, 0.02);
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.12, 0.05, 0.26);
    head.add(leftEye);
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.12, 0.05, 0.26);
    head.add(rightEye);

    // 身体：青色长方体
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.75, 0.3),
      new THREE.MeshLambertMaterial({ color: 0x4a90e2 }),
    );
    body.position.y = BODY_REST_Y;
    group.add(body);
    this.body = body;

    // === 腿：pivot 在胯部，mesh 向下偏移 ===
    const legGeo = new THREE.BoxGeometry(0.25, LEG_LEN, 0.25);
    const legMat = new THREE.MeshLambertMaterial({ color: 0x2a3a6a });

    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.15, HIP_Y, 0);
    const leftLegMesh = new THREE.Mesh(legGeo, legMat);
    leftLegMesh.position.y = -LEG_LEN / 2;
    leftLeg.add(leftLegMesh);
    group.add(leftLeg);
    this.leftLeg = leftLeg;

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.15, HIP_Y, 0);
    const rightLegMesh = new THREE.Mesh(legGeo, legMat);
    rightLegMesh.position.y = -LEG_LEN / 2;
    rightLeg.add(rightLegMesh);
    group.add(rightLeg);
    this.rightLeg = rightLeg;

    // === 手臂：pivot 在肩部，mesh 向下偏移 ===
    const armGeo = new THREE.BoxGeometry(0.2, ARM_LEN, 0.2);
    const armMat = new THREE.MeshLambertMaterial({ color: 0xf0c090 });

    const leftArm = new THREE.Group();
    leftArm.position.set(-0.4, SHOULDER_Y, 0);
    const leftArmMesh = new THREE.Mesh(armGeo, armMat);
    leftArmMesh.position.y = -ARM_LEN / 2;
    leftArm.add(leftArmMesh);
    group.add(leftArm);
    this.leftArm = leftArm;

    const rightArm = new THREE.Group();
    rightArm.position.set(0.4, SHOULDER_Y, 0);
    const rightArmMesh = new THREE.Mesh(armGeo, armMat);
    rightArmMesh.position.y = -ARM_LEN / 2;
    rightArm.add(rightArmMesh);
    group.add(rightArm);
    this.rightArm = rightArm;

    return group;
  }
}
