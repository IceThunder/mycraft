// Chunk Mesh 构建：暴露面剔除 + 合并到单个 BufferGeometry
// 分两个 geometry：不透明 与 透明（透明启用 alpha test + transparent material）
import * as THREE from 'three';
import { CHUNK_W, CHUNK_H, CHUNK_D } from '../config/constants.js';
import { BLOCK } from '../blocks/blockId.js';
import { isTransparent, isAir, shouldRenderFace, getFaceTile } from '../blocks/blockRegistry.js';
import { getTileUV } from './atlas.js';

// 6 个面定义：每个面 4 个顶点 (CCW from outside, 法线朝外)
// uv 是相对 tile 的 [u, v]，0,0 在 tile 左下
const FACES = [
  { // +X (right)
    normal: [1, 0, 0],
    dir: 'side',
    nOffset: [1, 0, 0],
    corners: [
      [1, 0, 1, 0, 0],
      [1, 0, 0, 1, 0],
      [1, 1, 0, 1, 1],
      [1, 1, 1, 0, 1],
    ],
  },
  { // -X (left)
    normal: [-1, 0, 0],
    dir: 'side',
    nOffset: [-1, 0, 0],
    corners: [
      [0, 0, 0, 0, 0],
      [0, 0, 1, 1, 0],
      [0, 1, 1, 1, 1],
      [0, 1, 0, 0, 1],
    ],
  },
  { // +Y (top)
    normal: [0, 1, 0],
    dir: 'top',
    nOffset: [0, 1, 0],
    corners: [
      [0, 1, 1, 0, 0],
      [1, 1, 1, 1, 0],
      [1, 1, 0, 1, 1],
      [0, 1, 0, 0, 1],
    ],
  },
  { // -Y (bottom)
    normal: [0, -1, 0],
    dir: 'bottom',
    nOffset: [0, -1, 0],
    corners: [
      [0, 0, 0, 0, 0],
      [1, 0, 0, 1, 0],
      [1, 0, 1, 1, 1],
      [0, 0, 1, 0, 1],
    ],
  },
  { // +Z (front)
    normal: [0, 0, 1],
    dir: 'side',
    nOffset: [0, 0, 1],
    corners: [
      [0, 0, 1, 0, 0],
      [1, 0, 1, 1, 0],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 0, 1],
    ],
  },
  { // -Z (back)
    normal: [0, 0, -1],
    dir: 'side',
    nOffset: [0, 0, -1],
    corners: [
      [1, 0, 0, 0, 0],
      [0, 0, 0, 1, 0],
      [0, 1, 0, 1, 1],
      [1, 1, 0, 0, 1],
    ],
  },
];

// 给定 chunk 与 world（用于跨 chunk 邻居查询），构建几何体
// 返回 { opaqueGeo, transparentGeo }（任一可能为 null）
export function buildChunkGeometry(chunk, world) {
  const opaque = newBuffers();
  const transparent = newBuffers();

  for (let y = 0; y < CHUNK_H; y++) {
    for (let z = 0; z < CHUNK_D; z++) {
      for (let x = 0; x < CHUNK_W; x++) {
        const id = chunk.getBlockLocal(x, y, z);
        if (isAir(id)) continue;

        const buf = isTransparent(id) ? transparent : opaque;

        for (let f = 0; f < 6; f++) {
          const face = FACES[f];
          const nx = x + face.nOffset[0];
          const ny = y + face.nOffset[1];
          const nz = z + face.nOffset[2];

          // 取邻居方块（跨 chunk 边界时通过 world 全局查询）
          let neighborId;
          if (nx >= 0 && nx < CHUNK_W && ny >= 0 && ny < CHUNK_H && nz >= 0 && nz < CHUNK_D) {
            neighborId = chunk.getBlockLocal(nx, ny, nz);
          } else if (ny < 0 || ny >= CHUNK_H) {
            neighborId = BLOCK.AIR; // 高度外视为空气
          } else {
            neighborId = world.getBlock(chunk.wx + nx, ny, chunk.wz + nz);
          }

          if (!shouldRenderFace(id, neighborId)) continue;

          // 添加这个面
          addFace(buf, x, y, z, face, id);
        }
      }
    }
  }

  return {
    opaqueGeo: finalizeBuffers(opaque),
    transparentGeo: finalizeBuffers(transparent),
  };
}

function newBuffers() {
  return {
    positions: [],
    normals: [],
    uvs: [],
    indices: [],
    vertCount: 0,
  };
}

function addFace(buf, bx, by, bz, face, blockId) {
  const tileIdx = getFaceTile(blockId, face.dir);
  const { u0, v0, u1, v1 } = getTileUV(tileIdx);
  const [nx, ny, nz] = face.normal;
  const start = buf.vertCount;

  for (let i = 0; i < 4; i++) {
    const c = face.corners[i];
    buf.positions.push(bx + c[0], by + c[1], bz + c[2]);
    buf.normals.push(nx, ny, nz);
    // c[3], c[4] 是 tile 内归一化 UV (0..1)，映射到 atlas UV 范围
    const u = u0 + (u1 - u0) * c[3];
    const v = v0 + (v1 - v0) * c[4];
    buf.uvs.push(u, v);
  }
  // 两个三角形：0-1-2, 0-2-3
  buf.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  buf.vertCount += 4;
}

function finalizeBuffers(buf) {
  if (buf.indices.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uvs, 2));
  geo.setIndex(buf.indices);
  geo.computeBoundingSphere();
  return geo;
}
