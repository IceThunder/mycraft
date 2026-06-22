// 实体基类：位置/速度/网格生命周期
import * as THREE from 'three';

export class Entity {
  constructor(scene) {
    this.scene = scene;
    this.position = new THREE.Vector3();
    this.velocity = new THREE.Vector3();
    this.size = { x: 0.4, y: 0.6, z: 0.4 }; // 碰撞盒半尺寸基础值（子类覆盖）
    this.onGround = false;
    this.alive = true;
    this.mesh = null;
  }

  // 子类覆盖：返回一个 THREE.Object3D（通常是 Group）
  createMesh() { return null; }

  // 必须在子类构造完后调用：建立 mesh 并加入 scene
  init() {
    this.mesh = this.createMesh();
    if (this.mesh) {
      this.mesh.position.copy(this.position);
      this.scene.add(this.mesh);
    }
  }

  destroy() {
    if (this.mesh) {
      this.scene.remove(this.mesh);
      this.mesh.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material.dispose();
        }
      });
      this.mesh = null;
    }
    this.alive = false;
  }

  // 子类覆盖
  update(_dt, _world) {}
}
