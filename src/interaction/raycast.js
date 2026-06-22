// 屏幕中心 raycast：返回命中的 chunk mesh、命中方块世界坐标、面法线
import * as THREE from 'three';
import { REACH_DISTANCE } from '../config/constants.js';

const _raycaster = new THREE.Raycaster();
const _center = new THREE.Vector2(0, 0); // 屏幕中心 NDC
const _inward = new THREE.Vector3();
const _outward = new THREE.Vector3();

// 从相机正前方发射射线，返回首个命中的方块信息
// 返回 { blockPos: {x,y,z}, placePos: {x,y,z}, normal: Vector3 } 或 null
export function pickBlock(camera, meshes) {
  _raycaster.setFromCamera(_center, camera);
  _raycaster.far = REACH_DISTANCE;
  const hits = _raycaster.intersectObjects(meshes, false);
  if (hits.length === 0) return null;

  const hit = hits[0];
  // hit.face.normal 是 mesh 局部空间法线；本游戏 mesh 不旋转，等同于世界法线
  const normal = hit.face.normal;

  // 命中点向内推 0.5 → 落在被击中方块中心，floor 得方块坐标
  _inward.copy(normal).multiplyScalar(-0.5).add(hit.point);
  const blockPos = {
    x: Math.floor(_inward.x),
    y: Math.floor(_inward.y),
    z: Math.floor(_inward.z),
  };

  // 命中点向外推 0.5 → 落在邻居方块中心，floor 得放置位置
  _outward.copy(normal).multiplyScalar(0.5).add(hit.point);
  const placePos = {
    x: Math.floor(_outward.x),
    y: Math.floor(_outward.y),
    z: Math.floor(_outward.z),
  };

  return {
    blockPos,
    placePos,
    normal: normal.clone(),
    distance: hit.distance,
  };
}
