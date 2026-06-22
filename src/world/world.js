// 世界：管理所有已加载 chunk，处理流式加载/卸载、全局坐标的 get/set
import * as THREE from 'three';
import {
  CHUNK_W, CHUNK_H, CHUNK_D,
  RENDER_DISTANCE,
  MAX_CHUNK_LOAD_PER_FRAME, MAX_MESH_REBUILD_PER_FRAME,
} from '../config/constants.js';
import { BLOCK } from '../blocks/blockId.js';
import { Chunk } from './chunk.js';
import { chunkKey } from './chunkKey.js';
import { generateChunkTerrain } from './terrain.js';
import { buildChunkGeometry } from '../render/chunkMeshBuilder.js';
import { div, mod } from '../util/math.js';

export class World {
  constructor(scene, material, materialTransparent) {
    this.scene = scene;
    this.material = material;
    this.materialTransparent = materialTransparent;
    this.chunks = new Map(); // key -> Chunk
  }

  // === 坐标转换 ===
  worldToChunk(wx, wz) {
    return { cx: div(wx, CHUNK_W), cz: div(wz, CHUNK_D) };
  }

  // === 全局方块访问 ===
  getBlock(wx, wy, wz) {
    if (wy < 0 || wy >= CHUNK_H) return BLOCK.AIR;
    const cx = div(wx, CHUNK_W);
    const cz = div(wz, CHUNK_D);
    const chunk = this.chunks.get(chunkKey(cx, cz));
    if (!chunk) return BLOCK.AIR;
    return chunk.getBlockLocal(mod(wx, CHUNK_W), wy, mod(wz, CHUNK_D));
  }

  setBlock(wx, wy, wz, id) {
    if (wy < 0 || wy >= CHUNK_H) return false;
    const cx = div(wx, CHUNK_W);
    const cz = div(wz, CHUNK_D);
    const chunk = this.chunks.get(chunkKey(cx, cz));
    if (!chunk) return false;
    const lx = mod(wx, CHUNK_W);
    const lz = mod(wz, CHUNK_D);
    chunk.setBlockLocal(lx, wy, lz, id);
    // 边界变化时让邻居也重建 mesh
    if (lx === 0)              this._markNeighborDirty(cx - 1, cz);
    if (lx === CHUNK_W - 1)    this._markNeighborDirty(cx + 1, cz);
    if (lz === 0)              this._markNeighborDirty(cx, cz - 1);
    if (lz === CHUNK_D - 1)    this._markNeighborDirty(cx, cz + 1);
    return true;
  }

  _markNeighborDirty(cx, cz) {
    const c = this.chunks.get(chunkKey(cx, cz));
    if (c) c.dirty = true;
  }

  // === 流式加载与卸载 ===
  // 立即加载玩家所在 chunk + 一圈邻居（用于启动时确保站位安全）
  ensureSpawnArea(cx, cz, radius = 2) {
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dz = -radius; dz <= radius; dz++) {
        this._loadChunk(cx + dx, cz + dz);
      }
    }
    // 强制重建这些 chunk 的 mesh（不限流）
    for (const c of this.chunks.values()) {
      if (c.dirty) this._rebuildMesh(c);
    }
  }

  // 每帧调用：按需加载/卸载，按距离优先
  streamChunks(playerCx, playerCz) {
    // 收集需要加载的目标
    const toLoad = [];
    const r = RENDER_DISTANCE;
    const r2 = r * r;
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        const d2 = dx * dx + dz * dz;
        if (d2 > r2) continue;
        const cx = playerCx + dx;
        const cz = playerCz + dz;
        if (!this.chunks.has(chunkKey(cx, cz))) {
          toLoad.push({ cx, cz, d2 });
        }
      }
    }
    toLoad.sort((a, b) => a.d2 - b.d2);
    const loadCount = Math.min(MAX_CHUNK_LOAD_PER_FRAME, toLoad.length);
    for (let i = 0; i < loadCount; i++) {
      this._loadChunk(toLoad[i].cx, toLoad[i].cz);
    }

    // 卸载超出范围（多留 2 个 chunk 缓冲避免抖动）
    const unloadR2 = (r + 2) * (r + 2);
    for (const [key, chunk] of this.chunks) {
      const dx = chunk.cx - playerCx;
      const dz = chunk.cz - playerCz;
      if (dx * dx + dz * dz > unloadR2) {
        this._unloadChunk(chunk);
        this.chunks.delete(key);
      }
    }
  }

  // 每帧调用：重建标脏的 chunk mesh（限流）
  rebuildDirtyMeshes(playerCx, playerCz) {
    const dirty = [];
    for (const c of this.chunks.values()) {
      if (c.dirty && c.generated) {
        const dx = c.cx - playerCx;
        const dz = c.cz - playerCz;
        dirty.push({ c, d2: dx * dx + dz * dz });
      }
    }
    dirty.sort((a, b) => a.d2 - b.d2);
    const n = Math.min(MAX_MESH_REBUILD_PER_FRAME, dirty.length);
    for (let i = 0; i < n; i++) {
      this._rebuildMesh(dirty[i].c);
    }
  }

  // === 内部实现 ===
  _loadChunk(cx, cz) {
    if (this.chunks.has(chunkKey(cx, cz))) return;
    const chunk = new Chunk(cx, cz);
    generateChunkTerrain(chunk);
    this.chunks.set(chunkKey(cx, cz), chunk);
    // 邻居 chunk 也标脏（边界面可能变化）
    this._markNeighborDirty(cx - 1, cz);
    this._markNeighborDirty(cx + 1, cz);
    this._markNeighborDirty(cx, cz - 1);
    this._markNeighborDirty(cx, cz + 1);
  }

  _unloadChunk(chunk) {
    if (chunk.meshOpaque) {
      this.scene.remove(chunk.meshOpaque);
      chunk.meshOpaque.geometry.dispose();
      chunk.meshOpaque = null;
    }
    if (chunk.meshTransparent) {
      this.scene.remove(chunk.meshTransparent);
      chunk.meshTransparent.geometry.dispose();
      chunk.meshTransparent = null;
    }
  }

  _rebuildMesh(chunk) {
    const { opaqueGeo, transparentGeo } = buildChunkGeometry(chunk, this);

    // 不透明 mesh
    if (chunk.meshOpaque) {
      this.scene.remove(chunk.meshOpaque);
      chunk.meshOpaque.geometry.dispose();
      chunk.meshOpaque = null;
    }
    if (opaqueGeo) {
      const m = new THREE.Mesh(opaqueGeo, this.material);
      m.position.set(chunk.wx, 0, chunk.wz);
      m.userData.chunk = chunk;
      m.userData.isChunkMesh = true;
      this.scene.add(m);
      chunk.meshOpaque = m;
    }

    // 透明 mesh
    if (chunk.meshTransparent) {
      this.scene.remove(chunk.meshTransparent);
      chunk.meshTransparent.geometry.dispose();
      chunk.meshTransparent = null;
    }
    if (transparentGeo) {
      const m = new THREE.Mesh(transparentGeo, this.materialTransparent);
      m.position.set(chunk.wx, 0, chunk.wz);
      m.userData.chunk = chunk;
      m.userData.isChunkMesh = true;
      this.scene.add(m);
      chunk.meshTransparent = m;
    }

    chunk.dirty = false;
  }

  // 取得所有 chunk mesh（供 raycaster 使用）
  getAllChunkMeshes() {
    const meshes = [];
    for (const c of this.chunks.values()) {
      if (c.meshOpaque) meshes.push(c.meshOpaque);
      if (c.meshTransparent) meshes.push(c.meshTransparent);
    }
    return meshes;
  }
}
